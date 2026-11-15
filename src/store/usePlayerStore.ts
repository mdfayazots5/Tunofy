import { create } from 'zustand';
import { PlaybackState, Station } from '../types/station';

interface PlayerState {
  currentStation: Station | null;
  playbackState: PlaybackState;
  isBuffering: boolean;
  error: string | null;

  /** Called by the audio service only. Screens start playback through `useAudioPlayer`. */
  setStation: (station: Station) => void;
  setPlaybackState: (state: PlaybackState) => void;
  setBuffering: (isBuffering: boolean) => void;
  setError: (error: string) => void;
  clearPlayer: () => void;
}

export const usePlayerStore = create<PlayerState>((set) => ({
  currentStation: null,
  playbackState: 'idle',
  isBuffering: false,
  error: null,

  setStation: (station) =>
    set({ currentStation: station, playbackState: 'loading', isBuffering: true, error: null }),
  setPlaybackState: (state) => set({ playbackState: state, error: null }),
  setBuffering: (isBuffering) => set({ isBuffering }),
  setError: (error) => set({ error, playbackState: 'error', isBuffering: false }),
  clearPlayer: () =>
    set({ currentStation: null, playbackState: 'idle', isBuffering: false, error: null }),
}));
