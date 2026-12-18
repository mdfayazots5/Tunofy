import React from 'react';
import { View, StyleSheet, ScrollView, Text } from 'react-native';
import { AppHeader } from '../../components/layout/AppHeader';
import { GlassScreen } from '../../components/layout/GlassScreen';
import { useChromeInsets } from '../../hooks/useChromeInsets';
import { BackButton } from '../../components/common/BackButton';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/tokens';
import { StaticInfoHeader } from '../../components/common/StaticInfoHeader';
import { ABOUT_CONTENT } from '../../constants/staticContent';
import { useNavigation } from '@react-navigation/native';
import { Button } from '../../components/common/Button';
import { RootRoutes } from '../../navigation/navigation.constants';
import { USES_WEB_ADDRESSES } from '../../services/platform';

export const AboutScreen: React.FC = () => {
  const { colors, typography } = useTheme();
  const chrome = useChromeInsets();
  const navigation = useNavigation<any>();

  return (
    <GlassScreen header={<AppHeader title="About Tunofy" leftAction={<BackButton />} />}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={{ paddingTop: chrome.top, paddingBottom: chrome.bottom }}
        showsVerticalScrollIndicator={false}
      >
        <StaticInfoHeader title="About Tunofy" subtitle={ABOUT_CONTENT.tagline} showLogo={true} />

        <View style={styles.content}>
          <Text
            style={[
              styles.mission,
              { color: colors.text.secondary, fontSize: typography.body.large.size },
            ]}
          >
            {ABOUT_CONTENT.mission}
          </Text>

          <View style={[styles.divider, { backgroundColor: colors.border.subtle }]} />

          <Text
            style={[
              styles.team,
              { color: colors.text.muted, fontSize: typography.body.medium.size },
            ]}
          >
            {ABOUT_CONTENT.stationSource}
          </Text>

          {/* The website's overview page (/welcome), to show Tunofy to someone else. */}
          {USES_WEB_ADDRESSES && (
            <Button
              label="Open the Tunofy overview page"
              variant="outline"
              onPress={() => navigation.navigate(RootRoutes.LANDING)}
              style={styles.overviewButton}
            />
          )}

          <View style={styles.versionContainer}>
            <Text
              style={[
                styles.versionLabel,
                { color: colors.text.muted, fontSize: typography.caption.size },
              ]}
            >
              Version {ABOUT_CONTENT.version}
            </Text>
          </View>
        </View>
      </ScrollView>
    </GlassScreen>
  );
};

const styles = StyleSheet.create({
  overviewButton: {
    marginTop: spacing.lg,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
  },
  mission: {
    textAlign: 'center',
    lineHeight: 28,
    marginBottom: spacing.xl,
  },
  divider: {
    width: 40,
    height: 4,
    borderRadius: 2,
    marginBottom: spacing.xl,
  },
  team: {
    fontWeight: '600',
    marginBottom: spacing.xl,
  },
  versionContainer: {
    marginTop: spacing.xl,
    opacity: 0.5,
  },
  versionLabel: {
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
});
