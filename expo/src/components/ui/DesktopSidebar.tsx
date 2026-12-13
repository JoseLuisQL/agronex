// expo/src/components/ui/DesktopSidebar.tsx
// Barra Lateral de Escritorio (Desktop Sidebar) - Andean Clarity System (Enterprise Agritech OS)
// Activación automática en pantallas >= 1024px (VAL-CROSS-001)
// Borde hairline de 1px, estética minimalista Linear/Things-3 con indicador lateral de 2px
// REGLA INMUTABLE: Cero emojis - Iconografía vectorial unificada (Lucide)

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
import { useApp } from '../../context/AppProvider';
import { useToast } from '../../context/ToastContext';
import { useTheme } from '../../theme/ThemeProvider';
import { useResponsive } from '../../theme/useResponsive';
import { Radius, Spacing, Fonts } from '../../theme/tokens';
import { Icon, type SemanticIconName } from '../../theme/icons';
import { UserAvatar } from '../UserAvatar';
import { AgronexLogo } from '../AgronexLogo';
import { AgroIcon, type AgroIconName } from '../AgroIcon';
import { OnboardingGuideModal } from '../modals/OnboardingGuideModal';
import { CalligraphInline } from './CalligraphText';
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
  subtitle?: string;
  iconName: SemanticIconName | string;
  materialIcon?: string;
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
  const { colors } = useTheme();
  const [isHovered, setIsHovered] = useState(false);
  const active = item.isActive;

  const iconColor = active
    ? colors.primaryText
    : isHovered
    ? colors.text
    : colors.textSecondary;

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
                transition: 'background-color 140ms ease',
              } as any)
            : {}),
        },
      ]}
    >
      {/* Barra de acento izquierda de 2px */}
      {active && (
        <View
          style={[
            styles.activeIndicatorBar,
            {
              backgroundColor: colors.primaryText,
            },
          ]}
        />
      )}

      {/* Icono directo sin contenedor anidado */}
      <View style={styles.navIconWrap}>
        {item.agroIcon ? (
          <AgroIcon name={item.agroIcon} size={18} color={iconColor} />
        ) : (
          <Icon name={item.iconName as any} size={18} color={iconColor} />
        )}
      </View>

      {/* Etiqueta en una sola línea limpia */}
      <Text
        style={[
          styles.navItemLabel,
          {
            color: active ? colors.primaryText : colors.text,
            fontWeight: active ? '600' : '500',
          },
        ]}
        numberOfLines={1}
      >
        {item.label}
      </Text>

      {/* Badge numérico opcional (ej. cola offline pendiente) */}
      {item.badgeCount && item.badgeCount > 0 ? (
        <View style={[styles.itemBadge, { backgroundColor: colors.primary }]}>
          <Text style={[styles.itemBadgeText, { color: colors.onPrimary }]}>
            <CalligraphInline variant="number" animation="snappy">
              {item.badgeCount}
            </CalligraphInline>
          </Text>
        </View>
      ) : null}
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
  const { colors, isDark, toggleTheme } = useTheme() as ReturnType<typeof useTheme> & {
    colors: ReturnType<typeof useTheme>['colors'] & {
      dangerBorder?: string;
    };
  };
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

  const adminCoreNavItems: NavItem[] = [
    {
      label: 'Resumen',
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
      label: 'Parcelas',
      subtitle: 'Catastro georreferenciado',
      iconName: 'map_pin',
      materialIcon: 'map',
      route: '/(admin)/parcels',
      isActive: pathname.includes('parcels'),
    },
    {
      label: 'Lotes',
      subtitle: 'Trazabilidad por lote',
      iconName: 'lote_qr',
      materialIcon: 'qr-code-2',
      route: '/(admin)/lots',
      isActive: pathname.includes('lots'),
    },
    {
      label: 'Programación',
      subtitle: 'Control de labores',
      iconName: 'calendar',
      materialIcon: 'schedule',
      route: '/(admin)/schedules' as Href,
      isActive: pathname.includes('schedules'),
    },
    {
      label: 'Mercados',
      subtitle: 'Certificaciones y compradores',
      iconName: 'stats',
      materialIcon: 'analytics',
      route: '/(admin)/market' as Href,
      isActive: pathname.includes('market'),
    },
    {
      label: 'Reportes',
      subtitle: 'Exportación Excel',
      iconName: 'spreadsheet',
      materialIcon: 'table-chart',
      route: '/(admin)/reports' as Href,
      isActive: pathname.includes('reports'),
    },
    {
      label: 'Usuarios',
      subtitle: 'Roles y credenciales',
      iconName: 'user',
      materialIcon: 'manage-accounts',
      route: '/(admin)/users',
      isActive: pathname.includes('users'),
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

  const adminThesisNavItems: NavItem[] = [
    {
      label: 'Investigación',
      subtitle: 'Evaluaciones Pre/Postest N=14',
      iconName: 'research',
      materialIcon: 'science',
      route: '/(admin)/research',
      isActive: pathname.includes('research'),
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
      iconName: 'lote_qr',
      materialIcon: 'grid-view',
      route: `/(productor)/lot/${firstLotId}`,
      isActive: pathname.includes('/lot/'),
    },
    {
      label: 'Registrar Labor',
      subtitle: 'Cuaderno de campo',
      iconName: 'book_open',
      materialIcon: 'menu-book',
      route: '/(productor)/register-activity',
      isActive: pathname.includes('register-activity'),
    },
    {
      label: 'Certificaciones',
      subtitle: 'Autoevaluación y evidencias',
      iconName: 'shield-check',
      materialIcon: 'verified',
      route: '/(productor)/certifications',
      isActive: pathname.includes('certifications'),
    },
    {
      label: 'Sincronización',
      subtitle: pendingCount > 0 ? `${pendingCount} pendiente(s)` : 'Al día',
      iconName: 'sync',
      materialIcon: 'sync',
      route: '/(productor)/offline-queue',
      isActive: pathname.includes('offline-queue'),
      badgeCount: pendingCount,
    },
  ];

  const navItems = role === 'admin' ? adminCoreNavItems : productorNavItems;
  const adminOperationNavItems = adminCoreNavItems.filter((item) =>
    ['Resumen', 'Productores', 'Parcelas', 'Lotes', 'Programación', 'Mercados'].includes(item.label)
  );
  const adminAnalysisNavItems = [
    ...adminCoreNavItems.filter((item) => item.label === 'Reportes'),
    ...adminThesisNavItems,
  ];
  const adminSystemNavItems = adminCoreNavItems.filter((item) =>
    ['Usuarios', 'Configuración'].includes(item.label)
  );

  return (
    <View
      style={[
        styles.sidebar,
        {
          backgroundColor: colors.surfaceSubtle,
          borderRightColor: colors.border,
        },
        style,
      ]}
    >
      {/* 1. Cabecera de Marca AGRONEX */}
      <View style={[styles.brandContainer, { borderBottomColor: colors.border }]}>
        <AgronexLogo
          variant="horizontal"
          height={30}
          showTagline={false}
          theme={isDark ? 'dark' : 'light'}
          style={{ alignSelf: 'flex-start' }}
        />
      </View>

      {/* 2. Perfil Compacto del Usuario Activo */}
      <View
        style={[
          styles.userRow,
          {
            borderBottomColor: colors.border,
          },
        ]}
      >
        <UserAvatar
          uri={(user as { avatar?: string } | null)?.avatar || null}
          size={34}
          role={role as UserRole}
          name={user?.name || (role === 'admin' ? 'Administrador' : 'Productor')}
          isOnline={isOnline}
          showOnlinePip={true}
        />
        <View style={styles.userInfo}>
          <Text style={[styles.userName, { color: colors.text }]} numberOfLines={1}>
            {user?.name || (role === 'admin' ? 'Administrador' : 'Productor')}
          </Text>
          <Text style={[styles.userMeta, { color: colors.textSecondary }]} numberOfLines={1}>
            {role === 'admin' ? 'Admin' : 'Productor'} - DNI {user?.dni || '---'}
          </Text>
        </View>
      </View>

      {/* 3. Navegación Principal */}
      <View style={styles.navSection}>
        <ScrollView style={styles.navList} showsVerticalScrollIndicator={false}>
          {role === 'admin' ? (
            <>
              <Text style={[styles.navGroupHeader, { color: colors.textMuted }]}>
                OPERACIÓN
              </Text>
              {adminOperationNavItems.map((item) => (
                <NavItemButton
                  key={item.label}
                  item={item}
                  onPress={() => router.push(item.route)}
                />
              ))}

              <View style={[styles.thesisGroupSection, { borderTopColor: colors.border }]}>
                <Text style={[styles.navGroupHeader, { color: colors.textMuted }]}>
                  ANÁLISIS
                </Text>
                {adminAnalysisNavItems.map((item) => (
                  <NavItemButton
                    key={item.label}
                    item={item}
                    onPress={() => router.push(item.route)}
                  />
                ))}
              </View>

              <View style={[styles.thesisGroupSection, { borderTopColor: colors.border }]}>
                <Text style={[styles.navGroupHeader, { color: colors.textMuted }]}>
                  SISTEMA
                </Text>
                {adminSystemNavItems.map((item) => (
                  <NavItemButton
                    key={item.label}
                    item={item}
                    onPress={() => router.push(item.route)}
                  />
                ))}
              </View>
            </>
          ) : (
            navItems.map((item) => (
              <NavItemButton
                key={item.label}
                item={item}
                onPress={() => router.push(item.route)}
              />
            ))
          )}

          {role === 'admin' && onNewParcelLotPress && (
            <View style={[styles.quickActionsContainer, { borderTopColor: colors.border }]}>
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
                <Text style={[styles.quickActionText, { color: colors.primary }]}>
                  Nueva Parcela / Lote
                </Text>
              </Pressable>
            </View>
          )}
        </ScrollView>
      </View>

      {/* 4. Pie Compacto del Sidebar: Estado, Utilidades y Sesión */}
      <View style={[styles.footer, { borderTopColor: colors.border }]}>
        <View style={styles.footerTopRow}>
          <View style={styles.telemetryStatusRow}>
            <View
              style={[
                styles.telemetryDot,
                {
                  backgroundColor: isOnline ? colors.online : colors.warning,
                },
              ]}
            />
            <Text
              style={[styles.telemetryStatusText, { color: colors.textSecondary }]}
              numberOfLines={1}
            >
              <CalligraphInline variant={pendingCount > 0 ? 'number' : 'text'} animation="smooth">
                {pendingCount > 0
                  ? `${pendingCount} pendiente(s)`
                  : isOnline
                  ? 'Conectado'
                  : 'Sin conexión'}
              </CalligraphInline>
            </Text>
          </View>

          <View style={styles.utilityIconRow}>
            {/* Sincronizar */}
            <Pressable
              onPress={async () => {
                const res = await syncNow();
                if (res.ok) {
                  toast.success('Sincronizado', 'Datos actualizados con el servidor.');
                } else if (res.status !== 401) {
                  const rawErr = (res.error || '').trim();
                  const isCleanMsg = rawErr.length >= 12 && !/^(.)\1{2,}$/i.test(rawErr);
                  toast.warning(
                    res.status === 503 ? 'Mantenimiento activo' : 'Modo local activo',
                    isCleanMsg ? rawErr : 'Sin señal con el servidor central.'
                  );
                }
              }}
              disabled={isSyncing}
              onHoverIn={() => setSyncHovered(true)}
              onHoverOut={() => setSyncHovered(false)}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              style={[
                styles.utilityIconBtn,
                {
                  backgroundColor: syncHovered ? colors.surfaceSubtle : 'transparent',
                  borderColor: colors.border,
                  ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Sincronizar ahora"
            >
              <Icon
                name="sync"
                size={15}
                color={isSyncing ? colors.primaryText : colors.textSecondary}
              />
            </Pressable>

            {/* Conmutador de Tema */}
            <Pressable
              onPress={toggleTheme}
              onHoverIn={() => setThemeHovered(true)}
              onHoverOut={() => setThemeHovered(false)}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              style={[
                styles.utilityIconBtn,
                {
                  backgroundColor: themeHovered ? colors.surfaceSubtle : 'transparent',
                  borderColor: colors.border,
                  ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            >
              <Icon
                name={isDark ? 'sun' : 'moon'}
                size={15}
                color={isDark ? colors.warning : colors.textSecondary}
              />
            </Pressable>

            {/* Guía Interactiva */}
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
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              style={[
                styles.utilityIconBtn,
                {
                  backgroundColor: guideHovered ? colors.surfaceSubtle : 'transparent',
                  borderColor: colors.border,
                  ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Abrir guía interactiva del sistema"
              testID="sidebar-help-tour-btn"
            >
              <Icon name="book_open" size={15} color={colors.textSecondary} />
            </Pressable>
          </View>
        </View>

        <Pressable
          onPress={handleLogout}
          onHoverIn={() => setLogoutHovered(true)}
          onHoverOut={() => setLogoutHovered(false)}
          style={[
            styles.logoutBtn,
            {
              backgroundColor: logoutHovered ? colors.dangerSoft : 'transparent',
              borderColor: logoutHovered ? colors.dangerBorder || colors.danger : colors.border,
              ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Cerrar sesión"
        >
          <Icon name="logout" size={15} color={colors.danger} />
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
    width: 248,
    borderRightWidth: 1,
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
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.sm + 2,
    borderBottomWidth: 1,
    marginBottom: Spacing.sm,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontFamily: Fonts.heading,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  userMeta: {
    fontFamily: Fonts.body,
    fontSize: 11,
    marginTop: 1,
  },
  navSection: {
    flex: 1,
  },
  navList: {
    flex: 1,
  },
  navGroupHeader: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    letterSpacing: 0.6,
    paddingHorizontal: Spacing.sm + 2,
    paddingTop: 4,
    paddingBottom: 6,
  },
  thesisGroupSection: {
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    paddingVertical: 8,
    paddingHorizontal: Spacing.sm + 2,
    borderRadius: Radius.sm,
    marginBottom: 2,
    position: 'relative',
  },
  navIconWrap: {
    width: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
  },
  navItemLabel: {
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: 14,
    letterSpacing: -0.1,
  },
  activeIndicatorBar: {
    position: 'absolute',
    left: 0,
    top: 7,
    bottom: 7,
    width: 2,
    borderRadius: 1,
  },
  itemBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radius.full,
    marginLeft: 6,
  },
  itemBadgeText: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  quickActionsContainer: {
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    gap: 6,
  },
  quickActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 36,
    paddingVertical: 7,
    paddingHorizontal: Spacing.sm + 2,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  quickActionText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '600',
  },
  footer: {
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    gap: Spacing.xs + 2,
  },
  footerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 36,
  },
  telemetryStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    marginRight: Spacing.xs,
  },
  telemetryDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  telemetryStatusText: {
    fontFamily: Fonts.body,
    fontSize: 11,
    fontWeight: '500',
  },
  utilityIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  utilityIconBtn: {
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
    justifyContent: 'center',
    gap: 6,
    minHeight: 36,
    paddingVertical: 7,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  logoutText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '600',
  },
});

export default DesktopSidebar;
