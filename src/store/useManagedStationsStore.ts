import { create } from 'zustand';
import { ManagedStation, StationInput } from '../types/station';
import {
  addManagedStation,
  importManagedStations,
  loadManagedStations,
  removeManagedStation,
  verifyAdmin,
} from '../services/managedStations';

type LoadStatus = 'idle' | 'loading' | 'ready' | 'error';

interface ManagedStationsState {
  stations: ManagedStation[];
  status: LoadStatus;
  error: string | null;
  /** Goes up whenever the list changes, so Home rows look again. */
  version: number;
  /**
   * The admin password while Admin is unlocked. Memory only: never saved on the device, so
   * closing the app locks Admin again.
   */
  adminPassword: string | null;
  load: () => Promise<void>;
  unlock: (password: string) => Promise<void>;
  lock: () => void;
  add: (station: StationInput) => Promise<void>;
  importList: (stations: StationInput[]) => Promise<{ added: number; skipped: string[] }>;
  remove: (id: string) => Promise<void>;
}

const message = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong. Try again.';

/** Stations added in the hidden Admin screen (owner, 2026-12-18); not saved on the device. */
export const useManagedStationsStore = create<ManagedStationsState>((set, get) => {
  const changed = (stations: ManagedStation[]) =>
    set((state) => ({ stations, status: 'ready', error: null, version: state.version + 1 }));
  const password = () => {
    const value = get().adminPassword;
    if (!value) throw new Error('Unlock Admin first.');
    return value;
  };
  // A wrong or changed password locks Admin, so the owner is asked again.
  const guard = async <T>(work: () => Promise<T>): Promise<T> => {
    try {
      return await work();
    } catch (error) {
      if ((error as { status?: number }).status === 401) set({ adminPassword: null });
      throw error;
    }
  };

  return {
    stations: [],
    status: 'idle',
    error: null,
    version: 0,
    adminPassword: null,
    load: async () => {
      set({ status: 'loading', error: null });
      try {
        changed(await loadManagedStations());
      } catch (error) {
        set({ status: 'error', error: message(error) });
      }
    },
    unlock: async (value) => {
      await verifyAdmin(value);
      set({ adminPassword: value });
    },
    lock: () => set({ adminPassword: null }),
    add: (station) => guard(async () => changed(await addManagedStation(password(), station))),
    importList: (stations) =>
      guard(async () => {
        const result = await importManagedStations(password(), stations);
        changed(result.stations);
        return { added: result.added, skipped: result.skipped };
      }),
    remove: (id) => guard(async () => changed(await removeManagedStation(password(), id))),
  };
});
