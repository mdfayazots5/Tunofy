import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage } from 'zustand/middleware';
import { keepSavedDataOnDevice } from './platform';

/**
 * The one on-device storage adapter. Every persisted store uses this, so everything the
 * app remembers lives in the app's own private storage on the phone and nowhere else.
 */
export const appStorage = createJSONStorage(() => AsyncStorage);

interface PersistedStore {
  persist: {
    hasHydrated: () => boolean;
    rehydrate: () => Promise<void> | void;
  };
}

/** Load saved data or reject so startup can show Retry without discarding it. */
export function waitForHydration(stores: PersistedStore[]): Promise<void> {
  keepSavedDataOnDevice();
  return Promise.all(
    stores.map(async (store) => {
      if (store.persist.hasHydrated()) return;
      // Zustand consumes hydration errors internally; its promise alone does not
      // indicate success. A failed read/parse leaves hasHydrated() false.
      await store.persist.rehydrate();
      if (!store.persist.hasHydrated()) {
        throw new Error(
          'Could not load your saved data. Your data has not been removed. Try again.',
        );
      }
    }),
  ).then(() => undefined);
}
