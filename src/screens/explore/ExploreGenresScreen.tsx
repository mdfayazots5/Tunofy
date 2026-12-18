import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, ScrollView } from 'react-native';
import { useTheme } from '@theme/ThemeProvider';
import { spacing } from '@theme/tokens';
import { AppHeader } from '../../components/layout/AppHeader';
import { SearchBar } from '../../components/search/SearchBar';
import { GenreCard } from '../../components/explore/GenreCard';
import { GENRES } from '../../constants/catalog';
import { AppRoutes } from '../../navigation/navigation.constants';
import { GlassScreen } from '../../components/layout/GlassScreen';
import { useChromeInsets } from '../../hooks/useChromeInsets';
import { useLayout } from '../../hooks/useLayout';
import { BackButton } from '../../components/common/BackButton';

export const ExploreGenresScreen = ({ navigation }: any) => {
  const { colors, typography } = useTheme();
  const chrome = useChromeInsets();
  const { gridColumns } = useLayout();
  const [query, setQuery] = useState('');

  const filteredGenres = useMemo(() => {
    return GENRES.filter((g) => g.name.toLowerCase().includes(query.toLowerCase()));
  }, [query]);

  const popularGenres = useMemo(() => GENRES.slice(0, 6), []);

  const handleGenrePress = (genre: any) => {
    navigation.navigate(AppRoutes.STATION_LIST, {
      type: 'genre',
      id: genre.id,
      label: genre.name,
    });
  };

  return (
    <GlassScreen header={<AppHeader title="Explore Genres" leftAction={<BackButton />} />}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: chrome.top, paddingBottom: chrome.bottom }}
      >
        <SearchBar
          value={query}
          onChangeText={setQuery}
          onClear={() => setQuery('')}
          showFilter={false}
          placeholder="Search genres..."
        />
        {!query && (
          <View style={styles.section}>
            <Text
              style={[
                styles.sectionTitle,
                { color: colors.text.primary, fontSize: typography.heading.small.size },
              ]}
            >
              Popular Genres
            </Text>
            <FlatList
              data={popularGenres}
              renderItem={({ item }) => (
                <GenreCard genre={item} variant="horizontal" onPress={handleGenrePress} />
              )}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.horizontalList}
            />
          </View>
        )}

        <View style={styles.section}>
          <Text
            style={[
              styles.sectionTitle,
              { color: colors.text.primary, fontSize: typography.heading.small.size },
            ]}
          >
            All Genres
          </Text>
          <FlatList
            data={filteredGenres}
            renderItem={({ item }) => (
              <GenreCard genre={item} variant="grid" onPress={handleGenrePress} />
            )}
            numColumns={gridColumns}
            key={gridColumns}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
            contentContainerStyle={styles.gridList}
          />
        </View>
      </ScrollView>
    </GlassScreen>
  );
};

const styles = StyleSheet.create({
  section: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontWeight: 'bold',
    marginLeft: spacing.lg,
    marginBottom: spacing.md,
  },
  horizontalList: {
    paddingHorizontal: spacing.lg,
  },
  gridList: {
    paddingHorizontal: spacing.md,
  },
});
