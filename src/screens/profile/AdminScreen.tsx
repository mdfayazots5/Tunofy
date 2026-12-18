import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CircleAlert, CircleCheck, Lock, ShieldCheck, X } from 'lucide-react-native';
import { AppHeader } from '../../components/layout/AppHeader';
import { GlassScreen } from '../../components/layout/GlassScreen';
import { BackButton } from '../../components/common/BackButton';
import { Button } from '../../components/common/Button';
import { InputField } from '../../components/forms/InputField';
import { TextArea } from '../../components/forms/TextArea';
import { ErrorState } from '../../components/feedback/ErrorState';
import { LoadingPlaceholder } from '../../components/feedback/LoadingPlaceholder';
import { AdminListHelper } from '../../components/admin/AdminListHelper';
import { AdminStationForm } from '../../components/admin/AdminStationForm';
import { AdminStationRow } from '../../components/admin/AdminStationRow';
import { useChromeInsets } from '../../hooks/useChromeInsets';
import { useTheme } from '../../theme/ThemeProvider';
import { borderRadius, spacing } from '../../theme/tokens';
import { useManagedStationsStore } from '../../store/useManagedStationsStore';
import { useAudioPlayer } from '../../services/audioService';
import { parseStationList } from '../../services/managedStations';
import { stationFromInput } from '../../utils/stationInput';
import { Station, StationInput } from '../../types/station';

const message = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong. Try again.';

/**
 * Hidden Admin (owner, 2026-12-18): opened by double-tapping the profile card. Stations
 * added here are saved on Tunofy's server and shown to every listener. Saving needs the
 * admin password, which the server checks; the app keeps it in memory only.
 */
