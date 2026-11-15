import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { appStorage } from '../services/storage';
import { HistoryEntry } from '../types/library';
import { Station } from '../types/station';

const MAX_ENTRIES = 100;

interface HistoryState {
  history: HistoryEntry[];
  addHistoryEntry: (station: Station) => void;
  clearHistory: () => void;
}

export interface HistoryGroup {
  title: string;
  data: HistoryEntry[];
}

export function groupHistory(history: HistoryEntry[]): HistoryGroup[] {
  const groups: Record<string, HistoryEntry[]> = {
    Today: [],
    Yesterday: [],
    'This Week': [],
    Earlier: [],
  };

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const thisWeek = new Date(today);
  thisWeek.setDate(thisWeek.getDate() - 7);

  history.forEach((entry) => {
    const playedDate = new Date(entry.playedAt);
    if (playedDate >= today) {
      groups.Today.push(entry);
    } else if (playedDate >= yesterday) {
      groups.Yesterday.push(entry);
    } else if (playedDate >= thisWeek) {
      groups['This Week'].push(entry);
    } else {
      groups.Earlier.push(entry);
    }
  });

  return Object.entries(groups)
    .filter(([, data]) => data.length > 0)
    .map(([title, data]) => ({ title, data }));
}

/** The most recent stations, each station once. */
export function recentStations(history: HistoryEntry[], limit: number): Station[] {
  const seen = new Set<string>();
  const result: Station[] = [];
  for (const entry of history) {
    if (seen.has(entry.station.id)) continue;
    seen.add(entry.station.id);
    result.push(entry.station);
    if (result.length >= limit) break;
  }
  return result;
}

export const useHistoryStore = create<HistoryState>()(
  persist(
    (set, get) => ({
      history: [],

      addHistoryEntry: (station) => {
        // Playing the same station again today moves it to the top instead of repeating it.
        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);
        const rest = get().history.filter(
          (h) => !(h.station.id === station.id && new Date(h.playedAt) >= startOfToday),
        );
        const entry: HistoryEntry = {
          id: `${station.id}-${Date.now()}`,
          station,
          playedAt: new Date().toISOString(),
        };
        set({ history: [entry, ...rest].slice(0, MAX_ENTRIES) });
      },

      clearHistory: () => set({ history: [] }),
    }),
    {
      name: 'history-storage',
      storage: appStorage,
    },
  ),
);
