import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import {
  APP_SIZES,
  APP_SIZE_LABEL,
  AppSize,
  borderRadius,
  shadows,
  spacing,
  typography as baseTypography,
} from '../../theme/tokens';

interface TextSizePickerProps {
  value: AppSize;
  onChange: (size: AppSize) => void;
}

/** The sample letter for each step, from the base (unscaled) type sizes. */
const LETTER_SIZE: Record<AppSize, number> = {
  mini: baseTypography.size.xs,
  small: baseTypography.size.sm,
  default: baseTypography.size.md + 2,
  large: baseTypography.size.lg + 2,
  xlarge: baseTypography.size.xl + 2,
};

const SHORT_LABEL: Record<AppSize, string> = {
  mini: 'Mini',
  small: 'Small',
  default: 'Default',
  large: 'Large',
  xlarge: 'X-Large',
};

/**
 * Text size steps shown as a growing letter "A" (owner, 2026-12-17). The picker itself is
 * drawn at the base sizes on purpose: it must stay readable and untruncated at every step,
 * including the largest one, which is when people most need to reach it.
 */
export const TextSizePicker: React.FC<TextSizePickerProps> = ({ value, onChange }) => {
  const { colors } = useTheme();

  return (
    <View
      style={[styles.row, { backgroundColor: colors.surface.main }]}
      accessibilityRole="radiogroup"
      accessibilityLabel="Text size"
    >
      {APP_SIZES.map((size) => {
        const selected = size === value;
        const tint = selected ? '#FFFFFF' : colors.text.primary;
        return (
          <TouchableOpacity
            key={size}
            style={[
              styles.option,
              selected && [styles.selected, { backgroundColor: colors.brand.primary }],
            ]}
            onPress={() => onChange(size)}
            activeOpacity={0.8}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={`Text size ${APP_SIZE_LABEL[size]}`}
          >
            <View style={styles.letterBox}>
              <Text
                allowFontScaling={false}
                style={[styles.letter, { color: tint, fontSize: LETTER_SIZE[size] }]}
              >
                A
              </Text>
            </View>
            <Text
              allowFontScaling={false}
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[
                styles.label,
                {
                  color: selected ? '#FFFFFF' : colors.text.secondary,
                  // One point under the caption size, so five labels fit a 320-point phone.
                  fontSize: baseTypography.caption.size - 1,
                },
              ]}
            >
              {SHORT_LABEL[size]}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    // Reaches a little into the card's side padding, so five steps fit a 320-point phone.
    marginHorizontal: -spacing.sm,
    borderRadius: borderRadius.md,
    padding: 3,
    gap: 2,
  },
  option: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  selected: {
    ...shadows.sm,
  },
  letterBox: {
    height: 32,
    justifyContent: 'flex-end',
  },
  letter: {
    fontWeight: '700',
  },
  label: {
    marginTop: 2,
    fontWeight: '600',
  },
});
