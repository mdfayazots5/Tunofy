import { Station, StationPage } from '../types/station';
import { ExploreCountry, ExploreLanguage, Region } from '../types/search';
import { flagEmoji, titleCase } from '../constants/catalog';
import { CURATED_STATIONS } from '../constants/curatedStations';
import { managedEntries, onManagedStations } from './managedStations';
import { regionById, regionForTerm } from '../constants/regions';
import { CAN_SET_USER_AGENT, HTTPS_STREAMS_ONLY } from './platform';

/**
 * The only module that talks to the Radio Browser API (https://www.radio-browser.info).
 * It is a free, public station directory and needs no key. Everything it returns is
 * mapped to the app's own types here, so no screen ever sees the raw API shape.
 */

const USER_AGENT = 'Tunofy/1.0.10';
const SERVER_LIST_URL = 'https://all.api.radio-browser.info/json/servers';
const FALLBACK_SERVERS = [
  'de1.api.radio-browser.info',
  'de2.api.radio-browser.info',
  'fi1.api.radio-browser.info',
  'nl1.api.radio-browser.info',
];
const REQUEST_TIMEOUT_MS = 12000;
/** A browser sends its own User-Agent; asking for another would only add a CORS check. */
const DIRECTORY_HEADERS: Record<string, string> = CAN_SET_USER_AGENT
  ? { 'User-Agent': USER_AGENT, Accept: 'application/json' }
  : { Accept: 'application/json' };
/** Asks the directory for HTTPS streams only where nothing else can play (the website). */
const HTTPS_FILTER: Params = HTTPS_STREAMS_ONLY ? { is_https: true } : {};
const CACHE_TTL_MS = 5 * 60 * 1000;

interface RawStation {
  stationuuid: string;
  name: string;
  url: string;
  url_resolved: string;
  homepage: string;
  favicon: string;
  tags: string;
  country: string;
  countrycode: string;
  language: string;
  votes: number;
  codec: string;
  bitrate: number;
}

interface RawCountry {
  name: string;
  iso_3166_1: string;
  stationcount: number;
}

interface RawLanguage {
  name: string;
  iso_639: string | null;
  stationcount: number;
}

type Params = Record<string, string | number | boolean | undefined>;

let servers: string[] | null = null;
const responseCache = new Map<string, { at: number; value: unknown }>();
const stationCache = new Map<string, Station>();
CURATED_STATIONS.forEach(({ station }) => stationCache.set(station.id, station));
// Stations added in Admin (owner, 2026-12-18) stay playable by id once loaded.
onManagedStations((stations) =>
  stations.forEach((station) => stationCache.set(station.id, station)),
);

/** Hand-added stations: the built-in one, the demo setting's, then those added in Admin. */
const handAdded = () => [...CURATED_STATIONS, ...managedEntries()];

async function fetchJson<T>(url: string): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      headers: DIRECTORY_HEADERS,
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`Station directory answered ${response.status}`);
    }
    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** The API asks clients to pick a server from its list instead of hard-coding one. */
async function getServers(): Promise<string[]> {
  if (servers) return servers;
  try {
    const list = await fetchJson<{ name: string }[]>(SERVER_LIST_URL);
    const names = Array.from(new Set(list.map((entry) => entry.name).filter(Boolean)));
    servers = names.length > 0 ? shuffle(names) : FALLBACK_SERVERS;
  } catch {
    servers = FALLBACK_SERVERS;
  }
  return servers;
}

function buildQuery(params: Params): string {
  const parts = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== '')
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  return parts.length > 0 ? `?${parts.join('&')}` : '';
}

async function request<T>(path: string, params: Params = {}, useCache = true): Promise<T> {
  const suffix = `${path}${buildQuery(params)}`;
  const cached = responseCache.get(suffix);
  if (useCache && cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return cached.value as T;
  }

  const hosts = await getServers();
  let lastError: unknown = null;
  for (const host of hosts) {
    try {
      const value = await fetchJson<T>(`https://${host}${suffix}`);
      if (useCache) responseCache.set(suffix, { at: Date.now(), value });
      return value;
    } catch (e) {
      lastError = e;
    }
  }

  const aborted = lastError instanceof Error && lastError.name === 'AbortError';
  throw new Error(
    aborted
      ? 'The station directory took too long to answer. Check your connection and try again.'
      : 'Could not reach the station directory. Check your connection and try again.',
  );
}

