import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { ChevronLeft } from 'lucide-react-native';
import { useTheme } from '@theme/ThemeProvider';
import { IconButton } from './IconButton';

/** The round glass back button used in every header. */
export const BackButton: React.FC = () => {
  const navigation = useNavigation();
  const { colors } = useTheme();

  return (
    <IconButton
      icon={<ChevronLeft size={22} color={colors.text.primary} />}
      variant="glass"
      size="md"
      onPress={() => navigation.goBack()}
      accessibilityRole="button"
      accessibilityLabel="Back"
    />
  );
};
