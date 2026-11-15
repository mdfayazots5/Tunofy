import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ChevronLeft } from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing, borderRadius, shadows } from '../../theme/tokens';
import { useThemeStore } from '../../store/useThemeStore';
import { SettingsItemRow } from '../../components/profile/SettingsItemRow';
import { ThemeSegmentedControl } from '../../components/profile/ThemeSegmentedControl';
import { ABOUT_CONTENT } from '../../constants/staticContent';

export const SettingsScreen: React.FC = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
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
    <View style={[styles.container, { backgroundColor: colors.surface.main }]}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
          accessibilityLabel="Back"
        >
          <ChevronLeft size={28} color={colors.text.primary} />
        </TouchableOpacity>
        <Text
          style={[styles.headerTitle, { color: colors.text.primary, fontSize: typography.heading.h4.size }]}
        >
          Settings
        </Text>
        <View style={styles.backButton} />
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xxl }}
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
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
  },
  backButton: {
    width: 44,
    padding: spacing.sm,
  },
  headerTitle: {
    fontWeight: '800',
  },
  section: {
    marginTop: spacing.xl,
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
