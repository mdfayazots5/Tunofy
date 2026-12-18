import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Globe2,
  Heart,
  Lock,
  LucideIcon,
  MonitorSmartphone,
  Radio,
  Search,
  SlidersHorizontal,
} from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { borderRadius, shadows, spacing } from '../../theme/tokens';
import { Button } from '../../components/common/Button';
import { LegalSheet } from '../../components/landing/LegalSheet';
import { useLayout } from '../../hooks/useLayout';
import { useNavigation } from '@react-navigation/native';
import { useAppStore } from '../../store/useAppStore';
import { useProfileStore } from '../../store/useProfileStore';
import { RootRoutes } from '../../navigation/navigation.constants';
import { LANDING_CONTENT } from '../../constants/landingContent';
import { ABOUT_CONTENT, PRIVACY_POLICY, TERMS_AND_CONDITIONS } from '../../constants/staticContent';
import { LegalDocument } from '../../types/edgeStates';

const FEATURE_ICONS: Record<string, LucideIcon> = {
  local: Globe2,
  search: Search,
  favorites: Heart,
  player: SlidersHorizontal,
  devices: MonitorSmartphone,
  private: Lock,
};

/** The page never grows wider than this; wide windows centre it. */
const PAGE_MAX_WIDTH = 1100;

/**
 * The website's landing page (owner, 2026-12-18): what Tunofy is, for people who have not
 * used it yet. "Open Tunofy" and "Start listening" go on to the welcome slides and the
 * details form. There is no sign-in: someone who already filled in their details on this
 * device goes straight to Home instead (see `RootNavigator`), but can still open this page
 * at /welcome to show Tunofy to someone else.
 */
