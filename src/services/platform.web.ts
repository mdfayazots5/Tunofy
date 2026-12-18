/**
 * The website's version of `platform.ts` (owner approved the website, 2026-12-17).
 * See that file for what each value means.
 */

export const HTTPS_STREAMS_ONLY = true;

export const CAN_SET_USER_AGENT = false;

export const ONE_STATION_PER_PLAYER = true;
/** Every screen has its own web address, so Back, refresh and shared links work. */
export const USES_WEB_ADDRESSES = true;
/** iPhones and computers have no FM receiver, so the Offline FM guide is hidden (owner, 2026-12-17). */
export const OFFERS_OFFLINE_FM = false;

/**
 * The browser's own online flag. It answers at once, so a tap on play still counts as the
 * user's tap when the stream starts (browsers block sound that starts later than that).
 */
export const isOnline = (): Promise<boolean> =>
  Promise.resolve(typeof navigator === 'undefined' || navigator.onLine !== false);

/**
 * The website keeps a paused station loaded, so the browser's media notification stays
 * with its Play button (dropping the player would remove the notification). Play there
 * reconnects to the live stream, like the in-app Play button.
 */
export const KEEPS_PAUSED_PLAYER = true;
/** The website builds a fresh player for Play after a pause (it holds one station only). */
export const RECONNECTS_IN_PLACE = false;

/** What the buttons outside the app (notification panel, lock screen, keyboard keys) do. */
export interface ExternalControls {
  play: () => void;
  pause: () => void;
  stop: () => void;
  skip: (direction: 1 | -1) => void;
}

let livePositionOnly = false;

/**
 * Radio is live: there is no length and nothing to seek. The audio library reports a
 * length whenever a stream claims one, which showed a made-up "00:00 / 04:00" bar in the
 * notification. Every position update is turned into "no position" instead.
 */
function keepPositionLive(session: MediaSession) {
  if (livePositionOnly || typeof session.setPositionState !== 'function') return;
  livePositionOnly = true;
  const clearPosition = session.setPositionState.bind(session);
  session.setPositionState = () => clearPosition();
  try {
    clearPosition();
  } catch {
    // An older browser without position state shows no bar anyway.
  }
}

/**
 * Connects the buttons in the browser's media notification to the app. The audio library
 * would otherwise play and pause its own player behind the app's back, offer seeking on
 * a live stream, and skip within a player that holds one station only.
 */
export function bindExternalControls(controls: ExternalControls): void {
  const session = typeof navigator === 'undefined' ? undefined : navigator.mediaSession;
  if (!session) return;
  keepPositionLive(session);
  const handlers: [MediaSessionAction, MediaSessionActionHandler | null][] = [
    ['play', () => controls.play()],
    ['pause', () => controls.pause()],
    ['stop', () => controls.stop()],
    ['nexttrack', () => controls.skip(1)],
    ['previoustrack', () => controls.skip(-1)],
    ['seekto', null],
    ['seekforward', null],
    ['seekbackward', null],
  ];
  handlers.forEach(([action, handler]) => {
    try {
      session.setActionHandler(action, handler);
    } catch {
      // A browser without this action keeps the in-app buttons only.
    }
  });
}

/**
 * "Remember on this device" (owner, 2026-12-17): there is no account, so the browser's
 * storage is the only copy of the user's details, favorites and history. Safari may clear a
 * website's storage after 7 days without a visit; asking for persistent storage prevents
 * that where the browser allows it (a Home Screen app is exempt anyway).
 */
export function keepSavedDataOnDevice(): void {
  const storage = typeof navigator === 'undefined' ? undefined : navigator.storage;
  if (!storage?.persist) return;
  storage
    .persisted()
    .then((already) => (already ? true : storage.persist()))
    // Not granted: the data still saves; the browser just may clear it some day.
    .catch(() => undefined);
}

let refusalListener: (() => void) | null = null;
let watchingRefusals = false;

/**
 * Browsers refuse to start sound that a person did not start with a tap (for example when
 * a station resumes after the Home Screen app is reopened). The audio library swallows that
 * refusal, so the player would show "Connecting…" until it timed out. Every play() call is
 * watched here instead, and a refusal is reported at once so the player can offer
 * "Tap to play".
 */
export function watchPlaybackRefusal(onRefused: () => void): void {
  refusalListener = onRefused;
  if (watchingRefusals || typeof HTMLMediaElement === 'undefined') return;
  watchingRefusals = true;
  const originalPlay = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function play(this: HTMLMediaElement) {
    const attempt = originalPlay.call(this);
    attempt.catch((error: unknown) => {
      if (error instanceof DOMException && error.name === 'NotAllowedError') refusalListener?.();
    });
    return attempt;
  };
}

/** Opened from the Home Screen icon (an installed web app), not in a browser tab. */
function isInstalledApp(): boolean {
  if (typeof navigator === 'undefined' || typeof window === 'undefined') return false;
  return (
    (navigator as Navigator & { standalone?: boolean }).standalone === true ||
    window.matchMedia?.('(display-mode: standalone)').matches === true
  );
}

/** iPhone or iPad Safari (or Chrome) that has not been opened from the Home Screen. */
export function shouldOfferInstall(): boolean {
  if (typeof navigator === 'undefined' || typeof window === 'undefined') return false;
  const ua = navigator.userAgent;
  const isIos =
    /iPhone|iPad|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return isIos && !isInstalledApp();
}

/**
 * The landing page (owner, 2026-12-18) is for people who find Tunofy in a browser. Opened
 * from the Home Screen icon, Tunofy is already installed, so it goes straight in.
 */
export function shouldShowLanding(): boolean {
  if (typeof window === 'undefined') return false;
  return !isInstalledApp();
}
