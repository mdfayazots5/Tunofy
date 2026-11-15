import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { appStorage } from '../services/storage';
import { FavoriteStation, FavoritesSortOption } from '../types/library';
import { Station } from '../types/station';

interface FavoritesState {
  favorites: FavoriteStation[];
  sortOption: FavoritesSortOption;

  addFavorite: (station: Station) => void;
  removeFavorite: (stationId: string) => void;
  toggleFavorite: (station: Station) => void;
  isFavorite: (stationId: string) => boolean;
  /** Counts a play for a saved station, so "most played" sorting means something. */
  recordPlay: (stationId: string) => void;
  setSortOption: (option: FavoritesSortOption) => void;
}

export function sortFavorites(
  favorites: FavoriteStation[],
  sortOption: FavoritesSortOption,
): FavoriteStation[] {
  const sorted = [...favorites];
  switch (sortOption) {
    case 'name':
      return sorted.sort((a, b) => a.name.localeCompare(b.name));
    case 'most_played':
      return sorted.sort((a, b) => b.playCount - a.playCount);
    case 'recently_added':
    default:
      return sorted.sort((a, b) => new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime());
  }
}

export const useFavoritesStore = create<FavoritesState>()(
  persist(
    (set, get) => ({
      favorites: [],
      sortOption: 'recently_added',

      addFavorite: (station) => {
        const { favorites } = get();
        if (favorites.some((f) => f.id === station.id)) return;
        const newFavorite: FavoriteStation = {
          ...station,
          addedAt: new Date().toISOString(),
          playCount: 0,
        };
        set({ favorites: [newFavorite, ...favorites] });
      },

      removeFavorite: (stationId) =>
        set({ favorites: get().favorites.filter((f) => f.id !== stationId) }),

      toggleFavorite: (station) => {
        const { isFavorite, addFavorite, removeFavorite } = get();
        if (isFavorite(station.id)) {
          removeFavorite(station.id);
        } else {
          addFavorite(station);
        }
      },

      isFavorite: (stationId) => get().favorites.some((f) => f.id === stationId),

      recordPlay: (stationId) =>
        set({
          favorites: get().favorites.map((f) =>
            f.id === stationId ? { ...f, playCount: f.playCount + 1 } : f,
          ),
        }),

      setSortOption: (option) => set({ sortOption: option }),
    }),
    {
      name: 'favorites-storage',
      storage: appStorage,
    },
  ),
);
