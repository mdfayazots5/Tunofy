import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, LayoutChangeEvent } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@theme/ThemeProvider';
import { spacing, borderRadius, shadows, onDark } from '@theme/tokens';
import { Banner } from '../../types/home';
import { StationLogo } from './StationLogo';
import { StationCover } from './StationCover';

interface FeaturedCardProps {
  banner: Banner;
  onPress?: (banner: Banner) => void;
  /** This slide is the one on screen: a generated backdrop moves. */
  active?: boolean;
}

/**
 * A wide card for a featured station. With a real logo, the logo is used twice: blurred as
 * the backdrop and sharp in the corner. Without one, the station's own generated design
 * fills the whole banner (owner, 2026-12-18) instead of one purple for every station, and
 * moves while the slide is showing.
 */
export const FeaturedCard: React.FC<FeaturedCardProps> = ({ banner, onPress, active = false }) => {
  const { typography, sz } = useTheme();
  const [backdropFailed, setBackdropFailed] = React.useState(false);
  // The banner's own shape picks the canvas the design is laid out on (about 2:1 on a phone).
  const [aspect, setAspect] = React.useState(2.1);
  const hasPhoto = banner.imageUrl !== '' && !backdropFailed;

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0) setAspect(Math.round((width / height) * 20) / 20);
  };

  return (
    <TouchableOpacity
      style={[styles.container, { minHeight: sz(168) }]}
      onPress={() => onPress?.(banner)}
      onLayout={onLayout}
      activeOpacity={0.9}
      accessibilityRole="button"
      accessibilityLabel={banner.title}
    >
      <StationCover
        name={banner.title}
        variant="backdrop"
        aspect={aspect}
        live={active && !hasPhoto}
      />
      {hasPhoto && (
        <Image
          source={{ uri: banner.imageUrl }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          blurRadius={24}
          onError={() => setBackdropFailed(true)}
        />
      )}
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(255,255,255,0.24)', 'rgba(255,255,255,0.04)', 'transparent']}
        locations={[0, 0.18, 0.48]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gloss}
      />
      <LinearGradient
        colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.7)']}
        locations={[0.3, 1]}
        style={styles.gradient}
      >
        <StationLogo
          uri={banner.imageUrl}
          name={banner.title}
          style={[styles.logo, { width: sz(52), height: sz(52) }]}
          size={sz(52)}
        />
        <View>
          <View style={styles.badge}>
            <Text
              style={[styles.badgeText, { fontSize: typography.caption.size }]}
              numberOfLines={1}
            >
              {banner.genre}
            </Text>
          </View>
          <Text style={[styles.title, { fontSize: typography.h3.size }]} numberOfLines={1}>
            {banner.title}
          </Text>
          <Text
            style={[styles.subtitle, { fontSize: typography.body.medium.size }]}
            numberOfLines={1}
          >
            {banner.subtitle}
          </Text>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    backgroundColor: onDark.sheet,
    ...shadows.md,
  },
  gradient: {
    flex: 1,
    justifyContent: 'space-between',
    padding: spacing.md,
  },
  gloss: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '65%',
  },
  logo: {
    borderRadius: borderRadius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: onDark.textFaint,
  },
  // Glass, not a fixed purple: it sits on any station's colours.
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
    marginBottom: spacing.xs,
    backgroundColor: onDark.fillStrong,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: onDark.textFaint,
  },
  badgeText: {
    color: onDark.text,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  title: {
    color: onDark.text,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    color: 'rgba(255,255,255,0.85)',
  },
});
