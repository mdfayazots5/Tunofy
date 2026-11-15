import React from 'react';
import { StyleSheet, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import NetInfo from '@react-native-community/netinfo';
import { ThemeProvider, useTheme } from '@theme/ThemeProvider';
import { RootNavigator } from '@navigation/RootNavigator';
import { MiniPlayer } from './components/player/MiniPlayer';
import { NoInternetState } from './components/common/NoInternetState';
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

      {/* Radio needs a connection. Shown over the app so nothing is lost when it returns. */}
      {isConnected === false && (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.surface.main }]}>
          <NoInternetState onRetry={() => NetInfo.refresh()} />
        </View>
      )}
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
  },
});
