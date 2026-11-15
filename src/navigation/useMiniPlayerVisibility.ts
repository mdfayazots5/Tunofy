import { useNavigationState } from '@react-navigation/native';
import { usePlayerStore } from '../store/usePlayerStore';
import { AppRoutes, RootRoutes } from './navigation.constants';

const EXCLUDED_ROUTES: string[] = [
  RootRoutes.SPLASH,
  RootRoutes.ONBOARDING,
  RootRoutes.YOUR_DETAILS,
  AppRoutes.FULL_PLAYER,
];

interface ActiveRoute {
  name: string;
  /** True while the tab bar is on screen. */
  isTab: boolean;
}

function getActiveRoute(navState: any): ActiveRoute {
  const route = navState.routes[navState.index ?? 0];
  if (route.state) {
    return getActiveRoute(route.state);
  }
  return { name: route.name, isTab: false };
}

function findTabsState(navState: any): boolean {
  const route = navState.routes[navState.index ?? 0];
  if (route.name === AppRoutes.TABS) return true;
  return route.state ? findTabsState(route.state) : false;
}

export const useMiniPlayerVisibility = () => {
  const hasStation = usePlayerStore((state) => state.currentStation !== null);
  const navigationState = useNavigationState((state) => state);

  if (!navigationState) return { isVisible: false, isTabVisible: false };

  const { name } = getActiveRoute(navigationState);
  return {
    isVisible: hasStation && !EXCLUDED_ROUTES.includes(name),
    isTabVisible: findTabsState(navigationState),
  };
};
