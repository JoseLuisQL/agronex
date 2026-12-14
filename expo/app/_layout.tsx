// expo/app/_layout.tsx
// Layout Raíz de AGRONEX con Providers Globales (ThemeProvider, QueryClient, AppProvider)

import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Platform, ActivityIndicator } from 'react-native';
import { Slot, useRouter, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { queryClient } from '../src/sync/engine';
import { AppProvider, useApp } from '../src/context/AppProvider';
import { ToastProvider } from '../src/context/ToastContext';
import { ThemeProvider, useTheme } from '../src/theme';
import {
  consumeInitialNativeNotificationRoute,
  subscribeToNativeNotificationResponses,
} from '../src/services/nativeNotificationService';

const WEB_SURFACE_STYLE_ID = 'agronex-web-surfaces';

function ThemedRootContainer() {
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const { user, isLoadingSession } = useApp();
  const [pendingNotificationRoute, setPendingNotificationRoute] = useState<string | null>(null);
  const [fontsLoaded, fontError] = useFonts({
    Chivo: require('../assets/fonts/Chivo-Bold.ttf'),
    SourceSans3: require('../assets/fonts/SourceSans3-Regular.ttf'),
    'SourceSans3-SemiBold': require('../assets/fonts/SourceSans3-SemiBold.ttf'),
    'SourceSans3-Bold': require('../assets/fonts/SourceSans3-Bold.ttf'),
    JetBrainsMono: require('../assets/fonts/JetBrainsMono-Regular.ttf'),
    'JetBrainsMono-SemiBold': require('../assets/fonts/JetBrainsMono-SemiBold.ttf'),
  });

  useEffect(() => {
    const initialRoute = consumeInitialNativeNotificationRoute();
    if (initialRoute) {
      setPendingNotificationRoute(initialRoute);
    }

    return subscribeToNativeNotificationResponses((route) => {
      setPendingNotificationRoute(route);
    });
  }, []);

  useEffect(() => {
    if (!isLoadingSession && user && user.role !== 'productor') {
      setPendingNotificationRoute(null);
    }
  }, [isLoadingSession, user?.role]);

  useEffect(() => {
    if (!pendingNotificationRoute || isLoadingSession || user?.role !== 'productor') return;

    const route = pendingNotificationRoute;
    setPendingNotificationRoute(null);
    const isProducerRoute = route === '/(productor)' || route.startsWith('/(productor)/');
    if (!isProducerRoute) return;

    const timeout = setTimeout(() => {
      router.push(route as Href);
    }, 0);

    return () => clearTimeout(timeout);
  }, [isLoadingSession, pendingNotificationRoute, router, user?.role]);

  // Superficies del navegador integradas al sistema: selección, anillo de foco y scrollbars
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') {
      return;
    }
    let styleTag = document.getElementById(WEB_SURFACE_STYLE_ID) as HTMLStyleElement | null;
    if (!styleTag) {
      styleTag = document.createElement('style');
      styleTag.id = WEB_SURFACE_STYLE_ID;
      document.head.appendChild(styleTag);
    }
    styleTag.textContent = `
      ::selection {
        background-color: ${colors.focusRing};
        color: ${colors.text};
      }
      html {
        scrollbar-color: ${colors.borderStrong} transparent;
      }
      ::-webkit-scrollbar {
        width: 10px;
        height: 10px;
      }
      ::-webkit-scrollbar-track {
        background: transparent;
      }
      ::-webkit-scrollbar-thumb {
        background-color: ${colors.borderStrong};
        border-radius: 9999px;
        border: 2px solid ${colors.background};
      }
      ::-webkit-scrollbar-thumb:hover {
        background-color: ${colors.outline};
      }
      :focus-visible {
        outline: 2px solid ${colors.primaryText};
        outline-offset: 2px;
        border-radius: 4px;
      }
      input, textarea, [contenteditable] {
        caret-color: ${colors.primaryText};
      }
    `;
  }, [colors, isDark]);

  if (!fontsLoaded && !fontError) {
    return (
      <View style={[styles.container, styles.fontLoadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Slot />
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <ToastProvider>
          <QueryClientProvider client={queryClient}>
            <AppProvider>
              <ThemedRootContainer />
            </AppProvider>
          </QueryClientProvider>
        </ToastProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  fontLoadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
