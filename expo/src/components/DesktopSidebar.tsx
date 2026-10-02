// expo/src/components/DesktopSidebar.tsx
// Barra Lateral de Escritorio (Desktop Sidebar) - Andean Agritech Enterprise OS (OpenDesign / Stitch)
// Diseñado para pantallas de escritorio (width >= 1024px)
// REGLA: Cero emojis. Iconografía vectorial estricta con MaterialIcons.

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, ScrollView } from 'react-native';
import { useRouter, usePathname, type Href } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../context/AppProvider';
import { useToast } from '../context/ToastContext';
import { Colors } from '../theme/colors';
import { Radius, Spacing, Typography, Fonts } from '../theme/tokens';
import { Badge } from './Badge';
import { UserAvatar } from './UserAvatar';
import type { UserRole } from '../../../packages/contracts/src';

interface DesktopSidebarProps {
  forcedRole?: 'admin' | 'productor';
  onNewParcelLotPress?: () => void;
  onNewAssessmentPress?: () => void;
}

interface NavItem {
  label: string;
  subtitle: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  route: Href;
  isActive: boolean;
  badgeCount?: number;
}

export function DesktopSidebar({
  forcedRole,
  onNewParcelLotPress,
  onNewAssessmentPress,
}: DesktopSidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isOnline, isSyncing, outbox, syncNow, logout, snapshot } = useApp();
  const toast = useToast();

  const role = forcedRole || user?.role || (pathname.includes('/(admin)') ? 'admin' : 'productor');
  const pendingCount = outbox.length;
  const firstLotId = snapshot?.lots[0]?.id || '1';

  const handleLogout = () => {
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

  const adminNavItems: NavItem[] = [
    {
      label: 'Consola General',
      subtitle: 'Supervisión y KPIs',
      icon: 'dashboard' as const,
      route: '/(admin)',
      isActive: pathname === '/(admin)',
    },
    {
      label: 'Padrón de Productores',
      subtitle: 'Muestra Oficial N=14',
      icon: 'people' as const,
      route: '/(admin)/producers',
      isActive: pathname.includes('producers'),
    },
    {
      label: 'Usuarios y Credenciales',
      subtitle: 'Roles RBAC y Accesos',
      icon: 'manage-accounts' as const,
      route: '/(admin)/users',
      isActive: pathname.includes('users'),
    },
    {
      label: 'Parcelas Georreferenciadas',
      subtitle: 'Altitud RN-04 (2000-3800m)',
      icon: 'map' as const,
      route: '/(admin)/parcels',
      isActive: pathname.includes('parcels'),
    },
    {
      label: 'Lotes Hass & Pasaporte QR',
      subtitle: 'Trazabilidad y Calidad MS',
      icon: 'qr-code-2' as const,
      route: '/(admin)/lots',
      isActive: pathname.includes('lots'),
    },
    {
      label: 'Módulo Científico SPSS',
      subtitle: 'Contrastación Pre/Postest',
      icon: 'science' as const,
      route: '/(admin)/research',
      isActive: pathname.includes('research'),
    },
  ];

  const productorNavItems: NavItem[] = [
    {
      label: 'Panel de Campo',
      subtitle: 'Resumen de Lotes y Clima',
      icon: 'home' as const,
      route: '/(productor)',
      isActive: pathname === '/(productor)' || pathname === '/',
    },
    {
      label: 'Lotes & Pasaporte QR',
      subtitle: 'Identidad Digital Inmutable',
      icon: 'grid-view' as const,
      route: `/(productor)/lot/${firstLotId}`,
      isActive: pathname.includes('/lot/'),
    },
    {
      label: 'Cuaderno de Campo',
      subtitle: '7 Labores (0ms Red)',
      icon: 'menu-book' as const,
      route: '/(productor)/register-activity',
      isActive: pathname.includes('register-activity'),
    },
    {
      label: 'Alertas & Cola Offline',
      subtitle: pendingCount > 0 ? `${pendingCount} acción(es) pendiente(s)` : 'Sincronizado al 100%',
      icon: 'notifications' as const,
      route: '/(productor)/offline-queue',
      isActive: pathname.includes('offline-queue'),
      badgeCount: pendingCount,
    },
  ];

  const navItems = role === 'admin' ? adminNavItems : productorNavItems;

  return (
    <View style={styles.sidebar}>
      {/* 1. Header de Marca / OS */}
      <View style={styles.brandContainer}>
        <View style={styles.brandIconWrapper}>
          <MaterialIcons name="eco" size={22} color="#FFFFFF" />
        </View>
        <View style={styles.brandTextWrapper}>
          <View style={styles.brandRow}>
            <Text style={styles.brandName}>AGRONEX</Text>
            <View style={styles.versionBadge}>
              <Text style={styles.versionText}>V2</Text>
            </View>
          </View>
          <Text style={styles.brandTagline}>Andean Agritech Field OS</Text>
        </View>
      </View>

      {/* 2. Badge Agroclimático de Territorio */}
      <View style={styles.altitudeCard}>
        <MaterialIcons name="terrain" size={16} color={Colors.primary} />
        <View style={styles.altitudeTextCol}>
          <Text style={styles.altitudeTitle}>VALLE ANDARAPA</Text>
          <Text style={styles.altitudeSub}>2,850 m s.n.m. • Apurímac</Text>
        </View>
      </View>

      {/* 3. Tarjeta de Usuario y Rol */}
      <View style={styles.userCard}>
        <UserAvatar
          uri={(user as { avatar?: string } | null)?.avatar || null}
          size={42}
          role={role as UserRole}
          name={user?.name || (role === 'admin' ? 'Ing. Administrador Agrícola' : 'Don Fortunato Quispe')}
          isOnline={isOnline}
          showOnlinePip={true}
        />
        <View style={styles.userInfo}>
          <Text style={styles.userName} numberOfLines={1}>
            {user?.name || (role === 'admin' ? 'Ing. Administrador Agrícola' : 'Don Fortunato Quispe')}
          </Text>
          <View style={styles.userRoleRow}>
            <View style={[styles.rolePill, role === 'admin' ? styles.rolePillAdmin : styles.rolePillProductor]}>
              <Text style={styles.rolePillText}>
                {role === 'admin' ? 'ADMINISTRADOR' : 'PRODUCTOR HASS'}
              </Text>
            </View>
            <Text style={styles.userDniText}>DNI: {user?.dni || (role === 'admin' ? '10000001' : '20000002')}</Text>
          </View>
        </View>
      </View>

      {/* 4. Menú de Navegación Vertical */}
      <View style={styles.navSection}>
        <Text style={styles.navSectionTitle}>MÓDULOS DEL SISTEMA</Text>
        <ScrollView style={styles.navList} showsVerticalScrollIndicator={false}>
          {navItems.map((item) => {
            const active = item.isActive;
            return (
              <TouchableOpacity
                key={item.label}
                activeOpacity={0.8}
                style={[styles.navItem, active && styles.navItemActive]}
                onPress={() => router.push(item.route)}
                accessibilityLabel={item.label}
              >
                <View style={[styles.navIconBox, active && styles.navIconBoxActive]}>
                  <MaterialIcons
                    name={item.icon}
                    size={20}
                    color={active ? '#FFFFFF' : Colors.textSecondary}
                  />
                </View>
                <View style={styles.navItemTexts}>
                  <Text style={[styles.navItemLabel, active && styles.navItemLabelActive]}>
                    {item.label}
                  </Text>
                  <Text style={[styles.navItemSub, active && styles.navItemSubActive]}>
                    {item.subtitle}
                  </Text>
                </View>
                {item.badgeCount && item.badgeCount > 0 ? (
                  <View style={styles.itemBadge}>
                    <Text style={styles.itemBadgeText}>{item.badgeCount}</Text>
                  </View>
                ) : null}
                {active && <View style={styles.activeIndicatorBar} />}
              </TouchableOpacity>
            );
          })}

          {/* Botones de Acción Rápida en Sidebar */}
          {role === 'admin' && (
            <View style={styles.quickActionsContainer}>
              <Text style={styles.quickActionsTitle}>ACCIONES DIRECTAS</Text>
              {onNewParcelLotPress && (
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={styles.quickActionBtn}
                  onPress={onNewParcelLotPress}
                >
                  <MaterialIcons name="add-location-alt" size={16} color={Colors.primary} />
                  <Text style={styles.quickActionText}>+ Nueva Parcela / Lote</Text>
                </TouchableOpacity>
              )}
              {onNewAssessmentPress && (
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={styles.quickActionBtnSec}
                  onPress={onNewAssessmentPress}
                >
                  <MaterialIcons name="science" size={16} color={Colors.secondary} />
                  <Text style={styles.quickActionTextSec}>+ Evaluación SPSS</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {role === 'productor' && (
            <View style={styles.quickActionsContainer}>
              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.producerActionQuickBtn}
                onPress={() => router.push('/(productor)/register-activity')}
              >
                <MaterialIcons name="add-circle" size={18} color="#FFFFFF" />
                <Text style={styles.producerActionQuickText}>Registrar Labor</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </View>

      {/* 5. Pie del Sidebar: Telemetría y Sincronización */}
      <View style={styles.footer}>
        {/* Estado de Conectividad & Sincronización */}
        <View style={styles.telemetryCard}>
          <View style={styles.telemetryHeader}>
            <View style={styles.telemetryStatusRow}>
              <View style={[styles.telemetryDot, isOnline ? styles.dotOnline : styles.dotOffline]} />
              <Text style={styles.telemetryStatusText}>
                {isOnline ? 'CANAL EN LÍNEA' : 'MODO LOCAL OFFLINE'}
              </Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.7}
              style={styles.telemetrySyncBtn}
              onPress={syncNow}
              disabled={isSyncing}
              accessibilityLabel="Sincronizar ahora"
            >
              <MaterialIcons
                name="sync"
                size={16}
                color={isSyncing ? Colors.primary : Colors.textSecondary}
              />
            </TouchableOpacity>
          </View>
          <View style={styles.telemetryDetails}>
            <Text style={styles.telemetrySubText}>
              {pendingCount > 0
                ? `${pendingCount} pendiente(s) en Outbox`
                : 'Base de datos sincronizada'}
            </Text>
          </View>
        </View>

        {/* Botón Salir / Logout */}
        <TouchableOpacity
          activeOpacity={0.7}
          style={styles.logoutBtn}
          onPress={handleLogout}
          accessibilityLabel="Cerrar sesión"
        >
          <MaterialIcons name="logout" size={16} color={Colors.error} />
          <Text style={styles.logoutText}>Cerrar Sesión</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    width: 280,
    backgroundColor: Colors.surface,
    borderRightWidth: 1,
    borderRightColor: Colors.border,
    flexDirection: 'column',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
    ...Platform.select({
      web: {
        height: '100vh',
        position: 'sticky',
        top: 0,
        zIndex: 100,
      } as any,
      default: {
        height: '100%',
      },
    }),
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingBottom: Spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  brandIconWrapper: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTextWrapper: {
    flex: 1,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  brandName: {
    fontFamily: Fonts.heading,
    fontSize: 17,
    fontWeight: '700',
    color: Colors.primaryDark,
    letterSpacing: 0.5,
  },
  versionBadge: {
    backgroundColor: Colors.primaryDark,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: Radius.xs,
  },
  versionText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  brandTagline: {
    fontFamily: Fonts.body,
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginTop: 1,
  },
  altitudeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryLine,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    marginTop: Spacing.xs + 2,
    marginBottom: Spacing.sm,
  },
  altitudeTextCol: {
    flex: 1,
  },
  altitudeTitle: {
    fontFamily: Fonts.mono,
    fontSize: 10,
    fontWeight: '700',
    color: Colors.primaryDark,
    letterSpacing: 0.5,
  },
  altitudeSub: {
    fontFamily: Fonts.body,
    fontSize: 10,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontFamily: Fonts.heading,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.ink,
  },
  userRoleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 3,
  },
  rolePill: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: Radius.xs,
  },
  rolePillAdmin: {
    backgroundColor: Colors.primarySoft,
  },
  rolePillProductor: {
    backgroundColor: Colors.syncingSoft,
  },
  rolePillText: {
    fontFamily: Fonts.body,
    fontSize: 9,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  userDniText: {
    fontFamily: Fonts.mono,
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  navSection: {
    flex: 1,
    marginTop: Spacing.xs,
  },
  navSectionTitle: {
    fontFamily: Fonts.body,
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 0.8,
    marginBottom: Spacing.xs + 2,
    paddingHorizontal: 4,
  },
  navList: {
    flex: 1,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.md,
    marginBottom: 4,
    position: 'relative',
  },
  navItemActive: {
    backgroundColor: Colors.primarySoft,
  },
  navIconBox: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
  },
  navIconBoxActive: {
    backgroundColor: Colors.primary,
  },
  navItemTexts: {
    flex: 1,
  },
  navItemLabel: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  navItemLabelActive: {
    color: Colors.primaryDark,
    fontWeight: '700',
  },
  navItemSub: {
    fontFamily: Fonts.body,
    fontSize: 10,
    fontWeight: '500',
    color: Colors.textMuted,
    marginTop: 1,
  },
  navItemSubActive: {
    color: Colors.primary,
    fontWeight: '600',
  },
  activeIndicatorBar: {
    position: 'absolute',
    right: 0,
    top: 6,
    bottom: 6,
    width: 3,
    borderRadius: 1.5,
    backgroundColor: Colors.primary,
  },
  itemBadge: {
    backgroundColor: Colors.tertiary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.full,
    marginRight: 4,
  },
  itemBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  quickActionsContainer: {
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: 6,
  },
  quickActionsTitle: {
    fontFamily: Fonts.body,
    fontSize: 9,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 0.8,
    marginBottom: 2,
    paddingHorizontal: 4,
  },
  quickActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryLine,
  },
  quickActionText: {
    fontFamily: Fonts.body,
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  quickActionBtnSec: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  quickActionTextSec: {
    fontFamily: Fonts.body,
    fontSize: 11,
    fontWeight: '700',
    color: Colors.secondary,
  },
  producerActionQuickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
  },
  producerActionQuickText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  footer: {
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: Spacing.xs + 2,
  },
  telemetryCard: {
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    padding: Spacing.xs + 4,
  },
  telemetryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  telemetryStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  telemetryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotOnline: {
    backgroundColor: Colors.primary,
  },
  dotOffline: {
    backgroundColor: Colors.warning,
  },
  telemetryStatusText: {
    fontFamily: Fonts.mono,
    fontSize: 10,
    fontWeight: '700',
    color: Colors.ink,
  },
  telemetrySyncBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  telemetryDetails: {
    marginTop: 2,
  },
  telemetrySubText: {
    fontFamily: Fonts.body,
    fontSize: 10,
    fontWeight: '500',
    color: Colors.textMuted,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: '#F3C5C0',
  },
  logoutText: {
    fontFamily: Fonts.body,
    fontSize: 11,
    fontWeight: '700',
    color: Colors.danger,
  },
});
