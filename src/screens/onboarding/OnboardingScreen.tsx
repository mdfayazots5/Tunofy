import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Animated,
  useWindowDimensions,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@theme/ThemeProvider';
import { spacing, lightColors } from '@theme/tokens';
import { Button } from '@components/common/Button';
import { useAppStore } from '../../store/useAppStore';
import { Music, Globe, Radio } from 'lucide-react-native';

const ICON_COLOR = lightColors.brand.primary;

interface OnboardingItem {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
}

const ONBOARDING_DATA: OnboardingItem[] = [
  {
    id: '1',
    title: 'Thousands of Radio Stations',
    description:
      'Tens of thousands of live radio stations from all around the world, in one place.',
    icon: <Radio size={120} color={ICON_COLOR} />,
  },
  {
    id: '2',
    title: 'Discover by Genre, Country & Language',
    description: 'Find what you want to hear by genre, by country or by language.',
    icon: <Globe size={120} color={ICON_COLOR} />,
  },
  {
    id: '3',
    title: 'Listen Live, Anywhere',
    description:
      'Keep listening with the screen off, and save your favorite stations on this device.',
    icon: <Music size={120} color={ICON_COLOR} />,
  },
];

export const OnboardingScreen = () => {
  const { colors, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const setOnboardingSeen = useAppStore((state) => state.setOnboardingSeen);
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollX = useRef(new Animated.Value(0)).current;
  const flatListRef = useRef<FlatList>(null);

  const { width } = useWindowDimensions();

  // The page is worked out from the scroll position, not from viewability callbacks: on the
  // website those never fire, which left "Next" stuck on the first slide.
  const onScroll = Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
    useNativeDriver: false,
    listener: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const page = Math.round(event.nativeEvent.contentOffset.x / Math.max(width, 1));
      setCurrentIndex(Math.min(Math.max(page, 0), ONBOARDING_DATA.length - 1));
    },
  });

  const handleNext = () => {
    if (currentIndex < ONBOARDING_DATA.length - 1) {
      // scrollToOffset works on every platform; scrollToIndex needs item layouts the web
      // list does not have.
      flatListRef.current?.scrollToOffset({ offset: (currentIndex + 1) * width, animated: true });
      setCurrentIndex(currentIndex + 1);
    } else {
      setOnboardingSeen(true);
    }
  };

  const handleSkip = () => {
    setOnboardingSeen(true);
  };

  const renderItem = ({ item }: { item: OnboardingItem }) => (
    <View style={[styles.slide, { width }]}>
      <View style={styles.iconContainer}>{item.icon}</View>
      <View style={styles.textContainer}>
        <Text style={[styles.title, { color: colors.text.primary, fontSize: typography.h1.size }]}>
          {item.title}
        </Text>
        <Text
          style={[
            styles.description,
            { color: colors.text.secondary, fontSize: typography.body.large.size },
          ]}
        >
          {item.description}
        </Text>
      </View>
    </View>
  );

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface.main,
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
        },
      ]}
    >
      <View style={styles.header}>
        <Button label="Skip" variant="ghost" onPress={handleSkip} style={styles.skipButton} />
      </View>

      <FlatList
        data={ONBOARDING_DATA}
        renderItem={renderItem}
        horizontal
        showsHorizontalScrollIndicator={false}
        pagingEnabled
        bounces={false}
        keyExtractor={(item) => item.id}
        onScroll={onScroll}
        scrollEventThrottle={16}
        getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
        ref={flatListRef}
      />

      <View style={styles.footer}>
        <View style={styles.pagination}>
          {ONBOARDING_DATA.map((_, i) => {
            const inputRange = [(i - 1) * width, i * width, (i + 1) * width];
            const dotWidth = scrollX.interpolate({
              inputRange,
              outputRange: [10, 20, 10],
              extrapolate: 'clamp',
            });
            const opacity = scrollX.interpolate({
              inputRange,
              outputRange: [0.3, 1, 0.3],
              extrapolate: 'clamp',
            });

            return (
              <Animated.View
                key={i.toString()}
                style={[
                  styles.dot,
                  { width: dotWidth, opacity, backgroundColor: colors.brand.primary },
                ]}
              />
            );
          })}
        </View>

        <Button
          label={currentIndex === ONBOARDING_DATA.length - 1 ? 'Get Started' : 'Next'}
          variant="primary"
          onPress={handleNext}
          style={styles.nextButton}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing.lg,
    alignItems: 'flex-end',
  },
  skipButton: {
    padding: spacing.sm,
  },
  slide: {
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    flex: 0.6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Keeps lines a readable length on tablets and computers.
  textContainer: {
    flex: 0.4,
    alignItems: 'center',
    maxWidth: 560,
  },
  title: {
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  description: {
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: spacing.lg,
  },
  footer: {
    padding: spacing.xl,
    alignItems: 'center',
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  pagination: {
    flexDirection: 'row',
    height: 64,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dot: {
    height: 10,
    borderRadius: 5,
    marginHorizontal: 4,
  },
  nextButton: {
    width: '100%',
  },
});
