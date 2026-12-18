import { Category } from './home';

export interface FilterState {
  genres: string[];
  languages: string[];
  countries: string[];
  sortBy: 'popularity' | 'name' | 'recent';
  /** Minimum listed stream bitrate in kbps. 0 means no bitrate filter. */
  minBitrate?: number;
}

export interface ExploreGenre extends Category {
  color: string;
}

export interface ExploreLanguage extends Category {
  stationCount: number;
}

export interface ExploreCountry extends Category {
  flag: string;
  stationCount: number;
}

/**
 * `hd` lists HD-quality stations; its `id` is an optional country code.
 * `region` lists one city/state area (see `src/constants/regions.ts`); its `id` is the region id.
 */
export type StationListType =
  | 'genre'
  | 'language'
  | 'country'
  | 'trending'
  | 'top'
  | 'hd'
  | 'region';

/**
 * A local area whose stations the directory files under several names: by state, by city
 * in the station name, or by city tag. Listing a region asks for all of them together.
 */
export interface Region {
  id: string;
  /** Shown as the home row and list title. */
  label: string;
  /** ISO country code; stations from other countries are left out (e.g. Hyderabad, Sindh). */
  countryCode: string;
  /** State names as the directory spells them. */
  states: string[];
  /** City names matched in station names and tags. */
  cities: string[];
  /**
   * Other words matched in station names only, for stations the directory files under no
   * state or city (e.g. "Telangana FM").
   */
  nameWords?: string[];
}
