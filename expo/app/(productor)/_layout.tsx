// expo/app/(productor)/_layout.tsx
// Layout para el Módulo de Productor Agrícola

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Slot, useRouter, usePathname } from 'expo-router';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';

export default function ProductorLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, outbox, isOnline, isSyncing, syncNow, logout } = useApp();

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  const pendingCount = outbox.length;

  return (
    <View style={styles.container}>
      {/* Barra Superior con Estado de Sincronización */}
      <View style={styles.topBar}>
        <View style={styles.topBarLeft}>
          <Text style={styles.brandTitle}>🥑 AGRONEX</Text>
          <Text style={styles.userName}>{user?.name || 'Productor Andarapa'}</Text>
        </View>

        <View style={styles.topBarRight}>
          {/* Badge de Outbox */}
          <TouchableOpacity
            style={[
              styles.outboxBadge,
              pendingCount > 0 ? styles.outboxBadgePending : styles.outboxBadgeSynced,
            ]}
            onPress={() => router.push('/(productor)/offline-queue')}
          >
            <Text style={styles.outboxBadgeText}>
              {pendingCount > 0 ? `📤 ${pendingCount} pendiente(s)` : '✓ Al día'}
            </Text>
          </TouchableOpacity>

          {/* Botón Sincronizar */}
          <TouchableOpacity
            style={[styles.syncBtn, isSyncing && styles.syncBtnActive]}
            onPress={syncNow}
            disabled={isSyncing}
          >
            <Text style={styles.syncBtnText}>
              {isSyncing ? 'Sincronizando...' : isOnline ? '🔄 Sinc' : '📡 Offline'}
            </Text>
          </TouchableOpacity>

          {/* Cerrar Sesión */}
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Text style={styles.logoutBtnText}>Salir</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Contenido Principal */}
      <View style={styles.content}>
        <Slot />
      </View>

      {/* Barra de Navegación Inferior */}
      <View style={styles.bottomNav}>
        <TouchableOpacity
          style={[styles.navItem, pathname === '/(productor)' && styles.navItemActive]}
          onPress={() => router.push('/(productor)')}
        >
          <Text style={styles.navIcon}>🏡</Text>
          <Text style={styles.navLabel}>Inicio</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.navItem,
            pathname.includes('register-activity') && styles.navItemActive,
          ]}
          onPress={() => router.push('/(productor)/register-activity')}
        >
          <Text style={styles.navIcon}>📝</Text>
          <Text style={styles.navLabel}>Registrar Labor</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.navItem,
            pathname.includes('offline-queue') && styles.navItemActive,
          ]}
          onPress={() => router.push('/(productor)/offline-queue')}
        >
          <Text style={styles.navIcon}>📤</Text>
          <Text style={styles.navLabel}>
            Cola ({pendingCount})
          </Text>
        </TouchableOpacity>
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
    backgroundColor: Colors.primary,
    paddingTop: 45,
    paddingBottom: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: Colors.primaryMedium,
  },
  topBarLeft: {
    flex: 1,
  },
  brandTitle: {
    color: Colors.pulp,
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  userName: {
    color: Colors.textInverse,
    fontSize: 13,
    fontWeight: '600',
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  outboxBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  outboxBadgePending: {
    backgroundColor: Colors.warning,
  },
  outboxBadgeSynced: {
    backgroundColor: Colors.primaryLight,
  },
  outboxBadgeText: {
    color: Colors.textInverse,
    fontSize: 11,
    fontWeight: '700',
  },
  syncBtn: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  syncBtnActive: {
    backgroundColor: Colors.info,
  },
  syncBtnText: {
    color: Colors.textInverse,
    fontSize: 12,
    fontWeight: '700',
  },
  logoutBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  logoutBtnText: {
    color: '#FFCDD2',
    fontSize: 12,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingVertical: 8,
    paddingBottom: 20,
    justifyContent: 'space-around',
  },
  navItem: {
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  navItemActive: {
    borderBottomWidth: 2,
    borderBottomColor: Colors.primary,
  },
  navIcon: {
    fontSize: 20,
  },
  navLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginTop: 2,
  },
});
