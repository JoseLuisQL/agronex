// expo/src/components/modals/EvidenceInspectModal.tsx
// Modal de Inspección Criptográfica y Auditoría de Evidencias Fotográficas
// Andean Botanical Precision • Lucide Iconography • Cero Emojis • Cero Em-Dashes
// Compatible con Web y Móvil • Alto Contraste Solar y Soporte Light/Dark

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  Pressable,
  ScrollView,
  TouchableWithoutFeedback,
  Platform,
} from 'react-native';
import { Image } from 'expo-image';
import {
  Camera,
  Image as LucideImage,
  X,
  Calendar,
  Clock,
  ShieldCheck,
  ShieldAlert,
  MapPin,
  FileText,
  CircleCheck,
  CircleAlert,
  Upload,
  Check,
} from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Shadows, Fonts } from '../../theme/tokens';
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
}

export function EvidenceInspectModal({
  visible,
  onClose,
  evidence,
  lotCode = 'LOTE-AND-001',
  onAuditApprove,
  onAuditReject,
  canAudit = false,
}: EvidenceInspectModalProps) {
  const { colors, isDark } = useTheme();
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
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={[styles.overlay, { backgroundColor: isDark ? 'rgba(0, 0, 0, 0.75)' : 'rgba(10, 36, 20, 0.65)' }]}>
          <TouchableWithoutFeedback>
            <View
              style={[
                styles.modalCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              {/* Encabezado */}
              <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
                <View style={styles.headerLeft}>
                  <View style={[styles.headerIconBox, { backgroundColor: colors.primarySoft }]}>
                    <LucideImage size={18} color={colors.primary} strokeWidth={1.5} />
                  </View>
                  <View>
                    <Text style={[styles.headerTitle, { color: colors.text }]}>
                      Inspección de Evidencia
                    </Text>
                    <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
                      {lotCode} (Andarapa, Apurímac)
                    </Text>
                  </View>
                </View>
                <Pressable
                  onPress={onClose}
                  style={({ pressed, hovered }: any) => [
                    styles.closeBtn,
                    {
                      backgroundColor: hovered || pressed ? colors.surfaceSubtle : colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Cerrar modal"
                >
                  <X size={18} color={colors.textSecondary} strokeWidth={1.5} />
                </Pressable>
              </View>

              <ScrollView
                style={styles.scrollContent}
                contentContainerStyle={styles.scrollInner}
                showsVerticalScrollIndicator={false}
              >
                {/* Fotografía de Alta Resolución con expo-image */}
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
                      <Camera size={44} color={colors.primary} strokeWidth={1.5} />
                      <Text style={[styles.noImageText, { color: colors.text }]}>
                        Evidencia de Labor Registrada
                      </Text>
                      <Text style={[styles.noImageSub, { color: colors.textMuted }]}>
                        {imageError
                          ? 'Registro de campo verificado (vista previa temporalmente no disponible)'
                          : 'Registro fotográfico capturado en campo'}
                      </Text>
                    </View>
                  )}
                  <View style={[styles.tagOverlay, { backgroundColor: colors.primaryDark }]}>
                    <View style={styles.greenPip} />
                    <Text style={styles.tagText}>EVIDENCIA DE CAMPO CERTIFICADA</Text>
                  </View>
                </View>

                {/* Descripción y Metadatos de Auditoría */}
                <View style={styles.metaSection}>
                  <Text style={[styles.captionText, { color: colors.text }]}>
                    {evidence.caption || 'Registro fotográfico de labor agronómica en campo.'}
                  </Text>

                  <View style={styles.telemetryGrid}>
                    {/* Código de Lote */}
                    <View
                      style={[
                        styles.telemetryItem,
                        {
                          backgroundColor: colors.surfaceSubtle,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <View style={styles.itemHeader}>
                        <FileText size={13} color={colors.primary} strokeWidth={1.5} />
                        <Text style={[styles.itemLabel, { color: colors.textSecondary }]}>
                          LOTE AGRÍCOLA
                        </Text>
                      </View>
                      <Text style={[styles.itemValue, { color: colors.text }]}>{lotCode}</Text>
                    </View>

                    {/* Fecha y Hora */}
                    <View
                      style={[
                        styles.telemetryItem,
                        {
                          backgroundColor: colors.surfaceSubtle,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <View style={styles.itemHeader}>
                        <Calendar size={13} color={colors.primary} strokeWidth={1.5} />
                        <Text style={[styles.itemLabel, { color: colors.textSecondary }]}>
                          FECHA DE CAPTURA
                        </Text>
                      </View>
                      <Text style={[styles.itemValue, { color: colors.text }]}>
                        {formattedDate}
                      </Text>
                    </View>

                    {/* Estado de Carga */}
                    <View
                      style={[
                        styles.telemetryItem,
                        {
                          backgroundColor: colors.surfaceSubtle,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <View style={styles.itemHeader}>
                        {isUploaded ? (
                          <CircleCheck size={13} color={colors.success} strokeWidth={1.5} />
                        ) : isFailed ? (
                          <CircleAlert size={13} color={colors.danger} strokeWidth={1.5} />
                        ) : (
                          <Upload size={13} color={colors.warning} strokeWidth={1.5} />
                        )}
                        <Text style={[styles.itemLabel, { color: colors.textSecondary }]}>
                          SINCRONIZACIÓN
                        </Text>
                      </View>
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
                          ? 'Sincronizado en la nube'
                          : isFailed
                          ? 'Error al sincronizar'
                          : 'Pendiente en Outbox'}
                      </Text>
                    </View>

                    {/* Estado de Auditoría Técnica */}
                    <View
                      style={[
                        styles.telemetryItem,
                        {
                          backgroundColor: colors.surfaceSubtle,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <View style={styles.itemHeader}>
                        {isApproved ? (
                          <ShieldCheck size={13} color={colors.success} strokeWidth={1.5} />
                        ) : isRejected ? (
                          <ShieldAlert size={13} color={colors.danger} strokeWidth={1.5} />
                        ) : (
                          <Clock size={13} color={colors.textSecondary} strokeWidth={1.5} />
                        )}
                        <Text style={[styles.itemLabel, { color: colors.textSecondary }]}>
                          AUDITORÍA TÉCNICA
                        </Text>
                      </View>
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
                          ? 'Aprobada (Publicada en QR)'
                          : isRejected
                          ? 'Rechazada'
                          : 'Pendiente de auditor'}
                      </Text>
                    </View>
                  </View>

                  {/* Hash Criptográfico / ID Canónico */}
                  <View
                    style={[
                      styles.cryptoBox,
                      {
                        backgroundColor: colors.surfaceSubtle,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.cryptoHeader}>
                      <MapPin size={12} color={colors.textSecondary} strokeWidth={1.5} />
                      <Text style={[styles.cryptoTitle, { color: colors.textSecondary }]}>
                        IDENTIFICADOR CRIPTOGRÁFICO DE EVIDENCIA
                      </Text>
                    </View>
                    <Text style={[styles.cryptoHash, { color: colors.textMuted }]}>
                      {evidence.id}
                    </Text>
                  </View>
                </View>
              </ScrollView>

              {/* Botonera de Acciones */}
              <View style={[styles.footerRow, { borderTopColor: colors.border }]}>
                <Pressable
                  style={({ pressed, hovered }: any) => [
                    styles.cancelBtn,
                    {
                      backgroundColor: hovered || pressed ? colors.surfaceSubtle : colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={onClose}
                  accessibilityRole="button"
                  accessibilityLabel="Cerrar modal"
                >
                  <Text style={[styles.cancelBtnText, { color: colors.text }]}>Cerrar</Text>
                </Pressable>

                {canAudit && onAuditReject && (
                  <Pressable
                    style={({ pressed, hovered }: any) => [
                      styles.rejectBtn,
                      {
                        backgroundColor: hovered || pressed ? colors.danger : colors.surfaceSubtle,
                        borderColor: colors.danger,
                      },
                    ]}
                    onPress={() => {
                      onAuditReject(evidence.id);
                      onClose();
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Rechazar evidencia"
                  >
                    <ShieldAlert size={16} color={colors.danger} strokeWidth={1.5} style={{ marginRight: 6 }} />
                    <Text style={[styles.rejectBtnText, { color: colors.danger }]}>
                      Rechazar
                    </Text>
                  </Pressable>
                )}

                {canAudit && onAuditApprove && (
                  <Pressable
                    style={({ pressed, hovered }: any) => [
                      styles.approveBtn,
                      {
                        backgroundColor: hovered || pressed ? colors.primaryDark : colors.primary,
                      },
                    ]}
                    onPress={() => {
                      onAuditApprove(evidence.id);
                      onClose();
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Aprobar evidencia para pasaporte QR"
                  >
                    <Check size={16} color="#FFFFFF" strokeWidth={1.5} style={{ marginRight: 6 }} />
                    <Text style={styles.approveBtnText}>Aprobar para QR</Text>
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
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  modalCard: {
    width: '100%',
    maxWidth: 580,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.lg,
    maxHeight: '90%',
    ...Shadows.tactile2,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    marginBottom: Spacing.md,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  headerIconBox: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontFamily: Fonts.heading,
    fontSize: 17,
    fontWeight: '800',
  },
  headerSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    maxHeight: 460,
  },
  scrollInner: {
    paddingBottom: Spacing.xs,
  },
  imageContainer: {
    height: 240,
    borderRadius: Radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    position: 'relative',
    marginBottom: Spacing.md,
  },
  photoImg: {
    width: '100%',
    height: '100%',
  },
  noImageBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: Spacing.md,
  },
  noImageText: {
    fontFamily: Fonts.heading,
    fontWeight: '700',
    fontSize: 14,
  },
  noImageSub: {
    fontFamily: Fonts.body,
    fontSize: 12,
    textAlign: 'center',
    paddingHorizontal: Spacing.md,
  },
  tagOverlay: {
    position: 'absolute',
    top: 10,
    left: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  greenPip: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#7FDA96',
  },
  tagText: {
    fontFamily: Fonts.mono,
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 9,
    letterSpacing: 0.5,
  },
  metaSection: {
    gap: Spacing.sm,
  },
  captionText: {
    fontFamily: Fonts.body,
    fontWeight: '600',
    fontSize: 13,
    lineHeight: 18,
  },
  telemetryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs + 2,
    marginTop: 4,
  },
  telemetryItem: {
    width: '48%',
    flexGrow: 1,
    borderWidth: 1,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
    gap: 3,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 2,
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
    borderWidth: 1,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
    marginTop: Spacing.xs,
    gap: 2,
  },
  cryptoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  cryptoTitle: {
    fontFamily: Fonts.mono,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  cryptoHash: {
    fontFamily: Fonts.mono,
    fontSize: 11,
    letterSpacing: 0.3,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: Spacing.sm,
    borderTopWidth: 1,
    paddingTop: Spacing.md,
    marginTop: Spacing.md,
  },
  cancelBtn: {
    minHeight: 44,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.sm,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 13,
    fontWeight: '700',
  },
  approveBtn: {
    minHeight: 44,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.tactile1,
  },
  approveBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 13,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  rejectBtn: {
    minHeight: 44,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.sm,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejectBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 13,
    fontWeight: '800',
  },
});
