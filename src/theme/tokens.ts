export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  '2xl': 48,
  xxl: 48,
  xxxl: 64,
} as const;

export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  full: 999,
} as const;

export const typography = {
  size: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 20,
    xl: 24,
    xxl: 32,
  },
  display: {
    large: { size: 32, weight: '700' },
    medium: { size: 28, weight: '700' },
  },
  heading: {
    large: { size: 24, weight: '600' },
    medium: { size: 20, weight: '600' },
    small: { size: 18, weight: '600' },
    h1: { size: 24, weight: '600' },
    h2: { size: 20, weight: '600' },
    h3: { size: 18, weight: '600' },
    h4: { size: 16, weight: '600' },
  },
  h1: { size: 32, weight: '700' },
  h2: { size: 28, weight: '700' },
  h3: { size: 24, weight: '600' },
  h4: { size: 20, weight: '600' },
  body: {
    large: { size: 16, weight: '400' },
    medium: { size: 14, weight: '400' },
    small: { size: 12, weight: '400' },
  },
  caption: {
    size: 12,
    weight: '400',
  },
} as const;

/**
 * Text size (owner, 2026-12-05; reworked 2026-12-17). One setting, stored as `appSize`,
 * that makes the text larger or smaller. Station cards follow it more gently, so a larger
 * text size still shows several stations per row. The phone's own font-size setting
 * applies on top, up to `MAX_COMBINED_TEXT_SCALE` (see `textScaleFor`).
 */
export type AppSize = 'mini' | 'small' | 'default' | 'large' | 'xlarge';

export const APP_SIZES: AppSize[] = ['mini', 'small', 'default', 'large', 'xlarge'];

/** How much text grows at each step. */
export const APP_TEXT_SCALE: Record<AppSize, number> = {
  mini: 0.8,
  small: 0.9,
  default: 1,
  large: 1.15,
  xlarge: 1.3,
};

/** How much station cards and artwork grow at each step: about half as much as text. */
export const APP_CARD_SCALE: Record<AppSize, number> = {
  mini: 0.9,
  small: 0.95,
  default: 1,
  large: 1.08,
  xlarge: 1.15,
};

/**
 * How much the app's controls grow at each step: the tab bar, mini player, headers, search
 * box, tiles, icons and icon buttons (owner, 2026-12-18: at Mini the text shrank but the
 * tab bar did not). Between the card and text factors, so controls stay easy to tap.
 */
export const APP_CONTROL_SCALE: Record<AppSize, number> = {
  mini: 0.86,
  small: 0.93,
  default: 1,
  large: 1.08,
  xlarge: 1.15,
};

export const APP_SIZE_LABEL: Record<AppSize, string> = {
  mini: 'Mini',
  small: 'Small',
  default: 'Default',
  large: 'Large',
  xlarge: 'Extra large',
};

/**
 * The phone's own font size times Tunofy's text size never goes past this (owner,
 * 2026-12-17), so buttons and labels stay on screen. Tunofy never shrinks text below what
 * the phone itself asks for; it only stops adding to it.
 */
export const MAX_COMBINED_TEXT_SCALE = 2;

/**
 * Tunofy's own text factor for a chosen size, given the phone's font scale (1 = normal).
 * Smaller-than-default choices always apply; larger ones are trimmed so the combined size
 * stays within `MAX_COMBINED_TEXT_SCALE`, but never below the default.
 */
export function textScaleFor(appSize: AppSize, systemFontScale = 1): number {
  const chosen = APP_TEXT_SCALE[appSize] ?? 1;
  if (chosen <= 1) return chosen;
  const room = MAX_COMBINED_TEXT_SCALE / Math.max(systemFontScale || 1, 1);
  return Math.max(1, Math.min(chosen, room));
}

/** A size in points, scaled for the chosen app size and rounded to whole points. */
export const scaleSize = (value: number, scale: number): number => Math.round(value * scale);

/**
 * The typography tokens with every font size scaled. Only sizes change: a number is scaled
 * when its key is `size` or it sits inside the `size` map; font weights stay as they are.
 */
export function scaleTypography<T>(tokens: T, scale: number, insideSizeMap = false): T {
  if (scale === 1) return tokens;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(tokens as Record<string, unknown>)) {
    if (typeof value === 'number' && (insideSizeMap || key === 'size')) {
      out[key] = scaleSize(value, scale);
    } else if (value && typeof value === 'object') {
      out[key] = scaleTypography(value, scale, key === 'size');
    } else {
      out[key] = value;
    }
  }
  return out as T;
}

