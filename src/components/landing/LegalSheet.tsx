import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { borderRadius, spacing } from '../../theme/tokens';
import { LegalDocument } from '../../types/edgeStates';
import { LegalDocumentSection } from '../common/LegalDocumentSection';

interface LegalSheetProps {
  document: LegalDocument | null;
  onClose: () => void;
}

/**
 * The Privacy Policy or Terms, read from the landing page before the app is opened (their
 * screens live inside the app, which needs the details form first). Same text as those screens.
 */
export const LegalSheet: React.FC<LegalSheetProps> = ({ document, onClose }) => {
  const { colors, typography } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={document !== null} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.screen, { backgroundColor: colors.surface.overlay }]}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface.card,
              marginTop: insets.top + spacing.xl,
              marginBottom: insets.bottom + spacing.xl,
            },
          ]}
        >
          <View style={[styles.header, { borderBottomColor: colors.border.main }]}>
            <Text
              style={[styles.title, { color: colors.text.primary, fontSize: typography.h4.size }]}
            >
              {document?.title}
            </Text>
            <Pressable
              onPress={onClose}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <X size={22} color={colors.text.secondary} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.body}>
            <Text
              style={[
                styles.updated,
                { color: colors.text.muted, fontSize: typography.caption.size },
              ]}
            >
              Last updated: {document?.lastUpdated}
            </Text>
            {document?.sections.map((section) => (
              <LegalDocumentSection
                key={section.title}
                title={section.title}
                content={section.content}
              />
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  sheet: {
    width: '100%',
    maxWidth: 640,
    flexShrink: 1,
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: {
    fontWeight: '700',
  },
  body: {
    padding: spacing.lg,
  },
  updated: {
    marginBottom: spacing.lg,
  },
});
