import React from 'react';
import { Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeProvider';
import { spacing, borderRadius } from '@theme/tokens';
import { Search } from 'lucide-react-native';
import { GlassSurface } from '../common/GlassSurface';

interface SearchShortcutProps {
  onPress?: () => void;
}

export const SearchShortcut: React.FC<SearchShortcutProps> = ({ onPress }) => {
  const { colors, typography } = useTheme();

  return (
    <GlassSurface style={styles.glass} radius={borderRadius.lg} intensity={38}>
      <TouchableOpacity
        style={[styles.container, { borderColor: colors.border.main }]}
        onPress={onPress}
        activeOpacity={0.8}
      >
        <Search size={20} color={colors.text.secondary} />
        <Text style={[styles.placeholder, { color: colors.text.secondary, fontSize: typography.body.medium.size }]}>
          Search for stations, genres, or countries...
        </Text>
      </TouchableOpacity>
    </GlassSurface>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.lg,
  },
  glass: { marginTop: spacing.xs, marginBottom: spacing.sm, marginHorizontal: spacing.lg },
  placeholder: {
    marginLeft: spacing.sm,
    flex: 1,
  },
});
