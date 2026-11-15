import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AppRoutes } from './navigation.constants';
import { AppStackParamList } from './navigation.types';
import { TabNavigator } from './TabNavigator';
import { StationListScreen } from '../screens/search/StationListScreen';
import { StationDetailsScreen } from '../screens/station/StationDetailsScreen';
import { FullPlayerScreen } from '../screens/player/FullPlayerScreen';

const Stack = createNativeStackNavigator<AppStackParamList>();

export const AppNavigator = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name={AppRoutes.TABS} component={TabNavigator} />
    <Stack.Screen name={AppRoutes.STATION_LIST} component={StationListScreen} />
    <Stack.Screen name={AppRoutes.STATION_DETAILS} component={StationDetailsScreen} />
    <Stack.Screen
      name={AppRoutes.FULL_PLAYER}
      component={FullPlayerScreen}
      options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
    />
  </Stack.Navigator>
);
