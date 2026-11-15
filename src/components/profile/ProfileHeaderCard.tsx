import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Pencil } from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing, shadows } from '../../theme/tokens';
import { UserProfile } from '../../types/profile';

interface ProfileHeaderCardProps {
  profile: UserProfile | null;
  onPress?: () => void;
}

/** The user's name with an initial avatar. Tapping it opens "Your details". */
export const ProfileHeaderCard: React.FC<ProfileHeaderCardProps> = ({ profile, onPress }) => {
  const { colors, typography } = useTheme();

  if (!profile) return null;

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[styles.avatar, { backgroundColor: colors.brand.primary }]}
        onPress={onPress}
        activeOpacity={0.8}
        accessibilityLabel="Edit your details"
      >
        <Text style={styles.initial}>{profile.name.charAt(0).toUpperCase()}</Text>
        <View style={[styles.editBadge, { backgroundColor: colors.surface.card }]}>
          <Pencil size={14} color={colors.brand.primary} />
        </View>
      </TouchableOpacity>
      <Text
        style={[styles.name, { color: colors.text.primary, fontSize: typography.heading.h3.size }]}
        numberOfLines={1}
      >
        {profile.name}
      </Text>
      <Text style={{ color: colors.text.muted, fontSize: typography.body.small.size }}>
        Saved on this phone only
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
    ...shadows.sm,
  },
  initial: {
    color: '#FFF',
    fontSize: 34,
    fontWeight: '700',
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.sm,
  },
  name: {
    fontWeight: '700',
    marginBottom: 4,
  },
});
