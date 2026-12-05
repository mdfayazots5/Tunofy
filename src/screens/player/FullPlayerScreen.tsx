import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Image,
  PanResponder,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import {
  ChevronDown,
  Heart,
  MoonStar,
  MoreVertical,
  Play,
  Pause,
  Share2,
  SkipBack,
  SkipForward,
} from 'lucide-react-native';
import { openStationPage } from '../../navigation/navigationRef';
import { PlayerOptionsSheet } from '../../components/player/PlayerOptionsSheet';
import { useTheme } from '../../theme/ThemeProvider';
import { shareStation } from '../../utils/shareHelper';
import { stationInDirection, usePlayerStore } from '../../store/usePlayerStore';
import { useFavoritesStore } from '../../store/useFavoritesStore';
import { useAudioPlayer } from '../../services/audioService';
import { LiveBadge } from '../../components/player/LiveBadge';
import { PlayerArtwork } from '../../components/player/PlayerArtwork';
import { PlayerControlButton } from '../../components/player/PlayerControlButton';
import { PlayerStatusState } from '../../components/player/PlayerStatusState';
import { HDBadge } from '../../components/station/HDBadge';
import { artworkTemplateFor } from '../../constants/artworkTemplates';

const { width, height } = Dimensions.get('window');
/** Pull the sheet down further than this, or flick it, and it closes. */
const CLOSE_DISTANCE = 140;
const CLOSE_VELOCITY = 1.1;

