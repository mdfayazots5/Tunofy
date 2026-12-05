import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeProvider';
import { spacing, borderRadius } from '@theme/tokens';
import { Station } from '../../types/home';
import { StationLogo } from './StationLogo';
import { HDBadge } from './HDBadge';

interface CompactListRowProps {
  station: Station;
  onPress?: (station: Station) => void;
}

export const CompactListRow: React.FC<CompactListRowProps> = ({
  station,
  onPress,
}) => {
  const { colors, typography, sz } = useTheme();

  return (
    <TouchableOpacity
      style={[styles.container, { borderBottomColor: colors.border.main }]}
      onPress={() => onPress?.(station)}
      activeOpacity={0.7}
    >
      <StationLogo
        uri={station.logo}
        name={station.name}
        style={[styles.logo, { width: sz(44), height: sz(44) }]}
      />
      <View style={styles.content}>
        <Text
          style={[styles.name, { color: colors.text.primary, fontSize: typography.body.medium.size }]}
          numberOfLines={1}
        >
          {station.name}
        </Text>
        <Text
          style={[styles.genre, { color: colors.text.secondary, fontSize: typography.caption.size }]}
          numberOfLines={1}
        >
          {station.genre}
        </Text>
      </View>
      <HDBadge station={station} style={styles.hdBadge} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
  },
  logo: {
    borderRadius: borderRadius.sm,
    marginRight: spacing.md,
  },
  content: {
    flex: 1,
  },
  hdBadge: {
    alignSelf: 'center',
    marginLeft: spacing.sm,
  },
  name: {
    fontWeight: '600',
    marginBottom: 2,
  },
  genre: {
    opacity: 0.8,
  },
});
