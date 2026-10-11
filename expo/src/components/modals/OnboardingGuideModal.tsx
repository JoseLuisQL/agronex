// expo/src/components/modals/OnboardingGuideModal.tsx
// Sistema Profesional y Minimalista de Tour Guiado Multi-Módulo con Spotlight & Coachmark
// Impulsado por @edwardloopez/react-native-coachmark + @floating-ui/react-native + SVG Spotlight Cutout
// Andean Botanical Precision - Cero Emojis - Cero Em-Dashes - Soporte Reduced Motion
// Cumple con VAL-ONBOARD-001 y persistencia en AsyncStorage (@agronex_onboarding_completed_{role})

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  View,
  Modal,
  StyleSheet,
  Pressable,
  Animated,
  Platform,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useReducedMotion } from 'react-native-reanimated';
import type {
  Rect,
  SpotlightShape,
  Placement,
} from '@edwardloopez/react-native-coachmark';
import { useFloating } from '@floating-ui/react-native';
import { useRouter, usePathname } from 'expo-router';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Shadows, Fonts } from '../../theme/tokens';
import { Icon } from '../../theme/icons';
import { Button, CalligraphRNText as Text } from '../ui';
import {
  measureTourTarget,
  subscribeTourTargets,
} from '../ui/TourTarget';
import {
  type OnboardingRole,
  type OnboardingStep,
  type OnboardingTargetFocus,
  getOnboardingStepsForRole,
  setOnboardingCompleted,
  emitTourWizardStep,
  getGlobalTourSession,
  updateGlobalTourSession,
  startGlobalTour,
  stopGlobalTour,
  subscribeGlobalTourSession,
} from '../../services/onboardingService';