/**
 * A style sheet with its text sizes (`fontSize`, `lineHeight`) scaled for the app size.
 * Everything else (widths, margins, colours) is kept as it is.
 */
export function scaleStyleFonts<T extends Record<string, object>>(styles: T, scale: number): T {
  if (scale === 1) return styles;
  const out: Record<string, object> = {};
  for (const [name, style] of Object.entries(styles)) {
    const copy: Record<string, unknown> = { ...style };
    for (const key of ['fontSize', 'lineHeight']) {
      if (typeof copy[key] === 'number') copy[key] = scaleSize(copy[key] as number, scale);
    }
    out[name] = copy;
  }
  return out as T;
}

export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.18,
    shadowRadius: 1.0,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8,
  },
} as const;

/**
 * Fills for glass surfaces. `tint` sits over a real blur; `solid` is used where the phone
 * cannot blur, so text scrolling underneath stays readable.
 */
export const glass = {
  light: {
    tint: 'rgba(248,248,255,0.52)',
    solid: 'rgba(248,248,255,0.94)',
    border: 'rgba(255,255,255,0.78)',
    sheen: ['rgba(255,255,255,0.55)', 'rgba(239,240,255,0.10)', 'rgba(255,255,255,0.28)'],
  },
  dark: {
    tint: 'rgba(24,23,36,0.50)',
    solid: 'rgba(24,23,36,0.94)',
    border: 'rgba(255,255,255,0.16)',
    sheen: ['rgba(255,255,255,0.13)', 'rgba(165,150,255,0.03)', 'rgba(255,255,255,0.06)'],
  },
} as const;

/**
 * The full player and its options sheet are dark in both themes (they sit over the station's
 * blurred artwork), so they use these instead of the theme's text and surface colours.
 */
export const onDark = {
  text: '#FFFFFF',
  textSoft: 'rgba(255,255,255,0.6)',
  textFaint: 'rgba(255,255,255,0.45)',
  fill: 'rgba(255,255,255,0.10)',
  fillStrong: 'rgba(255,255,255,0.16)',
  track: 'rgba(255,255,255,0.2)',
  handle: 'rgba(255,255,255,0.3)',
  scrim: 'rgba(0,0,0,0.55)',
  backdropFade: ['rgba(0,0,0,0.35)', 'rgba(0,0,0,0.6)', 'rgba(0,0,0,0.85)'],
  /** Over a generated design: lighter, so the design still shows through. */
  coverFade: ['rgba(0,0,0,0.12)', 'rgba(0,0,0,0.4)', 'rgba(0,0,0,0.78)'],
  page: '#0F0F14',
  sheet: '#1A1A24',
} as const;

/** Icon tiles in the profile lists, one colour per row; the same in light and dark. */
export const settingTints = {
  details: '#6C63FF',
  history: '#2D7FF9',
  settings: '#1E9E6A',
  offlineFm: '#E8833A',
  about: '#E0457B',
  privacy: '#C98A12',
  terms: '#7F8C8D',
} as const;

/** Gold of the HD badge; the same in light and dark. */
export const HD_BADGE_COLOR = '#F5B83D';

/**
 * Colours of the generated station covers (owner, 2026-12-18), the same in light and dark.
 * A station without a logo gets one of these, picked by its name (`utils/stationArt.ts`).
 * `from` is the vivid top-left, `to` the deep bottom-right where white text sits, `glow` a
 * light that bleeds in, `accent` the one bright pop. The tests keep white readable on them:
 * at least 3:1 on `from` and 7:1 on `to`.
 */
export interface CoverPalette {
  from: string;
  to: string;
  glow: string;
  accent: string;
}

