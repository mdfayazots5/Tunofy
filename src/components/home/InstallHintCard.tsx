import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Share, SquarePlus, X } from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { borderRadius, spacing } from '../../theme/tokens';

interface InstallHintCardProps {
  onDismiss: () => void;
}

/**
 * The website only, on iPhone Safari: a one-line banner offering to add Tunofy to the Home
 * Screen, shown once the person has played a station (owner, 2026-12-17). "How?" opens the
 * steps in place. Safari and the Home Screen app keep separate saved data, so the steps
 * say so.
 */
export const InstallHintCard: React.FC<InstallHintCardProps> = ({ onDismiss }) => {
  const { colors, typography } = useTheme();
  const [open, setOpen] = useState(false);
  const body = { color: colors.text.secondary, fontSize: typography.body.medium.size };

  return (
    <View style={[styles.card, { backgroundColor: colors.surface.card }]}>
      <View style={styles.header}>
        <SquarePlus size={20} color={colors.brand.primary} />
        <Text
          style={[
            styles.title,
            { color: colors.text.primary, fontSize: typography.body.medium.size },
          ]}
          numberOfLines={2}
        >
          Add Tunofy to your Home Screen
        </Text>
        {!open && (
          <TouchableOpacity
            onPress={() => setOpen(true)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="How to add Tunofy to your Home Screen"
          >
            <Text
              style={[
                styles.how,
                { color: colors.brand.primary, fontSize: typography.body.medium.size },
              ]}
            >
              How?
            </Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          onPress={onDismiss}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Close"
        >
          <X size={18} color={colors.text.secondary} />
        </TouchableOpacity>
      </View>
      {open && (
        <View style={styles.steps}>
          <View style={styles.step}>
            <Text style={body}>1. Tap</Text>
            <Share size={16} color={colors.brand.primary} />
            <Text style={body}>Share in Safari.</Text>
          </View>
          <Text style={body}>2. Choose “Add to Home Screen”.</Text>
          <Text style={[styles.note, body]}>
            It opens full screen like an app. The Home Screen app keeps its own favorites and
            details, separate from Safari.
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 32,
  },
  title: {
    flex: 1,
    fontWeight: '600',
  },
  how: {
    fontWeight: '700',
  },
  steps: {
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  note: {
    lineHeight: 20,
    marginTop: spacing.xs,
  },
});
