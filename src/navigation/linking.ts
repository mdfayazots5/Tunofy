import { LinkingOptions } from '@react-navigation/native';
import {
  AppRoutes,
  FavoritesRoutes,
  HomeRoutes,
  ProfileRoutes,
  RootRoutes,
  SearchRoutes,
  TabRoutes,
} from './navigation.constants';
import { RootStackParamList } from './navigation.types';
import { SITE_URL } from '../constants/site';

/**
 * Web addresses for the website (owner, 2026-12-17: shareable station links). Each screen
 * gets its own address, so the browser's Back button, a refresh and a shared link behave
 * like any website. `/station/<id>` is the address a shared station link uses.
 *
 * Station List and Station Details live in every tab; the Home tab owns the short
 * addresses and the other tabs' addresses start with the tab's own path (/search/station/…),
 * so every address is unique.
 * The landing page is /welcome. The Full Player, splash and first-launch screens have no
 * address of their own.
 */
const sharedScreens = {
  [AppRoutes.STATION_DETAILS]: 'station/:stationId',
  [AppRoutes.STATION_LIST]: 'list/:type',
};

const config = {
  screens: {
    // The landing page (website only): what Tunofy is, for anyone, at any time.
    [RootRoutes.LANDING]: 'welcome',
    [RootRoutes.APP]: {
      path: '',
      screens: {
        [AppRoutes.TABS]: {
          path: '',
          screens: {
            [TabRoutes.HOME]: {
              path: '',
              screens: {
                [HomeRoutes.HOME]: '',
                ...sharedScreens,
              },
            },
            [TabRoutes.SEARCH_STACK]: {
              path: 'search',
              screens: {
                [SearchRoutes.SEARCH]: '',
                [SearchRoutes.EXPLORE_GENRES]: 'genres',
                [SearchRoutes.EXPLORE_LANGUAGES]: 'languages',
                [SearchRoutes.EXPLORE_COUNTRIES]: 'countries',
                ...sharedScreens,
              },
            },
            [TabRoutes.FAVORITES]: {
              path: 'favorites',
              screens: {
                [FavoritesRoutes.FAVORITES]: '',
                ...sharedScreens,
              },
            },
            [TabRoutes.PROFILE_STACK]: {
              path: 'profile',
              screens: {
                [ProfileRoutes.PROFILE]: '',
                [ProfileRoutes.EDIT_PROFILE]: 'details',
                [ProfileRoutes.SETTINGS]: 'settings',
                [ProfileRoutes.RECENT_LISTENING]: 'history',
                [ProfileRoutes.ABOUT]: 'about',
                [ProfileRoutes.PRIVACY]: 'privacy',
                [ProfileRoutes.TERMS]: 'terms',
                [ProfileRoutes.OFFLINE_FM]: 'offline-fm',
                [ProfileRoutes.ADMIN]: 'admin',
                ...sharedScreens,
              },
            },
          },
        },
      },
    },
  },
};

// React Navigation cannot infer nested screens keyed by enum values, so the map is checked
// by hand against navigation.types.ts and handed over here.
export const webLinking: LinkingOptions<RootStackParamList> = {
  prefixes: [SITE_URL],
  config: config as LinkingOptions<RootStackParamList>['config'],
};

/** The website address of a station's page, for sharing. */
export const stationLink = (stationId: string): string =>
  `${SITE_URL}/station/${encodeURIComponent(stationId)}`;
