import React, { createContext, useContext } from 'react';
import { Platform, StyleSheet, View, ViewProps } from 'react-native';
import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../theme/ThemeProvider';
import { glass } from '../../theme/tokens';
import { useGlassTargetStore, ViewRef } from '../../store/useGlassTargetStore';

/**
 * The screen content a glass surface may blur on Android. `GlassScreen` provides it to the
 * header it renders; surfaces inside the scrolling content get none and use a solid fill.
 */
export const GlassTargetContext = createContext<ViewRef | null>(null);

/** Apple's Liquid Glass exists only on iOS 26 and later. */
const LIQUID_GLASS = Platform.OS === 'ios' && isLiquidGlassAvailable();
/** The Android blur used here needs Android 12 (API 31). */
const ANDROID_CAN_BLUR = Platform.OS === 'android' && Number(Platform.Version) >= 31;

interface GlassSurfaceProps extends ViewProps {
  intensity?: number;
  radius?: number;
  /** Glass that reacts to touch (iOS 26 only). Use for buttons and chips. */
  interactive?: boolean;
  /** For chrome that floats above every screen: blurs whichever screen is on top. */
  floating?: boolean;
}

/**
 * The app's one glass material.
 * - iPhone, iOS 26+: Apple's real Liquid Glass.
 * - Older iPhones: a system blur.
 * - Android 12+: a real blur of the screen content behind it, when it is known.
 * - Anything else: a near-solid fill, so text underneath never shows through unreadably.
 */
export const GlassSurface: React.FC<GlassSurfaceProps> = ({
  children,
  intensity = 48,
  radius = 24,
  interactive = false,
  floating = false,
  style,
  ...viewProps
}) => {
  const { isDark } = useTheme();
  const screenTarget = useContext(GlassTargetContext);
  const floatingTarget = useGlassTargetStore((state) => state.target);
  const target = floating ? floatingTarget : screenTarget;
  const palette = isDark ? glass.dark : glass.light;

  if (LIQUID_GLASS) {
    return (
      <GlassView
        {...viewProps}
        glassEffectStyle="regular"
        isInteractive={interactive}
        colorScheme={isDark ? 'dark' : 'light'}
        style={[styles.liquid, { borderRadius: radius }, style]}
      >
        {children}
      </GlassView>
    );
  }

  const androidBlur = ANDROID_CAN_BLUR && target !== null;
  const hasBlur = Platform.OS === 'ios' || androidBlur;

  return (
    <View
      {...viewProps}
      style={[
        styles.surface,
        {
          borderRadius: radius,
          borderColor: palette.border,
          backgroundColor: hasBlur ? palette.tint : palette.solid,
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
      {androidBlur && (
        <BlurView
          pointerEvents="none"
          intensity={intensity}
          tint={isDark ? 'dark' : 'light'}
          blurMethod="dimezisBlurViewSdk31Plus"
          blurTarget={target}
          style={StyleSheet.absoluteFill}
        />
      )}
      <LinearGradient
        pointerEvents="none"
        colors={palette.sheen}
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
  liquid: {
    overflow: 'hidden',
  },
  surface: {
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
});
