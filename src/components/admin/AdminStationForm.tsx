import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/tokens';
import { InputField } from '../forms/InputField';
import { Button } from '../common/Button';
import { StationInput } from '../../types/station';

interface AdminStationFormProps {
  busy: boolean;
  onAdd: (station: StationInput) => Promise<boolean>;
  onTest: (station: StationInput) => void;
}

const EMPTY: StationInput = {
  name: '',
  streamUrl: '',
  language: 'Telugu',
  genre: '',
  city: '',
  frequency: '',
  homepage: '',
};

/** Hidden Admin: one station by hand. The server checks it again. */
export const AdminStationForm: React.FC<AdminStationFormProps> = ({ busy, onAdd, onTest }) => {
  const { colors, typography } = useTheme();
  const [form, setForm] = useState<StationInput>(EMPTY);
  const [tried, setTried] = useState(false);
  const set = (key: keyof StationInput) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const url = form.streamUrl.trim();
  const errors = {
    name: form.name.trim() ? undefined : 'Give the station a name.',
    streamUrl: /^https?:\/\/\S+$/i.test(url)
      ? undefined
      : 'Paste the stream address, starting with https://',
    language: form.language.trim() ? undefined : 'Which language does it play?',
  };
  const valid = !errors.name && !errors.streamUrl && !errors.language;
  const httpOnly = /^http:\/\//i.test(url);

  const submit = async () => {
    setTried(true);
    if (!valid) return;
    if (await onAdd(form)) {
      setForm({ ...EMPTY, language: form.language });
      setTried(false);
    }
  };

  return (
    <View>
      <InputField
        label="Station name"
        placeholder="e.g. Radio City 91.1 Hyderabad"
        value={form.name}
        onChangeText={set('name')}
        error={tried ? errors.name : undefined}
      />
      <InputField
        label="Stream address"
        placeholder="https://…"
        value={form.streamUrl}
        onChangeText={set('streamUrl')}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        error={tried ? errors.streamUrl : undefined}
      />
      {httpOnly && (
        <Text
          style={[
            styles.note,
            { color: colors.semantic.warning, fontSize: typography.body.small.size },
          ]}
        >
          An http:// stream plays in the phone app only; the website needs https://.
        </Text>
      )}
      <View style={styles.row}>
        <InputField
          containerStyle={styles.half}
          label="Language"
          placeholder="Telugu"
          value={form.language}
          onChangeText={set('language')}
          error={tried ? errors.language : undefined}
        />
        <InputField
          containerStyle={styles.half}
          label="Genre (optional)"
          placeholder="Bollywood"
          value={form.genre}
          onChangeText={set('genre')}
        />
      </View>
      <View style={styles.row}>
        <InputField
          containerStyle={styles.half}
          label="City (optional)"
          placeholder="hyderabad"
          value={form.city}
          onChangeText={set('city')}
          autoCapitalize="none"
        />
        <InputField
          containerStyle={styles.half}
          label="Frequency (optional)"
          placeholder="91.1"
          value={form.frequency}
          onChangeText={set('frequency')}
          keyboardType="decimal-pad"
        />
      </View>
      <InputField
        label="Website (optional)"
        placeholder="https://…"
        value={form.homepage}
        onChangeText={set('homepage')}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
      />
      <Text
        style={[styles.note, { color: colors.text.muted, fontSize: typography.body.small.size }]}
      >
        {'City “hyderabad” puts it in the Hyderabad & Telangana row on Home.'}
      </Text>
      <View style={styles.actions}>
        <Button
          label="Test play"
          variant="outline"
          style={styles.action}
          disabled={!valid}
          onPress={() => onTest(form)}
        />
        <Button label="Add station" style={styles.action} loading={busy} onPress={submit} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  half: {
    flex: 1,
  },
  note: {
    marginTop: -spacing.xs,
    marginBottom: spacing.md,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  action: {
    flex: 1,
  },
});
