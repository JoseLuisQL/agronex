// expo/app/(admin)/_layout.tsx
// Layout para el Módulo de Administrador Agrícola e Investigación

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { Slot, useRouter, usePathname } from 'expo-router';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';

export default function AdminLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isOnline, syncNow, logout } = useApp();

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  return (
    <View style={styles.container}>
      {/* Barra Superior */}
      <View style={styles.topBar}>
        <View>
          <Text style={styles.brandTitle}>🥑 AGRONEX ADMIN</Text>
          <Text style={styles.userRole}>
            {user?.name || 'Administrador'} (Andarapa)
          </Text>
        </View>

        <View style={styles.topBarRight}>
          <TouchableOpacity style={styles.syncBtn} onPress={syncNow}>
            <Text style={styles.syncBtnText}>{isOnline ? '🔄 Sync' : '📡 Offline'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Text style={styles.logoutBtnText}>Salir</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Navegación Horizontal Superior de Módulos */}
      <View style={styles.navBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.navScroll}>
          <TouchableOpacity
            style={[styles.navBtn, pathname === '/(admin)' && styles.navBtnActive]}
            onPress={() => router.push('/(admin)')}
          >
            <Text style={[styles.navBtnText, pathname === '/(admin)' && styles.navBtnTextActive]}>
              📊 Panel General
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.navBtn, pathname.includes('producers') && styles.navBtnActive]}
            onPress={() => router.push('/(admin)/producers')}
          >
            <Text style={[styles.navBtnText, pathname.includes('producers') && styles.navBtnTextActive]}>
              👥 Padrón (N=14)
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.navBtn, pathname.includes('parcels') && styles.navBtnActive]}
            onPress={() => router.push('/(admin)/parcels')}
          >
            <Text style={[styles.navBtnText, pathname.includes('parcels') && styles.navBtnTextActive]}>
              🗺️ Parcelas
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.navBtn, pathname.includes('lots') && styles.navBtnActive]}
            onPress={() => router.push('/(admin)/lots')}
          >
            <Text style={[styles.navBtnText, pathname.includes('lots') && styles.navBtnTextActive]}>
              🌱 Lotes & QR
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.navBtn, pathname.includes('research') && styles.navBtnActive]}
            onPress={() => router.push('/(admin)/research')}
          >
            <Text style={[styles.navBtnText, pathname.includes('research') && styles.navBtnTextActive]}>
              📈 Tesis & SPSS
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Contenido Principal */}
      <View style={styles.content}>
        <Slot />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topBar: {
    backgroundColor: Colors.earth,
    paddingTop: 45,
    paddingBottom: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.pulp,
  },
  userRole: {
    fontSize: 12,
    color: Colors.textInverse,
    fontWeight: '600',
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  syncBtn: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  syncBtnText: {
    color: Colors.textInverse,
    fontSize: 11,
    fontWeight: '700',
  },
  logoutBtn: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  logoutBtnText: {
    color: '#FFCDD2',
    fontSize: 12,
    fontWeight: '600',
  },
  navBar: {
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  navScroll: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  navBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: Colors.cardSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  navBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  navBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  navBtnTextActive: {
    color: Colors.textInverse,
  },
  content: {
    flex: 1,
  },
});
