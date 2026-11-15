import { AudioPlayer, AudioStatus, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { usePlayerStore } from '../store/usePlayerStore';
import { useHistoryStore } from '../store/useHistoryStore';
import { useFavoritesStore } from '../store/useFavoritesStore';
import { reportStationClick } from './radioBrowser';
import { Station } from '../types/station';

/**
 * The only module that touches the audio library. Screens never import `expo-audio`;
 * they call `useAudioPlayer()` and read `usePlayerStore`.
 *
 * A station is a live stream: there is one player, one station at a time, and no seeking.
 */

/** How long a stream may stay silent after "play" before it is reported as failed. */
const CONNECT_TIMEOUT_MS = 20000;

const STREAM_FAILED = 'This station is not responding right now. Try again or pick another one.';

export interface PlaybackDiagnostics {
  activeStationCount: 0 | 1;
  currentStation: string | null;
  playerAllocated: boolean;
}

class AudioService {
  private player: AudioPlayer | null = null;
  private subscription: { remove: () => void } | null = null;
  private connectTimer: ReturnType<typeof setTimeout> | null = null;
  private audioModeReady: Promise<void> | null = null;
  private wantsToPlay = false;
  private openRequestId = 0;

  private prepareAudioMode(): Promise<void> {
    if (!this.audioModeReady) {
      this.audioModeReady = setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: true,
        interruptionMode: 'doNotMix',
      }).catch((e) => {
        this.audioModeReady = null;
        throw e;
      });
    }
    return this.audioModeReady;
  }

  private clearConnectTimer() {
    if (this.connectTimer) {
      clearTimeout(this.connectTimer);
      this.connectTimer = null;
    }
  }

  private startConnectTimer(player: AudioPlayer) {
    this.clearConnectTimer();
    this.connectTimer = setTimeout(() => {
      if (this.player !== player || !this.wantsToPlay || player.playing) return;
      this.release();
      this.wantsToPlay = false;
      usePlayerStore.getState().setError(STREAM_FAILED);
    }, CONNECT_TIMEOUT_MS);
  }

  private release() {
    this.clearConnectTimer();
    this.subscription?.remove();
    this.subscription = null;
    const player = this.player;
    this.player = null;
    if (!player) return;

    try {
      player.clearLockScreenControls();
    } catch {
      // Lock screen controls may already be detached.
    }
    try {
      player.pause();
    } catch {
      // The player may already be released.
    }
    try {
      player.remove();
    } catch {
      // The player may already be removed from the audio module.
    }
    try {
      // remove() unregisters the player; release() frees its native audio resources.
      player.release();
    } catch {
      // The player may already be released.
    }
  }

  getDiagnostics(): PlaybackDiagnostics {
    const station = usePlayerStore.getState().currentStation;
    return {
      activeStationCount: this.player && this.wantsToPlay ? 1 : 0,
      currentStation: station?.name ?? null,
      playerAllocated: this.player !== null,
    };
  }

  private handleStatus(player: AudioPlayer, status: AudioStatus) {
    if (this.player !== player || !this.wantsToPlay) return;
    const store = usePlayerStore.getState();

    if (status.playing && !status.isBuffering) {
      this.clearConnectTimer();
      if (store.isBuffering) store.setBuffering(false);
      if (store.playbackState !== 'playing') store.setPlaybackState('playing');
      return;
    }

    // Asked to play but no sound yet: connecting, or the stream stalled.
    if (!store.isBuffering) store.setBuffering(true);
    if (!this.connectTimer) this.startConnectTimer(player);
  }

  private async open(station: Station): Promise<boolean> {
    const requestId = ++this.openRequestId;
    const store = usePlayerStore.getState();
    this.clearConnectTimer();
    this.wantsToPlay = true;
    try {
      this.player?.pause();
    } catch {
      // A previous stream may have ended while the new station was selected.
    }
    store.setStation(station);

    try {
      await this.prepareAudioMode();
      // A newer play, pause, or stop request may have happened while audio mode was set.
      if (
        requestId !== this.openRequestId ||
        usePlayerStore.getState().currentStation?.id !== station.id ||
        !this.wantsToPlay
      ) {
        return false;
      }

      const player = this.player ?? createAudioPlayer(null, { updateInterval: 500 });
      if (!this.player) {
        this.player = player;
        this.subscription = player.addListener('playbackStatusUpdate', (status) =>
          this.handleStatus(player, status),
        );
      }
      player.replace({ uri: station.streamUrl });
      player.setActiveForLockScreen(
        true,
        {
          title: station.name,
          artist: [station.genre, station.country].filter(Boolean).join(' • '),
          artworkUrl: station.logo || undefined,
        },
        { showSeekBackward: false, showSeekForward: false },
      );
      player.play();
      this.startConnectTimer(player);
      return true;
    } catch {
      // A stale request must never tear down or overwrite a newer player's state.
      if (requestId === this.openRequestId) {
        this.wantsToPlay = false;
        this.release();
        usePlayerStore.getState().setError(STREAM_FAILED);
      }
      return false;
    }
  }

  /** Starts a station. Stops whatever was playing before. */
  async playStation(station: Station) {
    const store = usePlayerStore.getState();
    const isNewStation = store.currentStation?.id !== station.id;
    if (
      !isNewStation &&
      this.wantsToPlay &&
      (store.playbackState === 'playing' || store.playbackState === 'loading')
    ) {
      return;
    }

    const opened = await this.open(station);
    if (!opened) return;
    if (isNewStation) {
      useHistoryStore.getState().addHistoryEntry(station);
      useFavoritesStore.getState().recordPlay(station.id);
      reportStationClick(station.id);
    }
  }

  pause() {
    const store = usePlayerStore.getState();
    if (!store.currentStation) return;
    this.openRequestId += 1;
    this.wantsToPlay = false;
    // Radio is live, so pausing drops the connection; resuming reconnects at "now".
    this.release();
    store.setBuffering(false);
    store.setPlaybackState('paused');
  }

  async resume() {
    const { currentStation } = usePlayerStore.getState();
    if (currentStation) await this.open(currentStation);
  }

  async togglePlayPause() {
    const { playbackState } = usePlayerStore.getState();
    if (playbackState === 'playing' || playbackState === 'loading') {
      this.pause();
    } else {
      await this.resume();
    }
  }

  /** Stops playback and clears the current station (the mini player disappears). */
  stop() {
    this.openRequestId += 1;
    this.wantsToPlay = false;
    this.release();
    usePlayerStore.getState().clearPlayer();
  }
}

const audioService = new AudioService();

const controls = {
  playStation: (station: Station) => audioService.playStation(station),
  togglePlayPause: () => audioService.togglePlayPause(),
  retry: () => audioService.resume(),
  stop: () => audioService.stop(),
  getDiagnostics: () => audioService.getDiagnostics(),
};

/** Playback controls for screens and components. Safe to call from any number of them. */
export const useAudioPlayer = () => controls;
