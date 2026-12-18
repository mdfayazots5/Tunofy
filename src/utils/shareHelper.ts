import { Share } from 'react-native';
import { Station } from '../types/station';
import { stationLink } from '../navigation/linking';

/**
 * Opens the share sheet for a station with a link to its page on the Tunofy website, which
 * opens the station on any phone or computer (owner, 2026-12-17).
 */
export const shareStation = async (station: Station): Promise<void> => {
  const url = stationLink(station.id);
  const message = `I'm listening to ${station.name} on Tunofy: ${url}`;
  try {
    await Share.share({ title: station.name, message, url });
  } catch {
    // The user closed the share sheet, or sharing is unavailable. Nothing to recover.
  }
};

/**
 * Copies text for the user: onto the clipboard on the website, and in the phone app through
 * the share sheet, which offers Copy (the app has no clipboard package). Used by Admin to
 * hand over the instructions for an AI helper.
 */
export { copyText } from '../services/platform';