const isHttps = (url: string) => /^https:\/\//i.test(url);

/** True when this build can play the stream (see `HTTPS_STREAMS_ONLY`). */
export const canPlayHere = (station: Station): boolean =>
  !HTTPS_STREAMS_ONLY || isHttps(station.streamUrl);

const PLAYLIST_FILE = /\.(m3u|pls|asx|xspf)(\?.*)?$/i;

/**
 * Picks the address to save for a station. `url_resolved` is the direct stream, which is
 * what the player needs — but some hosts put a token in it that expires within minutes,
 * which would break a saved favorite. When that is the case and the station's own `url`
 * is a plain stream address (it simply redirects), the stable `url` is used instead.
 */
function pickStreamUrl(raw: RawStation): string {
  const resolved = raw.url_resolved || raw.url;
  const original = raw.url;
  const resolvedHasQuery = resolved.includes('?');
  const preferred =
    original && resolvedHasQuery && !original.includes('?') && !PLAYLIST_FILE.test(original)
      ? original
      : resolved;
  if (!HTTPS_STREAMS_ONLY || isHttps(preferred)) return preferred;
  // Where only HTTPS can play, fall back to whichever address is HTTPS, or to none.
  return [resolved, original].find((url) => url && isHttps(url)) ?? '';
}

function mapStation(raw: RawStation): Station {
  const tags = raw.tags
    .split(',')
    .map((tag) => tag.trim().replace(/^#+/, '').trim())
    .filter(Boolean);
  const station: Station = {
    id: raw.stationuuid,
    name: raw.name.trim() || 'Unnamed station',
    logo: raw.favicon?.startsWith('http') ? raw.favicon : '',
    genre: tags.length > 0 ? titleCase(tags[0]) : 'Radio',
    country: raw.country || '',
    countryCode: raw.countrycode || '',
    language: titleCase((raw.language || '').split(',')[0].trim()),
    streamUrl: pickStreamUrl(raw),
    homepage: raw.homepage || undefined,
    tags,
    bitrate: raw.bitrate || 0,
    codec: raw.codec || undefined,
    votes: raw.votes || 0,
  };
  if (station.streamUrl) stationCache.set(station.id, station);
  return station;
}

function mapStations(rawList: RawStation[]): Station[] {
  const seen = new Set<string>();
  const result: Station[] = [];
  for (const raw of rawList) {
    if (!raw.stationuuid || seen.has(raw.stationuuid)) continue;
    if (!(raw.url_resolved || raw.url)) continue;
    seen.add(raw.stationuuid);
    const station = mapStation(raw);
    if (station.streamUrl) result.push(station);
  }
  return result;
}

export type StationOrder = 'popularity' | 'trending' | 'name' | 'recent';

const ORDER_PARAMS: Record<StationOrder, { order: string; reverse: boolean }> = {
  popularity: { order: 'clickcount', reverse: true },
  trending: { order: 'clicktrend', reverse: true },
  name: { order: 'name', reverse: false },
  recent: { order: 'changetimestamp', reverse: true },
};

export interface StationQuery {
  name?: string;
  tag?: string;
  /** Several tags; a station must carry all of them. */
  tags?: string[];
  countryCode?: string;
  language?: string;
  /** State or province, as the directory spells it (e.g. "Telangana"). */
  state?: string;
  /** A local area from `src/constants/regions.ts`; lists all of its stations in one page. */
  region?: string;
  bitrateMin?: number;
  order?: StationOrder;
  limit?: number;
  offset?: number;
}

/**
 * The hand-added stations that fit a query. `byName` is true when the listener typed a name
 * (not just "radio" or "fm"): those matches lead the results, because the listener asked for
 * that station. For every other list (Home rows, "View all", language, country and genre
 * lists) the hand-added stations follow the directory's (owner, 2026-12-18).
 */
function curatedMatches(query: StationQuery): { stations: Station[]; byName: boolean } {
  const searchTerms = query.name
    ?.toLocaleLowerCase()
    .split(/\s+/)
    .filter((term) => !['fm', 'live', 'online', 'radio', 'station'].includes(term))
    .filter(Boolean);

  // Keep curated stations out of generic trending/recent lists. Include them when the
  // user searches by name or narrows results to a station attribute.
  const hasSearchIntent = Boolean(
    searchTerms?.length ||
    query.tag ||
    query.tags?.length ||
    query.countryCode ||
    query.language ||
    query.state,
  );
  if (!hasSearchIntent) return { stations: [], byName: false };

  const stations = handAdded()
    .filter(({ station, searchTerms: aliases }) => {
      if (!canPlayHere(station)) return false;
      const fields = [
        station.name,
        station.genre,
        station.country,
        station.language,
        ...station.tags,
        ...aliases,
      ]
        .join(' ')
        .toLocaleLowerCase();
      // A word the station is known by (its name, city or frequency), and nothing that rules
      // it out. A language alone ("telugu") is not a name.
      const knownBy = aliases.filter((alias) => alias !== station.language.toLocaleLowerCase());
      const isDirectNameMatch = Boolean(
        searchTerms?.some((term) => knownBy.includes(term)) &&
        searchTerms.every((term) => fields.includes(term)),
      );
      if (searchTerms?.length && !isDirectNameMatch) return false;

      // A direct station-name search is stronger than saved discovery filters. Keep the
      // station discoverable, then let the screen disclose any language/quality mismatch.
      if (isDirectNameMatch) return true;

      if (
        query.countryCode &&
        station.countryCode.toLowerCase() !== query.countryCode.toLowerCase()
      ) {
        return false;
      }
      if (
        query.language &&
        !station.language.toLowerCase().includes(query.language.toLowerCase())
      ) {
        return false;
      }
      if (query.tag && !station.tags.some((tag) => tag.includes(query.tag!.toLowerCase())))
        return false;
      if (query.tags?.some((tag) => !station.tags.includes(tag.toLowerCase()))) return false;
      if (query.state && !station.tags.some((tag) => tag === query.state!.toLowerCase()))
        return false;
      if (query.bitrateMin && station.bitrate < query.bitrateMin) return false;
      return true;
    })
    .map(({ station }) => station);
  return { stations, byName: Boolean(searchTerms?.length) };
}

const SEARCH_PATH = '/json/stations/search';

/**
 * Extra first-page matches for a name search. Local stations are often filed under their
 * state or a city tag instead of having the place in their name, so the search word is
 * also tried as a state and as a tag, and a city or state word (e.g. "hyderabad") also
 * brings in its whole region. Every other filter still applies. A failure here never fails
 * the search: the main name results are already there.
 */
async function nameSearchExtras(query: StationQuery, base: Params): Promise<RawStation[]> {
  const term = query.name?.trim();
  // Very short words would match a part of nearly every state or tag.
  if (!term || term.length < 3) return [];
  const others: Params = { ...base, name: undefined, offset: 0 };
  const variants: Params[] = [];
  if (!query.state) variants.push({ ...others, state: term });
  if (!query.tag) variants.push({ ...others, tag: term.toLowerCase() });
  if (!query.state) {
    const regions = new Set(
      term
        .split(/\s+/)
        .map(regionForTerm)
        .filter((region): region is Region => Boolean(region)),
    );
    regions.forEach((region) =>
      region.states.forEach((state) =>
        variants.push({ ...others, state, countrycode: query.countryCode ?? region.countryCode }),
      ),
    );
  }
  const settled = await Promise.allSettled(
    variants.map((params) => request<RawStation[]>(SEARCH_PATH, params)),
  );
  return settled.flatMap((result) => (result.status === 'fulfilled' ? result.value : []));
}

/** What a query found, with the directory's stations and the hand-added ones kept apart. */
interface Found {
  directory: Station[];
  handAdded: Station[];
  /** The listener typed a station name that the hand-added stations match: those lead. */
  handAddedFirst: boolean;
  nextOffset: number;
  hasMore: boolean;
}

/**
 * Every station of a local area: by state, by city in the name and by city tag, only from
 * the area's country. The directory's stations come first, the most voted first; the area's
 * hand-added stations follow them (owner, 2026-12-18). Fails only when the directory could
 * not be reached at all and nothing was hand-added.
 */
async function listRegion(
  region: Region,
  limit: number,
): Promise<{ directory: Station[]; handAdded: Station[] }> {
  const common: Params = {
    countrycode: region.countryCode,
    order: 'clickcount',
    reverse: true,
    limit,
    hidebroken: true,
    ...HTTPS_FILTER,
  };
  const variants: Params[] = [
    ...region.states.map((state) => ({ ...common, state })),
    ...region.cities.flatMap((city) => [
      { ...common, name: city },
      { ...common, tag: city },
    ]),
    ...(region.nameWords ?? []).map((word) => ({ ...common, name: word })),
  ];
  const settled = await Promise.allSettled(
    variants.map((params) => request<RawStation[]>(SEARCH_PATH, params)),
  );
  const handAddedHere = handAdded()
    .map(({ station }) => station)
    .filter(
      (station) =>
        canPlayHere(station) &&
        station.countryCode === region.countryCode &&
        region.cities.some((city) => station.tags.includes(city)),
    );
  const answered = settled.filter(
    (result): result is PromiseFulfilledResult<RawStation[]> => result.status === 'fulfilled',
  );
  // Every directory request failed: fail loudly, even though the hand-added station could
  // fill the row; alone it made a broken directory look like a one-station area.
  if (answered.length === 0) {
    const failure = settled.find((result) => result.status === 'rejected');
    throw failure && failure.status === 'rejected'
      ? failure.reason
      : new Error('Could not reach the station directory.');
  }
  const handAddedIds = new Set(handAddedHere.map((station) => station.id));
  const directory = mapStations(answered.flatMap((result) => result.value)).filter(
    (station) =>
      !handAddedIds.has(station.id) && station.countryCode.toUpperCase() === region.countryCode,
  );
  directory.sort((a, b) => b.votes - a.votes);
  return { directory, handAdded: handAddedHere };
}

/** Every station of a local area in one list: the directory's first, then the hand-added. */
export async function findRegionStations(region: Region, limit = 100): Promise<Station[]> {
  const { directory, handAdded: added } = await listRegion(region, limit);
  return [...directory, ...added];
}

/**
 * A Home row for a local area: the directory's `size` most voted stations, then up to `size`
 * of the area's hand-added stations after them (owner, 2026-12-18).
 */
export async function findRegionRow(region: Region, size: number): Promise<Station[]> {
  const { directory, handAdded: added } = await listRegion(region, size * 2);
  return [...directory.slice(0, size), ...added.slice(0, size)];
}

/** Runs a query: the directory's page and the hand-added stations that fit, kept apart. */
async function searchStations(query: StationQuery): Promise<Found> {
  const { order, reverse } = ORDER_PARAMS[query.order ?? 'popularity'];
  const offset = query.offset ?? 0;
  const limit = query.limit ?? 30;

  if (query.region) {
    const region = regionById(query.region);
    if (!region) throw new Error('This area is not available.');
    if (offset > 0) {
      return {
        directory: [],
        handAdded: [],
        handAddedFirst: false,
        nextOffset: offset,
        hasMore: false,
      };
    }
    const { directory, handAdded: added } = await listRegion(region, 100);
    return {
      directory,
      handAdded: added,
      handAddedFirst: false,
      nextOffset: directory.length + added.length,
      hasMore: false,
    };
  }

  const matches = offset === 0 ? curatedMatches(query) : { stations: [], byName: false };
  const curated = matches.stations;
  const base: Params = {
    name: query.name?.trim(),
    tag: query.tag,
    tagList: query.tags && query.tags.length > 0 ? query.tags.join(',') : undefined,
    countrycode: query.countryCode,
    language: query.language?.toLowerCase(),
    state: query.state,
    bitrateMin: query.bitrateMin && query.bitrateMin > 0 ? query.bitrateMin : undefined,
    order,
    reverse,
    limit,
    offset,
    hidebroken: true,
    ...HTTPS_FILTER,
  };
  const extras = offset === 0 ? nameSearchExtras(query, base) : Promise.resolve([]);
  let raw: RawStation[];
  try {
    raw = await request<RawStation[]>(SEARCH_PATH, base);
  } catch (error) {
    // Someone typing the hand-added station's name still finds it while the directory is
    // down. Every other list fails loudly: showing it alone under "Popular" or "Trending"
    // made a broken directory look like a list with one station.
    if (curated.length > 0 && query.name?.trim()) {
      return {
        directory: [],
        handAdded: curated,
        handAddedFirst: true,
        nextOffset: offset,
        hasMore: false,
      };
    }
    throw error;
  }

  const curatedIds = new Set(curated.map((station) => station.id));
  const directory = mapStations([...raw, ...(await extras)]).filter(
    (station) => !curatedIds.has(station.id),
  );
  return {
    directory,
    handAdded: curated,
    handAddedFirst: matches.byName,
    nextOffset: offset + raw.length,
    hasMore: raw.length === limit,
  };
}

/**
 * One list from what a query found. The directory's stations come first and the hand-added
 * ones after them (owner, 2026-12-18), so the owner's stations do not crowd out the
 * directory's most popular ones in every list. The exception is a typed station name: the
 * listener asked for that station, so it leads. Sorting by name is one alphabetical list.
 */
function arrange(found: Found, query: StationQuery): Station[] {
  const combined = found.handAddedFirst
    ? [...found.handAdded, ...found.directory]
    : [...found.directory, ...found.handAdded];
  if (query.order === 'name') {
    combined.sort((a, b) => a.name.localeCompare(b.name));
  }
  return combined;
}

/** A page keeps the directory cursor independent of curated and duplicate rows. */
export async function findStationPage(query: StationQuery = {}): Promise<StationPage> {
  const found = await searchStations(query);
  return {
    stations: arrange(found, query),
    nextOffset: found.nextOffset,
    hasMore: found.hasMore,
  };
}

/**
 * Fixed-size rows and search results; paginated screens use findStationPage instead. A row
 * holds the directory's `limit` stations, then up to `limit` hand-added ones after them, so
 * a few of the owner's stations still show at the end of a row without crowding the first
 * screen (owner, 2026-12-18).
 */
export async function findStations(query: StationQuery = {}): Promise<Station[]> {
  const limit = query.limit ?? 30;
  const found = await searchStations(query);
  if (found.handAddedFirst || query.order === 'name') {
    return arrange(found, query).slice(0, limit);
  }
  return [...found.directory.slice(0, limit), ...found.handAdded.slice(0, limit)];
}

/** One station by id. Uses what was already loaded when it can. */
export async function getStation(id: string): Promise<Station> {
  const cached = stationCache.get(id);
  if (cached) return cached;
  const raw = await request<RawStation[]>(`/json/stations/byuuid/${encodeURIComponent(id)}`);
  const [station] = mapStations(raw);
  if (!station) {
    throw new Error('This station is no longer listed in the directory.');
  }
  return station;
}

/** Stations that share the given station's first tag, without the station itself. */
export async function getSimilarStations(station: Station, limit = 12): Promise<Station[]> {
  const tag = station.tags[0];
  const list = tag
    ? await findStations({ tag, limit: limit + 1 })
    : await findStations({ countryCode: station.countryCode, limit: limit + 1 });
  return list.filter((other) => other.id !== station.id).slice(0, limit);
}

export async function getCountries(): Promise<ExploreCountry[]> {
  const raw = await request<RawCountry[]>('/json/countries', {
    order: 'stationcount',
    reverse: true,
    hidebroken: true,
  });
  return raw
    .filter((country) => country.name && country.iso_3166_1 && country.stationcount > 0)
    .map((country) => ({
      id: country.iso_3166_1.toUpperCase(),
      name: country.name,
      type: 'country' as const,
      flag: flagEmoji(country.iso_3166_1),
      stationCount: country.stationcount,
    }));
}

export async function getLanguages(limit = 120): Promise<ExploreLanguage[]> {
  const raw = await request<RawLanguage[]>('/json/languages', {
    order: 'stationcount',
    reverse: true,
    hidebroken: true,
    limit,
  });
  return raw
    .filter((language) => language.name && language.stationcount > 0)
    .map((language) => ({
      id: language.name,
      name: titleCase(language.name),
      type: 'language' as const,
      stationCount: language.stationcount,
    }));
}

/**
 * Tells the directory a station was played. The API asks every client to do this; it is
 * what keeps the popularity lists meaningful. A failure here never affects playback.
 */
export function reportStationClick(id: string): void {
  // Hand-added stations are not in the directory.
  if (id.startsWith('tunofy-')) return;
  request<unknown>(`/json/url/${encodeURIComponent(id)}`, {}, false).catch(() => undefined);
}
