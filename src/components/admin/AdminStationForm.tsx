import React, { useState } from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/tokens';
import { InputField } from '../forms/InputField';
import { SelectField } from '../forms/SelectField';
import { OptionPickerModal } from '../forms/OptionPickerModal';
import { Button } from '../common/Button';
import { StationInput } from '../../types/station';
import { PickerOption } from '../../types/profile';
import { titleCase } from '../../constants/catalog';
import {
  ADMIN_CITIES,
  ADMIN_FREQUENCIES,
  ADMIN_GENRES,
  ADMIN_LANGUAGES,
  ADMIN_REGION_CITIES,
} from '../../constants/adminOptions';

type ListField = 'language' | 'genre' | 'city' | 'frequency';

/** The "no value" row at the top of a list whose field is optional. */
const NONE_ID = '__none__';

const choices = (values: string[], optional: boolean, hints: Record<string, string> = {}) => [
  ...(optional ? [{ id: NONE_ID, label: 'None' }] : []),
  ...values.map((value): PickerOption => ({
    id: value,
    label: value,
    hint: hints[value.toLowerCase()],
  })),
];

const PICKERS: Record<ListField, { title: string; optional: boolean; options: PickerOption[] }> = {
  language: { title: 'Language', optional: false, options: choices(ADMIN_LANGUAGES, false) },
  genre: { title: 'Genre', optional: true, options: choices(ADMIN_GENRES, true) },
  city: {
    title: 'City',
    optional: true,
    options: choices(ADMIN_CITIES, true, ADMIN_REGION_CITIES),
  },
  frequency: {
    title: 'FM frequency',
    optional: true,
    options: choices(ADMIN_FREQUENCIES, true),
  },
};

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

/**
 * Hidden Admin: one station by hand. Language, genre, city and frequency are chosen from
 * lists (a value that is not in a list can still be typed in the list's search box). The
 * server checks the station again.
 */
export const AdminStationForm: React.FC<AdminStationFormProps> = ({ busy, onAdd, onTest }) => {
  const { colors, typography, cz } = useTheme();
  const [form, setForm] = useState<StationInput>(EMPTY);
  // 'test' means Test play was pressed (it needs the address only), 'add' means Add station.
  const [tried, setTried] = useState<'test' | 'add' | null>(null);
  const [picker, setPicker] = useState<ListField | null>(null);

  const set = (key: keyof StationInput) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }));
  const chosen = (key: ListField) => form[key] ?? '';
  const region = ADMIN_REGION_CITIES[chosen('city').trim().toLowerCase()];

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
    setTried('add');
    if (!valid) return;
    if (await onAdd(form)) {
      setForm({ ...EMPTY, language: form.language });
      setTried(null);
    }
  };

  // Listening needs only the address; the name and language are filled in for the test.
  const test = () => {
    if (errors.streamUrl) {
      setTried((current) => current ?? 'test');
      return;
    }
    onTest({
      ...form,
      name: form.name.trim() || 'Test stream',
      language: form.language || 'Telugu',
    });
  };

  const active = picker ? PICKERS[picker] : null;
  // Two dropdowns per row; on a very narrow screen each takes a row to itself, so a word
  // like "Optional" is never cut short.
  const half: ViewStyle = { flexGrow: 1, flexBasis: 0, minWidth: cz(130) };
  // Side by side while the longer label fits on one line; one above the other when the text
  // is large (the Text size setting, or the phone's own) and would break "Add station".
  const actionWidth =
    Math.ceil('Add station'.length * 0.58 * typography.body.large.size) + spacing.xl;

  return (
    <View>
      <InputField
        label="Station name"
        placeholder="e.g. Radio City 91.1"
        value={form.name}
        onChangeText={set('name')}
        error={tried === 'add' ? errors.name : undefined}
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
        <SelectField
          containerStyle={half}
          label="Language"
          value={form.language}
          placeholder="Choose"
          onPress={() => setPicker('language')}
          error={tried === 'add' ? errors.language : undefined}
        />
        <SelectField
          containerStyle={half}
          label="Genre"
          value={chosen('genre')}
          placeholder="Optional"
          onPress={() => setPicker('genre')}
        />
      </View>
      <View style={styles.row}>
        <SelectField
          containerStyle={half}
          label="City"
          value={chosen('city')}
          placeholder="Optional"
          onPress={() => setPicker('city')}
        />
        <SelectField
          containerStyle={half}
          label="Frequency"
          value={chosen('frequency')}
          placeholder="Optional"
          onPress={() => setPicker('frequency')}
        />
      </View>
      {region && (
        <Text
          style={[styles.note, { color: colors.text.muted, fontSize: typography.body.small.size }]}
        >
          {`Shows in the ${region} on Home.`}
        </Text>
      )}
      <InputField
        label="Website"
        placeholder="Optional, https://…"
        value={form.homepage}
        onChangeText={set('homepage')}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
      />
      <View style={styles.actions}>
        <Button
          label="Test play"
          variant="outline"
          style={[styles.action, { minWidth: actionWidth }]}
          onPress={test}
        />
        <Button
          label="Add station"
          style={[styles.action, { minWidth: actionWidth }]}
          loading={busy}
          onPress={submit}
        />
      </View>

      <OptionPickerModal
        visible={picker !== null}
        title={active?.title ?? ''}
        options={active?.options ?? []}
        selectedId={picker ? chosen(picker) || (active?.optional ? NONE_ID : '') : undefined}
        onSelect={(option) => picker && set(picker)(option.id === NONE_ID ? '' : option.id)}
        // The FM band is a closed list; a language, genre or city can be typed if it is missing.
        onCustom={picker && picker !== 'frequency' ? (text) => set(picker)(text) : undefined}
        formatCustom={titleCase}
        onClose={() => setPicker(null)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: spacing.md,
  },
  note: {
    marginTop: -spacing.xs,
    marginBottom: spacing.md,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  action: {
    flexGrow: 1,
    flexBasis: 0,
  },
});
