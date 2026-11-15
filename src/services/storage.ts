import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage } from 'zustand/middleware';

/**
 * The one on-device storage adapter. Every persisted store uses this, so everything the
 * app remembers lives in the app's own private storage on the phone and nowhere else.
 */
export const appStorage = createJSONStorage(() => AsyncStorage);

interface PersistedStore {
  persist: {
    hasHydrated: () => boolean;
    onFinishHydration: (listener: () => void) => () => void;
  };
}

/** Resolves once every given store has loaded its saved data from the phone. */
export function waitForHydration(stores: PersistedStore[]): Promise<void> {
  return Promise.all(
    stores.map(
      (store) =>
        new Promise<void>((resolve) => {
          if (store.persist.hasHydrated()) {
            resolve();
            return;
          }
          const unsubscribe = store.persist.onFinishHydration(() => {
            unsubscribe();
            resolve();
          });
        }),
    ),
  ).then(() => undefined);
}
