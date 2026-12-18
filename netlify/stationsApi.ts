/**
 * Tunofy's one server piece (owner approved a backend for Admin, 2026-12-18): the list of
 * stations the owner adds in the hidden Admin screen, shown to every listener.
 *
 *   GET  /api/stations                       → { stations }        (anyone)
 *   POST /api/stations  { action: 'verify' }  → 204                 (admin password)
 *   POST /api/stations  { action: 'add', station }      → { stations }
 *   POST /api/stations  { action: 'import', stations }  → { stations, added, skipped }
 *   POST /api/stations  { action: 'remove', id }        → { stations }
 *
 * The admin password lives only in the server setting TUNOFY_ADMIN_KEY (never in the app or
 * this public code) and is sent as "Authorization: Bearer <password>". Nothing about
 * listeners is stored or logged here: the list is the only thing kept.
 *
 * Kept free of Netlify imports so the tests can run it with a stand-in store.
 */

export interface StoredStation {
  id: string;
  name: string;
  streamUrl: string;
  language: string;
  genre?: string;
  city?: string;
  frequency?: string;
  homepage?: string;
  addedAt: string;
}

export interface StationStore {
  read(): Promise<StoredStation[]>;
  write(stations: StoredStation[]): Promise<void>;
}

export interface ApiOptions {
  store: StationStore;
  /** The admin password from the server setting; undefined when not set. */
  adminKey: string | undefined;
  /** Compares two strings without leaking where they differ. */
  sameSecret: (a: string, b: string) => boolean;
  now?: () => Date;
  randomId?: () => string;
}

export const MAX_STATIONS = 500;
const LIMITS = {
  name: 80,
  streamUrl: 500,
  language: 40,
  genre: 40,
  city: 40,
  frequency: 12,
  homepage: 300,
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

const problem = (status: number, message: string) => json(status, { error: message });

const text = (value: unknown, max: number): string | undefined => {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : undefined;
};

const slug = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);

/** A checked station, or the reason it was refused. */
export function checkStation(
  raw: unknown,
): { station: Omit<StoredStation, 'id' | 'addedAt'> } | { error: string } {
  const input = (raw ?? {}) as Record<string, unknown>;
  const name = text(input.name, LIMITS.name);
  const streamUrl = text(input.streamUrl, LIMITS.streamUrl);
  const language = text(input.language, LIMITS.language);
  if (!name) return { error: 'A station needs a name.' };
  if (!streamUrl || !/^https?:\/\/[^\s/$.?#][^\s]*$/i.test(streamUrl))
    return { error: `"${name}" needs a stream address starting with https:// or http://.` };
  if (!language) return { error: `"${name}" needs a language.` };
  const homepage = text(input.homepage, LIMITS.homepage);
  return {
    station: {
      name,
      streamUrl,
      language,
      genre: text(input.genre, LIMITS.genre),
      city: text(input.city, LIMITS.city)?.toLowerCase(),
      frequency: text(input.frequency, LIMITS.frequency),
      homepage: homepage && /^https?:\/\//i.test(homepage) ? homepage : undefined,
    },
  };
}

export async function handleStationsRequest(request: Request, options: ApiOptions) {
  const { store } = options;
  if (request.method === 'GET') return json(200, { stations: await store.read() });
  if (request.method !== 'POST') return problem(405, 'Use GET or POST.');

  if (!options.adminKey) {
    return problem(503, 'Admin is not set up: add TUNOFY_ADMIN_KEY in the Netlify settings.');
  }
  const given = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!given || !options.sameSecret(given, options.adminKey)) {
    return problem(401, 'Wrong admin password.');
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return problem(400, 'The request was not valid JSON.');
  }

  const now = () => (options.now ? options.now() : new Date()).toISOString();
  const randomId = options.randomId ?? (() => Math.random().toString(36).slice(2, 8));
  const stations = await store.read();
  const save = async (next: StoredStation[]) => {
    await store.write(next);
    return next;
  };
  const make = (station: Omit<StoredStation, 'id' | 'addedAt'>): StoredStation => ({
    ...station,
    id: `tunofy-admin-${slug(station.name) || 'station'}-${randomId()}`,
    addedAt: now(),
  });
  const known = (url: string) => stations.some((s) => s.streamUrl === url);

  switch (body.action) {
    case 'verify':
      return new Response(null, { status: 204 });
    case 'add': {
      const checked = checkStation(body.station);
      if ('error' in checked) return problem(400, checked.error);
      if (known(checked.station.streamUrl))
        return problem(409, 'A station with this stream address is already in the list.');
      if (stations.length >= MAX_STATIONS)
        return problem(409, `The list is full (${MAX_STATIONS} stations).`);
      return json(200, { stations: await save([...stations, make(checked.station)]) });
    }
    case 'import': {
      if (!Array.isArray(body.stations)) return problem(400, 'Import needs a list of stations.');
      const next = [...stations];
      const skipped: string[] = [];
      for (const raw of body.stations) {
        const checked = checkStation(raw);
        if ('error' in checked) {
          skipped.push(checked.error);
        } else if (next.some((s) => s.streamUrl === checked.station.streamUrl)) {
          skipped.push(`"${checked.station.name}" is already in the list.`);
        } else if (next.length >= MAX_STATIONS) {
          skipped.push(`"${checked.station.name}": the list is full.`);
        } else {
          next.push(make(checked.station));
        }
      }
      return json(200, {
        stations: await save(next),
        added: next.length - stations.length,
        skipped,
      });
    }
    case 'remove': {
      const id = typeof body.id === 'string' ? body.id : '';
      if (!stations.some((s) => s.id === id))
        return problem(404, 'That station is not in the list.');
      return json(200, { stations: await save(stations.filter((s) => s.id !== id)) });
    }
    default:
      return problem(400, 'Unknown action.');
  }
}
