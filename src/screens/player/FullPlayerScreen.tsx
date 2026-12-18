import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  PanResponder,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import {
  ChevronDown,
  MoonStar,
  MoreVertical,
  Play,
  Pause,
  SkipBack,
  SkipForward,
} from 'lucide-react-native';
import { openStationPage } from '../../navigation/navigationRef';
import { PlayerOptionsSheet } from '../../components/player/PlayerOptionsSheet';
import { useTheme } from '../../theme/ThemeProvider';
import { onDark } from '../../theme/tokens';
import { shareStation } from '../../utils/shareHelper';
import { stationInDirection, usePlayerStore } from '../../store/usePlayerStore';
import { useFavoritesStore } from '../../store/useFavoritesStore';
import { useAudioPlayer } from '../../services/audioService';
import { LiveBadge } from '../../components/player/LiveBadge';
import { PlayerArtwork } from '../../components/player/PlayerArtwork';
import { PlayerControlButton } from '../../components/player/PlayerControlButton';
import { PlayerStatusState } from '../../components/player/PlayerStatusState';
import { HDBadge } from '../../components/station/HDBadge';
import { StationCover } from '../../components/station/StationCover';

/**
 * Room the player needs besides the artwork: header, title block, status line, controls and
 * padding. The artwork gets what is left, so the controls always fit without scrolling, also
 * on small phones and in Safari with its address bar showing.
 */
const NON_ARTWORK_HEIGHT = 400;
const MIN_ARTWORK = 140;
const MAX_ARTWORK = 320;
/** Tablets have room for a bigger picture. */
const MAX_ARTWORK_TABLET = 420;
/**
 * From this width (a landscape tablet or a computer) the artwork sits on the left and the
 * station, status and controls on the right, so nothing has to shrink to fit the height.
 */
const SIDE_BY_SIDE_WIDTH = 900;
/** Header and padding above and below the artwork when it sits beside the controls. */
const SIDE_BY_SIDE_CHROME = 180;
/** Pull the sheet down further than this, or flick it, and it closes. */
const CLOSE_DISTANCE = 140;
const CLOSE_VELOCITY = 1.1;

