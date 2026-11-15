import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { appStorage } from '../services/storage';
import { FilterState } from '../types/search';

interface SearchState {
  filters: FilterState;
  setFilters: (filters: Partial<FilterState>) => void;
  resetFilters: () => void;
}

const initialFilters: FilterState = {
  genres: [],
  languages: [],
  countries: [],
  sortBy: 'popularity',
  minBitrate: 0,
};

export const useSearchStore = create<SearchState>()(
  persist(
    (set) => ({
      filters: initialFilters,
      setFilters: (filters) =>
        set((state) => ({
          filters: { ...state.filters, ...filters },
        })),
      resetFilters: () => set({ filters: initialFilters }),
    }),
    {
      name: 'tunofy-search-storage',
      storage: appStorage,
    }
  )
);
