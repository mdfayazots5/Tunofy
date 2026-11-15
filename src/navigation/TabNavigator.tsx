import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Home, Search, Heart, User } from 'lucide-react-native';
import { useTheme } from '@theme/ThemeProvider';
import { TabRoutes } from './navigation.constants';
import { TabParamList } from './navigation.types';
import { HomeStack } from './stacks/HomeStack';
import { SearchStack } from './stacks/SearchStack';
import { FavoritesStack } from './stacks/FavoritesStack';
import { ProfileStack } from './stacks/ProfileStack';
import { TabIcon } from '../components/common/TabIcon';
import { GlassTabBar } from '../components/layout/GlassTabBar';

const Tab = createBottomTabNavigator<TabParamList>();

export const TabNavigator = () => {
  const { colors } = useTheme();

  return (
    <Tab.Navigator
      // The tab bar floats over the screens; each screen pads itself (`useChromeInsets`).
      tabBar={(props) => <GlassTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.surface.main },
      }}
    >
      <Tab.Screen
        name={TabRoutes.HOME}
        component={HomeStack}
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
        component={FavoritesStack}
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
