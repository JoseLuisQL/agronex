// expo/src/components/ui/AdminBottomNav.tsx
// Barra de Navegación Inferior Ergonómica de 64px para Administrador (<1024px)
// Andean Botanical Precision • Cero Emojis • Cero Em-Dashes • Iconografía Vectorial Unificada (Lucide)
// Cumple con VAL-ADMIN-NAV-001 y objetivos táctiles mínimos de 44x44px (WCAG 2.5.5)

import React, { useState } from 'react';
import {
  View,
  Text,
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

export interface AdminBottomNavProps {
  style?: StyleProp<ViewStyle>;
}

interface BottomNavItem {
  id: string;
  label: string;
  iconName: SemanticIconName;
  route?: Href;
  isAction?: boolean;
}

export function AdminBottomNav({ style }: AdminBottomNavProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { colors, isDark, toggleTheme } = useTheme();
  const { user, isOnline, syncNow, logout } = useApp();
  const toast = useToast();

  const [isMoreSheetOpen, setIsMoreSheetOpen] = useState(false);
  const [isGuideModalVisible, setIsGuideModalVisible] = useState(false);

  // 5 Destinos ergonómicos oficiales (VAL-ADMIN-NAV-001)
  const navItems: BottomNavItem[] = [
    {
      id: 'inicio',
      label: 'Inicio',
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
        pathname.includes('settings')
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
                  transform: [{ scale: 0.96 }],
                },
              ]}
            >
              {/* Indicador superior de estado activo */}
              {active ? (
                <View
                  style={[
                    styles.activeTopPill,
                    { backgroundColor: colors.primary },
                  ]}
                />
              ) : (
                <View style={styles.inactiveTopPill} />
              )}

              <View style={styles.iconContainer}>
                <Icon
                  name={item.iconName}
                  size={20}
                  color={active ? colors.primaryDark : colors.textSecondary}
                />
              </View>

              <Text
                style={[
                  styles.tabLabel,
                  {
                    color: active ? colors.primaryDark : colors.textSecondary,
                    fontWeight: active ? '700' : '600',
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
          style={styles.modalBackdrop}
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
                    <View
                      style={[
                        styles.sheetHeaderIconBox,
                        {
                          backgroundColor: colors.primarySoft,
                          borderColor: colors.primaryBorder,
                        },
                      ]}
                    >
                      <Icon name="menu" size={18} color={colors.primary} />
                    </View>
                    <View>
                      <Text
                        style={[styles.sheetTitle, { color: colors.text }]}
                      >
                        Módulos y Herramientas
                      </Text>
                      <Text
                        style={[
                          styles.sheetSubtitle,
                          { color: colors.textSecondary },
                        ]}
                      >
                        Accesos directos de administración • Andarapa OS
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
                          ? colors.border
                          : colors.surfaceSubtle,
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
                  {/* Destino 1: Usuarios y Accesos */}
                  <Pressable
                    onPress={() => handleNavigateFromSheet('/(admin)/users')}
                    accessibilityRole="button"
                    accessibilityLabel="Usuarios y Accesos"
                    style={({ pressed }) => [
                      styles.menuItemCard,
                      {
                        backgroundColor: pathname.includes('users')
                          ? colors.primarySoft
                          : colors.surfaceSubtle,
                        borderColor: pathname.includes('users')
                          ? colors.primary
                          : colors.border,
                      },
                      pressed && styles.menuItemPressed,
                    ]}
                  >
                    <View
                      style={[
                        styles.menuItemIconBox,
                        {
                          backgroundColor: pathname.includes('users')
                            ? colors.surface
                            : colors.surface,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Icon name="user" size={20} color={colors.primary} />
                    </View>
                    <View style={styles.menuItemContent}>
                      <Text
                        style={[styles.menuItemTitle, { color: colors.text }]}
                      >
                        Usuarios y Accesos
                      </Text>
                      <Text
                        style={[
                          styles.menuItemDesc,
                          { color: colors.textSecondary },
                        ]}
                      >
                        Padrón de cuentas, credenciales y roles del sistema
                      </Text>
                    </View>
                    <Icon
                      name="chevron_right"
                      size={18}
                      color={colors.textSecondary}
                    />
                  </Pressable>

                  {/* Destino 2: Investigación Científica (Tesis SPSS) */}
                  <Pressable
                    onPress={() => handleNavigateFromSheet('/(admin)/research')}
                    accessibilityRole="button"
                    accessibilityLabel="Investigación Científica SPSS"
                    style={({ pressed }) => [
                      styles.menuItemCard,
                      {
                        backgroundColor: pathname.includes('research')
                          ? colors.primarySoft
                          : colors.surfaceSubtle,
                        borderColor: pathname.includes('research')
                          ? colors.primary
                          : colors.border,
                      },
                      pressed && styles.menuItemPressed,
                    ]}
                  >
                    <View
                      style={[
                        styles.menuItemIconBox,
                        {
                          backgroundColor: pathname.includes('research')
                            ? colors.surface
                            : colors.surface,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Icon name="flask" size={20} color={colors.primary} />
                    </View>
                    <View style={styles.menuItemContent}>
                      <Text
                        style={[styles.menuItemTitle, { color: colors.text }]}
                      >
                        Investigación Científica
                      </Text>
                      <Text
                        style={[
                          styles.menuItemDesc,
                          { color: colors.textSecondary },
                        ]}
                      >
                        Evaluaciones Pretest y Postest, matriz N=14 y SPSS
                      </Text>
                    </View>
                    <Icon
                      name="chevron_right"
                      size={18}
                      color={colors.textSecondary}
                    />
                  </Pressable>

                  {/* Destino 3: Configuración del Sistema */}
                  <Pressable
                    onPress={() => handleNavigateFromSheet('/(admin)/settings')}
                    accessibilityRole="button"
                    accessibilityLabel="Configuración del Sistema"
                    style={({ pressed }) => [
                      styles.menuItemCard,
                      {
                        backgroundColor: pathname.includes('settings')
                          ? colors.primarySoft
                          : colors.surfaceSubtle,
                        borderColor: pathname.includes('settings')
                          ? colors.primary
                          : colors.border,
                      },
                      pressed && styles.menuItemPressed,
                    ]}
                  >
                    <View
                      style={[
                        styles.menuItemIconBox,
                        {
                          backgroundColor: pathname.includes('settings')
                            ? colors.surface
                            : colors.surface,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Icon name="settings" size={20} color={colors.primary} />
                    </View>
                    <View style={styles.menuItemContent}>
                      <Text
                        style={[styles.menuItemTitle, { color: colors.text }]}
                      >
                        Configuración del Sistema
                      </Text>
                      <Text
                        style={[
                          styles.menuItemDesc,
                          { color: colors.textSecondary },
                        ]}
                      >
                        Entorno de pruebas/producción, mantenimiento y temas
                      </Text>
                    </View>
                    <Icon
                      name="chevron_right"
                      size={18}
                      color={colors.textSecondary}
                    />
                  </Pressable>

                  {/* Destino 4: Guía del Sistema (VAL-ONBOARD-001) */}
                  <Pressable
                    onPress={() => {
                      setIsMoreSheetOpen(false);
                      setIsGuideModalVisible(true);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Guía del Sistema"
                    testID="admin-bottom-nav-guide-btn"
                    style={({ pressed }) => [
                      styles.menuItemCard,
                      {
                        backgroundColor: colors.surfaceSubtle,
                        borderColor: colors.border,
                      },
                      pressed && styles.menuItemPressed,
                    ]}
                  >
                    <View
                      style={[
                        styles.menuItemIconBox,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Icon name="book_open" size={20} color={colors.primary} />
                    </View>
                    <View style={styles.menuItemContent}>
                      <Text
                        style={[styles.menuItemTitle, { color: colors.text }]}
                      >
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
                      size={18}
                      color={colors.textSecondary}
                    />
                  </Pressable>

                  {/* Acciones Rápidas del Sistema */}
                  <View style={styles.quickActionsSection}>
                    <Text
                      style={[
                        styles.quickActionsTitle,
                        { color: colors.textSecondary },
                      ]}
                    >
                      ACCIONES DEL SISTEMA
                    </Text>

                    <View style={styles.quickActionsRow}>
                      {/* Sincronizar */}
                      <Pressable
                        onPress={handleSyncFromSheet}
                        accessibilityRole="button"
                        accessibilityLabel="Sincronizar datos"
                        style={({ pressed }) => [
                          styles.quickActionBtn,
                          {
                            backgroundColor: colors.surfaceSubtle,
                            borderColor: colors.border,
                          },
                          pressed && { opacity: 0.8 },
                        ]}
                      >
                        <Icon name="refresh" size={16} color={colors.primary} />
                        <Text
                          style={[
                            styles.quickActionText,
                            { color: colors.text },
                          ]}
                        >
                          Sincronizar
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
                          size={16}
                          color={isDark ? colors.warning : colors.textSecondary}
                        />
                        <Text
                          style={[
                            styles.quickActionText,
                            { color: colors.text },
                          ]}
                        >
                          {isDark ? 'Modo Claro' : 'Modo Oscuro'}
                        </Text>
                      </Pressable>

                      {/* Cerrar Sesión */}
                      <Pressable
                        onPress={handleLogoutFromSheet}
                        accessibilityRole="button"
                        accessibilityLabel="Cerrar sesión"
                        style={({ pressed }) => [
                          styles.quickActionBtn,
                          {
                            backgroundColor: colors.surfaceSubtle,
                            borderColor: colors.border,
                          },
                          pressed && { opacity: 0.8 },
                        ]}
                      >
                        <Icon name="logout" size={16} color={colors.danger} />
                        <Text
                          style={[
                            styles.quickActionText,
                            { color: colors.danger },
                          ]}
                        >
                          Salir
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
    height: 64, // Exacto 64px ergonómico oficial (VAL-ADMIN-NAV-001)
    borderTopWidth: 1, // 1px hairline border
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
        boxShadow: '0 -2px 10px rgba(0,0,0,0.03)',
      } as any,
    }),
  },
  navTabButton: {
    minWidth: 56,
    minHeight: 52, // Garantiza área táctil superior a 44x44px (WCAG 2.5.5)
    flex: 1,
    maxWidth: 84,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: Radius.md,
    position: 'relative',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  activeTopPill: {
    width: 20,
    height: 3,
    borderRadius: Radius.full,
    marginBottom: 2,
  },
  inactiveTopPill: {
    width: 20,
    height: 3,
    marginBottom: 2,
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
    backgroundColor: 'rgba(10, 36, 20, 0.65)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    maxHeight: '80%',
    ...Shadows.tactile2,
    paddingBottom: Platform.OS === 'web' ? Spacing.md : Spacing.xl,
  },
  dragHandleContainer: {
    alignItems: 'center',
    paddingTop: Spacing.xs + 2,
    paddingBottom: Spacing.xs,
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: Radius.full,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
  },
  sheetHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  sheetHeaderIconBox: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetTitle: {
    fontFamily: Fonts.heading,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  sheetSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 11,
    marginTop: 1,
  },
  sheetCloseButton: {
    width: 44, // 44x44px touch target
    height: 44,
    minWidth: 44,
    minHeight: 44,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  sheetScroll: {
    maxHeight: 420,
  },
  sheetScrollContent: {
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  menuItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56, // >= 44x44px touch target
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: Spacing.sm,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  menuItemPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  menuItemIconBox: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuItemContent: {
    flex: 1,
  },
  menuItemTitle: {
    fontFamily: Fonts.heading,
    fontSize: 14,
    fontWeight: '700',
  },
  menuItemDesc: {
    fontFamily: Fonts.body,
    fontSize: 11,
    marginTop: 2,
  },
  quickActionsSection: {
    marginTop: Spacing.xs,
    paddingTop: Spacing.sm,
    gap: Spacing.xs,
  },
  quickActionsTitle: {
    fontFamily: Fonts.mono,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  quickActionsRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  quickActionBtn: {
    flex: 1,
    minHeight: 44, // >= 44x44px touch target
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
    paddingHorizontal: Spacing.xs,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  quickActionText: {
    fontFamily: Fonts.body,
    fontSize: 11,
    fontWeight: '700',
  },
});
