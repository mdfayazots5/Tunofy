import { Station } from './station';

export interface FavoriteStation extends Station {
  addedAt: string;
  playCount: number;
}

export interface HistoryEntry {
  id: string;
  station: Station;
  playedAt: string;
}

export type FavoritesSortOption = 'name' | 'recently_added' | 'most_played';
