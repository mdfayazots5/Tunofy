import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  Animated,
  useWindowDimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { Banner } from '../../types/home';
import { FeaturedCard } from '../station/FeaturedCard';
import { DotIndicator } from './DotIndicator';
import { spacing } from '@theme/tokens';

const AUTOPLAY_INTERVAL = 4000;

interface FeaturedBannerCarouselProps {
  data: Banner[];
  onPress?: (banner: Banner) => void;
}

export const FeaturedBannerCarousel: React.FC<FeaturedBannerCarouselProps> = ({
  data,
  onPress,
}) => {
  // The carousel's own width, not the window's: on tablets and computers the screen is
  // narrower than the window (side rail, centred content). The window is the first guess.
  const window = useWindowDimensions();
  const [width, setWidth] = useState(window.width);
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollX = useRef(new Animated.Value(0)).current;
  const flatListRef = useRef<FlatList>(null);
  // Only the slide on screen moves, and only while Home is the tab in front.
  const focused = useIsFocused();
  const movingIndex = focused ? currentIndex : -1;
  const autoplayTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const isUserInteracting = useRef(false);

  const startAutoplay = () => {
    if (autoplayTimer.current) clearInterval(autoplayTimer.current);
    autoplayTimer.current = setInterval(() => {
      if (!isUserInteracting.current && data.length > 0) {
        const nextIndex = (currentIndex + 1) % data.length;
        // By offset, not index: the website's list has no item layouts for scrollToIndex.
        flatListRef.current?.scrollToOffset({ offset: nextIndex * width, animated: true });
      }
    }, AUTOPLAY_INTERVAL);
  };

  const stopAutoplay = () => {
    if (autoplayTimer.current) {
      clearInterval(autoplayTimer.current);
      autoplayTimer.current = null;
    }
  };

  useEffect(() => {
    startAutoplay();
    return () => stopAutoplay();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, data.length]);

  const onScrollBeginDrag = () => {
    isUserInteracting.current = true;
    stopAutoplay();
  };

  const onScrollEndDrag = () => {
    isUserInteracting.current = false;
    startAutoplay();
  };

  // The current card comes from the scroll position: viewability callbacks never fire on
  // the website, which froze autoplay and the dots.
  const onScroll = Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
    useNativeDriver: false,
    listener: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const page = Math.round(event.nativeEvent.contentOffset.x / Math.max(width, 1));
      const clamped = Math.min(Math.max(page, 0), Math.max(data.length - 1, 0));
      if (clamped !== currentIndex) setCurrentIndex(clamped);
    },
  });

  const renderItem = ({ item, index }: { item: Banner; index: number }) => (
    <View style={[styles.slide, { width }]}>
      <FeaturedCard banner={item} onPress={onPress} active={index === movingIndex} />
    </View>
  );

  return (
    <View
      style={styles.container}
      onLayout={(event) => {
        const measured = Math.round(event.nativeEvent.layout.width);
        if (measured > 0 && measured !== width) setWidth(measured);
      }}
    >
      <FlatList
        data={data}
        renderItem={renderItem}
        extraData={movingIndex}
        horizontal
        showsHorizontalScrollIndicator={false}
        pagingEnabled
        bounces={false}
        keyExtractor={(item) => item.id}
        onScroll={onScroll}
        scrollEventThrottle={16}
        onScrollBeginDrag={onScrollBeginDrag}
        onScrollEndDrag={onScrollEndDrag}
        ref={flatListRef}
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
      />
      <DotIndicator
        data={data}
        scrollX={scrollX}
        pageWidth={width}
        containerStyle={styles.pagination}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
  },
  slide: {
    paddingHorizontal: spacing.lg,
  },
  pagination: {
    height: 8,
    marginTop: spacing.sm,
  },
});
