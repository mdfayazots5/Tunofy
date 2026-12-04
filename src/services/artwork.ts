import { Image } from 'react-native';
import { Asset } from 'expo-asset';
import { artworkTemplateFor } from '../constants/artworkTemplates';
import { Station } from '../types/station';

/**
 * Picks the picture shown on the lock screen and in the notification panel.
 *
 * The station's own logo is used when it loads. Otherwise (no logo, a dead link, or a
 * format the system media controls cannot decode, such as SVG or ICO) the station gets one
 * of the 100 bundled templates, chosen by its name, the same one the app shows. The
 * template is copied from the app bundle to a local file, because the media controls only
 * accept an image address, not a bundled resource.
 */

const LOGO_CHECK_TIMEOUT_MS = 3000;
/** Formats the Android and iOS media controls cannot decode. */
const UNSUPPORTED_LOGO = /\.(svg|ico)(\?.*)?$/i;

const logoChecks = new Map<string, Promise<boolean>>();
const templateFiles = new Map<number, Promise<string | undefined>>();
const resolved = new Map<string, string | undefined>();

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve(fallback);
      },
    );
  });
}

function logoLoads(uri: string): Promise<boolean> {
  if (UNSUPPORTED_LOGO.test(uri)) return Promise.resolve(false);
  let check = logoChecks.get(uri);
  if (!check) {
    check = withTimeout(Image.prefetch(uri), LOGO_CHECK_TIMEOUT_MS, false);
    logoChecks.set(uri, check);
  }
  return check;
}

function templateFile(station: Station): Promise<string | undefined> {
  const moduleId = artworkTemplateFor(station.name);
  let file = templateFiles.get(moduleId);
  if (!file) {
    const asset = Asset.fromModule(moduleId);
    file = asset
      .downloadAsync()
      .then((loaded) => loaded.localUri ?? loaded.uri)
      .catch(() => {
        // Allow a later attempt; the controls simply show no picture this time.
        templateFiles.delete(moduleId);
        return undefined;
      });
    templateFiles.set(moduleId, file);
  }
  return file;
}

/** The picture already worked out for this station, if any, without waiting. */
export function knownArtworkFor(station: Station): string | undefined {
  return resolved.get(station.id);
}

/** Works out the lock-screen picture for a station. Never rejects. */
export async function lockScreenArtworkFor(station: Station): Promise<string | undefined> {
  if (resolved.has(station.id)) return resolved.get(station.id);
  const artwork =
    station.logo && (await logoLoads(station.logo)) ? station.logo : await templateFile(station);
  if (artwork) resolved.set(station.id, artwork);
  return artwork;
}
