import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Play, Heart, Share2, Globe, Pause } from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeProvider';

interface StationActionRowProps {
  isPlaying: boolean;
  isFavorite: boolean;
  onPlayPress: () => void;
  onFavoritePress: () => void;
  onSharePress: () => void;
  /** Opens the station's own website. Left out when the station has none. */
  onWebsitePress?: () => void;
}

export const StationActionRow: React.FC<StationActionRowProps> = ({
  isPlaying,
  isFavorite,
  onPlayPress,
  onFavoritePress,
  onSharePress,
  onWebsitePress,
}) => {
  const { colors, spacing, typography, cz } = useTheme();
  const iconButton = [
    styles.iconButton,
    { backgroundColor: colors.surface.card, borderColor: colors.border.subtle, height: cz(56) },
  ];

  return (
    <View style={[styles.container, { gap: spacing.md }]}>
      <TouchableOpacity
        accessibilityRole="button"
        style={[
          styles.playButton,
          {
            backgroundColor: colors.brand.primary,
            paddingHorizontal: spacing.xl,
            paddingVertical: spacing.md,
          },
        ]}
        onPress={onPlayPress}
      >
        {isPlaying ? (
          <Pause size={cz(24)} color="#FFF" fill="#FFF" />
        ) : (
          <Play size={cz(24)} color="#FFF" fill="#FFF" />
        )}
        <Text style={[styles.playText, { fontSize: typography.size.md, marginLeft: spacing.sm }]}>
          {isPlaying ? 'Pause' : 'Play Station'}
        </Text>
      </TouchableOpacity>

      <View style={[styles.secondaryActions, { gap: spacing.md }]}>
        <TouchableOpacity
          accessibilityRole="button"
          style={iconButton}
          onPress={onFavoritePress}
          accessibilityLabel={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
        >
          <Heart
            size={cz(22)}
            color={isFavorite ? colors.error : colors.text.secondary}
            fill={isFavorite ? colors.error : 'transparent'}
          />
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="button"
          style={iconButton}
          onPress={onSharePress}
          accessibilityLabel="Share station"
        >
          <Share2 size={cz(22)} color={colors.text.secondary} />
        </TouchableOpacity>
        {onWebsitePress && (
          <TouchableOpacity
            accessibilityRole="button"
            style={iconButton}
            onPress={onWebsitePress}
            accessibilityLabel="Open the station's website"
          >
            <Globe size={cz(22)} color={colors.text.secondary} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'column',
    width: '100%',
  },
  playButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    width: '100%',
  },
  playText: {
    color: '#FFF',
    fontWeight: '700',
  },
  secondaryActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  iconButton: {
    flex: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});
