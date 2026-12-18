import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Lock } from 'lucide-react-native';
import { useTheme } from '@theme/ThemeProvider';
import { spacing } from '@theme/tokens';
import { ProfileForm } from '../../components/profile/ProfileForm';
import { useProfileStore } from '../../store/useProfileStore';

/**
 * Shown once, after the intro slides. The app cannot be entered until it is filled in.
 * Saving the details makes the root navigator move on to the app by itself.
 */
export const YourDetailsScreen: React.FC = () => {
  const { colors, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const saveProfile = useProfileStore((state) => state.saveProfile);

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.surface.main }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + spacing.xl,
          paddingBottom: insets.bottom + spacing.xl,
          paddingHorizontal: spacing.lg,
          // A form column, not a full-width stretch, on tablets and computers.
          width: '100%',
          maxWidth: 560,
          alignSelf: 'center',
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.title, { color: colors.text.primary, fontSize: typography.h2.size }]}>
          Tell us about you
        </Text>
        <Text
          style={[
            styles.subtitle,
            { color: colors.text.secondary, fontSize: typography.body.large.size },
          ]}
        >
          We use this to show stations from your country and in your language first.
        </Text>

        <View style={[styles.note, { backgroundColor: colors.surface.card }]}>
          <Lock size={16} color={colors.brand.primary} />
          <Text
            style={[
              styles.noteText,
              { color: colors.text.secondary, fontSize: typography.body.medium.size },
            ]}
          >
            Your details stay on this device only. No account, no password.
          </Text>
        </View>

        <ProfileForm submitLabel="Start listening" onSubmit={saveProfile} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  title: {
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  subtitle: {
    marginBottom: spacing.lg,
    lineHeight: 22,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: 12,
    marginBottom: spacing.lg,
  },
  noteText: {
    flex: 1,
    marginLeft: spacing.sm,
  },
});