export interface OnboardingGuideModalProps {
  visible: boolean;
  onClose: () => void;
  role?: OnboardingRole | string | null;
  onComplete?: () => void;
  initialStep?: number;
  /** Indica que esta instancia vive en el Layout raíz del rol y persiste al cambiar de módulo */
  isGlobalHost?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Registro de instancias de Layout raíz para evitar modales duplicados al navegar entre pantallas */
const mountedGlobalHosts = new Map<OnboardingRole, symbol>();

/** Reserva vertical máxima de la tarjeta Coachmark compacta + margen de seguridad */
const COACHMARK_SAFE_RESERVE = 158;

/**
 * Compara si la ruta actual de expo-router coincide con la ruta objetivo del módulo del tour
 */
function isPathnameMatchingRoute(pathname: string, targetRoute: string): boolean {
  const normPath = (pathname || '/').replace(/^\/(\(productor\)|\(admin\))/, '') || '/';
  const normTarget = targetRoute.replace(/^\/(\(productor\)|\(admin\))/, '') || '/';
  if (normTarget.startsWith('/lot/') && normPath.startsWith('/lot/')) {
    return true;
  }
  return normPath === normTarget;
}

/**
 * Recorta verticalmente el rectángulo del Spotlight para que jamás invada ni se superponga
 * con la tarjeta flotante Coachmark en pantallas móviles compactas.
 */
function clampSpotlightHole(
  hole: (Rect & { radius: number; shape: SpotlightShape }) | null,
  winWidth: number,
  winHeight: number,
  dockAtTop: boolean
): (Rect & { radius: number; shape: SpotlightShape }) | null {
  if (!hole || hole.width <= 10 || hole.height <= 10) {
    return null;
  }

  const minX = 6;
  const maxRight = Math.max(minX + 40, winWidth - 6);
  const clampedX = Math.max(minX, Math.min(hole.x, maxRight - 40));
  const clampedWidth = Math.min(hole.width, maxRight - clampedX);

  if (dockAtTop) {
    const minTop = Math.min(winHeight * 0.35, COACHMARK_SAFE_RESERVE);
    const maxBottom = winHeight - 10;
    const clampedY = Math.max(minTop, hole.y);
    const rawBottom = Math.min(maxBottom, hole.y + hole.height);
    const clampedHeight = Math.max(44, rawBottom - clampedY);
    return {
      ...hole,
      x: clampedX,
      y: clampedY,
      width: clampedWidth,
      height: clampedHeight,
    };
  }

  const minTop = 8;
  const maxBottom = Math.max(minTop + 60, winHeight - COACHMARK_SAFE_RESERVE);
  const clampedY = Math.max(minTop, Math.min(hole.y, maxBottom - 52));
  const rawBottom = Math.min(maxBottom, hole.y + hole.height);
  const clampedHeight = Math.max(44, rawBottom - clampedY);

  return {
    ...hole,
    x: clampedX,
    y: clampedY,
    width: clampedWidth,
    height: clampedHeight,
  };
}

/**
 * Construye el trazado SVG con fillRule="evenodd" para recortar una ventana transparente
 * (Spotlight Cutout) exactamente sobre el componente real medido en la pantalla.
 */
function buildSpotlightSvgPath(
  winWidth: number,
  winHeight: number,
  hole: (Rect & { radius: number; shape: SpotlightShape }) | null
): string {
  const outer = `M0,0 H${winWidth} V${winHeight} H0 Z`;
  if (!hole || hole.width <= 0 || hole.height <= 0) {
    return outer;
  }

  const r = Math.min(hole.radius || 14, hole.width / 2, hole.height / 2);
  const x = hole.x;
  const y = hole.y;
  const w = hole.width;
  const h = hole.height;

  const inner = [
    `M${x + r},${y}`,
    `H${x + w - r}`,
    `A${r},${r} 0 0 1 ${x + w},${y + r}`,
    `V${y + h - r}`,
    `A${r},${r} 0 0 1 ${x + w - r},${y + h}`,
    `H${x + r}`,
    `A${r},${r} 0 0 1 ${x},${y + h - r}`,
    `V${y + r}`,
    `A${r},${r} 0 0 1 ${x + r},${y}`,
    'Z',
  ].join(' ');

  return `${outer} ${inner}`;
}

export function OnboardingGuideModal({
  visible,
  onClose,
  role = 'productor',
  onComplete,
  initialStep = 0,
  isGlobalHost = false,
}: OnboardingGuideModalProps) {
  const { colors } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const reducedMotion = useReducedMotion();
  const { width: winWidth, height: winHeight } = useWindowDimensions();

  const instanceId = useRef(Symbol('onboarding-guide-modal')).current;
  const activeRole: OnboardingRole = role === 'admin' ? 'admin' : 'productor';
  const steps: OnboardingStep[] = getOnboardingStepsForRole(activeRole);

  const [currentStepIndex, setCurrentStepIndex] = useState<number>(() => {
    const sess = getGlobalTourSession();
    return sess.active && sess.role === activeRole ? sess.stepIndex : initialStep;
  });
  const [focusIndex, setFocusIndex] = useState<number>(() => {
    const sess = getGlobalTourSession();
    return sess.active && sess.role === activeRole ? sess.focusIndex : 0;
  });
  const [measuredHole, setMeasuredHole] = useState<
    (Rect & { radius: number; shape: SpotlightShape }) | null
  >(null);

  // Registra el host global en el layout raíz para persistir entre cambios de ruta
  useEffect(() => {
    if (!isGlobalHost) return;
    mountedGlobalHosts.set(activeRole, instanceId);
    return () => {
      if (mountedGlobalHosts.get(activeRole) === instanceId) {
        mountedGlobalHosts.delete(activeRole);
      }
    };
  }, [isGlobalHost, activeRole, instanceId]);

  // Sincroniza cualquier apertura local con la sesión global del tour (iniciando en orden desde Inicio)
  useEffect(() => {
    if (visible && !isGlobalHost) {
      const sess = getGlobalTourSession();
      if (!sess.active || sess.role !== activeRole) {
        const clamped = Math.max(0, Math.min(initialStep, steps.length - 1));
        startGlobalTour(activeRole, clamped, 0);
      }
    }
  }, [visible, isGlobalHost, activeRole, initialStep, steps.length]);

  // Mantiene sincronizados stepIndex y focusIndex entre todas las vistas durante el tour
  useEffect(() => {
    const unsubscribe = subscribeGlobalTourSession((sess) => {
      if (sess.role === activeRole) {
        if (sess.active) {
          setCurrentStepIndex(sess.stepIndex);
          setFocusIndex(sess.focusIndex);
        } else if (!isGlobalHost && visible) {
          onClose();
        }
      }
    });
    return unsubscribe;
  }, [activeRole, isGlobalHost, visible, onClose]);

  // Instancia declarativa de @edwardloopez/react-native-coachmark para el rol activo
  const coachmarkTour = useMemo(() => {
    const tourSteps = steps.flatMap((s) =>
      s.targets.map((t) => ({
        id: t.targetId,
        title: t.title,
        description: t.detail,
        shape: 'rect' as SpotlightShape,
        placement: 'auto' as Placement,
        padding: 6,
        radius: 14,
      }))
    );
    try {
      const coachmarkPkg = require('@edwardloopez/react-native-coachmark');
      if (coachmarkPkg && typeof coachmarkPkg.createTour === 'function') {
        return coachmarkPkg.createTour(`agronex-tour-${activeRole}`, tourSteps, {
          showOnce: false,
        });
      }
    } catch {
      // Fallback limpio para entornos headless de prueba
    }
    return {
      key: `agronex-tour-${activeRole}`,
      steps: tourSteps,
      showOnce: false,
    };
  }, [activeRole, steps]);

  // Motor de posicionamiento flotante (@floating-ui/react-native)
  const { refs: floatingRefs } = useFloating({
    placement: 'bottom',
  });

  // Animación de transición y pulso sutil del marco Spotlight
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const safeIndex = Math.max(0, Math.min(currentStepIndex, steps.length - 1));
  const step = steps[safeIndex];
  const targets: OnboardingTargetFocus[] = step?.targets || [];
  const safeFocusIndex = Math.max(0, Math.min(focusIndex, Math.max(0, targets.length - 1)));
  const activeTarget: OnboardingTargetFocus | undefined = targets[safeFocusIndex];

  const isFirstStep = safeIndex === 0;
  const isLastStep = safeIndex === steps.length - 1;

  // Determina si esta instancia debe renderizar el Modal (evita duplicidad si el Layout ya tiene un host global)
  const hasGlobalHostForRole = mountedGlobalHosts.has(activeRole);
  const shouldRenderModal = visible && (isGlobalHost || !hasGlobalHostForRole);

  // Pulso sutil en el borde del recorte Spotlight cuando está activo
  useEffect(() => {
    if (!shouldRenderModal || reducedMotion) {
      pulseAnim.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.008,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [shouldRenderModal, reducedMotion, pulseAnim]);

  // Medición reactiva del elemento objetivo en la pantalla actual (con fallback inteligente)
  const refreshSpotlightMeasurement = useCallback(async () => {
    if (!shouldRenderModal || !activeTarget) {
      setMeasuredHole(null);
      return;
    }
    let rect = await measureTourTarget(activeTarget.targetId);
    if (!rect && activeTarget.fallbackTargetId) {
      rect = await measureTourTarget(activeTarget.fallbackTargetId);
    }
    setMeasuredHole(rect);
  }, [shouldRenderModal, activeTarget]);

  // Navegación automática en orden entre vistas y sincronización del paso interno
  useEffect(() => {
    if (!shouldRenderModal || !activeTarget) return;

    const targetRoute = activeTarget.route || step?.route;
    if (targetRoute && !isPathnameMatchingRoute(pathname, targetRoute)) {
      setMeasuredHole(null);
      router.push(targetRoute as any);
    }

    if (activeTarget.wizardStep) {
      emitTourWizardStep(activeTarget.wizardStep);
    }

    const t1 = setTimeout(() => {
      refreshSpotlightMeasurement();
    }, 60);
    const t2 = setTimeout(() => {
      if (activeTarget.wizardStep) {
        emitTourWizardStep(activeTarget.wizardStep);
      }
      refreshSpotlightMeasurement();
    }, 200);
    const t3 = setTimeout(() => {
      refreshSpotlightMeasurement();
    }, 380);

    const unsubscribe = subscribeTourTargets(() => {
      refreshSpotlightMeasurement();
    });

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      unsubscribe();
    };
  }, [
    shouldRenderModal,
    activeTarget,
    step?.route,
    pathname,
    winWidth,
    winHeight,
    router,
    refreshSpotlightMeasurement,
  ]);

  const animateTransition = (nextStepIdx: number, nextFocusIdx = 0) => {
    updateGlobalTourSession({
      active: true,
      role: activeRole,
      stepIndex: nextStepIdx,
      focusIndex: nextFocusIdx,
    });

    if (reducedMotion) {
      setCurrentStepIndex(nextStepIdx);
      setFocusIndex(nextFocusIdx);
      return;
    }

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 90,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: nextStepIdx >= currentStepIndex ? -4 : 4,
        duration: 90,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setCurrentStepIndex(nextStepIdx);
      setFocusIndex(nextFocusIdx);
      slideAnim.setValue(nextStepIdx >= currentStepIndex ? 4 : -4);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 130,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 130,
          useNativeDriver: true,
        }),
      ]).start();
    });
  };

  if (!step || !shouldRenderModal) {
    return null;
  }

  const handleDismissAndPersist = async () => {
    await setOnboardingCompleted(activeRole);
    stopGlobalTour();
    onComplete?.();
    onClose();
  };

  const isLastFocusInStep = safeFocusIndex >= Math.max(0, targets.length - 1);
  const isFinalTourPoint = isLastStep && isLastFocusInStep;

  const handleSelectFocus = (idx: number) => {
    setFocusIndex(idx);
    updateGlobalTourSession({
      active: true,
      role: activeRole,
      stepIndex: safeIndex,
      focusIndex: idx,
    });
    const chosen = targets[idx];
    if (chosen?.wizardStep) {
      emitTourWizardStep(chosen.wizardStep);
    }
  };

  const handleNext = async () => {
    if (!isLastFocusInStep) {
      handleSelectFocus(safeFocusIndex + 1);
      return;
    }

    if (!isLastStep) {
      const nextStepIdx = safeIndex + 1;
      animateTransition(nextStepIdx, 0);
    } else {
      await handleDismissAndPersist();
    }
  };

  const handleBack = () => {
    if (safeFocusIndex > 0) {
      handleSelectFocus(safeFocusIndex - 1);
      return;
    }
    if (!isFirstStep) {
      const prevStepIdx = safeIndex - 1;
      const prevTargets = steps[prevStepIdx]?.targets || [];
      const lastFocusIdx = Math.max(0, prevTargets.length - 1);
      animateTransition(prevStepIdx, lastFocusIdx);
    }
  };

  // Cálculo del índice global del punto actual dentro de todo el recorrido ordenado
  const globalPointIndex =
    steps
      .slice(0, safeIndex)
      .reduce((acc, s) => acc + (s.targets?.length || 1), 0) +
    safeFocusIndex +
    1;
  const totalGlobalPoints = Math.max(1, coachmarkTour.steps.length);

  // Posicionamiento automático arriba/abajo para nunca cubrir el área iluminada
  const rawSpotlightValid = Boolean(
    measuredHole && measuredHole.width > 10 && measuredHole.height > 10
  );
  const holeCenterY = measuredHole ? measuredHole.y + measuredHole.height / 2 : winHeight / 2;
  const dockAtTop = rawSpotlightValid && holeCenterY > winHeight * 0.56;

  // Recorte seguro que jamás colisiona con la tarjeta Coachmark
  const safeHole = clampSpotlightHole(measuredHole, winWidth, winHeight, dockAtTop);
  const spotlightActive = Boolean(safeHole);

  const svgPath = buildSpotlightSvgPath(winWidth, winHeight, safeHole);
  const backdropHex = colors.overlay || colors.surfaceDim;
  const currentViewLabel = activeTarget?.viewTag || step.shortLabel;

  return (
    <Modal
      visible={shouldRenderModal}
      transparent
      animationType={reducedMotion ? 'none' : 'fade'}
      onRequestClose={handleDismissAndPersist}
      statusBarTranslucent
    >
      <View
        style={styles.rootOverlay}
        accessible={true}
        accessibilityViewIsModal={true}
        accessibilityLabel={`Guía interactiva: ${step.title}, ${step.badge}`}
      >
        {/* 1. Máscara SVG con Recorte Spotlight Dinámico */}
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width={winWidth} height={winHeight} style={StyleSheet.absoluteFill}>
            <Path
              d={svgPath}
              fill={backdropHex}
              fillOpacity={spotlightActive ? 0.64 : 0.56}
              fillRule="evenodd"
            />
          </Svg>
        </View>

        {/* Toque fuera de la tarjeta para avanzar al siguiente punto */}
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={handleNext}
          accessibilityRole="button"
          accessibilityLabel="Avanzar al siguiente punto del recorrido"
        />

        {/* 2. Marco Limpio alrededor del Componente Real en la Vista (sin etiquetas flotantes invasivas) */}
        {spotlightActive && safeHole && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.spotlightFrame,
              {
                left: safeHole.x,
                top: safeHole.y,
                width: safeHole.width,
                height: safeHole.height,
                borderRadius: safeHole.radius,
                borderColor: colors.primary,
                transform: [{ scale: pulseAnim }],
              },
            ]}
          />
        )}

        {/* 3. Tarjeta Coachmark Ultra-Minimalista (3 Filas Compactas) */}
        <View
          ref={floatingRefs.setFloating as any}
          pointerEvents="box-none"
          style={[
            styles.coachmarkHost,
            dockAtTop ? styles.coachmarkHostTop : styles.coachmarkHostBottom,
          ]}
        >
          <View
            testID="onboarding-step-modal"
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderStrong || colors.border,
              },
            ]}
          >
            {/* Fila 1: Etiqueta de Vista en Orden + Contador + Cerrar */}
            <View style={styles.headerTopRow}>
              <View style={styles.viewMetaRow}>
                <View
                  style={[
                    styles.viewTagPill,
                    {
                      backgroundColor: colors.primarySoft,
                      borderColor: colors.primary,
                    },
                  ]}
                >
                  <Text style={[styles.viewTagText, { color: colors.primary }]} numberOfLines={1}>
                    {currentViewLabel}
                  </Text>
                </View>
                <Text style={[styles.counterText, { color: colors.textMuted }]}>
                  {globalPointIndex} de {totalGlobalPoints}
                </Text>
              </View>

              <Pressable
                testID="onboarding-skip-btn"
                onPress={handleDismissAndPersist}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel="Cerrar guía interactiva"
                style={({ pressed }) => [
                  styles.closeBtn,
                  {
                    backgroundColor: pressed ? colors.border : colors.surfaceSubtle,
                  },
                ]}
              >
                <Text style={[styles.closeBtnText, { color: colors.textSecondary }]}>Cerrar</Text>
                <Icon name="close" size={12} color={colors.textSecondary} />
              </Pressable>
            </View>

            {/* Fila 2: Título Directo + Explicación Concisa (máximo 2 líneas) */}
            <Animated.View
              style={[
                styles.bodyBlock,
                {
                  opacity: fadeAnim,
                  transform: [{ translateY: slideAnim }],
                },
              ]}
            >
              <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
                {activeTarget ? activeTarget.title : step.title}
              </Text>
              <Text style={[styles.detailText, { color: colors.textSecondary }]} numberOfLines={2}>
                {activeTarget ? activeTarget.detail : step.description}
              </Text>
            </Animated.View>

            {/* Fila 3: Navegación Secuencial Limpia (Anterior · Puntos · Siguiente) */}
            <View
              style={[
                styles.footerRow,
                {
                  borderTopColor: colors.border,
                },
              ]}
            >
              {!isFirstStep || safeFocusIndex > 0 ? (
                <Button
                  testID="onboarding-back-btn"
                  title="Anterior"
                  variant="ghost"
                  size="sm"
                  iconName="chevron_left"
                  onPress={handleBack}
                  style={styles.compactNavBtn}
                />
              ) : (
                <View style={styles.stepBadgePill}>
                  <Text style={[styles.stepBadgeText, { color: colors.textMuted }]}>
                    {step.badge}
                  </Text>
                </View>
              )}

              {/* Puntos minimalistas de progreso */}
              <View style={styles.dotsRow}>
                {steps.map((s, idx) => {
                  const isCurrent = idx === safeIndex;
                  return (
                    <View
                      key={s.id}
                      style={[
                        styles.progressDot,
                        {
                          width: isCurrent ? 14 : 5,
                          backgroundColor: isCurrent ? colors.primary : colors.border,
                        },
                      ]}
                    />
                  );
                })}
              </View>

              <Button
                testID={isFinalTourPoint ? 'onboarding-finish-btn' : 'onboarding-next-btn'}
                title={isFinalTourPoint ? 'Listo' : 'Siguiente'}
                variant="primary"
                size="sm"
                iconName={isFinalTourPoint ? 'check' : 'chevron_right'}
                onPress={handleNext}
                style={styles.compactPrimaryBtn}
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  rootOverlay: {
    flex: 1,
  },
  spotlightFrame: {
    position: 'absolute',
    borderWidth: 2,
    zIndex: 10,
  },
  coachmarkHost: {
    position: 'absolute',
    left: Spacing.md,
    right: Spacing.md,
    alignItems: 'center',
    zIndex: 20,
  },
  coachmarkHostBottom: {
    bottom: Spacing.md,
  },
  coachmarkHostTop: {
    top: Spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 396,
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingTop: 10,
    paddingBottom: 8,
    gap: 6,
    ...Shadows.xl,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.xs,
  },
  viewMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  viewTagPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  viewTagText: {
    fontFamily: Fonts.heading,
    fontWeight: '700',
    fontSize: 10,
    letterSpacing: 0.3,
  },
  counterText: {
    fontFamily: Fonts.mono,
    fontWeight: '600',
    fontSize: 10,
  },
  closeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  closeBtnText: {
    fontFamily: Fonts.body,
    fontWeight: '600',
    fontSize: 11,
  },
  bodyBlock: {
    gap: 3,
  },
  title: {
    fontFamily: Fonts.display,
    fontWeight: '700',
    fontSize: 15,
    lineHeight: 19,
    letterSpacing: -0.2,
  },
  detailText: {
    fontFamily: Fonts.body,
    fontSize: 12.5,
    lineHeight: 17,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    borderTopWidth: 1,
    gap: Spacing.xs,
  },
  compactNavBtn: {
    minHeight: 34,
    paddingVertical: 4,
    paddingHorizontal: Spacing.sm,
  },
  compactPrimaryBtn: {
    minHeight: 34,
    paddingVertical: 4,
    paddingHorizontal: Spacing.md,
  },
  stepBadgePill: {
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  stepBadgeText: {
    fontFamily: Fonts.mono,
    fontWeight: '600',
    fontSize: 10,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  progressDot: {
    height: 5,
    borderRadius: 2.5,
  },
});
