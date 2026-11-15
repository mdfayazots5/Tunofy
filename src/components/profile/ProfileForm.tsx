import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing } from '@theme/tokens';
import { InputField } from '../forms/InputField';
import { OptionPickerModal } from '../forms/OptionPickerModal';
import { PickerFieldRow } from './PickerFieldRow';
import { MultiSelectGenrePicker } from './MultiSelectGenrePicker';
import { Button } from '../common/Button';
import { useAsync } from '../../hooks/useAsync';
import { getCountries, getLanguages } from '../../services/radioBrowser';
import { PickerOption, ProfileInput, UserProfile } from '../../types/profile';
import { titleCase } from '../../constants/catalog';

interface ProfileFormProps {
  initial?: UserProfile | null;
  submitLabel: string;
  onSubmit: (input: ProfileInput) => void;
}

type Picker = 'country' | 'language' | null;

/**
 * The "your details" form, used on first launch and on Edit Profile. Name, country and
 * language are required; favourite genres are optional. The field list is fixed by
 * PROJECT_OVERVIEW.md, section 2 — do not add a field without the owner's approval.
 */
export const ProfileForm: React.FC<ProfileFormProps> = ({ initial, submitLabel, onSubmit }) => {
  const [name, setName] = useState(initial?.name ?? '');
  const [country, setCountry] = useState<{ code: string; name: string } | null>(
    initial ? { code: initial.countryCode, name: initial.countryName } : null,
  );
  const [language, setLanguage] = useState(initial?.language ?? '');
  const [genres, setGenres] = useState<string[]>(initial?.favoriteGenres ?? []);
  const [picker, setPicker] = useState<Picker>(null);
  const [showErrors, setShowErrors] = useState(false);

  const countries = useAsync(() => getCountries(), []);
  const languages = useAsync(() => getLanguages(), []);

  const countryOptions: PickerOption[] = useMemo(
    () =>
      [...(countries.data ?? [])]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((c) => ({ id: c.id, label: `${c.flag} ${c.name}`.trim(), hint: undefined })),
    [countries.data],
  );
  const languageOptions: PickerOption[] = useMemo(
    () =>
      [...(languages.data ?? [])]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((l) => ({ id: l.id, label: l.name })),
    [languages.data],
  );

  const nameError = name.trim().length < 2 ? 'Please enter your name' : undefined;
  const countryError = !country ? 'Please choose your country' : undefined;
  const languageError = !language ? 'Please choose a language' : undefined;

  const handleSubmit = () => {
    if (nameError || countryError || languageError || !country) {
      setShowErrors(true);
      return;
    }
    onSubmit({
      name: name.trim(),
      countryCode: country.code,
      countryName: country.name,
      language,
      favoriteGenres: genres,
    });
  };

  const toggleGenre = (genreId: string) =>
    setGenres((current) =>
      current.includes(genreId) ? current.filter((id) => id !== genreId) : [...current, genreId],
    );

  return (
    <View>
      <InputField
        label="Your name"
        value={name}
        onChangeText={setName}
        placeholder="Enter your name"
        autoCapitalize="words"
        autoCorrect={false}
        maxLength={40}
        returnKeyType="done"
        error={showErrors ? nameError : undefined}
      />

      <PickerFieldRow
        label="COUNTRY"
        value={country?.name ?? 'Choose your country'}
        onPress={() => setPicker('country')}
        error={showErrors ? countryError : undefined}
      />

      <PickerFieldRow
        label="LANGUAGE"
        value={language ? titleCase(language) : 'Choose a language'}
        onPress={() => setPicker('language')}
        error={showErrors ? languageError : undefined}
      />

      <MultiSelectGenrePicker selectedGenres={genres} onToggle={toggleGenre} />

      <Button label={submitLabel} size="lg" onPress={handleSubmit} style={styles.submit} />

      <OptionPickerModal
        visible={picker === 'country'}
        title="Your country"
        options={countryOptions}
        selectedId={country?.code}
        loading={countries.loading}
        error={countries.error}
        onRetry={countries.reload}
        onSelect={(option) => {
          const match = countries.data?.find((c) => c.id === option.id);
          if (match) setCountry({ code: match.id, name: match.name });
        }}
        onClose={() => setPicker(null)}
      />

      <OptionPickerModal
        visible={picker === 'language'}
        title="Your language"
        options={languageOptions}
        selectedId={language}
        loading={languages.loading}
        error={languages.error}
        onRetry={languages.reload}
        onSelect={(option) => setLanguage(option.id)}
        onClose={() => setPicker(null)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  submit: {
    marginTop: spacing.lg,
  },
});
