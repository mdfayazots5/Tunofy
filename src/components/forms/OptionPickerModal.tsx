import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, Search, X } from 'lucide-react-native';
import { useTheme } from '@theme/ThemeProvider';
import { borderRadius, spacing } from '@theme/tokens';
import { PickerOption } from '../../types/profile';
import { ErrorState } from '../feedback/ErrorState';

interface OptionPickerModalProps {
  visible: boolean;
  title: string;
  options: PickerOption[];
  selectedId?: string;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onSelect: (option: PickerOption) => void;
  onClose: () => void;
  /** Lets the user keep what they typed in the search box when it is not in the list. */
  onCustom?: (text: string) => void;
  /** How a typed value is tidied before it is kept (shown in the row, so there is no surprise). */
  formatCustom?: (text: string) => string;
}

const CUSTOM_ID = '__typed__';
const keepAsTyped = (text: string) => text;

/** A full-screen, searchable list for picking one option out of many (countries, languages). */
export const OptionPickerModal: React.FC<OptionPickerModalProps> = ({
  visible,
  title,
  options,
  selectedId,
  loading,
  error,
  onRetry,
  onSelect,
  onClose,
  onCustom,
  formatCustom = keepAsTyped,
}) => {
  const { colors, typography, isDark, cz } = useTheme();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const typed = query.trim();
    const text = typed.toLowerCase();
    if (!text) return options;
    const matches = options.filter((option) => option.label.toLowerCase().includes(text));
    const exact = options.some((option) => option.label.toLowerCase() === text);
    return onCustom && !exact
      ? [
          { id: CUSTOM_ID, label: `Use “${formatCustom(typed)}”`, hint: 'Not in the list' },
          ...matches,
        ]
      : matches;
  }, [options, query, onCustom, formatCustom]);

  const close = () => {
    setQuery('');
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close} statusBarTranslucent>
      {/* A modal is its own window on Android and starts with white status-bar icons,
          invisible on the light theme. Match the theme instead. */}
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <View
        style={[
          styles.container,
          { backgroundColor: colors.surface.main, paddingTop: insets.top + spacing.sm },
        ]}
      >
        <View style={styles.header}>
          <Text
            style={[
              styles.title,
              { color: colors.text.primary, fontSize: typography.heading.medium.size },
            ]}
          >
            {title}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={close}
            hitSlop={12}
            accessibilityLabel="Close"
          >
            <X size={24} color={colors.text.primary} />
          </TouchableOpacity>
        </View>

        <View
          style={[
            styles.searchBox,
            {
              height: cz(48),
              backgroundColor: colors.surface.card,
              borderColor: colors.border.main,
            },
          ]}
        >
          <Search size={18} color={colors.text.muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={onCustom ? 'Search or type a new one' : 'Search'}
            accessibilityLabel="Search the list"
            placeholderTextColor={colors.text.muted}
            autoCorrect={false}
            style={[
              styles.searchInput,
              { color: colors.text.primary, fontSize: typography.body.large.size },
            ]}
          />
        </View>

        {loading ? (
          // Placeholder rows in the shape of the list, so a slow network shows a list on its
          // way instead of an empty sheet with a spinner.
          <View accessibilityLabel="Loading the list" accessibilityRole="progressbar">
            <View style={styles.loadingLine}>
              <ActivityIndicator size="small" color={colors.brand.primary} />
              <Text
                style={[
                  styles.loadingText,
                  { color: colors.text.secondary, fontSize: typography.body.medium.size },
                ]}
              >
                Loading the list…
              </Text>
            </View>
            {PLACEHOLDER_WIDTHS.map((width, index) => (
              <View key={index} style={[styles.row, { borderBottomColor: colors.border.subtle }]}>
                <View
                  style={[styles.placeholder, { width, backgroundColor: colors.surface.card }]}
                />
              </View>
            ))}
          </View>
        ) : error ? (
          <View style={styles.centered}>
            <ErrorState message={error} onRetry={onRetry} />
          </View>
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: insets.bottom + spacing.lg }}
            ListEmptyComponent={
              <Text style={[styles.empty, { color: colors.text.secondary }]}>
                Nothing matches &quot;{query.trim()}&quot;.
              </Text>
            }
            renderItem={({ item }) => {
              const selected = item.id === selectedId;
              return (
                <TouchableOpacity
                  accessibilityRole="button"
                  style={[styles.row, { borderBottomColor: colors.border.subtle }]}
                  onPress={() => {
                    if (item.id === CUSTOM_ID) onCustom?.(formatCustom(query.trim()));
                    else onSelect(item);
                    close();
                  }}
                >
                  <Text
                    style={[
                      styles.rowLabel,
                      {
                        color: selected ? colors.brand.primary : colors.text.primary,
                        fontSize: typography.body.large.size,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {item.label}
                  </Text>
                  {item.hint ? (
                    <Text style={{ color: colors.text.muted, fontSize: typography.caption.size }}>
                      {item.hint}
                    </Text>
                  ) : null}
                  {selected && (
                    <Check size={18} color={colors.brand.primary} style={styles.check} />
                  )}
                </TouchableOpacity>
              );
            }}
          />
        )}
      </View>
    </Modal>
  );
};

const PLACEHOLDER_WIDTHS = ['46%', '62%', '38%', '55%', '42%', '58%', '35%', '50%'] as const;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  title: {
    fontWeight: '600',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.lg,
    marginVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    marginLeft: spacing.sm,
    paddingVertical: 0,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowLabel: {
    flex: 1,
    marginRight: spacing.sm,
  },
  check: {
    marginLeft: spacing.sm,
  },
  loadingLine: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  loadingText: {
    marginLeft: spacing.sm,
  },
  placeholder: {
    height: 16,
    borderRadius: 8,
  },
  empty: {
    textAlign: 'center',
    padding: spacing.xl,
  },
});
