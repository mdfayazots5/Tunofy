import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@theme/ThemeProvider';
import { borderRadius, shadows, spacing } from '@theme/tokens';
import { GlassSurface } from '../common/GlassSurface';
import { useLayout } from '../../hooks/useLayout';
import {
  RAIL_WIDTH,
  TAB_BAR_HEIGHT,
  TAB_BAR_MAX_WIDTH,
  TAB_BAR_SIDE_MARGIN,
  tabBarBottomOffset,
} from '../../constants/layout';

/** A tab whose `tabBarItemStyle` has `display: 'none'` has no button (e.g. Profile). */
const isHidden = (style: unknown) =>
  (StyleSheet.flatten(style as never) as { display?: string } | undefined)?.display === 'none';

/**
 * The floating glass capsule that holds the visible tabs (Home, Search, Favorites).
 * Content scrolls behind it. Profile is a hidden tab, opened from Home's header avatar.
 * On wide windows (landscape tablets, computers) it becomes a rail down the left side;
 * the screens leave room for it (`sceneStyle` in `TabNavigator`).
 */
export const GlassTabBar: React.FC<BottomTabBarProps> = ({ state, descriptors, navigation }) => {
  const { colors, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const { hasSideRail } = useLayout();

  return (
    <View
      pointerEvents="box-none"
      style={
        hasSideRail
          ? [
              styles.railWrapper,
              {
                top: insets.top + TAB_BAR_SIDE_MARGIN,
                bottom: tabBarBottomOffset(insets.bottom),
                left: insets.left + TAB_BAR_SIDE_MARGIN,
              },
            ]
          : [styles.wrapper, { bottom: tabBarBottomOffset(insets.bottom) }]
      }
    >
      <View style={hasSideRail ? styles.railFrame : styles.barFrame}>
        <GlassSurface
          floating
          style={hasSideRail ? styles.rail : styles.bar}
          radius={borderRadius.xxl}
          intensity={70}
        >
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key];
            if (isHidden(options.tabBarItemStyle)) return null;
            const focused = state.index === index;
            const color = focused ? colors.brand.primary : colors.text.secondary;
            const label =
              typeof options.tabBarLabel === 'string' ? options.tabBarLabel : route.name;

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) {
                navigation.navigate(route.name, route.params);
              }
            };

            return (
              <Pressable
                key={route.key}
                onPress={onPress}
                onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
                style={hasSideRail ? styles.railItem : styles.item}
                accessibilityRole="button"
                accessibilityState={focused ? { selected: true } : {}}
                accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
              >
                <View
                  style={[
                    hasSideRail ? styles.railPill : styles.pill,
                    focused && { backgroundColor: colors.brand.primary + '22' },
                  ]}
                >
                  {options.tabBarIcon?.({ focused, color, size: 22 })}
                  <Text
                    style={[
                      styles.label,
                      {
                        color,
                        fontSize: typography.size.xs - 1,
                        fontWeight: focused ? '700' : '500',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {label}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </GlassSurface>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: TAB_BAR_SIDE_MARGIN,
    right: TAB_BAR_SIDE_MARGIN,
    alignItems: 'center',
  },
  // On a tablet the capsule keeps a phone-like width in the middle of the screen.
  barFrame: {
    width: '100%',
    maxWidth: TAB_BAR_MAX_WIDTH,
    borderRadius: borderRadius.xxl,
    // A shadow under a see-through view draws a dark box on Android, so iOS only.
    ...(Platform.OS === 'ios' ? shadows.md : null),
  },
  bar: {
    height: TAB_BAR_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xs,
  },
  item: {
    flex: 1,
    height: TAB_BAR_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
    height: TAB_BAR_HEIGHT - spacing.sm * 2 + 4,
    marginHorizontal: spacing.xs,
    borderRadius: borderRadius.xl,
  },
  label: {
    marginTop: 2,
  },
  railWrapper: {
    position: 'absolute',
    width: RAIL_WIDTH,
  },
  railFrame: {
    flex: 1,
    borderRadius: borderRadius.xxl,
    ...(Platform.OS === 'ios' ? shadows.md : null),
  },
  rail: {
    flex: 1,
    alignItems: 'stretch',
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  railItem: {
    height: 68,
    alignItems: 'center',
    justifyContent: 'center',
  },
  railPill: {
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
    height: 64,
    marginHorizontal: spacing.sm,
    borderRadius: borderRadius.xl,
  },
});
