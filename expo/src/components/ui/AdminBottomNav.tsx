// expo/src/components/ui/AdminBottomNav.tsx
// Barra de Navegación Inferior Ergonómica de 64px para Administrador (<1024px)
// Andean Botanical Precision - Cero Emojis - Cero Em-Dashes - Iconografía Vectorial Unificada (Lucide)
// Cumple con VAL-ADMIN-NAV-001 y objetivos táctiles mínimos de 44x44px (WCAG 2.5.5)

import React, { useState } from 'react';
import {
  View,
  Pressable,
  Modal,
  StyleSheet,
  Platform,
  ScrollView,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useRouter, usePathname, type Href } from 'expo-router';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Fonts, Shadows } from '../../theme/tokens';
import { Icon, type SemanticIconName } from '../../theme/icons';
import { useApp } from '../../context/AppProvider';
import { useToast } from '../../context/ToastContext';
import { OnboardingGuideModal } from '../modals/OnboardingGuideModal';
import { CalligraphRNText as Text } from './CalligraphText';

export interface AdminBottomNavProps {
  style?: StyleProp<ViewStyle>;
}

interface BottomNavItem {
  id: string;
  label: string;
  subtitle?: string;
  iconName: SemanticIconName;
  route?: Href;
  isAction?: boolean;
}

interface SheetDestinationItem {
  id: string;
  title: string;
  subtitle: string;
  iconName: SemanticIconName;
  route: Href;
  activeMatch: string;
}

