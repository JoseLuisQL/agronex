// expo/app/(productor)/_layout.tsx
// Layout Oficial del Productor Agrícola - Andean Agritech Field OS (Stitch MCP)
// Incluye barra de navegación inferior de 5 pestañas de 64px con soporte ergonómico para guantes de campo

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, useWindowDimensions, ActivityIndicator } from 'react-native';
import { Slot, useRouter, usePathname, Redirect, type Href } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../src/context/AppProvider';
import { useToast } from '../../src/context/ToastContext';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography } from '../../src/theme/tokens';
import { DesktopSidebar } from '../../src/components/DesktopSidebar';

export default function ProductorLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoadingSession, outbox, snapshot, logout } = useApp();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;

  const pendingCount = outbox.length;
  const firstLotId = snapshot?.lots[0]?.id || '1';

  const isInicio = pathname === '/(productor)' || pathname === '/';
  const isParcelas = pathname.includes('/lot/');
  const isCuaderno = pathname.includes('register-activity');
  const isAlertas = pathname.includes('offline-queue');

  const handleProfilePress = () => {
    toast.confirm({
      title: 'Cerrar Sesión',
      message:
        '¿Está seguro de que desea salir de Andarapa OS? Los registros guardados en cola offline permanecen seguros en este dispositivo.',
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

  // 1. Guardián de Carga de Sesión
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

  // 3. Guardián RBAC Estricto: Si el rol es admin, desviar a su módulo
  if (user.role !== 'productor') {
    return <Redirect href="/(admin)" />;
  }

  if (isDesktop) {
    return (
      <View style={styles.desktopLayoutContainer}>
        <DesktopSidebar forcedRole="productor" />
        <View style={styles.desktopMainContent}>
          <Slot />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Contenedor Central de Contenido */}
      <View style={styles.content}>
        <Slot />
      </View>

      {/* Barra de Navegación Inferior (Shared Bottom Navigation Bar - Stitch MCP) */}
      <View style={styles.bottomNav}>
        {/* Tab 1: Inicio */}
        <TouchableOpacity
          activeOpacity={0.7}
          style={[styles.tabButton, isInicio && styles.tabButtonActive]}
          onPress={() => router.push('/(productor)')}
          accessibilityLabel="Inicio"
        >
          <MaterialIcons
            name="home"
            size={24}
            color={isInicio ? Colors.onSecondaryContainer : Colors.onSurfaceVariant}
          />
          <Text style={[styles.tabLabel, isInicio && styles.tabLabelActive]}>Inicio</Text>
        </TouchableOpacity>

        {/* Tab 2: Parcelas */}
        <TouchableOpacity
          activeOpacity={0.7}
          style={[styles.tabButton, isParcelas && styles.tabButtonActive]}
          onPress={() => router.push(`/(productor)/lot/${firstLotId}` as Href)}
          accessibilityLabel="Parcelas"
        >
          <MaterialIcons
            name="grid-view"
            size={24}
            color={isParcelas ? Colors.onSecondaryContainer : Colors.onSurfaceVariant}
          />
          <Text style={[styles.tabLabel, isParcelas && styles.tabLabelActive]}>Parcelas</Text>
        </TouchableOpacity>

        {/* Tab 3: Cuaderno */}
        <TouchableOpacity
          activeOpacity={0.7}
          style={[styles.tabButton, isCuaderno && styles.tabButtonActive]}
          onPress={() => router.push('/(productor)/register-activity')}
          accessibilityLabel="Cuaderno"
        >
          <MaterialIcons
            name="menu-book"
            size={24}
            color={isCuaderno ? Colors.onSecondaryContainer : Colors.onSurfaceVariant}
          />
          <Text style={[styles.tabLabel, isCuaderno && styles.tabLabelActive]}>Cuaderno</Text>
        </TouchableOpacity>

        {/* Tab 4: Alertas (Cola Offline) */}
        <TouchableOpacity
          activeOpacity={0.7}
          style={[styles.tabButton, isAlertas && styles.tabButtonActive]}
          onPress={() => router.push('/(productor)/offline-queue')}
          accessibilityLabel="Alertas y Sincronización"
        >
          <View style={styles.alertIconWrapper}>
            <MaterialIcons
              name="notifications"
              size={24}
              color={isAlertas ? Colors.onSecondaryContainer : Colors.onSurfaceVariant}
            />
            {pendingCount > 0 ? (
              <View style={styles.alertCounterBadge}>
                <Text style={styles.alertCounterText}>{pendingCount}</Text>
              </View>
            ) : (
              <View style={styles.alertPip} />
            )}
          </View>
          <Text style={[styles.tabLabel, isAlertas && styles.tabLabelActive]}>Alertas</Text>
        </TouchableOpacity>

        {/* Tab 5: Sesión */}
        <TouchableOpacity
          activeOpacity={0.7}
          style={styles.tabButton}
          onPress={handleProfilePress}
          accessibilityLabel="Cerrar Sesión"
        >
          <MaterialIcons name="logout" size={24} color={Colors.onSurfaceVariant} />
          <Text style={styles.tabLabel}>Salir</Text>
        </TouchableOpacity>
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
  content: {
    flex: 1,
  },
  bottomNav: {
    height: 64,
    backgroundColor: Colors.surfaceContainerLowest,
    borderTopWidth: 1,
    borderTopColor: Colors.outlineVariant,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: Spacing.xs,
    paddingBottom: Platform.OS === 'web' ? 0 : 4,
    ...Platform.select({
      web: {
        boxShadow: '0 -2px 10px rgba(0,0,0,0.05)',
        position: 'sticky',
        bottom: 0,
        zIndex: 50,
        width: '100%',
      } as any,
    }),
  },
  tabButton: {
    minWidth: 56,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.DEFAULT,
  },
  tabButtonActive: {
    backgroundColor: Colors.secondaryContainer,
  },
  tabLabel: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
  },
  tabLabelActive: {
    color: Colors.onSecondaryContainer,
    fontWeight: '700',
  },
  alertIconWrapper: {
    position: 'relative',
  },
  alertPip: {
    position: 'absolute',
    top: 0,
    right: 2,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.tertiary,
  },
  alertCounterBadge: {
    position: 'absolute',
    top: -3,
    right: -6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  alertCounterText: {
    ...Typography.labelMicro,
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
});
