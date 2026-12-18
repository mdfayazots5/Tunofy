import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Play, Trash2 } from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { borderRadius, spacing } from '../../theme/tokens';
import { ManagedStation } from '../../types/station';

interface AdminStationRowProps {
  station: ManagedStation;
  first: boolean;
  removing: boolean;
  onPlay: () => void;
  onRemove: () => void;
}

const hostOf = (url: string) => url.replace(/^https?:\/\//i, '').split(/[/?#]/)[0];

/** One station in Admin's list. Delete asks for a second tap (no system dialogs on the web). */
export const AdminStationRow: React.FC<AdminStationRowProps> = ({
  station,
  first,
  removing,
  onPlay,
  onRemove,
}) => {
  const { colors, typography, cz } = useTheme();
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!confirming) return;
    const timer = setTimeout(() => setConfirming(false), 4000);
    return () => clearTimeout(timer);
  }, [confirming]);

  const details = [station.language, station.genre, station.city, station.frequency]
    .filter(Boolean)
    .join(' · ');

  return (
    <View
      style={[
        styles.row,
        !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border.main },
      ]}
    >
      <View style={styles.text}>
        <Text
          style={{
            color: colors.text.primary,
            fontSize: typography.body.large.size,
            fontWeight: '600',
          }}
          numberOfLines={1}
        >
          {station.name}
        </Text>
        <Text
          style={{ color: colors.text.secondary, fontSize: typography.body.small.size }}
          numberOfLines={1}
        >
          {details}
        </Text>
        <Text
          style={{ color: colors.text.muted, fontSize: typography.body.small.size }}
          numberOfLines={1}
        >
          {hostOf(station.streamUrl)}
        </Text>
      </View>
      <TouchableOpacity
        onPress={onPlay}
        style={[styles.icon, { width: cz(40), height: cz(40) }]}
        accessibilityRole="button"
        accessibilityLabel={`Play ${station.name}`}
      >
        <Play size={cz(18)} color={colors.brand.primary} fill={colors.brand.primary} />
      </TouchableOpacity>
      {confirming ? (
        <TouchableOpacity
          onPress={onRemove}
          disabled={removing}
          style={[styles.confirm, { backgroundColor: colors.semantic.error }]}
          accessibilityRole="button"
          accessibilityLabel={`Confirm delete ${station.name}`}
        >
          <Text style={[styles.confirmText, { fontSize: typography.body.small.size }]}>
            {removing ? 'Deleting…' : 'Delete'}
          </Text>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity
          onPress={() => setConfirming(true)}
          style={[styles.icon, { width: cz(40), height: cz(40) }]}
          accessibilityRole="button"
          accessibilityLabel={`Delete ${station.name}`}
        >
          <Trash2 size={cz(18)} color={colors.semantic.error} />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm + spacing.xs,
    gap: spacing.xs,
  },
  text: {
    flex: 1,
    marginRight: spacing.sm,
  },
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.full,
  },
  confirm: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
  },
  confirmText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
