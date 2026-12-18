import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeProvider';
import { spacing } from '@theme/tokens';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { User } from 'lucide-react-native';
import { GlassSurface } from '../common/GlassSurface';
import { HEADER_HEIGHT } from '../../constants/layout';

interface AppHeaderProps {
  title?: string;
  leftAction?: React.ReactNode;
  rightAction?: React.ReactNode;
  containerStyle?: ViewStyle;
  titleStyle?: TextStyle;
  /** No glass behind the header: only its buttons float over the content. */
  transparent?: boolean;
  showAvatar?: boolean;
  onAvatarPress?: () => void;
}

/**
 * The glass header. It floats over the screen (see `GlassScreen`), so content scrolls
 * behind it; screens pad their scroll views with `useChromeInsets().top`.
 */
export const AppHeader: React.FC<AppHeaderProps> = ({
  title,
  leftAction,
  rightAction,
  containerStyle,
  titleStyle,
  transparent,
  showAvatar,
  onAvatarPress,
}) => {
  const { colors, typography, cz } = useTheme();
  const insets = useSafeAreaInsets();
  // Follows the Text size setting; `useChromeInsets().top` uses the same height.
  const avatarSide = cz(36);

  const content = (
    <View style={[styles.content, { height: cz(HEADER_HEIGHT) }]}>
      <View style={styles.leftContainer}>
        {leftAction}
        {title ? (
          <Text
            style={[
              styles.title,
              {
                color: colors.text.primary,
                fontSize: typography.heading.medium.size,
                fontWeight: typography.heading.medium.weight,
                marginLeft: leftAction ? spacing.sm : 0,
              },
              titleStyle,
            ]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {title}
          </Text>
        ) : null}
      </View>
      <View style={styles.rightContainer}>
        {rightAction}
        {showAvatar && (
          <TouchableOpacity
            onPress={onAvatarPress}
            style={[
              styles.avatarContainer,
              {
                backgroundColor: colors.surface.card,
                width: avatarSide,
                height: avatarSide,
                borderRadius: avatarSide / 2,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Open profile"
          >
            <User size={cz(20)} color={colors.text.secondary} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  const frame = [styles.container, { paddingTop: insets.top }, containerStyle];

  if (transparent) {
    return (
      <View style={frame} pointerEvents="box-none">
        {content}
      </View>
    );
  }

  return (
    <GlassSurface
      style={[frame, styles.glass, { borderBottomColor: colors.border.main + '80' }]}
      radius={0}
      intensity={60}
    >
      {content}
    </GlassSurface>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    paddingHorizontal: spacing.lg,
  },
  glass: {
    borderWidth: 0,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  leftContainer: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
  },
  rightContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    marginLeft: spacing.sm,
  },
  title: {
    flexShrink: 1,
    minWidth: 0,
  },
  avatarContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: spacing.sm,
    overflow: 'hidden',
  },
});
