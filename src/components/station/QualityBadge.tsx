import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';

interface QualityBadgeProps {
  /** Bitrate in kbps; 0 when the station does not report one. */
  bitrate: number;
  codec?: string;
}

/** Shows the stream's real bitrate and codec, e.g. "128 kbps MP3". Hidden when unknown. */
export const QualityBadge: React.FC<QualityBadgeProps> = ({ bitrate, codec }) => {
  const { colors, spacing, typography } = useTheme();
  const label = [bitrate > 0 ? `${bitrate} kbps` : null, codec && codec !== 'UNKNOWN' ? codec : null]
    .filter(Boolean)
    .join(' ');

  if (label === '') return null;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface.card,
          borderColor: colors.border.subtle,
          paddingHorizontal: spacing.sm,
          paddingVertical: spacing.xs,
        },
      ]}
    >
      <Text style={[styles.text, { color: colors.brand.primary, fontSize: typography.size.xs }]}>
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 4,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  text: {
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
