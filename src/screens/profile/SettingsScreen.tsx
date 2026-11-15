import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { AppHeader } from '../../components/layout/AppHeader';
import { GlassScreen } from '../../components/layout/GlassScreen';
import { useChromeInsets } from '../../hooks/useChromeInsets';
import { BackButton } from '../../components/common/BackButton';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing, borderRadius, shadows } from '../../theme/tokens';
import { useThemeStore } from '../../store/useThemeStore';
import { SettingsItemRow } from '../../components/profile/SettingsItemRow';
import { ThemeSegmentedControl } from '../../components/profile/ThemeSegmentedControl';
import { ABOUT_CONTENT } from '../../constants/staticContent';

export const SettingsScreen: React.FC = () => {
  const chrome = useChromeInsets();
  const { colors, typography } = useTheme();
  const mode = useThemeStore((state) => state.mode);
  const setMode = useThemeStore((state) => state.setMode);

  const renderSection = (title: string, children: React.ReactNode) => (
    <View style={styles.section}>
      <Text
        style={[styles.sectionTitle, { color: colors.text.muted, fontSize: typography.body.small.size }]}
      >
        {title}
      </Text>
      <View style={[styles.sectionContent, { backgroundColor: colors.surface.card }]}>{children}</View>
    </View>
  );

  return (
    <GlassScreen header={<AppHeader title="Settings" leftAction={<BackButton />} />}>
      <ScrollView
        contentContainerStyle={{ paddingTop: chrome.top, paddingBottom: chrome.bottom }}
        showsVerticalScrollIndicator={false}
      >
        {renderSection('Appearance', (
          <View style={styles.themeContainer}>
            <Text
              style={[styles.themeLabel, { color: colors.text.primary, fontSize: typography.body.medium.size }]}
            >
              App Theme
            </Text>
            <ThemeSegmentedControl value={mode} onChange={setMode} />
          </View>
        ))}

        {renderSection('About', (
          <SettingsItemRow label="App Version" value={ABOUT_CONTENT.version} showChevron={false} />
        ))}
      </ScrollView>
    </GlassScreen>
  );
};

const styles = StyleSheet.create({
  section: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  sectionTitle: {
    fontWeight: '700',
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  sectionContent: {
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.lg,
    ...shadows.sm,
  },
  themeContainer: {
    paddingVertical: spacing.lg,
  },
  themeLabel: {
    fontWeight: '600',
    marginBottom: spacing.md,
  },
});
