import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { appStorage } from '../services/storage';
import { ThemeMode } from '@theme/types';
import { AppSize } from '@theme/tokens';

interface ThemeState {
  mode: ThemeMode;
  /** How large text and station cards are drawn. Saved on this phone only. */
  appSize: AppSize;
  setMode: (mode: ThemeMode) => void;
  setAppSize: (appSize: AppSize) => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      mode: 'system',
      appSize: 'default',
      setMode: (mode) => set({ mode }),
      setAppSize: (appSize) => set({ appSize }),
    }),
    {
      name: 'theme-storage',
      storage: appStorage,
    }
  )
);
