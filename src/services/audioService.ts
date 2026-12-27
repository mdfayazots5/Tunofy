import { PermissionsAndroid, Platform } from 'react-native';
import {
  AudioPlaylist,
  AudioPlaylistStatus,
  createAudioPlaylist,
  setAudioModeAsync,
} from 'expo-audio';
import { stationInDirection, usePlayerStore } from '../store/usePlayerStore';
import { useHistoryStore } from '../store/useHistoryStore';
import { useFavoritesStore } from '../store/useFavoritesStore';
import { getSimilarStations, reportStationClick } from './radioBrowser';
import { knownArtworkFor, lockScreenArtworkFor } from './artwork';
import {
  bindExternalControls,
  isOnline,
  KEEPS_PAUSED_PLAYER,
  ONE_STATION_PER_PLAYER,
  RECONNECTS_IN_PLACE,
  watchPlaybackRefusal,
} from './platform';
import { Station } from '../types/station';

/**
 * The only module that touches the audio library. Screens never import `expo-audio`;
 * they call `useAudioPlayer()` and read `usePlayerStore`.
 *
 * A station is a live stream: one station plays at a time, and there is no seeking.
 * "Next" and "previous" switch to another station; they never move within a stream.
 *
 * Playback runs on the audio library's *playlist* player, one track per station in
 * `stationList`. That is not a queue of songs: the library only shows next and previous
 * buttons on the lock screen and in the notification panel for a playlist, so the list of
 * stations is handed to it. A press there switches track natively and arrives here as
 * `trackChanged`.
 */

/** How long one attempt to connect may stay silent before it counts as failed. */
const CONNECT_TIMEOUT_MS = 10000;

/**
 * The waits before each silent retry of a station that failed or dropped. The listener sees
 * only the spinner; the error and Try Again appear after the last one fails.
 */
const RETRY_DELAYS_MS = [0, 2000, 5000];

/** After a pause this long the held connection is not trusted: Play builds a new player. */
const STALE_PAUSE_MS = 5 * 60 * 1000;

const STREAM_FAILED = 'This station is not responding right now. Try again or pick another one.';
const NEEDS_TAP = 'Your browser needs a tap to start the sound.';
const NO_INTERNET =
  'No internet connection. Radio plays over the internet; try again once you are back online.';

export interface PlaybackDiagnostics {
  activeStationCount: 0 | 1;
  currentStation: string | null;
  playerAllocated: boolean;
}

/**
 * What the lock screen and notification panel show. The picture is the station's logo or,
 * without a usable one, its artwork template (see `artwork.ts`). Until that is worked out,
 * the picture already known for the station is used, so the text never waits for an image.
 */
const lockScreenMetadata = (station: Station, artworkUrl = knownArtworkFor(station)) => ({
  title: station.name,
  artist: [station.genre, station.country].filter(Boolean).join(' • ') || 'Live radio',
  albumTitle: 'Tunofy',
  artworkUrl,
});

const loopMode = (repeat: boolean) => (repeat ? 'all' : 'none');

/**
 * Status events from the audio library arrive a little late. A "playing" event this soon
 * after the app paused is the tail of the stream that was just paused, not a Play press on
 * the lock screen.
 */
const PAUSE_SETTLE_MS = 1500;

