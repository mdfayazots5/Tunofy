import React from 'react';
import { View, StyleSheet } from 'react-native';
import { StationLogo } from '../station/StationLogo';

const RADIUS = 24;

interface PlayerArtworkProps {
  logo: string;
  name: string;
  /** Side of the square, worked out by the player from the space it has. */
  size: number;
  /** The station is playing: a logo-less cover moves. */
  live?: boolean;
}

/**
 * The station picture in the full player. The player is always dark, so the artwork fills
 * its square edge to edge with a soft shadow, instead of sitting in a theme-coloured card
 * (which drew a thick white frame around it in the light theme).
 */
export const PlayerArtwork: React.FC<PlayerArtworkProps> = ({ logo, name, size, live }) => (
  <View style={[styles.shadow, { width: size, height: size }]}>
    <StationLogo uri={logo} name={name} style={styles.artwork} size={size} live={live} />
  </View>
);

const styles = StyleSheet.create({
  shadow: {
    borderRadius: RADIUS,
    backgroundColor: '#1A1A24',
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 15,
  },
  artwork: {
    width: '100%',
    height: '100%',
    borderRadius: RADIUS,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
  },
});
