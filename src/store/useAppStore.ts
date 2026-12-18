import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { appStorage } from '../services/storage';

interface AppState {
  /** Saved on the phone: the intro slides have been shown. */
  onboardingSeen: boolean;
  /** Saved on the device: the website's "Add to Home Screen" card was closed. */
  installHintDismissed: boolean;
  /** In memory only: saved data has been loaded and the splash can go away. */
  startupResolved: boolean;
  /** In memory only: "Open Tunofy" was pressed on the website's landing page this visit. */
  landingPassed: boolean;
  setOnboardingSeen: (seen: boolean) => void;
  dismissInstallHint: () => void;
  setStartupResolved: (resolved: boolean) => void;
  passLanding: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      onboardingSeen: false,
      installHintDismissed: false,
      startupResolved: false,
      landingPassed: false,
      setOnboardingSeen: (seen) => set({ onboardingSeen: seen }),
      dismissInstallHint: () => set({ installHintDismissed: true }),
      setStartupResolved: (resolved) => set({ startupResolved: resolved }),
      passLanding: () => set({ landingPassed: true }),
    }),
    {
      name: 'app-storage',
      storage: appStorage,
      partialize: (state) =>
        ({
          onboardingSeen: state.onboardingSeen,
          installHintDismissed: state.installHintDismissed,
        }) as AppState,
    },
  ),
);
