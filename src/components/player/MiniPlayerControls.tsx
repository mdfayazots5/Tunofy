import React from 'react';
import { View, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Play, Pause, SkipBack, SkipForward } from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/tokens';
import { PlaybackState } from '../../types/station';

interface MiniPlayerControlsProps {
  playbackState: PlaybackState;
  onPlayPause: () => void;
  onNext: () => void;
  onPrevious: () => void;
  /** False while there is no station to move to in that direction. */
  canNext: boolean;
  canPrevious: boolean;
}

const HIT_SLOP = { top: 10, bottom: 10, left: 6, right: 6 };

/**
 * Previous station, play or pause, next station. There is no stop button: radio is live,
 * so pause already drops the stream.
 */
export const MiniPlayerControls: React.FC<MiniPlayerControlsProps> = ({
  playbackState,
  onPlayPause,
  onNext,
  onPrevious,
  canNext,
  canPrevious,
}) => {
  const { colors, cz } = useTheme();
  // Buttons and icons follow the Text size setting (owner, 2026-12-18).
  const icon = cz(20);
  const skipSize = { width: cz(36), height: cz(42) };
  const playSide = cz(42);
  const playSize = { width: playSide, height: playSide, borderRadius: playSide / 2 };
  const isPlaying = playbackState === 'playing';
  const previousColor = canPrevious ? colors.text.primary : colors.text.muted;
  const nextColor = canNext ? colors.text.primary : colors.text.muted;

  return (
    <View style={styles.row}>
      <TouchableOpacity
        onPress={onPrevious}
        disabled={!canPrevious}
        style={[styles.skip, skipSize]}
        hitSlop={HIT_SLOP}
        accessibilityRole="button"
        accessibilityLabel="Previous station"
      >
        <SkipBack size={icon} color={previousColor} fill={previousColor} />
      </TouchableOpacity>

      <TouchableOpacity
        onPress={onPlayPause}
        style={[styles.play, playSize, { backgroundColor: colors.brand.primary }]}
        hitSlop={HIT_SLOP}
        accessibilityRole="button"
        accessibilityLabel={isPlaying ? 'Pause playback' : 'Start playback'}
      >
        {playbackState === 'loading' ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : isPlaying ? (
          <Pause size={icon} color="#FFFFFF" fill="#FFFFFF" />
        ) : (
          <Play size={icon} color="#FFFFFF" fill="#FFFFFF" style={styles.playNudge} />
        )}
      </TouchableOpacity>

      <TouchableOpacity
        onPress={onNext}
        disabled={!canNext}
        style={[styles.skip, skipSize]}
        hitSlop={HIT_SLOP}
        accessibilityRole="button"
        accessibilityLabel="Next station"
      >
        <SkipForward size={icon} color={nextColor} fill={nextColor} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: spacing.sm,
  },
  skip: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  play: {
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: spacing.xs,
  },
  // The play triangle looks off-centre unless nudged right.
  playNudge: {
    marginLeft: 2,
  },
});
