import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { borderRadius, spacing } from '@theme/tokens';

interface CategoryTileProps {
  label: string;
  /** Tile colour. */
  color: string;
  Icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  onPress: () => void;
}

/** A bold coloured tile for one way of browsing: a genre, languages, countries, HD… */
export const CategoryTile: React.FC<CategoryTileProps> = ({ label, color, Icon, onPress }) => (
  <TouchableOpacity
    style={[styles.tile, { backgroundColor: color }]}
    onPress={onPress}
    activeOpacity={0.85}
    accessibilityRole="button"
    accessibilityLabel={`Browse ${label}`}
  >
    <LinearGradient
      colors={['rgba(255,255,255,0.18)', 'rgba(0,0,0,0.22)']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={StyleSheet.absoluteFill}
    />
    <Text style={styles.label} numberOfLines={2}>
      {label}
    </Text>
    <View style={styles.icon}>
      <Icon size={58} color="rgba(255,255,255,0.9)" strokeWidth={1.6} />
    </View>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    height: 100,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    padding: spacing.md,
  },
  label: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
    maxWidth: '70%',
  },
  icon: {
    position: 'absolute',
    right: -8,
    bottom: -8,
    transform: [{ rotate: '22deg' }],
  },
});
