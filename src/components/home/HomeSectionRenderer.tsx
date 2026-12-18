import React from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { spacing } from '@theme/tokens';
import { useTheme } from '@theme/ThemeProvider';
import { HomeSection, Station, Banner, Category } from '../../types/home';
import { SectionHeader } from '../layout/SectionHeader';
import { VerticalCard } from '../station/VerticalCard';
import { TrendingCard } from '../station/TrendingCard';
import { FeaturedBannerCarousel } from './FeaturedBannerCarousel';
import { BrowseChipStrip } from './BrowseChipStrip';
import { LoadingPlaceholder } from '../feedback/LoadingPlaceholder';
import { ErrorState } from '../feedback/ErrorState';

interface HomeSectionRendererProps {
  section: HomeSection;
  onStationPress?: (station: Station) => void;
  onBannerPress?: (banner: Banner) => void;
  onCategoryPress?: (category: Category) => void;
  onViewAllPress?: (section: HomeSection) => void;
}

const isBrowse = (type: HomeSection['type']) =>
  type === 'browse_genre' || type === 'browse_language' || type === 'browse_country';

export const HomeSectionRenderer: React.FC<HomeSectionRendererProps> = ({
  section,
  onStationPress,
  onBannerPress,
  onCategoryPress,
  onViewAllPress,
}) => {
  const { sz } = useTheme();

  if (section.isLoading) {
    const isBanner = section.type === 'banner_carousel';
    return (
      <View style={styles.sectionContainer}>
        {section.title ? <SectionHeader title={section.title} showViewAll={false} /> : null}
        <View style={styles.loadingRow}>
          {isBanner ? (
            <LoadingPlaceholder width="100%" height={sz(168)} radius="lg" />
          ) : (
            [0, 1, 2].map((i) => (
              <LoadingPlaceholder
                key={i}
                width={sz(136)}
                height={isBrowse(section.type) ? sz(40) : sz(136)}
                radius="md"
                style={styles.loadingCard}
              />
            ))
          )}
        </View>
      </View>
    );
  }

  if (section.isError) {
    return (
      <View style={styles.sectionContainer}>
        {section.title ? <SectionHeader title={section.title} showViewAll={false} /> : null}
        <ErrorState
          title="Couldn't load this"
          message="Check your connection and try again."
          onRetry={section.onRetry}
        />
      </View>
    );
  }

  if (!section.data || section.data.length === 0) {
    return null;
  }

  switch (section.type) {
    case 'banner_carousel':
      return <FeaturedBannerCarousel data={section.data as Banner[]} onPress={onBannerPress} />;

    case 'trending_now':
      return (
        <View style={styles.sectionContainer}>
          <SectionHeader title={section.title || ''} onPress={() => onViewAllPress?.(section)} />
          <FlatList
            data={section.data as Station[]}
            renderItem={({ item }) => <TrendingCard station={item} onPress={onStationPress} />}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalListContent}
            keyExtractor={(item) => item.id}
          />
        </View>
      );

    case 'local_stations':
    case 'region_stations':
    case 'your_language':
    case 'popular_hindi':
    case 'for_you':
    case 'hd_stations':
    case 'recently_played':
      return (
        <View style={styles.sectionContainer}>
          <SectionHeader title={section.title || ''} onPress={() => onViewAllPress?.(section)} />
          <FlatList
            data={section.data as Station[]}
            renderItem={({ item }) => <VerticalCard station={item} onPress={onStationPress} />}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalListContent}
            keyExtractor={(item) => item.id}
          />
        </View>
      );

    case 'browse_genre':
    case 'browse_language':
    case 'browse_country':
      return (
        <BrowseChipStrip
          title={section.title || ''}
          data={section.data as Category[]}
          onChipPress={onCategoryPress}
          onViewAllPress={() => onViewAllPress?.(section)}
        />
      );

    default:
      return null;
  }
};

const styles = StyleSheet.create({
  sectionContainer: {
    marginBottom: spacing.md,
  },
  horizontalListContent: {
    paddingHorizontal: spacing.lg,
  },
  loadingRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
  },
  loadingCard: {
    marginRight: spacing.md,
  },
});
