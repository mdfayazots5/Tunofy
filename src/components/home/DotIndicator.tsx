import React from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { useTheme } from '@theme/ThemeProvider';
import { spacing, borderRadius } from '@theme/tokens';

interface DotIndicatorProps {
  data: any[];
  scrollX: Animated.Value;
  /** Width of one page of the list the dots follow. */
  pageWidth: number;
  containerStyle?: any;
}

export const DotIndicator: React.FC<DotIndicatorProps> = ({
  data,
  scrollX,
  pageWidth,
  containerStyle,
}) => {
  const width = Math.max(pageWidth, 1);
  const { colors } = useTheme();

  return (
    <View style={[styles.container, containerStyle]}>
      {data.map((_, i) => {
        const inputRange = [(i - 1) * width, i * width, (i + 1) * width];
        const dotWidth = scrollX.interpolate({
          inputRange,
          outputRange: [8, 20, 8],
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
              {
                width: dotWidth,
                opacity,
                backgroundColor: colors.brand.primary,
              },
            ]}
          />
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    height: 32,
  },
  dot: {
    height: 8,
    borderRadius: borderRadius.full,
    marginHorizontal: 4,
  },
});
