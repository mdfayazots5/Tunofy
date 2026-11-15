import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing, borderRadius, shadows } from '../../theme/tokens';
import { usePlayerStore } from '../../store/usePlayerStore';
import { useAudioPlayer } from '../../services/audioService';
import { AppRoutes, RootRoutes } from '../../navigation/navigation.constants';
import { openFullPlayer, useActiveRoute } from '../../navigation/navigationRef';
import { MiniPlayerArtwork } from './MiniPlayerArtwork';
import { MiniPlayerControls } from './MiniPlayerControls';
import { GlassSurface } from '../common/GlassSurface';

import { MINI_PLAYER_HEIGHT, TAB_BAR_HEIGHT, MINI_PLAYER_MARGIN } from '../../constants/layout';

const HIDDEN_MINI_PLAYER_ROUTES = new Set<string>([
  RootRoutes.SPLASH,
  RootRoutes.ONBOARDING,
  RootRoutes.YOUR_DETAILS,
  AppRoutes.FULL_PLAYER,
]);

export const MiniPlayer: React.FC = () => {
  const { colors, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const { currentStation, playbackState } = usePlayerStore();
  const routeName = useActiveRoute((state) => state.routeName);
  const isTabVisible = useActiveRoute((state) => state.isTabVisible);
  const isVisible = currentStation !== null && !HIDDEN_MINI_PLAYER_ROUTES.has(routeName);

  const { togglePlayPause, stop } = useAudioPlayer();

  const translateY = useSharedValue(MINI_PLAYER_HEIGHT + 100);

  useEffect(() => {
    if (isVisible) {
      translateY.value = withSpring(0, { damping: 15 });
    } else {
      translateY.value = withTiming(MINI_PLAYER_HEIGHT + 100);
    }
  }, [isVisible, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  if (!currentStation) return null;

  const handlePress = () => {
    openFullPlayer();
  };

  const safeBottomInset = insets.bottom || 0;
  const bottomInset = isTabVisible 
    ? TAB_BAR_HEIGHT + safeBottomInset + MINI_PLAYER_MARGIN 
    : safeBottomInset + MINI_PLAYER_MARGIN;

  return (
    <Animated.View
      style={[
        styles.container,
        { bottom: bottomInset || spacing.md },
        animatedStyle,
      ]}
    >
      <GlassSurface style={styles.glass} radius={borderRadius.lg} intensity={58}>
        <View style={styles.content}>
          <TouchableOpacity
            style={styles.leftSection}
            onPress={handlePress}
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
            onStop={stop}
          />
        </View>
      </GlassSurface>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    height: MINI_PLAYER_HEIGHT,
    ...shadows.md,
    zIndex: 1000,
  },
  glass: { flex: 1 },
  content: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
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
