/**
 * The website's version of `platform.ts` (owner approved the website, 2026-12-17).
 * See that file for what each value means.
 */

export const HTTPS_STREAMS_ONLY = true;

export const CAN_SET_USER_AGENT = false;

export const ONE_STATION_PER_PLAYER = true;

/**
 * The browser's own online flag. It answers at once, so a tap on play still counts as the
 * user's tap when the stream starts (browsers block sound that starts later than that).
 */
export const isOnline = (): Promise<boolean> =>
  Promise.resolve(typeof navigator === 'undefined' || navigator.onLine !== false);

/**
 * Next and previous on the lock screen and in the browser's media controls. The player
 * holds one station only, so they are routed back to the app, which picks the station.
 */
export function bindExternalSkip(onSkip: (direction: 1 | -1) => void): void {
  const session = typeof navigator === 'undefined' ? undefined : navigator.mediaSession;
  if (!session) return;
  try {
    session.setActionHandler('nexttrack', () => onSkip(1));
    session.setActionHandler('previoustrack', () => onSkip(-1));
  } catch {
    // An older browser without these actions keeps the in-app buttons only.
  }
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

/** iPhone or iPad Safari (or Chrome) that has not been opened from the Home Screen. */
export function shouldOfferInstall(): boolean {
  if (typeof navigator === 'undefined' || typeof window === 'undefined') return false;
  const ua = navigator.userAgent;
  const isIos =
    /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone =
    (navigator as Navigator & { standalone?: boolean }).standalone === true ||
    window.matchMedia?.('(display-mode: standalone)').matches === true;
  return isIos && !standalone;
}
