import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme, useWindowDimensions } from 'react-native';
import { useThemeStore } from '@store/useThemeStore';
import {
  APP_CARD_SCALE,
  APP_CONTROL_SCALE,
  APP_TEXT_SCALE,
  borderRadius,
  darkColors,
  lightColors,
  scaleSize,
  scaleTypography,
  shadows,
  spacing,
  textScaleFor,
  typography,
} from './tokens';
import { Theme } from './types';

const ThemeContext = createContext<Theme | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemColorScheme = useColorScheme();
  const { mode, appSize: savedAppSize } = useThemeStore();
  // An unknown saved value (e.g. from a future version) falls back to the default size.
  const appSize = APP_TEXT_SCALE[savedAppSize] ? savedAppSize : 'default';
  // The phone's own font size (1 on the website); text is capped against it.
  const { fontScale } = useWindowDimensions();

  const isDark = useMemo(() => {
    if (mode === 'system') return systemColorScheme === 'dark';
    return mode === 'dark';
  }, [mode, systemColorScheme]);

  const theme: Theme = useMemo(() => {
    const scale = textScaleFor(appSize, fontScale);
    const cardScale = APP_CARD_SCALE[appSize];
    const controlScale = APP_CONTROL_SCALE[appSize];
    return {
      colors: isDark ? darkColors : lightColors,
      spacing,
      borderRadius,
      typography: scaleTypography(typography, scale),
      shadows,
      isDark,
      appSize,
      scale,
      cardScale,
      sz: (value: number) => scaleSize(value, cardScale),
      controlScale,
      cz: (value: number) => scaleSize(value, controlScale),
    };
  }, [isDark, appSize, fontScale]);

  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
