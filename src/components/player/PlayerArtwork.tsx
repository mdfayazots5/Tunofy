import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { StationLogo } from '../station/StationLogo';

const { width } = Dimensions.get('window');
const ARTWORK_SIZE = Math.min(width * 0.7, 320);

interface PlayerArtworkProps {
  logo: string;
  name: string;
}

export const PlayerArtwork: React.FC<PlayerArtworkProps> = ({ logo, name }) => {
  const { colors, spacing } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.surface.card, padding: spacing.md }]}>
      <StationLogo uri={logo} name={name} style={styles.artwork} letterSize={96} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: ARTWORK_SIZE,
    height: ARTWORK_SIZE,
    borderRadius: 24,
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  artwork: {
    width: '100%',
    height: '100%',
    borderRadius: 16,
  },
});
