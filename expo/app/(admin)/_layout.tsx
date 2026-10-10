// expo/app/(admin)/_layout.tsx
// Layout para el Módulo de Administrador Agrícola e Investigación (Andean Agritech Field OS)
// Andean Botanical Precision • Cero emojis • Iconografía vectorial estricta
// Cumple con VAL-ADMIN-NAV-001 (barra inferior 64px, 5 destinos y panel Más) y simetría Desktop max-w-7xl

import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  useWindowDimensions,
  ActivityIndicator,
} from 'react-native';
import { Slot, useRouter, usePathname, Redirect } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../src/context/AppProvider';
import { useToast } from '../../src/context/ToastContext';
import { useTheme } from '../../src/theme';
import { Radius, Spacing, Typography, Fonts } from '../../src/theme/tokens';
import { Badge } from '../../src/components/Badge';
import { DesktopSidebar } from '../../src/components/DesktopSidebar';
import { AgronexLogo } from '../../src/components/AgronexLogo';
import { AdminBottomNav } from '../../src/components/ui/AdminBottomNav';

export default function AdminLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoadingSession, isOnline, syncNow, logout } = useApp();
  const { colors, isDark, toggleTheme } = useTheme();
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

  // 4. Modo Escritorio (>=1024px): DesktopSidebar con contenedor max-w-7xl (1280px)
  if (isDesktop) {
    return (
      <View style={[styles.desktopLayoutContainer, { backgroundColor: colors.background }]}>
        <DesktopSidebar forcedRole="admin" />
        <View style={styles.desktopMainContentWrapper}>
          <View style={[styles.desktopMainContent, { backgroundColor: colors.background }]}>
            <Slot />
          </View>
        </View>
      </View>
    );
  }

  // 5. Modo Móvil (<1024px): Cabecera compacta y barra fija de 64px con 5 destinos (VAL-ADMIN-NAV-001)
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

          {/* Conmutador Accesible de Tema */}
          <TouchableOpacity
            activeOpacity={0.7}
            style={[styles.topActionBtn, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
            onPress={toggleTheme}
            accessibilityLabel={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <MaterialIcons
              name={isDark ? 'light-mode' : 'dark-mode'}
              size={16}
              color={isDark ? colors.warning : colors.textSecondary}
            />
          </TouchableOpacity>

          {/* Enlace Directo a Configuración del Sistema (VAL-ADMIN-SETTINGS-001) */}
          <TouchableOpacity
            activeOpacity={0.7}
            style={[styles.topActionBtn, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
            onPress={() => router.push('/(admin)/settings')}
            accessibilityLabel="Configuración"
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <MaterialIcons name="settings" size={16} color={colors.textSecondary} />
          </TouchableOpacity>

          {/* Botón de Sincronización Manual */}
          <TouchableOpacity
            activeOpacity={0.7}
            style={[styles.topActionBtn, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
            onPress={syncNow}
            accessibilityLabel="Sincronizar"
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <MaterialIcons name="sync" size={16} color={colors.textSecondary} />
          </TouchableOpacity>

          {/* Botón de Cierre de Sesión */}
          <TouchableOpacity
            activeOpacity={0.7}
            style={[styles.logoutBtn, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
            onPress={handleLogout}
            accessibilityLabel="Salir"
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <MaterialIcons name="logout" size={13} color={colors.textSecondary} style={{ marginRight: 2 }} />
            <Text style={[styles.logoutBtnText, { color: colors.textSecondary }]}>Salir</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Contenido Principal Móvil (con margen inferior para no ocluir con la barra de 64px) */}
      <View style={styles.content}>
        <Slot />
      </View>

      {/* Barra de Navegación Inferior Ergonómica de 64px con 5 Destinos y Panel Más (VAL-ADMIN-NAV-001) */}
      <AdminBottomNav />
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
  desktopMainContentWrapper: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    ...Platform.select({
      web: {
        overflow: 'auto',
      } as any,
      default: {},
    }),
  },
  desktopMainContent: {
    flex: 1,
    height: '100%',
    width: '100%',
    maxWidth: 1280, // max-w-7xl oficial de Andean Botanical Precision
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
    borderBottomWidth: 1, // 1px hairline border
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
    gap: Spacing.xs,
  },
  topActionBtn: {
    width: 36, // >= 44x44px con hitSlop
    height: 36,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    height: 36,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  logoutBtnText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '700',
  },
  content: {
    flex: 1,
    paddingBottom: Platform.OS === 'web' ? 64 : 0, // Evita oclusión visual con la barra fija de 64px
  },
});
