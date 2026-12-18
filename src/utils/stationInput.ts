import { Station, StationInput } from '../types/station';

/** A hand-entered station with the words it can be found by. */
export interface HandAddedEntry {
  station: Station;
  searchTerms: string[];
}

const slug = (text: string) =>
  text
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** The id a hand-entered station gets from its name. */
export const stationIdFor = (prefix: string, name: string) => `${prefix}${slug(name)}`;

/**
 * Turns a hand-entered station into a Tunofy station, or null when it lacks a name, an
 * http(s) stream address or a language. Shared by Admin and the demo setting.
 */
export function stationFromInput(input: StationInput, id: string): HandAddedEntry | null {
  const name = input?.name?.trim();
  const streamUrl = input?.streamUrl?.trim();
  const language = input?.language?.trim();
  if (!name || !streamUrl || !language || !/^https?:\/\//i.test(streamUrl)) return null;
  const city = input.city?.trim().toLocaleLowerCase();
  const genre = input.genre?.trim() || `${language} Music`;
  const frequency = input.frequency?.trim();
  return {
    station: {
      id,
      name,
      logo: '',
      genre,
      country: 'India',
      countryCode: 'IN',
      language,
      streamUrl,
      homepage: input.homepage?.trim() || undefined,
      tags: [city, language.toLocaleLowerCase(), genre.toLocaleLowerCase()].filter(
        (tag): tag is string => Boolean(tag),
      ),
      // Unknown: a hand-entered station is never labelled HD.
      bitrate: 0,
      votes: 0,
    },
    searchTerms: [
      ...name.toLocaleLowerCase().split(/\s+/),
      ...(city ? [city] : []),
      ...(frequency ? [frequency, frequency.replace('.', '')] : []),
    ],
  };
}
