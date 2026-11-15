import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Radio } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing } from '@theme/tokens';
import { useAppStore } from '../../store/useAppStore';
import { useProfileStore } from '../../store/useProfileStore';
import { useFavoritesStore } from '../../store/useFavoritesStore';
import { useHistoryStore } from '../../store/useHistoryStore';
import { useSearchStore } from '../../store/useSearchStore';
import { useThemeStore } from '../../store/useThemeStore';
import { waitForHydration } from '../../services/storage';

/** Keep the branded opening visible long enough to feel intentional, not like a flash. */
const MIN_SPLASH_MS = 900;
const ACCENT = '#A89EFF';

export const SplashScreen = () => {
  const insets = useSafeAreaInsets();
  const setStartupResolved = useAppStore((state) => state.setStartupResolved);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0.96)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 650,
      useNativeDriver: true,
      easing: Easing.out(Easing.cubic),
    }).start();

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.04,
          duration: 1700,
          useNativeDriver: true,
          easing: Easing.inOut(Easing.sin),
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.96,
          duration: 1700,
          useNativeDriver: true,
          easing: Easing.inOut(Easing.sin),
        }),
      ]),
    );
    pulseLoop.start();

    // Wait for on-device settings and listening data before routing past the opening screen.
    let cancelled = false;
    const minimumDelay = new Promise<void>((resolve) => setTimeout(resolve, MIN_SPLASH_MS));
    const savedDataLoaded = waitForHydration([
      useAppStore,
      useProfileStore,
      useFavoritesStore,
      useHistoryStore,
      useSearchStore,
      useThemeStore,
    ]);
    Promise.all([minimumDelay, savedDataLoaded]).then(() => {
      if (!cancelled) setStartupResolved(true);
    });

    return () => {
      cancelled = true;
      pulseLoop.stop();
    };
  }, [fadeAnim, pulseAnim, setStartupResolved]);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#090811', '#15132B', '#0B0A13']}
        locations={[0, 0.52, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.topGlow} />
      <View style={styles.bottomGlow} />

      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        <Animated.View style={[styles.markFrame, { transform: [{ scale: pulseAnim }] }]}>
          <View style={styles.markHalo} />
          <LinearGradient
            colors={['#8F83FF', '#6557E8', '#E879AA']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.mark}
          >
            <Radio size={66} color="#FFFFFF" strokeWidth={1.6} />
            <View style={styles.markShine} />
          </LinearGradient>
        </Animated.View>

        <Text style={styles.wordmark}>TUNOFY</Text>
        <View style={styles.wordmarkRule} />
        <Text style={styles.tagline}>LIVE RADIO. YOUR WORLD.</Text>

        <View style={styles.waveform} accessibilityLabel="Tunofy is starting">
          {[18, 31, 44, 31, 18].map((height, index) => (
            <View
              key={index}
              style={[
                styles.waveBar,
                {
                  height,
                  backgroundColor: index === 2 ? '#F39BC0' : ACCENT,
                  opacity: index === 2 ? 1 : 0.55 + (2 - Math.abs(2 - index)) * 0.12,
                },
              ]}
            />
          ))}
        </View>
      </Animated.View>

      <View style={[styles.footer, { bottom: Math.max(insets.bottom, spacing.lg) }]}>
        <View style={styles.footerDot} />
        <Text style={styles.footerText}>YOUR STATIONS, ONE TAP AWAY</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    backgroundColor: '#090811',
  },
  topGlow: {
    position: 'absolute',
    top: '14%',
    right: -105,
    width: 270,
    height: 270,
    borderRadius: 135,
    backgroundColor: '#6C63FF',
    opacity: 0.09,
  },
  bottomGlow: {
    position: 'absolute',
    bottom: '8%',
    left: -120,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: '#E879AA',
    opacity: 0.07,
  },
  content: {
    alignItems: 'center',
    marginTop: -spacing.xl,
  },
  markFrame: {
    width: 174,
    height: 174,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  markHalo: {
    position: 'absolute',
    width: 174,
    height: 174,
    borderRadius: 48,
    backgroundColor: '#8D7CFF',
    opacity: 0.13,
    transform: [{ scale: 1.12 }],
  },
  mark: {
    width: 150,
    height: 150,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    shadowColor: '#8D7CFF',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.36,
    shadowRadius: 28,
    elevation: 16,
  },
  markShine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 50,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  wordmark: {
    color: '#FFFFFF',
    fontSize: 31,
    fontWeight: '800',
    letterSpacing: 8,
    marginLeft: 8,
  },
  wordmarkRule: {
    width: 38,
    height: 2,
    borderRadius: 1,
    marginTop: spacing.md,
    backgroundColor: '#A89EFF',
  },
  tagline: {
    color: 'rgba(255,255,255,0.64)',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2.2,
    marginTop: spacing.md,
  },
  waveform: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xl,
    gap: 7,
  },
  waveBar: {
    width: 4,
    borderRadius: 3,
  },
  footer: {
    position: 'absolute',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  footerDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#F39BC0',
  },
  footerText: {
    color: 'rgba(255,255,255,0.46)',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
});
