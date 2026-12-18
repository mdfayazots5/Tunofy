import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import Animated, {
  Easing,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing, borderRadius, shadows } from '../../theme/tokens';
import { stationInDirection, usePlayerStore } from '../../store/usePlayerStore';
import { useAudioPlayer } from '../../services/audioService';
import { AppRoutes, RootRoutes } from '../../navigation/navigation.constants';
import { openFullPlayer, useActiveRoute } from '../../navigation/navigationRef';
import { MiniPlayerArtwork } from './MiniPlayerArtwork';
import { MiniPlayerControls } from './MiniPlayerControls';
import { GlassSurface } from '../common/GlassSurface';
import {
  MINI_PLAYER_HEIGHT,
  MINI_PLAYER_MAX_WIDTH,
  RAIL_SPACE,
  TAB_BAR_SIDE_MARGIN,
} from '../../constants/layout';
import { useChromeInsets } from '../../hooks/useChromeInsets';
import { useLayout } from '../../hooks/useLayout';

const HIDDEN_MINI_PLAYER_ROUTES = new Set<string>([
  RootRoutes.SPLASH,
  RootRoutes.ONBOARDING,
  RootRoutes.YOUR_DETAILS,
  AppRoutes.FULL_PLAYER,
]);

/** Sits just above the tab bar on every screen inside the tabs while a station is loaded. */
export const MiniPlayer: React.FC = () => {
  const { colors, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const { miniPlayerBottom, miniPlayerHeight } = useChromeInsets();
  const { hasSideRail } = useLayout();
  const { currentStation, playbackState } = usePlayerStore();
  const canNext = usePlayerStore((state) => stationInDirection(state, 1) !== null);
  const canPrevious = usePlayerStore((state) => stationInDirection(state, -1) !== null);
  const routeName = useActiveRoute((state) => state.routeName);
  const isVisible = currentStation !== null && !HIDDEN_MINI_PLAYER_ROUTES.has(routeName);

  const { togglePlayPause, next, previous } = useAudioPlayer();

  const translateY = useSharedValue(MINI_PLAYER_HEIGHT + 200);

  useEffect(() => {
    // A smooth eased slide, never a spring: a spring overshoots and wobbles, which looked
    // like the mini player bouncing or sticking each time the full player was closed.
    translateY.value = withTiming(isVisible ? 0 : MINI_PLAYER_HEIGHT + 200, {
      duration: isVisible ? 240 : 180,
      easing: isVisible ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
    });
  }, [isVisible, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  if (!currentStation) return null;

  // Above the bottom tab bar on phones and tablets; beside the rail on wide windows.
  const left = insets.left + (hasSideRail ? RAIL_SPACE : TAB_BAR_SIDE_MARGIN);

  return (
    <Animated.View
      style={[
        styles.container,
        { bottom: miniPlayerBottom, left, height: miniPlayerHeight },
        animatedStyle,
      ]}
      pointerEvents={isVisible ? 'auto' : 'none'}
    >
      <View style={styles.frame}>
        <GlassSurface floating style={styles.glass} radius={borderRadius.xl} intensity={70}>
          <View style={styles.content}>
            <TouchableOpacity
              style={styles.leftSection}
              onPress={openFullPlayer}
              activeOpacity={0.9}
              accessibilityRole="button"
              accessibilityLabel={`Open player for ${currentStation.name}`}
            >
              <MiniPlayerArtwork logo={currentStation.logo} name={currentStation.name} />
              <View style={styles.info}>
                <Text
                  style={[
                    styles.name,
                    { color: colors.text.primary, fontSize: typography.body.medium.size },
                  ]}
                  numberOfLines={1}
                >
                  {currentStation.name}
                </Text>
                <Text
                  style={[
                    styles.genre,
                    { color: colors.text.secondary, fontSize: typography.caption.size },
                  ]}
                  numberOfLines={1}
                >
                  {currentStation.genre}
                </Text>
              </View>
            </TouchableOpacity>
            <MiniPlayerControls
              playbackState={playbackState}
              onPlayPause={togglePlayPause}
              onNext={next}
              onPrevious={previous}
              canNext={canNext}
              canPrevious={canPrevious}
            />
          </View>
        </GlassSurface>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: TAB_BAR_SIDE_MARGIN,
    right: TAB_BAR_SIDE_MARGIN,
    zIndex: 1000,
    alignItems: 'center',
  },
  // On tablets and computers the mini player keeps a readable width in the middle.
  frame: {
    flex: 1,
    width: '100%',
    maxWidth: MINI_PLAYER_MAX_WIDTH,
    borderRadius: borderRadius.xl,
    // A shadow under a see-through view draws a dark box on Android, so iOS only.
    ...(Platform.OS === 'ios' ? shadows.md : null),
  },
  glass: { flex: 1 },
  content: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: spacing.sm + spacing.xs,
    paddingRight: spacing.sm + spacing.xs,
  },
  leftSection: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  info: {
    marginLeft: spacing.sm,
    flex: 1,
  },
  name: {
    fontWeight: '600',
  },
  genre: {
    marginTop: 2,
  },
});
