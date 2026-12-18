import React, { useMemo } from 'react';
import { FlatList } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { spacing } from '@theme/tokens';
import { AppHeader } from '../../components/layout/AppHeader';
import { GlassScreen } from '../../components/layout/GlassScreen';
import { useChromeInsets } from '../../hooks/useChromeInsets';
import { HD_MIN_BITRATE } from '../../utils/stationQuality';
import { HomeSectionRenderer } from '../../components/home/HomeSectionRenderer';
import { InstallHintCard } from '../../components/home/InstallHintCard';
import { useAppStore } from '../../store/useAppStore';
import { shouldOfferInstall } from '../../services/platform';
import { AppRoutes, ProfileRoutes, TabRoutes } from '../../navigation/navigation.constants';
import { StationListParams } from '../../navigation/navigation.types';
import { HomeSection, Station, Banner } from '../../types/home';
import { useProfileStore } from '../../store/useProfileStore';
import { recentStations, useHistoryStore } from '../../store/useHistoryStore';
import { useAsync } from '../../hooks/useAsync';
import { findRegionRow, findStations } from '../../services/radioBrowser';
import { genreLabel, titleCase } from '../../constants/catalog';
import { HYDERABAD_REGION, INDIA_SHARED_LANGUAGE } from '../../constants/regions';
import { useManagedStationsStore } from '../../store/useManagedStationsStore';