export const FullPlayerScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { colors, spacing, typography } = useTheme();
  const { width, height } = useWindowDimensions();
  const sideBySide = width >= SIDE_BY_SIDE_WIDTH;
  const freeHeight = height - insets.top - insets.bottom;
  const artworkSize = Math.round(
    sideBySide
      ? Math.max(
          MIN_ARTWORK,
          Math.min(width * 0.4, MAX_ARTWORK_TABLET, freeHeight - SIDE_BY_SIDE_CHROME),
        )
      : Math.max(
          MIN_ARTWORK,
          Math.min(
            width * 0.72,
            width >= 600 ? MAX_ARTWORK_TABLET : MAX_ARTWORK,
            freeHeight - NON_ARTWORK_HEIGHT,
          ),
        ),
  );

  const {
    currentStation: station,
    playbackState,
    isBuffering,
    error,
    errorKind,
  } = usePlayerStore();
  const { togglePlayPause, retry, next, previous, setSleepTimer, setRepeatStations } =
    useAudioPlayer();
  const canNext = usePlayerStore((state) => stationInDirection(state, 1) !== null);
  const canPrevious = usePlayerStore((state) => stationInDirection(state, -1) !== null);
  const repeatStations = usePlayerStore((state) => state.repeatStations);
  const sleepTimerEndsAt = usePlayerStore((state) => state.sleepTimerEndsAt);
  const [optionsVisible, setOptionsVisible] = useState(false);
  // A logo that fails to load must not leave the backdrop blank: the design takes over.
  const [failedBackdrop, setFailedBackdrop] = useState<string | null>(null);
  const isStationFavorite = useFavoritesStore((state) =>
    station ? state.favorites.some((f) => f.id === station.id) : false,
  );
  // Favourite and share live in the ⋮ menu (owner, 2026-12-18), keeping the controls to
  // previous, play and next.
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
  const hasLogoBackdrop = station.logo !== '' && failedBackdrop !== station.logo;
  const meta = [station.genre, station.country].filter(Boolean).join(' • ');

  return (
    <Animated.View
      style={[styles.container, styles.sheet, { transform: [{ translateY: dragY }] }]}
      {...panResponder.panHandlers}
    >
      <StatusBar style="light" />
      {/* Backdrop over the whole page: the station's logo blurred, or when it has none its own
          generated design, which moves while the station plays (owner, 2026-12-18). Sized to
          the full window and cropped to fill, so it never stops part-way down the screen. */}
      {hasLogoBackdrop ? (
        <Image
          source={{ uri: station.logo }}
          style={styles.backdrop}
          resizeMode="cover"
          blurRadius={30}
          onError={() => setFailedBackdrop(station.logo)}
        />
      ) : (
        <StationCover
          name={station.name}
          variant="backdrop"
          aspect={width / height}
          live={isActive}
        />
      )}
      <LinearGradient
        colors={hasLogoBackdrop ? onDark.backdropFade : onDark.coverFade}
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
          accessibilityRole="button"
          accessibilityLabel="Close player"
        >
          <ChevronDown size={32} color={onDark.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { fontSize: typography.size.sm }]}>NOW PLAYING</Text>
        <TouchableOpacity
          onPress={() => setOptionsVisible(true)}
          style={styles.menuButton}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="More options"
        >
          {sleepTimerEndsAt ? (
            <MoonStar size={24} color={colors.brand.primary} />
          ) : (
            <MoreVertical size={24} color={onDark.text} />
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
        <View style={sideBySide ? styles.sideBySide : styles.stacked}>
          <PlayerArtwork
            logo={station.logo}
            name={station.name}
            size={artworkSize}
            live={isActive}
          />
          <View style={sideBySide ? styles.detailsBeside : styles.detailsBelow}>
            <View style={[styles.info, { marginTop: spacing.lg, paddingHorizontal: spacing.xl }]}>
              {/* "LIVE" sits centred above the name (only while sound is actually playing), so a
                  long name that wraps stays centred too. The slot keeps its height either way. */}
              <View style={styles.liveSlot}>
                {playbackState === 'playing' && !isBuffering && <LiveBadge />}
              </View>
              <Text
                style={[styles.stationName, { fontSize: typography.size.xl }]}
                numberOfLines={2}
              >
                {station.name}
              </Text>
              {meta !== '' && (
                <Text
                  style={[styles.stationMeta, { fontSize: typography.size.md }]}
                  numberOfLines={1}
                >
                  {meta}
                </Text>
              )}
              <HDBadge station={station} style={styles.hdBadge} />
            </View>

            <View style={styles.statusContainer}>
              {playbackState === 'error' ? (
                <PlayerStatusState
                  type={
                    errorKind === 'offline'
                      ? 'no-internet'
                      : errorKind === 'needs-tap'
                        ? 'needs-tap'
                        : 'error'
                  }
                  message={error || 'This station is not responding right now.'}
                  onRetry={retry}
                />
              ) : isBuffering ? (
                <View style={styles.buffering}>
                  <ActivityIndicator color={colors.brand.primary} size="large" />
                  <Text
                    style={[
                      styles.statusText,
                      { color: colors.brand.primary, marginTop: spacing.sm },
                    ]}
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
                <SkipBack size={34} color={onDark.text} fill={onDark.text} />
              </TouchableOpacity>

              <PlayerControlButton
                primary
                size={80}
                accessibilityLabel={isActive ? 'Pause' : 'Play'}
                icon={
                  isActive ? (
                    <Pause size={40} color={onDark.text} fill={onDark.text} />
                  ) : (
                    <Play size={40} color={onDark.text} fill={onDark.text} />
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
                <SkipForward size={34} color={onDark.text} fill={onDark.text} />
              </TouchableOpacity>
            </View>
          </View>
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
        isFavorite={isStationFavorite}
        onToggleFavorite={() => toggleFavorite(station)}
      />
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  sheet: {
    backgroundColor: onDark.page,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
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
    backgroundColor: onDark.textFaint,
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
  headerTitle: {
    color: onDark.text,
    fontWeight: '800',
    letterSpacing: 2,
  },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stacked: {
    alignItems: 'center',
    width: '100%',
  },
  sideBySide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    maxWidth: 1100,
    gap: 56,
    paddingHorizontal: 32,
  },
  detailsBelow: {
    alignItems: 'center',
    width: '100%',
  },
  detailsBeside: {
    flex: 1,
    maxWidth: 460,
    alignItems: 'center',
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
    color: onDark.text,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 4,
  },
  stationMeta: {
    color: onDark.textSoft,
    fontWeight: '500',
  },
  hdBadge: {
    alignSelf: 'center',
    marginTop: 10,
  },
  // Grows with its content: the error state (icon, message, button) is taller than the
  // "Connecting" spinner, and a fixed height made it overlap the title and the controls.
  statusContainer: {
    minHeight: 64,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 8,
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
