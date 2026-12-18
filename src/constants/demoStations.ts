import { DemoStationInput, Station } from '../types/station';

/**
 * Demo stations (owner, 2026-12-18). The owner is showing Tunofy privately (the website is
 * behind a Netlify login) before asking broadcasters for permission, and wanted stations
 * that are not in the directory. Their addresses are not in this public code: they come
 * from the EXPO_PUBLIC_DEMO_STATIONS setting, kept in the private Netlify site's settings
 * and in an uncommitted .env file for phone builds. A public or store build must leave it
 * empty (PROJECT_OVERVIEW.md §4).
 */
export interface DemoStationEntry {
  station: Station;
  searchTerms: string[];
}

function readSetting(): string | undefined {
  try {
    // Written out in full so the build can put the value in place.
    return process.env.EXPO_PUBLIC_DEMO_STATIONS;
  } catch {
    return undefined;
  }
}

const slug = (text: string) =>
  text
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

function toEntry(input: DemoStationInput): DemoStationEntry | null {
  const name = input.name?.trim();
  const streamUrl = input.streamUrl?.trim();
  const language = input.language?.trim();
  if (!name || !streamUrl || !language || !/^https?:\/\//.test(streamUrl)) return null;
  const city = input.city?.trim().toLocaleLowerCase();
  const genre = input.genre?.trim() || `${language} Music`;
  const frequency = input.frequency?.trim();
  return {
    station: {
      id: `tunofy-demo-${slug(name)}`,
      name,
      logo: '',
      genre,
      country: 'India',
      countryCode: 'IN',
      language,
      streamUrl,
      homepage: input.homepage?.trim() || undefined,
      tags: [city, language.toLocaleLowerCase(), genre.toLocaleLowerCase()].filter(
        (tag): tag is string => Boolean(tag),
      ),
      // Unknown: a demo station is never labelled HD.
      bitrate: 0,
      votes: 0,
    },
    searchTerms: [
      ...name.toLocaleLowerCase().split(/\s+/),
      ...(city ? [city] : []),
      ...(frequency ? [frequency, frequency.replace('.', '')] : []),
    ],
  };
}

/** Reads the setting; a missing or malformed one gives no demo stations. */
export function parseDemoStations(raw: string | undefined): DemoStationEntry[] {
  if (!raw?.trim()) return [];
  let list: unknown;
  try {
    list = JSON.parse(raw);
  } catch {
    console.warn('EXPO_PUBLIC_DEMO_STATIONS is not valid JSON; no demo stations loaded.');
    return [];
  }
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  return list
    .map((item) => toEntry(item as DemoStationInput))
    .filter((entry): entry is DemoStationEntry => {
      if (!entry || seen.has(entry.station.id)) return false;
      seen.add(entry.station.id);
      return true;
    });
}

export const DEMO_STATIONS: DemoStationEntry[] = parseDemoStations(readSetting());
