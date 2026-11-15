import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { History, Settings, User, Info, Shield, FileText } from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing, borderRadius, shadows } from '../../theme/tokens';
import { useProfileStore } from '../../store/useProfileStore';
import { ProfileRoutes } from '../../navigation/navigation.constants';
import { ProfileHeaderCard } from '../../components/profile/ProfileHeaderCard';
import { PreferenceSummaryCard } from '../../components/profile/PreferenceSummaryCard';
import { SettingsItemRow } from '../../components/profile/SettingsItemRow';
import { ABOUT_CONTENT } from '../../constants/staticContent';

export const ProfileScreen: React.FC<any> = ({ navigation }) => {
  const { colors, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const profile = useProfileStore((state) => state.profile);
  const iconColor = colors.brand.primary;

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
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top, paddingBottom: spacing.xxl }}
        showsVerticalScrollIndicator={false}
      >
        <ProfileHeaderCard
          profile={profile}
          onPress={() => navigation.navigate(ProfileRoutes.EDIT_PROFILE)}
        />
        <PreferenceSummaryCard profile={profile} />

        {renderSection('You', (
          <>
            <SettingsItemRow
              label="Your details"
              icon={<User size={20} color={iconColor} />}
              onPress={() => navigation.navigate(ProfileRoutes.EDIT_PROFILE)}
            />
            <SettingsItemRow
              label="Listening History"
              icon={<History size={20} color={iconColor} />}
              onPress={() => navigation.navigate(ProfileRoutes.RECENT_LISTENING)}
            />
            <SettingsItemRow
              label="Settings"
              icon={<Settings size={20} color={iconColor} />}
              onPress={() => navigation.navigate(ProfileRoutes.SETTINGS)}
            />
          </>
        ))}

        {renderSection('About', (
          <>
            <SettingsItemRow
              label="About Tunofy"
              icon={<Info size={20} color={iconColor} />}
              onPress={() => navigation.navigate(ProfileRoutes.ABOUT)}
            />
            <SettingsItemRow
              label="Privacy Policy"
              icon={<Shield size={20} color={iconColor} />}
              onPress={() => navigation.navigate(ProfileRoutes.PRIVACY)}
            />
            <SettingsItemRow
              label="Terms & Conditions"
              icon={<FileText size={20} color={iconColor} />}
              onPress={() => navigation.navigate(ProfileRoutes.TERMS)}
            />
          </>
        ))}

        <View style={styles.versionContainer}>
          <Text
            style={[styles.versionText, { color: colors.text.muted, fontSize: typography.body.small.size }]}
          >
            Tunofy v{ABOUT_CONTENT.version}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  section: {
    marginBottom: spacing.xl,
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
  versionContainer: {
    alignItems: 'center',
    marginTop: spacing.md,
  },
  versionText: {
    fontWeight: '500',
    opacity: 0.6,
  },
});