export function AdminBottomNav({ style }: AdminBottomNavProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { colors, isDark, toggleTheme } = useTheme() as ReturnType<typeof useTheme> & {
    colors: ReturnType<typeof useTheme>['colors'] & {
      overlay?: string;
    };
  };
  const { syncNow, logout } = useApp();
  const toast = useToast();

  const [isMoreSheetOpen, setIsMoreSheetOpen] = useState(false);
  const [isGuideModalVisible, setIsGuideModalVisible] = useState(false);

  // 5 Destinos ergonómicos oficiales (VAL-ADMIN-NAV-001)
  const navItems: BottomNavItem[] = [
    {
      id: 'inicio',
      label: 'Inicio',
      subtitle: 'Resumen',
      iconName: 'layout_dashboard',
      route: '/(admin)',
    },
    {
      id: 'productores',
      label: 'Productores',
      iconName: 'users',
      route: '/(admin)/producers',
    },
    {
      id: 'parcelas',
      label: 'Parcelas',
      iconName: 'map_pin',
      route: '/(admin)/parcels',
    },
    {
      id: 'lotes',
      label: 'Lotes',
      iconName: 'lote_qr',
      route: '/(admin)/lots',
    },
    {
      id: 'mas',
      label: 'Más',
      iconName: 'more',
      isAction: true,
    },
  ];

  const coreSheetDestinations: SheetDestinationItem[] = [
    {
      id: 'schedules',
      title: 'Programación de Labores',
      subtitle: 'Planificación, retrasos, repeticiones y correcciones',
      iconName: 'calendar',
      route: '/(admin)/schedules',
      activeMatch: 'schedules',
    },
    {
      id: 'market',
      title: 'Acceso a Mercados',
      subtitle: 'Certificaciones, compradores y oportunidades QR',
      iconName: 'stats',
      route: '/(admin)/market',
      activeMatch: 'market',
    },
    {
      id: 'reports',
      title: 'Reportes y Exportación',
      subtitle: 'Reportes por productor, parcela y lote en Excel',
      iconName: 'spreadsheet',
      route: '/(admin)/reports',
      activeMatch: 'reports',
    },
    {
      id: 'users',
      title: 'Usuarios y Accesos',
      subtitle: 'Padrón de cuentas, credenciales y roles del sistema',
      iconName: 'user',
      route: '/(admin)/users',
      activeMatch: 'users',
    },
    {
      id: 'settings',
      title: 'Configuración del Sistema',
      subtitle: 'Entorno de pruebas/producción, mantenimiento y temas',
      iconName: 'settings',
      route: '/(admin)/settings',
      activeMatch: 'settings',
    },
  ];

  const thesisSheetDestination: SheetDestinationItem = {
    id: 'research',
    title: 'Investigación Científica - Investigación (Tesis)',
    subtitle: 'Módulo aislado: Pretest y Postest, matriz N=14 y SPSS',
    iconName: 'research',
    route: '/(admin)/research',
    activeMatch: 'research',
  };

  // Comprobar si un ítem está activo
  const isItemActive = (item: BottomNavItem): boolean => {
    if (item.id === 'inicio') {
      return pathname === '/(admin)';
    }
    if (item.id === 'productores') {
      return pathname.includes('producers');
    }
    if (item.id === 'parcelas') {
      return pathname.includes('parcels');
    }
    if (item.id === 'lotes') {
      return pathname.includes('lots');
    }
    if (item.id === 'mas') {
      return (
        isMoreSheetOpen ||
        pathname.includes('users') ||
        pathname.includes('research') ||
        pathname.includes('settings') ||
        pathname.includes('schedules') ||
        pathname.includes('market') ||
        pathname.includes('reports')
      );
    }
    return false;
  };

  const handleItemPress = (item: BottomNavItem) => {
    if (item.isAction) {
      setIsMoreSheetOpen(true);
      return;
    }
    if (item.route) {
      router.push(item.route);
    }
  };

  const handleNavigateFromSheet = (route: Href) => {
    setIsMoreSheetOpen(false);
    router.push(route);
  };

  const handleLogoutFromSheet = () => {
    setIsMoreSheetOpen(false);
    toast.confirm({
      title: 'Cerrar Sesión',
      message:
        '¿Está seguro de que desea salir del sistema de administración? Los datos guardados permanecen seguros.',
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

  const handleSyncFromSheet = async () => {
    toast.info('Sincronizando', 'Consultando datos actualizados al servidor central...');
    try {
      const res = await syncNow();
      if (res.ok) {
        toast.success('Sincronizado', 'Datos actualizados con el servidor central.');
      } else {
        toast.warning(
          'Modo Sin Cobertura',
          res.error || 'No se pudo conectar con el servidor. Datos resguardados localmente.'
        );
      }
    } catch {
      toast.error('Error', 'Fallo al sincronizar con el servidor.');
    }
  };

  return (
    <>
      {/* Barra Inferior Fija de 64px (VAL-ADMIN-NAV-001) */}
      <View
        style={[
          styles.bottomBarContainer,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
          },
          style,
        ]}
      >
        {navItems.map((item) => {
          const active = isItemActive(item);
          return (
            <Pressable
              key={item.id}
              onPress={() => handleItemPress(item)}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              accessibilityState={{ selected: active }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={({ pressed }) => [
                styles.navTabButton,
                active && {
                  backgroundColor: colors.primarySoft,
                },
                pressed && {
                  opacity: 0.85,
                  transform: [{ scale: 0.97 }],
                },
              ]}
            >
              {/* Indicador superior de estado activo */}
              <View
                style={[
                  styles.topIndicator,
                  {
                    backgroundColor: active ? colors.primary : 'transparent',
                  },
                ]}
              />

              <View style={styles.iconContainer}>
                <Icon
                  name={item.iconName}
                  size={19}
                  color={active ? colors.primary : colors.textSecondary}
                />
              </View>

              <Text
                style={[
                  styles.tabLabel,
                  {
                    color: active ? colors.primary : colors.textSecondary,
                    fontWeight: active ? '600' : '500',
                  },
                ]}
                numberOfLines={1}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Slide-Up Sheet Accesible para Rutas Secundarias (VAL-ADMIN-NAV-001) */}
      <Modal
        visible={isMoreSheetOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsMoreSheetOpen(false)}
      >
        <Pressable
          style={[
            styles.modalBackdrop,
            { backgroundColor: colors.overlay || colors.surfaceDim },
          ]}
          onPress={() => setIsMoreSheetOpen(false)}
        >
          <Pressable
            style={[
              styles.sheetContainer,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
            onPress={(e) => {
              e.stopPropagation();
            }}
          >
            {/* Agarradera / Drag Handle superior */}
            <View style={styles.dragHandleContainer}>
              <View
                style={[
                  styles.dragHandle,
                  { backgroundColor: colors.borderStrong },
                ]}
              />
            </View>

            {/* Cabecera del Panel Más */}
            <View
              style={[
                styles.sheetHeader,
                { borderBottomColor: colors.border },
              ]}
            >
              <View style={styles.sheetHeaderLeft}>
                <Icon name="menu" size={18} color={colors.primary} />
                <View>
                  <Text style={[styles.sheetTitle, { color: colors.text }]}>
                    Accesos Rápidos y Sistema
                  </Text>
                  <Text
                    style={[
                      styles.sheetSubtitle,
                      { color: colors.textSecondary },
                    ]}
                  >
                    Módulos de administración - Andarapa OS
                  </Text>
                </View>
              </View>

              <Pressable
                onPress={() => setIsMoreSheetOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Cerrar panel"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                style={({ pressed }) => [
                  styles.sheetCloseButton,
                  {
                    backgroundColor: pressed
                      ? colors.surfaceSubtle
                      : 'transparent',
                    borderColor: colors.border,
                  },
                ]}
              >
                <Icon name="close" size={16} color={colors.textSecondary} />
              </Pressable>
            </View>

            {/* Lista de Enlaces Directos Secundarios */}
            <ScrollView
              style={styles.sheetScroll}
              contentContainerStyle={styles.sheetScrollContent}
              showsVerticalScrollIndicator={false}
            >
              <Text style={[styles.sheetSectionLabel, { color: colors.textMuted }]}>
                ADMINISTRACIÓN DEL SISTEMA
              </Text>

              {coreSheetDestinations.map((dest) => {
                const isDestActive = pathname.includes(dest.activeMatch);
                return (
                  <Pressable
                    key={dest.id}
                    onPress={() => handleNavigateFromSheet(dest.route)}
                    accessibilityRole="button"
                    accessibilityLabel={dest.title}
                    style={({ pressed }) => [
                      styles.menuItemRow,
                      {
                        backgroundColor: isDestActive
                          ? colors.primarySoft
                          : colors.surface,
                        borderColor: isDestActive
                          ? colors.primary
                          : colors.border,
                      },
                      pressed && styles.menuItemPressed,
                    ]}
                  >
                    <Icon
                      name={dest.iconName}
                      size={18}
                      color={isDestActive ? colors.primary : colors.textSecondary}
                    />
                    <View style={styles.menuItemContent}>
                      <Text
                        style={[
                          styles.menuItemTitle,
                          {
                            color: isDestActive ? colors.primary : colors.text,
                          },
                        ]}
                      >
                        {dest.title}
                      </Text>
                      <Text
                        style={[
                          styles.menuItemDesc,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {dest.subtitle}
                      </Text>
                    </View>
                    <Icon
                      name="chevron_right"
                      size={16}
                      color={colors.textMuted}
                    />
                  </Pressable>
                );
              })}

              {/* Guía del Sistema (VAL-ONBOARD-001) */}
              <Pressable
                onPress={() => {
                  setIsMoreSheetOpen(false);
                  setIsGuideModalVisible(true);
                }}
                accessibilityRole="button"
                accessibilityLabel="Guía del Sistema"
                testID="admin-bottom-nav-guide-btn"
                style={({ pressed }) => [
                  styles.menuItemRow,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                  pressed && styles.menuItemPressed,
                ]}
              >
                <Icon name="book_open" size={18} color={colors.textSecondary} />
                <View style={styles.menuItemContent}>
                  <Text style={[styles.menuItemTitle, { color: colors.text }]}>
                    Guía del Sistema
                  </Text>
                  <Text
                    style={[
                      styles.menuItemDesc,
                      { color: colors.textSecondary },
                    ]}
                  >
                    Recorrido interactivo de funciones clave para administración
                  </Text>
                </View>
                <Icon
                  name="chevron_right"
                  size={16}
                  color={colors.textMuted}
                />
              </Pressable>

              {/* Sección Separada Exclusiva para Tesis e Investigación */}
              <View style={[styles.thesisSheetSection, { borderTopColor: colors.border }]}>
                <Text style={[styles.sheetSectionLabel, { color: colors.textMuted }]}>
                  MÓDULO DE TESIS E INVESTIGACIÓN (AISLADO)
                </Text>

                {(() => {
                  const isThesisActive = pathname.includes(thesisSheetDestination.activeMatch);
                  return (
                    <Pressable
                      onPress={() => handleNavigateFromSheet(thesisSheetDestination.route)}
                      accessibilityRole="button"
                      accessibilityLabel={thesisSheetDestination.title}
                      style={({ pressed }) => [
                        styles.menuItemRow,
                        {
                          backgroundColor: isThesisActive
                            ? colors.primarySoft
                            : colors.surfaceSubtle,
                          borderColor: isThesisActive
                            ? colors.primary
                            : colors.border,
                        },
                        pressed && styles.menuItemPressed,
                      ]}
                    >
                      <Icon
                        name={thesisSheetDestination.iconName}
                        size={18}
                        color={isThesisActive ? colors.primary : colors.textSecondary}
                      />
                      <View style={styles.menuItemContent}>
                        <Text
                          style={[
                            styles.menuItemTitle,
                            {
                              color: isThesisActive ? colors.primary : colors.text,
                            },
                          ]}
                        >
                          {thesisSheetDestination.title}
                        </Text>
                        <Text
                          style={[
                            styles.menuItemDesc,
                            { color: colors.textSecondary },
                          ]}
                        >
                          {thesisSheetDestination.subtitle}
                        </Text>
                      </View>
                      <Icon
                        name="chevron_right"
                        size={16}
                        color={colors.textMuted}
                      />
                    </Pressable>
                  );
                })()}
              </View>

              {/* Acciones Rápidas del Sistema */}
              <View style={[styles.quickActionsSection, { borderTopColor: colors.border }]}>
                <View style={styles.quickActionsRow}>
                  {/* Sincronizar Datos Ahora */}
                  <Pressable
                    onPress={handleSyncFromSheet}
                    accessibilityRole="button"
                    accessibilityLabel="Sincronizar Datos Ahora"
                    style={({ pressed }) => [
                      styles.quickActionBtn,
                      {
                        backgroundColor: colors.surfaceSubtle,
                        borderColor: colors.border,
                      },
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    <Icon name="sync" size={15} color={colors.primary} />
                    <Text
                      style={[
                        styles.quickActionText,
                        { color: colors.text },
                      ]}
                      numberOfLines={1}
                    >
                      Sincronizar Datos Ahora
                    </Text>
                  </Pressable>

                  {/* Conmutar Tema */}
                  <Pressable
                    onPress={toggleTheme}
                    accessibilityRole="button"
                    accessibilityLabel="Cambiar tema"
                    style={({ pressed }) => [
                      styles.quickActionBtn,
                      {
                        backgroundColor: colors.surfaceSubtle,
                        borderColor: colors.border,
                      },
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    <Icon
                      name={isDark ? 'sun' : 'moon'}
                      size={15}
                      color={isDark ? colors.warning : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.quickActionText,
                        { color: colors.text },
                      ]}
                      numberOfLines={1}
                    >
                      {isDark ? 'Modo Claro' : 'Modo Oscuro'}
                    </Text>
                  </Pressable>

                  {/* Cerrar Sesión */}
                  <Pressable
                    onPress={handleLogoutFromSheet}
                    accessibilityRole="button"
                    accessibilityLabel="Cerrar Sesión"
                    style={({ pressed }) => [
                      styles.quickActionBtn,
                      {
                        backgroundColor: colors.dangerSoft,
                        borderColor: colors.border,
                      },
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    <Icon name="logout" size={15} color={colors.danger} />
                    <Text
                      style={[
                        styles.quickActionText,
                        { color: colors.danger },
                      ]}
                      numberOfLines={1}
                    >
                      Cerrar Sesión
                    </Text>
                  </Pressable>
                </View>
              </View>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Modal de Guía de Primer Uso */}
      <OnboardingGuideModal
        visible={isGuideModalVisible}
        onClose={() => setIsGuideModalVisible(false)}
        role="admin"
      />
    </>
  );
}

const styles = StyleSheet.create({
  bottomBarContainer: {
    height: 64,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: Spacing.xs,
    paddingBottom: Platform.OS === 'web' ? 0 : 4,
    ...Platform.select({
      web: {
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 50,
        width: '100%',
      } as any,
    }),
  },
  navTabButton: {
    minWidth: 56,
    minHeight: 52,
    flex: 1,
    maxWidth: 84,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: Radius.sm,
    position: 'relative',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  topIndicator: {
    width: 18,
    height: 2,
    borderRadius: Radius.full,
    marginBottom: 3,
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 22,
  },
  tabLabel: {
    fontSize: 10,
    fontFamily: Fonts.body,
    marginTop: 2,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    maxHeight: '80%',
    ...Shadows.dialog,
    paddingBottom: Platform.OS === 'web' ? Spacing.md : Spacing.xl,
  },
  dragHandleContainer: {
    alignItems: 'center',
    paddingTop: Spacing.xs + 2,
    paddingBottom: Spacing.xs,
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: Radius.full,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
  },
  sheetHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  sheetTitle: {
    fontFamily: Fonts.heading,
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  sheetSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 11,
    marginTop: 1,
  },
  sheetCloseButton: {
    width: 36,
    height: 36,
    minWidth: 36,
    minHeight: 36,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  sheetScroll: {
    maxHeight: 420,
  },
  sheetScrollContent: {
    padding: Spacing.base,
    gap: Spacing.xs + 2,
  },
  sheetSectionLabel: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  thesisSheetSection: {
    marginTop: Spacing.xs,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    gap: Spacing.xs + 2,
  },
  menuItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 50,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.sm,
    borderWidth: 1,
    gap: Spacing.sm + 2,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  menuItemPressed: {
    opacity: 0.85,
  },
  menuItemContent: {
    flex: 1,
  },
  menuItemTitle: {
    fontFamily: Fonts.heading,
    fontSize: 13,
    fontWeight: '600',
  },
  menuItemDesc: {
    fontFamily: Fonts.body,
    fontSize: 11,
    marginTop: 1,
  },
  quickActionsSection: {
    marginTop: Spacing.xs,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
  },
  quickActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  quickActionBtn: {
    flex: 1,
    minWidth: 110,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
    paddingHorizontal: Spacing.sm,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  quickActionText: {
    fontFamily: Fonts.body,
    fontSize: 11,
    fontWeight: '600',
  },
});
