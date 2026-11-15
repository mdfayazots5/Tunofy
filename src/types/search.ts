import { Category } from './home';

export interface SearchHistoryItem {
  id: string;
  query: string;
  timestamp: number;
}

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

export type StationListType = 'genre' | 'language' | 'country' | 'trending' | 'top';
