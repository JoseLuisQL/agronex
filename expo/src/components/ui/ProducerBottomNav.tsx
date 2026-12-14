// expo/src/components/ui/ProducerBottomNav.tsx
// Navegación inferior móvil del productor: flotante, compacta y orientada a la acción principal.
// Movimiento ejecutado con Reanimated en el hilo de UI y respeto a reduced motion.

import React, { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { usePathname, useRouter, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeProvider';
import { Fonts, Radius, Shadows, Spacing } from '../../theme/tokens';
import { getSpringConfig, getTimingConfig, ScalePresets, useReducedMotion } from '../../theme/motion';
import { Icon, type SemanticIconName } from '../../theme/icons';
import { CalligraphRNText as Text } from './CalligraphText';

type WebCursorStyle = ViewStyle & { cursor: 'pointer' };

const webCursorPointerStyle: WebCursorStyle = { cursor: 'pointer' };

interface ProducerBottomNavProps {
  firstLotId: string;
  pendingCount: number;
  isProfileActive: boolean;
  onProfilePress: () => void;
}

interface NavTabProps {
  label: string;
  iconName: SemanticIconName;
  active: boolean;
  onPress: () => void;
  accessibilityLabel: string;
  badgeCount?: number;
}

function triggerNavigationHaptic() {
  if (Platform.OS === 'web') return;
  try {
    const Haptics = require('expo-haptics');
    Haptics.selectionAsync().catch(() => {});
  } catch {
    // Haptics es opcional y nunca debe bloquear la navegación.
  }
}

function ProducerNavTab({
  label,
  iconName,
  active,
  onPress,
  accessibilityLabel,
  badgeCount = 0,
}: NavTabProps) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const pressScale = useSharedValue(1);
  const activeProgress = useSharedValue(active ? 1 : 0);

  useEffect(() => {
    activeProgress.value = withTiming(active ? 1 : 0, getTimingConfig('fast', reducedMotion));
  }, [active, activeProgress, reducedMotion]);

  const tabMotionStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.value }],
  }));

  const activePillStyle = useAnimatedStyle(() => ({
    opacity: activeProgress.value,
    transform: [{ scaleX: 0.7 + activeProgress.value * 0.3 }],
  }));

  const tintColor = active ? colors.primary : colors.textMuted;

  return (
    <Animated.View style={[styles.tabMotionWrap, tabMotionStyle]}>
      <Pressable
        onPress={() => {
          triggerNavigationHaptic();
          onPress();
        }}
        onPressIn={() => {
          pressScale.value = withSpring(ScalePresets.pressed, getSpringConfig('press', reducedMotion));
        }}
        onPressOut={() => {
          pressScale.value = withSpring(ScalePresets.normal, getSpringConfig('press', reducedMotion));
        }}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ selected: active }}
        hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
        style={[
          styles.tabButton,
          Platform.OS === 'web' ? webCursorPointerStyle : null,
        ]}
      >
        <View style={styles.iconStage}>
          <Animated.View
            style={[
              styles.activePill,
              { backgroundColor: colors.primarySoft },
              activePillStyle,
            ]}
          />
          <View style={styles.iconForeground} pointerEvents="none">
            <Icon name={iconName} size={20} color={tintColor} />
          </View>
          {badgeCount > 0 ? (
            <View style={[styles.badge, { backgroundColor: colors.warning, borderColor: colors.surface }]}
            >
              <Text style={[styles.badgeText, { color: colors.onPrimary }]}>
                {badgeCount > 9 ? '9+' : String(badgeCount)}
              </Text>
            </View>
          ) : null}
        </View>
        <Text
          style={[
            styles.tabLabel,
            {
              color: tintColor,
              fontWeight: active ? '700' : '500',
            },
          ]}
          numberOfLines={1}
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

