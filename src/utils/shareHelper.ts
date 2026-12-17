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
