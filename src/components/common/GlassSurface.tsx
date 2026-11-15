import React from 'react';
import { Platform, StyleSheet, View, ViewProps } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../theme/ThemeProvider';

interface GlassSurfaceProps extends ViewProps {
  intensity?: number;
  radius?: number;
}

/** A restrained, shared glass surface for floating app chrome and controls. */
export const GlassSurface: React.FC<GlassSurfaceProps> = ({
  children,
  intensity = 48,
  radius = 24,
  style,
  ...viewProps
}) => {
  const { isDark } = useTheme();

  return (
    <View
      {...viewProps}
      style={[
        styles.surface,
        {
          borderRadius: radius,
          borderColor: isDark ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.72)',
          backgroundColor: isDark ? 'rgba(30,29,45,0.58)' : 'rgba(248,248,255,0.54)',
        },
        style,
      ]}
    >
      {Platform.OS === 'ios' && (
        <BlurView
          pointerEvents="none"
          intensity={intensity}
          tint={isDark ? 'dark' : 'light'}
          style={StyleSheet.absoluteFill}
        />
      )}
      <LinearGradient
        pointerEvents="none"
        colors={
          isDark
            ? ['rgba(255,255,255,0.15)', 'rgba(165,150,255,0.035)', 'rgba(255,255,255,0.07)']
            : ['rgba(255,255,255,0.68)', 'rgba(239,240,255,0.22)', 'rgba(255,255,255,0.40)']
        }
        locations={[0, 0.42, 1]}
        start={{ x: 0.08, y: 0 }}
        end={{ x: 0.92, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  surface: {
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
});
