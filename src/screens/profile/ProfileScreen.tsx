import React, { useMemo } from 'react';
import { OFFERS_OFFLINE_FM } from '../../services/platform';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ChevronRight,
  FileText,
  Heart,
  History,
  Info,
  Music,
  Pencil,
  Radio,
  Settings,
  Shield,
  User,
} from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing, borderRadius, shadows, settingTints } from '../../theme/tokens';
import { AppHeader } from '../../components/layout/AppHeader';
import { BackButton } from '../../components/common/BackButton';
import { GlassScreen } from '../../components/layout/GlassScreen';
import { useChromeInsets } from '../../hooks/useChromeInsets';
import { useProfileStore } from '../../store/useProfileStore';
import { useFavoritesStore } from '../../store/useFavoritesStore';
import { useHistoryStore } from '../../store/useHistoryStore';
import { ProfileRoutes, TabRoutes } from '../../navigation/navigation.constants';
import { ABOUT_CONTENT } from '../../constants/staticContent';
import { flagEmoji, genreLabel, titleCase } from '../../constants/catalog';
import { useScaledStyles } from '../../hooks/useScaledStyles';
import { useDoubleTap } from '../../hooks/useDoubleTap';

type IconType = React.ComponentType<{ size?: number; color?: string }>;

interface MenuItem {
  label: string;
  hint: string;
  Icon: IconType;
  /** Colour of the icon tile. */
  tint: string;
  onPress: () => void;
}

