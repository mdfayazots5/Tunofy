import { NavigatorScreenParams } from '@react-navigation/native';
import { AppRoutes, ProfileRoutes, RootRoutes, SearchRoutes, TabRoutes } from './navigation.constants';
import { StationListType } from '../types/search';

export type RootStackParamList = {
  [RootRoutes.SPLASH]: undefined;
  [RootRoutes.ONBOARDING]: undefined;
  [RootRoutes.YOUR_DETAILS]: undefined;
  [RootRoutes.APP]: NavigatorScreenParams<AppStackParamList>;
};

export type StationListParams = {
  type: StationListType;
  /** The tag, language name or country code to list. Unused for `trending`. */
  id?: string;
  label: string;
};

export type AppStackParamList = {
  [AppRoutes.TABS]: NavigatorScreenParams<TabParamList>;
  [AppRoutes.STATION_LIST]: StationListParams;
  [AppRoutes.STATION_DETAILS]: { stationId: string };
  [AppRoutes.FULL_PLAYER]: undefined;
};

export type TabParamList = {
  [TabRoutes.HOME]: undefined;
  [TabRoutes.SEARCH_STACK]: NavigatorScreenParams<SearchStackParamList>;
  [TabRoutes.FAVORITES]: undefined;
  [TabRoutes.PROFILE_STACK]: NavigatorScreenParams<ProfileStackParamList>;
};

export type SearchStackParamList = {
  [SearchRoutes.SEARCH]: undefined;
  [SearchRoutes.EXPLORE_GENRES]: undefined;
  [SearchRoutes.EXPLORE_LANGUAGES]: undefined;
  [SearchRoutes.EXPLORE_COUNTRIES]: undefined;
};

export type ProfileStackParamList = {
  [ProfileRoutes.PROFILE]: undefined;
  [ProfileRoutes.EDIT_PROFILE]: undefined;
  [ProfileRoutes.SETTINGS]: undefined;
  [ProfileRoutes.RECENT_LISTENING]: undefined;
  [ProfileRoutes.ABOUT]: undefined;
  [ProfileRoutes.PRIVACY]: undefined;
  [ProfileRoutes.TERMS]: undefined;
};
