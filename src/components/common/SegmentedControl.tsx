import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing, borderRadius, shadows } from '../../theme/tokens';

interface SegmentedControlProps<T extends string> {
  options: { id: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  /** Read by screen readers before each option, e.g. "App size". */
  accessibilityLabel?: string;
}

/** A row of options where exactly one is selected (Theme, App size). */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: SegmentedControlProps<T>) {
  const { colors, typography } = useTheme();

  return (
    <View
      style={[styles.container, { backgroundColor: colors.surface.card }]}
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
    >
      {options.map((option) => {
        const isActive = value === option.id;
        return (
          <TouchableOpacity
            key={option.id}
            style={[
              styles.option,
              isActive && [styles.activeOption, { backgroundColor: colors.brand.primary }],
            ]}
            onPress={() => onChange(option.id)}
            activeOpacity={0.8}
            accessibilityRole="radio"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={option.label}
          >
            <Text
              style={[
                styles.label,
                {
                  color: isActive ? '#FFF' : colors.text.secondary,
                  fontSize: typography.body.small.size,
                },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderRadius: borderRadius.md,
    padding: 4,
    ...shadows.sm,
  },
  option: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: 2,
    alignItems: 'center',
    borderRadius: borderRadius.sm,
  },
  activeOption: {
    ...shadows.sm,
  },
  label: {
    fontWeight: '600',
  },
});
