import React, { useMemo } from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '@theme/ThemeProvider';
import { spacing } from '@theme/tokens';
import { AppHeader } from '../../components/layout/AppHeader';
import { SearchShortcut } from '../../components/home/SearchShortcut';
import { HomeSectionRenderer } from '../../components/home/HomeSectionRenderer';
import {
  AppRoutes,
  ProfileRoutes,
  SearchRoutes,
  TabRoutes,
} from '../../navigation/navigation.constants';
import { StationListParams } from '../../navigation/navigation.types';
import { HomeSection, Station, Banner, Category } from '../../types/home';
import { useProfileStore } from '../../store/useProfileStore';
import { recentStations, useHistoryStore } from '../../store/useHistoryStore';
import { useAsync } from '../../hooks/useAsync';
import { findStations, getCountries, getLanguages } from '../../services/radioBrowser';
import { GENRES, genreLabel, titleCase } from '../../constants/catalog';

const ROW_SIZE = 12;

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const profile = useProfileStore((state) => state.profile);
  const history = useHistoryStore((state) => state.history);

  const countryCode = profile?.countryCode ?? '';
  const language = profile?.language ?? '';
  const favoriteGenre = profile?.favoriteGenres[0];

  const featured = useAsync(
    () => findStations({ countryCode, order: 'trending', limit: 5 }),
    [countryCode],
  );
  const trending = useAsync(() => findStations({ order: 'trending', limit: ROW_SIZE }), []);
  const local = useAsync(() => findStations({ countryCode, limit: ROW_SIZE }), [countryCode]);
  const inLanguage = useAsync(() => findStations({ language, limit: ROW_SIZE }), [language]);
  const forYou = useAsync(
    favoriteGenre ? () => findStations({ tag: favoriteGenre, limit: ROW_SIZE }) : null,
    [favoriteGenre],
  );
  const languages = useAsync(() => getLanguages(), []);
  const countries = useAsync(() => getCountries(), []);

  const recent = useMemo(() => recentStations(history, ROW_SIZE), [history]);

  const sections: HomeSection[] = useMemo(() => {
    const banners: Banner[] = (featured.data ?? []).map((station) => ({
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
      {
        id: 'language',
        type: 'your_language',
        title: language ? `In ${titleCase(language)}` : 'In Your Language',
        data: inLanguage.data ?? [],
        isLoading: inLanguage.loading,
        isError: inLanguage.error !== null,
        onRetry: inLanguage.reload,
      },
    ];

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

    list.push(
      {
        id: 'trending',
        type: 'trending_now',
        title: 'Trending Worldwide',
        data: (trending.data ?? []).map((station, index) => ({ ...station, rank: index + 1 })),
        isLoading: trending.loading,
        isError: trending.error !== null,
        onRetry: trending.reload,
      },
      {
        id: 'genres',
        type: 'browse_genre',
        title: 'Browse by Genre',
        data: GENRES,
      },
      {
        id: 'languages',
        type: 'browse_language',
        title: 'Browse by Language',
        data: languages.data ?? [],
        isLoading: languages.loading,
        isError: languages.error !== null,
        onRetry: languages.reload,
      },
      {
        id: 'countries',
        type: 'browse_country',
        title: 'Browse by Country',
        data: countries.data ?? [],
        isLoading: countries.loading,
        isError: countries.error !== null,
        onRetry: countries.reload,
      },
    );

    return list;
  }, [
    featured,
    recent,
    local,
    inLanguage,
    forYou,
    trending,
    languages,
    countries,
    profile,
    language,
    favoriteGenre,
  ]);

  const openStationList = (params: StationListParams) =>
    navigation.navigate(AppRoutes.STATION_LIST, params);

  const openSearchScreen = (screen: SearchRoutes) =>
    navigation.navigate(TabRoutes.SEARCH_STACK, { screen, initial: false });

  const handleStationPress = (station: Station) =>
    navigation.navigate(AppRoutes.STATION_DETAILS, { stationId: station.id });

  const handleBannerPress = (banner: Banner) =>
    navigation.navigate(AppRoutes.STATION_DETAILS, { stationId: banner.stationId });

  const handleCategoryPress = (category: Category) =>
    openStationList({ type: category.type, id: category.id, label: category.name });

  const handleViewAllPress = (section: HomeSection) => {
    switch (section.type) {
      case 'trending_now':
        openStationList({ type: 'trending', label: 'Trending Worldwide' });
        break;
      case 'local_stations':
        openStationList({ type: 'country', id: countryCode, label: profile?.countryName ?? '' });
        break;
      case 'your_language':
        openStationList({ type: 'language', id: language, label: titleCase(language) });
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
      case 'browse_genre':
        openSearchScreen(SearchRoutes.EXPLORE_GENRES);
        break;
      case 'browse_language':
        openSearchScreen(SearchRoutes.EXPLORE_LANGUAGES);
        break;
      case 'browse_country':
        openSearchScreen(SearchRoutes.EXPLORE_COUNTRIES);
        break;
      default:
        break;
    }
  };

  const renderHeader = () => (
    <View>
      <AppHeader
        title={profile ? `Hi, ${profile.name}` : 'Tunofy'}
        showAvatar
        onAvatarPress={() => navigation.navigate(TabRoutes.PROFILE_STACK)}
      />
      <SearchShortcut onPress={() => navigation.navigate(TabRoutes.SEARCH_STACK)} />
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.surface.main }]}>
      <FlatList
        data={sections}
        renderItem={({ item }) => (
          <HomeSectionRenderer
            section={item}
            onStationPress={handleStationPress}
            onBannerPress={handleBannerPress}
            onCategoryPress={handleCategoryPress}
            onViewAllPress={handleViewAllPress}
          />
        )}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    paddingBottom: spacing.xl,
  },
});
