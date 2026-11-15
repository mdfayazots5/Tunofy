import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Home, Search, Heart, User } from 'lucide-react-native';
import { useTheme } from '@theme/ThemeProvider';
import { TabRoutes } from './navigation.constants';
import { TabParamList } from './navigation.types';
import { useMiniPlayerVisibility } from './useMiniPlayerVisibility';
import { MINI_PLAYER_HEIGHT, MINI_PLAYER_MARGIN, TAB_BAR_HEIGHT } from '../constants/layout';
import { HomeScreen } from '../screens/home/HomeScreen';
import { FavoritesScreen } from '../screens/favorites/FavoritesScreen';
import { SearchStack } from './stacks/SearchStack';
import { ProfileStack } from './stacks/ProfileStack';
import { TabIcon } from '../components/common/TabIcon';

const Tab = createBottomTabNavigator<TabParamList>();

export const TabNavigator = () => {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { isVisible } = useMiniPlayerVisibility();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand.primary,
        tabBarInactiveTintColor: colors.text.muted,
        tabBarStyle: {
          backgroundColor: colors.surface.main,
          borderTopColor: colors.border.subtle,
          height: TAB_BAR_HEIGHT + insets.bottom,
          paddingBottom: insets.bottom + 6,
        },
        sceneStyle: {
          paddingBottom: isVisible ? MINI_PLAYER_HEIGHT + MINI_PLAYER_MARGIN * 2 : 0,
          backgroundColor: colors.surface.main,
        },
      }}
    >
      <Tab.Screen
        name={TabRoutes.HOME}
        component={HomeScreen}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ color, size, focused }) => (
            <TabIcon focused={focused} color={color} size={size} Icon={Home} />
          ),
        }}
      />
      <Tab.Screen
        name={TabRoutes.SEARCH_STACK}
        component={SearchStack}
        options={{
          tabBarLabel: 'Search',
          tabBarIcon: ({ color, size, focused }) => (
            <TabIcon focused={focused} color={color} size={size} Icon={Search} />
          ),
        }}
      />
      <Tab.Screen
        name={TabRoutes.FAVORITES}
        component={FavoritesScreen}
        options={{
          tabBarLabel: 'Favorites',
          tabBarIcon: ({ color, size, focused }) => (
            <TabIcon focused={focused} color={color} size={size} Icon={Heart} />
          ),
        }}
      />
      <Tab.Screen
        name={TabRoutes.PROFILE_STACK}
        component={ProfileStack}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color, size, focused }) => (
            <TabIcon focused={focused} color={color} size={size} Icon={User} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};
