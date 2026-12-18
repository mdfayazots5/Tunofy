import { Station } from '../types/station';
import { DEMO_STATIONS } from './demoStations';

/**
 * Online Radio Browser doesn't currently list the Hyderabad Mirchi FM stream. This
 * playable public stream is exposed by the online listing at onlineradiofm.in. Keep the
 * stable Zeno URL here; it redirects to a short-lived tokenized stream URL at playback.
 */
export const CURATED_STATIONS: Array<{ station: Station; searchTerms: string[] }> = [
  {
    station: {
      id: 'tunofy-radio-mirchi-hyderabad-983',
      name: 'Radio Mirchi Hyderabad 98.3 FM',
      logo: '',
      genre: 'Telugu Music',
      country: 'India',
      countryCode: 'IN',
      language: 'Telugu',
      streamUrl: 'https://stream.zeno.fm/wgaznsmt92quv',
      homepage: 'https://www.radiomirchi.com/hyderabad',
      tags: ['mirchi', 'hyderabad', 'telangana', 'telugu', 'bollywood', 'pop'],
      bitrate: 36,
      codec: 'MP3',
      votes: 0,
    },
    searchTerms: ['radio mirchi', 'mirchi', 'hyderabad', 'telangana', 'telugu', '98.3', '983'],
  },
  // Demo stations from the private EXPO_PUBLIC_DEMO_STATIONS setting (empty in public builds).
  ...DEMO_STATIONS,
];
