import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { ChevronDown } from 'lucide-react-native';
import { useTheme } from '@theme/ThemeProvider';
import { borderRadius, spacing } from '@theme/tokens';

interface SelectFieldProps {
  label: string;
  /** The chosen value; empty shows the placeholder. */
  value: string;
  placeholder: string;
  onPress: () => void;
  error?: string;
  containerStyle?: ViewStyle;
}

/** A dropdown that looks like `InputField` and opens a list (`OptionPickerModal`). */
export const SelectField: React.FC<SelectFieldProps> = ({
  label,
  value,
  placeholder,
  onPress,
  error,
  containerStyle,
}) => {
  const { colors, typography, cz } = useTheme();

  return (
    <View style={[styles.container, containerStyle]}>
      <Text
        style={[
          styles.label,
          {
            color: colors.text.secondary,
            fontSize: typography.body.medium.size,
            fontWeight: typography.body.medium.weight as any,
          },
        ]}
      >
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value || 'not chosen'}`}
        accessibilityHint="Opens a list to choose from"
        onPress={onPress}
        style={({ pressed }) => [
          styles.field,
          {
            height: cz(48),
            backgroundColor: colors.surface.card,
            borderColor: error ? colors.semantic.error : colors.border.main,
            opacity: pressed ? 0.7 : 1,
          },
        ]}
      >
        <Text
          numberOfLines={1}
          style={[
            styles.value,
            {
              color: value ? colors.text.primary : colors.text.muted,
              fontSize: typography.body.large.size,
            },
          ]}
        >
          {value || placeholder}
        </Text>
        <ChevronDown size={cz(18)} color={colors.text.muted} />
      </Pressable>
      {error && (
        <Text
          style={[
            styles.error,
            {
              color: colors.semantic.error,
              fontSize: typography.caption.size,
              fontWeight: typography.caption.weight as any,
            },
          ]}
        >
          {error}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
  },
  label: {
    marginBottom: spacing.xs,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingLeft: spacing.sm,
    paddingRight: spacing.md,
    gap: spacing.xs,
  },
  value: {
    flex: 1,
  },
  error: {
    marginTop: spacing.xs,
  },
});
