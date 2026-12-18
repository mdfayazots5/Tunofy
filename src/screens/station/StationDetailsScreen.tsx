import React from 'react';
import { ActivityIndicator, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { Play, Pause } from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { AppHeader } from '../../components/layout/AppHeader';
import { IconButton } from '../../components/common/IconButton';
import { BackButton } from '../../components/common/BackButton';
import { GlassScreen } from '../../components/layout/GlassScreen';
import { useChromeInsets } from '../../hooks/useChromeInsets';
import { HDBadge } from '../../components/station/HDBadge';
import { AppRoutes } from '../../navigation/navigation.constants';
import { SharedStackParamList } from '../../navigation/navigation.types';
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

type StationDetailsRouteProp = RouteProp<SharedStackParamList, AppRoutes.STATION_DETAILS>;

export const StationDetailsScreen: React.FC = () => {
  const route = useRoute<StationDetailsRouteProp>();
  const navigation = useNavigation<any>();
  const chrome = useChromeInsets();
  // The header is clear over the artwork and turns to glass once the page is scrolled.
  const [scrolled, setScrolled] = React.useState(false);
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

  const isCurrentStation = currentStationId === stationId;
  const isPlaying =
    isCurrentStation && (playbackState === 'playing' || playbackState === 'loading');

  const backAction = <BackButton />;

  if (details.loading) {
    return (
      <GlassScreen header={<AppHeader title="Station" leftAction={backAction} />}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.brand.primary} />
        </View>
      </GlassScreen>
    );
  }

  if (!station) {
    return (
      <GlassScreen header={<AppHeader title="Station" leftAction={backAction} />}>
        <View style={styles.centered}>
          <ErrorState
            message={details.error ?? 'This station could not be loaded.'}
            onRetry={details.reload}
          />
        </View>
      </GlassScreen>
    );
  }

  const handlePlayPress = () => {
    if (isCurrentStation) {
      togglePlayPause();
    } else {
      playStation(station, [station, ...(similar.data ?? [])]);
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
    <GlassScreen
      header={
        <AppHeader
          title={scrolled ? station.name : undefined}
          transparent={!scrolled}
          leftAction={backAction}
          rightAction={
            <IconButton
              icon={
                isPlaying ? (
                  <Pause size={20} color="#FFF" fill="#FFF" />
                ) : (
                  <Play size={20} color="#FFF" fill="#FFF" />
                )
              }
              variant="primary"
              onPress={handlePlayPress}
              accessibilityLabel={isPlaying ? 'Pause station' : 'Play station'}
            />
          }
        />
      }
    >
      <ScrollView
        contentContainerStyle={{ paddingBottom: chrome.bottom }}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={32}
        onScroll={(event) => {
          const next = event.nativeEvent.contentOffset.y > 96;
          if (next !== scrolled) setScrolled(next);
        }}
      >
        <StationHero
          logo={station.logo}
          name={station.name}
          topInset={chrome.safeTop}
          live={isPlaying}
        />

        <View
          style={[
            styles.content,
            {
              paddingHorizontal: spacing.lg,
              paddingTop: spacing.lg,
              paddingBottom: spacing.lg,
            },
          ]}
        >
          <Text
            style={[styles.title, { color: colors.text.primary, fontSize: typography.size.xl }]}
          >
            {station.name}
          </Text>

          <View style={{ marginVertical: spacing.sm }}>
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

          <View style={{ marginVertical: spacing.md }}>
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
            <HDBadge station={station} style={styles.hdBadge} />
            <QualityBadge bitrate={station.bitrate} codec={station.codec} />
            {/* Wraps onto a second line instead of running off the edge on small phones. */}
            {station.tags.slice(0, 6).map((tag) => (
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
          </View>

          {similar.loading && <ActivityIndicator color={colors.brand.primary} />}

          {(similar.data?.length ?? 0) > 0 && (
            <View>
              <SectionHeader
                title="More Like This"
                showViewAll={false}
                containerStyle={styles.flushHeader}
              />
              {similar.data?.map((item) => (
                <CompactListRow
                  key={item.id}
                  station={item}
                  onPress={() => navigation.push(AppRoutes.STATION_DETAILS, { stationId: item.id })}
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </GlassScreen>
  );
};

const styles = StyleSheet.create({
  hdBadge: {
    alignSelf: 'center',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  content: {},
  title: {
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  // The content column already has side padding; the header's own would indent it twice.
  flushHeader: {
    paddingHorizontal: 0,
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
