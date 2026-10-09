// expo/src/components/DesktopSidebar.tsx
// Barra Lateral de Escritorio (Desktop Sidebar) - AGRONEX
// Diseñado para pantallas de escritorio (width >= 1024px)
// REGLA: Cero emojis. Iconografía vectorial estricta con MaterialIcons.

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, ScrollView } from 'react-native';
import { useRouter, usePathname, type Href } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../context/AppProvider';
import { useToast } from '../context/ToastContext';
import { Colors } from '../theme/colors';
import { Radius, Spacing, Fonts } from '../theme/tokens';
import { UserAvatar } from './UserAvatar';
import { AgronexLogo } from './AgronexLogo';
import { AgroIcon, type AgroIconName } from './AgroIcon';
import type { UserRole } from '../../../packages/contracts/src';

interface DesktopSidebarProps {
  forcedRole?: 'admin' | 'productor';
  onNewParcelLotPress?: () => void;
  onNewAssessmentPress?: () => void;
}

interface NavItem {
  label: string;
  subtitle: string;
  icon?: keyof typeof MaterialIcons.glyphMap;
  agroIcon?: AgroIconName;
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
        '¿Está seguro de que desea cerrar sesión? Los registros pendientes permanecen guardados en este dispositivo.',
      confirmText: 'Cerrar Sesión',
      cancelText: 'Cancelar',
      variant: 'danger',
      iconName: 'logout',
      onConfirm: async () => {
        await logout();
        toast.success('Sesión Finalizada', 'Ha cerrado sesión correctamente.');
        router.replace('/(auth)/login');
      },
    });
  };

  const adminNavItems: NavItem[] = [
    {
      label: 'Panel General',
      subtitle: 'Resumen y métricas',
      agroIcon: 'palta_fruto',
      icon: 'dashboard',
      route: '/(admin)',
      isActive: pathname === '/(admin)',
    },
    {
      label: 'Productores',
      subtitle: 'Padrón registrado',
      agroIcon: 'productor',
      icon: 'people',
      route: '/(admin)/producers',
      isActive: pathname.includes('producers'),
    },
    {
      label: 'Usuarios y Accesos',
      subtitle: 'Roles y credenciales',
      icon: 'manage-accounts',
      route: '/(admin)/users',
      isActive: pathname.includes('users'),
    },
    {
      label: 'Parcelas',
      subtitle: 'Catastro georreferenciado',
      agroIcon: 'parcela',
      icon: 'map',
      route: '/(admin)/parcels',
      isActive: pathname.includes('parcels'),
    },
    {
      label: 'Lotes y Códigos QR',
      subtitle: 'Trazabilidad por lote',
      agroIcon: 'lote_qr',
      icon: 'qr-code-2',
      route: '/(admin)/lots',
      isActive: pathname.includes('lots'),
    },
    {
      label: 'Investigación SPSS',
      subtitle: 'Evaluaciones Pre/Postest',
      agroIcon: 'investigacion',
      icon: 'science',
      route: '/(admin)/research',
      isActive: pathname.includes('research'),
    },
  ];

  const productorNavItems: NavItem[] = [
    {
      label: 'Inicio',
      subtitle: 'Resumen de mis lotes',
      agroIcon: 'palta_fruto',
      icon: 'home',
      route: '/(productor)',
      isActive: pathname === '/(productor)' || pathname === '/',
    },
    {
      label: 'Mi Lote y QR',
      subtitle: 'Ficha y código QR',
      agroIcon: 'lote_qr',
      icon: 'grid-view',
      route: `/(productor)/lot/${firstLotId}`,
      isActive: pathname.includes('/lot/'),
    },
    {
      label: 'Registrar Labor',
      subtitle: 'Cuaderno de campo',
      agroIcon: 'cosecha',
      icon: 'menu-book',
      route: '/(productor)/register-activity',
      isActive: pathname.includes('register-activity'),
    },
    {
      label: 'Sincronización',
      subtitle: pendingCount > 0 ? `${pendingCount} pendiente(s)` : 'Al día',
      agroIcon: 'offline_sync',
      icon: 'sync',
      route: '/(productor)/offline-queue',
      isActive: pathname.includes('offline-queue'),
      badgeCount: pendingCount,
    },
  ];

  const navItems = role === 'admin' ? adminNavItems : productorNavItems;

  return (
    <View style={styles.sidebar}>
      {/* 1. Marca Oficial AGRONEX */}
      <View style={styles.brandContainer}>
        <AgronexLogo variant="horizontal" height={34} showTagline={false} style={{ alignSelf: 'flex-start' }} />
      </View>

      {/* 2. Tarjeta de Usuario Activo */}
      <View style={styles.userCard}>
        <UserAvatar
          uri={(user as { avatar?: string } | null)?.avatar || null}
          size={38}
          role={role as UserRole}
          name={user?.name || (role === 'admin' ? 'Administrador' : 'Productor')}
          isOnline={isOnline}
          showOnlinePip={true}
        />
        <View style={styles.userInfo}>
          <Text style={styles.userName} numberOfLines={1}>
            {user?.name || (role === 'admin' ? 'Administrador' : 'Productor')}
          </Text>
          <View style={styles.userRoleRow}>
            <View style={[styles.rolePill, role === 'admin' ? styles.rolePillAdmin : styles.rolePillProductor]}>
              <Text style={styles.rolePillText}>
                {role === 'admin' ? 'ADMIN' : 'PRODUCTOR'}
              </Text>
            </View>
            <Text style={styles.userDniText}>DNI {user?.dni || '---'}</Text>
          </View>
        </View>
      </View>

      {/* 3. Menú de Navegación Vertical */}
      <View style={styles.navSection}>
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
                <View style={[styles.navIconBox, active && (item.agroIcon ? styles.navIconBoxActiveAgro : styles.navIconBoxActive)]}>
                  {item.agroIcon ? (
                    <AgroIcon name={item.agroIcon} size={20} />
                  ) : item.icon ? (
                    <MaterialIcons
                      name={item.icon}
                      size={19}
                      color={active ? '#FFFFFF' : Colors.textSecondary}
                    />
                  ) : null}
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

          {role === 'admin' && (onNewParcelLotPress || onNewAssessmentPress) && (
            <View style={styles.quickActionsContainer}>
              {onNewParcelLotPress && (
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={styles.quickActionBtn}
                  onPress={onNewParcelLotPress}
                >
                  <MaterialIcons name="add-location-alt" size={16} color={Colors.primary} />
                  <Text style={styles.quickActionText}>Nueva Parcela / Lote</Text>
                </TouchableOpacity>
              )}
              {onNewAssessmentPress && (
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={styles.quickActionBtnSec}
                  onPress={onNewAssessmentPress}
                >
                  <MaterialIcons name="science" size={16} color={Colors.secondary} />
                  <Text style={styles.quickActionTextSec}>Evaluación SPSS</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </ScrollView>
      </View>

      {/* 4. Pie del Sidebar: Estado de Red y Cerrar Sesión */}
      <View style={styles.footer}>
        <View style={styles.telemetryCard}>
          <View style={styles.telemetryStatusRow}>
            <View style={[styles.telemetryDot, isOnline ? styles.dotOnline : styles.dotOffline]} />
            <Text style={styles.telemetryStatusText}>
              {pendingCount > 0
                ? `${pendingCount} pendiente(s)`
                : isOnline
                ? 'Conectado'
                : 'Sin conexión'}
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
              size={15}
              color={isSyncing ? Colors.primary : Colors.textSecondary}
            />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          activeOpacity={0.7}
          style={styles.logoutBtn}
          onPress={handleLogout}
          accessibilityLabel="Cerrar sesión"
        >
          <MaterialIcons name="logout" size={15} color={Colors.error} />
          <Text style={styles.logoutText}>Cerrar Sesión</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    width: 260,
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
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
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
    marginTop: Spacing.sm,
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
    marginTop: 2,
  },
  rolePill: {
    paddingHorizontal: 5,
    paddingVertical: 1,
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
  },
  navList: {
    flex: 1,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.md,
    marginBottom: 4,
    position: 'relative',
  },
  navItemActive: {
    backgroundColor: Colors.primarySoft,
  },
  navIconBox: {
    width: 30,
    height: 30,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
  },
  navIconBoxActive: {
    backgroundColor: Colors.primary,
  },
  navIconBoxActiveAgro: {
    backgroundColor: '#E8F5E9',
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
  footer: {
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: Spacing.xs + 2,
  },
  telemetryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
  },
  telemetryStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  telemetryDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  dotOnline: {
    backgroundColor: Colors.primary,
  },
  dotOffline: {
    backgroundColor: Colors.warning,
  },
  telemetryStatusText: {
    fontFamily: Fonts.body,
    fontSize: 11,
    fontWeight: '600',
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
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 7,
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
