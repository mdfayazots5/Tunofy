import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { AppHeader } from '../../components/layout/AppHeader';
import { GlassScreen } from '../../components/layout/GlassScreen';
import { useChromeInsets } from '../../hooks/useChromeInsets';
import { BackButton } from '../../components/common/BackButton';
import { spacing } from '@theme/tokens';
import { ProfileForm } from '../../components/profile/ProfileForm';
import { useProfileStore } from '../../store/useProfileStore';
import { ProfileInput } from '../../types/profile';

export const EditProfileScreen: React.FC = () => {
  const navigation = useNavigation();
  const chrome = useChromeInsets();
  const profile = useProfileStore((state) => state.profile);
  const saveProfile = useProfileStore((state) => state.saveProfile);

  const handleSubmit = (input: ProfileInput) => {
    saveProfile(input);
    navigation.goBack();
  };

  return (
    <GlassScreen header={<AppHeader title="Your details" leftAction={<BackButton />} />}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingTop: chrome.top + spacing.md,
          paddingBottom: chrome.bottom,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <ProfileForm initial={profile} submitLabel="Save" onSubmit={handleSubmit} />
      </ScrollView>
      </KeyboardAvoidingView>
    </GlassScreen>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
