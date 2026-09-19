// expo/app/(admin)/_layout.tsx
// Layout para el Módulo de Administrador Agrícola e Investigación (Andean Agritech Field OS)

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Platform } from 'react-native';
import { Slot, useRouter, usePathname } from 'expo-router';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography } from '../../src/theme/tokens';
import { Badge } from '../../src/components/Badge';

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
        <View style={styles.topBarLeft}>
          <View style={styles.brandRow}>
            <Text style={styles.brandTitle}>🥑 AGRONEX</Text>
            <View style={styles.adminBadge}>
              <Text style={styles.adminBadgeText}>ADMIN & TESIS</Text>
            </View>
          </View>
          <Text style={styles.userName}>{user?.name || 'Ing. Administrador Agrícola'}</Text>
        </View>

        <View style={styles.topBarRight}>
          <Badge
            size="sm"
            variant={isOnline ? 'online' : 'neutral'}
            icon={isOnline ? '☁️' : '📡'}
            label={isOnline ? 'Online' : 'Offline'}
          />
          <TouchableOpacity
            activeOpacity={0.7}
            style={styles.syncBtn}
            onPress={syncNow}
            accessibilityLabel="Sincronizar"
          >
            <Text style={styles.syncBtnText}>🔄</Text>
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.7}
            style={styles.logoutBtn}
            onPress={handleLogout}
            accessibilityLabel="Salir"
          >
            <Text style={styles.logoutBtnText}>Salir</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Navegación Horizontal de Módulos */}
      <View style={styles.navBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.navScroll}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={[styles.navBtn, pathname === '/(admin)' && styles.navBtnActive]}
            onPress={() => router.push('/(admin)')}
          >
            <Text style={[styles.navBtnText, pathname === '/(admin)' && styles.navBtnTextActive]}>
              📊 Panel General
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            style={[styles.navBtn, pathname.includes('producers') && styles.navBtnActive]}
            onPress={() => router.push('/(admin)/producers')}
          >
            <Text style={[styles.navBtnText, pathname.includes('producers') && styles.navBtnTextActive]}>
              👥 Padrón (N=14)
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            style={[styles.navBtn, pathname.includes('parcels') && styles.navBtnActive]}
            onPress={() => router.push('/(admin)/parcels')}
          >
            <Text style={[styles.navBtnText, pathname.includes('parcels') && styles.navBtnTextActive]}>
              🗺️ Parcelas
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            style={[styles.navBtn, pathname.includes('lots') && styles.navBtnActive]}
            onPress={() => router.push('/(admin)/lots')}
          >
            <Text style={[styles.navBtnText, pathname.includes('lots') && styles.navBtnTextActive]}>
              🏷️ Lotes & QR
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            style={[styles.navBtn, pathname.includes('research') && styles.navBtnActive]}
            onPress={() => router.push('/(admin)/research')}
          >
            <Text style={[styles.navBtnText, pathname.includes('research') && styles.navBtnTextActive]}>
              🔬 Tesis SPSS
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
    backgroundColor: Colors.surface,
    paddingTop: Platform.OS === 'web' ? Spacing.sm : Spacing.xl + 8,
    paddingBottom: Spacing.sm,
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  topBarLeft: {
    flex: 1,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  brandTitle: {
    color: Colors.primary,
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  adminBadge: {
    backgroundColor: Colors.primaryDark,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radius.sm,
  },
  adminBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  userName: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 1,
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
  },
  syncBtn: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  syncBtnText: {
    fontSize: 14,
  },
  logoutBtn: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  logoutBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  navBar: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  navScroll: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs + 2,
    gap: Spacing.xs,
  },
  navBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
  },
  navBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primaryDark,
  },
  navBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  navBtnTextActive: {
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
  },
});