function ProducerPrimaryAction({ active, onPress }: { active: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const pressScale = useSharedValue(1);
  const activeLift = useSharedValue(active ? 1 : 0);

  useEffect(() => {
    activeLift.value = withTiming(active ? 1 : 0, getTimingConfig('fast', reducedMotion));
  }, [active, activeLift, reducedMotion]);

  const actionMotionStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: pressScale.value },
      { translateY: -2 * activeLift.value },
    ],
  }));

  return (
    <View style={styles.primaryActionWrap}>
      <Animated.View style={actionMotionStyle}>
        <Pressable
          onPress={() => {
            triggerNavigationHaptic();
            onPress();
          }}
          onPressIn={() => {
            pressScale.value = withSpring(ScalePresets.pressed, getSpringConfig('press', reducedMotion));
          }}
          onPressOut={() => {
            pressScale.value = withSpring(ScalePresets.normal, getSpringConfig('press', reducedMotion));
          }}
          accessibilityRole="button"
          accessibilityLabel="Abrir cuaderno de campo para registrar una labor"
          accessibilityState={{ selected: active }}
          hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
          style={[
            styles.primaryActionPressable,
            Platform.OS === 'web' ? webCursorPointerStyle : null,
          ]}
        >
          <View
            style={[
              styles.primaryActionButton,
              Shadows.activeCard,
              {
                backgroundColor: colors.primary,
                borderColor: colors.surface,
              },
            ]}
          >
            <Icon name="plus" size={24} color={colors.onPrimary} />
          </View>
          <Text
            style={[
              styles.primaryActionLabel,
              { color: active ? colors.primary : colors.textMuted },
            ]}
            numberOfLines={1}
          >
            Cuaderno
          </Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

export function ProducerBottomNav({
  firstLotId,
  pendingCount,
  isProfileActive,
  onProfilePress,
}: ProducerBottomNavProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const isInicio = pathname === '/(productor)' || pathname === '/';
  const isLote = pathname.includes('/lot/');
  const isCuaderno = pathname.includes('register-activity');
  const isSync = pathname.includes('offline-queue');
  const bottomPadding = Math.max(insets.bottom, Platform.OS === 'web' ? 8 : 10);

  return (
    <View style={[styles.outer, { paddingBottom: bottomPadding }]}>
      <View
        style={[
          styles.navShell,
          Shadows.tactile2,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <ProducerNavTab
          label="Inicio"
          iconName="home"
          active={isInicio}
          accessibilityLabel="Ir al inicio del productor"
          onPress={() => router.navigate('/(productor)' as Href)}
        />
        <ProducerNavTab
          label="Mi Lote"
          iconName="qr"
          active={isLote}
          accessibilityLabel="Abrir mi lote y pasaporte QR"
          onPress={() => router.navigate(`/(productor)/lot/${firstLotId}` as Href)}
        />
        <ProducerPrimaryAction
          active={isCuaderno}
          onPress={() => router.navigate('/(productor)/register-activity' as Href)}
        />
        <ProducerNavTab
          label="Sincronizar"
          iconName="sync"
          active={isSync}
          accessibilityLabel="Abrir sincronización de campo"
          badgeCount={pendingCount}
          onPress={() => router.navigate('/(productor)/offline-queue' as Href)}
        />
        <ProducerNavTab
          label="Perfil"
          iconName="user"
          active={isProfileActive}
          accessibilityLabel="Abrir perfil y ajustes personales"
          onPress={onProfilePress}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    paddingHorizontal: 12,
    paddingTop: 3,
    backgroundColor: 'transparent',
    zIndex: 60,
  },
  navShell: {
    minHeight: 64,
    borderRadius: 28,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    overflow: 'visible',
  },
  tabMotionWrap: {
    flex: 1,
    minWidth: 0,
  },
  tabButton: {
    minHeight: 56,
    minWidth: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    paddingVertical: 5,
    borderRadius: Radius.lg,
  },
  iconStage: {
    width: 42,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  activePill: {
    position: 'absolute',
    width: 42,
    height: 28,
    borderRadius: Radius.full,
    zIndex: 0,
  },
  iconForeground: {
    zIndex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -3,
    right: -2,
    minWidth: 17,
    height: 17,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    zIndex: 2,
  },
  badgeText: {
    fontSize: 9,
    lineHeight: 11,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  tabLabel: {
    fontSize: 10,
    lineHeight: 13,
    fontFamily: Fonts.body,
    marginTop: 2,
  },
  primaryActionWrap: {
    flex: 1.05,
    minWidth: 64,
    alignItems: 'center',
    justifyContent: 'flex-end',
    minHeight: 58,
  },
  primaryActionPressable: {
    minWidth: 64,
    minHeight: 58,
    alignItems: 'center',
    justifyContent: 'flex-end',
    borderRadius: Radius.lg,
  },
  primaryActionButton: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -24,
  },
  primaryActionLabel: {
    fontSize: 10,
    lineHeight: 13,
    fontFamily: Fonts.body,
    fontWeight: '600',
    marginTop: 2,
  },
});

export default ProducerBottomNav;
