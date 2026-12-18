import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { borderRadius, spacing } from '@theme/tokens';
import { useTheme } from '@theme/ThemeProvider';
import { useScaledStyles } from '../../hooks/useScaledStyles';
import { fitFontSize } from '../../utils/textFit';

const LABEL_SIZE = 17;
/** Below this the label is too small to read at a glance; long words then wrap. */
const MIN_LABEL_SIZE = 13;

interface CategoryTileProps {
  label: string;
  /** Tile colour. */
  color: string;
  Icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  onPress: () => void;
}

/** A bold coloured tile for one way of browsing: a genre, languages, countries, HD… */
export const CategoryTile: React.FC<CategoryTileProps> = ({ label, color, Icon, onPress }) => {
  const styles = useScaledStyles(baseStyles);
  const { scale, cz } = useTheme();
  const [labelWidth, setLabelWidth] = useState(0);
  // The tile has a fixed size: at large text sizes or on narrow phones, a long word
  // ("Languages") shrinks to fit instead of breaking in the middle.
  const fontSize = fitFontSize(label, labelWidth, Math.round(LABEL_SIZE * scale), MIN_LABEL_SIZE);
  return (
    <TouchableOpacity
      style={[styles.tile, { backgroundColor: color, height: cz(100) }]}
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
      <Text
        style={[styles.label, { fontSize, lineHeight: Math.round(fontSize * 1.2) }]}
        numberOfLines={2}
        onLayout={(event) => setLabelWidth(event.nativeEvent.layout.width)}
      >
        {label}
      </Text>
      <View style={styles.icon}>
        <Icon size={cz(58)} color="rgba(255,255,255,0.9)" strokeWidth={1.6} />
      </View>
    </TouchableOpacity>
  );
};

const baseStyles = StyleSheet.create({
  tile: {
    flex: 1,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    padding: spacing.md,
  },
  label: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  icon: {
    position: 'absolute',
    right: -8,
    bottom: -8,
    transform: [{ rotate: '22deg' }],
  },
});
