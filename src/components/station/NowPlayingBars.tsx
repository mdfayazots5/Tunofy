import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../../theme/ThemeProvider';
import { usePlayerStore } from '../../store/usePlayerStore';

const BAR_DELAYS = [0, 180, 90];
const BAR_WIDTH = 3;

/** True while this station's sound is actually playing (not while it is connecting). */
export const useIsStationPlaying = (stationId: string): boolean =>
  usePlayerStore(
    (state) =>
      state.currentStation?.id === stationId &&
      state.playbackState === 'playing' &&
      !state.isBuffering,
  );

const Bar: React.FC<{ delay: number; height: number; color: string; still: boolean }> = ({
  delay,
  height,
  color,
  still,
}) => {
  const level = useSharedValue(still ? 0.7 : 0.35);

  useEffect(() => {
    if (still) return;
    level.value = withDelay(
      delay,
      withRepeat(withTiming(1, { duration: 420, easing: Easing.inOut(Easing.quad) }), -1, true),
    );
    return () => cancelAnimation(level);
  }, [delay, level, still]);

  const style = useAnimatedStyle(() => ({ height: Math.max(3, height * level.value) }));

  return <Animated.View style={[styles.bar, { backgroundColor: color }, style]} />;
};

interface NowPlayingBarsProps {
  /** Tallest bar, in points. */
  size?: number;
  color?: string;
}

/**
 * Small moving sound bars marking the station that is playing, on its card and row
 * (owner, 2026-12-17). They stand still when the device asks for reduced motion.
 */
export const NowPlayingBars: React.FC<NowPlayingBarsProps> = ({ size = 14, color }) => {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const tint = color ?? colors.brand.primary;

  return (
    <View style={[styles.row, { height: size }]} accessible accessibilityLabel="Playing now">
      {BAR_DELAYS.map((delay) => (
        <Bar key={delay} delay={delay} height={size} color={tint} still={reducedMotion} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
  },
  bar: {
    width: BAR_WIDTH,
    borderRadius: BAR_WIDTH / 2,
  },
});
