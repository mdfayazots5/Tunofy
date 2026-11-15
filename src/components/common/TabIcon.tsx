import React, { useEffect } from 'react';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

interface TabIconProps {
  focused: boolean;
  color: string;
  size: number;
  Icon: any;
}

/** A tab icon that gives one small bounce when its tab is chosen. */
export const TabIcon: React.FC<TabIconProps> = ({ focused, color, size, Icon }) => {
  const scale = useSharedValue(1);

  useEffect(() => {
    scale.value = focused
      ? withSequence(withTiming(1.16, { duration: 120 }), withSpring(1, { damping: 12 }))
      : withTiming(1, { duration: 120 });
  }, [focused, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <Icon color={color} size={size} fill={focused ? color + '30' : 'transparent'} />
    </Animated.View>
  );
};
