// expo/app/(productor)/offline-queue.tsx
// Bandeja de Sincronización Offline y Cola Outbox - AGRONEX OS (Andean Botanical Precision)
// Diseñado para agricultores en Andarapa: ergonomía táctil de campo, indicador en vivo de red,
// pestañas unificadas (Pendientes, Rechazados, Evidencias), reintento y descarte de mutaciones,
// cero emojis, cero colores hardcodeados, componentes UI accesibles y tokens institucionales.
// Cumple con VAL-PROD-005, VAL-CROSS-002, VAL-CROSS-003.

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Platform,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useApp } from '../../src/context/AppProvider';
import { useToast } from '../../src/context/ToastContext';
import { useTheme } from '../../src/theme/ThemeProvider';
import { useResponsive } from '../../src/theme/useResponsive';
import { Radius, Spacing, Typography, Shadows, Fonts } from '../../src/theme/tokens';
import { Icon, type SemanticIconName } from '../../src/theme/icons';
import {
  Header,
  Card,
  Badge,
  Button,
  IconButton,
  Input,
  EmptyState,
  Text,
} from '../../src/components/ui';
import { LaborThumbnail } from '../../src/components/LaborThumbnail';
import { EvidenceInspectModal } from '../../src/components/modals/EvidenceInspectModal';
import {
  loadUploadQueue,
  dequeueUpload,
  resetUploadAttempt,
  type PendingUpload,
} from '../../src/sync/outbox';
import { processUploadQueue } from '../../src/sync/engine';
import {
  getTodayLimaKey,
  type Evidence,
  type ClientAction,
  type RejectedAction,
} from '../../../packages/contracts/src';

type TabKey = 'pending' | 'rejected' | 'uploads';