class AudioService {
  private playlist: AudioPlaylist | null = null;
  /** The stations loaded into `playlist`, in track order. */
  private tracks: Station[] = [];
  private subscriptions: { remove: () => void }[] = [];
  private connectTimer: ReturnType<typeof setTimeout> | null = null;
  private audioModeReady: Promise<void> | null = null;
  private wantsToPlay = false;
  private openRequestId = 0;
  private sleepTimer: ReturnType<typeof setTimeout> | null = null;
  private askedForNotifications = false;
  private pausedAt = 0;
  /** Until then a "playing" event is the tail of the stream the app has just paused. */
  private ignorePlayUntil = 0;
  /** The paused player's connection failed, so it cannot be started again. */
  private heldFailed = false;
  private retries = 0;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    // The website only: the browser would not start sound without a tap. Say so at once
    // and offer a Play button, instead of "Connecting…" until the timeout.
    watchPlaybackRefusal(() => {
      if (!this.playlist || !this.wantsToPlay) return;
      this.wantsToPlay = false;
      this.release();
      usePlayerStore.getState().setError(NEEDS_TAP, 'needs-tap');
    });
  }

  /**
   * Android 13+ only shows the player controls in the notification panel and on the lock
   * screen once the user allows notifications. Asked once per app start, the first time a
   * station is played, so the reason is obvious. Tunofy sends no other notifications.
   * Owner-approved permission, 2026-11-15.
   */
  private askForNotifications() {
    if (this.askedForNotifications) return;
    this.askedForNotifications = true;
    if (Platform.OS !== 'android' || Number(Platform.Version) < 33) return;
    PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS)
      // Playback works without it; only the controls outside the app are missing.
      .catch(() => undefined);
  }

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

  private startConnectTimer(playlist: AudioPlaylist) {
    this.clearConnectTimer();
    this.connectTimer = setTimeout(() => {
      if (this.playlist !== playlist || !this.wantsToPlay || playlist.playing) return;
      this.connectionFailed();
    }, CONNECT_TIMEOUT_MS);
  }

  private clearRetryTimer() {
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
  }

  /** Forgets earlier failures: the listener asked for something new, or the sound is back. */
  private cancelRetries() {
    this.clearRetryTimer();
    this.retries = 0;
  }

  private detachListeners() {
    this.subscriptions.forEach((subscription) => subscription.remove());
    this.subscriptions = [];
  }

  /**
   * The stream did not start, or dropped. A failed player cannot be restarted, so each retry
   * builds a new one. The old one stays until then, keeping the notification on screen.
   */
  private connectionFailed(message = STREAM_FAILED, kind: 'stream' | 'offline' = 'stream') {
    const store = usePlayerStore.getState();
    const station = store.currentStation;
    const delay = RETRY_DELAYS_MS[this.retries];
    this.clearConnectTimer();
    this.clearRetryTimer();
    this.detachListeners();

    if (!station || delay === undefined) {
      this.wantsToPlay = false;
      this.retries = 0;
      this.release();
      store.setError(message, kind);
      return;
    }

    this.retries += 1;
    store.setStation(station);
    const requestId = ++this.openRequestId;
    const retry = () => {
      this.retryTimer = null;
      if (requestId === this.openRequestId) void this.open(station);
    };
    // No timer for the first retry: timers can be held back while the app is in the background.
    if (delay === 0) retry();
    else this.retryTimer = setTimeout(retry, delay);
  }

  private release() {
    this.clearConnectTimer();
    this.detachListeners();
    this.heldFailed = false;
    const playlist = this.playlist;
    this.playlist = null;
    this.tracks = [];
    if (!playlist) return;

    try {
      playlist.clearLockScreenControls();
    } catch {
      // Lock screen controls may already be detached.
    }
    try {
      playlist.pause();
    } catch {
      // The playlist may already be destroyed.
    }
    try {
      playlist.destroy();
    } catch {
      // The playlist may already be destroyed.
    }
  }

  getDiagnostics(): PlaybackDiagnostics {
    const station = usePlayerStore.getState().currentStation;
    return {
      activeStationCount: this.playlist && this.wantsToPlay ? 1 : 0,
      currentStation: station?.name ?? null,
      playerAllocated: this.playlist !== null,
    };
  }

  private handleStatus(playlist: AudioPlaylist, status: AudioPlaylistStatus) {
    if (this.playlist !== playlist) return;
    // The library sends this on a failed stream; its types leave it out.
    const failed = Boolean((status as AudioPlaylistStatus & { error?: unknown }).error);
    if (!this.wantsToPlay) {
      if (failed) this.heldFailed = true;
      else if (this.isOutsidePlay(playlist, status)) void this.playOutside();
      return;
    }
    if (failed) {
      this.connectionFailed();
      return;
    }
    const store = usePlayerStore.getState();

    if (
      !status.playing &&
      !status.isBuffering &&
      status.isLoaded &&
      !status.didJustFinish &&
      store.playbackState === 'playing'
    ) {
      // A call, another app, unplugged headphones or a notification/lock-screen pause.
      // The system has already stopped the sound.
      this.pausedBySystem();
      return;
    }

    if (status.playing && !status.isBuffering) {
      this.clearConnectTimer();
      this.cancelRetries();
      if (store.isBuffering) store.setBuffering(false);
      if (store.playbackState !== 'playing') store.setPlaybackState('playing');
      return;
    }

    // Asked to play but no sound yet: connecting, or the stream stalled.
    if (!store.isBuffering) store.setBuffering(true);
    if (!this.connectTimer) this.startConnectTimer(playlist);
  }

  /**
   * Play pressed on the lock screen, in the notification panel or on headphones while the
   * station is paused. The audio library starts the held player by itself, which would
   * replay the old buffer from where it paused; the app takes over and reconnects to "now".
   */
  private isOutsidePlay(playlist: AudioPlaylist, status: AudioPlaylistStatus): boolean {
    if (!KEEPS_PAUSED_PLAYER || !status.playing) return false;
    if (usePlayerStore.getState().playbackState !== 'paused') return false;
    if (Date.now() < this.ignorePlayUntil) return false;
    try {
      return playlist.playing;
    } catch {
      return false;
    }
  }

  /**
   * The sound was stopped from outside the app. The player is not paused again here: after a
   * call the audio library starts it by itself, and its own `pause` would cancel that.
   */
  private pausedBySystem() {
    if (!KEEPS_PAUSED_PLAYER || !RECONNECTS_IN_PLACE) {
      this.pause();
      return;
    }
    this.openRequestId += 1;
    this.wantsToPlay = false;
    this.cancelRetries();
    this.clearConnectTimer();
    this.pausedAt = Date.now();
    this.ignorePlayUntil = 0;
    const store = usePlayerStore.getState();
    store.setBuffering(false);
    store.setPlaybackState('paused');
  }

  /** The held player was started from outside: after a call, or by a Play button. */
  private async playOutside() {
    const { currentStation } = usePlayerStore.getState();
    const held = this.playlist;
    if (!currentStation) return;
    this.cancelRetries();
    if (RECONNECTS_IN_PLACE && held && (await this.reconnectHeld(held, currentStation))) return;
    await this.open(currentStation);
  }

  /**
   * Plays the held, paused station again, reloading its stream so it starts at "now".
   * Keeps the same player, so the lock screen and notification panel never disappear.
   * Returns false if that failed and a new player should be built instead.
   */
  private async reconnectHeld(playlist: AudioPlaylist, station: Station): Promise<boolean> {
    const requestId = ++this.openRequestId;
    this.wantsToPlay = true;
    usePlayerStore.getState().setStation(station);

    if (!(await isOnline())) {
      if (requestId === this.openRequestId) {
        this.wantsToPlay = false;
        try {
          playlist.pause();
        } catch {
          // Already stopped.
        }
        usePlayerStore.getState().setError(NO_INTERNET, 'offline');
      }
      return true;
    }
    // A newer pause, stop or station request happened meanwhile.
    if (requestId !== this.openRequestId || this.playlist !== playlist || !this.wantsToPlay) {
      return true;
    }

    try {
      playlist.skipTo(playlist.currentIndex);
      playlist.play();
      this.startConnectTimer(playlist);
      return true;
    } catch {
      return false;
    }
  }

  /** Everything that follows a station starting, however it was started. */
  private noteStationStarted(station: Station) {
    useHistoryStore.getState().addHistoryEntry(station);
    useFavoritesStore.getState().recordPlay(station.id);
    reportStationClick(station.id);
  }

  /**
   * The track changed inside the audio library. When the app asked for it, the store
   * already shows that station and there is nothing to do. Otherwise it was a next or
   * previous press on the lock screen or in the notification panel, and the app catches up.
   */
  private handleTrackChanged(playlist: AudioPlaylist, index: number) {
    if (this.playlist !== playlist || !this.wantsToPlay) return;
    const station = this.tracks[index];
    const store = usePlayerStore.getState();
    if (!station || store.currentStation?.id === station.id) return;

    this.cancelRetries();
    store.setStation(station);
    try {
      playlist.updateLockScreenMetadata(lockScreenMetadata(station));
    } catch {
      // The controls may have been detached while the track was changing.
    }
    this.showArtwork(playlist, station);
    this.startConnectTimer(playlist);
    this.noteStationStarted(station);
  }

  /**
   * Works out the station's picture and shows it on the lock screen and in the notification
   * panel, unless the playlist or the station changed in the meantime.
   */
  private showArtwork(playlist: AudioPlaylist, station: Station) {
    lockScreenArtworkFor(station)
      .then((artworkUrl) => {
        if (this.playlist !== playlist) return;
        if (usePlayerStore.getState().currentStation?.id !== station.id) return;
        playlist.updateLockScreenMetadata(lockScreenMetadata(station, artworkUrl));
      })
      // The controls may have been detached; the text is already shown.
      .catch(() => undefined);
  }

  /**
   * The stations to load into the player for this station: the list it was started from,
   * or just the station itself where the player holds one station (see `platform.ts`).
   */
  private tracksFor(station: Station): Station[] {
    const { stationList } = usePlayerStore.getState();
    if (ONE_STATION_PER_PLAYER || !stationList.some((item) => item.id === station.id)) {
      return [station];
    }
    return stationList;
  }

  /** True when the loaded playlist already holds exactly these stations, in this order. */
  private hasTracks(list: Station[]): boolean {
    return (
      this.tracks.length === list.length &&
      this.tracks.every((track, index) => track.id === list[index].id)
    );
  }

  private createPlaylist(list: Station[]): AudioPlaylist {
    const playlist = createAudioPlaylist({
      sources: list.map((item) => ({ uri: item.streamUrl })),
      updateInterval: 500,
      loop: loopMode(usePlayerStore.getState().repeatStations),
    });
    this.playlist = playlist;
    this.tracks = [...list];
    this.subscriptions = [
      playlist.addListener('playlistStatusUpdate', (status) => this.handleStatus(playlist, status)),
      playlist.addListener('trackChanged', ({ currentIndex }) =>
        this.handleTrackChanged(playlist, currentIndex),
      ),
    ];
    return playlist;
  }

  private async open(station: Station): Promise<boolean> {
    const requestId = ++this.openRequestId;
    const store = usePlayerStore.getState();
    // Detach the previous playlist before stopping it. Its queued native status
    // events must not turn this station change into an external Pause request.
    this.wantsToPlay = false;
    this.clearRetryTimer();
    this.release();
    this.wantsToPlay = true;
    store.setStation(station);

    // A live stream cannot play offline: say so at once instead of waiting for the
    // connection timeout, and never touch the audio library.
    if (!(await isOnline())) {
      if (requestId !== this.openRequestId) return false;
      // During a retry the network may only be switching: keep trying.
      if (this.retries > 0) {
        this.connectionFailed(NO_INTERNET, 'offline');
      } else {
        this.wantsToPlay = false;
        usePlayerStore.getState().setError(NO_INTERNET, 'offline');
      }
      return false;
    }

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

      const list = this.tracksFor(station);
      const index = list.findIndex((item) => item.id === station.id);

      const playlist = this.createPlaylist(list);
      if (playlist.currentIndex !== index) playlist.skipTo(index);
      playlist.setActiveForLockScreen(true, lockScreenMetadata(station), {
        showSeekBackward: false,
        showSeekForward: false,
        showNextTrack: true,
        showPreviousTrack: true,
        isLiveStream: true,
      });
      bindExternalControls({
        play: () => {
          if (this.playlist === playlist) this.resume();
        },
        pause: () => {
          if (this.playlist === playlist) this.pause();
        },
        stop: () => {
          if (this.playlist === playlist) this.stop();
        },
        skip: (direction) => {
          if (this.playlist === playlist) this.skip(direction);
        },
      });
      this.showArtwork(playlist, station);
      playlist.play();
      this.startConnectTimer(playlist);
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

  /**
   * Decides which stations "next" and "previous" move through: the list the station was
   * started from when there is one, otherwise stations like it from the directory.
   */
  private updateStationList(station: Station, list?: Station[]) {
    const store = usePlayerStore.getState();
    if (list && list.length > 1 && list.some((item) => item.id === station.id)) {
      const seen = new Set<string>();
      store.setStationList(list.filter((item) => !seen.has(item.id) && seen.add(item.id)));
      return;
    }
    if (store.stationList.some((item) => item.id === station.id)) return;

    store.setStationList([station]);
    getSimilarStations(station)
      .then((similar) => {
        const now = usePlayerStore.getState();
        const untouched = now.stationList.length === 1 && now.stationList[0].id === station.id;
        if (!untouched || similar.length === 0) return;
        now.setStationList([station, ...similar]);
        this.appendTracks(station, similar);
      })
      // Without similar stations the next and previous buttons simply stay disabled.
      .catch(() => undefined);
  }

  /** Adds stations after the one that is playing alone, without interrupting it. */
  private appendTracks(playing: Station, more: Station[]) {
    const playlist = this.playlist;
    if (ONE_STATION_PER_PLAYER) return;
    if (!playlist || this.tracks.length !== 1 || this.tracks[0].id !== playing.id) return;
    try {
      more.forEach((item) => playlist.add({ uri: item.streamUrl }));
      this.tracks = [playing, ...more];
    } catch {
      // The next play request rebuilds the playlist from the station list.
    }
  }

  /**
   * Starts a station. Stops whatever was playing before. `list` is the list it was chosen
   * from, which "next" and "previous" then move through.
   */
  async playStation(station: Station, list?: Station[]) {
    this.askForNotifications();
    this.updateStationList(station, list);
    const store = usePlayerStore.getState();
    const isNewStation = store.currentStation?.id !== station.id;
    if (
      !isNewStation &&
      this.wantsToPlay &&
      (store.playbackState === 'playing' || store.playbackState === 'loading') &&
      this.hasTracks(this.tracksFor(station))
    ) {
      return;
    }

    this.cancelRetries();
    const opened = await this.open(station);
    if (!opened) return;
    if (isNewStation) this.noteStationStarted(station);
  }

  pause() {
    const store = usePlayerStore.getState();
    if (!store.currentStation) return;
    this.openRequestId += 1;
    this.wantsToPlay = false;
    // Radio is live, so resuming always reconnects at "now". The paused player stays loaded
    // so the lock screen and notification panel keep the station and a Play button.
    this.pausedAt = Date.now();
    this.ignorePlayUntil = this.pausedAt + PAUSE_SETTLE_MS;
    // A player waiting for its retry has failed; there is nothing worth keeping.
    const waitingForRetry = this.retryTimer !== null;
    this.cancelRetries();
    if (KEEPS_PAUSED_PLAYER && this.playlist && !waitingForRetry) {
      this.clearConnectTimer();
      try {
        this.playlist.pause();
      } catch {
        this.release();
      }
    } else {
      this.release();
    }
    store.setBuffering(false);
    store.setPlaybackState('paused');
  }

  async resume() {
    const { currentStation } = usePlayerStore.getState();
    if (!currentStation) return;
    this.cancelRetries();
    const held = this.playlist;
    if (
      RECONNECTS_IN_PLACE &&
      held &&
      !this.heldFailed &&
      Date.now() - this.pausedAt < STALE_PAUSE_MS &&
      this.tracks[held.currentIndex]?.id === currentStation.id &&
      (await this.reconnectHeld(held, currentStation))
    ) {
      return;
    }
    await this.open(currentStation);
  }

  async togglePlayPause() {
    const { playbackState } = usePlayerStore.getState();
    if (playbackState === 'playing' || playbackState === 'loading') {
      this.pause();
    } else {
      await this.resume();
    }
  }

  /**
   * Moves to the next (1) or previous (-1) station in the current list. With repeat on it
   * wraps round at the ends; with repeat off it does nothing there.
   */
  async skip(direction: 1 | -1) {
    const target = stationInDirection(usePlayerStore.getState(), direction);
    if (target) await this.playStation(target);
  }

  /** Repeat for stations: whether next and previous wrap round at the ends of the list. */
  setRepeatStations(repeat: boolean) {
    usePlayerStore.getState().setRepeatStations(repeat);
    if (!this.playlist) return;
    try {
      // Keeps the lock-screen buttons in step with the buttons inside the app.
      this.playlist.loop = loopMode(repeat);
    } catch {
      // The next play request creates the playlist with the right mode.
    }
  }

  /** Pauses playback after the given minutes. `null` turns the timer off. */
  setSleepTimer(minutes: number | null) {
    if (this.sleepTimer) {
      clearTimeout(this.sleepTimer);
      this.sleepTimer = null;
    }
    const store = usePlayerStore.getState();
    if (minutes === null) {
      store.setSleepTimerEndsAt(null);
      return;
    }
    const durationMs = minutes * 60 * 1000;
    store.setSleepTimerEndsAt(new Date(Date.now() + durationMs).toISOString());
    this.sleepTimer = setTimeout(() => {
      this.sleepTimer = null;
      usePlayerStore.getState().setSleepTimerEndsAt(null);
      this.pause();
    }, durationMs);
  }

  /** Stops playback and clears the current station (the mini player disappears). */
  stop() {
    this.setSleepTimer(null);
    this.openRequestId += 1;
    this.wantsToPlay = false;
    this.cancelRetries();
    this.release();
    usePlayerStore.getState().clearPlayer();
  }
}

const audioService = new AudioService();

const controls = {
  playStation: (station: Station, list?: Station[]) => audioService.playStation(station, list),
  next: () => audioService.skip(1),
  previous: () => audioService.skip(-1),
  setSleepTimer: (minutes: number | null) => audioService.setSleepTimer(minutes),
  setRepeatStations: (repeat: boolean) => audioService.setRepeatStations(repeat),
  togglePlayPause: () => audioService.togglePlayPause(),
  retry: () => audioService.resume(),
  stop: () => audioService.stop(),
  getDiagnostics: () => audioService.getDiagnostics(),
};

/** Playback controls for screens and components. Safe to call from any number of them. */
export const useAudioPlayer = () => controls;