export const AdminScreen: React.FC = () => {
  const chrome = useChromeInsets();
  const { colors, typography } = useTheme();
  const { playStation } = useAudioPlayer();
  const {
    stations,
    status,
    error: loadError,
    adminPassword,
    load,
    unlock,
    lock,
    add,
    importList,
    remove,
  } = useManagedStationsStore();

  const [password, setPassword] = useState('');
  const [unlocking, setUnlocking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);
  const [pasted, setPasted] = useState('');

  useEffect(() => {
    if (status === 'idle' || status === 'error') void load();
    // Look once when Admin opens; Retry looks again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tell = (text: string, ok: boolean) => setNotice({ text, ok });

  // Good news fades by itself; a problem stays until it is closed or the next action starts.
  useEffect(() => {
    if (!notice?.ok) return undefined;
    const timer = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  const handleUnlock = async () => {
    if (!password) return;
    setUnlocking(true);
    setNotice(null);
    try {
      await unlock(password);
      setPassword('');
    } catch (error) {
      tell(message(error), false);
    } finally {
      setUnlocking(false);
    }
  };

  const handleAdd = async (input: StationInput) => {
    setBusy(true);
    setNotice(null);
    try {
      await add(input);
      tell(`"${input.name.trim()}" is added. Listeners see it the next time Tunofy opens.`, true);
      return true;
    } catch (error) {
      tell(message(error), false);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleImport = async () => {
    const list = parseStationList(pasted);
    if (typeof list === 'string') {
      tell(list, false);
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const { added, skipped } = await importList(list);
      setPasted('');
      tell(
        [`${added} station${added === 1 ? '' : 's'} added.`, ...skipped.slice(0, 5)].join('\n') +
          (skipped.length > 5 ? `\n…and ${skipped.length - 5} more skipped.` : ''),
        added > 0,
      );
    } catch (error) {
      tell(message(error), false);
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async (id: string, name: string) => {
    setRemovingId(id);
    setNotice(null);
    try {
      await remove(id);
      tell(`"${name}" is deleted.`, true);
    } catch (error) {
      tell(message(error), false);
    } finally {
      setRemovingId(null);
    }
  };

  const play = (station: Station, list: Station[]) => playStation(station, list);
  const testPlay = (input: StationInput) => {
    const entry = stationFromInput(input, 'tunofy-admin-test');
    if (entry) play(entry.station, [entry.station]);
  };
  const playable = stations
    .map((item) => stationFromInput(item, item.id)?.station)
    .filter((station): station is Station => Boolean(station));

  const card = (title: string, children: React.ReactNode) => (
    <View style={styles.section}>
      <Text
        style={[
          styles.sectionTitle,
          { color: colors.text.muted, fontSize: typography.body.small.size },
        ]}
      >
        {title}
      </Text>
      <View style={[styles.card, { backgroundColor: colors.surface.card }]}>{children}</View>
    </View>
  );

  const renderList = () => {
    if (status === 'loading' || status === 'idle') {
      return [0, 1, 2].map((i) => (
        <LoadingPlaceholder key={i} height={52} radius="md" style={styles.placeholder} />
      ));
    }
    if (status === 'error') {
      return (
        <ErrorState
          title="Could not load the station list"
          message={loadError ?? undefined}
          onRetry={() => void load()}
        />
      );
    }
    if (stations.length === 0) {
      return (
        <Text style={{ color: colors.text.secondary, fontSize: typography.body.medium.size }}>
          No stations added yet. Add one above, or paste a list.
        </Text>
      );
    }
    return stations.map((station, index) => (
      <AdminStationRow
        key={station.id}
        station={station}
        first={index === 0}
        removing={removingId === station.id}
        onPlay={() => {
          const target = playable.find((item) => item.id === station.id);
          if (target) play(target, playable);
        }}
        onRemove={() => handleRemove(station.id, station.name)}
      />
    ));
  };

  return (
    <GlassScreen
      header={
        <AppHeader
          title="Admin"
          leftAction={<BackButton />}
          rightAction={
            adminPassword ? (
              <Button label="Lock" variant="ghost" size="sm" onPress={lock} />
            ) : undefined
          }
        />
      }
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{
            paddingTop: chrome.top + spacing.md,
            paddingBottom: chrome.bottom,
            paddingHorizontal: spacing.lg,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {adminPassword ? (
            <>
              {card(
                'ADD A STATION',
                <AdminStationForm busy={busy} onAdd={handleAdd} onTest={testPlay} />,
              )}
              {card(
                'ADD A LIST',
                <>
                  <AdminListHelper onNotice={tell} />
                  <TextArea
                    label="Paste the list here"
                    placeholder='[{"name": "…", "streamUrl": "https://…", "language": "Telugu"}]'
                    value={pasted}
                    onChangeText={setPasted}
                    autoCapitalize="none"
                    autoCorrect={false}
                    numberOfLines={5}
                  />
                  <Button
                    label="Add all"
                    variant="outline"
                    loading={busy}
                    disabled={!pasted.trim()}
                    onPress={handleImport}
                  />
                </>,
              )}
            </>
          ) : (
            card(
              'UNLOCK ADMIN',
              <>
                <View style={styles.lockRow}>
                  <Lock size={18} color={colors.text.secondary} />
                  <Text
                    style={[
                      styles.lockText,
                      { color: colors.text.secondary, fontSize: typography.body.medium.size },
                    ]}
                  >
                    Enter the admin password to add or delete stations. Everyone sees the list
                    below.
                  </Text>
                </View>
                <InputField
                  label="Admin password"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  onSubmitEditing={handleUnlock}
                  returnKeyType="go"
                />
                <Button
                  label="Unlock"
                  loading={unlocking}
                  disabled={!password}
                  onPress={handleUnlock}
                  leftIcon={<ShieldCheck size={18} color="#FFFFFF" />}
                />
              </>,
            )
          )}

          {card(`STATIONS${status === 'ready' ? ` (${stations.length})` : ''}`, renderList())}
        </ScrollView>
      </KeyboardAvoidingView>
      {notice && (
        <View
          pointerEvents="box-none"
          style={[styles.noticeLayer, { top: chrome.top + spacing.xs }]}
        >
          <View
            style={[
              styles.notice,
              {
                backgroundColor: colors.surface.card,
                borderColor: notice.ok ? colors.semantic.success : colors.semantic.error,
              },
            ]}
            accessibilityLiveRegion="polite"
          >
            {notice.ok ? (
              <CircleCheck size={20} color={colors.semantic.success} />
            ) : (
              <CircleAlert size={20} color={colors.semantic.error} />
            )}
            <Text
              style={[
                styles.noticeText,
                { color: colors.text.primary, fontSize: typography.body.medium.size },
              ]}
            >
              {notice.text}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close this message"
              hitSlop={12}
              onPress={() => setNotice(null)}
            >
              <X size={18} color={colors.text.muted} />
            </Pressable>
          </View>
        </View>
      )}
    </GlassScreen>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  card: {
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
  },
  noticeLayer: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    zIndex: 10,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    borderWidth: 1.5,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    shadowColor: '#000000',
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  noticeText: {
    flex: 1,
    fontWeight: '500',
  },
  lockRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  lockText: {
    flex: 1,
  },
  placeholder: {
    marginBottom: spacing.sm,
  },
});
