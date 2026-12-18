import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootRoutes } from './navigation.constants';
import { RootStackParamList } from './navigation.types';
import { SplashScreen } from '../screens/splash/SplashScreen';
import { LandingScreen } from '../screens/landing/LandingScreen';
import { shouldShowLanding, USES_WEB_ADDRESSES } from '../services/platform';
import { OnboardingScreen } from '../screens/onboarding/OnboardingScreen';
import { YourDetailsScreen } from '../screens/onboarding/YourDetailsScreen';
import { AppNavigator } from './AppNavigator';
import { useAppStore } from '../store/useAppStore';
import { useProfileStore } from '../store/useProfileStore';

const Stack = createNativeStackNavigator<RootStackParamList>();

/** Asked once: the website in a browser tab shows the landing page to new visitors. */
const OFFERS_LANDING = shouldShowLanding();
/**
 * On the website the landing page also has its own address, /welcome, for showing Tunofy
 * to someone (a client, a recruiter) from a device that already uses it (owner, 2026-12-18).
 */
const LANDING_HAS_ADDRESS = USES_WEB_ADDRESSES;

/**
 * Splash -> Landing (website, new visitors) -> Onboarding (first launch) -> Your details
 * (first launch) -> the app. There is no login: see PROJECT_OVERVIEW.md, section 2.
 * Anyone whose details are already saved on this device goes straight to the app.
 */
export const RootNavigator = () => {
  const startupResolved = useAppStore((state) => state.startupResolved);
  const onboardingSeen = useAppStore((state) => state.onboardingSeen);
  const hasProfile = useProfileStore((state) => state.profile !== null);
  const landingPassed = useAppStore((state) => state.landingPassed);

  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false }}
      // A shared link opened on a first visit (or while the splash screen holds) is kept
      // and opened once the app itself is shown.
      UNSTABLE_routeNamesChangeBehavior="lastUnhandled"
    >
      {!startupResolved ? (
        <Stack.Screen name={RootRoutes.SPLASH} component={SplashScreen} />
      ) : OFFERS_LANDING && !hasProfile && !landingPassed ? (
        <Stack.Screen name={RootRoutes.LANDING} component={LandingScreen} />
      ) : !onboardingSeen ? (
        <Stack.Screen name={RootRoutes.ONBOARDING} component={OnboardingScreen} />
      ) : !hasProfile ? (
        <Stack.Screen name={RootRoutes.YOUR_DETAILS} component={YourDetailsScreen} />
      ) : (
        <>
          <Stack.Screen name={RootRoutes.APP} component={AppNavigator} />
          {LANDING_HAS_ADDRESS && (
            <Stack.Screen name={RootRoutes.LANDING} component={LandingScreen} />
          )}
        </>
      )}
    </Stack.Navigator>
  );
};
