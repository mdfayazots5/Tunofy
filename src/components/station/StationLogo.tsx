import React from 'react';
import { Image, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { logoDesignFor } from '../../constants/logoDesigns';

interface StationLogoProps {
  /** Logo URL. Empty when the station has none. */
  uri: string;
  /** Station name; it picks the artwork shown when there is no usable logo. */
  name: string;
  /** Size and corner radius of the logo box. */
  style?: StyleProp<ViewStyle>;
  /** Size of the fallback letter. */
  letterSize?: number;
}

/**
 * A station logo that never shows a broken image: many real stations have no logo, or a
 * dead link, so this falls back to one of twenty drawn artworks, chosen by the station's
 * name so a station always looks the same.
 */
export const StationLogo: React.FC<StationLogoProps> = ({ uri, name, style, letterSize = 20 }) => {
  const [failedUri, setFailedUri] = React.useState<string | null>(null);
  const showImage = uri !== '' && failedUri !== uri;
  const design = logoDesignFor(name);
  const { Icon } = design;

  return (
    <View style={[styles.box, style]}>
      {showImage ? (
        <Image
          source={{ uri }}
          style={styles.fill}
          resizeMode="cover"
          onError={() => setFailedUri(uri)}
        />
      ) : (
        <LinearGradient
          colors={design.colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.fill, styles.center]}
        >
          <View style={styles.symbol}>
            <Icon size={letterSize * 2.6} color="rgba(255,255,255,0.22)" strokeWidth={1.6} />
          </View>
          <Text style={[styles.letter, { fontSize: letterSize }]}>
            {name.trim().charAt(0).toUpperCase() || '?'}
          </Text>
        </LinearGradient>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  box: {
    overflow: 'hidden',
  },
  fill: {
    width: '100%',
    height: '100%',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  symbol: {
    position: 'absolute',
    right: '-12%',
    bottom: '-12%',
  },
  letter: {
    color: '#FFFFFF',
    fontWeight: '800',
    textShadowColor: 'rgba(0,0,0,0.25)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
});
