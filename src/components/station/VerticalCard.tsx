import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeProvider';
import { spacing, borderRadius, shadows, onDark } from '@theme/tokens';
import { Station } from '../../types/home';
import { StationLogo } from './StationLogo';
import { HDBadge } from './HDBadge';
import { NowPlayingBars, useIsStationPlaying } from './NowPlayingBars';

export const STATION_CARD_WIDTH = 136;

interface VerticalCardProps {
  station: Station;
  onPress?: (station: Station) => void;
  /** Shown as "#1", "#2"… in the corner of the artwork. */
  rank?: number;
}

/** A station in a Home row: square artwork with the name and genre underneath. */
export const VerticalCard: React.FC<VerticalCardProps> = ({ station, onPress, rank }) => {
  const { colors, typography, sz } = useTheme();
  // Card size follows the App size setting.
  const cardSize = sz(STATION_CARD_WIDTH);
  const playing = useIsStationPlaying(station.id);

  return (
    <TouchableOpacity
      style={[styles.container, { width: cardSize }]}
      onPress={() => onPress?.(station)}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={`${station.name}, ${station.genre}`}
    >
      <View
        style={[
          styles.artwork,
          { width: cardSize, height: cardSize, backgroundColor: colors.surface.card },
        ]}
      >
        <StationLogo
          uri={station.logo}
          name={station.name}
          style={styles.image}
          size={cardSize}
          live={playing}
        />
        {/* Rank and the moving bars share the top-left, so neither covers the title below. */}
        {(rank || playing) && (
          <View style={styles.topLeft}>
            {rank ? (
              <View style={styles.rank}>
                <Text style={[styles.rankText, { fontSize: typography.caption.size }]}>
                  #{rank}
                </Text>
              </View>
            ) : null}
            {playing && (
              <View style={[styles.playing, { backgroundColor: colors.surface.card }]}>
                <NowPlayingBars size={12} />
              </View>
            )}
          </View>
        )}
        <HDBadge station={station} style={styles.hdBadge} />
      </View>
      <Text
        style={[styles.name, { color: colors.text.primary, fontSize: typography.body.medium.size }]}
        numberOfLines={1}
      >
        {station.name}
      </Text>
      <Text
        style={{ color: colors.text.secondary, fontSize: typography.caption.size }}
        numberOfLines={1}
      >
        {station.genre}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    marginRight: spacing.md,
  },
  artwork: {
    borderRadius: borderRadius.lg,
    marginBottom: spacing.sm,
    ...shadows.sm,
  },
  topLeft: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  playing: {
    paddingHorizontal: 6,
    paddingVertical: 5,
    borderRadius: borderRadius.sm,
  },
  image: {
    width: '100%',
    height: '100%',
    borderRadius: borderRadius.lg,
  },
  // Dark glass, not the brand purple: it has to read on purple covers too.
  rank: {
    backgroundColor: onDark.scrim,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: onDark.textFaint,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  rankText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  hdBadge: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
  },
  name: {
    fontWeight: '600',
    marginBottom: 2,
  },
});
