/**
 * The details the app asks for on first launch. They are saved on the device only —
 * this is not an account.
 */
export interface UserProfile {
  name: string;
  /** ISO 3166-1 code, e.g. "IN". */
  countryCode: string;
  countryName: string;
  /** Language name as the station source spells it, e.g. "hindi". */
  language: string;
  /** Genre tags from `GENRES` in constants/catalog. May be empty. */
  favoriteGenres: string[];
  createdAt: string;
}

export type ProfileInput = Omit<UserProfile, 'createdAt'>;

export interface PickerOption {
  id: string;
  label: string;
  hint?: string;
}
