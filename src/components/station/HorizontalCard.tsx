import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, useWindowDimensions } from 'react-native';
import { useTheme } from '@theme/ThemeProvider';
import { spacing, borderRadius, shadows } from '@theme/tokens';
import { Station } from '../../types/home';

import { Play } from 'lucide-react-native';

import { FavoriteToggleAnimated } from '../common/FavoriteToggleAnimated';
import { StationLogo } from './StationLogo';
import { HDBadge } from './HDBadge';
import { NowPlayingBars, useIsStationPlaying } from './NowPlayingBars';

/** Below this window width a row keeps only its play button. */
const NARROW_SCREEN = 360;

interface HorizontalCardProps {
  station: Station;
  onPress?: (station: Station) => void;
  onFavoritePress?: (station: Station) => void;
  onPlayPress?: (station: Station) => void;
  isFavorite?: boolean;
  showFavoriteIcon?: boolean;
  subtitle?: string;
}

export const HorizontalCard: React.FC<HorizontalCardProps> = ({
  station,
  onPress,
  onFavoritePress,
  onPlayPress,
  isFavorite = false,
  showFavoriteIcon = true,
  subtitle,
}) => {
  const { colors, typography, sz, cz } = useTheme();
  // On narrow phones (iPhone SE, mini) the heart takes the room the name needs, so it moves
  // off the row; favorites are still a tap away on the station page and in the player.
  const { width } = useWindowDimensions();
  const showHeart = showFavoriteIcon && width >= NARROW_SCREEN;
  const playing = useIsStationPlaying(station.id);

  return (
    <TouchableOpacity
      style={[styles.container, { backgroundColor: colors.surface.card }]}
      onPress={() => onPress?.(station)}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={station.name}
    >
      <StationLogo
        uri={station.logo}
        name={station.name}
        style={[styles.logo, { width: sz(56), height: sz(56) }]}
        letterSize={sz(22)}
      />
      <View style={styles.content}>
        <View style={styles.textContainer}>
          <View style={styles.nameRow}>
            <Text
              style={[
                styles.name,
                { color: colors.text.primary, fontSize: typography.body.large.size },
              ]}
              numberOfLines={2}
            >
              {station.name}
            </Text>
            <HDBadge station={station} style={styles.hdBadge} />
          </View>
          <Text
            style={[
              styles.genre,
              { color: colors.text.secondary, fontSize: typography.body.medium.size },
            ]}
            numberOfLines={1}
          >
            {subtitle || `${station.genre} • ${station.country}`}
          </Text>
        </View>

        <View style={styles.actions}>
          {onPlayPress && (
            <TouchableOpacity
              style={[
                styles.actionButton,
                {
                  backgroundColor: colors.brand.primary + '15',
                  width: cz(36),
                  height: cz(36),
                  borderRadius: cz(18),
                },
              ]}
              onPress={() => onPlayPress(station)}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityLabel={`Play ${station.name}`}
            >
              {playing ? (
                <NowPlayingBars size={14} />
              ) : (
                <Play size={cz(18)} color={colors.brand.primary} fill={colors.brand.primary} />
              )}
            </TouchableOpacity>
          )}

          {showHeart && (
            <FavoriteToggleAnimated
              isFavorited={isFavorite}
              onToggle={() => onFavoritePress?.(station)}
              size={cz(20)}
            />
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
    ...shadows.sm,
  },
  logo: {
    borderRadius: borderRadius.sm,
    marginRight: spacing.md,
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  textContainer: {
    flex: 1,
    marginRight: spacing.sm,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  name: {
    fontWeight: '600',
    flexShrink: 1,
  },
  hdBadge: {
    alignSelf: 'center',
    marginLeft: spacing.sm,
  },
  genre: {
    opacity: 0.8,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  actionButton: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  favoriteButton: {
    padding: spacing.xs,
  },
});
