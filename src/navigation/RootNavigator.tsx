import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootRoutes } from './navigation.constants';
import { RootStackParamList } from './navigation.types';
import { SplashScreen } from '../screens/splash/SplashScreen';
import { OnboardingScreen } from '../screens/onboarding/OnboardingScreen';
import { YourDetailsScreen } from '../screens/onboarding/YourDetailsScreen';
import { AppNavigator } from './AppNavigator';
import { useAppStore } from '../store/useAppStore';
import { useProfileStore } from '../store/useProfileStore';

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * Splash -> Onboarding (first launch) -> Your details (first launch) -> the app.
 * There is no login: see PROJECT_OVERVIEW.md, section 2.
 */
export const RootNavigator = () => {
  const startupResolved = useAppStore((state) => state.startupResolved);
  const onboardingSeen = useAppStore((state) => state.onboardingSeen);
  const hasProfile = useProfileStore((state) => state.profile !== null);

  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false }}
      // A shared link opened on a first visit (or while the splash screen holds) is kept
      // and opened once the app itself is shown.
      UNSTABLE_routeNamesChangeBehavior="lastUnhandled"
    >
      {!startupResolved ? (
        <Stack.Screen name={RootRoutes.SPLASH} component={SplashScreen} />
      ) : !onboardingSeen ? (
        <Stack.Screen name={RootRoutes.ONBOARDING} component={OnboardingScreen} />
      ) : !hasProfile ? (
        <Stack.Screen name={RootRoutes.YOUR_DETAILS} component={YourDetailsScreen} />
      ) : (
        <Stack.Screen name={RootRoutes.APP} component={AppNavigator} />
      )}
    </Stack.Navigator>
  );
};
