import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Home, Search, Heart } from 'lucide-react-native';
import { useTheme } from '@theme/ThemeProvider';
import { TabRoutes } from './navigation.constants';
import { TabParamList } from './navigation.types';
import { HomeStack } from './stacks/HomeStack';
import { SearchStack } from './stacks/SearchStack';
import { FavoritesStack } from './stacks/FavoritesStack';
import { ProfileStack } from './stacks/ProfileStack';
import { TabIcon } from '../components/common/TabIcon';
import { GlassTabBar } from '../components/layout/GlassTabBar';
import { useLayout } from '../hooks/useLayout';
import { RAIL_SPACE } from '../constants/layout';

const Tab = createBottomTabNavigator<TabParamList>();

export const TabNavigator = () => {
  const { colors } = useTheme();
  const { hasSideRail } = useLayout();

  return (
    <Tab.Navigator
      // The tab bar floats over the screens; each screen pads itself (`useChromeInsets`).
      tabBar={(props) => <GlassTabBar {...props} />}
      // Back returns to the tab the user came from (Profile is opened from Home's avatar).
      backBehavior="history"
      screenOptions={{
        headerShown: false,
        // On wide windows the tabs are a rail on the left; the screens start beside it.
        sceneStyle: {
          backgroundColor: colors.surface.main,
          paddingLeft: hasSideRail ? RAIL_SPACE : 0,
        },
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
        // No tab button (owner, 2026-12-05): Profile opens from the avatar in Home's header.
        // The route stays so every existing link to it keeps working.
        options={{ tabBarLabel: 'Profile', tabBarItemStyle: { display: 'none' } }}
      />
    </Tab.Navigator>
  );
};
