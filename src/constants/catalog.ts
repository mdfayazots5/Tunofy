import { ExploreGenre } from '../types/search';

/**
 * Curated genre list. `id` is the tag sent to the Radio Browser API; `name` is what the
 * user sees.
 */
export const GENRES: ExploreGenre[] = [
  { id: 'pop', name: 'Pop', type: 'genre', color: '#FF6B6B' },
  { id: 'rock', name: 'Rock', type: 'genre', color: '#4ECDC4' },
  { id: 'jazz', name: 'Jazz', type: 'genre', color: '#45B7D1' },
  { id: 'classical', name: 'Classical', type: 'genre', color: '#C9A227' },
  { id: 'hiphop', name: 'Hip Hop', type: 'genre', color: '#D4A5A5' },
  { id: 'electronic', name: 'Electronic', type: 'genre', color: '#6FAF8E' },
  { id: 'dance', name: 'Dance', type: 'genre', color: '#E84393' },
  { id: 'bollywood', name: 'Bollywood', type: 'genre', color: '#E17055' },
  { id: 'folk', name: 'Folk', type: 'genre', color: '#8D6E63' },
  { id: 'country', name: 'Country', type: 'genre', color: '#9B59B6' },
  { id: 'reggae', name: 'Reggae', type: 'genre', color: '#27AE60' },
  { id: 'latin', name: 'Latin', type: 'genre', color: '#F39C12' },
  { id: 'oldies', name: 'Oldies', type: 'genre', color: '#7F8C8D' },
  { id: 'chillout', name: 'Chillout', type: 'genre', color: '#5DADE2' },
  { id: 'devotional', name: 'Devotional', type: 'genre', color: '#AF7AC5' },
  { id: 'news', name: 'News', type: 'genre', color: '#3498DB' },
  { id: 'talk', name: 'Talk', type: 'genre', color: '#E67E22' },
  { id: 'sports', name: 'Sports', type: 'genre', color: '#16A085' },
];

export function titleCase(text: string): string {
  return text
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export const genreLabel = (tag: string): string =>
  GENRES.find((g) => g.id === tag)?.name ?? titleCase(tag);

/** "IN" -> the India flag emoji. Returns an empty string for anything that is not a code. */
export function flagEmoji(countryCode: string): string {
  if (!/^[A-Za-z]{2}$/.test(countryCode)) return '';
  const base = 0x1f1e6;
  const upper = countryCode.toUpperCase();
  return String.fromCodePoint(base + upper.charCodeAt(0) - 65, base + upper.charCodeAt(1) - 65);
}
