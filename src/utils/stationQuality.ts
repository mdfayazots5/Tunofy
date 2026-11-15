import { Station } from '../types/station';

/** Stations at or above this bitrate (kbps) are labelled HD. Owner decision, 2026-11-15. */
export const HD_MIN_BITRATE = 128;
/** The stricter quality step offered in the search filters. */
export const ULTRA_MIN_BITRATE = 192;

/**
 * Worked out from the bitrate the directory reports, so it is also right for favorites
 * and history saved before the HD label existed. A station with no reported bitrate (0)
 * is never called HD.
 */
export const isHdStation = (station: Pick<Station, 'bitrate'>): boolean =>
  (station.bitrate ?? 0) >= HD_MIN_BITRATE;
