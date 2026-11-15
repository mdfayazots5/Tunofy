import React, { useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { ChevronLeft, Play, Pause } from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { AppRoutes } from '../../navigation/navigation.constants';
import { AppStackParamList } from '../../navigation/navigation.types';
import { StationHero } from '../../components/station/StationHero';
import { StationMetaChips } from '../../components/station/StationMetaChips';
import { StationActionRow } from '../../components/station/StationActionRow';
import { QualityBadge } from '../../components/station/QualityBadge';
import { SectionHeader } from '../../components/layout/SectionHeader';
import { CompactListRow } from '../../components/station/CompactListRow';
import { ErrorState } from '../../components/feedback/ErrorState';
import { shareStation } from '../../utils/shareHelper';
import { usePlayerStore } from '../../store/usePlayerStore';
import { useFavoritesStore } from '../../store/useFavoritesStore';
import { useAudioPlayer } from '../../services/audioService';
import { getSimilarStations, getStation } from '../../services/radioBrowser';
import { useAsync } from '../../hooks/useAsync';
import { titleCase } from '../../constants/catalog';

type StationDetailsRouteProp = RouteProp<AppStackParamList, AppRoutes.STATION_DETAILS>;

export const StationDetailsScreen: React.FC = () => {
  const route = useRoute<StationDetailsRouteProp>();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { colors, spacing, typography } = useTheme();
  const { stationId } = route.params;

  const currentStationId = usePlayerStore((state) => state.currentStation?.id);
  const playbackState = usePlayerStore((state) => state.playbackState);
  const isStationFavorite = useFavoritesStore((state) =>
    state.favorites.some((f) => f.id === stationId),
  );
  const toggleFavorite = useFavoritesStore((state) => state.toggleFavorite);
  const { playStation, togglePlayPause } = useAudioPlayer();

  const details = useAsync(() => getStation(stationId), [stationId]);
  const station = details.data;
  const similar = useAsync(station ? () => getSimilarStations(station) : null, [station?.id]);

  const scrollY = useRef(new Animated.Value(0)).current;
  const headerOpacity = scrollY.interpolate({
    inputRange: [150, 200],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const isCurrentStation = currentStationId === stationId;
  const isPlaying =
    isCurrentStation && (playbackState === 'playing' || playbackState === 'loading');

  const backButton = (
    <TouchableOpacity
      style={[styles.backButton, { top: insets.top + 8 }]}
      onPress={() => navigation.goBack()}
      accessibilityLabel="Back"
    >
      <ChevronLeft size={28} color="#FFF" />
    </TouchableOpacity>
  );

  if (details.loading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.surface.main }]}>
        {backButton}
        <ActivityIndicator size="large" color={colors.brand.primary} />
      </View>
    );
  }

  if (!station) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.surface.main }]}>
        {backButton}
        <ErrorState
          message={details.error ?? 'This station could not be loaded.'}
          onRetry={details.reload}
        />
      </View>
    );
  }

  const handlePlayPress = () => {
    if (isCurrentStation) {
      togglePlayPause();
    } else {
      playStation(station);
      navigation.navigate(AppRoutes.FULL_PLAYER);
    }
  };

  const homepage = station.homepage;
  const about = [
    station.country ? `Broadcasting from ${station.country}` : null,
    station.language ? `in ${station.language}` : null,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <View style={[styles.container, { backgroundColor: colors.surface.main }]}>
      <Animated.View
        style={[
          styles.stickyHeader,
          {
            backgroundColor: colors.surface.card,
            opacity: headerOpacity,
            paddingTop: insets.top,
            height: insets.top + 56,
          },
        ]}
      >
        <View style={styles.headerContent}>
          <Text
            style={[styles.headerTitle, { color: colors.text.primary, fontSize: typography.size.md }]}
            numberOfLines={1}
          >
            {station.name}
          </Text>
          <TouchableOpacity
            onPress={handlePlayPress}
            style={[styles.headerPlay, { backgroundColor: colors.brand.primary }]}
          >
            {isPlaying ? (
              <Pause size={16} color="#FFF" fill="#FFF" />
            ) : (
              <Play size={16} color="#FFF" fill="#FFF" />
            )}
          </TouchableOpacity>
        </View>
      </Animated.View>

      {backButton}

      <Animated.ScrollView
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
          useNativeDriver: true,
        })}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}
      >
        <StationHero logo={station.logo} name={station.name} />

        <View style={[styles.content, { padding: spacing.lg, marginTop: spacing.xl }]}>
          <Text style={[styles.title, { color: colors.text.primary, fontSize: typography.size.xxl }]}>
            {station.name}
          </Text>

          <View style={{ marginVertical: spacing.md }}>
            <StationMetaChips
              genre={station.genre}
              language={station.language}
              country={station.country}
            />
          </View>

          {about !== '' && (
            <Text
              style={{ color: colors.text.secondary, fontSize: typography.size.sm, lineHeight: 20 }}
            >
              {about}.
            </Text>
          )}

          <View style={{ marginVertical: spacing.lg }}>
            <StationActionRow
              isPlaying={isPlaying}
              isFavorite={isStationFavorite}
              onPlayPress={handlePlayPress}
              onFavoritePress={() => toggleFavorite(station)}
              onSharePress={() => shareStation(station)}
              onWebsitePress={homepage ? () => Linking.openURL(homepage) : undefined}
            />
          </View>

          <View style={[styles.tagsRow, { gap: spacing.sm, marginBottom: spacing.lg }]}>
            <QualityBadge bitrate={station.bitrate} codec={station.codec} />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: spacing.xs }}
            >
              {station.tags.slice(0, 8).map((tag) => (
                <View key={tag} style={[styles.tag, { backgroundColor: colors.surface.card }]}>
                  <Text
                    style={[
                      styles.tagText,
                      { color: colors.text.secondary, fontSize: typography.size.xs },
                    ]}
                  >
                    #{titleCase(tag)}
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>

          {similar.loading && <ActivityIndicator color={colors.brand.primary} />}

          {(similar.data?.length ?? 0) > 0 && (
            <View>
              <SectionHeader title="More Like This" showViewAll={false} />
              {similar.data?.map((item) => (
                <CompactListRow
                  key={item.id}
                  station={item}
                  onPress={() =>
                    navigation.push(AppRoutes.STATION_DETAILS, { stationId: item.id })
                  }
                />
              ))}
            </View>
          )}
        </View>
      </Animated.ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  stickyHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    justifyContent: 'center',
    paddingHorizontal: 60,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontWeight: '700',
    flex: 1,
  },
  headerPlay: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  backButton: {
    position: 'absolute',
    left: 16,
    zIndex: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  content: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
  },
  title: {
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  tagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  tagText: {
    fontWeight: '600',
  },
});
