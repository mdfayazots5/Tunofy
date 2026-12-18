import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ProfileRoutes } from '../navigation.constants';
import { ProfileStackParamList } from '../navigation.types';
import { ProfileScreen } from '../../screens/profile/ProfileScreen';
import { EditProfileScreen } from '../../screens/profile/EditProfileScreen';
import { SettingsScreen } from '../../screens/profile/SettingsScreen';
import { RecentListeningScreen } from '../../screens/library/RecentListeningScreen';
import { AboutScreen } from '../../screens/profile/AboutScreen';
import { PrivacyScreen } from '../../screens/profile/PrivacyScreen';
import { TermsScreen } from '../../screens/profile/TermsScreen';
import { OfflineFmScreen } from '../../screens/profile/OfflineFmScreen';
import { AdminScreen } from '../../screens/profile/AdminScreen';
import { sharedScreens } from './sharedScreens';

const Stack = createNativeStackNavigator<ProfileStackParamList>();

export const ProfileStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name={ProfileRoutes.PROFILE} component={ProfileScreen} />
    <Stack.Screen name={ProfileRoutes.EDIT_PROFILE} component={EditProfileScreen} />
    <Stack.Screen name={ProfileRoutes.SETTINGS} component={SettingsScreen} />
    <Stack.Screen name={ProfileRoutes.RECENT_LISTENING} component={RecentListeningScreen} />
    <Stack.Screen name={ProfileRoutes.ABOUT} component={AboutScreen} />
    <Stack.Screen name={ProfileRoutes.PRIVACY} component={PrivacyScreen} />
    <Stack.Screen name={ProfileRoutes.TERMS} component={TermsScreen} />
    <Stack.Screen name={ProfileRoutes.OFFLINE_FM} component={OfflineFmScreen} />
    <Stack.Screen name={ProfileRoutes.ADMIN} component={AdminScreen} />
    {sharedScreens(Stack)}
  </Stack.Navigator>
);
