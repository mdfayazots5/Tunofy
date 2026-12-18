import { Station } from './station';

export type { Station };

export interface Banner {
  id: string;
  stationId: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  genre: string;
}

export interface Category {
  /** The value sent to the station source: a tag, a language name or a country code. */
  id: string;
  name: string;
  type: 'genre' | 'language' | 'country';
}

export type HomeSectionType =
  | 'banner_carousel'
  | 'trending_now'
  | 'local_stations'
  | 'region_stations'
  | 'recently_played'
  | 'hd_stations'
  | 'for_you'
  | 'your_language'
  | 'popular_hindi'
  | 'browse_genre'
  | 'browse_language'
  | 'browse_country';

export interface HomeSection {
  id: string;
  type: HomeSectionType;
  title?: string;
  data: any[];
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
}
