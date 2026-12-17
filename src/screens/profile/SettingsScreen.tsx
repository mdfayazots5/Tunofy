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
import { TextSizePicker } from '../../components/profile/TextSizePicker';
import { StationLogo } from '../../components/station/StationLogo';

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
          'Display',
          <>
            <View style={styles.block}>
              <Text
                style={[
                  styles.label,
                  { color: colors.text.primary, fontSize: typography.body.medium.size },
                ]}
              >
                Text size
              </Text>
              <Text
                style={[
                  styles.hint,
                  { color: colors.text.secondary, fontSize: typography.body.small.size },
                ]}
              >
                Makes text easier to read. Station cards grow a little too.
              </Text>
              <TextSizePicker value={appSize} onChange={setAppSize} />
              {/* Live preview: the same text and card sizes the app will use. */}
              <View
                style={[styles.preview, { borderColor: colors.border.main }]}
                accessibilityLabel="Preview"
              >
                <View style={styles.previewRow}>
                  <StationLogo
                    uri=""
                    name="Tunofy Radio"
                    style={[styles.previewLogo, { width: sz(56), height: sz(56) }]}
                    letterSize={sz(24)}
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
                      style={{
                        color: colors.text.secondary,
                        fontSize: typography.body.medium.size,
                      }}
                      numberOfLines={1}
                    >
                      Telugu Music • India
                    </Text>
                  </View>
                </View>
                <Text
                  style={[
                    styles.previewBody,
                    {
                      color: colors.text.secondary,
                      fontSize: typography.body.medium.size,
                      lineHeight: Math.round(typography.body.medium.size * 1.4),
                    },
                  ]}
                >
                  Live radio from around the world, in your language.
                </Text>
              </View>
            </View>
            <View style={[styles.block, styles.divided, { borderTopColor: colors.border.main }]}>
              <Text
                style={[
                  styles.label,
                  { color: colors.text.primary, fontSize: typography.body.medium.size },
                ]}
              >
                App Theme
              </Text>
              <ThemeSegmentedControl value={mode} onChange={setMode} />
            </View>
          </>,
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
  block: {
    paddingVertical: spacing.lg,
  },
  divided: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  label: {
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  hint: {
    marginBottom: spacing.md,
  },
  preview: {
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  previewBody: {
    marginTop: spacing.sm,
  },
  previewLogo: {
    borderRadius: borderRadius.md,
  },
  previewText: {
    flex: 1,
    marginLeft: spacing.md,
  },
});
