// expo/src/components/modals/DeleteActivityModal.tsx
// Modal Accesible de Anulación Lógica de Labores Agronómicas con Motivo Obligatorio
// Estándar de Trazabilidad SENASA / GlobalG.A.P. • Andean Botanical Precision • Cero Emojis

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  Pressable,
  TextInput,
  TouchableWithoutFeedback,
  ScrollView,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Fonts } from '../../theme/tokens';
import { Icon } from '../../theme/icons';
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
  const { colors } = useTheme();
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
        'La labor fue retirada del cuaderno de campo y archivada en el historial de trazabilidad.'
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
      accessibilityViewIsModal={true}
    >
      <TouchableWithoutFeedback onPress={onClose} accessibilityLabel="Cerrar modal">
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
              accessibilityRole="alert"
              aria-modal={true}
              accessibilityLabel="Confirmar anulación de labor agronómica"
            >
              {/* Encabezado */}
              <View
                style={[
                  styles.modalHeader,
                  { borderBottomColor: colors.border },
                ]}
              >
                <View style={styles.headerLeft}>
                  <View
                    style={[
                      styles.iconCircle,
                      { backgroundColor: colors.dangerSoft },
                    ]}
                  >
                    <Icon name="trash" size={20} color={colors.danger} />
                  </View>
                  <View style={styles.headerTexts}>
                    <Text style={[styles.headerTitle, { color: colors.text }]}>
                      Anulación de Labor Agronómica
                    </Text>
                    <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
                      {lotCode} • Cuaderno de Campo
                    </Text>
                  </View>
                </View>
                <Pressable
                  onPress={onClose}
                  style={({ pressed }) => [
                    styles.closeBtn,
                    {
                      backgroundColor: pressed ? colors.surfaceSubtle : colors.surfaceSubtle,
                      borderColor: colors.border,
                    },
                  ]}
                  disabled={submitting}
                  accessibilityRole="button"
                  accessibilityLabel="Cerrar diálogo de anulación"
                >
                  <Icon name="close" size={18} color={colors.textSecondary} />
                </Pressable>
              </View>

              <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {/* Resumen de la labor */}
                <View
                  style={[
                    styles.activitySummaryCard,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={[styles.summaryRow, { borderBottomColor: colors.border }]}>
                    <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>
                      TIPO DE LABOR
                    </Text>
                    <Text style={[styles.summaryValue, { color: colors.text }]}>
                      {activity.type}
                    </Text>
                  </View>
                  <View style={[styles.summaryRow, { borderBottomColor: colors.border }]}>
                    <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>
                      FECHA DE EJECUCIÓN
                    </Text>
                    <Text style={[styles.summaryValue, { color: colors.text }]}>
                      {activity.date}
                    </Text>
                  </View>
                  {activity.description ? (
                    <View style={styles.summaryRowLast}>
                      <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>
                        DESCRIPCIÓN
                      </Text>
                      <Text style={[styles.summaryDescription, { color: colors.text }]}>
                        {activity.description}
                      </Text>
                    </View>
                  ) : null}
                </View>

                {/* Advertencia agronómica de eliminación lógica */}
                <View
                  style={[
                    styles.infoBanner,
                    {
                      backgroundColor: colors.primarySoft,
                      borderColor: colors.primaryBorder,
                    },
                  ]}
                >
                  <View style={styles.infoBannerIconWrap}>
                    <Icon name="shield" size={16} color={colors.primary} />
                  </View>
                  <Text style={[styles.infoBannerText, { color: colors.text }]}>
                    Para preservar la trazabilidad del lote (RN-05), la labor quedará marcada como anulada junto con sus evidencias fotográficas.
                  </Text>
                </View>

                {/* Si está auditada y el usuario es productor */}
                {isAuditedLocked ? (
                  <View
                    style={[
                      styles.lockedBanner,
                      {
                        backgroundColor: colors.dangerSoft,
                        borderColor: colors.danger,
                      },
                    ]}
                  >
                    <View style={styles.lockedIconWrap}>
                      <Icon name="lock" size={18} color={colors.danger} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.lockedBannerTitle, { color: colors.danger }]}>
                        Labor Auditada y Rubricada
                      </Text>
                      <Text style={[styles.lockedBannerText, { color: colors.textSecondary }]}>
                        Esta labor ha sido validada y rubricada por un auditor técnico. Solamente un administrador puede anular labores auditadas.
                      </Text>
                    </View>
                  </View>
                ) : (
                  <View style={styles.formSection}>
                    <Text style={[styles.inputLabel, { color: colors.textMuted }]}>
                      MOTIVO O JUSTIFICACIÓN TÉCNICA (MÍNIMO 5 CARACTERES)
                    </Text>
                    <TextInput
                      style={[
                        styles.textInput,
                        {
                          backgroundColor: colors.surfaceSubtle,
                          borderColor:
                            trimmedReason.length > 0 && !isReasonValid
                              ? colors.danger
                              : colors.border,
                          color: colors.text,
                        },
                      ]}
                      placeholder="Ej. Registro duplicado por error de digitación en fecha..."
                      placeholderTextColor={colors.textMuted}
                      multiline
                      numberOfLines={3}
                      value={reason}
                      onChangeText={setReason}
                      maxLength={250}
                      editable={!submitting}
                      accessibilityLabel="Motivo de anulación técnica"
                      accessibilityHint="Ingrese un mínimo de 5 caracteres explicando la anulación"
                    />
                    <View style={styles.counterRow}>
                      <Text
                        style={[
                          styles.counterText,
                          {
                            color:
                              trimmedReason.length > 0 && !isReasonValid
                                ? colors.danger
                                : colors.textMuted,
                          },
                        ]}
                      >
                        {trimmedReason.length} / 250 caracteres (mínimo 5)
                      </Text>
                    </View>
                  </View>
                )}
              </ScrollView>

              {/* Botones de acción */}
              <View
                style={[
                  styles.actionsRow,
                  { borderTopColor: colors.border },
                ]}
              >
                <Pressable
                  style={({ pressed }) => [
                    styles.cancelBtn,
                    {
                      backgroundColor: pressed ? colors.surfaceSubtle : colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={onClose}
                  disabled={submitting}
                  accessibilityRole="button"
                  accessibilityLabel="Cancelar y volver"
                >
                  <Text style={[styles.cancelBtnText, { color: colors.text }]}>Cancelar</Text>
                </Pressable>

                {!isAuditedLocked && (
                  <Pressable
                    style={({ pressed }) => [
                      styles.confirmBtn,
                      {
                        backgroundColor:
                          !isReasonValid || submitting ? colors.borderStrong : colors.danger,
                        opacity: pressed ? 0.88 : 1,
                      },
                    ]}
                    onPress={handleConfirmDelete}
                    disabled={!isReasonValid || submitting}
                    accessibilityRole="button"
                    accessibilityLabel="Confirmar anulación de labor"
                  >
                    <View style={{ marginRight: 6 }}>
                      <Icon name="trash" size={16} color="#FFFFFF" />
                    </View>
                    <Text style={styles.confirmBtnText}>
                      {submitting ? 'Anulando...' : 'Confirmar Anulación'}
                    </Text>
                  </Pressable>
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
    backgroundColor: 'rgba(12, 16, 13, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  modalCard: {
    width: '100%',
    maxWidth: 520,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.lg,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    marginBottom: Spacing.md,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  headerTexts: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 16,
    fontFamily: Fonts.heading,
    fontWeight: '700',
  },
  headerSubtitle: {
    fontSize: 12,
    fontFamily: Fonts.body,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  scrollContent: {
    maxHeight: 400,
  },
  activitySummaryCard: {
    borderRadius: Radius.md,
    borderWidth: 1,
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
  },
  summaryRowLast: {
    paddingTop: 2,
  },
  summaryLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  summaryValue: {
    fontSize: 13,
    fontWeight: '700',
    fontFamily: Fonts.heading,
  },
  summaryDescription: {
    fontSize: 12,
    fontFamily: Fonts.body,
    marginTop: 2,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.sm + 2,
    marginBottom: Spacing.md,
  },
  infoBannerIconWrap: {
    marginRight: 8,
    marginTop: 1,
  },
  infoBannerText: {
    fontSize: 12,
    fontFamily: Fonts.body,
    flex: 1,
    lineHeight: 17,
  },
  lockedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  lockedIconWrap: {
    marginRight: 8,
  },
  lockedBannerTitle: {
    fontSize: 12,
    fontWeight: '700',
    fontFamily: Fonts.heading,
    marginBottom: 2,
  },
  lockedBannerText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    lineHeight: 15,
  },
  formSection: {
    marginBottom: Spacing.md,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    fontSize: 13,
    fontFamily: Fonts.body,
    minHeight: 74,
    textAlignVertical: 'top',
  },
  counterRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  counterText: {
    fontSize: 11,
    fontFamily: Fonts.mono,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
  },
  cancelBtn: {
    minHeight: 44,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 13,
    fontFamily: Fonts.heading,
    fontWeight: '600',
  },
  confirmBtn: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
  },
  confirmBtnText: {
    fontSize: 13,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
