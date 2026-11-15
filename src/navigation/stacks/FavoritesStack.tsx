import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { FavoritesRoutes } from '../navigation.constants';
import { FavoritesStackParamList } from '../navigation.types';
import { FavoritesScreen } from '../../screens/favorites/FavoritesScreen';
import { sharedScreens } from './sharedScreens';

const Stack = createNativeStackNavigator<FavoritesStackParamList>();

export const FavoritesStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name={FavoritesRoutes.FAVORITES} component={FavoritesScreen} />
    {sharedScreens(Stack)}
  </Stack.Navigator>
);
