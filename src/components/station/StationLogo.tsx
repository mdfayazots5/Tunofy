import React from 'react';
import { Image, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { coverPaletteFor } from '../../utils/stationArt';
import { StationCover } from './StationCover';

interface StationLogoProps {
  /** Logo URL. Empty when the station has none. */
  uri: string;
  /** Station name; it decides the generated cover shown when there is no usable logo. */
  name: string;
  /** Size and corner radius of the logo box. */
  style?: StyleProp<ViewStyle>;
  /** Side of the box in points. Under 80, a cover shows a monogram instead of a title. */
  size?: number;
  /** Let the generated cover move (the station is playing). */
  live?: boolean;
}

/**
 * A station logo that never shows a broken image: many real stations have no logo, or a
 * dead link, so this falls back to the station's own generated cover (`StationCover`), which
 * is worked out from its name. Behind a real logo sits the station's palette, so a
 * transparent logo is never a blank white tile.
 */
export const StationLogo: React.FC<StationLogoProps> = ({
  uri,
  name,
  style,
  size,
  live = false,
}) => {
  const [failedUri, setFailedUri] = React.useState<string | null>(null);
  const showImage = uri !== '' && failedUri !== uri;
  const palette = React.useMemo(() => coverPaletteFor(name), [name]);

  return (
    <View style={[styles.box, style]}>
      {showImage ? (
        <>
          <LinearGradient colors={[palette.from, palette.to]} style={StyleSheet.absoluteFill} />
          <Image
            source={{ uri }}
            style={styles.fill}
            resizeMode="cover"
            onError={() => setFailedUri(uri)}
          />
        </>
      ) : (
        <StationCover name={name} size={size} live={live} />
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
});
