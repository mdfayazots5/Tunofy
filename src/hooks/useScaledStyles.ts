import { useMemo } from 'react';
import { useTheme } from '@theme/ThemeProvider';
import { scaleStyleFonts } from '@theme/tokens';

/**
 * A component's static style sheet with its text sizes following the Text size setting.
 * Use it for styles that hard-code a `fontSize`; styles built from `useTheme().typography`
 * are scaled already.
 */
export function useScaledStyles<T extends Record<string, object>>(styles: T): T {
  const { scale } = useTheme();
  return useMemo(() => scaleStyleFonts(styles, scale), [styles, scale]);
}
