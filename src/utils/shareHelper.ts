import { Share } from 'react-native';
import { Station } from '../types/station';

/** Opens the phone's share sheet for a station. Shares the station's own website when it has one. */
export const shareStation = async (station: Station): Promise<void> => {
  const message = station.homepage
    ? `I'm listening to ${station.name} on Tunofy: ${station.homepage}`
    : `I'm listening to ${station.name} on Tunofy.`;
  try {
    await Share.share({ title: station.name, message });
  } catch {
    // The user closed the share sheet, or sharing is unavailable. Nothing to recover.
  }
};
