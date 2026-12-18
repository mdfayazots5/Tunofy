import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeProvider';
import { spacing, borderRadius, shadows } from '@theme/tokens';
import { ExploreCountry } from '../../types/search';
import { ChevronRight } from 'lucide-react-native';
import { useScaledStyles } from '../../hooks/useScaledStyles';

interface CountryCardProps {
  country: ExploreCountry;
  onPress?: (country: ExploreCountry) => void;
  variant?: 'grid' | 'list';
  /** How many cards share a grid row (more on tablets and computers). */
  columns?: number;
}

export const CountryCard: React.FC<CountryCardProps> = ({
  country,
  onPress,
  variant = 'grid',
  columns = 2,
}) => {
  const styles = useScaledStyles(baseStyles);
  const { colors, typography, cz } = useTheme();

  // A grid card sits in a half-width cell, so a last card on its own keeps the same size
  // instead of stretching across the row.
  return (
    <View style={variant === 'grid' ? [CELL, { width: `${100 / columns}%` }] : undefined}>
      <TouchableOpacity
        accessibilityRole="button"
        style={[
          styles.container,
          variant === 'grid' ? styles.gridContainer : styles.listContainer,
          { backgroundColor: colors.surface.card, borderColor: colors.border.main },
        ]}
        onPress={() => onPress?.(country)}
        activeOpacity={0.7}
      >
        <View
          style={[styles.flagContainer, { width: cz(48), height: cz(48), borderRadius: cz(24) }]}
        >
          <Text style={styles.flag}>{country.flag}</Text>
        </View>
        <View style={styles.content}>
          <Text
            style={[
              styles.name,
              { color: colors.text.primary, fontSize: typography.body.large.size },
            ]}
          >
            {country.name}
          </Text>
          <Text
            style={[
              styles.subtitle,
              { color: colors.text.secondary, fontSize: typography.caption.size },
            ]}
          >
            {country.stationCount.toLocaleString()} stations
          </Text>
        </View>
        {variant === 'list' && <ChevronRight size={cz(20)} color={colors.text.secondary} />}
      </TouchableOpacity>
    </View>
  );
};

const CELL = { padding: spacing.xs } as const;

const baseStyles = StyleSheet.create({
  container: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    ...shadows.sm,
  },
  gridContainer: {
    flex: 1,
    padding: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  flagContainer: {
    backgroundColor: 'rgba(0,0,0,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  flag: {
    fontSize: 24,
  },
  content: {
    flex: 1,
  },
  name: {
    fontWeight: 'bold',
    marginBottom: 4,
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
    opacity: 0.8,
  },
});
