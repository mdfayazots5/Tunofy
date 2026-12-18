import React, { useState, useMemo } from 'react';
import { StyleSheet, FlatList, ActivityIndicator, View } from 'react-native';
import { useTheme } from '@theme/ThemeProvider';
import { spacing } from '@theme/tokens';
import { AppHeader } from '../../components/layout/AppHeader';
import { SearchBar } from '../../components/search/SearchBar';
import { LanguageCard } from '../../components/explore/LanguageCard';
import { useAsync } from '../../hooks/useAsync';
import { getLanguages } from '../../services/radioBrowser';
import { AppRoutes } from '../../navigation/navigation.constants';
import { ErrorState } from '../../components/feedback/ErrorState';
import { LayoutGrid, List } from 'lucide-react-native';
import { GlassScreen } from '../../components/layout/GlassScreen';
import { useChromeInsets } from '../../hooks/useChromeInsets';
import { useLayout } from '../../hooks/useLayout';
import { BackButton } from '../../components/common/BackButton';
import { IconButton } from '../../components/common/IconButton';

export const ExploreLanguagesScreen = ({ navigation }: any) => {
  const { colors } = useTheme();
  const chrome = useChromeInsets();
  const { gridColumns } = useLayout();
  const [query, setQuery] = useState('');
  const source = useAsync(() => getLanguages(), []);
  const all = source.data;
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const filteredLanguages = useMemo(() => {
    return (all ?? []).filter((l) => l.name.toLowerCase().includes(query.toLowerCase()));
  }, [all, query]);

  const handleLanguagePress = (language: any) => {
    navigation.navigate(AppRoutes.STATION_LIST, {
      type: 'language',
      id: language.id,
      label: language.name,
    });
  };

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
        placeholder="Search languages..."
        containerStyle={styles.searchBar}
      />
      {status}
    </>
  );

  return (
    <GlassScreen
      header={
        <AppHeader
          title="Explore Languages"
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
      <FlatList
        data={filteredLanguages}
        renderItem={({ item }) => (
          <LanguageCard
            language={item}
            variant={viewMode}
            columns={gridColumns}
            onPress={handleLanguagePress}
          />
        )}
        numColumns={viewMode === 'grid' ? gridColumns : 1}
        key={`${viewMode}-${gridColumns}`}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.listContent, listPadding]}
        ListHeaderComponent={listHeader}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      />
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
});
