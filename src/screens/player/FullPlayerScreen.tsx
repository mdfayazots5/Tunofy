import React from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ChevronDown, Heart, Play, Pause, Share2 } from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { shareStation } from '../../utils/shareHelper';
import { usePlayerStore } from '../../store/usePlayerStore';
import { useFavoritesStore } from '../../store/useFavoritesStore';
import { useAudioPlayer } from '../../services/audioService';
import { LiveBadge } from '../../components/player/LiveBadge';
import { PlayerArtwork } from '../../components/player/PlayerArtwork';
import { PlayerControlButton } from '../../components/player/PlayerControlButton';
import { PlayerStatusState } from '../../components/player/PlayerStatusState';

const { width } = Dimensions.get('window');

export const FullPlayerScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { colors, spacing, typography } = useTheme();

  const { currentStation: station, playbackState, isBuffering, error } = usePlayerStore();
  const { togglePlayPause, retry } = useAudioPlayer();
  const isStationFavorite = useFavoritesStore((state) =>
    station ? state.favorites.some((f) => f.id === station.id) : false,
  );
  const toggleFavorite = useFavoritesStore((state) => state.toggleFavorite);

  if (!station) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.surface.main }]}>
        <Text style={{ color: colors.text.primary }}>Nothing is playing</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginTop: 20 }}>
          <Text style={{ color: colors.brand.primary }}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isActive = playbackState === 'playing' || playbackState === 'loading';
  const meta = [station.genre, station.country].filter(Boolean).join(' • ');

  return (
    <View style={[styles.container, { backgroundColor: '#0F0F14' }]}>
      {station.logo !== '' && (
        <Image source={{ uri: station.logo }} style={StyleSheet.absoluteFill} blurRadius={20} />
      )}
      <BlurView intensity={80} tint="dark" style={StyleSheet.absoluteFill} />
      <LinearGradient
        colors={['rgba(0,0,0,0.4)', 'rgba(0,0,0,0.8)', 'rgba(0,0,0,0.95)']}
        style={StyleSheet.absoluteFill}
      />

      <View
        style={[styles.header, { paddingTop: insets.top + spacing.md, paddingHorizontal: spacing.lg }]}
      >
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.closeButton}
          accessibilityLabel="Close player"
        >
          <ChevronDown size={32} color="#FFF" />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { fontSize: typography.size.sm }]}>NOW PLAYING</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}>
        <PlayerArtwork logo={station.logo} name={station.name} />

        <View style={[styles.info, { marginTop: spacing.xl, paddingHorizontal: spacing.xl }]}>
          <View style={styles.titleRow}>
            <Text style={[styles.stationName, { fontSize: typography.size.xl }]} numberOfLines={1}>
              {station.name}
            </Text>
            <LiveBadge />
          </View>
          {meta !== '' && (
            <Text style={[styles.stationMeta, { fontSize: typography.size.md }]} numberOfLines={1}>
              {meta}
            </Text>
          )}
          <Text style={[styles.stationCount, { color: 'rgba(255,255,255,0.72)' }]}>
            Stations playing: {isActive ? 1 : 0}
          </Text>
        </View>

        <View style={styles.statusContainer}>
          {playbackState === 'error' ? (
            <PlayerStatusState
              type="error"
              message={error || 'This station is not responding right now.'}
              onRetry={retry}
            />
          ) : isBuffering ? (
            <View style={styles.buffering}>
              <ActivityIndicator color={colors.brand.primary} size="large" />
              <Text style={[styles.statusText, { color: colors.brand.primary, marginTop: spacing.sm }]}>
                Connecting...
              </Text>
            </View>
          ) : null}
        </View>

        <View style={[styles.controls, { gap: spacing.xl }]}>
          <TouchableOpacity
            onPress={() => toggleFavorite(station)}
            hitSlop={12}
            accessibilityLabel={isStationFavorite ? 'Remove from favorites' : 'Add to favorites'}
          >
            <Heart
              size={28}
              color={isStationFavorite ? colors.error : '#FFF'}
              fill={isStationFavorite ? colors.error : 'transparent'}
            />
          </TouchableOpacity>

          <PlayerControlButton
            primary
            size={80}
            icon={
              isActive ? (
                <Pause size={40} color="#FFF" fill="#FFF" />
              ) : (
                <Play size={40} color="#FFF" fill="#FFF" />
              )
            }
            onPress={togglePlayPause}
          />

          <TouchableOpacity
            onPress={() => shareStation(station)}
            hitSlop={12}
            accessibilityLabel="Share station"
          >
            <Share2 size={28} color="#FFF" />
          </TouchableOpacity>
        </View>
      </View>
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
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  closeButton: {
    width: 40,
    padding: 4,
  },
  headerTitle: {
    color: '#FFF',
    fontWeight: '800',
    letterSpacing: 2,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    alignItems: 'center',
    width: '100%',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 4,
  },
  stationName: {
    color: '#FFF',
    fontWeight: '800',
    textAlign: 'center',
    maxWidth: width * 0.6,
  },
  stationMeta: {
    color: 'rgba(255,255,255,0.6)',
    fontWeight: '500',
  },
  stationCount: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 8,
  },
  statusContainer: {
    height: 100,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 12,
  },
  buffering: {
    alignItems: 'center',
  },
  statusText: {
    fontWeight: '700',
    letterSpacing: 1,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
});
