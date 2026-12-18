import { spacing, borderRadius, typography, shadows, AppSize } from './tokens';

export type { AppSize };

export interface Colors {
  brand: {
    primary: string;
    accent: string;
  };
  surface: {
    main: string;
    card: string;
    overlay: string;
  };
  text: {
    primary: string;
    secondary: string;
    muted: string;
    inverse: string;
  };
  semantic: {
    success: string;
    error: string;
    warning: string;
    info: string;
  };
  border: {
    main: string;
    light: string;
    subtle: string;
  };
  // Flat aliases for the most used colours
  primary: string;
  accent: string;
  background: string;
  card: string;
  error: string;
  success: string;
  textSecondary: string;
  textMuted: string;
}

export type Spacing = typeof spacing;
export type BorderRadius = typeof borderRadius;
/** Literal number types widened, so scaled font sizes still fit; font weights stay literal. */
type Widen<T> = T extends number ? number : T extends string ? T : { [K in keyof T]: Widen<T[K]> };

export type Typography = Widen<typeof typography>;
export type Shadows = typeof shadows;

export interface Theme {
  colors: Colors;
  spacing: Spacing;
  borderRadius: BorderRadius;
  /** Font sizes already scaled for the chosen app size. */
  typography: Typography;
  shadows: Shadows;
  isDark: boolean;
  /** The user's text size step. */
  appSize: AppSize;
  /** Text factor for that step (1 = default), already capped against the phone's font size. */
  scale: number;
  /** Station card and artwork factor for that step; grows about half as much as text. */
  cardScale: number;
  /** Scales a card or artwork size in points for the text size step, rounded. */
  sz: (value: number) => number;
  /** Controls factor for that step (tab bar, mini player, headers, tiles, icons). */
  controlScale: number;
  /** Scales a control size in points (height, icon size) for the text size step, rounded. */
  cz: (value: number) => number;
}

export type ThemeMode = 'light' | 'dark' | 'system';
