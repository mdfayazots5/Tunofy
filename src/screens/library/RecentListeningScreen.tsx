import React, { useMemo, useState } from 'react';
import { SectionList } from 'react-native';
import { Trash2 } from 'lucide-react-native';
import { AppHeader } from '../../components/layout/AppHeader';
import { IconButton } from '../../components/common/IconButton';
import { GlassScreen } from '../../components/layout/GlassScreen';
import { useChromeInsets } from '../../hooks/useChromeInsets';
import { BackButton } from '../../components/common/BackButton';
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
  const { colors } = useTheme();
  const chrome = useChromeInsets();
  const { playStation } = useAudioPlayer();
  const history = useHistoryStore((state) => state.history);
  const clearHistory = useHistoryStore((state) => state.clearHistory);

  const [clearSheetVisible, setClearSheetVisible] = useState(false);

  const sections = useMemo(() => groupHistory(history), [history]);

  const handlePlayPress = (station: Station) => {
    playStation(
      station,
      history.map((entry) => entry.station),
    );
    navigation.navigate(AppRoutes.FULL_PLAYER);
  };

  return (
    <GlassScreen
      header={
        <AppHeader
          title="History"
          leftAction={<BackButton />}
          rightAction={
            sections.length > 0 ? (
              <IconButton
                icon={<Trash2 size={20} color={colors.error} />}
                variant="glass"
                onPress={() => setClearSheetVisible(true)}
                accessibilityLabel="Clear history"
              />
            ) : undefined
          }
        />
      }
    >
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
          {
            paddingTop: chrome.top + spacing.sm,
            paddingBottom: chrome.bottom,
            paddingHorizontal: spacing.lg,
          },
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
    </GlassScreen>
  );
};