export const FullPlayerScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { colors, spacing, typography } = useTheme();

  const { currentStation: station, playbackState, isBuffering, error, errorKind } =
    usePlayerStore();
  const { togglePlayPause, retry, next, previous, setSleepTimer, setRepeatStations } =
    useAudioPlayer();
  const canNext = usePlayerStore((state) => stationInDirection(state, 1) !== null);
  const canPrevious = usePlayerStore((state) => stationInDirection(state, -1) !== null);
  const repeatStations = usePlayerStore((state) => state.repeatStations);
  const sleepTimerEndsAt = usePlayerStore((state) => state.sleepTimerEndsAt);
  const [optionsVisible, setOptionsVisible] = useState(false);
  const isStationFavorite = useFavoritesStore((state) =>
    station ? state.favorites.some((f) => f.id === station.id) : false,
  );
  const toggleFavorite = useFavoritesStore((state) => state.toggleFavorite);

  // The player is a sheet: drag it down to put it away, like the big player in music apps.
  const dragY = useRef(new Animated.Value(0)).current;
  const scrollOffset = useRef(0);
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) =>
        scrollOffset.current <= 0 &&
        gesture.dy > 8 &&
        Math.abs(gesture.dy) > Math.abs(gesture.dx) * 1.5,
      onPanResponderMove: (_, gesture) => dragY.setValue(Math.max(0, gesture.dy)),
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dy > CLOSE_DISTANCE || gesture.vy > CLOSE_VELOCITY) {
          Animated.timing(dragY, {
            toValue: height,
            duration: 200,
            useNativeDriver: true,
          }).start(() => navigation.goBack());
        } else {
          Animated.spring(dragY, { toValue: 0, useNativeDriver: true, bounciness: 0 }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(dragY, { toValue: 0, useNativeDriver: true, bounciness: 0 }).start();
      },
    }),
  ).current;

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
    <Animated.View
      style={[styles.container, styles.sheet, { transform: [{ translateY: dragY }] }]}
      {...panResponder.panHandlers}
    >
      <StatusBar style="light" />
      {/* Blurred backdrop over the whole page: the station's logo, or its artwork template
          when it has none. Sized to the full window and cropped to fill, so it never stops
          part-way down the screen. */}
      <Image
        source={station.logo !== '' ? { uri: station.logo } : artworkTemplateFor(station.name)}
        style={styles.backdrop}
        resizeMode="cover"
        blurRadius={30}
      />
      <LinearGradient
        colors={['rgba(0,0,0,0.35)', 'rgba(0,0,0,0.6)', 'rgba(0,0,0,0.85)']}
        style={StyleSheet.absoluteFill}
      />

      <View
        style={[
          styles.header,
          { paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.lg },
        ]}
      >
        <View style={styles.grabber} />
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.closeButton}
          accessibilityLabel="Close player"
        >
          <ChevronDown size={32} color="#FFF" />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { fontSize: typography.size.sm }]}>NOW PLAYING</Text>
        <TouchableOpacity
          onPress={() => setOptionsVisible(true)}
          style={styles.menuButton}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Sleep timer and more"
        >
          {sleepTimerEndsAt ? (
            <MoonStar size={24} color={colors.brand.primary} />
          ) : (
            <MoreVertical size={24} color="#FFF" />
          )}
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: spacing.lg, paddingBottom: insets.bottom + spacing.xl },
        ]}
        bounces={false}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={(event) => {
          scrollOffset.current = event.nativeEvent.contentOffset.y;
        }}
      >
        <PlayerArtwork logo={station.logo} name={station.name} />

        <View style={[styles.info, { marginTop: spacing.xl, paddingHorizontal: spacing.xl }]}>
          {/* "LIVE" sits centred above the name (only while sound is actually playing), so a
              long name that wraps stays centred too. The slot keeps its height either way. */}
          <View style={styles.liveSlot}>
            {playbackState === 'playing' && !isBuffering && <LiveBadge />}
          </View>
          <Text style={[styles.stationName, { fontSize: typography.size.xl }]} numberOfLines={2}>
            {station.name}
          </Text>
          {meta !== '' && (
            <Text style={[styles.stationMeta, { fontSize: typography.size.md }]} numberOfLines={1}>
              {meta}
            </Text>
          )}
          <HDBadge station={station} style={styles.hdBadge} />
        </View>

        <View style={styles.statusContainer}>
          {playbackState === 'error' ? (
            <PlayerStatusState
              type={errorKind === 'offline' ? 'no-internet' : 'error'}
              message={error || 'This station is not responding right now.'}
              onRetry={retry}
            />
          ) : isBuffering ? (
            <View style={styles.buffering}>
              <ActivityIndicator color={colors.brand.primary} size="large" />
              <Text
                style={[styles.statusText, { color: colors.brand.primary, marginTop: spacing.sm }]}
              >
                Connecting...
              </Text>
            </View>
          ) : null}
        </View>

        <View style={[styles.controls, { gap: spacing.xl }]}>
          <TouchableOpacity
            onPress={previous}
            disabled={!canPrevious}
            hitSlop={12}
            style={!canPrevious && styles.disabled}
            accessibilityRole="button"
            accessibilityLabel="Previous station"
          >
            <SkipBack size={34} color="#FFF" fill="#FFF" />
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
            onPress={next}
            disabled={!canNext}
            hitSlop={12}
            style={!canNext && styles.disabled}
            accessibilityRole="button"
            accessibilityLabel="Next station"
          >
            <SkipForward size={34} color="#FFF" fill="#FFF" />
          </TouchableOpacity>
        </View>

        <View style={[styles.secondary, { marginTop: spacing.xl }]}>
          <TouchableOpacity
            onPress={() => toggleFavorite(station)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={isStationFavorite ? 'Remove from favorites' : 'Add to favorites'}
          >
            <Heart
              size={26}
              color={isStationFavorite ? colors.error : '#FFF'}
              fill={isStationFavorite ? colors.error : 'transparent'}
            />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => shareStation(station)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Share station"
          >
            <Share2 size={26} color="#FFF" />
          </TouchableOpacity>
        </View>
      </ScrollView>

      <PlayerOptionsSheet
        visible={optionsVisible}
        onClose={() => setOptionsVisible(false)}
        sleepTimerEndsAt={sleepTimerEndsAt}
        onSetSleepTimer={setSleepTimer}
        repeatStations={repeatStations}
        onSetRepeatStations={setRepeatStations}
        onOpenStationPage={() => openStationPage(station.id)}
        onShare={() => shareStation(station)}
      />
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  sheet: {
    backgroundColor: '#0F0F14',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    width,
    height,
  },
  grabber: {
    position: 'absolute',
    top: 8,
    alignSelf: 'center',
    left: '50%',
    marginLeft: -20,
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.45)',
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
  menuButton: {
    width: 40,
    alignItems: 'flex-end',
    padding: 4,
  },
  disabled: {
    opacity: 0.35,
  },
  secondary: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 72,
  },
  headerTitle: {
    color: '#FFF',
    fontWeight: '800',
    letterSpacing: 2,
  },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    alignItems: 'center',
    width: '100%',
  },
  liveSlot: {
    height: 28,
    justifyContent: 'center',
    marginBottom: 6,
  },
  stationName: {
    color: '#FFF',
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 4,
  },
  stationMeta: {
    color: 'rgba(255,255,255,0.6)',
    fontWeight: '500',
  },
  hdBadge: {
    alignSelf: 'center',
    marginTop: 10,
  },
  // Grows with its content: the error state (icon, message, button) is taller than the
  // "Connecting" spinner, and a fixed height made it overlap the title and the controls.
  statusContainer: {
    minHeight: 84,
    width: '100%',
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