const ROW_SIZE = 12;
/** Slides in the featured carousel: the directory's trending stations only. */
const BANNER_SIZE = 5;

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const chrome = useChromeInsets();
  const installHintDismissed = useAppStore((state) => state.installHintDismissed);
  const dismissInstallHint = useAppStore((state) => state.dismissInstallHint);
  const profile = useProfileStore((state) => state.profile);
  const history = useHistoryStore((state) => state.history);
  // The website on iPhone Safari only (decided once: the browser does not change mid-visit),
  // and only after the first station has played, so it never stands between a new visitor
  // and the stations.
  const canOfferInstall = useMemo(() => shouldOfferInstall(), []);
  const showInstallHint = canOfferInstall && !installHintDismissed && history.length > 0;

  const countryCode = profile?.countryCode ?? '';
  const language = profile?.language ?? '';
  const favoriteGenre = profile?.favoriteGenres[0];

  // Stations added in Admin join the rows below when their list arrives or changes.
  const managed = useManagedStationsStore((state) => state.version);
  const featured = useAsync(
    () => findStations({ countryCode, order: 'trending', limit: BANNER_SIZE }),
    [countryCode, managed],
  );
  const trending = useAsync(() => findStations({ order: 'trending', limit: ROW_SIZE }), []);
  const local = useAsync(
    () => findStations({ countryCode, limit: ROW_SIZE }),
    [countryCode, managed],
  );
  // Hyderabad & Telangana: shown to listeners in India (owner request, 2026-12-05).
  const showRegion = countryCode.toUpperCase() === HYDERABAD_REGION.countryCode;
  const region = useAsync(showRegion ? () => findRegionRow(HYDERABAD_REGION, ROW_SIZE) : null, [
    showRegion,
    managed,
  ]);
  // Popular in Hindi: listeners in India whose own language is something else (owner, 2026-12-18).
  const showHindi =
    countryCode.toUpperCase() === INDIA_SHARED_LANGUAGE.countryCode &&
    language.trim().toLowerCase() !== INDIA_SHARED_LANGUAGE.language;
  const hindi = useAsync(
    showHindi
      ? () => findStations({ language: INDIA_SHARED_LANGUAGE.language, limit: ROW_SIZE })
      : null,
    [showHindi, managed],
  );
  const hd = useAsync(
    () => findStations({ countryCode, bitrateMin: HD_MIN_BITRATE, limit: ROW_SIZE }),
    [countryCode],
  );
  const inLanguage = useAsync(
    () => findStations({ language, limit: ROW_SIZE }),
    [language, managed],
  );
  const forYou = useAsync(
    favoriteGenre ? () => findStations({ tag: favoriteGenre, limit: ROW_SIZE }) : null,
    [favoriteGenre],
  );

  const recent = useMemo(() => recentStations(history, ROW_SIZE), [history]);

  const sections: HomeSection[] = useMemo(() => {
    // The hand-added stations that fit follow the trending ones in the list; they are not
    // "trending", so the carousel stops before them (owner, 2026-12-18).
    const banners: Banner[] = (featured.data ?? []).slice(0, BANNER_SIZE).map((station) => ({
      id: station.id,
      stationId: station.id,
      title: station.name,
      subtitle: [station.genre, station.country].filter(Boolean).join(' • '),
      imageUrl: station.logo,
      genre: 'Trending near you',
    }));

    const list: HomeSection[] = [
      {
        id: 'featured',
        type: 'banner_carousel',
        data: banners,
        isLoading: featured.loading,
        // The carousel is decoration: when it fails the rows below still explain why.
        isError: false,
      },
      {
        id: 'recent',
        type: 'recently_played',
        title: 'Recently Played',
        data: recent,
      },
      {
        id: 'local',
        type: 'local_stations',
        title: profile ? `Popular in ${profile.countryName}` : 'Popular Stations',
        data: local.data ?? [],
        isLoading: local.loading,
        isError: local.error !== null,
        onRetry: local.reload,
      },
    ];

    if (showRegion) {
      list.push({
        id: 'region',
        type: 'region_stations',
        title: HYDERABAD_REGION.label,
        data: region.data ?? [],
        isLoading: region.loading,
        isError: region.error !== null,
        onRetry: region.reload,
      });
    }

    if (showHindi) {
      list.push({
        id: 'hindi',
        type: 'popular_hindi',
        title: `Popular in ${INDIA_SHARED_LANGUAGE.label}`,
        data: hindi.data ?? [],
        isLoading: hindi.loading,
        isError: hindi.error !== null,
        onRetry: hindi.reload,
      });
    }

    list.push(
      {
        id: 'hd',
        type: 'hd_stations',
        title: 'HD Stations',
        data: hd.data ?? [],
        isLoading: hd.loading,
        isError: hd.error !== null,
        onRetry: hd.reload,
      },
      {
        id: 'language',
        type: 'your_language',
        title: language ? `In ${titleCase(language)}` : 'In Your Language',
        data: inLanguage.data ?? [],
        isLoading: inLanguage.loading,
        isError: inLanguage.error !== null,
        onRetry: inLanguage.reload,
      },
    );

    if (favoriteGenre) {
      list.push({
        id: 'for_you',
        type: 'for_you',
        title: `Because You Like ${genreLabel(favoriteGenre)}`,
        data: forYou.data ?? [],
        isLoading: forYou.loading,
        isError: forYou.error !== null,
        onRetry: forYou.reload,
      });
    }

    // Home ends with stations to play. Browsing by genre, language and country lives in
    // the Search tab (owner, 2026-12-05).
    list.push({
      id: 'trending',
      type: 'trending_now',
      title: 'Trending Worldwide',
      data: (trending.data ?? []).map((station, index) => ({ ...station, rank: index + 1 })),
      isLoading: trending.loading,
      isError: trending.error !== null,
      onRetry: trending.reload,
    });

    return list;
  }, [
    featured,
    recent,
    local,
    showRegion,
    region,
    showHindi,
    hindi,
    hd,
    inLanguage,
    forYou,
    trending,
    profile,
    language,
    favoriteGenre,
  ]);

  const openStationList = (params: StationListParams) =>
    navigation.navigate(AppRoutes.STATION_LIST, params);

  const handleStationPress = (station: Station) =>
    navigation.navigate(AppRoutes.STATION_DETAILS, { stationId: station.id });

  const handleBannerPress = (banner: Banner) =>
    navigation.navigate(AppRoutes.STATION_DETAILS, { stationId: banner.stationId });

  const handleViewAllPress = (section: HomeSection) => {
    switch (section.type) {
      case 'trending_now':
        openStationList({ type: 'trending', label: 'Trending Worldwide' });
        break;
      case 'local_stations':
        openStationList({ type: 'country', id: countryCode, label: profile?.countryName ?? '' });
        break;
      case 'region_stations':
        openStationList({
          type: 'region',
          id: HYDERABAD_REGION.id,
          label: HYDERABAD_REGION.label,
        });
        break;
      case 'hd_stations':
        openStationList({ type: 'hd', id: countryCode, label: 'HD Stations' });
        break;
      case 'your_language':
        openStationList({ type: 'language', id: language, label: titleCase(language) });
        break;
      case 'popular_hindi':
        openStationList({
          type: 'language',
          id: INDIA_SHARED_LANGUAGE.language,
          label: INDIA_SHARED_LANGUAGE.label,
        });
        break;
      case 'for_you':
        if (favoriteGenre) {
          openStationList({ type: 'genre', id: favoriteGenre, label: genreLabel(favoriteGenre) });
        }
        break;
      case 'recently_played':
        navigation.navigate(TabRoutes.PROFILE_STACK, {
          screen: ProfileRoutes.RECENT_LISTENING,
          initial: false,
        });
        break;
      default:
        break;
    }
  };

  return (
    <GlassScreen
      header={
        <AppHeader
          title={profile ? `Hi, ${profile.name}` : 'Tunofy'}
          showAvatar
          onAvatarPress={() => navigation.navigate(TabRoutes.PROFILE_STACK)}
        />
      }
    >
      <FlatList
        data={sections}
        renderItem={({ item }) => (
          <HomeSectionRenderer
            section={item}
            onStationPress={handleStationPress}
            onBannerPress={handleBannerPress}
            onViewAllPress={handleViewAllPress}
          />
        )}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          showInstallHint ? <InstallHintCard onDismiss={dismissInstallHint} /> : undefined
        }
        contentContainerStyle={{
          paddingTop: chrome.top + spacing.md,
          paddingBottom: chrome.bottom,
        }}
        showsVerticalScrollIndicator={false}
      />
    </GlassScreen>
  );
};
