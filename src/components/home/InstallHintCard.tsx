import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Share, SquarePlus, X } from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { borderRadius, spacing } from '../../theme/tokens';

interface InstallHintCardProps {
  onDismiss: () => void;
}

/**
 * The website only, on iPhone Safari: how to add Tunofy to the Home Screen (owner,
 * 2026-12-17). Safari and the Home Screen app keep separate saved data, so it says to
 * install first.
 */
export const InstallHintCard: React.FC<InstallHintCardProps> = ({ onDismiss }) => {
  const { colors, typography } = useTheme();
  const body = { color: colors.text.secondary, fontSize: typography.body.medium.size };

  return (
    <View style={[styles.card, { backgroundColor: colors.surface.card }]}>
      <View style={styles.header}>
        <SquarePlus size={20} color={colors.brand.primary} />
        <Text
          style={[styles.title, { color: colors.text.primary, fontSize: typography.body.large.size }]}
        >
          Install Tunofy on your iPhone
        </Text>
        <TouchableOpacity
          onPress={onDismiss}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Close"
        >
          <X size={18} color={colors.text.secondary} />
        </TouchableOpacity>
      </View>
      <View style={styles.step}>
        <Text style={body}>Tap</Text>
        <Share size={16} color={colors.brand.primary} />
        <Text style={body}>Share, then “Add to Home Screen”.</Text>
      </View>
      <Text style={[styles.note, body]}>
        It opens full screen like an app. Your details and favorites are kept separately in
        Safari and in the Home Screen app, so install it first.
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: {
    flex: 1,
    fontWeight: '700',
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  note: {
    lineHeight: 20,
  },
});
