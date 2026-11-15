import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { appStorage } from '../services/storage';

interface AppState {
  /** Saved on the phone: the intro slides have been shown. */
  onboardingSeen: boolean;
  /** In memory only: saved data has been loaded and the splash can go away. */
  startupResolved: boolean;
  setOnboardingSeen: (seen: boolean) => void;
  setStartupResolved: (resolved: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      onboardingSeen: false,
      startupResolved: false,
      setOnboardingSeen: (seen) => set({ onboardingSeen: seen }),
      setStartupResolved: (resolved) => set({ startupResolved: resolved }),
    }),
    {
      name: 'app-storage',
      storage: appStorage,
      partialize: (state) => ({ onboardingSeen: state.onboardingSeen }) as AppState,
    },
  ),
);
