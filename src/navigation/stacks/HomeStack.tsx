import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { HomeRoutes } from '../navigation.constants';
import { HomeStackParamList } from '../navigation.types';
import { HomeScreen } from '../../screens/home/HomeScreen';
import { sharedScreens } from './sharedScreens';

const Stack = createNativeStackNavigator<HomeStackParamList>();

export const HomeStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name={HomeRoutes.HOME} component={HomeScreen} />
    {sharedScreens(Stack)}
  </Stack.Navigator>
);
