// expo/src/components/ui/DesktopSidebar.tsx
// Barra Lateral de Escritorio (Desktop Sidebar) - Andean Botanical Precision (Enterprise Agritech OS)
// Activación automática en pantallas >= 1024px (VAL-CROSS-001)
// Borde hairline de 1px, estado activo nítido con indicador y estados hover en Web
// REGLA INMUTABLE: Cero emojis. Iconografía vectorial unificada (Lucide / AgroIcon).

import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Platform,
  ScrollView,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useRouter, usePathname, type Href } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../context/AppProvider';
import { useToast } from '../../context/ToastContext';
import { useTheme } from '../../theme/ThemeProvider';
import { useResponsive } from '../../theme/useResponsive';
import { Radius, Spacing, Fonts } from '../../theme/tokens';
import { Icon, isSemanticIconName, type SemanticIconName } from '../../theme/icons';
import { UserAvatar } from '../UserAvatar';
import { AgronexLogo } from '../AgronexLogo';
import { AgroIcon, type AgroIconName } from '../AgroIcon';
import { OnboardingGuideModal } from '../modals/OnboardingGuideModal';
import type { UserRole } from '../../../../packages/contracts/src';

export interface DesktopSidebarProps {
  /** Forzar rol visual explícito */
  forcedRole?: 'admin' | 'productor';
  /** Forzar renderizado ignorando la comprobación de ancho de pantalla */
  forceRender?: boolean;
  /** Acción rápida para nueva parcela o lote */
  onNewParcelLotPress?: () => void;
  /** Acción rápida para nueva evaluación */
  onNewAssessmentPress?: () => void;
  /** Acción para abrir la guía interactiva */
  onHelpGuidePress?: () => void;
  /** Estilos personalizados para el contenedor */
  style?: StyleProp<ViewStyle>;
}

interface NavItem {
  label: string;
  subtitle: string;
  iconName?: SemanticIconName | string;
  materialIcon?: keyof typeof MaterialIcons.glyphMap;
  agroIcon?: AgroIconName;
  route: Href;
  isActive: boolean;
  badgeCount?: number;
}

interface NavItemButtonProps {
  item: NavItem;
  onPress: () => void;
}

function NavItemButton({ item, onPress }: NavItemButtonProps) {
  const { colors, isDark } = useTheme();
  const [isHovered, setIsHovered] = useState(false);
  const active = item.isActive;

  const renderIcon = () => {
    const iconColor = active ? '#FFFFFF' : isHovered ? colors.primaryDark : colors.textSecondary;
    if (item.agroIcon) {
      return <AgroIcon name={item.agroIcon} size={20} />;
    }
    if (item.iconName && isSemanticIconName(item.iconName)) {
      return <Icon name={item.iconName as SemanticIconName} size={18} color={iconColor} />;
    }
    if (item.materialIcon) {
      return <MaterialIcons name={item.materialIcon} size={19} color={iconColor} />;
    }
    return null;
  };

  return (
    <Pressable
      onPress={onPress}
      onHoverIn={() => setIsHovered(true)}
      onHoverOut={() => setIsHovered(false)}
      accessibilityRole="button"
      accessibilityLabel={item.label}
      accessibilityState={{ selected: active }}
      style={[
        styles.navItem,
        {
          backgroundColor: active
            ? colors.primarySoft
            : isHovered
            ? colors.surfaceSubtle
            : 'transparent',
          ...(Platform.OS === 'web'
            ? ({
                cursor: 'pointer',
                transition: 'background-color 150ms ease, border-color 150ms ease',
              } as any)
            : {}),
        },
      ]}
    >
      {/* Caja del Icono */}
      <View
        style={[
          styles.navIconBox,
          {
            backgroundColor: active
              ? colors.primary
              : isHovered
              ? colors.surface
              : colors.surfaceSubtle,
            borderColor: colors.border,
            borderWidth: 1, // 1px hairline border
          },
        ]}
      >
        {renderIcon()}
      </View>

      {/* Textos del Ítem */}
      <View style={styles.navItemTexts}>
        <Text
          style={[
            styles.navItemLabel,
            {
              color: active
                ? isDark
                  ? '#BCE8D0'
                  : colors.primaryDark
                : colors.text,
              fontWeight: active ? '700' : '600',
            },
          ]}
          numberOfLines={1}
        >
          {item.label}
        </Text>
        <Text
          style={[
            styles.navItemSub,
            {
              color: active
                ? colors.primary
                : colors.textMuted,
            },
          ]}
          numberOfLines={1}
        >
          {item.subtitle}
        </Text>
      </View>

      {/* Badge numérico (ej. outbox pendiente) */}
      {item.badgeCount && item.badgeCount > 0 ? (
        <View style={[styles.itemBadge, { backgroundColor: colors.tertiary }]}>
          <Text style={styles.itemBadgeText}>{item.badgeCount}</Text>
        </View>
      ) : null}

      {/* Indicador Activo Nítido (barra vertical de 3px) */}
      {active && (
        <View
          style={[
            styles.activeIndicatorBar,
            {
              backgroundColor: colors.primary,
            },
          ]}
        />
      )}
    </Pressable>
  );
}

