import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@theme/ThemeProvider';
import { spacing, borderRadius, shadows } from '@theme/tokens';
import { Banner } from '../../types/home';
import { StationLogo } from './StationLogo';

interface FeaturedCardProps {
  banner: Banner;
  onPress?: (banner: Banner) => void;
}

/**
 * A wide card for a featured station. Station logos are small, so the logo is used twice:
 * blurred as the backdrop and sharp in the corner.
 */
export const FeaturedCard: React.FC<FeaturedCardProps> = ({ banner, onPress }) => {
  const { colors, typography, sz } = useTheme();
  const [backdropFailed, setBackdropFailed] = React.useState(false);

  return (
    <TouchableOpacity
      style={[styles.container, { minHeight: sz(168), backgroundColor: colors.brand.primary }]}
      onPress={() => onPress?.(banner)}
      activeOpacity={0.9}
      accessibilityRole="button"
      accessibilityLabel={banner.title}
    >
      {banner.imageUrl !== '' && !backdropFailed && (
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
      <LinearGradient colors={['rgba(0,0,0,0.15)', 'rgba(0,0,0,0.85)']} style={styles.gradient}>
        <StationLogo
          uri={banner.imageUrl}
          name={banner.title}
          style={[styles.logo, { width: sz(52), height: sz(52) }]}
          letterSize={sz(24)}
        />
        <View>
          <View style={[styles.badge, { backgroundColor: colors.brand.primary }]}>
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
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
    marginBottom: spacing.xs,
  },
  badgeText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  title: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    color: 'rgba(255,255,255,0.85)',
  },
});
