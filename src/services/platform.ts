import { Share } from 'react-native';
import NetInfo from '@react-native-community/netinfo';

/**
 * What differs between the phone app and the website. This file is the phone app's
 * version; Metro builds the website with `platform.web.ts` instead. Only services import
 * it, so screens and components never branch on the platform.
 */

/**
 * The website is served over HTTPS, and browsers refuse to play `http://` audio on an
 * HTTPS page. The phone app plays both.
 */
export const HTTPS_STREAMS_ONLY = false;

/** The phone app names itself to the station directory; a browser sends its own name. */
export const CAN_SET_USER_AGENT = true;

/**
 * A browser player downloads the next track in advance. On live radio that would keep a
 * second stream open, so the website gives the player only the station that is playing.
 * The phone app needs the whole list for next and previous on the lock screen.
 */
export const ONE_STATION_PER_PLAYER = false;

/** The phone app has no web addresses; screens are opened from inside the app only. */
export const USES_WEB_ADDRESSES = false;

/** The Offline FM guide applies to phones with an FM chip (Android); the website hides it. */
export const OFFERS_OFFLINE_FM = true;

/**
 * Where the stations added in Admin are kept (owner, 2026-12-18). The phone app asks the
 * Tunofy website's server; the website asks its own address.
 */
export const STATIONS_API_URL = 'https://tunofy.netlify.app/api/stations';

/**
 * Hands text to the user to copy. The phone app has no clipboard package, so it opens the
 * share sheet, which offers Copy (and sending it straight to another app).
 */
export const copyText = (text: string): Promise<'copied' | 'shared' | 'failed'> =>
  Share.share({ message: text })
    .then((): 'shared' => 'shared')
    .catch((): 'failed' => 'failed');

/**
 * True unless the phone reports it is offline (an unknown state is treated as online). After a
 * long time in the background the remembered state can be old, so "offline" is checked again.
 */
export const isOnline = (): Promise<boolean> =>
  NetInfo.fetch()
    .then((state) => (state.isConnected === false ? NetInfo.refresh() : state))
    .then((state) => state.isConnected !== false)
    .catch(() => true);

/**
 * A paused station stays loaded (owner, 2026-12-18), so the lock screen and notification
 * panel keep the station with a Play button. Dropping the player removed them.
 */
export const KEEPS_PAUSED_PLAYER = true;

/**
 * Play after a pause reloads the held player's stream instead of building a new player.
 * The notification panel belongs to the player, and Android may refuse to show a new one
 * when Play is pressed while the app is in the background.
 */
export const RECONNECTS_IN_PLACE = true;

/** What the buttons outside the app do (notification panel, lock screen). */
export interface ExternalControls {
  play: () => void;
  pause: () => void;
  stop: () => void;
  skip: (direction: 1 | -1) => void;
}

/**
 * Connects the buttons outside the app to it. On the phone the audio library's playlist
 * handles them itself and reports back through its status events, so there is nothing to do.
 */
export function bindExternalControls(_controls: ExternalControls): void {
  // Handled natively by the playlist player.
}

/**
 * Asks the system to keep the saved data (details, favorites, history, settings) for good.
 * The phone app's own storage is never cleared by the system, so there is nothing to ask.
 */
export function keepSavedDataOnDevice(): void {
  // App storage is permanent until the app is deleted.
}

/**
 * Calls `onRefused` when the system refuses to start sound that the user did not start
 * with a tap. Phones never refuse the app's own player, so there is nothing to watch.
 */
export function watchPlaybackRefusal(_onRefused: () => void): void {
  // Native playback is never blocked this way.
}

/** True where the user should be shown how to install Tunofy. Never in the phone app. */
export function shouldOfferInstall(): boolean {
  return false;
}

/** The landing page is the website's (owner, 2026-12-18); the phone app opens straight in. */
export function shouldShowLanding(): boolean {
  return false;
}
