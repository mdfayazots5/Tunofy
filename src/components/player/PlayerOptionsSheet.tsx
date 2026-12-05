import React from 'react';
import { Modal, Pressable, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, Info, MoonStar, Repeat, Share2 } from 'lucide-react-native';
import { borderRadius, spacing } from '../../theme/tokens';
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
}

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

/**
 * The menu behind the top-right button of the Full Player: the sleep timer, repeat for
 * stations, the station's page and sharing. The player is always dark, so this sheet is too.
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
}) => {
  const styles = useScaledStyles(baseStyles);
  const insets = useSafeAreaInsets();

  const choose = (minutes: number | null) => {
    onSetSleepTimer(minutes);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close menu" />
      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        <View style={styles.grabber} />

        <View style={styles.sectionHeader}>
          <MoonStar size={18} color="#FFFFFF" />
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
            {sleepTimerEndsAt === null && <Check size={14} color="#FFFFFF" />}
            <Text style={styles.chipText}>Off</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.divider} />

        <View style={styles.row}>
          <Repeat size={20} color="#FFFFFF" />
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
            trackColor={{ false: 'rgba(255,255,255,0.2)', true: '#6C63FF' }}
            thumbColor="#FFFFFF"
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
          <Info size={20} color="#FFFFFF" />
          <Text style={styles.rowText}>Station page</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.row}
          onPress={() => {
            onClose();
            onShare();
          }}
          accessibilityRole="button"
        >
          <Share2 size={20} color="#FFFFFF" />
          <Text style={styles.rowText}>Share station</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
};

const baseStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  sheet: {
    backgroundColor: '#1A1A24',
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
    backgroundColor: 'rgba(255,255,255,0.3)',
    marginBottom: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  hint: {
    color: 'rgba(255,255,255,0.6)',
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
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  chipActive: {
    backgroundColor: '#6C63FF',
  },
  chipText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.16)',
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
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '500',
  },
  rowHint: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
    marginTop: 2,
  },
});
