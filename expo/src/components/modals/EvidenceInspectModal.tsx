// expo/src/components/modals/EvidenceInspectModal.tsx
// Modal Profesional de Inspección y Auditoría de Evidencias Fotográficas
// Refactorizado con Modal, ModalHeader, ModalBody, ModalFooter y Button
// Andean Botanical Precision • Lucide Iconography • Cero Emojis • Cero Em-Dashes

import React, { useState, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Fonts } from '../../theme/tokens';
import { Icon } from '../../theme/icons';
import {
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
  CalligraphRNText as Text,
} from '../ui';
import type { Evidence } from '../../../../packages/contracts/src';
import { resolveMediaUrl } from '../../utils/mediaUrl';

export interface EvidenceInspectModalProps {
  visible: boolean;
  onClose: () => void;
  evidence: Evidence | null;
  lotCode?: string;
  onAuditApprove?: (evidenceId: string) => void;
  onAuditReject?: (evidenceId: string) => void;
  canAudit?: boolean;
  publicMode?: boolean;
}

export function EvidenceInspectModal({
  visible,
  onClose,
  evidence,
  lotCode = 'Lote no identificado',
  onAuditApprove,
  onAuditReject,
  canAudit = false,
  publicMode = false,
}: EvidenceInspectModalProps) {
  const { colors } = useTheme();
  const rawUrl = evidence?.remoteUrl || evidence?.localUri || '';
  const imageUrl = resolveMediaUrl(rawUrl);

  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [evidence]);

  if (!evidence) return null;

  const isUploaded = evidence.uploadStatus === 'UPLOADED';
  const isFailed = evidence.uploadStatus === 'FAILED';
  const isApproved = evidence.auditStatus === 'APROBADO';
  const isRejected = evidence.auditStatus === 'RECHAZADO';
  const evidenceOverlayLabel = publicMode
    ? 'EVIDENCIA PUBLICADA'
    : isApproved
    ? 'EVIDENCIA APROBADA'
    : isRejected
    ? 'EVIDENCIA RECHAZADA'
    : 'EVIDENCIA PENDIENTE DE AUDITORÍA';
  const allowAudit = canAudit && !publicMode;

  const formattedDate = evidence.capturedAt
    ? new Date(evidence.capturedAt).toLocaleDateString('es-PE', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'No registrada';

  return (
    <Modal visible={visible} onClose={onClose} size="sm">
      <ModalHeader
        title={publicMode ? 'Evidencia de Trazabilidad' : 'Inspección de Evidencia'}
        subtitle={publicMode ? `${lotCode} • Registro público` : `${lotCode} • Andarapa`}
        iconName="image"
        onClose={onClose}
      />

      <ModalBody>
        {/* Fotografía Compacta */}
        <View
          style={[
            styles.imageContainer,
            {
              borderColor: colors.border,
              backgroundColor: colors.surfaceSubtle,
            },
          ]}
        >
          {imageUrl && !imageError ? (
            <Image
              source={{ uri: imageUrl }}
              style={styles.photoImg}
              contentFit="cover"
              transition={200}
              cachePolicy="memory-disk"
              onError={() => setImageError(true)}
            />
          ) : (
            <View style={styles.noImageBox}>
              <Icon name="camera" size={34} color={colors.primary} />
              <Text style={[styles.noImageText, { color: colors.text }]}>
                Evidencia de Labor Registrada
              </Text>
              <Text style={[styles.noImageSub, { color: colors.textMuted }]}>
                {imageError
                  ? 'Vista previa temporalmente no disponible'
                  : 'Registro fotográfico capturado en campo'}
              </Text>
            </View>
          )}
          <View
            style={[
              styles.tagOverlay,
              {
                backgroundColor: colors.primaryDark,
                borderColor: colors.primaryBorder,
              },
            ]}
          >
            <View
              style={[
                styles.greenPip,
                { backgroundColor: colors.inversePrimary },
              ]}
            />
            <Text style={[styles.tagText, { color: colors.onPrimary }]}>
              {evidenceOverlayLabel}
            </Text>
          </View>
        </View>

        {/* Descripción y Metadatos */}
        <View style={styles.metaSection}>
          <Text style={[styles.captionText, { color: colors.text }]}>
            {evidence.caption || 'Registro fotográfico de labor agronómica en campo.'}
          </Text>

          <View style={styles.telemetryGrid}>
            <View
              style={[
                styles.telemetryItem,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.itemLabel, { color: colors.textSecondary }]}>
                LOTE
              </Text>
              <Text style={[styles.itemValue, { color: colors.text }]}>{lotCode}</Text>
            </View>

            <View
              style={[
                styles.telemetryItem,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.itemLabel, { color: colors.textSecondary }]}>
                CAPTURA
              </Text>
              <Text style={[styles.itemValue, { color: colors.text }]} numberOfLines={1}>
                {formattedDate}
              </Text>
            </View>

            {!publicMode ? (
              <View
                style={[
                  styles.telemetryItem,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={[styles.itemLabel, { color: colors.textSecondary }]}>
                  SINCRONIZACIÓN
                </Text>
                <Text
                  style={[
                    styles.itemValue,
                    {
                      color: isUploaded
                        ? colors.success
                        : isFailed
                        ? colors.danger
                        : colors.warning,
                    },
                  ]}
                >
                  {isUploaded
                    ? 'En la nube'
                    : isFailed
                    ? 'Error sync'
                    : 'En Outbox'}
                </Text>
              </View>
            ) : null}

            {!publicMode ? (
              <View
                style={[
                  styles.telemetryItem,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={[styles.itemLabel, { color: colors.textSecondary }]}>
                  AUDITORÍA
                </Text>
                <Text
                  style={[
                    styles.itemValue,
                    {
                      color: isApproved
                        ? colors.success
                        : isRejected
                        ? colors.danger
                        : colors.textSecondary,
                    },
                  ]}
                >
                  {isApproved
                    ? 'Aprobada'
                    : isRejected
                    ? 'Rechazada'
                    : 'Pendiente'}
                </Text>
              </View>
            ) : null}
          </View>

          {!publicMode ? (
            <View
              style={[
                styles.cryptoBox,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.cryptoTitle, { color: colors.textSecondary }]}>
                ID:
              </Text>
              <Text
                style={[styles.cryptoHash, { color: colors.textMuted }]}
                numberOfLines={1}
              >
                {evidence.id}
              </Text>
            </View>
          ) : null}
        </View>
      </ModalBody>

      {/* Botonera de Acciones */}
      <ModalFooter align="right">
        <Button
          variant="outline"
          size="sm"
          title="Cerrar"
          onPress={onClose}
          accessibilityLabel="Cerrar modal"
        />

        {allowAudit && onAuditReject && (
          <Button
            variant="danger"
            size="sm"
            iconName="alert"
            title="Rechazar"
            onPress={() => {
              onAuditReject(evidence.id);
              onClose();
            }}
            accessibilityLabel="Rechazar evidencia"
          />
        )}

        {allowAudit && onAuditApprove && (
          <Button
            variant="primary"
            size="sm"
            iconName="check"
            title="Aprobar para QR"
            onPress={() => {
              onAuditApprove(evidence.id);
              onClose();
            }}
            accessibilityLabel="Aprobar evidencia para pasaporte QR"
          />
        )}
      </ModalFooter>
    </Modal>
  );
}

const styles = StyleSheet.create({
  imageContainer: {
    height: 190,
    borderRadius: Radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    position: 'relative',
  },
  photoImg: {
    width: '100%',
    height: '100%',
  },
  noImageBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: Spacing.md,
  },
  noImageText: {
    fontFamily: Fonts.heading,
    fontWeight: '700',
    fontSize: 13,
  },
  noImageSub: {
    fontFamily: Fonts.body,
    fontSize: 11,
    textAlign: 'center',
    paddingHorizontal: Spacing.md,
  },
  tagOverlay: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.xs,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  greenPip: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  tagText: {
    fontFamily: Fonts.mono,
    fontWeight: '800',
    fontSize: 9,
    letterSpacing: 0.4,
  },
  metaSection: {
    gap: 8,
  },
  captionText: {
    fontFamily: Fonts.body,
    fontWeight: '600',
    fontSize: 12,
    lineHeight: 17,
  },
  telemetryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  telemetryItem: {
    width: '48%',
    flexGrow: 1,
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 2,
  },
  itemLabel: {
    fontFamily: Fonts.mono,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  itemValue: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '700',
  },
  cryptoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 6,
  },
  cryptoTitle: {
    fontFamily: Fonts.mono,
    fontSize: 9,
    fontWeight: '800',
  },
  cryptoHash: {
    fontFamily: Fonts.mono,
    fontSize: 10,
    flex: 1,
  },
});
