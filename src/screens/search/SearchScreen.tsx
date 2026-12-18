import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BadgeCheck,
  Church,
  Disc3,
  Drum,
  Flame,
  Globe,
  Guitar,
  Headphones,
  Languages,
  Mic,
  MicVocal,
  Music,
  Music2,
  Newspaper,
  Piano,
  Radio,
  Trophy,
  Waves,
} from 'lucide-react-native';
import { useTheme } from '@theme/ThemeProvider';
import { spacing } from '@theme/tokens';
import { SearchBar } from '../../components/search/SearchBar';
import { CategoryTile } from '../../components/search/CategoryTile';
import { FilterChip } from '../../components/search/FilterChip';
import { FilterBottomSheet } from '../../components/search/FilterBottomSheet';
import { HorizontalCard } from '../../components/station/HorizontalCard';
import { SearchNoResultState } from '../../components/common/SearchNoResultState';
import { ErrorState } from '../../components/feedback/ErrorState';
import { useSearchStore } from '../../store/useSearchStore';
import { useFavoritesStore } from '../../store/useFavoritesStore';
import { useDebounce } from '../../hooks/useDebounce';
import { useAsync } from '../../hooks/useAsync';
import { findStations } from '../../services/radioBrowser';
import { useAudioPlayer } from '../../services/audioService';
import { AppRoutes, SearchRoutes } from '../../navigation/navigation.constants';
import { StationListParams } from '../../navigation/navigation.types';
import { GENRES } from '../../constants/catalog';
import { GlassScreen } from '../../components/layout/GlassScreen';
import { GlassSurface } from '../../components/common/GlassSurface';
import { useChromeInsets } from '../../hooks/useChromeInsets';
import { useLayout } from '../../hooks/useLayout';
import { HD_MIN_BITRATE } from '../../utils/stationQuality';
import { hasStationFilters } from '../../utils/searchFilters';
import { useScaledStyles } from '../../hooks/useScaledStyles';

const MIN_QUERY_LENGTH = 2;

/** The symbol on each genre tile. Genres not listed use a music note. */
const GENRE_ICONS: Record<string, any> = {
  pop: MicVocal,
  rock: Guitar,
  jazz: Music2,
  classical: Piano,
  hiphop: Mic,
  electronic: Headphones,
  dance: Disc3,
  bollywood: Music,
  folk: Drum,
  country: Guitar,
  reggae: Waves,
  latin: Drum,
  oldies: Radio,
  chillout: Waves,
  devotional: Church,
  news: Newspaper,
  talk: Mic,
  sports: Trophy,
};

