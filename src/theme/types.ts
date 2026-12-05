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
  /** The user's app size, and its factor (1 = default). */
  appSize: AppSize;
  scale: number;
  /** Scales a size in points (text or card) for the app size, rounded. */
  sz: (value: number) => number;
}

export type ThemeMode = 'light' | 'dark' | 'system';
