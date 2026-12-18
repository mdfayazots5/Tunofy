import React, { useEffect, useRef, useState } from 'react';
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
import { useManagedStationsStore } from '../../store/useManagedStationsStore';
import { ErrorState } from '../../components/feedback/ErrorState';
import { useTheme } from '../../theme/ThemeProvider';

/** Long enough for the opening to play once; the app never waits longer than its data needs. */
const MIN_SPLASH_MS = 1600;
const WORDMARK = 'TUNOFY'.split('');
const RING_COUNT = 3;
const RING_PERIOD_MS = 2400;
/** Resting heights of the equaliser bars; each one bounces at its own speed. */
const BARS = [14, 26, 38, 22, 34, 18, 30];

/**
 * The opening: a glass logo tile sending out sound waves, the name arriving letter by
 * letter, and a live equaliser. It is the brand moment and the wait for saved data in one.
 */
export const SplashScreen = () => {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const setStartupResolved = useAppStore((state) => state.setStartupResolved);
  const [startupError, setStartupError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const mark = useRef(new Animated.Value(0)).current;
  const rings = useRef(Array.from({ length: RING_COUNT }, () => new Animated.Value(0))).current;
  const letters = useRef(WORDMARK.map(() => new Animated.Value(0))).current;
  const bars = useRef(BARS.map(() => new Animated.Value(0.35))).current;
  const tagline = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const running: Animated.CompositeAnimation[] = [];
    const start = (animation: Animated.CompositeAnimation) => {
      running.push(animation);
      animation.start();
    };

    start(Animated.spring(mark, { toValue: 1, friction: 6, tension: 60, useNativeDriver: true }));

    rings.forEach((ring, index) => {
      start(
        Animated.sequence([
          Animated.delay((RING_PERIOD_MS / RING_COUNT) * index),
          Animated.loop(
            Animated.timing(ring, {
              toValue: 1,
              duration: RING_PERIOD_MS,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }),
          ),
        ]),
      );
    });

    start(
      Animated.sequence([
        Animated.delay(250),
        Animated.stagger(
          70,
          letters.map((letter) =>
            Animated.timing(letter, {
              toValue: 1,
              duration: 420,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
          ),
        ),
        Animated.timing(tagline, { toValue: 1, duration: 500, useNativeDriver: true }),
      ]),
    );

    bars.forEach((bar, index) => {
      const duration = 380 + ((index * 137) % 260);
      start(
        Animated.loop(
          Animated.sequence([
            Animated.timing(bar, {
              toValue: 1,
              duration,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
            Animated.timing(bar, {
              toValue: 0.3,
              duration,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
          ]),
        ),
      );
    });

    return () => running.forEach((animation) => animation.stop());
  }, [mark, rings, letters, bars, tagline]);

  useEffect(() => {
    // Retry reads saved data again; it never clears or replaces the user's storage.
    let cancelled = false;
    setStartupError(null);
    let delayTimer: ReturnType<typeof setTimeout>;
    const minimumDelay = new Promise<void>((resolve) => {
      delayTimer = setTimeout(resolve, MIN_SPLASH_MS);
    });
    // Stations added in Admin load alongside; the app never waits for them (a failure only
    // leaves them out, and Admin shows why).
    if (useManagedStationsStore.getState().status === 'idle') {
      void useManagedStationsStore.getState().load();
    }
    const savedDataLoaded = waitForHydration([
      useAppStore,
      useProfileStore,
      useFavoritesStore,
      useHistoryStore,
      useSearchStore,
      useThemeStore,
    ]);
    Promise.all([minimumDelay, savedDataLoaded])
      .then(() => {
        if (!cancelled) setStartupResolved(true);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setStartupError(
            error instanceof Error ? error.message : 'Could not load your saved data.',
          );
        }
      });

    return () => {
      cancelled = true;
      clearTimeout(delayTimer);
    };
  }, [attempt, setStartupResolved]);

  if (startupError) {
    return (
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.surface.main }]}>
        <ErrorState
          title="Could not open your saved data"
          message={startupError}
          onRetry={() => setAttempt((value) => value + 1)}
        />
      </View>
    );
  }

  return (
    <View style={styles.container} accessibilityLabel="Tunofy is starting">
      <LinearGradient
        colors={['#07060F', '#17133A', '#2A1238', '#08070F']}
        locations={[0, 0.42, 0.7, 1]}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.content}>
        <View style={styles.markArea}>
          {rings.map((ring, index) => (
            <Animated.View
              key={index}
              style={[
                styles.ring,
                {
                  opacity: ring.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.5, 0] }),
                  transform: [
                    { scale: ring.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1.9] }) },
                  ],
                },
              ]}
            />
          ))}

          <Animated.View
            style={{
              opacity: mark,
              transform: [
                { scale: mark.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) },
              ],
            }}
          >
            <LinearGradient
              colors={['#9A8CFF', '#6C63FF', '#FF6584']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.mark}
            >
              <LinearGradient
                colors={['rgba(255,255,255,0.42)', 'rgba(255,255,255,0.04)', 'transparent']}
                locations={[0, 0.45, 1]}
                style={styles.markShine}
              />
              <Radio size={58} color="#FFFFFF" strokeWidth={1.7} />
            </LinearGradient>
          </Animated.View>
        </View>

        <View style={styles.wordmark}>
          {WORDMARK.map((char, index) => (
            <Animated.Text
              key={index}
              style={[
                styles.letter,
                {
                  opacity: letters[index],
                  transform: [
                    {
                      translateY: letters[index].interpolate({
                        inputRange: [0, 1],
                        outputRange: [14, 0],
                      }),
                    },
                  ],
                },
              ]}
            >
              {char}
            </Animated.Text>
          ))}
        </View>

        <Animated.Text style={[styles.tagline, { opacity: tagline }]}>
          LIVE RADIO · EVERY STATION · ONE TAP
        </Animated.Text>

        <View style={styles.equaliser}>
          {BARS.map((barHeight, index) => (
            <Animated.View
              key={index}
              style={[
                styles.bar,
                {
                  height: barHeight,
                  backgroundColor: index % 2 === 0 ? '#A89EFF' : '#FF8FB0',
                  transform: [{ scaleY: bars[index] }],
                },
              ]}
            />
          ))}
        </View>
      </View>

      <Text style={[styles.footer, { bottom: Math.max(insets.bottom, spacing.lg) }]}>
        Streaming the world’s radio
      </Text>
    </View>
  );
};

const MARK_SIZE = 124;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    backgroundColor: '#07060F',
  },
  content: {
    alignItems: 'center',
    marginTop: -spacing.xl,
  },
  markArea: {
    width: 260,
    height: 260,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    width: MARK_SIZE,
    height: MARK_SIZE,
    borderRadius: 38,
    borderWidth: 1.5,
    borderColor: '#A89EFF',
  },
  mark: {
    width: MARK_SIZE,
    height: MARK_SIZE,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  markShine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '60%',
  },
  wordmark: {
    flexDirection: 'row',
    marginTop: spacing.sm,
  },
  letter: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: 9,
  },
  tagline: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 2.4,
    marginTop: spacing.md,
  },
  equaliser: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.xl,
  },
  bar: {
    width: 4,
    borderRadius: 2,
  },
  footer: {
    position: 'absolute',
    color: 'rgba(255,255,255,0.38)',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.6,
  },
});
