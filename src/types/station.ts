export interface Station {
  /** Radio Browser `stationuuid`. */
  id: string;
  name: string;
  /** Station logo URL. Empty string when the station has none. */
  logo: string;
  /** First tag of the station, shown as its genre. */
  genre: string;
  country: string;
  countryCode: string;
  language: string;
  /** The live stream address. */
  streamUrl: string;
  homepage?: string;
  tags: string[];
  /** Bitrate in kbps; 0 when unknown. */
  bitrate: number;
  codec?: string;
  votes: number;
  rank?: number;
}

/**
 * A demo station the owner lists in the private EXPO_PUBLIC_DEMO_STATIONS setting (owner,
 * 2026-12-18): never in the code, never in a public build. See PROJECT_OVERVIEW.md §4.
 */
export interface DemoStationInput {
  name: string;
  streamUrl: string;
  /** e.g. "Telugu", "Hindi". */
  language: string;
  genre?: string;
  /** Lower-case city, e.g. "hyderabad": puts the station in that city's Home row. */
  city?: string;
  /** e.g. "91.1": found when someone searches the number. */
  frequency?: string;
  homepage?: string;
}

/** A directory page: its cursor counts API rows, not curated/displayed stations. */
export interface StationPage {
  stations: Station[];
  nextOffset: number;
  hasMore: boolean;
}

/** Kept as a name for screens that show one station in full. */
export type StationDetail = Station;

export type PlaybackState = 'idle' | 'loading' | 'playing' | 'paused' | 'error';

/** Why playback failed: the station's stream, or no internet on the phone. */
/**
 * Why playback stopped: the stream failed, there is no internet, or the browser would not
 * start sound without a tap (Safari blocks sound that a person did not start).
 */
export type PlaybackErrorKind = 'stream' | 'offline' | 'needs-tap';