export const SearchScreen = ({ navigation }: any) => {
  const styles = useScaledStyles(baseStyles);
  const { colors, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const chrome = useChromeInsets();
  const { gridColumns } = useLayout();
  // The glass search header grows when filters are shown, so its height is measured.
  const [headerHeight, setHeaderHeight] = useState(insets.top + 112);
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query.trim(), 400);
  const [isFilterVisible, setIsFilterVisible] = useState(false);
  const { filters, setFilters, resetFilters } = useSearchStore();

  // Search always starts clean: filters and the typed text are cleared when the app opens
  // and every time the user leaves the Search tab (owner, 2026-11-15).
  useEffect(() => {
    resetFilters();
    const tabs = navigation.getParent();
    return tabs?.addListener('blur', () => {
      resetFilters();
      setQuery('');
    });
  }, [navigation, resetFilters]);
  const { playStation } = useAudioPlayer();
  const favorites = useFavoritesStore((state) => state.favorites);
  const toggleFavorite = useFavoritesStore((state) => state.toggleFavorite);

  const hasQualityFilter = (filters.minBitrate ?? 0) > 0;
  const isFilterActive = hasStationFilters(filters);
  const activeFilterLabels = [
    ...filters.genres,
    ...filters.languages,
    ...filters.countries,
    ...(hasQualityFilter ? [`${filters.minBitrate}+ kbps`] : []),
  ];
  const canSearch = debouncedQuery.length >= MIN_QUERY_LENGTH || isFilterActive;
  const results = useAsync(
    canSearch
      ? () =>
          findStations({
            name: debouncedQuery.length >= MIN_QUERY_LENGTH ? debouncedQuery : undefined,
            tags: filters.genres,
            language: filters.languages[0],
            countryCode: filters.countries[0],
            bitrateMin: filters.minBitrate,
            order: filters.sortBy,
            limit: 50,
          })
      : null,
    [debouncedQuery, canSearch, filters],
  );

  const favoriteIds = useMemo(() => new Set(favorites.map((f) => f.id)), [favorites]);
  const mirchiResult = results.data?.find(
    (station) => station.id === 'tunofy-radio-mirchi-hyderabad-983',
  );
  const mirchiFilterMismatches = mirchiResult
    ? [
        ...filters.languages.filter(
          (language) => !mirchiResult.language.toLowerCase().includes(language.toLowerCase()),
        ),
        ...filters.countries.filter(
          (country) => mirchiResult.countryCode.toLowerCase() !== country.toLowerCase(),
        ),
        ...filters.genres.filter((genre) => !mirchiResult.tags.includes(genre.toLowerCase())),
        ...(hasQualityFilter && mirchiResult.bitrate < (filters.minBitrate ?? 0)
          ? [`${filters.minBitrate} kbps minimum`]
          : []),
      ]
    : [];

  const listPadding = { paddingTop: headerHeight + spacing.md, paddingBottom: chrome.bottom };
  const isHdOn = (filters.minBitrate ?? 0) >= HD_MIN_BITRATE;

  const openList = (params: StationListParams) =>
    navigation.navigate(AppRoutes.STATION_LIST, params);

  const tiles: { key: string; label: string; color: string; Icon: any; onPress: () => void }[] = [
    {
      key: 'hd',
      label: 'HD Stations',
      color: '#C98A12',
      Icon: BadgeCheck,
      onPress: () => openList({ type: 'hd', label: 'HD Stations' }),
    },
    {
      key: 'trending',
      label: 'Trending',
      color: '#E0457B',
      Icon: Flame,
      onPress: () => openList({ type: 'trending', label: 'Trending Worldwide' }),
    },
    {
      key: 'languages',
      label: 'Languages',
      color: '#2D7FF9',
      Icon: Languages,
      onPress: () => navigation.navigate(SearchRoutes.EXPLORE_LANGUAGES),
    },
    {
      key: 'countries',
      label: 'Countries',
      color: '#1E9E6A',
      Icon: Globe,
      onPress: () => navigation.navigate(SearchRoutes.EXPLORE_COUNTRIES),
    },
    ...GENRES.map((genre) => ({
      key: genre.id,
      label: genre.name,
      color: genre.color,
      Icon: GENRE_ICONS[genre.id] ?? Music,
      onPress: () => openList({ type: 'genre', id: genre.id, label: genre.name }),
    })),
  ];
  const tileRows: (typeof tiles)[] = [];
  for (let i = 0; i < tiles.length; i += gridColumns) {
    tileRows.push(tiles.slice(i, i + gridColumns));
  }

  const renderPreSearch = () => (
    <ScrollView
      contentContainerStyle={[styles.preSearch, listPadding]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <Text
        style={[
          styles.browseTitle,
          { color: colors.text.primary, fontSize: typography.heading.small.size },
        ]}
      >
        Browse all
      </Text>
      {tileRows.map((row) => (
        <View key={row[0].key} style={styles.tileRow}>
          {row.map((tile) => (
            <CategoryTile
              key={tile.key}
              label={tile.label}
              color={tile.color}
              Icon={tile.Icon}
              onPress={tile.onPress}
            />
          ))}
          {Array.from({ length: gridColumns - row.length }, (_, i) => (
            <View key={`spacer-${i}`} style={styles.tileSpacer} />
          ))}
        </View>
      ))}
    </ScrollView>
  );

  const renderResults = () => {
    if (!canSearch || results.loading) {
      return (
        <View style={[styles.centered, listPadding]}>
          <ActivityIndicator size="large" color={colors.brand.primary} />
        </View>
      );
    }
    if (results.error) {
      return (
        <View style={[styles.centered, listPadding]}>
          <ErrorState message={results.error} onRetry={results.reload} />
        </View>
      );
    }
    return (
      <FlatList
        data={results.data ?? []}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.resultList, listPadding]}
        renderItem={({ item }) => (
          <HorizontalCard
            station={item}
            subtitle={
              item.id === 'tunofy-radio-mirchi-hyderabad-983'
                ? `${item.language} • ${item.bitrate} kbps • ${item.country}`
                : undefined
            }
            onPress={() => navigation.navigate(AppRoutes.STATION_DETAILS, { stationId: item.id })}
            onPlayPress={(station) => playStation(station, results.data ?? [])}
            isFavorite={favoriteIds.has(item.id)}
            onFavoritePress={toggleFavorite}
          />
        )}
        ListEmptyComponent={
          <SearchNoResultState query={debouncedQuery} onClear={() => setQuery('')} />
        }
      />
    );
  };

  return (
    <GlassScreen
      header={
        <GlassSurface
          radius={0}
          intensity={60}
          style={[
            styles.header,
            { paddingTop: insets.top, borderBottomColor: colors.border.main + '80' },
          ]}
          onLayout={(event) => setHeaderHeight(event.nativeEvent.layout.height)}
        >
          <SearchBar
            value={query}
            onChangeText={setQuery}
            onClear={() => setQuery('')}
            onFilterPress={() => setIsFilterVisible(true)}
            isFilterActive={isFilterActive}
            placeholder="Search for stations..."
          />

          <View style={styles.quickChips}>
            <FilterChip
              label="HD stations"
              selected={isHdOn}
              onPress={() => setFilters({ minBitrate: isHdOn ? 0 : HD_MIN_BITRATE })}
            />
          </View>

          {activeFilterLabels.length > 0 && (
            <View style={styles.activeFilters}>
              <Text
                style={[styles.activeFiltersText, { color: colors.text.secondary }]}
                numberOfLines={1}
              >
                Filters: {activeFilterLabels.join(' · ')}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Clear search filters"
                onPress={() =>
                  setFilters({ genres: [], languages: [], countries: [], minBitrate: 0 })
                }
              >
                <Text style={[styles.clearFilters, { color: colors.brand.primary }]}>Clear</Text>
              </TouchableOpacity>
            </View>
          )}

          {mirchiFilterMismatches.length > 0 && (
            <Text style={[styles.filterNotice, { color: colors.text.secondary }]}>
              Showing the direct station match despite filters ({mirchiFilterMismatches.join(' · ')}
              ). This stream is {mirchiResult?.language} at {mirchiResult?.bitrate} kbps.
            </Text>
          )}
        </GlassSurface>
      }
    >
      {query.trim().length >= MIN_QUERY_LENGTH || isFilterActive
        ? renderResults()
        : renderPreSearch()}

      <FilterBottomSheet
        visible={isFilterVisible}
        onClose={() => setIsFilterVisible(false)}
        initialFilters={filters}
        onApply={setFilters}
      />
    </GlassScreen>
  );
};

const baseStyles = StyleSheet.create({
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    borderWidth: 0,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: spacing.xs,
  },
  quickChips: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
  },
  activeFilters: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
  },
  activeFiltersText: {
    flex: 1,
    fontSize: 13,
  },
  clearFilters: {
    fontSize: 13,
    fontWeight: '600',
    paddingLeft: spacing.sm,
  },
  filterNotice: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xs,
    fontSize: 12,
  },
  preSearch: {
    paddingHorizontal: spacing.lg,
  },
  browseTitle: {
    fontWeight: '700',
    marginBottom: spacing.md,
  },
  tileRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  // Same padding as a tile, so a short last row keeps the tiles the same width.
  tileSpacer: {
    flex: 1,
    padding: spacing.md,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  resultList: {
    paddingHorizontal: spacing.lg,
  },
});
