import React from 'react';
import { StyleSheet } from 'react-native';
import { StationLogo } from '../station/StationLogo';

interface MiniPlayerArtworkProps {
  logo: string;
  name: string;
}

export const MiniPlayerArtwork: React.FC<MiniPlayerArtworkProps> = ({ logo, name }) => (
  <StationLogo uri={logo} name={name} style={styles.container} letterSize={18} />
);

const styles = StyleSheet.create({
  container: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
});
