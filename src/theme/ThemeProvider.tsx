import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { useThemeStore } from '@store/useThemeStore';
import {
  APP_SIZE_SCALE,
  borderRadius,
  darkColors,
  lightColors,
  scaleSize,
  scaleTypography,
  shadows,
  spacing,
  typography,
} from './tokens';
import { Theme } from './types';

const ThemeContext = createContext<Theme | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemColorScheme = useColorScheme();
  const { mode, appSize: savedAppSize } = useThemeStore();
  // An unknown saved value (e.g. from a future version) falls back to the default size.
  const appSize = APP_SIZE_SCALE[savedAppSize] ? savedAppSize : 'default';

  const isDark = useMemo(() => {
    if (mode === 'system') return systemColorScheme === 'dark';
    return mode === 'dark';
  }, [mode, systemColorScheme]);

  const theme: Theme = useMemo(() => {
    const scale = APP_SIZE_SCALE[appSize];
    return {
      colors: isDark ? darkColors : lightColors,
      spacing,
      borderRadius,
      typography: scaleTypography(typography, scale),
      shadows,
      isDark,
      appSize,
      scale,
      sz: (value: number) => scaleSize(value, scale),
    };
  }, [isDark, appSize]);

  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
