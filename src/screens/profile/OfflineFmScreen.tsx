import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Car, Headphones, Radio, Search, Smartphone, Wifi } from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { borderRadius, shadows, spacing } from '../../theme/tokens';
import { AppHeader } from '../../components/layout/AppHeader';
import { GlassScreen } from '../../components/layout/GlassScreen';
import { BackButton } from '../../components/common/BackButton';
import { useChromeInsets } from '../../hooks/useChromeInsets';
import { useScaledStyles } from '../../hooks/useScaledStyles';

type IconType = React.ComponentType<{ size?: number; color?: string }>;

interface Step {
  Icon: IconType;
  title: string;
  text: string;
}

const HOW_TO: Step[] = [
  {
    Icon: Headphones,
    title: 'Plug in wired earphones',
    text: 'The earphone wire works as the FM antenna. Bluetooth earphones cannot pick up FM.',
  },
  {
    Icon: Search,
    title: "Open your phone's FM Radio app",
    text: 'Look for "FM Radio" or "Radio" in your app drawer, then scan for channels.',
  },
  {
    Icon: Radio,
    title: 'Listen with no internet',
    text: 'FM is broadcast over the air, so it uses no mobile data and works without signal.',
  },
];

/**
 * "Offline FM" (owner request, 2026-12-05). Real FM is received by a tuner chip in the
 * phone, which Android opens only to the phone maker's own FM app; Tunofy streams
 * internet radio and cannot receive FM itself. This screen says so plainly and shows how
 * to listen to FM without internet where the phone supports it.
 */
export const OfflineFmScreen: React.FC = () => {
  const styles = useScaledStyles(baseStyles);
  const { colors, typography } = useTheme();
  const chrome = useChromeInsets();

  const card = [styles.card, { backgroundColor: colors.surface.card }];
  const title = [styles.cardTitle, { color: colors.text.primary }];
  const body = [styles.body, { color: colors.text.secondary }];

  return (
    <GlassScreen header={<AppHeader title="Offline FM" leftAction={<BackButton />} />}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: chrome.top + spacing.md,
          paddingBottom: chrome.bottom,
          paddingHorizontal: spacing.lg,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.hero, { backgroundColor: colors.brand.primary }]}>
          <Radio size={36} color="#FFFFFF" />
          <Text style={[styles.heroTitle, { fontSize: typography.heading.large.size }]}>
            FM radio without internet
          </Text>
          <Text style={styles.heroText}>
            Real FM is picked up by an FM chip inside the phone and plays in your phone&apos;s
            own FM Radio app, not in Tunofy. Tunofy plays stations over the internet.
          </Text>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text.muted }]}>How to listen</Text>
        <View style={card}>
          {HOW_TO.map(({ Icon, title: stepTitle, text }, index) => (
            <View
              key={stepTitle}
              style={[
                styles.step,
                index > 0 && {
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: colors.border.main,
                },
              ]}
            >
              <View style={[styles.stepIcon, { backgroundColor: colors.brand.primary + '1F' }]}>
                <Icon size={20} color={colors.brand.primary} />
              </View>
              <View style={styles.stepText}>
                <Text style={title}>{stepTitle}</Text>
                <Text style={body}>{text}</Text>
              </View>
            </View>
          ))}
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text.muted }]}>
          No FM Radio app?
        </Text>
        <View style={card}>
          <View style={styles.step}>
            <View style={[styles.stepIcon, { backgroundColor: colors.brand.primary + '1F' }]}>
              <Smartphone size={20} color={colors.brand.primary} />
            </View>
            <View style={styles.stepText}>
              <Text style={title}>Your phone has no FM receiver</Text>
              <Text style={body}>
                Many newer phones and every iPhone have no FM chip, so no app can play FM on
                them. There, radio needs mobile data or Wi-Fi.
              </Text>
            </View>
          </View>
          <View
            style={[
              styles.step,
              { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border.main },
            ]}
          >
            <View style={[styles.stepIcon, { backgroundColor: colors.brand.primary + '1F' }]}>
              <Wifi size={20} color={colors.brand.primary} />
            </View>
            <View style={styles.stepText}>
              <Text style={title}>Tunofy uses little data</Text>
              <Text style={body}>
                About 30 MB an hour for a standard station and about 60 MB an hour for HD
                (128 kbps).
              </Text>
            </View>
          </View>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text.muted }]}>In the car</Text>
        <View style={card}>
          <View style={styles.step}>
            <View style={[styles.stepIcon, { backgroundColor: colors.brand.primary + '1F' }]}>
              <Car size={20} color={colors.brand.primary} />
            </View>
            <View style={styles.stepText}>
              <Text style={title}>Use the car stereo or Bluetooth</Text>
              <Text style={body}>
                The car stereo has its own FM tuner and needs no phone. To play Tunofy
                stations in the car, connect your phone by Bluetooth.
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </GlassScreen>
  );
};

const baseStyles = StyleSheet.create({
  hero: {
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    gap: spacing.sm,
    ...shadows.md,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  heroText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 14,
    lineHeight: 20,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  card: {
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    ...shadows.sm,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: spacing.md,
  },
  stepIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {
    flex: 1,
    marginLeft: spacing.md,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 2,
  },
  body: {
    fontSize: 13,
    lineHeight: 19,
  },
});
