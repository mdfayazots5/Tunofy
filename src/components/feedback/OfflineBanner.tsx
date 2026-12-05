import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { WifiOff } from 'lucide-react-native';
import { useTheme } from '@theme/ThemeProvider';
import { borderRadius, spacing } from '@theme/tokens';
import { GlassSurface } from '../common/GlassSurface';
import { useChromeInsets } from '../../hooks/useChromeInsets';
import { useScaledStyles } from '../../hooks/useScaledStyles';

interface OfflineBannerProps {
  onRetry: () => void;
}

/**
 * Shown just above the tab bar (and the mini player) while the phone has no internet.
 * Unlike a full-screen block, it leaves the app usable: favorites, history and profile are
 * saved on the phone. Radio itself is a live internet stream, so it plays again once the
 * connection is back.
 */
export const OfflineBanner: React.FC<OfflineBannerProps> = ({ onRetry }) => {
  const styles = useScaledStyles(baseStyles);
  const { colors, typography } = useTheme();
  // Sits above the tab bar and mini player, so it never covers a screen's title or artwork.
  const { bottom } = useChromeInsets();

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { bottom: bottom - spacing.sm }]}
    >
      <GlassSurface floating style={styles.bar} radius={borderRadius.lg} intensity={70}>
        <WifiOff size={18} color={colors.error} />
        <Text
          style={[styles.text, { color: colors.text.primary, fontSize: typography.size.sm }]}
          numberOfLines={2}
          accessibilityRole="alert"
        >
          You&apos;re offline. Saved stations still open; radio needs internet.
        </Text>
        <Pressable
          onPress={onRetry}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Check connection again"
          style={[styles.retry, { backgroundColor: colors.brand.primary }]}
        >
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      </GlassSurface>
    </View>
  );
};

const baseStyles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  text: {
    flex: 1,
    fontWeight: '600',
  },
  retry: {
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
});
