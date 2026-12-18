import React from 'react';
import { StyleSheet } from 'react-native';
import { StationLogo } from '../station/StationLogo';
import { useTheme } from '../../theme/ThemeProvider';

interface MiniPlayerArtworkProps {
  logo: string;
  name: string;
}

/** Follows the Text size setting with the rest of the mini player. */
export const MiniPlayerArtwork: React.FC<MiniPlayerArtworkProps> = ({ logo, name }) => {
  const { cz } = useTheme();
  const side = cz(40);
  return (
    <StationLogo
      uri={logo}
      name={name}
      style={[styles.container, { width: side, height: side, borderRadius: side / 2 }]}
      letterSize={cz(18)}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
});