export function DesktopSidebar({
  forcedRole,
  forceRender = false,
  onNewParcelLotPress,
  onNewAssessmentPress,
  onHelpGuidePress,
  style,
}: DesktopSidebarProps) {
  const { isDesktop } = useResponsive();
  const { colors, isDark, toggleTheme } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const { user, isOnline, isSyncing, outbox, syncNow, logout, snapshot } = useApp();
  const toast = useToast();

  const [logoutHovered, setLogoutHovered] = useState(false);
  const [syncHovered, setSyncHovered] = useState(false);
  const [themeHovered, setThemeHovered] = useState(false);
  const [guideHovered, setGuideHovered] = useState(false);
  const [isGuideModalVisible, setIsGuideModalVisible] = useState(false);

  // Activación estricta en pantallas >= 1024px (VAL-CROSS-001)
  if (!isDesktop && !forceRender) {
    return null;
  }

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
      iconName: 'layout_dashboard',
      materialIcon: 'dashboard',
      route: '/(admin)',
      isActive: pathname === '/(admin)',
    },
    {
      label: 'Productores',
      subtitle: 'Padrón registrado',
      iconName: 'users',
      materialIcon: 'people',
      route: '/(admin)/producers',
      isActive: pathname.includes('producers'),
    },
    {
      label: 'Usuarios y Accesos',
      subtitle: 'Roles y credenciales',
      iconName: 'user',
      materialIcon: 'manage-accounts',
      route: '/(admin)/users',
      isActive: pathname.includes('users'),
    },
    {
      label: 'Parcelas',
      subtitle: 'Catastro georreferenciado',
      iconName: 'map_pin',
      materialIcon: 'map',
      route: '/(admin)/parcels',
      isActive: pathname.includes('parcels'),
    },
    {
      label: 'Lotes y Códigos QR',
      subtitle: 'Trazabilidad por lote',
      iconName: 'qr_code',
      materialIcon: 'qr-code-2',
      route: '/(admin)/lots',
      isActive: pathname.includes('lots'),
    },
    {
      label: 'Investigación SPSS',
      subtitle: 'Evaluaciones Pre/Postest',
      iconName: 'flask',
      materialIcon: 'science',
      route: '/(admin)/research',
      isActive: pathname.includes('research'),
    },
    {
      label: 'Configuración',
      subtitle: 'Parámetros del sistema',
      iconName: 'settings',
      materialIcon: 'settings',
      route: '/(admin)/settings' as Href,
      isActive: pathname.includes('settings'),
    },
  ];

  const productorNavItems: NavItem[] = [
    {
      label: 'Inicio',
      subtitle: 'Resumen de mis lotes',
      iconName: 'home',
      materialIcon: 'home',
      route: '/(productor)',
      isActive: pathname === '/(productor)' || pathname === '/',
    },
    {
      label: 'Mi Lote y QR',
      subtitle: 'Ficha y código QR',
      iconName: 'qr_code',
      materialIcon: 'grid-view',
      route: `/(productor)/lot/${firstLotId}`,
      isActive: pathname.includes('/lot/'),
    },
    {
      label: 'Registrar Labor',
      subtitle: 'Cuaderno de campo',
      iconName: 'clipboard_check',
      materialIcon: 'menu-book',
      route: '/(productor)/register-activity',
      isActive: pathname.includes('register-activity'),
    },
    {
      label: 'Sincronización',
      subtitle: pendingCount > 0 ? `${pendingCount} pendiente(s)` : 'Al día',
      iconName: 'refresh',
      materialIcon: 'sync',
      route: '/(productor)/offline-queue',
      isActive: pathname.includes('offline-queue'),
      badgeCount: pendingCount,
    },
  ];

  const navItems = role === 'admin' ? adminNavItems : productorNavItems;

  return (
    <View
      style={[
        styles.sidebar,
        {
          backgroundColor: colors.surface,
          borderRightColor: colors.border,
        },
        style,
      ]}
    >
      {/* 1. Marca Oficial AGRONEX con micro-borde hairline inferior */}
      <View style={[styles.brandContainer, { borderBottomColor: colors.border }]}>
        <AgronexLogo variant="horizontal" height={34} showTagline={false} style={{ alignSelf: 'flex-start' }} />
      </View>

      {/* 2. Tarjeta de Usuario Activo con borde hairline de 1px */}
      <View
        style={[
          styles.userCard,
          {
            backgroundColor: colors.surfaceSubtle,
            borderColor: colors.border,
          },
        ]}
      >
        <UserAvatar
          uri={(user as { avatar?: string } | null)?.avatar || null}
          size={38}
          role={role as UserRole}
          name={user?.name || (role === 'admin' ? 'Administrador' : 'Productor')}
          isOnline={isOnline}
          showOnlinePip={true}
        />
        <View style={styles.userInfo}>
          <Text style={[styles.userName, { color: colors.text }]} numberOfLines={1}>
            {user?.name || (role === 'admin' ? 'Administrador' : 'Productor')}
          </Text>
          <View style={styles.userRoleRow}>
            <View
              style={[
                styles.rolePill,
                {
                  backgroundColor: role === 'admin' ? colors.primarySoft : colors.syncingSoft,
                },
              ]}
            >
              <Text
                style={[
                  styles.rolePillText,
                  {
                    color: role === 'admin' ? colors.primaryDark : colors.syncing,
                  },
                ]}
              >
                {role === 'admin' ? 'ADMIN' : 'PRODUCTOR'}
              </Text>
            </View>
            <Text style={[styles.userDniText, { color: colors.textMuted }]}>
              DNI {user?.dni || '---'}
            </Text>
          </View>
        </View>
      </View>

      {/* 3. Menú de Navegación Vertical */}
      <View style={styles.navSection}>
        <ScrollView style={styles.navList} showsVerticalScrollIndicator={false}>
          {navItems.map((item) => (
            <NavItemButton
              key={item.label}
              item={item}
              onPress={() => router.push(item.route)}
            />
          ))}

          {role === 'admin' && (onNewParcelLotPress || onNewAssessmentPress) && (
            <View style={[styles.quickActionsContainer, { borderTopColor: colors.border }]}>
              {onNewParcelLotPress && (
                <Pressable
                  style={[
                    styles.quickActionBtn,
                    {
                      backgroundColor: colors.primarySoft,
                      borderColor: colors.primaryBorder,
                    },
                  ]}
                  onPress={onNewParcelLotPress}
                  accessibilityRole="button"
                  accessibilityLabel="Nueva Parcela o Lote"
                >
                  <Icon name="plus" size={15} color={colors.primary} />
                  <Text style={[styles.quickActionText, { color: colors.primaryDark }]}>
                    Nueva Parcela / Lote
                  </Text>
                </Pressable>
              )}
              {onNewAssessmentPress && (
                <Pressable
                  style={[
                    styles.quickActionBtnSec,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={onNewAssessmentPress}
                  accessibilityRole="button"
                  accessibilityLabel="Evaluación SPSS"
                >
                  <Icon name="flask" size={15} color={colors.secondary} />
                  <Text style={[styles.quickActionTextSec, { color: colors.secondary }]}>
                    Evaluación SPSS
                  </Text>
                </Pressable>
              )}
            </View>
          )}
        </ScrollView>
      </View>

      {/* 4. Pie del Sidebar: Telemetría y Cerrar Sesión */}
      <View style={[styles.footer, { borderTopColor: colors.border }]}>
        <View
          style={[
            styles.telemetryCard,
            {
              backgroundColor: colors.surfaceSubtle,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={styles.telemetryStatusRow}>
            <View
              style={[
                styles.telemetryDot,
                {
                  backgroundColor: isOnline ? colors.primary : colors.warning,
                },
              ]}
            />
            <Text style={[styles.telemetryStatusText, { color: colors.text }]}>
              {pendingCount > 0
                ? `${pendingCount} pendiente(s)`
                : isOnline
                ? 'Conectado'
                : 'Sin conexión'}
            </Text>
          </View>
          <Pressable
            onPress={async () => {
              const res = await syncNow();
              if (res.ok) {
                toast.success('Sincronizado', 'Datos actualizados con el servidor.');
              } else if (res.status !== 401) {
                toast.warning('Modo Local Activo', res.error || 'No se pudo conectar con el servidor.');
              }
            }}
            disabled={isSyncing}
            onHoverIn={() => setSyncHovered(true)}
            onHoverOut={() => setSyncHovered(false)}
            style={[
              styles.telemetrySyncBtn,
              {
                backgroundColor: syncHovered ? colors.primarySoft : colors.surface,
                borderColor: colors.border,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Sincronizar ahora"
          >
            <Icon
              name="refresh"
              size={14}
              color={isSyncing ? colors.primary : colors.textSecondary}
            />
          </Pressable>
        </View>

        {/* Control Accesible de Conmutación de Tema (Light / Dark) */}
        <Pressable
          onPress={toggleTheme}
          onHoverIn={() => setThemeHovered(true)}
          onHoverOut={() => setThemeHovered(false)}
          style={[
            styles.themeControlCard,
            {
              backgroundColor: themeHovered ? colors.primarySoft : colors.surfaceSubtle,
              borderColor: colors.border,
              ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
        >
          <View style={styles.themeControlLeft}>
            <Icon
              name={isDark ? 'sun' : 'moon'}
              size={15}
              color={isDark ? colors.warning : colors.textSecondary}
            />
            <Text style={[styles.themeControlText, { color: colors.text }]}>
              {isDark ? 'Modo Oscuro' : 'Modo Claro'}
            </Text>
          </View>
          <View
            style={[
              styles.themeModePill,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.themeModePillText, { color: colors.textSecondary }]}>
              {isDark ? 'Oscuro' : 'Claro'}
            </Text>
          </View>
        </Pressable>

        {/* Acceso a Guía Interactiva de Primer Uso (VAL-ONBOARD-001) */}
        <Pressable
          onPress={() => {
            if (onHelpGuidePress) {
              onHelpGuidePress();
            } else {
              setIsGuideModalVisible(true);
            }
          }}
          onHoverIn={() => setGuideHovered(true)}
          onHoverOut={() => setGuideHovered(false)}
          style={[
            styles.themeControlCard,
            {
              backgroundColor: guideHovered ? colors.primarySoft : colors.surfaceSubtle,
              borderColor: colors.border,
              ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Abrir guía interactiva del sistema"
          testID="sidebar-onboarding-tour-btn"
          hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
        >
          <View style={styles.themeControlLeft}>
            <Icon name="book_open" size={15} color={colors.primary} />
            <Text style={[styles.themeControlText, { color: colors.text }]}>
              Guía del Sistema
            </Text>
          </View>
          <View
            style={[
              styles.themeModePill,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.themeModePillText, { color: colors.primaryDark }]}>
              Tour
            </Text>
          </View>
        </Pressable>

        <Pressable
          onPress={handleLogout}
          onHoverIn={() => setLogoutHovered(true)}
          onHoverOut={() => setLogoutHovered(false)}
          style={[
            styles.logoutBtn,
            {
              backgroundColor: logoutHovered ? '#FBECEA' : colors.dangerSoft,
              borderColor: '#F3C5C0',
              ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Cerrar sesión"
        >
          <Icon name="log_out" size={15} color={colors.danger} />
          <Text style={[styles.logoutText, { color: colors.danger }]}>
            Cerrar Sesión
          </Text>
        </Pressable>
      </View>

      {/* Modal de Guía de Primer Uso */}
      <OnboardingGuideModal
        visible={isGuideModalVisible}
        onClose={() => setIsGuideModalVisible(false)}
        role={role}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    width: 260,
    borderRightWidth: 1, // 1px hairline border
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
    borderBottomWidth: 1, // 1px hairline border
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderWidth: 1, // 1px hairline border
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
  rolePillText: {
    fontFamily: Fonts.body,
    fontSize: 9,
    fontWeight: '700',
  },
  userDniText: {
    fontFamily: Fonts.mono,
    fontSize: 10,
    fontWeight: '600',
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
  navIconBox: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
  },
  navItemTexts: {
    flex: 1,
  },
  navItemLabel: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  navItemSub: {
    fontFamily: Fonts.body,
    fontSize: 10,
    fontWeight: '500',
    marginTop: 1,
  },
  activeIndicatorBar: {
    position: 'absolute',
    right: 0,
    top: 6,
    bottom: 6,
    width: 3,
    borderRadius: 1.5,
  },
  itemBadge: {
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
    borderTopWidth: 1, // 1px hairline border
    gap: 6,
  },
  quickActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  quickActionText: {
    fontFamily: Fonts.body,
    fontSize: 11,
    fontWeight: '700',
  },
  quickActionBtnSec: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  quickActionTextSec: {
    fontFamily: Fonts.body,
    fontSize: 11,
    fontWeight: '700',
  },
  footer: {
    paddingTop: Spacing.sm,
    borderTopWidth: 1, // 1px hairline border
    gap: Spacing.xs + 2,
  },
  telemetryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1, // 1px hairline border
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
  telemetryStatusText: {
    fontFamily: Fonts.body,
    fontSize: 11,
    fontWeight: '600',
  },
  telemetrySyncBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1, // 1px hairline border
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeControlCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
    borderWidth: 1, // 1px hairline border
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    marginTop: Spacing.xs,
    marginBottom: Spacing.xs,
  },
  themeControlLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  themeControlText: {
    fontFamily: Fonts.body,
    fontSize: 11,
    fontWeight: '600',
  },
  themeModePill: {
    borderWidth: 1, // 1px hairline border
    borderRadius: Radius.xs,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  themeModePillText: {
    fontFamily: Fonts.body,
    fontSize: 10,
    fontWeight: '700',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    borderWidth: 1, // 1px hairline border
  },
  logoutText: {
    fontFamily: Fonts.body,
    fontSize: 11,
    fontWeight: '700',
  },
});

export default DesktopSidebar;
