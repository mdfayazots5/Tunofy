import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AppRoutes } from './navigation.constants';
import { AppStackParamList } from './navigation.types';
import { TabNavigator } from './TabNavigator';
import { FullPlayerScreen } from '../screens/player/FullPlayerScreen';

const Stack = createNativeStackNavigator<AppStackParamList>();

/**
 * The tabs, with the Full Player as a sheet over them. Station List and Station Details
 * live inside each tab's stack (see `stacks/sharedScreens.tsx`).
 */
export const AppNavigator = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name={AppRoutes.TABS} component={TabNavigator} />
    <Stack.Screen
      name={AppRoutes.FULL_PLAYER}
      component={FullPlayerScreen}
      // See-through so the app stays visible behind the sheet while it is pulled down.
      options={{ presentation: 'transparentModal', animation: 'slide_from_bottom' }}
    />
  </Stack.Navigator>
);
