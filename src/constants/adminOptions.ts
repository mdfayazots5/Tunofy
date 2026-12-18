import { GENRES } from './catalog';

/**
 * Choices for the hidden Admin form (owner, 2026-12-18). Each list can be searched, and a
 * value not in it can still be typed, so a rare language or a new city is never blocked.
 */

export const ADMIN_LANGUAGES = [
  'Telugu',
  'Hindi',
  'English',
  'Urdu',
  'Tamil',
  'Kannada',
  'Malayalam',
  'Marathi',
  'Bengali',
  'Gujarati',
  'Punjabi',
  'Odia',
  'Assamese',
  'Konkani',
  'Sanskrit',
];

export const ADMIN_GENRES = [
  'Film songs',
  'Telugu hits',
  'Hindi hits',
  ...GENRES.map((genre) => genre.name),
  'Retro',
  'Classical Carnatic',
  'Ghazal',
  'Kids',
];

/** Cities the Home rows know first (Hyderabad and Secunderabad go to the Hyderabad row). */
export const ADMIN_CITIES = [
  'Hyderabad',
  'Secunderabad',
  'Warangal',
  'Karimnagar',
  'Nizamabad',
  'Khammam',
  'Vijayawada',
  'Visakhapatnam',
  'Guntur',
  'Tirupati',
  'Nellore',
  'Kurnool',
  'Rajahmundry',
  'Kakinada',
  'Mumbai',
  'Delhi',
  'Bengaluru',
  'Chennai',
  'Kolkata',
  'Pune',
  'Ahmedabad',
  'Lucknow',
  'Jaipur',
];

/** The FM band, 87.5 to 108.0 MHz in steps of 0.1. */
export const ADMIN_FREQUENCIES = Array.from({ length: 206 }, (_, index) =>
  ((875 + index) / 10).toFixed(1),
);

/** The city names that put a station in a Home region row, shown as a hint in the picker. */
export const ADMIN_REGION_CITIES: Record<string, string> = {
  hyderabad: 'Hyderabad & Telangana row',
  secunderabad: 'Hyderabad & Telangana row',
};

/**
 * Instructions the owner copies into any AI chat to get a station list in the exact shape
 * "Add a list" reads. The owner fills in the first line.
 */
export const AI_STATION_INSTRUCTIONS = `I need a list of live radio stations for my radio app.

Stations I want: [WRITE HERE, e.g. "all FM stations in Hyderabad, Telugu and Hindi"]

Reply with ONLY a JSON list (no other words), in exactly this shape:

[
  {
    "name": "Radio City 91.1 Hyderabad",
    "streamUrl": "https://...",
    "language": "Telugu",
    "genre": "Film songs",
    "city": "hyderabad",
    "frequency": "91.1",
    "homepage": "https://..."
  }
]

Rules:
1. "name", "streamUrl" and "language" are required. Leave out any other field you are not sure of.
2. "streamUrl" must be the direct live audio stream (the address an audio player opens, usually MP3 or AAC), not a web page, not a YouTube link and not a .pls or .m3u playlist file.
3. Prefer https:// stream addresses. http:// ones play in the phone app only, not on the website.
4. Never make up or guess an address. If you cannot find a real stream for a station, leave that station out; if you find none at all, reply with [].
5. "language" is one of: ${ADMIN_LANGUAGES.join(', ')}.
6. "city" is the city name in lowercase, for example "hyderabad". Use "hyderabad" for Hyderabad and Secunderabad stations.
7. "frequency" is only the FM number, like "93.5", and only for real FM stations.
8. "homepage" is the station's own website, starting with https://.
9. No two stations may have the same "streamUrl".
10. Up to 100 stations in one list.`;
