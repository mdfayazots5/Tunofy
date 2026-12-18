import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, SectionList } from 'react-native';
import { useTheme } from '@theme/ThemeProvider';
import { spacing, borderRadius } from '@theme/tokens';
import { AppHeader } from '../../components/layout/AppHeader';
import { SearchBar } from '../../components/search/SearchBar';
import { CountryCard } from '../../components/explore/CountryCard';
import { useAsync } from '../../hooks/useAsync';
import { getCountries } from '../../services/radioBrowser';
import { AppRoutes } from '../../navigation/navigation.constants';
import { ErrorState } from '../../components/feedback/ErrorState';
import { LayoutGrid, List } from 'lucide-react-native';
import { GlassScreen } from '../../components/layout/GlassScreen';
import { useChromeInsets } from '../../hooks/useChromeInsets';
import { useLayout } from '../../hooks/useLayout';
import { BackButton } from '../../components/common/BackButton';
import { IconButton } from '../../components/common/IconButton';

export const ExploreCountriesScreen = ({ navigation }: any) => {
  const { colors, typography } = useTheme();
  const chrome = useChromeInsets();
  const { gridColumns } = useLayout();
  const [query, setQuery] = useState('');
  const source = useAsync(() => getCountries(), []);
  const all = source.data;
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const filteredCountries = useMemo(() => {
    return (all ?? []).filter((c) => c.name.toLowerCase().includes(query.toLowerCase()));
  }, [all, query]);

  const groupedCountries = useMemo(() => {
    const groups: { [key: string]: any[] } = {};
    filteredCountries.forEach((c) => {
      const char = c.name.charAt(0).toUpperCase();
      if (!groups[char]) groups[char] = [];
      groups[char].push(c);
    });
    return Object.keys(groups)
      .sort()
      .map((char) => ({
        title: char,
        data: groups[char],
      }));
  }, [filteredCountries]);

  const handleCountryPress = (country: any) => {
    navigation.navigate(AppRoutes.STATION_LIST, {
      type: 'country',
      id: country.id,
      label: country.name,
    });
  };

  const renderItem = ({ item }: { item: any }) => (
    <CountryCard
      country={item}
      variant={viewMode}
      columns={gridColumns}
      onPress={handleCountryPress}
    />
  );

  const listPadding = { paddingTop: chrome.top, paddingBottom: chrome.bottom };
  const status = source.loading ? (
    <ActivityIndicator
      style={{ marginTop: spacing.xl }}
      size="large"
      color={colors.brand.primary}
    />
  ) : source.error ? (
    <ErrorState message={source.error} onRetry={source.reload} />
  ) : null;

  const listHeader = (
    <>
      <SearchBar
        value={query}
        onChangeText={setQuery}
        onClear={() => setQuery('')}
        showFilter={false}
        placeholder="Search countries..."
        containerStyle={styles.searchBar}
      />
      {status}
    </>
  );

  return (
    <GlassScreen
      header={
        <AppHeader
          title="Explore Countries"
          leftAction={<BackButton />}
          rightAction={
            <IconButton
              icon={
                viewMode === 'grid' ? (
                  <List size={24} color={colors.brand.primary} />
                ) : (
                  <LayoutGrid size={24} color={colors.brand.primary} />
                )
              }
              onPress={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
              accessibilityLabel={viewMode === 'grid' ? 'Show as list' : 'Show as grid'}
            />
          }
        />
      }
    >
      {viewMode === 'grid' ? (
        <FlatList
          data={filteredCountries}
          renderItem={renderItem}
          numColumns={gridColumns}
          key={`grid-${gridColumns}`}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.listContent, listPadding]}
          ListHeaderComponent={listHeader}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <SectionList
          sections={groupedCountries}
          renderItem={renderItem}
          renderSectionHeader={({ section: { title } }) => (
            <View style={[styles.sectionHeader, { backgroundColor: colors.surface.card }]}>
              <Text
                style={[
                  styles.sectionTitle,
                  { color: colors.text.primary, fontSize: typography.heading.small.size },
                ]}
              >
                {title}
              </Text>
            </View>
          )}
          key="list"
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.listContent, listPadding]}
          ListHeaderComponent={listHeader}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        />
      )}
    </GlassScreen>
  );
};

const styles = StyleSheet.create({
  listContent: {
    paddingHorizontal: spacing.md,
  },
  searchBar: {
    paddingHorizontal: spacing.xs,
  },
  sectionHeader: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    fontWeight: 'bold',
  },
});
