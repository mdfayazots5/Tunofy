import React from 'react';
import { AppRoutes } from '../navigation.constants';
import { StationListScreen } from '../../screens/search/StationListScreen';
import { StationDetailsScreen } from '../../screens/station/StationDetailsScreen';

/**
 * Station List and Station Details belong to every tab. Keeping them inside each tab's
 * stack (instead of above the tabs) is what leaves the tab bar and mini player on screen
 * while a station page is open.
 */
export const sharedScreens = (Stack: {
  Screen: React.ComponentType<any>;
}): React.ReactNode => (
  <>
    <Stack.Screen name={AppRoutes.STATION_LIST} component={StationListScreen} />
    <Stack.Screen name={AppRoutes.STATION_DETAILS} component={StationDetailsScreen} />
  </>
);
