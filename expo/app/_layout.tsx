// expo/app/_layout.tsx
// Layout Raíz de AGRONEX con Providers Globales (QueryClient, AppProvider)

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Slot } from 'expo-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '../src/sync/engine';
import { AppProvider } from '../src/context/AppProvider';
import { Colors } from '../src/theme/colors';

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppProvider>
        <View style={styles.container}>
          <Slot />
        </View>
      </AppProvider>
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
});
