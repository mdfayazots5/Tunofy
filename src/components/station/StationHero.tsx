import React from 'react';
import { View, Image, StyleSheet, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../theme/ThemeProvider';
import { StationLogo } from './StationLogo';
import { StationCover } from './StationCover';

interface StationHeroProps {
  logo: string;
  name: string;
  /** Height of the status bar: the artwork runs behind it and the header buttons. */
  topInset?: number;
  /** The station is playing: a generated backdrop and cover move. */
  live?: boolean;
}

/**
 * The top of the station page: the logo blurred as a backdrop with the sharp logo over it, or
 * for a station with no logo its own generated design (owner, 2026-12-18).
 */
export const StationHero: React.FC<StationHeroProps> = ({
  logo,
  name,
  topInset = 0,
  live = false,
}) => {
  const { colors, spacing } = useTheme();
  const { width } = useWindowDimensions();
  const [backdropFailed, setBackdropFailed] = React.useState(false);
  const height = HERO_HEIGHT + topInset;
  const hasPhoto = logo !== '' && !backdropFailed;

  return (
    <View style={[styles.container, { height }]}>
      <StationCover
        name={name}
        variant="backdrop"
        aspect={width / height}
        live={live && !hasPhoto}
      />
      {hasPhoto && (
        <Image
          source={{ uri: logo }}
          style={styles.banner}
          resizeMode="cover"
          blurRadius={30}
          onError={() => setBackdropFailed(true)}
        />
      )}
      <LinearGradient colors={['transparent', colors.surface.main]} style={styles.overlay} />
      <View
        style={[
          styles.logoContainer,
          { backgroundColor: colors.surface.card, bottom: -spacing.md },
        ]}
      >
        <StationLogo uri={logo} name={name} style={styles.logo} size={LOGO_SIZE} live={live} />
      </View>
    </View>
  );
};

/** Artwork below the status bar. Short on purpose: the station name should be near the top. */
const HERO_HEIGHT = 150;
/** The sharp logo: its 104-point frame less 8 points of padding on each side. */
const LOGO_SIZE = 88;

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  banner: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 120,
  },
  logoContainer: {
    position: 'absolute',
    alignSelf: 'center',
    width: 104,
    height: 104,
    borderRadius: 24,
    padding: 8,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  logo: {
    width: '100%',
    height: '100%',
    borderRadius: 16,
  },
});
