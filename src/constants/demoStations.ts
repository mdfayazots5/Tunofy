import { StationInput } from '../types/station';
import { HandAddedEntry, stationFromInput, stationIdFor } from '../utils/stationInput';

/**
 * Demo stations (owner, 2026-12-18), from the EXPO_PUBLIC_DEMO_STATIONS build setting, never
 * from this public code. Kept for builds without the Admin server; stations added in Admin
 * (src/services/managedStations.ts) are the everyday way. A public or store build must leave
 * the setting empty (PROJECT_OVERVIEW.md §4).
 */
export type DemoStationEntry = HandAddedEntry;

function readSetting(): string | undefined {
  try {
    // Written out in full so the build can put the value in place.
    return process.env.EXPO_PUBLIC_DEMO_STATIONS;
  } catch {
    return undefined;
  }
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
    .map((item) => {
      const input = item as StationInput;
      return stationFromInput(input, stationIdFor('tunofy-demo-', String(input?.name ?? '')));
    })
    .filter((entry): entry is DemoStationEntry => {
      if (!entry || seen.has(entry.station.id)) return false;
      seen.add(entry.station.id);
      return true;
    });
}

export const DEMO_STATIONS: DemoStationEntry[] = parseDemoStations(readSetting());
