// expo/app/(productor)/_layout.tsx
// Layout para el Módulo de Productor Agrícola (Andean Agritech Field OS)

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Slot, useRouter, usePathname } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography } from '../../src/theme/tokens';
import { Badge } from '../../src/components/Badge';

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
      {/* Barra Superior con Identidad y Estado de Sincronización */}
      <View style={styles.topBar}>
        <View style={styles.topBarLeft}>
          <View style={styles.brandRow}>
            <MaterialIcons name="eco" size={18} color={Colors.primary} />
            <Text style={styles.brandTitle}>AGRONEX</Text>
            <View style={styles.valleyBadge}>
              <Text style={styles.valleyBadgeText}>ANDARAPA</Text>
            </View>
          </View>
          <Text style={styles.userName}>{user?.name || 'Don Fortunato Quispe'}</Text>
        </View>

        <View style={styles.topBarRight}>
          {/* Badge de Outbox */}
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.outboxTouchable}
            onPress={() => router.push('/(productor)/offline-queue')}
          >
            {pendingCount > 0 ? (
              <Badge size="sm" variant="offline" iconName="sync" label={`${pendingCount} pend.`} />
            ) : isOnline ? (
              <Badge size="sm" variant="online" iconName="cloud-done" label="Al día" />
            ) : (
              <Badge size="sm" variant="neutral" iconName="cloud-off" label="Offline" />
            )}
          </TouchableOpacity>

          {/* Botón Sincronizar Rápido */}
          <TouchableOpacity
            activeOpacity={0.7}
            style={[styles.syncBtn, isSyncing && styles.syncBtnActive]}
            onPress={syncNow}
            disabled={isSyncing}
          >
            <MaterialIcons
              name="sync"
              size={18}
              color={isSyncing ? Colors.primary : Colors.textSecondary}
              style={isSyncing ? { transform: [{ rotate: '45deg' }] } : undefined}
            />
          </TouchableOpacity>

          {/* Cerrar Sesión */}
          <TouchableOpacity
            activeOpacity={0.7}
            style={styles.logoutBtn}
            onPress={handleLogout}
            accessibilityLabel="Salir"
          >
            <MaterialIcons name="logout" size={13} color={Colors.textSecondary} style={{ marginRight: 2 }} />
            <Text style={styles.logoutBtnText}>Salir</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Contenido Principal */}
      <View style={styles.content}>
        <Slot />
      </View>

      {/* Barra de Navegación Inferior (Móvil y Web) */}
      <View style={styles.bottomNav}>
        <TouchableOpacity
          activeOpacity={0.8}
          style={[styles.navItem, pathname === '/(productor)' && styles.navItemActive]}
          onPress={() => router.push('/(productor)')}
        >
          <MaterialIcons
            name="home"
            size={24}
            color={pathname === '/(productor)' ? Colors.primaryDark : Colors.textMuted}
          />
          <Text style={[styles.navLabel, pathname === '/(productor)' && styles.navLabelActive]}>
            Inicio
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          style={[
            styles.navItem,
            pathname.includes('register-activity') && styles.navItemActive,
          ]}
          onPress={() => router.push('/(productor)/register-activity')}
        >
          <MaterialIcons
            name="edit-note"
            size={24}
            color={pathname.includes('register-activity') ? Colors.primaryDark : Colors.textMuted}
          />
          <Text style={[styles.navLabel, pathname.includes('register-activity') && styles.navLabelActive]}>
            Cuaderno
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          style={[
            styles.navItem,
            pathname.includes('offline-queue') && styles.navItemActive,
          ]}
          onPress={() => router.push('/(productor)/offline-queue')}
        >
          <MaterialIcons
            name="sync-alt"
            size={24}
            color={pathname.includes('offline-queue') ? Colors.primaryDark : Colors.textMuted}
          />
          <Text style={[styles.navLabel, pathname.includes('offline-queue') && styles.navLabelActive]}>
            Cola {pendingCount > 0 ? `(${pendingCount})` : ''}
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
  valleyBadge: {
    backgroundColor: Colors.primaryDark,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radius.sm,
  },
  valleyBadgeText: {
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
  outboxTouchable: {
    marginRight: 2,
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
  syncBtnActive: {
    backgroundColor: Colors.syncingSoft,
    borderColor: Colors.syncing,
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
  content: {
    flex: 1,
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingVertical: Spacing.xs + 2,
    paddingHorizontal: Spacing.md,
    justifyContent: 'space-around',
  },
  navItem: {
    alignItems: 'center',
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    minWidth: 80,
  },
  navItemActive: {
    backgroundColor: Colors.primarySoft,
  },
  navIcon: {
    fontSize: 20,
    marginBottom: 2,
  },
  navLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  navLabelActive: {
    color: Colors.primaryDark,
    fontWeight: '800',
  },
});
