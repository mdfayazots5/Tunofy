import React, { useMemo, useState } from 'react';
import { StyleSheet, FlatList } from 'react-native';
import { ListFilter } from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/tokens';
import { sortFavorites, useFavoritesStore } from '../../store/useFavoritesStore';
import { useAudioPlayer } from '../../services/audioService';
import { AppHeader } from '../../components/layout/AppHeader';
import { GlassScreen } from '../../components/layout/GlassScreen';
import { useChromeInsets } from '../../hooks/useChromeInsets';
import { IconButton } from '../../components/common/IconButton';
import { HorizontalCard } from '../../components/station/HorizontalCard';
import { EmptyFavoritesState } from '../../components/common/EmptyFavoritesState';
import { SortBottomSheet } from '../../components/library/SortBottomSheet';
import { AppRoutes, TabRoutes } from '../../navigation/navigation.constants';
import { Station } from '../../types/station';

/** Stations the user saved. They live on this phone only. */
export const FavoritesScreen: React.FC<any> = ({ navigation }) => {
  const { colors } = useTheme();
  const chrome = useChromeInsets();
  const { playStation } = useAudioPlayer();
  const favorites = useFavoritesStore((state) => state.favorites);
  const sortOption = useFavoritesStore((state) => state.sortOption);
  const setSortOption = useFavoritesStore((state) => state.setSortOption);
  const removeFavorite = useFavoritesStore((state) => state.removeFavorite);

  const [sortSheetVisible, setSortSheetVisible] = useState(false);

  const sorted = useMemo(() => sortFavorites(favorites, sortOption), [favorites, sortOption]);

  const handlePlayPress = (station: Station) => {
    playStation(station, sorted);
    navigation.navigate(AppRoutes.FULL_PLAYER);
  };

  return (
    <GlassScreen
      header={
        <AppHeader
          title="My Favorites"
          rightAction={
            sorted.length > 1 ? (
              <IconButton
                icon={<ListFilter size={20} color={colors.brand.primary} />}
                variant="glass"
                onPress={() => setSortSheetVisible(true)}
                accessibilityLabel="Sort favorites"
              />
            ) : undefined
          }
        />
      }
    >
      <FlatList
        data={sorted}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <HorizontalCard
            station={item}
            onPress={() => navigation.navigate(AppRoutes.STATION_DETAILS, { stationId: item.id })}
            onPlayPress={handlePlayPress}
            showFavoriteIcon
            isFavorite
            onFavoritePress={() => removeFavorite(item.id)}
          />
        )}
        contentContainerStyle={[
          styles.listContent,
          { paddingTop: chrome.top + spacing.md, paddingBottom: chrome.bottom },
          sorted.length === 0 && { flex: 1 },
        ]}
        ListEmptyComponent={
          <EmptyFavoritesState
            onBrowse={() => navigation.navigate(TabRoutes.SEARCH_STACK)}
            isFullScreen={false}
          />
        }
      />

      <SortBottomSheet
        visible={sortSheetVisible}
        onClose={() => setSortSheetVisible(false)}
        currentOption={sortOption}
        onSelect={setSortOption}
      />
    </GlassScreen>
  );
};

const styles = StyleSheet.create({
  listContent: {
    paddingHorizontal: spacing.lg,
  },
});
