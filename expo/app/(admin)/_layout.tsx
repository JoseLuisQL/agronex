// expo/app/(admin)/_layout.tsx
// Layout para el Módulo de Administrador Agrícola e Investigación (Andean Agritech Field OS)
// REGLA: Cero emojis. Iconografía vectorial estricta con MaterialIcons.

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Platform, useWindowDimensions, ActivityIndicator } from 'react-native';
import { Slot, useRouter, usePathname, Redirect } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../src/context/AppProvider';
import { useToast } from '../../src/context/ToastContext';
import { useTheme } from '../../src/theme';
import { Radius, Spacing, Typography, Fonts } from '../../src/theme/tokens';
import { Badge } from '../../src/components/Badge';
import { DesktopSidebar } from '../../src/components/DesktopSidebar';
import { AgronexLogo } from '../../src/components/AgronexLogo';
import { AgroIcon } from '../../src/components/AgroIcon';

export default function AdminLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoadingSession, isOnline, syncNow, logout } = useApp();
  const { colors, isDark } = useTheme();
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
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="small" color={colors.primary} />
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
      <View style={[styles.desktopLayoutContainer, { backgroundColor: colors.background }]}>
        <DesktopSidebar forcedRole="admin" />
        <View style={[styles.desktopMainContent, { backgroundColor: colors.background }]}>
          <Slot />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Barra Superior Móvil */}
      <View style={[styles.topBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <View style={styles.topBarLeft}>
          <View style={styles.brandRow}>
            <AgronexLogo variant="symbol" height={24} width={24} />
            <Text style={[styles.brandTitle, { color: colors.primary }]}>AGRONEX</Text>
            <View style={[styles.adminBadge, { backgroundColor: colors.primaryDark }]}>
              <Text style={styles.adminBadgeText}>ADMIN & TESIS</Text>
            </View>
          </View>
          <Text style={[styles.userName, { color: colors.textSecondary }]}>
            {user?.name || 'Ing. Administrador Agrícola'}
          </Text>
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
            style={[styles.syncBtn, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
            onPress={syncNow}
            accessibilityLabel="Sincronizar"
          >
            <MaterialIcons name="sync" size={16} color={colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.7}
            style={[styles.logoutBtn, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
            onPress={handleLogout}
            accessibilityLabel="Salir"
          >
            <MaterialIcons name="logout" size={12} color={colors.textSecondary} style={{ marginRight: 2 }} />
            <Text style={[styles.logoutBtnText, { color: colors.textSecondary }]}>Salir</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Navegación Horizontal Móvil de Módulos */}
      <View style={[styles.navBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.navScroll}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={[
              styles.navBtn,
              { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
              pathname === '/(admin)' && { backgroundColor: colors.primary, borderColor: colors.primaryDark },
            ]}
            onPress={() => router.push('/(admin)')}
          >
            <AgroIcon name="palta_fruto" size={15} style={{ marginRight: 4 }} />
            <Text
              style={[
                styles.navBtnText,
                { color: colors.textSecondary },
                pathname === '/(admin)' && styles.navBtnTextActive,
              ]}
            >
              Panel General
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            style={[
              styles.navBtn,
              { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
              pathname.includes('producers') && { backgroundColor: colors.primary, borderColor: colors.primaryDark },
            ]}
            onPress={() => router.push('/(admin)/producers')}
          >
            <AgroIcon name="productor" size={15} style={{ marginRight: 4 }} />
            <Text
              style={[
                styles.navBtnText,
                { color: colors.textSecondary },
                pathname.includes('producers') && styles.navBtnTextActive,
              ]}
            >
              Padrón (N=14)
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            style={[
              styles.navBtn,
              { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
              pathname.includes('users') && { backgroundColor: colors.primary, borderColor: colors.primaryDark },
            ]}
            onPress={() => router.push('/(admin)/users')}
          >
            <MaterialIcons
              name="manage-accounts"
              size={15}
              color={pathname.includes('users') ? '#FFFFFF' : colors.textSecondary}
              style={{ marginRight: 4 }}
            />
            <Text
              style={[
                styles.navBtnText,
                { color: colors.textSecondary },
                pathname.includes('users') && styles.navBtnTextActive,
              ]}
            >
              Usuarios
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            style={[
              styles.navBtn,
              { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
              pathname.includes('parcels') && { backgroundColor: colors.primary, borderColor: colors.primaryDark },
            ]}
            onPress={() => router.push('/(admin)/parcels')}
          >
            <AgroIcon name="parcela" size={15} style={{ marginRight: 4 }} />
            <Text
              style={[
                styles.navBtnText,
                { color: colors.textSecondary },
                pathname.includes('parcels') && styles.navBtnTextActive,
              ]}
            >
              Parcelas
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            style={[
              styles.navBtn,
              { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
              pathname.includes('lots') && { backgroundColor: colors.primary, borderColor: colors.primaryDark },
            ]}
            onPress={() => router.push('/(admin)/lots')}
          >
            <AgroIcon name="lote_qr" size={15} style={{ marginRight: 4 }} />
            <Text
              style={[
                styles.navBtnText,
                { color: colors.textSecondary },
                pathname.includes('lots') && styles.navBtnTextActive,
              ]}
            >
              Lotes & QR
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            style={[
              styles.navBtn,
              { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
              pathname.includes('research') && { backgroundColor: colors.primary, borderColor: colors.primaryDark },
            ]}
            onPress={() => router.push('/(admin)/research')}
          >
            <AgroIcon name="investigacion" size={15} style={{ marginRight: 4 }} />
            <Text
              style={[
                styles.navBtnText,
                { color: colors.textSecondary },
                pathname.includes('research') && styles.navBtnTextActive,
              ]}
            >
              Tesis SPSS
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            style={[
              styles.navBtn,
              { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
              pathname.includes('settings') && { backgroundColor: colors.primary, borderColor: colors.primaryDark },
            ]}
            onPress={() => router.push('/(admin)/settings')}
          >
            <MaterialIcons
              name="settings"
              size={15}
              color={pathname.includes('settings') ? '#FFFFFF' : colors.textSecondary}
              style={{ marginRight: 4 }}
            />
            <Text
              style={[
                styles.navBtnText,
                { color: colors.textSecondary },
                pathname.includes('settings') && styles.navBtnTextActive,
              ]}
            >
              Configuración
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  desktopLayoutContainer: {
    flex: 1,
    flexDirection: 'row',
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
  },
  container: {
    flex: 1,
  },
  topBar: {
    paddingTop: Platform.OS === 'web' ? Spacing.sm : Spacing.xl + 8,
    paddingBottom: Spacing.sm,
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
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
    fontSize: 16,
    fontFamily: Fonts.heading,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  adminBadge: {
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
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  logoutBtnText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '700',
  },
  navBar: {
    borderBottomWidth: 1,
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
  },
  navBtnText: {
    fontSize: 12,
    fontFamily: Fonts.body,
    fontWeight: '700',
  },
  navBtnTextActive: {
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
  },
});
