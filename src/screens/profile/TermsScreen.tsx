import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { AppHeader } from '../../components/layout/AppHeader';
import { GlassScreen } from '../../components/layout/GlassScreen';
import { useChromeInsets } from '../../hooks/useChromeInsets';
import { BackButton } from '../../components/common/BackButton';
import { spacing } from '../../theme/tokens';
import { StaticInfoHeader } from '../../components/common/StaticInfoHeader';
import { LegalDocumentSection } from '../../components/common/LegalDocumentSection';
import { TERMS_AND_CONDITIONS } from '../../constants/staticContent';

export const TermsScreen: React.FC = () => {
  const chrome = useChromeInsets();

  return (
    <GlassScreen header={<AppHeader title="Terms & Conditions" leftAction={<BackButton />} />}>
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={{ paddingTop: chrome.top, paddingBottom: chrome.bottom }}
        showsVerticalScrollIndicator={false}
      >
        <StaticInfoHeader 
          title={TERMS_AND_CONDITIONS.title} 
          subtitle={`Last updated: ${TERMS_AND_CONDITIONS.lastUpdated}`}
        />

        <View style={styles.content}>
          {TERMS_AND_CONDITIONS.sections.map((section, index) => (
            <LegalDocumentSection 
              key={index}
              title={section.title}
              content={section.content}
            />
          ))}
        </View>
      </ScrollView>
    </GlassScreen>
  );
};

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.xl,
  },
});
