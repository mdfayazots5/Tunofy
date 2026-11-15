import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, SectionList, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, Trash2 } from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/tokens';
import { groupHistory, useHistoryStore } from '../../store/useHistoryStore';
import { useAudioPlayer } from '../../services/audioService';
import { RecentSectionHeader } from '../../components/library/RecentSectionHeader';
import { EmptyRecentState } from '../../components/common/EmptyRecentState';
import { ClearHistoryConfirmationSheet } from '../../components/library/ClearHistoryConfirmationSheet';
import { HorizontalCard } from '../../components/station/HorizontalCard';
import { AppRoutes, TabRoutes } from '../../navigation/navigation.constants';
import { formatRelativeTime } from '../../utils/libraryHelpers';
import { Station } from '../../types/station';

/** What the user listened to, newest first. Kept on this phone only. */
export const RecentListeningScreen: React.FC<any> = ({ navigation }) => {
  const { colors, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const { playStation } = useAudioPlayer();
  const history = useHistoryStore((state) => state.history);
  const clearHistory = useHistoryStore((state) => state.clearHistory);

  const [clearSheetVisible, setClearSheetVisible] = useState(false);

  const sections = useMemo(() => groupHistory(history), [history]);

  const handlePlayPress = (station: Station) => {
    playStation(station);
    navigation.navigate(AppRoutes.FULL_PLAYER);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.surface.main }]}>
      <View
        style={[
          styles.header,
          { paddingTop: insets.top + spacing.md, borderBottomColor: colors.border.subtle },
        ]}
      >
        <View style={styles.headerLeft}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.iconButton}
            accessibilityLabel="Back"
          >
            <ChevronLeft size={28} color={colors.text.primary} />
          </TouchableOpacity>
          <Text
            style={[styles.headerTitle, { color: colors.text.primary, fontSize: typography.heading.h2.size }]}
          >
            History
          </Text>
        </View>
        {sections.length > 0 && (
          <TouchableOpacity
            style={[styles.iconButton, { backgroundColor: colors.surface.card }]}
            onPress={() => setClearSheetVisible(true)}
            accessibilityLabel="Clear history"
          >
            <Trash2 size={20} color={colors.error} />
          </TouchableOpacity>
        )}
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <HorizontalCard
            station={item.station}
            onPress={() =>
              navigation.navigate(AppRoutes.STATION_DETAILS, { stationId: item.station.id })
            }
            onPlayPress={handlePlayPress}
            subtitle={formatRelativeTime(item.playedAt)}
            showFavoriteIcon={false}
          />
        )}
        renderSectionHeader={({ section: { title } }) => <RecentSectionHeader title={title} />}
        contentContainerStyle={[
          { paddingBottom: insets.bottom + spacing.xxl, paddingHorizontal: spacing.lg },
          sections.length === 0 && { flex: 1 },
        ]}
        ListEmptyComponent={
          <EmptyRecentState
            onBrowse={() => navigation.navigate(TabRoutes.SEARCH_STACK)}
            isFullScreen={false}
          />
        }
      />

      <ClearHistoryConfirmationSheet
        visible={clearSheetVisible}
        onClose={() => setClearSheetVisible(false)}
        onConfirm={clearHistory}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontWeight: '800',
    marginLeft: spacing.xs,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
