// expo/src/components/modals/GpsPermissionModal.tsx
// Modal de Solicitud de Permisos GPS con Contexto Agrícola Andino
// Andean Botanical Precision • Cero Emojis • Cero Em-Dashes
// Conforme a VAL-GPS-001 y Regla Agronómica RN-04

import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  Pressable,
  TouchableWithoutFeedback,
  ScrollView,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Typography, Shadows } from '../../theme/tokens';
import { Icon } from '../../theme/icons';
import { Button } from '../ui';
import {
  acquireCurrentGpsPosition,
  type GpsCoordinates,
} from '../../services/locationService';

export interface GpsPermissionModalProps {
  visible: boolean;
  onClose: () => void;
  onLocationAcquired: (coords: GpsCoordinates) => void;
}

export function GpsPermissionModal({
  visible,
  onClose,
  onLocationAcquired,
}: GpsPermissionModalProps) {
  const { colors, isDark } = useTheme();
  const [isAcquiring, setIsAcquiring] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleRequestPermissionAndLocate = async () => {
    setIsAcquiring(true);
    setErrorMessage(null);

    const result = await acquireCurrentGpsPosition();
    setIsAcquiring(false);

    if (result.success && result.coords) {
      onLocationAcquired(result.coords);
      onClose();
    } else {
      setErrorMessage(
        result.error ||
          'No se pudo conectar con el sensor satelital. Verifique los permisos de su navegador o dispositivo.'
      );
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View
              style={[
                styles.modalCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
              testID="gps-permission-dialog"
            >
              {/* Header */}
              <View
                style={[
                  styles.modalHeader,
                  {
                    borderBottomColor: colors.border,
                    backgroundColor: colors.surfaceSubtle,
                  },
                ]}
              >
                <View style={styles.headerLeft}>
                  <View
                    style={[
                      styles.headerIconBadge,
                      {
                        backgroundColor: colors.primarySoft,
                        borderColor: colors.primaryBorder,
                      },
                    ]}
                  >
                    <Icon name="gps" size={20} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.headerTitle, { color: colors.text }]}>
                      Permiso de Ubicación en Campo Andino
                    </Text>
                    <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
                      Georreferenciación satelital WGS84 para parcelas de palto Hass
                    </Text>
                  </View>
                </View>
                <Pressable
                  onPress={onClose}
                  style={({ pressed }) => [
                    styles.closeBtn,
                    {
                      backgroundColor: pressed ? colors.border : colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Cerrar diálogo de permisos"
                >
                  <Icon name="close" size={16} color={colors.textSecondary} />
                </Pressable>
              </View>

              <ScrollView style={styles.contentBody} showsVerticalScrollIndicator={false}>
                {/* Explicación Contextual */}
                <View style={styles.introBox}>
                  <Text style={[styles.introText, { color: colors.text }]}>
                    AGRONEX requiere acceder a la señal satelital GPS de su dispositivo para
                    georreferenciar su parcela y registrar con exactitud las coordenadas WGS84 y la
                    altitud en el valle de Andarapa.
                  </Text>
                </View>

                {/* 3 Pilares Técnicos Agronómicos */}
                <View style={styles.featuresList}>
                  <View
                    style={[
                      styles.featureCard,
                      {
                        backgroundColor: colors.surfaceSubtle,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.featureIconContainer}>
                      <Icon name="mountain" size={16} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.featureTitle, { color: colors.text }]}>
                        Cumplimiento de Norma RN-04
                      </Text>
                      <Text style={[styles.featureDesc, { color: colors.textSecondary }]}>
                        Verifica automáticamente que la parcela se encuentre dentro del piso altitudinal
                        óptimo de 2,000 a 3,800 m s.n.m. en Andarapa.
                      </Text>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.featureCard,
                      {
                        backgroundColor: colors.surfaceSubtle,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.featureIconContainer}>
                      <Icon name="crosshair" size={16} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.featureTitle, { color: colors.text }]}>
                        Chip de Telemetría de Precisión
                      </Text>
                      <Text style={[styles.featureDesc, { color: colors.textSecondary }]}>
                        Reporta el margen de error métrico (± metros) antes de guardar el catastro para
                        asegurar trazabilidad confiable.
                      </Text>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.featureCard,
                      {
                        backgroundColor: colors.surfaceSubtle,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.featureIconContainer}>
                      <Icon name="wifi" size={16} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.featureTitle, { color: colors.text }]}>
                        Recepción Satelital Offline
                      </Text>
                      <Text style={[styles.featureDesc, { color: colors.textSecondary }]}>
                        La constelación GNSS/GPS opera directamente sin necesidad de cobertura de datos
                        móviles ni conexión a internet en campo.
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Mensaje de Error si aplica */}
                {errorMessage && (
                  <View
                    style={[
                      styles.errorBox,
                      {
                        backgroundColor: isDark ? '#2D1515' : '#FEF2F2',
                        borderColor: colors.danger,
                      },
                    ]}
                  >
                    <Icon name="alert" size={16} color={colors.danger} />
                    <Text style={[styles.errorText, { color: colors.danger }]}>
                      {errorMessage}
                    </Text>
                  </View>
                )}
              </ScrollView>

              {/* Footer con Acciones */}
              <View
                style={[
                  styles.modalFooter,
                  {
                    borderTopColor: colors.border,
                    backgroundColor: colors.surfaceSubtle,
                  },
                ]}
              >
                <Button
                  title="Cancelar"
                  variant="outline"
                  size="md"
                  onPress={onClose}
                  disabled={isAcquiring}
                />
                <Button
                  title={isAcquiring ? 'Capturando Coordenadas...' : 'Permitir y Capturar GPS'}
                  variant="primary"
                  size="md"
                  iconName="gps"
                  loading={isAcquiring}
                  onPress={handleRequestPermissionAndLocate}
                />
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(12, 16, 13, 0.65)',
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
    ...Shadows.dialog,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.base,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  headerIconBadge: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    ...Typography.h3,
    fontWeight: '700',
  },
  headerSubtitle: {
    ...Typography.caption,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: Spacing.sm,
  },
  contentBody: {
    padding: Spacing.lg,
  },
  introBox: {
    marginBottom: Spacing.base,
  },
  introText: {
    ...Typography.body,
    lineHeight: 22,
  },
  featuresList: {
    gap: Spacing.sm,
    marginBottom: Spacing.base,
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: Spacing.md,
  },
  featureIconContainer: {
    width: 28,
    height: 28,
    borderRadius: Radius.sm,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  featureTitle: {
    ...Typography.bodySm,
    fontWeight: '700',
  },
  featureDesc: {
    ...Typography.caption,
    lineHeight: 18,
    marginTop: 2,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.sm,
    borderWidth: 1,
    marginBottom: Spacing.md,
  },
  errorText: {
    ...Typography.caption,
    fontWeight: '600',
    flex: 1,
  },
  modalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.base,
    borderTopWidth: 1,
    gap: Spacing.md,
  },
});
