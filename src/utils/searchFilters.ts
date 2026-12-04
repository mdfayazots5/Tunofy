import { FilterState } from '../types/search';

/** Any selected discovery filter can browse stations without typing a name. */
export function hasStationFilters(filters: FilterState): boolean {
  return (
    filters.genres.length > 0 ||
    filters.languages.length > 0 ||
    filters.countries.length > 0 ||
    (filters.minBitrate ?? 0) > 0 ||
    filters.sortBy !== 'popularity'
  );
}
