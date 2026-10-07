// expo/app/(admin)/_layout.tsx
// Layout para el Módulo de Administrador Agrícola e Investigación (Andean Agritech Field OS)
// REGLA: Cero emojis. Iconografía vectorial estricta con MaterialIcons.

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Platform, useWindowDimensions, ActivityIndicator } from 'react-native';
import { Slot, useRouter, usePathname, Redirect } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../src/context/AppProvider';
import { useToast } from '../../src/context/ToastContext';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography, Fonts } from '../../src/theme/tokens';
import { Badge } from '../../src/components/Badge';
import { DesktopSidebar } from '../../src/components/DesktopSidebar';
import { AgronexLogo } from '../../src/components/AgronexLogo';

export default function AdminLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoadingSession, isOnline, syncNow, logout } = useApp();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;

  const handleLogout = () => {
    toast.confirm({
      title: 'Cerrar Sesión',
      message:
        '¿Está seguro de que desea salir de Andarapa OS? La consola administrativa cerrará su acceso seguro.',
      confirmText: 'Cerrar Sesión',
      cancelText: 'Cancelar',
      variant: 'danger',
      iconName: 'logout',
      onConfirm: async () => {
        await logout();
        toast.success(
          'Sesión Finalizada',
          'Ha cerrado sesión correctamente en Agronex OS.'
        );
        router.replace('/(auth)/login');
      },
    });
  };

  // 1. Guardián de Estado de Carga
  if (isLoadingSession) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="small" color={Colors.primary} />
      </View>
    );
  }

  // 2. Guardián de Autenticación
  if (!user) {
    return <Redirect href="/(auth)/login" />;
  }

  // 3. Guardián RBAC Estricto: Si el rol es productor, desviar a su módulo
  if (user.role !== 'admin') {
    return <Redirect href="/(productor)" />;
  }

  if (isDesktop) {
    return (
      <View style={styles.desktopLayoutContainer}>
        <DesktopSidebar forcedRole="admin" />
        <View style={styles.desktopMainContent}>
          <Slot />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Barra Superior Móvil */}
      <View style={styles.topBar}>
        <View style={styles.topBarLeft}>
          <View style={styles.brandRow}>
            <AgronexLogo variant="symbol" height={24} width={24} />
            <Text style={styles.brandTitle}>AGRONEX</Text>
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
            iconName={isOnline ? 'cloud-done' : 'cloud-off'}
            label={isOnline ? 'Online' : 'Offline'}
          />
          <TouchableOpacity
            activeOpacity={0.7}
            style={styles.syncBtn}
            onPress={syncNow}
            accessibilityLabel="Sincronizar"
          >
            <MaterialIcons name="sync" size={16} color={Colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.7}
            style={styles.logoutBtn}
            onPress={handleLogout}
            accessibilityLabel="Salir"
          >
            <MaterialIcons name="logout" size={12} color={Colors.textSecondary} style={{ marginRight: 2 }} />
            <Text style={styles.logoutBtnText}>Salir</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Navegación Horizontal Móvil de Módulos */}
      <View style={styles.navBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.navScroll}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={[styles.navBtn, pathname === '/(admin)' && styles.navBtnActive]}
            onPress={() => router.push('/(admin)')}
          >
            <MaterialIcons
              name="dashboard"
              size={15}
              color={pathname === '/(admin)' ? '#FFFFFF' : Colors.textSecondary}
              style={{ marginRight: 4 }}
            />
            <Text style={[styles.navBtnText, pathname === '/(admin)' && styles.navBtnTextActive]}>
              Panel General
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            style={[styles.navBtn, pathname.includes('producers') && styles.navBtnActive]}
            onPress={() => router.push('/(admin)/producers')}
          >
            <MaterialIcons
              name="people"
              size={15}
              color={pathname.includes('producers') ? '#FFFFFF' : Colors.textSecondary}
              style={{ marginRight: 4 }}
            />
            <Text style={[styles.navBtnText, pathname.includes('producers') && styles.navBtnTextActive]}>
              Padrón (N=14)
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            style={[styles.navBtn, pathname.includes('users') && styles.navBtnActive]}
            onPress={() => router.push('/(admin)/users')}
          >
            <MaterialIcons
              name="manage-accounts"
              size={15}
              color={pathname.includes('users') ? '#FFFFFF' : Colors.textSecondary}
              style={{ marginRight: 4 }}
            />
            <Text style={[styles.navBtnText, pathname.includes('users') && styles.navBtnTextActive]}>
              Usuarios
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            style={[styles.navBtn, pathname.includes('parcels') && styles.navBtnActive]}
            onPress={() => router.push('/(admin)/parcels')}
          >
            <MaterialIcons
              name="map"
              size={15}
              color={pathname.includes('parcels') ? '#FFFFFF' : Colors.textSecondary}
              style={{ marginRight: 4 }}
            />
            <Text style={[styles.navBtnText, pathname.includes('parcels') && styles.navBtnTextActive]}>
              Parcelas
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            style={[styles.navBtn, pathname.includes('lots') && styles.navBtnActive]}
            onPress={() => router.push('/(admin)/lots')}
          >
            <MaterialIcons
              name="qr-code"
              size={15}
              color={pathname.includes('lots') ? '#FFFFFF' : Colors.textSecondary}
              style={{ marginRight: 4 }}
            />
            <Text style={[styles.navBtnText, pathname.includes('lots') && styles.navBtnTextActive]}>
              Lotes & QR
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            style={[styles.navBtn, pathname.includes('research') && styles.navBtnActive]}
            onPress={() => router.push('/(admin)/research')}
          >
            <MaterialIcons
              name="science"
              size={15}
              color={pathname.includes('research') ? '#FFFFFF' : Colors.textSecondary}
              style={{ marginRight: 4 }}
            />
            <Text style={[styles.navBtnText, pathname.includes('research') && styles.navBtnTextActive]}>
              Tesis SPSS
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Contenido Principal Móvil */}
      <View style={styles.content}>
        <Slot />
      </View>
    </View>
  );
}


const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  desktopLayoutContainer: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: Colors.background,
    ...Platform.select({
      web: {
        height: '100vh',
        overflow: 'hidden',
      } as any,
      default: {
        height: '100%',
      },
    }),
  },
  desktopMainContent: {
    flex: 1,
    height: '100%',
    backgroundColor: Colors.background,
  },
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
    fontFamily: Fonts.heading,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  adminBadge: {
    backgroundColor: Colors.primaryDark,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radius.xs,
  },
  adminBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontFamily: Fonts.mono,
    fontWeight: '800',
  },
  userName: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontFamily: Fonts.body,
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
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  logoutBtnText: {
    fontSize: 11,
    fontFamily: Fonts.body,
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
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceContainerLow,
  },
  navBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primaryDark,
  },
  navBtnText: {
    fontSize: 12,
    fontFamily: Fonts.body,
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
