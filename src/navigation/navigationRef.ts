import {
  createNavigationContainerRef,
  NavigationState,
  StackActions,
} from '@react-navigation/native';
import { create } from 'zustand';
import { AppRoutes, RootRoutes, TabRoutes } from './navigation.constants';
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
}

export const useActiveRoute = create<ActiveRouteState>(() => ({
  routeName: '',
}));

function describe(state: NavigationState | undefined): ActiveRouteState {
  let routeName = '';
  let current: any = state;
  while (current && current.routes) {
    const route = current.routes[current.index ?? 0];
    routeName = route.name;
    current = route.state;
  }
  return { routeName };
}

/** Call from NavigationContainer `onReady` and `onStateChange`. */
export function syncActiveRoute(): void {
  if (!navigationRef.isReady()) return;
  useActiveRoute.setState(describe(navigationRef.getRootState()));
}

/** Closes the Full Player and shows the station's page, in the Home tab. */
export function openStationPage(stationId: string): void {
  if (!navigationRef.isReady()) return;
  const appState = navigationRef
    .getRootState()
    ?.routes.find((route) => route.name === RootRoutes.APP)?.state;
  if (!appState?.key) return;
  navigationRef.dispatch({
    ...StackActions.popTo(AppRoutes.TABS, {
      screen: TabRoutes.HOME,
      params: { screen: AppRoutes.STATION_DETAILS, params: { stationId } },
    }),
    target: appState.key,
  });
}

export function openFullPlayer(): void {
  if (!navigationRef.isReady()) return;
  navigationRef.navigate(RootRoutes.APP, { screen: AppRoutes.FULL_PLAYER });
}
