import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ListFilter } from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/tokens';
import { sortFavorites, useFavoritesStore } from '../../store/useFavoritesStore';
import { useAudioPlayer } from '../../services/audioService';
import { HorizontalCard } from '../../components/station/HorizontalCard';
import { EmptyFavoritesState } from '../../components/common/EmptyFavoritesState';
import { SortBottomSheet } from '../../components/library/SortBottomSheet';
import { AppRoutes, TabRoutes } from '../../navigation/navigation.constants';
import { Station } from '../../types/station';

/** Stations the user saved. They live on this phone only. */
export const FavoritesScreen: React.FC<any> = ({ navigation }) => {
  const { colors, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const { playStation } = useAudioPlayer();
  const favorites = useFavoritesStore((state) => state.favorites);
  const sortOption = useFavoritesStore((state) => state.sortOption);
  const setSortOption = useFavoritesStore((state) => state.setSortOption);
  const removeFavorite = useFavoritesStore((state) => state.removeFavorite);

  const [sortSheetVisible, setSortSheetVisible] = useState(false);

  const sorted = useMemo(() => sortFavorites(favorites, sortOption), [favorites, sortOption]);

  const handlePlayPress = (station: Station) => {
    playStation(station);
    navigation.navigate(AppRoutes.FULL_PLAYER);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.surface.main }]}>
      <View
        style={[
          styles.header,
          { paddingTop: insets.top + spacing.md, borderBottomColor: colors.border.subtle },
        ]}
      >
        <Text
          style={[styles.headerTitle, { color: colors.text.primary, fontSize: typography.heading.h2.size }]}
        >
          My Favorites
        </Text>
        {sorted.length > 1 && (
          <TouchableOpacity
            style={[styles.sortButton, { backgroundColor: colors.surface.card }]}
            onPress={() => setSortSheetVisible(true)}
            accessibilityLabel="Sort favorites"
          >
            <ListFilter size={20} color={colors.brand.primary} />
          </TouchableOpacity>
        )}
      </View>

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
          { paddingBottom: spacing.xxl, paddingHorizontal: spacing.lg },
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
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontWeight: '800',
  },
  sortButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    paddingTop: spacing.md,
  },
});