export const LandingScreen: React.FC = () => {
  const { colors, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const { size } = useLayout();
  const navigation = useNavigation<any>();
  const passLanding = useAppStore((state) => state.passLanding);
  const hasProfile = useProfileStore((state) => state.profile !== null);
  // Someone who already uses Tunofy on this device (opened /welcome) goes back into the app;
  // anyone else goes on to the welcome slides and the details form.
  const openApp = () => (hasProfile ? navigation.navigate(RootRoutes.APP) : passLanding());
  const [legal, setLegal] = useState<LegalDocument | null>(null);

  const featureColumns = size === 'wide' ? 3 : size === 'tablet' ? 2 : 1;
  const wide = size === 'wide';
  const content = LANDING_CONTENT;

  const sectionTitle = (title: string) => (
    <Text
      accessibilityRole="header"
      style={[styles.sectionTitle, { color: colors.text.primary, fontSize: typography.h3.size }]}
    >
      {title}
    </Text>
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.surface.main }]}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.page, { paddingTop: insets.top + spacing.md }]}>
          {/* Top bar: the name on the left, the way into the app on the right. */}
          <View style={styles.topBar}>
            <View style={styles.brand}>
              <LinearGradient
                colors={[colors.brand.primary, colors.brand.accent]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.brandTile}
              >
                <Radio size={20} color="#FFFFFF" />
              </LinearGradient>
              <Text style={[styles.brandName, { color: colors.text.primary }]}>Tunofy</Text>
            </View>
            <Button label={content.headerAction} size="sm" onPress={openApp} />
          </View>

          {/* Hero */}
          <View style={[styles.hero, wide && styles.heroWide]}>
            <View style={[styles.heroText, wide && styles.heroTextWide]}>
              <Text style={[styles.eyebrow, { color: colors.brand.primary }]}>
                {content.eyebrow.toUpperCase()}
              </Text>
              <Text
                accessibilityRole="header"
                style={[
                  styles.heroTitle,
                  {
                    color: colors.text.primary,
                    fontSize: wide ? 52 : typography.h1.size + 4,
                    lineHeight: wide ? 60 : typography.h1.size + 14,
                    textAlign: wide ? 'left' : 'center',
                  },
                ]}
              >
                {content.title}
              </Text>
              <Text
                style={[
                  styles.heroIntro,
                  {
                    color: colors.text.secondary,
                    fontSize: typography.body.large.size + 1,
                    textAlign: wide ? 'left' : 'center',
                  },
                ]}
              >
                {content.intro}
              </Text>
              <View style={[styles.heroActions, wide && styles.heroActionsWide]}>
                <Button
                  label={content.primaryAction}
                  size="lg"
                  onPress={openApp}
                  style={styles.primaryButton}
                />
              </View>
              <View style={[styles.note, wide && styles.noteWide]}>
                <Lock size={14} color={colors.text.muted} />
                <Text style={[styles.noteText, { color: colors.text.muted }]}>
                  {content.privacyNote}
                </Text>
              </View>
            </View>

            {/* A radio tile sending out waves: the same picture as the splash screen. */}
            <View style={styles.heroArt} accessible={false}>
              {[220, 170, 120].map((ring) => (
                <View
                  key={ring}
                  style={[
                    styles.ring,
                    {
                      width: ring,
                      height: ring,
                      borderRadius: ring / 2,
                      borderColor: colors.brand.primary + '33',
                    },
                  ]}
                />
              ))}
              <LinearGradient
                colors={[colors.brand.primary, colors.brand.accent]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.heroTile, shadows.md]}
              >
                <Radio size={40} color="#FFFFFF" />
              </LinearGradient>
            </View>
          </View>

          {/* Features */}
          {sectionTitle(content.featuresTitle)}
          <View style={styles.grid}>
            {content.features.map((feature) => {
              const Icon = FEATURE_ICONS[feature.key] ?? Radio;
              return (
                <View
                  key={feature.key}
                  style={[styles.cell, { width: `${100 / featureColumns}%` }]}
                >
                  <View
                    style={[
                      styles.card,
                      { backgroundColor: colors.surface.card, borderColor: colors.border.light },
                    ]}
                  >
                    <View
                      style={[styles.iconTile, { backgroundColor: colors.brand.primary + '1A' }]}
                    >
                      <Icon size={20} color={colors.brand.primary} />
                    </View>
                    <Text
                      style={[
                        styles.cardTitle,
                        { color: colors.text.primary, fontSize: typography.body.large.size },
                      ]}
                    >
                      {feature.title}
                    </Text>
                    <Text
                      style={[
                        styles.cardText,
                        { color: colors.text.secondary, fontSize: typography.body.medium.size },
                      ]}
                    >
                      {feature.text}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>

          {/* How it works */}
          {sectionTitle(content.stepsTitle)}
          <View style={[styles.steps, wide && styles.stepsWide]}>
            {content.steps.map((step, index) => (
              <View key={step.title} style={[styles.step, wide && styles.stepWide]}>
                <View style={[styles.stepNumber, { backgroundColor: colors.brand.primary }]}>
                  <Text style={styles.stepNumberText}>{index + 1}</Text>
                </View>
                <View style={styles.stepBody}>
                  <Text
                    style={[
                      styles.cardTitle,
                      { color: colors.text.primary, fontSize: typography.body.large.size },
                    ]}
                  >
                    {step.title}
                  </Text>
                  <Text
                    style={[
                      styles.cardText,
                      { color: colors.text.secondary, fontSize: typography.body.medium.size },
                    ]}
                  >
                    {step.text}
                  </Text>
                </View>
              </View>
            ))}
          </View>

          {/* How it is built: for clients and recruiters who want the technical picture. */}
          {sectionTitle(content.buildTitle)}
          <Text
            style={[
              styles.buildIntro,
              { color: colors.text.secondary, fontSize: typography.body.large.size },
            ]}
          >
            {content.buildIntro}
          </Text>
          <View style={styles.grid}>
            {content.buildFacts.map((fact) => (
              <View
                key={fact.title}
                style={[
                  styles.cell,
                  { width: `${100 / (wide ? 4 : featureColumns === 1 ? 1 : 2)}%` },
                ]}
              >
                <View
                  style={[
                    styles.fact,
                    { backgroundColor: colors.surface.card, borderLeftColor: colors.brand.primary },
                  ]}
                >
                  <Text
                    style={[
                      styles.cardTitle,
                      { color: colors.text.primary, fontSize: typography.body.medium.size + 1 },
                    ]}
                  >
                    {fact.title}
                  </Text>
                  <Text
                    style={[
                      styles.cardText,
                      { color: colors.text.secondary, fontSize: typography.body.medium.size },
                    ]}
                  >
                    {fact.text}
                  </Text>
                </View>
              </View>
            ))}
          </View>

          {/* Install */}
          <LinearGradient
            colors={[colors.brand.primary, colors.brand.accent]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.install}
          >
            <Text accessibilityRole="header" style={styles.installTitle}>
              {content.installTitle}
            </Text>
            <View style={[styles.installSteps, wide && styles.installStepsWide]}>
              {content.installSteps.map((item) => (
                <View key={item.platform} style={[styles.installStep, wide && styles.flexOne]}>
                  <Text style={styles.installPlatform}>{item.platform}</Text>
                  <Text style={styles.installText}>{item.text}</Text>
                </View>
              ))}
            </View>
            <Pressable
              onPress={openApp}
              accessibilityRole="button"
              style={({ pressed }) => [styles.installButton, pressed && styles.pressed]}
            >
              <Text style={[styles.installButtonText, { color: colors.brand.primary }]}>
                {content.primaryAction}
              </Text>
            </Pressable>
          </LinearGradient>

          {/* Footer */}
          <View style={[styles.footer, { borderTopColor: colors.border.main }]}>
            <Text style={[styles.footerText, { color: colors.text.muted }]}>{content.source}</Text>
            <View style={styles.footerLinks}>
              <Pressable
                onPress={() => setLegal(PRIVACY_POLICY)}
                accessibilityRole="link"
                hitSlop={8}
              >
                <Text style={[styles.footerLink, { color: colors.brand.primary }]}>
                  Privacy Policy
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setLegal(TERMS_AND_CONDITIONS)}
                accessibilityRole="link"
                hitSlop={8}
              >
                <Text style={[styles.footerLink, { color: colors.brand.primary }]}>
                  Terms & Conditions
                </Text>
              </Pressable>
              <Text style={[styles.footerText, { color: colors.text.muted }]}>
                Version {ABOUT_CONTENT.version}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
      <LegalSheet document={legal} onClose={() => setLegal(null)} />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  page: {
    width: '100%',
    maxWidth: PAGE_MAX_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  brandTile: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  hero: {
    alignItems: 'center',
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xl,
    gap: spacing.xl,
  },
  heroWide: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 72,
    paddingBottom: 72,
  },
  heroText: {
    alignItems: 'center',
    maxWidth: 620,
  },
  heroTextWide: {
    flex: 1,
    alignItems: 'flex-start',
  },
  eyebrow: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: spacing.sm,
  },
  heroTitle: {
    fontWeight: '800',
    marginBottom: spacing.md,
  },
  heroIntro: {
    lineHeight: 26,
    marginBottom: spacing.lg,
  },
  heroActions: {
    width: '100%',
    maxWidth: 360,
  },
  heroActionsWide: {
    maxWidth: 260,
  },
  primaryButton: {
    width: '100%',
  },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  noteWide: {
    alignSelf: 'flex-start',
  },
  noteText: {
    fontSize: 13,
  },
  heroArt: {
    width: 240,
    height: 240,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    borderWidth: 2,
  },
  heroTile: {
    width: 88,
    height: 88,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontWeight: '800',
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -spacing.xs,
  },
  cell: {
    padding: spacing.xs,
  },
  card: {
    flex: 1,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    padding: spacing.lg,
  },
  iconTile: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  cardTitle: {
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  cardText: {
    lineHeight: 21,
  },
  steps: {
    gap: spacing.md,
  },
  stepsWide: {
    flexDirection: 'row',
  },
  step: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'flex-start',
  },
  stepWide: {
    flex: 1,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  stepBody: {
    flex: 1,
  },
  install: {
    marginTop: spacing.xxl,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
  },
  installTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
    marginBottom: spacing.md,
  },
  installSteps: {
    gap: spacing.md,
  },
  installStepsWide: {
    flexDirection: 'row',
  },
  flexOne: {
    flex: 1,
  },
  installStep: {
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: borderRadius.lg,
    padding: spacing.md,
  },
  installPlatform: {
    color: '#FFFFFF',
    fontWeight: '700',
    marginBottom: 2,
  },
  installText: {
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 20,
  },
  // White on the gradient: the app's own buttons are the brand colour and vanish here.
  installButton: {
    marginTop: spacing.lg,
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  installButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
  buildIntro: {
    lineHeight: 24,
    marginBottom: spacing.md,
    maxWidth: 720,
  },
  fact: {
    flex: 1,
    borderRadius: borderRadius.md,
    borderLeftWidth: 3,
    padding: spacing.md,
  },
  footer: {
    marginTop: spacing.xxl,
    paddingTop: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: spacing.md,
  },
  footerText: {
    fontSize: 13,
    lineHeight: 19,
  },
  footerLinks: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.lg,
  },
  footerLink: {
    fontSize: 14,
    fontWeight: '600',
  },
});
