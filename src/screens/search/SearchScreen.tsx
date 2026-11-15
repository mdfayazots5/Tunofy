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
import { History, Sparkles } from 'lucide-react-native';
import { useTheme } from '@theme/ThemeProvider';
import { spacing } from '@theme/tokens';
import { SearchBar } from '../../components/search/SearchBar';
import { SearchCategoryCard } from '../../components/search/SearchCategoryCard';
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
import { GENRES } from '../../constants/catalog';

const MIN_QUERY_LENGTH = 2;
const SUGGESTIONS = GENRES.slice(0, 8).map((genre) => genre.name);

export const SearchScreen = ({ navigation }: any) => {
  const { colors, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query.trim(), 400);
  const [isFilterVisible, setIsFilterVisible] = useState(false);
  const { history, addHistory, removeHistory, clearHistory, filters, setFilters } = useSearchStore();
  const { playStation } = useAudioPlayer();
  const favorites = useFavoritesStore((state) => state.favorites);
  const toggleFavorite = useFavoritesStore((state) => state.toggleFavorite);

  const hasQualityFilter = (filters.minBitrate ?? 0) > 0;
  const activeFilterLabels = [
    ...filters.genres,
    ...filters.languages,
    ...filters.countries,
    ...(hasQualityFilter ? [`${filters.minBitrate} kbps minimum`] : []),
  ];
  const canSearch = debouncedQuery.length >= MIN_QUERY_LENGTH || hasQualityFilter;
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

  // Remember a search only once it has settled and actually found something.
  const resultCount = results.data?.length ?? 0;
  useEffect(() => {
    if (debouncedQuery.length >= MIN_QUERY_LENGTH && !results.loading && resultCount > 0) {
      addHistory(debouncedQuery);
    }
  }, [debouncedQuery, results.loading, resultCount, addHistory]);

  const isFilterActive = useMemo(
    () =>
      filters.genres.length > 0 ||
      filters.languages.length > 0 ||
      filters.countries.length > 0 ||
      hasQualityFilter ||
      filters.sortBy !== 'popularity',
    [filters, hasQualityFilter],
  );

  const favoriteIds = useMemo(() => new Set(favorites.map((f) => f.id)), [favorites]);
  const mirchiResult = results.data?.find((station) => station.id === 'tunofy-radio-mirchi-hyderabad-983');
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

  const sectionTitleStyle = [
    styles.sectionTitle,
    { color: colors.text.primary, fontSize: typography.heading.small.size },
  ];

  const renderPreSearch = () => (
    <ScrollView
      style={styles.preSearch}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {history.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleContainer}>
              <History size={18} color={colors.text.secondary} />
              <Text style={sectionTitleStyle}>Recent Searches</Text>
            </View>
            <TouchableOpacity onPress={clearHistory}>
              <Text style={[styles.clearAll, { color: colors.brand.primary }]}>Clear All</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.chipContainer}>
            {history.map((item) => (
              <FilterChip
                key={item.id}
                label={item.query}
                onPress={() => setQuery(item.query)}
                showRemove
                onRemove={() => removeHistory(item.id)}
              />
            ))}
          </View>
        </View>
      )}

      <View style={styles.section}>
        <View style={styles.sectionTitleContainer}>
          <Sparkles size={18} color={colors.text.secondary} />
          <Text style={sectionTitleStyle}>Try Searching For</Text>
        </View>
        <View style={styles.chipContainer}>
          {SUGGESTIONS.map((item) => (
            <FilterChip key={item} label={item} onPress={() => setQuery(item)} />
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[sectionTitleStyle, { marginLeft: 0 }]}>Browse Categories</Text>
        <View style={styles.categoryGrid}>
          <SearchCategoryCard
            type="genre"
            onPress={() => navigation.navigate(SearchRoutes.EXPLORE_GENRES)}
          />
          <SearchCategoryCard
            type="language"
            onPress={() => navigation.navigate(SearchRoutes.EXPLORE_LANGUAGES)}
          />
          <SearchCategoryCard
            type="country"
            onPress={() => navigation.navigate(SearchRoutes.EXPLORE_COUNTRIES)}
          />
        </View>
      </View>
    </ScrollView>
  );

  const renderResults = () => {
    if (!canSearch || results.loading) {
      return (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.brand.primary} />
        </View>
      );
    }
    if (results.error) {
      return (
        <View style={styles.centered}>
          <ErrorState message={results.error} onRetry={results.reload} />
        </View>
      );
    }
    return (
      <FlatList
        data={results.data ?? []}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.resultList}
        renderItem={({ item }) => (
          <HorizontalCard
            station={item}
            subtitle={
              item.id === 'tunofy-radio-mirchi-hyderabad-983'
                ? `${item.language} • ${item.bitrate} kbps • ${item.country}`
                : undefined
            }
            onPress={() => navigation.navigate(AppRoutes.STATION_DETAILS, { stationId: item.id })}
            onPlayPress={playStation}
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
    <View
      style={[styles.container, { backgroundColor: colors.surface.main, paddingTop: insets.top }]}
    >
      <SearchBar
        value={query}
        onChangeText={setQuery}
        onClear={() => setQuery('')}
        onFilterPress={() => setIsFilterVisible(true)}
        isFilterActive={isFilterActive}
        placeholder="Search for stations..."
      />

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
            onPress={() => setFilters({ genres: [], languages: [], countries: [], minBitrate: 0 })}
          >
            <Text style={[styles.clearFilters, { color: colors.brand.primary }]}>Clear</Text>
          </TouchableOpacity>
        </View>
      )}

      {mirchiFilterMismatches.length > 0 && (
        <Text style={[styles.filterNotice, { color: colors.text.secondary }]}>
          Showing the direct station match despite filters ({mirchiFilterMismatches.join(' · ')}).
          {' '}This stream is {mirchiResult?.language} at {mirchiResult?.bitrate} kbps.
        </Text>
      )}

      {query.trim().length >= MIN_QUERY_LENGTH || hasQualityFilter
        ? renderResults()
        : renderPreSearch()}

      <FilterBottomSheet
        visible={isFilterVisible}
        onClose={() => setIsFilterVisible(false)}
        initialFilters={filters}
        onApply={setFilters}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
    flex: 1,
    padding: spacing.lg,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  sectionTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontWeight: 'bold',
    marginLeft: spacing.sm,
  },
  clearAll: {
    fontWeight: '600',
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  categoryGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  resultList: {
    padding: spacing.lg,
    paddingBottom: 120,
  },
});
