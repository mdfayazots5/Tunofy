import React from 'react';
import { Image, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { artworkTemplateFor } from '../../constants/artworkTemplates';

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
 * dead link, so this falls back to one of 100 bundled artworks, chosen by the station's
 * name. The lock screen and notification panel use the same artwork (`services/artwork.ts`),
 * so a station looks the same everywhere.
 */
export const StationLogo: React.FC<StationLogoProps> = ({ uri, name, style, letterSize = 20 }) => {
  const [failedUri, setFailedUri] = React.useState<string | null>(null);
  const showImage = uri !== '' && failedUri !== uri;

  return (
    <View style={[styles.box, style]}>
      {showImage ? (
        <>
          {/* The template sits behind the logo, so a transparent or empty logo image
              shows the station's artwork instead of a blank white tile. */}
          <Image
            source={artworkTemplateFor(name)}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
          <Image
            source={{ uri }}
            style={styles.fill}
            resizeMode="cover"
            onError={() => setFailedUri(uri)}
          />
        </>
      ) : (
        <View style={[styles.fill, styles.center]}>
          <Image
            source={artworkTemplateFor(name)}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
          <Text style={[styles.letter, { fontSize: letterSize }]}>
            {name.trim().charAt(0).toUpperCase() || '?'}
          </Text>
        </View>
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
  letter: {
    color: '#FFFFFF',
    fontWeight: '800',
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
});
