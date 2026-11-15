import {
  Antenna,
  AudioLines,
  AudioWaveform,
  Disc3,
  Drum,
  Guitar,
  Headphones,
  KeyboardMusic,
  Mic,
  MicVocal,
  Music,
  Music2,
  Music4,
  Piano,
  Podcast,
  Radio,
  RadioTower,
  Signal,
  Speaker,
  Waves,
} from 'lucide-react-native';

export interface LogoDesign {
  /** Gradient, top-left to bottom-right. */
  colors: [string, string];
  /** The symbol drawn large in the corner. */
  Icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
}

/**
 * Twenty artworks for stations that have no logo of their own (or a dead logo link).
 * They are drawn by the app — no image is downloaded and nothing is claimed about the station.
 */
export const LOGO_DESIGNS: LogoDesign[] = [
  { colors: ['#6C63FF', '#FF6584'], Icon: Radio },
  { colors: ['#FF512F', '#F09819'], Icon: Music },
  { colors: ['#11998E', '#38EF7D'], Icon: Headphones },
  { colors: ['#2193B0', '#6DD5ED'], Icon: AudioLines },
  { colors: ['#8E2DE2', '#4A00E0'], Icon: Disc3 },
  { colors: ['#EE0979', '#FF6A00'], Icon: Mic },
  { colors: ['#1D2B64', '#F8CDDA'], Icon: Podcast },
  { colors: ['#0F2027', '#2C5364'], Icon: RadioTower },
  { colors: ['#F7971E', '#FFD200'], Icon: Guitar },
  { colors: ['#C33764', '#1D2671'], Icon: Piano },
  { colors: ['#00B09B', '#96C93D'], Icon: Drum },
  { colors: ['#FC466B', '#3F5EFB'], Icon: AudioWaveform },
  { colors: ['#3A1C71', '#D76D77'], Icon: MicVocal },
  { colors: ['#134E5E', '#71B280'], Icon: Waves },
  { colors: ['#B24592', '#F15F79'], Icon: Music2 },
  { colors: ['#0052D4', '#65C7F7'], Icon: Signal },
  { colors: ['#CB356B', '#BD3F32'], Icon: Speaker },
  { colors: ['#5433FF', '#20BDFF'], Icon: KeyboardMusic },
  { colors: ['#603813', '#B29F94'], Icon: Antenna },
  { colors: ['#DA4453', '#89216B'], Icon: Music4 },
];

/**
 * Picks a design from the station's name. The same station always gets the same artwork,
 * on every screen and after a restart; different stations spread across all twenty.
 */
export function logoDesignFor(name: string): LogoDesign {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return LOGO_DESIGNS[Math.abs(hash) % LOGO_DESIGNS.length];
}
