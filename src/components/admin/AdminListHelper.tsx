import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronDown, ChevronUp, Copy } from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { borderRadius, spacing } from '../../theme/tokens';
import { Button } from '../common/Button';
import { AI_STATION_INSTRUCTIONS } from '../../constants/adminOptions';
import { copyText } from '../../utils/shareHelper';

interface AdminListHelperProps {
  onNotice: (text: string, ok: boolean) => void;
}

const STEPS = [
  'Copy the instructions.',
  'Paste them into any AI chat, and replace [WRITE HERE …] with the stations you want.',
  'Paste the AI’s reply into the box below, then press Add all.',
];

/**
 * Hidden Admin: the instructions to give an AI helper so its answer is a station list in
 * the exact shape "Add all" reads. Copy goes to the clipboard on the website and opens the
 * share sheet (with Copy) in the phone app.
 */
export const AdminListHelper: React.FC<AdminListHelperProps> = ({ onNotice }) => {
  const { colors, typography } = useTheme();
  const [open, setOpen] = useState(false);

  const copy = async () => {
    const result = await copyText(AI_STATION_INSTRUCTIONS);
    if (result === 'copied') {
      onNotice('Instructions copied. Paste them into any AI chat.', true);
    } else if (result === 'failed') {
      setOpen(true);
      onNotice('Could not copy by itself. Press and hold the text below to select it.', false);
    }
  };

  return (
    <View style={styles.container}>
      <Text
        style={[styles.title, { color: colors.text.primary, fontSize: typography.body.large.size }]}
      >
        Get the list from an AI
      </Text>
      {STEPS.map((step, index) => (
        <View key={step} style={styles.step}>
          <View style={[styles.badge, { backgroundColor: colors.brand.primary + '22' }]}>
            <Text
              style={[
                styles.badgeText,
                { color: colors.brand.primary, fontSize: typography.body.small.size },
              ]}
            >
              {index + 1}
            </Text>
          </View>
          <Text
            style={[
              styles.stepText,
              { color: colors.text.secondary, fontSize: typography.body.medium.size },
            ]}
          >
            {step}
          </Text>
        </View>
      ))}

      <Button
        label="Copy instructions"
        leftIcon={<Copy size={18} color="#FFFFFF" />}
        onPress={copy}
        style={styles.copy}
      />

      <View
        style={[
          styles.box,
          { backgroundColor: colors.surface.main, borderColor: colors.border.subtle },
        ]}
      >
        <Text
          selectable
          numberOfLines={open ? undefined : 4}
          style={[
            styles.boxText,
            { color: colors.text.secondary, fontSize: typography.body.small.size },
          ]}
        >
          {AI_STATION_INSTRUCTIONS}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={open ? 'Hide the instructions' : 'Show all the instructions'}
        onPress={() => setOpen((value) => !value)}
        hitSlop={8}
        style={styles.toggle}
      >
        <Text
          style={[
            styles.toggleText,
            { color: colors.brand.primary, fontSize: typography.body.medium.size },
          ]}
        >
          {open ? 'Hide instructions' : 'Show all instructions'}
        </Text>
        {open ? (
          <ChevronUp size={16} color={colors.brand.primary} />
        ) : (
          <ChevronDown size={16} color={colors.brand.primary} />
        )}
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.lg,
    paddingBottom: spacing.lg,
  },
  title: {
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  badge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  badgeText: {
    fontWeight: '700',
  },
  stepText: {
    flex: 1,
  },
  copy: {
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  box: {
    borderWidth: 1,
    borderRadius: borderRadius.md,
    padding: spacing.md,
  },
  boxText: {
    lineHeight: 20,
  },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    alignSelf: 'flex-start',
    marginTop: spacing.sm,
  },
  toggleText: {
    fontWeight: '600',
  },
});
