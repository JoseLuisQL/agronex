// expo/src/components/modals/DeleteActivityModal.tsx
// Modal de Anulación Lógica de Labores Agronómicas con Motivo Obligatorio
// Estándar de Trazabilidad SENASA / GlobalG.A.P. • Cero Emojis

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  TouchableWithoutFeedback,
  ScrollView,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Colors } from '../../theme/colors';
import { Radius, Spacing, Typography, Shadows } from '../../theme/tokens';
import { useApp } from '../../context/AppProvider';
import { useToast } from '../../context/ToastContext';
import { errorMessage, type Activity, type ClientAction } from '../../../../packages/contracts/src';

interface DeleteActivityModalProps {
  visible: boolean;
  onClose: () => void;
  activity: Activity | null;
  lotCode?: string;
  onDeleted?: () => void;
}

export function DeleteActivityModal({
  visible,
  onClose,
  activity,
  lotCode = 'LOTE-AND-001',
  onDeleted,
}: DeleteActivityModalProps) {
  const { user, dispatch } = useApp();
  const toast = useToast();

  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setReason('');
      setSubmitting(false);
    }
  }, [visible]);

  if (!activity) return null;

  const isProducer = user?.role === 'productor';
  const isAuditedLocked = isProducer && activity.isAudited;
  const trimmedReason = reason.trim();
  const isReasonValid = trimmedReason.length >= 5;

  const handleConfirmDelete = async () => {
    if (isAuditedLocked) {
      toast.error(
        'Operacion Bloqueada (AUDITED_LOCKED)',
        'Esta labor ya ha sido auditada y certificada. No puede ser anulada por un productor.'
      );
      return;
    }

    if (!isReasonValid) {
      toast.warning(
        'Motivo Requerido (REASON_REQUIRED)',
        'Debe detallar un motivo de al menos 5 caracteres para la anulación.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const actionId = crypto.randomUUID();
      const action: ClientAction = {
        id: actionId,
        type: 'ACTIVITY_DELETE',
        payload: {
          id: activity.id,
          reason: trimmedReason,
        },
      };

      await dispatch(action);
      toast.success(
        'Labor Anulada Exitosamente',
        '0 ms de latencia: Registro archivado lógicamente conservando la trazabilidad de evidencias.'
      );
      if (onDeleted) onDeleted();
      onClose();
    } catch (err) {
      toast.error('Error al anular labor', errorMessage(err) || 'Error desconocido');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.modalCard}>
              {/* Encabezado */}
              <View style={styles.modalHeader}>
                <View style={styles.headerLeft}>
                  <MaterialIcons
                    name="delete-sweep"
                    size={22}
                    color="#BA1A1A"
                    style={{ marginRight: 8 }}
                  />
                  <View>
                    <Text style={styles.headerTitle}>Anulación de Labor Agronómica</Text>
                    <Text style={styles.headerSubtitle}>
                      {lotCode} • Trazabilidad Inmutable SENASA
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={onClose}
                  style={styles.closeBtn}
                  activeOpacity={0.7}
                  disabled={submitting}
                >
                  <MaterialIcons name="close" size={20} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {/* Resumen de la labor */}
                <View style={styles.activitySummaryCard}>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>TIPO DE LABOR</Text>
                    <Text style={styles.summaryValue}>{activity.type}</Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>FECHA DE EJECUCIÓN</Text>
                    <Text style={styles.summaryValue}>{activity.date}</Text>
                  </View>
                  {activity.description ? (
                    <View style={styles.summaryRowLast}>
                      <Text style={styles.summaryLabel}>DESCRIPCIÓN</Text>
                      <Text style={styles.summaryDescription}>{activity.description}</Text>
                    </View>
                  ) : null}
                </View>

                {/* Advertencia agronómica de eliminación lógica */}
                <View style={styles.infoBanner}>
                  <MaterialIcons
                    name="shield"
                    size={18}
                    color={Colors.primary}
                    style={{ marginRight: 8, marginTop: 1 }}
                  />
                  <Text style={styles.infoBannerText}>
                    Conforme al protocolo de trazabilidad de Palto Hass en Andarapa, los registros no se borran físicamente. La labor y sus evidencias fotográficas se archivarán con auditoría digital.
                  </Text>
                </View>

                {/* Si está auditada y el usuario es productor */}
                {isAuditedLocked ? (
                  <View style={styles.lockedBanner}>
                    <MaterialIcons
                      name="lock"
                      size={20}
                      color="#BA1A1A"
                      style={{ marginRight: 8 }}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.lockedBannerTitle}>Labor Auditada (AUDITED_LOCKED)</Text>
                      <Text style={styles.lockedBannerText}>
                        Esta labor ha sido validada y rubricada por un auditor técnico. Solamente un administrador puede anular labores auditadas.
                      </Text>
                    </View>
                  </View>
                ) : (
                  <View style={styles.formSection}>
                    <Text style={styles.inputLabel}>
                      MOTIVO O JUSTIFICACIÓN TÉCNICA (MÍNIMO 5 CARACTERES)
                    </Text>
                    <TextInput
                      style={[
                        styles.textInput,
                        trimmedReason.length > 0 && !isReasonValid && styles.textInputInvalid,
                      ]}
                      placeholder="Ej. Registro duplicado por error de tipeo en fecha..."
                      placeholderTextColor={Colors.outline}
                      multiline
                      numberOfLines={3}
                      value={reason}
                      onChangeText={setReason}
                      maxLength={250}
                      editable={!submitting}
                    />
                    <View style={styles.counterRow}>
                      <Text
                        style={[
                          styles.counterText,
                          trimmedReason.length > 0 && !isReasonValid && styles.counterTextInvalid,
                        ]}
                      >
                        {trimmedReason.length} / 250 caracteres (mínimo 5)
                      </Text>
                    </View>
                  </View>
                )}
              </ScrollView>

              {/* Botones de acción */}
              <View style={styles.actionsRow}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={onClose}
                  activeOpacity={0.8}
                  disabled={submitting}
                >
                  <Text style={styles.cancelBtnText}>Cancelar</Text>
                </TouchableOpacity>

                {!isAuditedLocked && (
                  <TouchableOpacity
                    style={[
                      styles.confirmBtn,
                      (!isReasonValid || submitting) && styles.confirmBtnDisabled,
                    ]}
                    onPress={handleConfirmDelete}
                    activeOpacity={0.85}
                    disabled={!isReasonValid || submitting}
                  >
                    <MaterialIcons
                      name="delete-forever"
                      size={18}
                      color="#FFFFFF"
                      style={{ marginRight: 6 }}
                    />
                    <Text style={styles.confirmBtnText}>
                      {submitting ? 'Anulando...' : 'Confirmar Anulación'}
                    </Text>
                  </TouchableOpacity>
                )}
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
    backgroundColor: 'rgba(10, 36, 20, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  modalCard: {
    width: '100%',
    maxWidth: 520,
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.outlineVariant,
    padding: Spacing.lg,
    maxHeight: '90%',
    ...Shadows.tactile1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.outlineVariant,
    marginBottom: Spacing.md,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    ...Typography.headlineSm,
    color: Colors.text,
    fontWeight: '800',
  },
  headerSubtitle: {
    ...Typography.labelMicro,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceContainerLow,
  },
  scrollContent: {
    maxHeight: 400,
  },
  activitySummaryCard: {
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 6,
    marginBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: Colors.outlineVariant,
  },
  summaryRowLast: {
    paddingTop: 2,
  },
  summaryLabel: {
    ...Typography.labelMicro,
    color: Colors.textSecondary,
    fontWeight: '700',
  },
  summaryValue: {
    ...Typography.bodySm,
    color: Colors.text,
    fontWeight: '700',
  },
  summaryDescription: {
    ...Typography.bodySm,
    color: Colors.text,
    marginTop: 2,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.surfaceContainerHigh,
    borderRadius: Radius.md,
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
    padding: Spacing.sm,
    marginBottom: Spacing.md,
  },
  infoBannerText: {
    ...Typography.bodyXs,
    color: Colors.text,
    flex: 1,
    lineHeight: 18,
  },
  lockedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFDAD6',
    borderRadius: Radius.md,
    borderLeftWidth: 3,
    borderLeftColor: '#BA1A1A',
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  lockedBannerTitle: {
    ...Typography.labelSm,
    color: '#BA1A1A',
    fontWeight: '800',
    marginBottom: 2,
  },
  lockedBannerText: {
    ...Typography.bodyXs,
    color: '#410002',
    lineHeight: 16,
  },
  formSection: {
    marginBottom: Spacing.md,
  },
  inputLabel: {
    ...Typography.labelMicro,
    color: Colors.textSecondary,
    fontWeight: '700',
    marginBottom: 6,
  },
  textInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    ...Typography.bodySm,
    color: Colors.text,
    minHeight: 70,
    textAlignVertical: 'top',
  },
  textInputInvalid: {
    borderColor: '#BA1A1A',
  },
  counterRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  counterText: {
    ...Typography.bodyXs,
    color: Colors.textSecondary,
  },
  counterTextInvalid: {
    color: '#BA1A1A',
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.outlineVariant,
  },
  cancelBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    backgroundColor: '#FFFFFF',
  },
  cancelBtnText: {
    ...Typography.labelSm,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  confirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#BA1A1A',
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderRadius: Radius.md,
    ...Shadows.tactile1,
  },
  confirmBtnDisabled: {
    backgroundColor: Colors.outline,
    opacity: 0.6,
  },
  confirmBtnText: {
    ...Typography.labelSm,
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
