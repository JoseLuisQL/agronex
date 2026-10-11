// expo/src/components/modals/DeleteActivityModal.tsx
// Modal Profesional de Anulación Lógica de Labores Agronómicas (RN-05)
// Refactorizado con ConfirmDialog / FormModal, TextArea y validación en tiempo real + onBlur
// Andean Botanical Precision • Cero Emojis • Cero Em-Dashes

import React, { useState, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Fonts } from '../../theme/tokens';
import { Icon } from '../../theme/icons';
import {
  FormModal,
  TextArea,
  Button,
  CalligraphRNText as Text,
} from '../ui';
import { useApp } from '../../context/AppProvider';
import { useToast } from '../../context/ToastContext';
import { errorMessage, type Activity, type ClientAction } from '../../../../packages/contracts/src';
import { isValidDeleteReason, validateDeleteReasonField } from '../../utils/formValidation';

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
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setReason('');
      setTouched(false);
      setSubmitting(false);
    }
  }, [visible]);

  if (!activity) return null;

  const isProducer = user?.role === 'productor';
  const isAuditedLocked = isProducer && activity.isAudited;
  const trimmedReason = reason.trim();
  const isReasonValid = isValidDeleteReason(trimmedReason);
  const reasonError =
    touched || (trimmedReason.length > 0 && !isReasonValid)
      ? validateDeleteReasonField(reason)
      : undefined;

  const handleConfirmDelete = async () => {
    setTouched(true);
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
    <FormModal
      visible={visible}
      onClose={onClose}
      title="Anulación de Labor Agronómica"
      subtitle={`${lotCode} • RN-05 Trazabilidad`}
      iconName="trash"
      tone="danger"
      size="sm"
      isDirty={trimmedReason.length > 0}
      loading={submitting}
      submitLabel={submitting ? 'Anulando...' : 'Confirmar Anulación'}
      submitVariant="danger"
      submitIconName="trash"
      submitDisabled={!isReasonValid || submitting}
      onSubmit={handleConfirmDelete}
      customFooter={
        isAuditedLocked ? (
          <View style={styles.lockedFooterRow}>
            <Button
              variant="secondary"
              size="sm"
              title="Cerrar"
              onPress={onClose}
            />
          </View>
        ) : undefined
      }
    >
      {/* Resumen compacto de la labor */}
      <View
        style={[
          styles.activitySummaryCard,
          {
            backgroundColor: colors.surfaceSubtle,
            borderColor: colors.border,
          },
        ]}
      >
        <View style={styles.summaryTopRow}>
          <Text style={[styles.summaryValue, { color: colors.text }]}>
            {activity.type}
          </Text>
          <Text style={[styles.summaryDate, { color: colors.textSecondary }]}>
            {activity.date}
          </Text>
        </View>
        {activity.description ? (
          <Text
            style={[styles.summaryDescription, { color: colors.textSecondary }]}
            numberOfLines={2}
          >
            {activity.description}
          </Text>
        ) : null}
      </View>

      {/* Si está auditada y el usuario es productor */}
      {isAuditedLocked ? (
        <View
          style={[
            styles.lockedBanner,
            {
              backgroundColor: colors.dangerSoft,
              borderColor: colors.dangerBorder,
            },
          ]}
        >
          <Icon name="lock" size={16} color={colors.danger} />
          <View style={styles.lockedTextCol}>
            <Text style={[styles.lockedBannerTitle, { color: colors.danger }]}>
              Labor Auditada y Rubricada
            </Text>
            <Text style={[styles.lockedBannerText, { color: colors.textSecondary }]}>
              Solamente un administrador puede anular labores rubricadas.
            </Text>
          </View>
        </View>
      ) : (
        <TextArea
          label="MOTIVO TÉCNICO (MÍN. 5 CARACTERES) *"
          placeholder="Ej. Registro duplicado por error de digitación..."
          rows={3}
          maxLength={250}
          showCount
          value={reason}
          onChangeText={setReason}
          onBlur={() => setTouched(true)}
          editable={!submitting}
          required
          error={reasonError}
          helperText="El registro pasará a estado ANULADO conservando trazabilidad de auditoría (RN-05)."
          accessibilityLabel="Motivo de anulación técnica"
        />
      )}
    </FormModal>
  );
}

const styles = StyleSheet.create({
  activitySummaryCard: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 4,
  },
  summaryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: 13,
    fontWeight: '800',
    fontFamily: Fonts.heading,
  },
  summaryDate: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  summaryDescription: {
    fontSize: 12,
    fontFamily: Fonts.body,
  },
  lockedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 10,
  },
  lockedTextCol: {
    flex: 1,
    gap: 2,
  },
  lockedBannerTitle: {
    fontSize: 12,
    fontWeight: '700',
    fontFamily: Fonts.heading,
  },
  lockedBannerText: {
    fontSize: 11,
    fontFamily: Fonts.body,
  },
  lockedFooterRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
});
