import React from 'react';
import { Modal, Pressable, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, Heart, Info, MoonStar, Repeat, Share2 } from 'lucide-react-native';
import { borderRadius, lightColors, onDark, spacing } from '../../theme/tokens';
import { useScaledStyles } from '../../hooks/useScaledStyles';

/** Sleep timer choices, in minutes. */
const TIMER_MINUTES = [15, 30, 45, 60, 90];

interface PlayerOptionsSheetProps {
  visible: boolean;
  onClose: () => void;
  /** When the sleep timer will pause playback (ISO time), or null when it is off. */
  sleepTimerEndsAt: string | null;
  onSetSleepTimer: (minutes: number | null) => void;
  /** Repeat for stations: go round the station list again when it reaches the end. */
  repeatStations: boolean;
  onSetRepeatStations: (repeat: boolean) => void;
  onOpenStationPage: () => void;
  onShare: () => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
}

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

/**
 * The menu behind the top-right button of the Full Player: favourite and share (moved here
 * from the control row, owner 2026-12-18), the sleep timer, repeat for stations and the
 * station's page. The player is always dark, so this sheet is too.
 */
export const PlayerOptionsSheet: React.FC<PlayerOptionsSheetProps> = ({
  visible,
  onClose,
  sleepTimerEndsAt,
  onSetSleepTimer,
  repeatStations,
  onSetRepeatStations,
  onOpenStationPage,
  onShare,
  isFavorite,
  onToggleFavorite,
}) => {
  const styles = useScaledStyles(baseStyles);
  const insets = useSafeAreaInsets();

  const choose = (minutes: number | null) => {
    onSetSleepTimer(minutes);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.screen}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close menu" />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
          <View style={styles.grabber} />

          <TouchableOpacity
            style={styles.row}
            onPress={() => {
              onToggleFavorite();
              onClose();
            }}
            accessibilityRole="button"
          >
            <Heart
              size={20}
              color={isFavorite ? lightColors.error : onDark.text}
              fill={isFavorite ? lightColors.error : 'transparent'}
            />
            <Text style={styles.rowText}>
              {isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.row}
            onPress={() => {
              onClose();
              onShare();
            }}
            accessibilityRole="button"
          >
            <Share2 size={20} color={onDark.text} />
            <Text style={styles.rowText}>Share station</Text>
          </TouchableOpacity>

          <View style={styles.divider} />

          <View style={styles.sectionHeader}>
            <MoonStar size={18} color={onDark.text} />
            <Text style={styles.sectionTitle}>Sleep timer</Text>
          </View>
          <Text style={styles.hint}>
            {sleepTimerEndsAt
              ? `The radio will stop at ${formatTime(sleepTimerEndsAt)}.`
              : 'Stops the radio by itself after the time you pick.'}
          </Text>

          <View style={styles.chips}>
            {TIMER_MINUTES.map((minutes) => (
              <TouchableOpacity
                key={minutes}
                style={styles.chip}
                onPress={() => choose(minutes)}
                accessibilityRole="button"
                accessibilityLabel={`Stop after ${minutes} minutes`}
              >
                <Text style={styles.chipText}>{minutes} min</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={[styles.chip, sleepTimerEndsAt === null && styles.chipActive]}
              onPress={() => choose(null)}
              accessibilityRole="button"
              accessibilityLabel="Turn the sleep timer off"
            >
              {sleepTimerEndsAt === null && <Check size={14} color={onDark.text} />}
              <Text style={styles.chipText}>Off</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.divider} />

          <View style={styles.row}>
            <Repeat size={20} color={onDark.text} />
            <View style={styles.rowBody}>
              <Text style={styles.rowText}>Repeat stations</Text>
              <Text style={styles.rowHint}>
                {repeatStations
                  ? 'After the last station, Next starts again from the first.'
                  : 'Next stops at the last station.'}
              </Text>
            </View>
            <Switch
              value={repeatStations}
              onValueChange={onSetRepeatStations}
              trackColor={{ false: onDark.track, true: lightColors.brand.primary }}
              thumbColor={onDark.text}
              accessibilityLabel="Repeat stations"
            />
          </View>

          <TouchableOpacity
            style={styles.row}
            onPress={() => {
              onClose();
              onOpenStationPage();
            }}
            accessibilityRole="button"
          >
            <Info size={20} color={onDark.text} />
            <Text style={styles.rowText}>Station page</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const baseStyles = StyleSheet.create({
  // The dimmed backdrop covers the whole screen, also beside the centred sheet on wide ones.
  screen: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: onDark.scrim,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  // A phone-width sheet in the middle on tablets and computers.
  sheet: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    backgroundColor: onDark.sheet,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: onDark.handle,
    marginBottom: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sectionTitle: {
    color: onDark.text,
    fontSize: 18,
    fontWeight: '700',
  },
  hint: {
    color: onDark.textSoft,
    fontSize: 13,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: borderRadius.full,
    backgroundColor: onDark.fill,
  },
  chipActive: {
    backgroundColor: lightColors.brand.primary,
  },
  chipText: {
    color: onDark.text,
    fontSize: 14,
    fontWeight: '600',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: onDark.fillStrong,
    marginVertical: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  rowBody: {
    flex: 1,
  },
  rowText: {
    color: onDark.text,
    fontSize: 16,
    fontWeight: '500',
  },
  rowHint: {
    color: onDark.textSoft,
    fontSize: 12,
    marginTop: 2,
  },
});