export default function OfflineQueueScreen() {
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const {
    user,
    outbox,
    rejectedActions,
    rejectedCount,
    discardRejectedAction,
    retryRejectedAction,
    isOnline,
    isSyncing,
    syncNow,
    lastSyncTime,
  } = useApp();
  const toast = useToast();
  const { colors, isDark } = useTheme();
  const { isDesktop } = useResponsive();

  const [activeTab, setActiveTab] = useState<TabKey>(
    tab === 'rejected' ? 'rejected' : tab === 'uploads' ? 'uploads' : 'pending'
  );
  const [inspectModalVisible, setInspectModalVisible] = useState<boolean>(false);
  const [inspectEvidence, setInspectEvidence] = useState<Evidence | null>(null);

  // Cola de subidas binarias de evidencias fotográficas
  const [uploadQueue, setUploadQueue] = useState<PendingUpload[]>([]);
  const [isUploading, setIsUploading] = useState<boolean>(false);

  const fetchUploadQueue = useCallback((dni?: string) => {
    if (!dni) {
      setUploadQueue([]);
      return;
    }
    loadUploadQueue(dni)
      .then(setUploadQueue)
      .catch(() => setUploadQueue([]));
  }, []);

  useEffect(() => {
    fetchUploadQueue(user?.dni);
  }, [user?.dni, fetchUploadQueue]);

  // Estados para corrección modal de registros rechazados
  const [correctingItem, setCorrectingItem] = useState<RejectedAction | null>(null);
  const [correctedDate, setCorrectedDate] = useState<string>('');
  const [correctedDescription, setCorrectedDescription] = useState<string>('');
  const [correctedDryMatter, setCorrectedDryMatter] = useState<string>('');
  const [isSavingCorrection, setIsSavingCorrection] = useState<boolean>(false);

  const pendingCount = outbox.length;

  // Sincronización manual de la cola Outbox
  const handleManualSync = async () => {
    if (!isOnline) {
      toast.warning(
        'Modo Sin Cobertura',
        'El dispositivo opera sin red. Las acciones se enviarán automáticamente al recuperar señal.'
      );
      return;
    }
    toast.info('Sincronizando', 'Enviando acciones pendientes al servidor central...');
    try {
      await syncNow();
      toast.success('Sincronización Exitosa', 'Cola de acciones procesada y datos actualizados.');
    } catch {
      toast.error('Error de Sincronización', 'No se pudo completar el ciclo con el servidor.');
    }
  };

  // Reintento de subida de evidencias fotográficas
  const handleRetryUploads = async () => {
    if (!user) return;
    if (!isOnline) {
      toast.warning(
        'Modo Sin Cobertura',
        'Las evidencias fotográficas se transmitirán automáticamente al detectar señal de red.'
      );
      return;
    }
    setIsUploading(true);
    toast.info('Subiendo Evidencias', 'Transmitiendo fotos de campo al servidor...');
    try {
      const res = await processUploadQueue(user);
      fetchUploadQueue(user.dni);
      if (res.uploaded.length > 0 && res.failed.length === 0) {
        toast.success(
          'Evidencias Enviadas',
          `${res.uploaded.length} evidencia(s) transmitida(s) correctamente.`
        );
      } else if (res.uploaded.length === 0 && res.failed.length === 0) {
        toast.info('Nada por Subir', 'La cola de evidencias ya se encuentra al día.');
      } else {
        toast.warning(
          'Subida Parcial',
          `${res.uploaded.length} exitosa(s), ${res.failed.length} con error. Revise el detalle e intente de nuevo.`
        );
      }
    } catch {
      toast.error('Error de Subida', 'No se pudo completar la transmisión de fotografías.');
    } finally {
      setIsUploading(false);
    }
  };

  // Modal de corrección
  const handleOpenCorrectModal = (item: RejectedAction) => {
    setCorrectingItem(item);
    if (item.action.type === 'ACTIVITY_CREATE') {
      const payload = item.action.payload;
      setCorrectedDate(payload.date || getTodayLimaKey());
      setCorrectedDescription(payload.description || '');
      if (
        payload.specificData &&
        'dryMatterPercentage' in payload.specificData &&
        payload.specificData.dryMatterPercentage !== undefined
      ) {
        setCorrectedDryMatter(String(payload.specificData.dryMatterPercentage));
      } else {
        setCorrectedDryMatter('');
      }
    } else {
      setCorrectedDate(getTodayLimaKey());
      setCorrectedDescription('');
      setCorrectedDryMatter('');
    }
  };

  const handleSaveCorrection = async () => {
    if (!correctingItem) return;
    setIsSavingCorrection(true);
    try {
      if (correctingItem.action.type === 'ACTIVITY_CREATE') {
        const payload = correctingItem.action.payload;
        const newPayload = {
          ...payload,
          date: correctedDate || payload.date,
          description: correctedDescription !== undefined ? correctedDescription : payload.description,
          specificData:
            payload.type === 'COSECHA' && correctedDryMatter
              ? {
                  ...payload.specificData,
                  dryMatterPercentage: parseFloat(correctedDryMatter),
                }
              : payload.specificData,
        };
        await retryRejectedAction(correctingItem, newPayload);
      } else {
        await retryRejectedAction(correctingItem, correctingItem.action.payload);
      }
      setCorrectingItem(null);
      toast.success(
        'Labor Corregida y Reencolada',
        'El registro se actualizó y se guardó en la cola pendiente con un nuevo identificador.'
      );
      setActiveTab('pending');
    } catch {
      toast.error('Error de Corrección', 'No se pudo generar la nueva acción.');
    } finally {
      setIsSavingCorrection(false);
    }
  };

  const handleDiscard = async (actionId: string) => {
    try {
      await discardRejectedAction(actionId);
      toast.info('Acción Descartada', 'El registro rechazado ha sido eliminado del dispositivo.');
    } catch {
      toast.error('Error', 'No se pudo descartar el registro.');
    }
  };

  const handleInspectItem = (item: ClientAction) => {
    const localEv = 'localEvidence' in item ? item.localEvidence?.[0] : undefined;
    const lotId = item.type === 'ACTIVITY_CREATE' ? item.payload.lotId : '1';
    setInspectEvidence({
      id: localEv?.id || crypto.randomUUID(),
      activityId: item.id || 'queue-act',
      lotId,
      remoteUrl: localEv?.base64OrUri || localEv?.localUri || '',
      caption: localEv?.caption || `Evidencia en cola: ${getActionTitle(item)}`,
      capturedAt: new Date().toISOString(),
    });
    setInspectModalVisible(true);
  };

  const handleRetrySingleUpload = async (evidenceId: string) => {
    if (!user) return;
    try {
      await resetUploadAttempt(user.dni, evidenceId);
      fetchUploadQueue(user.dni);
      toast.info('Reintento Programado', 'La evidencia fue reiniciada para un nuevo intento de subida.');
      if (isOnline) {
        handleRetryUploads();
      }
    } catch {
      toast.error('Error', 'No se pudo reiniciar el estado de la evidencia.');
    }
  };

  const handleDiscardUpload = async (evidenceId: string) => {
    if (!user) return;
    try {
      await dequeueUpload(user.dni, evidenceId);
      fetchUploadQueue(user.dni);
      toast.info('Evidencia Descartada', 'La fotografía pendiente fue retirada de la cola de subida.');
    } catch {
      toast.error('Error', 'No se pudo descartar la evidencia.');
    }
  };

  const getActionSemanticIcon = (action: ClientAction): SemanticIconName => {
    if (action.type === 'ACTIVITY_CREATE') {
      const actType = action.payload.type;
      switch (actType) {
        case 'COSECHA':
          return 'harvest';
        case 'RIEGO':
          return 'irrigation';
        case 'FERTILIZACION':
          return 'fertilizacion';
        case 'PODA':
          return 'pruning';
        case 'SANIDAD':
          return 'sanidad';
        case 'POSTCOSECHA':
          return 'postcosecha';
        case 'APLICACION_INSUMOS':
          return 'insumos';
        default:
          return 'activity';
      }
    }
    if (action.type === 'PARCEL_CREATE' || action.type === 'PARCEL_UPDATE') return 'parcela';
    if (action.type === 'LOT_CREATE' || action.type === 'LOT_UPDATE') return 'lote_qr';
    if (action.type === 'PRODUCER_CREATE' || action.type === 'PRODUCER_UPDATE') return 'productor';
    return 'sync';
  };

  const getActionTitle = (action: ClientAction): string => {
    if (action.type === 'ACTIVITY_CREATE') {
      const act = action.payload;
      const actType = act.type || 'Labor Agronómica';
      if (actType === 'COSECHA') {
        const boxes = act.specificData && 'boxCount' in act.specificData ? act.specificData.boxCount : 0;
        return `Cosecha Palta Hass (${boxes} jabas)`;
      }
      if (actType === 'RIEGO') {
        const method = act.specificData && 'method' in act.specificData ? act.specificData.method : 'GOTEO';
        return `Riego (${method})`;
      }
      if (actType === 'FERTILIZACION') {
        const name = act.specificData && 'fertilizerName' in act.specificData ? act.specificData.fertilizerName : 'Nutrición';
        return `Fertilización (${name})`;
      }
      if (actType === 'PODA') {
        const pType = act.specificData && 'pruningType' in act.specificData ? act.specificData.pruningType : 'Sanitaria';
        return `Poda (${pType})`;
      }
      if (actType === 'SANIDAD') {
        const pest = act.specificData && 'targetPest' in act.specificData ? act.specificData.targetPest : 'Control Fitosanitario';
        return `Sanidad (${pest})`;
      }
      if (actType === 'POSTCOSECHA') {
        return 'Postcosecha y Almacén';
      }
      if (actType === 'APLICACION_INSUMOS') {
        const ins = act.specificData && 'productName' in act.specificData ? act.specificData.productName : 'Insumo';
        return `Aplicación de Insumos (${ins})`;
      }
      return `Labor: ${actType}`;
    }
    if (action.type === 'PARCEL_CREATE') return 'Alta de Parcela';
    if (action.type === 'LOT_CREATE') return 'Creación de Lote con QR';
    if (action.type === 'PARCEL_UPDATE') return 'Actualización de Parcela';
    if (action.type === 'LOT_UPDATE') return 'Actualización de Lote';
    if (action.type === 'ACTIVITY_UPDATE') return 'Actualización de Labor';
    if (action.type === 'ACTIVITY_DELETE') return 'Eliminación de Labor';
    if (action.type === 'PRODUCER_CREATE') return 'Registro de Productor';
    if (action.type === 'PRODUCER_UPDATE') return 'Actualización de Productor';
    if (action.type === 'PRODUCER_DELETE') return 'Eliminación de Productor';
    if (action.type === 'USER_CREATE') return 'Registro de Usuario';
    if (action.type === 'USER_UPDATE') return 'Actualización de Usuario';
    if (action.type === 'USER_DELETE') return 'Eliminación de Usuario';
    if (action.type === 'EVIDENCE_AUDIT') return 'Auditoría de Evidencia';
    if (action.type === 'ASSESSMENT_RECORD') return 'Evaluación de Investigación';
    return (action as ClientAction).type;
  };

  const getActionSubtitle = (action: ClientAction): string => {
    if (action.type === 'ACTIVITY_CREATE') {
      const act = action.payload;
      const dateStr = act.date || 'Fecha actual';
      const desc = act.description || 'Registro de campo';
      return `${dateStr} • ${desc}`;
    }
    if (action.type === 'PARCEL_CREATE') {
      return `ID: ${action.id.substring(0, 8)}... • ${action.payload.name}`;
    }
    if (action.type === 'LOT_CREATE') {
      return `ID: ${action.id.substring(0, 8)}... • ${action.payload.code || 'Lote nuevo'}`;
    }
    if (action.type === 'PRODUCER_CREATE') {
      return `ID: ${action.id.substring(0, 8)}... • ${action.payload.fullName}`;
    }
    if (action.type === 'USER_CREATE') {
      return `ID: ${action.id.substring(0, 8)}... • ${action.payload.name}`;
    }
    return `ID: ${action.id.substring(0, 8)}... • Acción pendiente`;
  };

  // Formateo de fecha y hora para última sincronización
  const formattedLastSync = useMemo(() => {
    if (!lastSyncTime) return 'Pendiente de inicio';
    try {
      const d = new Date(lastSyncTime);
      return d.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch {
      return 'Fecha no disponible';
    }
  }, [lastSyncTime]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* 1. Cabecera Unificada */}
      <Header
        title="Sincronización Offline"
        subtitle={
          lastSyncTime
            ? `Última sincronización: ${formattedLastSync}`
            : pendingCount === 0
            ? 'Al día con el servidor central'
            : `${pendingCount} acción(es) pendiente(s)`
        }
        showBack
      />

      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.canvas, isDesktop && styles.canvasDesktop]}>

          {/* 2. Tarjeta de Estado de Red y Telemetría de Outbox */}
          <Card
            variant={isOnline ? 'default' : 'warning'}
            style={styles.telemetryCard}
            padding="lg"
          >
            <View style={styles.telemetryHeaderRow}>
              <View style={styles.telemetryTitleCol}>
                <View style={styles.telemetryTitleRow}>
                  <View
                    style={[
                      styles.iconCircle,
                      {
                        backgroundColor: isOnline ? colors.onlineSoft || colors.primarySoft : colors.warningSoft,
                        borderColor: isOnline ? colors.primaryBorder : colors.warning,
                      },
                    ]}
                  >
                    <Icon
                      name={isOnline ? 'wifi' : 'wifi-off'}
                      size={20}
                      color={isOnline ? colors.primary : colors.warning}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text variant="h3" style={{ color: colors.text }}>
                      {isOnline ? 'Dispositivo Conectado a la Red' : 'Modo Sin Cobertura (Offline)'}
                    </Text>
                    <Text variant="caption" style={{ color: colors.textSecondary, marginTop: 2 }}>
                      {isOnline
                        ? 'Enlace activo con el servidor central de Andarapa.'
                        : 'Almacenamiento local activo. Transmisión diferida al recuperar señal.'}
                    </Text>
                  </View>
                </View>
              </View>

              <Badge
                variant={isOnline ? 'online' : 'offline'}
                label={isOnline ? 'En Línea' : 'Sin Conexión'}
                iconName={isOnline ? 'wifi' : 'wifi-off'}
                size="md"
              />
            </View>

            {/* Cuadrícula de Métricas de Sincronización */}
            <View style={styles.metricGrid}>
              <View
                style={[
                  styles.metricTile,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text variant="caption" style={[styles.metricLabel, { color: colors.textMuted }]}>
                  ACCIONES OUTBOX
                </Text>
                <Text variant="h2" style={{ color: colors.text, marginTop: 2 }}>
                  {pendingCount}
                </Text>
                <Text variant="caption" style={{ color: colors.textSecondary, marginTop: 2 }}>
                  {pendingCount === 1 ? '1 acción en espera' : `${pendingCount} acciones en espera`}
                </Text>
              </View>

              <View
                style={[
                  styles.metricTile,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: rejectedCount > 0 ? colors.danger : colors.border,
                  },
                ]}
              >
                <Text variant="caption" style={[styles.metricLabel, { color: colors.textMuted }]}>
                  RECHAZADOS
                </Text>
                <Text
                  variant="h2"
                  style={{
                    color: rejectedCount > 0 ? colors.danger : colors.text,
                    marginTop: 2,
                  }}
                >
                  {rejectedCount}
                </Text>
                <Text variant="caption" style={{ color: colors.textSecondary, marginTop: 2 }}>
                  {rejectedCount === 0 ? 'Sin observaciones' : 'Requiere corrección'}
                </Text>
              </View>

              <View
                style={[
                  styles.metricTile,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text variant="caption" style={[styles.metricLabel, { color: colors.textMuted }]}>
                  EVIDENCIAS FOTO
                </Text>
                <Text variant="h2" style={{ color: colors.text, marginTop: 2 }}>
                  {uploadQueue.length}
                </Text>
                <Text variant="caption" style={{ color: colors.textSecondary, marginTop: 2 }}>
                  {uploadQueue.length === 0 ? 'Archivos al día' : 'Pendientes de envío'}
                </Text>
              </View>

              <View
                style={[
                  styles.metricTile,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text variant="caption" style={[styles.metricLabel, { color: colors.textMuted }]}>
                  ÚLTIMA TRANSMISIÓN
                </Text>
                <Text variant="h3" style={{ color: colors.text, marginTop: 4 }}>
                  {formattedLastSync}
                </Text>
                <Text variant="caption" style={{ color: colors.textSecondary, marginTop: 2 }}>
                  {isOnline ? 'Canal sincronizado' : 'En cola local'}
                </Text>
              </View>
            </View>

            {/* Botón de Sincronización Manual Inmediata */}
            <View style={styles.telemetryActionRow}>
              <Button
                variant="primary"
                title={
                  isSyncing
                    ? 'Sincronizando con Servidor...'
                    : pendingCount === 0
                    ? 'Cola de Salida al Día'
                    : 'Sincronizar Cola Ahora'
                }
                iconName="sync"
                loading={isSyncing}
                disabled={isSyncing || pendingCount === 0 || !isOnline}
                onPress={handleManualSync}
                fullWidth
                accessibilityLabel="Sincronizar acciones pendientes con el servidor"
              />
            </View>
          </Card>

          {/* 3. Pestañas Unificadas: Pendientes, Rechazados, Evidencias */}
          <View
            style={[
              styles.tabsContainer,
              {
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.border,
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.tabButton,
                activeTab === 'pending' && [
                  styles.tabButtonActive,
                  { backgroundColor: colors.surface, borderColor: colors.primary },
                ],
              ]}
              activeOpacity={0.8}
              onPress={() => setActiveTab('pending')}
              accessibilityRole="tab"
              accessibilityState={{ selected: activeTab === 'pending' }}
            >
              <Icon
                name="clock"
                size={16}
                color={activeTab === 'pending' ? colors.primary : colors.textSecondary}
              />
              <Text
                variant="bodySm"
                style={[
                  styles.tabButtonText,
                  {
                    color: activeTab === 'pending' ? colors.primary : colors.textSecondary,
                    fontWeight: activeTab === 'pending' ? '700' : '500',
                  },
                ]}
              >
                Pendientes
              </Text>
              <View
                style={[
                  styles.tabCountPill,
                  {
                    backgroundColor: activeTab === 'pending' ? colors.primarySoft : colors.border,
                  },
                ]}
              >
                <Text
                  variant="caption"
                  style={[
                    styles.tabCountText,
                    {
                      color: activeTab === 'pending' ? colors.primary : colors.textSecondary,
                    },
                  ]}
                >
                  {pendingCount}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.tabButton,
                activeTab === 'rejected' && [
                  styles.tabButtonActive,
                  {
                    backgroundColor: colors.surface,
                    borderColor: rejectedCount > 0 ? colors.danger : colors.primary,
                  },
                ],
                rejectedCount > 0 && activeTab !== 'rejected' && {
                  borderColor: colors.danger,
                },
              ]}
              activeOpacity={0.8}
              onPress={() => setActiveTab('rejected')}
              accessibilityRole="tab"
              accessibilityState={{ selected: activeTab === 'rejected' }}
            >
              <Icon
                name="alert-circle"
                size={16}
                color={
                  rejectedCount > 0
                    ? colors.danger
                    : activeTab === 'rejected'
                    ? colors.primary
                    : colors.textSecondary
                }
              />
              <Text
                variant="bodySm"
                style={[
                  styles.tabButtonText,
                  {
                    color:
                      rejectedCount > 0
                        ? colors.danger
                        : activeTab === 'rejected'
                        ? colors.primary
                        : colors.textSecondary,
                    fontWeight: activeTab === 'rejected' ? '700' : '500',
                  },
                ]}
              >
                Rechazados
              </Text>
              <View
                style={[
                  styles.tabCountPill,
                  {
                    backgroundColor:
                      rejectedCount > 0
                        ? colors.dangerSoft
                        : activeTab === 'rejected'
                        ? colors.primarySoft
                        : colors.border,
                  },
                ]}
              >
                <Text
                  variant="caption"
                  style={[
                    styles.tabCountText,
                    {
                      color:
                        rejectedCount > 0
                          ? colors.danger
                          : activeTab === 'rejected'
                          ? colors.primary
                          : colors.textSecondary,
                      fontWeight: rejectedCount > 0 ? '700' : '600',
                    },
                  ]}
                >
                  {rejectedCount}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.tabButton,
                activeTab === 'uploads' && [
                  styles.tabButtonActive,
                  { backgroundColor: colors.surface, borderColor: colors.primary },
                ],
              ]}
              activeOpacity={0.8}
              onPress={() => setActiveTab('uploads')}
              accessibilityRole="tab"
              accessibilityState={{ selected: activeTab === 'uploads' }}
            >
              <Icon
                name="camera"
                size={16}
                color={activeTab === 'uploads' ? colors.primary : colors.textSecondary}
              />
              <Text
                variant="bodySm"
                style={[
                  styles.tabButtonText,
                  {
                    color: activeTab === 'uploads' ? colors.primary : colors.textSecondary,
                    fontWeight: activeTab === 'uploads' ? '700' : '500',
                  },
                ]}
              >
                Evidencias
              </Text>
              <View
                style={[
                  styles.tabCountPill,
                  {
                    backgroundColor: activeTab === 'uploads' ? colors.primarySoft : colors.border,
                  },
                ]}
              >
                <Text
                  variant="caption"
                  style={[
                    styles.tabCountText,
                    {
                      color: activeTab === 'uploads' ? colors.primary : colors.textSecondary,
                    },
                  ]}
                >
                  {uploadQueue.length}
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* 4. Contenido de la Pestaña Activa */}
          {activeTab === 'pending' ? (
            /* TAB: PENDIENTES */
            <View style={styles.tabContentColumn}>
              <Card variant="default" padding="lg">
                <View style={styles.cardHeaderRow}>
                  <View style={styles.flexRow}>
                    <Icon name="clock" size={20} color={colors.primary} />
                    <Text variant="h3" style={[styles.cardSectionTitle, { color: colors.text }]}>
                      Labores y Mutaciones en Cola Local (FIFO)
                    </Text>
                  </View>
                  <Badge
                    variant="syncing"
                    label={`${pendingCount} en cola`}
                    iconName="clock"
                    size="sm"
                  />
                </View>

                <Text variant="bodySm" style={[styles.cardDescription, { color: colors.textSecondary }]}>
                  {pendingCount === 0
                    ? 'No hay registros pendientes. Todos los datos están consolidados con el servidor central.'
                    : `Hay ${pendingCount} registro(s) capturado(s) localmente en este dispositivo esperando ser procesados.`}
                </Text>

                {pendingCount === 0 ? (
                  <EmptyState
                    icon="check-circle"
                    title="Bandeja de Salida Limpia"
                    description="Todas las labores, parcelas y lotes han sido recibidos y reconciliados con el servidor central."
                    actionLabel={isOnline ? 'Comprobar Servidor' : undefined}
                    onAction={isOnline ? handleManualSync : undefined}
                    actionIconName="sync"
                    actionVariant="outline"
                  />
                ) : (
                  <View style={styles.queueList}>
                    {outbox.map((item, index) => {
                      const localEvidence = 'localEvidence' in item ? item.localEvidence : undefined;
                      const hasEvidence = localEvidence && localEvidence.length > 0;
                      return (
                        <View
                          key={item.id || index}
                          style={[
                            styles.queueItemCard,
                            {
                              backgroundColor: colors.surfaceSubtle,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <View style={styles.queueItemTop}>
                            <View style={styles.flexRow}>
                              <View
                                style={[
                                  styles.queueIconBox,
                                  {
                                    backgroundColor: colors.surface,
                                    borderColor: colors.border,
                                  },
                                ]}
                              >
                                <Icon
                                  name={getActionSemanticIcon(item)}
                                  size={18}
                                  color={colors.primary}
                                />
                              </View>
                              <View style={styles.queueTitleBox}>
                                <Text
                                  variant="body"
                                  style={[styles.queueItemTitle, { color: colors.text }]}
                                  numberOfLines={1}
                                >
                                  {getActionTitle(item)}
                                </Text>
                                <Text
                                  variant="caption"
                                  style={[styles.queueItemSub, { color: colors.textSecondary }]}
                                  numberOfLines={2}
                                >
                                  {getActionSubtitle(item)}
                                </Text>
                              </View>
                            </View>

                            <Badge
                              variant="syncing"
                              label="Pendiente"
                              iconName="clock"
                              size="sm"
                            />
                          </View>

                          {/* Evidencia fotográfica de campo adjunta si existe */}
                          {hasEvidence && (
                            <View
                              style={[
                                styles.evidenceAttachmentRow,
                                {
                                  backgroundColor: colors.surface,
                                  borderColor: colors.border,
                                },
                              ]}
                            >
                              <LaborThumbnail
                                photoUri={localEvidence?.[0]?.base64OrUri || null}
                                type={item.type === 'ACTIVITY_CREATE' ? item.payload.type : 'COSECHA'}
                                size={44}
                                borderRadius={Radius.xs}
                              />
                              <View style={{ flex: 1, marginLeft: 8 }}>
                                <Text variant="caption" style={{ color: colors.text, fontWeight: '700' }}>
                                  Evidencia Fotográfica de Campo
                                </Text>
                                <Text variant="caption" style={{ color: colors.textMuted, fontSize: 11 }}>
                                  Almacenada en memoria local del dispositivo
                                </Text>
                              </View>
                              <Button
                                variant="outline"
                                size="sm"
                                title="Ver"
                                iconName="eye"
                                onPress={() => handleInspectItem(item)}
                                accessibilityLabel="Inspeccionar fotografía de campo adjunta"
                              />
                            </View>
                          )}

                          <View
                            style={[
                              styles.queueItemFooter,
                              { borderTopColor: colors.border },
                            ]}
                          >
                            <Text
                              variant="caption"
                              style={[styles.queueUuidText, { color: colors.textMuted }]}
                            >
                              ID: {item.id ? item.id.substring(0, 16) : '---'}...
                            </Text>
                            <Badge
                              variant="plain"
                              label={item.type}
                              size="sm"
                            />
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}
              </Card>
            </View>
          ) : activeTab === 'rejected' ? (
            /* TAB: RECHAZADOS */
            <View style={styles.tabContentColumn}>
              <Card
                variant={rejectedCount > 0 ? 'warning' : 'default'}
                padding="lg"
                style={rejectedCount > 0 && { borderColor: colors.danger }}
              >
                <View style={styles.cardHeaderRow}>
                  <View style={styles.flexRow}>
                    <Icon
                      name="alert-circle"
                      size={20}
                      color={rejectedCount > 0 ? colors.danger : colors.primary}
                    />
                    <Text variant="h3" style={[styles.cardSectionTitle, { color: colors.text }]}>
                      Registros Observados por el Servidor
                    </Text>
                  </View>
                  <Badge
                    variant={rejectedCount > 0 ? 'danger' : 'success'}
                    label={rejectedCount === 0 ? '0 Rechazados' : `${rejectedCount} Observado(s)`}
                    iconName={rejectedCount > 0 ? 'alert-circle' : 'check'}
                    size="sm"
                  />
                </View>

                <Text variant="bodySm" style={[styles.cardDescription, { color: colors.textSecondary }]}>
                  {rejectedCount === 0
                    ? 'No hay registros rechazados. Todas las labores enviadas cumplieron estrictamente con las reglas agronómicas y de validación.'
                    : 'Estas acciones fueron observadas por el servidor debido a infracciones de negocio (RN-02 fecha futura, RN-03 materia seca inferior a 21.5%, RN-04 altitud fuera de rango) o validación de campos. Requieren corrección manual o descarte.'}
                </Text>

                {rejectedCount === 0 ? (
                  <EmptyState
                    icon="check-circle"
                    title="Sin Registros Rechazados"
                    description="No hay observaciones pendientes en este dispositivo. Todos los envíos han sido aprobados e integrados al historial de trazabilidad."
                  />
                ) : (
                  <View style={styles.queueList}>
                    {rejectedActions.map((rej, index) => {
                      const item = rej.action;
                      return (
                        <View
                          key={item.id || index}
                          style={[
                            styles.queueItemCard,
                            {
                              backgroundColor: isDark ? colors.surfaceSubtle : '#FFFBFB',
                              borderColor: colors.danger,
                              borderWidth: 1,
                            },
                          ]}
                        >
                          <View style={styles.queueItemTop}>
                            <View style={styles.flexRow}>
                              <View
                                style={[
                                  styles.queueIconBox,
                                  {
                                    backgroundColor: colors.dangerSoft,
                                    borderColor: colors.danger,
                                  },
                                ]}
                              >
                                <Icon
                                  name="alert-circle"
                                  size={18}
                                  color={colors.danger}
                                />
                              </View>
                              <View style={styles.queueTitleBox}>
                                <Text
                                  variant="body"
                                  style={[styles.queueItemTitle, { color: colors.text }]}
                                  numberOfLines={1}
                                >
                                  {getActionTitle(item)}
                                </Text>
                                <Text
                                  variant="caption"
                                  style={[styles.queueItemSub, { color: colors.textSecondary }]}
                                  numberOfLines={2}
                                >
                                  {getActionSubtitle(item)}
                                </Text>
                              </View>
                            </View>

                            <Badge
                              variant="danger"
                              label={rej.code || 'RECHAZADO'}
                              iconName="alert-circle"
                              size="sm"
                            />
                          </View>

                          {/* Motivo del rechazo reportado por el servidor */}
                          <View
                            style={[
                              styles.rejectedReasonBox,
                              {
                                backgroundColor: colors.surface,
                                borderColor: colors.danger,
                              },
                            ]}
                          >
                            <Icon
                              name="alert-triangle"
                              size={16}
                              color={colors.danger}
                            />
                            <View style={{ flex: 1, marginLeft: 8 }}>
                              <Text
                                variant="caption"
                                style={[styles.rejectedReasonLabel, { color: colors.danger }]}
                              >
                                MOTIVO DE OBSERVACIÓN AGRONÓMICA:
                              </Text>
                              <Text
                                variant="bodySm"
                                style={[styles.rejectedReasonText, { color: colors.text }]}
                              >
                                {rej.error || 'Acción rechazada por validación del servidor central.'}
                              </Text>
                            </View>
                          </View>

                          <View
                            style={[
                              styles.queueItemFooter,
                              { borderTopColor: colors.border },
                            ]}
                          >
                            <Text
                              variant="caption"
                              style={[styles.queueUuidText, { color: colors.textMuted }]}
                            >
                              Observado a las {new Date(rej.at).toLocaleTimeString('es-PE')}
                            </Text>

                            <View style={styles.actionButtonGroup}>
                              <Button
                                variant="outline"
                                size="sm"
                                title="Descartar"
                                iconName="trash"
                                onPress={() => handleDiscard(item.id)}
                                accessibilityLabel="Descartar registro observado"
                              />
                              <Button
                                variant="primary"
                                size="sm"
                                title="Corregir y Reintentar"
                                iconName="edit"
                                onPress={() => handleOpenCorrectModal(rej)}
                                accessibilityLabel="Corregir datos de la labor y reintentar envío"
                              />
                            </View>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}
              </Card>
            </View>
          ) : (
            /* TAB: EVIDENCIAS (UPLOADS) */
            <View style={styles.tabContentColumn}>
              <Card variant="default" padding="lg">
                <View style={styles.cardHeaderRow}>
                  <View style={styles.flexRow}>
                    <Icon name="camera" size={20} color={colors.primary} />
                    <Text variant="h3" style={[styles.cardSectionTitle, { color: colors.text }]}>
                      Subida de Evidencias Fotográficas
                    </Text>
                  </View>
                  <Badge
                    variant="neutral"
                    label={`${uploadQueue.length} en cola`}
                    iconName="camera"
                    size="sm"
                  />
                </View>

                <Text variant="bodySm" style={[styles.cardDescription, { color: colors.textSecondary }]}>
                  {uploadQueue.length === 0
                    ? 'No hay evidencias fotográficas pendientes. Todas las capturas fueron enviadas al servidor central.'
                    : 'Las imágenes se transmiten de forma segura cuando hay cobertura de red o WiFi. Cada fotografía permite hasta 5 intentos de transmisión.'}
                </Text>

                {uploadQueue.length > 0 && (
                  <View style={{ marginBottom: Spacing.md }}>
                    <Button
                      variant="primary"
                      title={
                        isUploading
                          ? 'Transmitiendo Evidencias...'
                          : 'Transmitir Todas las Fotos Ahora'
                      }
                      iconName="upload"
                      loading={isUploading}
                      disabled={isUploading || uploadQueue.length === 0 || !isOnline}
                      onPress={handleRetryUploads}
                      accessibilityLabel="Transmitir todas las evidencias fotográficas pendientes"
                    />
                  </View>
                )}

                {uploadQueue.length === 0 ? (
                  <EmptyState
                    icon="camera"
                    title="Sin Fotografías Pendientes"
                    description="Todas las evidencias fotográficas de campo han sido transferidas al servidor central de AGRONEX."
                  />
                ) : (
                  <View style={styles.queueList}>
                    {uploadQueue.map((up) => {
                      const exhausted = up.attemptCount >= 5;
                      const progressRatio = Math.min(1, up.attemptCount / 5);
                      return (
                        <View
                          key={up.evidenceId}
                          style={[
                            styles.queueItemCard,
                            {
                              backgroundColor: colors.surfaceSubtle,
                              borderColor: exhausted ? colors.danger : colors.border,
                            },
                          ]}
                        >
                          <View style={styles.queueItemTop}>
                            <View style={styles.flexRow}>
                              <View
                                style={[
                                  styles.queueIconBox,
                                  {
                                    backgroundColor: exhausted ? colors.dangerSoft : colors.surface,
                                    borderColor: exhausted ? colors.danger : colors.border,
                                  },
                                ]}
                              >
                                <Icon
                                  name="image"
                                  size={18}
                                  color={exhausted ? colors.danger : colors.primary}
                                />
                              </View>
                              <View style={styles.queueTitleBox}>
                                <Text
                                  variant="body"
                                  style={[styles.queueItemTitle, { color: colors.text }]}
                                  numberOfLines={1}
                                >
                                  Evidencia {up.evidenceId.substring(0, 14)}...
                                </Text>
                                <Text
                                  variant="caption"
                                  style={[styles.queueItemSub, { color: colors.textSecondary }]}
                                  numberOfLines={1}
                                >
                                  Lote {up.lotId || 'Sin Lote'} • {up.mimeType === 'image/png' ? 'PNG' : 'JPEG'}
                                  {up.sizeBytes ? ` • ${(up.sizeBytes / 1024).toFixed(0)} KB` : ''}
                                </Text>
                              </View>
                            </View>

                            <Badge
                              variant={exhausted ? 'danger' : 'warning'}
                              label={exhausted ? 'Límite (5/5)' : `Intento ${up.attemptCount}/5`}
                              iconName={exhausted ? 'alert-circle' : 'clock'}
                              size="sm"
                            />
                          </View>

                          {/* Barra de progreso de intentos */}
                          <View style={styles.uploadProgressSection}>
                            <View style={styles.uploadProgressRow}>
                              <Text variant="caption" style={{ color: colors.textSecondary, fontSize: 11 }}>
                                Reintentos de subida: {up.attemptCount} de 5
                              </Text>
                              <Text variant="caption" style={{ color: colors.textMuted, fontSize: 11 }}>
                                {Math.round(progressRatio * 100)}%
                              </Text>
                            </View>
                            <View
                              style={[
                                styles.progressBarTrack,
                                { backgroundColor: colors.border },
                              ]}
                            >
                              <View
                                style={[
                                  styles.progressBarFill,
                                  {
                                    width: `${Math.max(8, progressRatio * 100)}%`,
                                    backgroundColor: exhausted ? colors.danger : colors.primary,
                                  },
                                ]}
                              />
                            </View>
                          </View>

                          {/* Error de transmisión previo si ocurrió */}
                          {up.error && (
                            <View
                              style={[
                                styles.rejectedReasonBox,
                                {
                                  backgroundColor: colors.surface,
                                  borderColor: exhausted ? colors.danger : colors.border,
                                },
                              ]}
                            >
                              <Icon
                                name="alert-circle"
                                size={16}
                                color={exhausted ? colors.danger : colors.warning}
                              />
                              <View style={{ flex: 1, marginLeft: 8 }}>
                                <Text
                                  variant="caption"
                                  style={[
                                    styles.rejectedReasonLabel,
                                    { color: exhausted ? colors.danger : colors.warning },
                                  ]}
                                >
                                  ÚLTIMO ERROR DE TRANSMISIÓN:
                                </Text>
                                <Text
                                  variant="bodySm"
                                  style={[styles.rejectedReasonText, { color: colors.text }]}
                                >
                                  {up.error}
                                </Text>
                              </View>
                            </View>
                          )}

                          <View
                            style={[
                              styles.queueItemFooter,
                              { borderTopColor: colors.border },
                            ]}
                          >
                            <Text
                              variant="caption"
                              style={[styles.queueUuidText, { color: colors.textMuted }]}
                            >
                              {up.lastAttemptAt
                                ? `Último intento: ${new Date(up.lastAttemptAt).toLocaleTimeString('es-PE')}`
                                : 'Pendiente de inicio'}
                            </Text>

                            <View style={styles.actionButtonGroup}>
                              <Button
                                variant="outline"
                                size="sm"
                                title="Descartar"
                                iconName="trash"
                                onPress={() => handleDiscardUpload(up.evidenceId)}
                                accessibilityLabel="Descartar fotografía pendiente de subida"
                              />

                              <Button
                                variant={exhausted ? 'primary' : 'secondary'}
                                size="sm"
                                title="Reintentar"
                                iconName="upload"
                                onPress={() => handleRetrySingleUpload(up.evidenceId)}
                                accessibilityLabel="Reintentar transmisión de fotografía"
                              />
                            </View>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}
              </Card>
            </View>
          )}

        </View>
      </ScrollView>

      {/* 5. MODAL DE CORRECCIÓN DE ACCIÓN RECHAZADA */}
      <Modal
        visible={Boolean(correctingItem)}
        transparent
        animationType="fade"
        onRequestClose={() => setCorrectingItem(null)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
              isDesktop && styles.modalCardDesktop,
            ]}
          >
            <View
              style={[
                styles.modalHeaderRow,
                { borderBottomColor: colors.border },
              ]}
            >
              <View style={styles.flexRow}>
                <Icon name="edit" size={20} color={colors.primary} />
                <Text variant="h3" style={[styles.modalTitle, { color: colors.text }]}>
                  Corregir Registro Observado
                </Text>
              </View>
              <IconButton
                name="close"
                variant="ghost"
                accessibilityLabel="Cerrar ventana de corrección"
                onPress={() => setCorrectingItem(null)}
              />
            </View>

            {correctingItem && (
              <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                {/* Caja con el motivo exacto de la observación */}
                <View
                  style={[
                    styles.rejectedReasonBox,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.danger,
                    },
                  ]}
                >
                  <Icon name="alert-triangle" size={18} color={colors.danger} />
                  <View style={{ flex: 1, marginLeft: 8 }}>
                    <Text
                      variant="caption"
                      style={[styles.rejectedReasonLabel, { color: colors.danger }]}
                    >
                      OBSERVACIÓN [{correctingItem.code || 'VALIDACIÓN'}]:
                    </Text>
                    <Text
                      variant="bodySm"
                      style={[styles.rejectedReasonText, { color: colors.text }]}
                    >
                      {correctingItem.error || 'Infracción de reglas de negocio agronómico'}
                    </Text>
                  </View>
                </View>

                <Text
                  variant="body"
                  style={[styles.modalSectionLabel, { color: colors.text }]}
                >
                  Labor: {getActionTitle(correctingItem.action)}
                </Text>

                {/* Campo Fecha (con botón rápido para asignar fecha actual de Andarapa) */}
                <View style={styles.inputGroup}>
                  <View style={styles.inputLabelRow}>
                    <Text variant="bodySm" style={{ color: colors.text, fontWeight: '700' }}>
                      Fecha de Labor (YYYY-MM-DD)
                    </Text>
                    <TouchableOpacity
                      onPress={() => setCorrectedDate(getTodayLimaKey())}
                      style={[
                        styles.todayButton,
                        {
                          backgroundColor: colors.primarySoft,
                          borderColor: colors.primaryBorder,
                        },
                      ]}
                      activeOpacity={0.8}
                    >
                      <Icon name="calendar" size={12} color={colors.primary} />
                      <Text
                        variant="caption"
                        style={{ color: colors.primary, fontWeight: '700', marginLeft: 4 }}
                      >
                        Fecha de Hoy
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <Input
                    value={correctedDate}
                    onChangeText={setCorrectedDate}
                    placeholder="YYYY-MM-DD"
                    helperText="Regla RN-02: Ninguna labor puede registrarse con fecha futura."
                  />
                </View>

                {/* Campo Materia Seca si la labor es COSECHA */}
                {correctingItem.action.type === 'ACTIVITY_CREATE' &&
                  correctingItem.action.payload.type === 'COSECHA' && (
                    <View style={styles.inputGroup}>
                      <Input
                        label="Porcentaje de Materia Seca (% MS)"
                        value={correctedDryMatter}
                        onChangeText={setCorrectedDryMatter}
                        placeholder="Ejemplo: 22.5"
                        keyboardType="numeric"
                        helperText="Regla RN-03: Para exportación de palta Hass se exige un mínimo de 21.5% MS."
                      />
                    </View>
                  )}

                {/* Campo Descripción o Justificación */}
                <View style={styles.inputGroup}>
                  <Input
                    label="Observaciones o Justificación de la Labor"
                    value={correctedDescription}
                    onChangeText={setCorrectedDescription}
                    multiline
                    numberOfLines={3}
                    placeholder="Detalles corregidos de la labor realizada en campo..."
                  />
                </View>
              </ScrollView>
            )}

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
                variant="outline"
                title="Cancelar"
                onPress={() => setCorrectingItem(null)}
                disabled={isSavingCorrection}
                accessibilityLabel="Cancelar corrección"
              />

              <Button
                variant="primary"
                title={isSavingCorrection ? 'Guardando...' : 'Guardar y Reenviar'}
                iconName="check"
                loading={isSavingCorrection}
                onPress={handleSaveCorrection}
                disabled={isSavingCorrection}
                accessibilityLabel="Guardar cambios y reenviar labor a la cola"
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* 6. MODAL DE INSPECCIÓN DE EVIDENCIA FOTOGRÁFICA */}
      <EvidenceInspectModal
        visible={inspectModalVisible}
        onClose={() => setInspectModalVisible(false)}
        evidence={inspectEvidence}
        lotCode="LOTE EN COLA"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: 48,
    alignItems: 'center',
  },
  contentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
  },
  canvas: {
    width: '100%',
    maxWidth: 780,
    gap: Spacing.md,
  },
  canvasDesktop: {
    maxWidth: 880,
  },

  // Tarjeta de telemetría y red
  telemetryCard: {
    gap: Spacing.md,
  },
  telemetryHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  telemetryTitleCol: {
    flex: 1,
    minWidth: 260,
  },
  telemetryTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  metricTile: {
    flex: 1,
    minWidth: 150,
    padding: Spacing.sm,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  metricLabel: {
    fontFamily: Fonts.mono,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  telemetryActionRow: {
    marginTop: Spacing.xs,
  },

  // Selector de Pestañas Unificadas
  tabsContainer: {
    flexDirection: 'row',
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: 4,
    gap: 6,
  },
  tabButton: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    borderRadius: Radius.sm,
    gap: 6,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  tabButtonActive: {
    ...Shadows.tactile1,
  },
  tabButtonText: {
    fontSize: 13,
  },
  tabCountPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  tabCountText: {
    fontSize: 11,
    fontFamily: Fonts.mono,
  },

  // Columna de Contenido de Pestaña
  tabContentColumn: {
    width: '100%',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  cardSectionTitle: {
    marginLeft: 8,
  },
  cardDescription: {
    lineHeight: 18,
    marginBottom: Spacing.md,
  },

  // Lista de Ítems en Cola
  queueList: {
    gap: Spacing.sm,
  },
  queueItemCard: {
    borderRadius: Radius.sm,
    borderWidth: 1,
    padding: Spacing.sm,
    gap: Spacing.sm,
  },
  queueItemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  queueIconBox: {
    width: 36,
    height: 36,
    borderRadius: Radius.xs,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  queueTitleBox: {
    marginLeft: 8,
    flex: 1,
  },
  queueItemTitle: {
    fontWeight: '700',
  },
  queueItemSub: {
    marginTop: 2,
  },
  evidenceAttachmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: Radius.xs,
    borderWidth: 1,
  },
  queueItemFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    flexWrap: 'wrap',
    gap: 6,
  },
  queueUuidText: {
    fontFamily: Fonts.mono,
    fontSize: 11,
  },

  // Registros Rechazados
  rejectedReasonBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: Radius.xs,
    borderWidth: 1,
    padding: 10,
  },
  rejectedReasonLabel: {
    fontFamily: Fonts.mono,
    fontWeight: '700',
    fontSize: 10,
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  rejectedReasonText: {
    lineHeight: 17,
  },
  actionButtonGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },

  // Barra de progreso de subida
  uploadProgressSection: {
    gap: 4,
  },
  uploadProgressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressBarTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },

  // Modal de Corrección
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  modalCard: {
    width: '100%',
    maxWidth: 540,
    borderRadius: Radius.md,
    borderWidth: 1,
    maxHeight: '90%',
    overflow: 'hidden',
    ...Shadows.tactile2,
  },
  modalCardDesktop: {
    maxWidth: 620,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 4,
    borderBottomWidth: 1,
  },
  modalTitle: {
    marginLeft: 8,
  },
  modalBody: {
    padding: Spacing.md,
  },
  modalSectionLabel: {
    fontWeight: '700',
    marginTop: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  inputGroup: {
    marginVertical: Spacing.xs,
    gap: 4,
  },
  inputLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  todayButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.xs,
    borderWidth: 1,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 4,
    borderTopWidth: 1,
  },

  // Utilidades de Flexbox
  flexRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
