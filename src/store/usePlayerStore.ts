import { create } from 'zustand';
import { PlaybackErrorKind, PlaybackState, Station } from '../types/station';

interface PlayerState {
  currentStation: Station | null;
  playbackState: PlaybackState;
  isBuffering: boolean;
  error: string | null;
  /** What kind of failure `error` describes; null when there is no error. */
  errorKind: PlaybackErrorKind | null;
  /**
   * The stations "next" and "previous" move through: the list the current station was
   * started from, or stations like it. It is not a queue of songs — radio is live.
   */
  stationList: Station[];
  /** When the sleep timer will pause playback (ISO time), or null when it is off. */
  sleepTimerEndsAt: string | null;
  /**
   * Repeat for stations: when on, "next" on the last station goes back to the first (and
   * "previous" on the first goes to the last). When off, the list stops at its ends.
   */
  repeatStations: boolean;

  /** Called by the audio service only. Screens start playback through `useAudioPlayer`. */
  setStation: (station: Station) => void;
  setPlaybackState: (state: PlaybackState) => void;
  setBuffering: (isBuffering: boolean) => void;
  setError: (error: string, kind?: PlaybackErrorKind) => void;
  setStationList: (stations: Station[]) => void;
  setSleepTimerEndsAt: (endsAt: string | null) => void;
  setRepeatStations: (repeat: boolean) => void;
  clearPlayer: () => void;
}

export const usePlayerStore = create<PlayerState>((set) => ({
  currentStation: null,
  playbackState: 'idle',
  isBuffering: false,
  error: null,
  errorKind: null,
  stationList: [],
  sleepTimerEndsAt: null,
  repeatStations: true,

  setStation: (station) =>
    set({
      currentStation: station,
      playbackState: 'loading',
      isBuffering: true,
      error: null,
      errorKind: null,
    }),
  setPlaybackState: (state) => set({ playbackState: state, error: null, errorKind: null }),
  setBuffering: (isBuffering) => set({ isBuffering }),
  setError: (error, kind = 'stream') =>
    set({ error, errorKind: kind, playbackState: 'error', isBuffering: false }),
  setStationList: (stationList) => set({ stationList }),
  setSleepTimerEndsAt: (sleepTimerEndsAt) => set({ sleepTimerEndsAt }),
  setRepeatStations: (repeatStations) => set({ repeatStations }),
  clearPlayer: () =>
    set({
      currentStation: null,
      playbackState: 'idle',
      isBuffering: false,
      error: null,
      errorKind: null,
      stationList: [],
      sleepTimerEndsAt: null,
    }),
}));

/**
 * The station "next" (1) or "previous" (-1) would move to, or null when there is none:
 * a single-station list, or the end of the list with repeat off.
 */
export function stationInDirection(
  state: Pick<PlayerState, 'stationList' | 'currentStation' | 'repeatStations'>,
  direction: 1 | -1,
): Station | null {
  const { stationList, currentStation, repeatStations } = state;
  if (!currentStation || stationList.length < 2) return null;
  const index = stationList.findIndex((item) => item.id === currentStation.id);
  const target = index + direction;
  if (target < 0 || target >= stationList.length) {
    if (!repeatStations) return null;
    return stationList[(target + stationList.length) % stationList.length];
  }
  return stationList[target];
}
