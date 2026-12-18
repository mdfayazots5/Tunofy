import { NavigatorScreenParams } from '@react-navigation/native';
import {
  AppRoutes,
  FavoritesRoutes,
  HomeRoutes,
  ProfileRoutes,
  RootRoutes,
  SearchRoutes,
  TabRoutes,
} from './navigation.constants';
import { StationListType } from '../types/search';

export type RootStackParamList = {
  [RootRoutes.SPLASH]: undefined;
  [RootRoutes.LANDING]: undefined;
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

/** Screens every tab can open while keeping the tab bar on screen. */
export type SharedStackParamList = {
  [AppRoutes.STATION_LIST]: StationListParams;
  [AppRoutes.STATION_DETAILS]: { stationId: string };
};

export type AppStackParamList = {
  [AppRoutes.TABS]: NavigatorScreenParams<TabParamList>;
  [AppRoutes.FULL_PLAYER]: undefined;
};

export type TabParamList = {
  [TabRoutes.HOME]: NavigatorScreenParams<HomeStackParamList>;
  [TabRoutes.SEARCH_STACK]: NavigatorScreenParams<SearchStackParamList>;
  [TabRoutes.FAVORITES]: NavigatorScreenParams<FavoritesStackParamList>;
  [TabRoutes.PROFILE_STACK]: NavigatorScreenParams<ProfileStackParamList>;
};

export type HomeStackParamList = SharedStackParamList & {
  [HomeRoutes.HOME]: undefined;
};

export type FavoritesStackParamList = SharedStackParamList & {
  [FavoritesRoutes.FAVORITES]: undefined;
};

export type SearchStackParamList = SharedStackParamList & {
  [SearchRoutes.SEARCH]: undefined;
  [SearchRoutes.EXPLORE_GENRES]: undefined;
  [SearchRoutes.EXPLORE_LANGUAGES]: undefined;
  [SearchRoutes.EXPLORE_COUNTRIES]: undefined;
};

export type ProfileStackParamList = SharedStackParamList & {
  [ProfileRoutes.PROFILE]: undefined;
  [ProfileRoutes.EDIT_PROFILE]: undefined;
  [ProfileRoutes.SETTINGS]: undefined;
  [ProfileRoutes.RECENT_LISTENING]: undefined;
  [ProfileRoutes.ABOUT]: undefined;
  [ProfileRoutes.PRIVACY]: undefined;
  [ProfileRoutes.TERMS]: undefined;
  [ProfileRoutes.OFFLINE_FM]: undefined;
  [ProfileRoutes.ADMIN]: undefined;
};
