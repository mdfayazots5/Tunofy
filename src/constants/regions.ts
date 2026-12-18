import { Region } from '../types/search';

/**
 * Local areas the home screen lists on their own. The directory files Hyderabad stations
 * under the state (Telangana), under the city in the station name, or under a city tag, and
 * small local stations sit far below the most-played lists, so they are fetched together.
 * Owner request, 2026-12-05.
 */
export const HYDERABAD_REGION: Region = {
  id: 'hyderabad',
  label: 'Hyderabad & Telangana',
  countryCode: 'IN',
  states: ['Telangana'],
  cities: ['hyderabad', 'secunderabad'],
  // "Telangana FM" has no state in the directory, only the state's name in its own name
  // (found in the 2026-12-18 directory survey).
  nameWords: ['telangana'],
};

export const REGIONS: Region[] = [HYDERABAD_REGION];

/**
 * Hindi is heard across India alongside each listener's own language (Hyderabad listens in
 * Telugu and Hindi). Listeners in India whose language is not Hindi get a "Popular in Hindi"
 * row on Home too (owner, 2026-12-18).
 */
export const INDIA_SHARED_LANGUAGE = { countryCode: 'IN', language: 'hindi', label: 'Hindi' };

export function regionById(id: string | undefined): Region | undefined {
  return REGIONS.find((region) => region.id === id);
}

/** The region a search word names (a city or a state), if any. */
export function regionForTerm(term: string): Region | undefined {
  const word = term.trim().toLocaleLowerCase();
  if (!word) return undefined;
  return REGIONS.find(
    (region) =>
      region.cities.includes(word) || region.states.some((s) => s.toLocaleLowerCase() === word),
  );
}
