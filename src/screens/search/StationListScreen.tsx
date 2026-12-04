import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useTheme } from '@theme/ThemeProvider';
import { spacing } from '@theme/tokens';
import { AppHeader } from '../../components/layout/AppHeader';
import { BackButton } from '../../components/common/BackButton';
import { GlassScreen } from '../../components/layout/GlassScreen';
import { useChromeInsets } from '../../hooks/useChromeInsets';
import { HD_MIN_BITRATE } from '../../utils/stationQuality';
import { HorizontalCard } from '../../components/station/HorizontalCard';
import { EmptyState } from '../../components/feedback/EmptyState';
import { ErrorState } from '../../components/feedback/ErrorState';
import { AppRoutes } from '../../navigation/navigation.constants';
import { SharedStackParamList, StationListParams } from '../../navigation/navigation.types';
import { findStationPage, StationQuery } from '../../services/radioBrowser';
import { useAudioPlayer } from '../../services/audioService';
import { useFavoritesStore } from '../../store/useFavoritesStore';
import { Station } from '../../types/station';

const PAGE_SIZE = 30;

function toQuery({ type, id }: StationListParams): StationQuery {
  switch (type) {
    case 'genre':
      return { tag: id };
    case 'language':
      return { language: id };
    case 'country':
      return { countryCode: id };
    case 'trending':
      return { order: 'trending' };
    case 'hd':
      return { countryCode: id, bitrateMin: HD_MIN_BITRATE };
    case 'region':
      return { region: id };
    case 'top':
    default:
      return {};
  }
}

/** A full list of stations for one genre, language, country, the trending list or HD. */
export const StationListScreen: React.FC = () => {
  const route = useRoute<RouteProp<SharedStackParamList, AppRoutes.STATION_LIST>>();
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const chrome = useChromeInsets();
  const { playStation } = useAudioPlayer();
  const favorites = useFavoritesStore((state) => state.favorites);
  const toggleFavorite = useFavoritesStore((state) => state.toggleFavorite);
  const params = route.params;

  const [stations, setStations] = useState<Station[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const requestId = useRef(0);
  const nextOffset = useRef(0);
  const inFlight = useRef(false);

  const load = useCallback(
    async (offset: number) => {
      if (offset > 0 && inFlight.current) return;
      inFlight.current = true;
      const id = ++requestId.current;
      setLoadMoreError(null);
      if (offset === 0) {
        nextOffset.current = 0;
        setLoading(true);
        setError(null);
      } else {
        setLoadingMore(true);
      }
      try {
        const page = await findStationPage({ ...toQuery(params), limit: PAGE_SIZE, offset });
        if (id !== requestId.current) return;
        setStations((current) => {
          if (offset === 0) return page.stations;
          const known = new Set(current.map((s) => s.id));
          return [...current, ...page.stations.filter((s) => !known.has(s.id))];
        });
        nextOffset.current = page.nextOffset;
        setHasMore(page.hasMore);
      } catch (e) {
        if (id !== requestId.current) return;
        if (offset === 0) setError(e instanceof Error ? e.message : 'Something went wrong');
        else setLoadMoreError(e instanceof Error ? e.message : 'Could not load more stations.');
      } finally {
        if (id === requestId.current) {
          inFlight.current = false;
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [params],
  );

  useEffect(() => {
    load(0);
    return () => {
      requestId.current += 1;
      inFlight.current = false;
    };
  }, [load]);

  const favoriteIds = new Set(favorites.map((f) => f.id));
  const centeredPadding = { paddingTop: chrome.top, paddingBottom: chrome.bottom };

  return (
    <GlassScreen header={<AppHeader title={params.label} leftAction={<BackButton />} />}>
      {loading ? (
        <View style={[styles.centered, centeredPadding]}>
          <ActivityIndicator size="large" color={colors.brand.primary} />
        </View>
      ) : error ? (
        <View style={[styles.centered, centeredPadding]}>
          <ErrorState message={error} onRetry={() => load(0)} />
        </View>
      ) : (
        <FlatList
          data={stations}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <HorizontalCard
              station={item}
              onPress={() => navigation.navigate(AppRoutes.STATION_DETAILS, { stationId: item.id })}
              onPlayPress={(station) => playStation(station, stations)}
              isFavorite={favoriteIds.has(item.id)}
              onFavoritePress={toggleFavorite}
            />
          )}
          contentContainerStyle={[
            styles.listContent,
            { paddingTop: chrome.top + spacing.md, paddingBottom: chrome.bottom },
          ]}
          onEndReachedThreshold={0.5}
          onEndReached={() => {
            if (hasMore && !loadMoreError) load(nextOffset.current);
          }}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator style={styles.footer} color={colors.brand.primary} />
            ) : loadMoreError ? (
              <ErrorState
                title="Could not load more stations"
                message={loadMoreError}
                onRetry={() => load(nextOffset.current)}
                containerStyle={{ flex: 0 }}
              />
            ) : undefined
          }
          ListEmptyComponent={
            <EmptyState
              title="No stations found"
              description={`We couldn't find any working stations for ${params.label}.`}
            />
          }
        />
      )}
    </GlassScreen>
  );
};

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
  },
  footer: {
    marginVertical: spacing.lg,
  },
});
