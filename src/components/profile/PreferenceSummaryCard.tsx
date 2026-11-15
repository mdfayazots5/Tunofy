import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing, borderRadius, shadows } from '../../theme/tokens';
import { UserProfile } from '../../types/profile';
import { genreLabel, titleCase } from '../../constants/catalog';

interface PreferenceSummaryCardProps {
  profile: UserProfile | null;
}

export const PreferenceSummaryCard: React.FC<PreferenceSummaryCardProps> = ({ profile }) => {
  const { colors, typography } = useTheme();

  if (!profile) return null;

  return (
    <View style={[styles.container, { backgroundColor: colors.surface.card }]}>
      <View style={styles.row}>
        <View style={styles.item}>
          <Text style={[styles.label, { color: colors.text.muted, fontSize: typography.body.small.size }]}>
            Language
          </Text>
          <Text style={[styles.value, { color: colors.text.primary, fontSize: typography.body.medium.size }]}>
            {titleCase(profile.language)}
          </Text>
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border.subtle }]} />
        <View style={styles.item}>
          <Text style={[styles.label, { color: colors.text.muted, fontSize: typography.body.small.size }]}>
            Country
          </Text>
          <Text style={[styles.value, { color: colors.text.primary, fontSize: typography.body.medium.size }]}>
            {profile.countryName}
          </Text>
        </View>
      </View>
      
      <View style={[styles.horizontalDivider, { backgroundColor: colors.border.subtle }]} />
      
      <View style={styles.genresContainer}>
        <Text style={[styles.label, { color: colors.text.muted, fontSize: typography.body.small.size, marginBottom: spacing.xs }]}>
          Favorite Genres
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.genresScroll}>
          {profile.favoriteGenres.length === 0 && (
            <Text style={{ color: colors.text.secondary, fontSize: typography.body.small.size }}>
              None chosen yet
            </Text>
          )}
          {profile.favoriteGenres.map((genre) => (
            <View key={genre} style={[styles.genreChip, { backgroundColor: colors.brand.primary + '15' }]}>
              <Text style={[styles.genreText, { color: colors.brand.primary, fontSize: typography.body.small.size }]}>
                {genreLabel(genre)}
              </Text>
            </View>
          ))}
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginHorizontal: spacing.xl,
    marginBottom: spacing.xl,
    ...shadows.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  item: {
    flex: 1,
    alignItems: 'center',
  },
  divider: {
    width: 1,
    height: 30,
  },
  horizontalDivider: {
    height: 1,
    width: '100%',
    marginVertical: spacing.md,
  },
  label: {
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  value: {
    fontWeight: '700',
  },
  genresContainer: {
    width: '100%',
  },
  genresScroll: {
    gap: spacing.xs,
  },
  genreChip: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
  },
  genreText: {
    fontWeight: '600',
  },
});
