// expo/src/components/modals/OnboardingGuideModal.tsx
// Modal de Guía Interactiva de Primer Uso (Onboarding Tour Adaptado al Rol)
// Andean Botanical Precision • Cero Emojis • Cero Em-Dashes • Iconografía Vectorial
// Cumple con VAL-ONBOARD-001 y persistencia en AsyncStorage (@agronex_onboarding_completed_{role})

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  Pressable,
  ScrollView,
  Platform,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Typography, Fonts } from '../../theme/tokens';
import { Icon } from '../../theme/icons';
import { Button } from '../ui';
import {
  type OnboardingRole,
  type OnboardingStep,
  getOnboardingStepsForRole,
  setOnboardingCompleted,
} from '../../services/onboardingService';

export interface OnboardingGuideModalProps {
  visible: boolean;
  onClose: () => void;
  role?: OnboardingRole | string | null;
  onComplete?: () => void;
  initialStep?: number;
  style?: StyleProp<ViewStyle>;
}

export function OnboardingGuideModal({
  visible,
  onClose,
  role = 'productor',
  onComplete,
  initialStep = 0,
}: OnboardingGuideModalProps) {
  const { colors, isDark } = useTheme();
  const activeRole: OnboardingRole = role === 'admin' ? 'admin' : 'productor';
  const steps: OnboardingStep[] = getOnboardingStepsForRole(activeRole);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(initialStep);

  useEffect(() => {
    if (visible) {
      setCurrentStepIndex(initialStep);
    }
  }, [visible, initialStep]);

  const totalSteps = steps.length;
  const currentStep = steps[currentStepIndex] || steps[0];
  const isFirstStep = currentStepIndex === 0;
  const isLastStep = currentStepIndex === totalSteps - 1;

  const handleNext = () => {
    if (isLastStep) {
      handleFinish();
    } else {
      setCurrentStepIndex((prev) => Math.min(prev + 1, totalSteps - 1));
    }
  };

  const handleBack = () => {
    if (!isFirstStep) {
      setCurrentStepIndex((prev) => Math.max(prev - 1, 0));
    }
  };

  const handleSkip = async () => {
    try {
      await setOnboardingCompleted(activeRole);
    } catch (e) {
      console.warn('Error al persistir omisión de onboarding:', e);
    }
    onClose();
  };

  const handleFinish = async () => {
    try {
      await setOnboardingCompleted(activeRole);
    } catch (e) {
      console.warn('Error al persistir completitud de onboarding:', e);
    }
    if (onComplete) {
      onComplete();
    } else {
      onClose();
    }
  };

  // Color de acento según la temática del paso
  const getStepAccentColor = (stepId: string) => {
    switch (stepId) {
      case 'cuaderno-de-campo':
        return colors.harvest;
      case 'captura-de-fotos':
        return colors.primary;
      case 'sincronizacion-sin-conexion':
        return colors.syncing;
      case 'panel-de-control':
        return colors.primary;
      case 'padron-agricola':
        return colors.harvest;
      case 'catastro-y-codigos-qr':
        return colors.irrigation;
      case 'configuracion-del-sistema':
        return colors.pruning;
      default:
        return colors.primary;
    }
  };

  const accentColor = getStepAccentColor(currentStep.id);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleSkip}
    >
      <View
        style={[
          styles.overlay,
          {
            backgroundColor: isDark
              ? 'rgba(0, 0, 0, 0.75)'
              : 'rgba(12, 16, 13, 0.65)',
          },
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={handleSkip}
          accessibilityLabel="Cerrar modal"
        />
        <View
          style={[
            styles.modalCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
          testID="onboarding-step-modal"
          accessibilityViewIsModal
        >
              {/* Barra Superior con Rol, Contador y Botón Omitir */}
              <View
                style={[
                  styles.headerBar,
                  {
                    borderBottomColor: colors.border,
                    backgroundColor: colors.surfaceSubtle,
                  },
                ]}
              >
                <View style={styles.headerLeft}>
                  <View
                    style={[
                      styles.roleBadge,
                      {
                        backgroundColor:
                          activeRole === 'admin'
                            ? colors.primarySoft
                            : colors.harvestSoft,
                        borderColor:
                          activeRole === 'admin'
                            ? colors.primaryBorder
                            : colors.harvest,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.roleBadgeText,
                        {
                          color:
                            activeRole === 'admin'
                              ? colors.primaryDark
                              : colors.harvest,
                        },
                      ]}
                    >
                      {activeRole === 'admin'
                        ? 'GUIA ADMINISTRADOR'
                        : 'GUIA PRODUCTOR'}
                    </Text>
                  </View>
                  <Text style={[styles.stepBadgeText, { color: colors.textSecondary }]}>
                    {currentStep.badge}
                  </Text>
                </View>

                {/* Botón Accesible Omitir */}
                <Pressable
                  onPress={handleSkip}
                  testID="onboarding-skip-btn"
                  accessibilityRole="button"
                  accessibilityLabel="Omitir recorrido guiado"
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  style={[
                    styles.skipButton,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      ...(Platform.OS === 'web'
                        ? ({ cursor: 'pointer' } as any)
                        : {}),
                    },
                  ]}
                >
                  <Text style={[styles.skipButtonText, { color: colors.textSecondary }]}>
                    Omitir
                  </Text>
                  <Icon name="x" size={14} color={colors.textSecondary} />
                </Pressable>
              </View>

              {/* Contenido Desplazable del Paso Activo */}
              <ScrollView
                style={styles.bodyScroll}
                contentContainerStyle={styles.bodyContent}
                showsVerticalScrollIndicator={false}
              >
                {/* Contenedor Visual del Icono Ilustrativo */}
                <View style={styles.iconContainerRow}>
                  <View
                    style={[
                      styles.iconCircle,
                      {
                        backgroundColor: isDark
                          ? colors.surfaceSubtle
                          : colors.primarySoft,
                        borderColor: accentColor,
                      },
                    ]}
                  >
                    <Icon name={currentStep.iconName} size={36} color={accentColor} />
                  </View>
                </View>

                {/* Títulos y Descripción del Paso */}
                <Text style={[styles.stepTitle, { color: colors.text }]}>
                  {currentStep.title}
                </Text>
                <Text style={[styles.stepSubtitle, { color: colors.textSecondary }]}>
                  {currentStep.subtitle}
                </Text>

                <Text style={[styles.stepDescription, { color: colors.text }]}>
                  {currentStep.description}
                </Text>

                {/* Lista de Características / Aspectos Clave */}
                <View style={styles.highlightsContainer}>
                  {currentStep.highlights.map((highlight, index) => (
                    <View
                      key={index}
                      style={[
                        styles.highlightItem,
                        {
                          backgroundColor: colors.surfaceSubtle,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.checkBadge,
                          {
                            backgroundColor: colors.primarySoft,
                            borderColor: colors.primaryBorder,
                          },
                        ]}
                      >
                        <Icon name="check" size={13} color={colors.primary} />
                      </View>
                      <Text
                        style={[
                          styles.highlightText,
                          { color: colors.text },
                        ]}
                      >
                        {highlight}
                      </Text>
                    </View>
                  ))}
                </View>
              </ScrollView>

              {/* Indicador de Progreso Paginado */}
              <View style={styles.progressRow}>
                {steps.map((step, idx) => {
                  const isActive = idx === currentStepIndex;
                  return (
                    <View
                      key={step.id}
                      style={[
                        styles.progressPill,
                        {
                          backgroundColor: isActive
                            ? colors.primary
                            : colors.border,
                          width: isActive ? 28 : 8,
                        },
                      ]}
                    />
                  );
                })}
              </View>

              {/* Barra Inferior de Navegación de Pasos */}
              <View
                style={[
                  styles.footerBar,
                  {
                    borderTopColor: colors.border,
                    backgroundColor: colors.surfaceSubtle,
                  },
                ]}
              >
                {/* Botón Anterior */}
                {!isFirstStep ? (
                  <Button
                    variant="outline"
                    size="md"
                    onPress={handleBack}
                    testID="onboarding-back-btn"
                    accessibilityLabel="Ir al paso anterior"
                    style={styles.navButton}
                  >
                    Anterior
                  </Button>
                ) : (
                  <View style={styles.navButtonPlaceholder} />
                )}

                {/* Botón Siguiente / Comenzar */}
                <Button
                  variant="primary"
                  size="md"
                  onPress={handleNext}
                  testID={isLastStep ? 'onboarding-finish-btn' : 'onboarding-next-btn'}
                  accessibilityLabel={
                    isLastStep
                      ? 'Comenzar a usar AGRONEX'
                      : 'Ir al siguiente paso del recorrido'
                  }
                  style={styles.navButton}
                >
                  {isLastStep ? 'Comenzar' : 'Siguiente'}
                </Button>
              </View>
            </View>
        </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.base,
  },
  modalCard: {
    width: '100%',
    maxWidth: 540,
    maxHeight: '90%',
    borderRadius: Radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    ...Platform.select({
      web: {
        boxShadow: '0 20px 40px rgba(0, 0, 0, 0.25)',
      } as any,
      default: {
        elevation: 8,
      },
    }),
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  roleBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  roleBadgeText: {
    fontFamily: Fonts.mono,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  stepBadgeText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '600',
  },
  skipButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
    minHeight: 36,
  },
  skipButtonText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '600',
  },
  bodyScroll: {
    flexGrow: 0,
  },
  bodyContent: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  iconContainerRow: {
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  iconCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTitle: {
    fontFamily: Fonts.heading,
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  stepSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: Spacing.base,
  },
  stepDescription: {
    fontFamily: Fonts.body,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  highlightsContainer: {
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  highlightItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  checkBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightText: {
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: Spacing.sm + 2,
  },
  progressPill: {
    height: 6,
    borderRadius: 3,
    ...Platform.select({
      web: {
        transition: 'width 200ms ease, background-color 200ms ease',
      } as any,
    }),
  },
  footerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
    gap: Spacing.md,
  },
  navButton: {
    minWidth: 110,
    minHeight: 44,
  },
  navButtonPlaceholder: {
    width: 110,
  },
});
