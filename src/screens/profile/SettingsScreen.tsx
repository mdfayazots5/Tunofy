import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { AppHeader } from '../../components/layout/AppHeader';
import { GlassScreen } from '../../components/layout/GlassScreen';
import { useChromeInsets } from '../../hooks/useChromeInsets';
import { BackButton } from '../../components/common/BackButton';
import { useTheme } from '../../theme/ThemeProvider';
import {
  APP_SIZES,
  APP_SIZE_LABEL,
  AppSize,
  spacing,
  borderRadius,
  shadows,
} from '../../theme/tokens';
import { useThemeStore } from '../../store/useThemeStore';
import { SettingsItemRow } from '../../components/profile/SettingsItemRow';
import { ThemeSegmentedControl } from '../../components/profile/ThemeSegmentedControl';
import { SegmentedControl } from '../../components/common/SegmentedControl';
import { StationLogo } from '../../components/station/StationLogo';

const APP_SIZE_OPTIONS: { id: AppSize; label: string }[] = APP_SIZES.map((id) => ({
  id,
  label: id === 'xlarge' ? 'X-Large' : APP_SIZE_LABEL[id],
}));
import { ABOUT_CONTENT } from '../../constants/staticContent';

export const SettingsScreen: React.FC = () => {
  const chrome = useChromeInsets();
  const { colors, typography, sz } = useTheme();
  const mode = useThemeStore((state) => state.mode);
  const setMode = useThemeStore((state) => state.setMode);
  const appSize = useThemeStore((state) => state.appSize);
  const setAppSize = useThemeStore((state) => state.setAppSize);

  const renderSection = (title: string, children: React.ReactNode) => (
    <View style={styles.section}>
      <Text
        style={[
          styles.sectionTitle,
          { color: colors.text.muted, fontSize: typography.body.small.size },
        ]}
      >
        {title}
      </Text>
      <View style={[styles.sectionContent, { backgroundColor: colors.surface.card }]}>
        {children}
      </View>
    </View>
  );

  return (
    <GlassScreen header={<AppHeader title="Settings" leftAction={<BackButton />} />}>
      <ScrollView
        contentContainerStyle={{ paddingTop: chrome.top, paddingBottom: chrome.bottom }}
        showsVerticalScrollIndicator={false}
      >
        {renderSection(
          'Appearance',
          <View style={styles.themeContainer}>
            <Text
              style={[
                styles.themeLabel,
                { color: colors.text.primary, fontSize: typography.body.medium.size },
              ]}
            >
              App Theme
            </Text>
            <ThemeSegmentedControl value={mode} onChange={setMode} />
          </View>,
        )}

        {renderSection(
          'App size',
          <View style={styles.themeContainer}>
            <Text
              style={[
                styles.themeLabel,
                { color: colors.text.primary, fontSize: typography.body.medium.size },
              ]}
            >
              Text and station cards
            </Text>
            <SegmentedControl
              options={APP_SIZE_OPTIONS}
              value={appSize}
              onChange={setAppSize}
              accessibilityLabel="App size"
            />
            {/* Live preview: the same card and text sizes the app will use. */}
            <View style={styles.preview}>
              <StationLogo
                uri=""
                name="Tunofy Radio"
                style={[styles.previewLogo, { width: sz(64), height: sz(64) }]}
                letterSize={sz(26)}
              />
              <View style={styles.previewText}>
                <Text
                  style={{
                    color: colors.text.primary,
                    fontSize: typography.body.large.size,
                    fontWeight: '700',
                  }}
                  numberOfLines={1}
                >
                  Tunofy Radio
                </Text>
                <Text
                  style={{ color: colors.text.secondary, fontSize: typography.body.medium.size }}
                  numberOfLines={1}
                >
                  Telugu Music • India
                </Text>
              </View>
            </View>
          </View>,
        )}

        {renderSection(
          'About',
          <SettingsItemRow label="App Version" value={ABOUT_CONTENT.version} showChevron={false} />,
        )}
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
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  previewLogo: {
    borderRadius: borderRadius.md,
  },
  previewText: {
    flex: 1,
    marginLeft: spacing.md,
  },
});
