import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { WifiOff, AlertCircle, RefreshCw, Play } from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeProvider';

interface PlayerStatusStateProps {
  type: 'error' | 'no-internet' | 'needs-tap';
  message: string;
  onRetry: () => void;
}

/**
 * A stream problem shown inside the full player. The player is always dark, so the button
 * uses a translucent light fill rather than the theme's card colour (white in light theme).
 */
export const PlayerStatusState: React.FC<PlayerStatusStateProps> = ({ type, message, onRetry }) => {
  const { colors, spacing, typography } = useTheme();

  const Icon = type === 'no-internet' ? WifiOff : AlertCircle;
  // The browser blocked sound nobody tapped for: nothing is wrong, so a big Play button
  // stands in for the error.
  if (type === 'needs-tap') {
    return (
      <View style={[styles.container, { gap: spacing.sm, paddingHorizontal: spacing.xl }]}>
        <TouchableOpacity
          onPress={onRetry}
          accessibilityRole="button"
          accessibilityLabel="Tap to play"
          style={[
            styles.retryButton,
            { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
          ]}
        >
          <Play size={16} color="#FFF" fill="#FFF" style={{ marginRight: spacing.xs }} />
          <Text style={[styles.retryText, { fontSize: typography.size.sm }]}>Tap to play</Text>
        </TouchableOpacity>
        <Text style={[styles.message, { fontSize: typography.size.sm }]}>{message}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { gap: spacing.sm, paddingHorizontal: spacing.xl }]}>
      <Icon size={28} color={colors.error} />
      <Text style={[styles.message, { fontSize: typography.size.sm }]}>{message}</Text>
      <TouchableOpacity
        onPress={onRetry}
        accessibilityRole="button"
        accessibilityLabel="Try again"
        style={[
          styles.retryButton,
          { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, marginTop: spacing.xs },
        ]}
      >
        <RefreshCw size={16} color="#FFF" style={{ marginRight: spacing.xs }} />
        <Text style={[styles.retryText, { fontSize: typography.size.sm }]}>Try Again</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  message: {
    color: 'rgba(255,255,255,0.85)',
    fontWeight: '600',
    textAlign: 'center',
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  retryText: {
    color: '#FFF',
    fontWeight: '700',
  },
});
