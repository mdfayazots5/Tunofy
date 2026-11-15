import { createNavigationContainerRef, NavigationState } from '@react-navigation/native';
import { create } from 'zustand';
import { AppRoutes, RootRoutes } from './navigation.constants';
import { RootStackParamList } from './navigation.types';

/**
 * Lets code that lives outside every navigator (the mini player sits above them all)
 * navigate and know which screen is showing. Navigation hooks only work inside a
 * navigator, so those components use this instead.
 */
export const navigationRef = createNavigationContainerRef<RootStackParamList>();

interface ActiveRouteState {
  /** Name of the screen currently on top. Empty until navigation is ready. */
  routeName: string;
  /** True while the bottom tab bar is on screen. */
  isTabVisible: boolean;
}

export const useActiveRoute = create<ActiveRouteState>(() => ({
  routeName: '',
  isTabVisible: false,
}));

function describe(state: NavigationState | undefined): ActiveRouteState {
  let routeName = '';
  let isTabVisible = false;
  let current: any = state;
  while (current && current.routes) {
    const route = current.routes[current.index ?? 0];
    routeName = route.name;
    // The tab bar shows only while the Tabs navigator itself is the top screen of the app stack.
    isTabVisible = route.name === AppRoutes.TABS ? true : route.state ? isTabVisible : isTabVisible;
    if (route.name !== AppRoutes.TABS && current.type === 'stack' && routeName !== RootRoutes.APP) {
      // A screen pushed above the tabs (station page, list, player) hides the tab bar,
      // unless we are still walking down inside the Tabs navigator.
      if (!isTabVisible) isTabVisible = false;
    }
    current = route.state;
  }
  return { routeName, isTabVisible };
}

/** Call from NavigationContainer `onReady` and `onStateChange`. */
export function syncActiveRoute(): void {
  if (!navigationRef.isReady()) return;
  useActiveRoute.setState(describe(navigationRef.getRootState()));
}

export function openFullPlayer(): void {
  if (!navigationRef.isReady()) return;
  navigationRef.navigate(RootRoutes.APP, { screen: AppRoutes.FULL_PLAYER });
}