/** The user's own corner: who they are, what they saved, and the app's settings. */
export const ProfileScreen: React.FC<any> = ({ navigation }) => {
  const styles = useScaledStyles(baseStyles);
  const { colors, typography, cz } = useTheme();
  const chrome = useChromeInsets();
  const profile = useProfileStore((state) => state.profile);
  const favoriteCount = useFavoritesStore((state) => state.favorites.length);
  const history = useHistoryStore((state) => state.history);

  // Real numbers from what is saved on this phone.
  const stationsPlayed = useMemo(
    () => new Set(history.map((entry) => entry.station.id)).size,
    [history],
  );

  const openEdit = () => navigation.navigate(ProfileRoutes.EDIT_PROFILE);
  // Hidden Admin (owner, 2026-12-18): a double tap on the profile card opens it; a single
  // tap still edits your details.
  const handleCardPress = useDoubleTap(openEdit, () => navigation.navigate(ProfileRoutes.ADMIN));

  const stats: { label: string; value: number; Icon: IconType; onPress: () => void }[] = [
    {
      label: 'Favorites',
      value: favoriteCount,
      Icon: Heart,
      onPress: () => navigation.navigate(TabRoutes.FAVORITES),
    },
    {
      label: 'Stations played',
      value: stationsPlayed,
      Icon: Radio,
      onPress: () => navigation.navigate(ProfileRoutes.RECENT_LISTENING),
    },
    {
      label: 'Genres',
      value: profile?.favoriteGenres.length ?? 0,
      Icon: Music,
      onPress: openEdit,
    },
  ];

  const groups: { title: string; items: MenuItem[] }[] = [
    {
      title: 'You',
      items: [
        {
          label: 'Your details',
          hint: 'Name, country, language, genres',
          Icon: User,
          tint: settingTints.details,
          onPress: openEdit,
        },
        {
          label: 'Listening history',
          hint: 'Stations you played',
          Icon: History,
          tint: settingTints.history,
          onPress: () => navigation.navigate(ProfileRoutes.RECENT_LISTENING),
        },
        {
          label: 'Settings',
          hint: 'Theme and app size',
          Icon: Settings,
          tint: settingTints.settings,
          onPress: () => navigation.navigate(ProfileRoutes.SETTINGS),
        },
        ...(OFFERS_OFFLINE_FM
          ? [
              {
                label: 'Offline FM',
                hint: 'FM radio without internet',
                Icon: Radio,
                tint: settingTints.offlineFm,
                onPress: () => navigation.navigate(ProfileRoutes.OFFLINE_FM),
              },
            ]
          : []),
      ],
    },
    {
      title: 'About',
      items: [
        {
          label: 'About Tunofy',
          hint: `Version ${ABOUT_CONTENT.version}`,
          Icon: Info,
          tint: settingTints.about,
          onPress: () => navigation.navigate(ProfileRoutes.ABOUT),
        },
        {
          label: 'Privacy Policy',
          hint: 'What stays on your device',
          Icon: Shield,
          tint: settingTints.privacy,
          onPress: () => navigation.navigate(ProfileRoutes.PRIVACY),
        },
        {
          label: 'Terms & Conditions',
          hint: 'Rules for using the app',
          Icon: FileText,
          tint: settingTints.terms,
          onPress: () => navigation.navigate(ProfileRoutes.TERMS),
        },
      ],
    },
  ];

  return (
    <GlassScreen header={<AppHeader title="Profile" leftAction={<BackButton />} />}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: chrome.top + spacing.md,
          paddingBottom: chrome.bottom,
          paddingHorizontal: spacing.lg,
        }}
        showsVerticalScrollIndicator={false}
      >
        {profile && (
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={handleCardPress}
            accessibilityRole="button"
            accessibilityLabel="Edit your details"
          >
            <LinearGradient
              colors={[colors.brand.primary, '#8F5BD8', colors.brand.accent]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.hero}
            >
              <View style={styles.heroTop}>
                <View style={styles.avatar}>
                  <Text style={styles.initial}>{profile.name.trim().charAt(0).toUpperCase()}</Text>
                </View>
                <View style={styles.heroText}>
                  <Text
                    style={[styles.name, { fontSize: typography.heading.large.size }]}
                    numberOfLines={1}
                  >
                    {profile.name}
                  </Text>
                  <Text style={styles.heroMeta} numberOfLines={1}>
                    {[
                      `${flagEmoji(profile.countryCode)} ${profile.countryName}`.trim(),
                      titleCase(profile.language),
                    ]
                      .filter(Boolean)
                      .join('  ·  ')}
                  </Text>
                </View>
                <View style={styles.editButton}>
                  <Pencil size={16} color="#FFFFFF" />
                </View>
              </View>

              {profile.favoriteGenres.length > 0 && (
                <View style={styles.genres}>
                  {profile.favoriteGenres.slice(0, 4).map((genre) => (
                    <View key={genre} style={styles.genreChip}>
                      <Text style={styles.genreText}>{genreLabel(genre)}</Text>
                    </View>
                  ))}
                  {profile.favoriteGenres.length > 4 && (
                    <View style={styles.genreChip}>
                      <Text style={styles.genreText}>+{profile.favoriteGenres.length - 4}</Text>
                    </View>
                  )}
                </View>
              )}
            </LinearGradient>
          </TouchableOpacity>
        )}

        <View style={styles.stats}>
          {stats.map(({ label, value, Icon, onPress }) => (
            <TouchableOpacity
              key={label}
              style={[styles.stat, { backgroundColor: colors.surface.card }]}
              onPress={onPress}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={`${value} ${label}`}
            >
              <Icon size={cz(18)} color={colors.brand.primary} />
              <Text style={[styles.statValue, { color: colors.text.primary }]}>{value}</Text>
              <Text
                style={[styles.statLabel, { color: colors.text.secondary }]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {groups.map((group) => (
          <View key={group.title} style={styles.group}>
            <Text style={[styles.groupTitle, { color: colors.text.muted }]}>{group.title}</Text>
            <View style={[styles.groupCard, { backgroundColor: colors.surface.card }]}>
              {group.items.map((item, index) => (
                <TouchableOpacity
                  key={item.label}
                  style={[
                    styles.row,
                    index > 0 && {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: colors.border.main,
                    },
                  ]}
                  onPress={item.onPress}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                >
                  <View
                    style={[
                      styles.rowIcon,
                      { backgroundColor: item.tint, width: cz(36), height: cz(36) },
                    ]}
                  >
                    <item.Icon size={cz(18)} color="#FFFFFF" />
                  </View>
                  <View style={styles.rowText}>
                    <Text
                      style={[
                        styles.rowLabel,
                        { color: colors.text.primary, fontSize: typography.body.large.size },
                      ]}
                    >
                      {item.label}
                    </Text>
                    <Text
                      style={{ color: colors.text.secondary, fontSize: typography.body.small.size }}
                      numberOfLines={1}
                    >
                      {item.hint}
                    </Text>
                  </View>
                  <ChevronRight size={cz(20)} color={colors.text.muted} />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        <Text style={[styles.footnote, { color: colors.text.muted }]}>
          Everything here is saved on this device only.
        </Text>
      </ScrollView>
    </GlassScreen>
  );
};

const baseStyles = StyleSheet.create({
  hero: {
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    ...shadows.md,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.24)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.55)',
  },
  initial: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
  },
  heroText: {
    flex: 1,
    marginLeft: spacing.md,
  },
  name: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  heroMeta: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 14,
    fontWeight: '500',
    marginTop: 2,
  },
  editButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.22)',
    marginLeft: spacing.sm,
  },
  genres: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  genreChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  genreText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  stats: {
    flexDirection: 'row',
    gap: spacing.sm + spacing.xs,
    marginTop: spacing.md,
  },
  stat: {
    flex: 1,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    ...shadows.sm,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    marginTop: spacing.xs,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  group: {
    marginTop: spacing.lg,
  },
  groupTitle: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  groupCard: {
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    ...shadows.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm + spacing.xs,
  },
  rowIcon: {
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
    marginHorizontal: spacing.md,
  },
  rowLabel: {
    fontWeight: '600',
  },
  footnote: {
    textAlign: 'center',
    fontSize: 12,
    marginTop: spacing.lg,
  },
});
