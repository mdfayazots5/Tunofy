import React from 'react';
import { Image, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@theme/ThemeProvider';

interface StationLogoProps {
  /** Logo URL. Empty when the station has none. */
  uri: string;
  /** Station name; its first letter is shown when there is no usable logo. */
  name: string;
  /** Size and corner radius of the logo box. */
  style?: StyleProp<ViewStyle>;
  /** Size of the fallback letter. */
  letterSize?: number;
}

/**
 * A station logo that never shows a broken image: many real stations have no logo, or a
 * dead link, so this falls back to the station's first letter on the brand gradient.
 */
export const StationLogo: React.FC<StationLogoProps> = ({ uri, name, style, letterSize = 20 }) => {
  const { colors } = useTheme();
  const [failedUri, setFailedUri] = React.useState<string | null>(null);
  const showImage = uri !== '' && failedUri !== uri;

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
          colors={[colors.brand.primary, colors.brand.accent]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.fill, styles.center]}
        >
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
  letter: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
