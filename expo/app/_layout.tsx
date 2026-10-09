// expo/app/_layout.tsx
// Layout Raíz de AGRONEX con Providers Globales (ThemeProvider, QueryClient, AppProvider)

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Slot } from 'expo-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '../src/sync/engine';
import { AppProvider } from '../src/context/AppProvider';
import { ToastProvider } from '../src/context/ToastContext';
import { ThemeProvider, useTheme } from '../src/theme';

function ThemedRootContainer() {
  const { colors } = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Slot />
    </View>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <QueryClientProvider client={queryClient}>
          <AppProvider>
            <ThemedRootContainer />
          </AppProvider>
        </QueryClientProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
