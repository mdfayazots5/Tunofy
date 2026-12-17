import React from 'react';
import { StyleSheet, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { webLinking } from './navigation/linking';
import { USES_WEB_ADDRESSES } from './services/platform';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import NetInfo from '@react-native-community/netinfo';
import { ThemeProvider, useTheme } from '@theme/ThemeProvider';
import { RootNavigator } from '@navigation/RootNavigator';
import { MiniPlayer } from './components/player/MiniPlayer';
import { OfflineBanner } from './components/feedback/OfflineBanner';
import { useNetworkStatus } from './hooks/useNetworkStatus';
import { navigationRef, syncActiveRoute } from './navigation/navigationRef';
import { useAppStore } from './store/useAppStore';

const AppContent = () => {
  const { isDark, colors } = useTheme();
  const { isConnected } = useNetworkStatus();
  const startupResolved = useAppStore((state) => state.startupResolved);

  return (
    <View style={[styles.container, { backgroundColor: colors.surface.main }]}>
      <StatusBar style={!startupResolved || isDark ? 'light' : 'dark'} />
      <RootNavigator />
      <MiniPlayer />

      {/* Offline: a banner, not a block. Saved stations, history and profile stay usable;
          radio streams resume when the connection returns. */}
      {isConnected === false && <OfflineBanner onRetry={() => NetInfo.refresh()} />}
    </View>
  );
};

export default function App() {
  return (
    <GestureHandlerRootView style={styles.container}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <ThemeProvider>
          <NavigationContainer
            ref={navigationRef}
            onReady={syncActiveRoute}
            onStateChange={syncActiveRoute}
            linking={USES_WEB_ADDRESSES ? webLinking : undefined}
            documentTitle={{ formatter: () => 'Tunofy' }}
          >
            <AppContent />
          </NavigationContainer>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // The mini player slides below the screen when hidden. On the website nothing else
    // clips it, so the page grew taller than the screen and could shift up by that much.
    overflow: 'hidden',
  },
});
