import React, { ComponentRef, useCallback, useRef } from 'react';
import { Platform, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { BlurTargetView } from 'expo-blur';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../../theme/ThemeProvider';
import { GlassTargetContext } from '../common/GlassSurface';
import { useGlassTargetStore } from '../../store/useGlassTargetStore';

interface GlassScreenProps {
  /** Floats over the content, usually an `AppHeader`. */
  header?: React.ReactNode;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * The frame of every screen inside the tabs. The content fills the whole screen and
 * scrolls behind the glass header, tab bar and mini player; pad scroll views with
 * `useChromeInsets()` so nothing rests underneath them.
 */
export const GlassScreen: React.FC<GlassScreenProps> = ({ header, children, style }) => {
  const { colors } = useTheme();
  const targetRef = useRef<ComponentRef<typeof View> | null>(null);
  const setTarget = useGlassTargetStore((state) => state.setTarget);

  useFocusEffect(
    useCallback(() => {
      setTarget(targetRef);
      return () => {
        if (useGlassTargetStore.getState().target === targetRef) setTarget(null);
      };
    }, [setTarget]),
  );

  const contentStyle = [styles.fill, { backgroundColor: colors.surface.main }];

  return (
    <View style={[styles.fill, { backgroundColor: colors.surface.main }, style]}>
      {Platform.OS === 'android' ? (
        <BlurTargetView ref={targetRef} style={contentStyle}>
          {children}
        </BlurTargetView>
      ) : (
        <View ref={targetRef} style={contentStyle}>
          {children}
        </View>
      )}
      <GlassTargetContext.Provider value={targetRef}>{header}</GlassTargetContext.Provider>
    </View>
  );
};

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
});
