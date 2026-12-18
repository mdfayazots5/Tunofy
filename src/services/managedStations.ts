import { ManagedStation, Station, StationInput } from '../types/station';
import { HandAddedEntry, stationFromInput } from '../utils/stationInput';
import { STATIONS_API_URL } from './platform';

/**
 * The stations the owner adds in the hidden Admin screen (owner, 2026-12-18), kept on
 * Tunofy's server (netlify/stationsApi.ts) and shown to every listener next to the
 * directory's stations. The admin password is typed by the owner, kept in memory only and
 * sent only to that server.
 */

const TIMEOUT_MS = 12000;

let entries: HandAddedEntry[] = [];
const listeners = new Set<(stations: Station[]) => void>();

/** The loaded stations, in the shape the station search uses. */
export const managedEntries = (): HandAddedEntry[] => entries;

/** Called with every new list (the station cache keeps them playable by id). */
export function onManagedStations(listener: (stations: Station[]) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function setList(list: ManagedStation[]): ManagedStation[] {
  entries = list
    .map((item) => stationFromInput(item, item.id))
    .filter((entry): entry is HandAddedEntry => entry !== null);
  const stations = entries.map((entry) => entry.station);
  listeners.forEach((listener) => listener(stations));
  return list;
}

export class AdminError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function call<T>(init: RequestInit = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(STATIONS_API_URL, { ...init, signal: controller.signal });
  } catch {
    throw new AdminError('Could not reach the Tunofy server. Check the connection.', 0);
  } finally {
    clearTimeout(timer);
  }
  if (response.status === 204) return undefined as T;
  let body: { error?: string } & Record<string, unknown> = {};
  try {
    body = await response.json();
  } catch {
    // An HTML page (for example a login page in front of the site) is not the server.
  }
  if (!response.ok) {
    throw new AdminError(
      body.error ?? `The Tunofy server answered ${response.status}.`,
      response.status,
    );
  }
  if (body.error === undefined && !('stations' in body)) {
    throw new AdminError('The Tunofy server did not answer with a station list.', response.status);
  }
  return body as T;
}

const adminCall = <T>(password: string, body: Record<string, unknown>) =>
  call<T>({
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${password}` },
    body: JSON.stringify(body),
  });

/** Everyone: the current list. */
export async function loadManagedStations(): Promise<ManagedStation[]> {
  const body = await call<{ stations: ManagedStation[] }>();
  return setList(Array.isArray(body.stations) ? body.stations : []);
}

/** Admin: checks the password without changing anything. */
export function verifyAdmin(password: string): Promise<void> {
  return adminCall<void>(password, { action: 'verify' });
}

export async function addManagedStation(
  password: string,
  station: StationInput,
): Promise<ManagedStation[]> {
  const body = await adminCall<{ stations: ManagedStation[] }>(password, {
    action: 'add',
    station,
  });
  return setList(body.stations);
}

export async function importManagedStations(
  password: string,
  stations: StationInput[],
): Promise<{ stations: ManagedStation[]; added: number; skipped: string[] }> {
  const body = await adminCall<{ stations: ManagedStation[]; added: number; skipped: string[] }>(
    password,
    { action: 'import', stations },
  );
  setList(body.stations);
  return body;
}

export async function removeManagedStation(
  password: string,
  id: string,
): Promise<ManagedStation[]> {
  const body = await adminCall<{ stations: ManagedStation[] }>(password, { action: 'remove', id });
  return setList(body.stations);
}

const tryParse = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

/**
 * Reads a pasted list: a JSON list of stations (the demo setting's format works too). An AI
 * chat often wraps its answer in a ```json fence or adds a sentence before or after it, so
 * when the whole text is not JSON the list is looked for inside it.
 */
export function parseStationList(text: string): StationInput[] | string {
  let list = tryParse(text);
  if (list === undefined) {
    const inside = text.match(/\[\s*\{[\s\S]*\}\s*\]/);
    list = inside ? tryParse(inside[0]) : undefined;
  }
  if (list === undefined) {
    return 'That is not a valid list. Paste a JSON list like [{"name": …, "streamUrl": …}].';
  }
  if (!Array.isArray(list)) return 'Paste a list: it starts with [ and ends with ].';
  if (list.length === 0) return 'The list is empty.';
  return list as StationInput[];
}
