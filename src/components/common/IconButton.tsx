import React from 'react';
import {
  TouchableOpacity,
  StyleProp,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TouchableOpacityProps,
} from 'react-native';
import { useTheme } from '@theme/ThemeProvider';
import { borderRadius, spacing } from '@theme/tokens';
import { GlassSurface } from './GlassSurface';

interface IconButtonProps extends Omit<TouchableOpacityProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  icon: React.ReactNode;
  loading?: boolean;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'glass';
  size?: 'sm' | 'md' | 'lg';
}

export const IconButton: React.FC<IconButtonProps> = ({
  icon,
  loading,
  variant = 'glass',
  size = 'md',
  disabled,
  style,
  ...props
}) => {
  const { colors, cz } = useTheme();

  const getVariantStyles = (): ViewStyle => {
    switch (variant) {
      case 'primary':
        return { backgroundColor: colors.brand.primary };
      case 'secondary':
        return { backgroundColor: colors.brand.accent };
      case 'outline':
        return {
          backgroundColor: 'transparent',
          borderWidth: 1,
          borderColor: colors.brand.primary,
        };
      case 'ghost':
        return { backgroundColor: 'transparent' };
      case 'glass':
        return {
          backgroundColor: 'transparent',
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: colors.border.main,
        };
      default:
        return { backgroundColor: colors.brand.primary };
    }
  };

  const getSizeStyles = (): ViewStyle => {
    switch (size) {
      case 'sm':
        // 32 pt to look at; hitSlop below makes the finger target 44 pt.
        return { padding: spacing.xs, width: cz(32), height: cz(32) };
      case 'md':
        return { padding: spacing.sm, width: cz(44), height: cz(44) };
      case 'lg':
        return { padding: spacing.md, width: cz(56), height: cz(56) };
      default:
        return { padding: spacing.sm, width: cz(44), height: cz(44) };
    }
  };

  const variantStyles = getVariantStyles();
  const sizeStyles = getSizeStyles();
  const hitSlop = size === 'sm' ? 6 : undefined;

  if (variant === 'glass') {
    return (
      <GlassSurface
        style={[styles.glassContainer, sizeStyles, style]}
        radius={borderRadius.full}
        intensity={52}
      >
        <TouchableOpacity
          activeOpacity={0.7}
          disabled={disabled || loading}
          style={[styles.glassButton, disabled && { opacity: 0.5 }]}
          accessibilityRole="button"
          hitSlop={hitSlop}
          {...props}
        >
          {loading ? <ActivityIndicator color={colors.brand.primary} /> : icon}
        </TouchableOpacity>
      </GlassSurface>
    );
  }

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      disabled={disabled || loading}
      style={[
        styles.container,
        sizeStyles,
        variantStyles,
        disabled && { opacity: 0.5, backgroundColor: colors.surface.card },
        style,
      ]}
      accessibilityRole="button"
      hitSlop={hitSlop}
      {...props}
    >
      {loading ? <ActivityIndicator color={colors.text.inverse} /> : icon}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glassContainer: {
    padding: 0,
  },
  glassButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