export const coverPalettes: readonly CoverPalette[] = [
  { from: '#4F46E5', to: '#1E1B4B', glow: '#818CF8', accent: '#FBBF24' }, // indigo
  { from: '#C026D3', to: '#4A044E', glow: '#E879F9', accent: '#FDE047' }, // magenta
  { from: '#E11D48', to: '#4C0519', glow: '#FB7185', accent: '#FDBA74' }, // rose
  { from: '#EA580C', to: '#7C2D12', glow: '#FDBA74', accent: '#FDE68A' }, // sunset
  { from: '#B45309', to: '#451A03', glow: '#FCD34D', accent: '#7DD3FC' }, // amber
  { from: '#4D7C0F', to: '#1A2E05', glow: '#BEF264', accent: '#FDE047' }, // lime
  { from: '#059669', to: '#022C22', glow: '#6EE7B7', accent: '#FDE68A' }, // emerald
  { from: '#0F766E', to: '#042F2E', glow: '#5EEAD4', accent: '#FDA4AF' }, // teal
  { from: '#0E7490', to: '#083344', glow: '#67E8F9', accent: '#FCA5A5' }, // cyan
  { from: '#0369A1', to: '#082F49', glow: '#7DD3FC', accent: '#FDE047' }, // sky
  { from: '#1D4ED8', to: '#172554', glow: '#93C5FD', accent: '#F9A8D4' }, // blue
  { from: '#6D28D9', to: '#2E1065', glow: '#C4B5FD', accent: '#5EEAD4' }, // violet
  { from: '#7E22CE', to: '#9D174D', glow: '#F0ABFC', accent: '#FDE047' }, // orchid
  { from: '#E11D48', to: '#5B21B6', glow: '#FDA4AF', accent: '#FEF08A' }, // coral to plum
  { from: '#EA580C', to: '#9D174D', glow: '#FDBA74', accent: '#67E8F9' }, // ember
  { from: '#0D9488', to: '#3730A3', glow: '#5EEAD4', accent: '#FDE68A' }, // lagoon
  { from: '#16A34A', to: '#1E40AF', glow: '#86EFAC', accent: '#FDE047' }, // meadow
  { from: '#0891B2', to: '#5B21B6', glow: '#67E8F9', accent: '#FDA4AF' }, // aurora
  { from: '#B91C1C', to: '#1E1B4B', glow: '#FCA5A5', accent: '#FDE68A' }, // crimson night
  { from: '#475569', to: '#0F172A', glow: '#94A3B8', accent: '#FBBF24' }, // slate
  { from: '#9F1239', to: '#3B0764', glow: '#FDA4AF', accent: '#A5F3FC' }, // wine
  { from: '#166534', to: '#422006', glow: '#86EFAC', accent: '#FCD34D' }, // forest gold
  { from: '#1E3A8A', to: '#115E59', glow: '#7DD3FC', accent: '#FDE68A' }, // ocean
  { from: '#52525B', to: '#4C0519', glow: '#D4D4D8', accent: '#FB7185' }, // graphite rose
];

/** Ink on a cover: white strokes and washes sit over the palette's dark end. */
export const coverInk = {
  light: '#FFFFFF',
  dark: '#000000',
} as const;

export const lightColors = {
  brand: {
    primary: '#6C63FF',
    accent: '#FF6584',
  },
  surface: {
    main: '#F5F5FA',
    card: '#FFFFFF',
    overlay: 'rgba(0, 0, 0, 0.5)',
  },
  text: {
    primary: '#0F0F14',
    secondary: '#5F5F6E',
    muted: '#9E9EAE',
    inverse: '#FFFFFF',
  },
  semantic: {
    success: '#4CAF50',
    error: '#F44336',
    warning: '#FFC107',
    info: '#2196F3',
  },
  border: {
    main: '#E0E0E6',
    light: '#F0F0F5',
    subtle: '#E0E0E6',
  },
  primary: '#6C63FF',
  accent: '#FF6584',
  background: '#F5F5FA',
  card: '#FFFFFF',
  error: '#F44336',
  success: '#4CAF50',
  textSecondary: '#5F5F6E',
  textMuted: '#9E9EAE',
} as const;

export const darkColors = {
  brand: {
    primary: '#6C63FF',
    accent: '#FF6584',
  },
  surface: {
    main: '#0F0F14',
    card: '#1A1A24',
    overlay: 'rgba(0, 0, 0, 0.7)',
  },
  text: {
    primary: '#F5F5FA',
    secondary: '#A0A0B0',
    muted: '#6E6E7E',
    inverse: '#0F0F14',
  },
  semantic: {
    success: '#66BB6A',
    error: '#EF5350',
    warning: '#FFCA28',
    info: '#42A5F5',
  },
  border: {
    main: '#2A2A36',
    light: '#3A3A46',
    subtle: '#2A2A36',
  },
  primary: '#6C63FF',
  accent: '#FF6584',
  background: '#0F0F14',
  card: '#1A1A24',
  error: '#EF5350',
  success: '#66BB6A',
  textSecondary: '#A0A0B0',
  textMuted: '#6E6E7E',
} as const;
