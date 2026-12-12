// expo/app/(productor)/offline-queue.tsx
// Centro de Sincronización Offline y Cola Outbox - AGRONEX OS (Andean Botanical Precision)
// Diseñado para agricultores en Andarapa: estética minimalista con divisores de 1px,
// simetría estricta móvil/escritorio, pestañas proporcionadas (Pendientes, Rechazados, Evidencias),
// reintento y descarte de registros, cero emojis, cero em-dashes, cero colores hardcodeados.
// Cumple con VAL-PROD-005, VAL-CROSS-002, VAL-CROSS-003.

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useApp } from '../../src/context/AppProvider';
import { useToast } from '../../src/context/ToastContext';
import { useTheme } from '../../src/theme/ThemeProvider';
import { useResponsive } from '../../src/theme/useResponsive';
import { Radius, Spacing, Fonts } from '../../src/theme/tokens';
import { Icon, type SemanticIconName } from '../../src/theme/icons';
import {
  Header,
  Card,
  Badge,
  Button,
  Input,
  NumberInput,
  TextArea,
  FormModal,
  EmptyState,
  Text,
  TourTarget,
  CalendarDatePicker,
  MotionFadeIn,
} from '../../src/components/ui';
import { LaborThumbnail } from '../../src/components/LaborThumbnail';
import { getLaborIcon } from '../../src/utils/labors';
import { EvidenceInspectModal } from '../../src/components/modals/EvidenceInspectModal';
import {
  loadUploadQueue,
  dequeueUpload,
  resetUploadAttempt,
  loadCertificationUploadQueue,
  dequeueCertificationUpload,
  resetCertificationUploadAttempt,
  subscribeUploadQueueChanges,
  type PendingUpload,
  type PendingCertificationUpload,
} from '../../src/sync/outbox';
import { processCertificationUploadQueue, processUploadQueue } from '../../src/sync/engine';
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
  const { colors } = useTheme();
  const { isDesktop } = useResponsive();

  const [activeTab, setActiveTab] = useState<TabKey>(
    tab === 'rejected' ? 'rejected' : tab === 'uploads' ? 'uploads' : 'pending'
  );

  useEffect(() => {
    if (tab === 'rejected' || tab === 'uploads' || tab === 'pending') {
      setActiveTab(tab);
    }
  }, [tab]);
  const [inspectModalVisible, setInspectModalVisible] = useState<boolean>(false);
  const [inspectEvidence, setInspectEvidence] = useState<Evidence | null>(null);

  // Colas de subidas binarias de evidencias fotográficas y documentos de certificación
  const [uploadQueue, setUploadQueue] = useState<PendingUpload[]>([]);
  const [certificationUploadQueue, setCertificationUploadQueue] = useState<PendingCertificationUpload[]>([]);
  const [isUploading, setIsUploading] = useState<boolean>(false);

  const fetchUploadQueue = useCallback((dni?: string) => {
    if (!dni) {
      setUploadQueue([]);
      setCertificationUploadQueue([]);
      return;
    }
    Promise.all([loadUploadQueue(dni), loadCertificationUploadQueue(dni)])
      .then(([activityUploads, certificationUploads]) => {
        setUploadQueue(activityUploads);
        setCertificationUploadQueue(certificationUploads);
      })
      .catch(() => {
        setUploadQueue([]);
        setCertificationUploadQueue([]);
      });
  }, []);

  useEffect(() => {
    fetchUploadQueue(user?.dni);
  }, [user?.dni, fetchUploadQueue]);

  useEffect(() => {
    if (!user?.dni) return undefined;
    return subscribeUploadQueueChanges((changedDni) => {
      if (changedDni === user.dni) {
        fetchUploadQueue(changedDni);
      }
    });
  }, [user?.dni, fetchUploadQueue]);

  // Estados para corrección modal de registros rechazados
  const [correctingItem, setCorrectingItem] = useState<RejectedAction | null>(null);
  const [correctedDate, setCorrectedDate] = useState<string>('');
  const [correctedDescription, setCorrectedDescription] = useState<string>('');
  const [correctedDryMatter, setCorrectedDryMatter] = useState<string>('');
  const [isSavingCorrection, setIsSavingCorrection] = useState<boolean>(false);

  const pendingCount = outbox.length;
  const totalUploadsCount = uploadQueue.length + certificationUploadQueue.length;
  const combinedUploads = useMemo(
    () => [
      ...uploadQueue.map((item) => ({ ...item, uploadKind: 'ACTIVITY' as const })),
      ...certificationUploadQueue.map((item) => ({ ...item, uploadKind: 'CERTIFICATION' as const })),
    ],
    [uploadQueue, certificationUploadQueue]
  );

  // Sincronización manual de la cola Outbox
  const handleManualSync = async () => {
    if (isSyncing) return;
    try {
      const res = await syncNow();
      if (res.ok) {
        toast.success('Sincronizado', 'Cola actualizada con el servidor central.');
      } else if (res.status === 503) {
        toast.info(
          'Mantenimiento activo',
          'Servidor en actualización. Tus datos siguen seguros en este equipo.'
        );
      } else if (res.status !== 401) {
        const rawErr = (res.error || '').trim();
        const isCleanMsg = rawErr.length >= 12 && !/^(.)\1{2,}$/i.test(rawErr);
        toast.warning(
          'Modo local activo',
          isCleanMsg ? rawErr : 'Sin señal de red. Tus registros quedan resguardados.'
        );
      }
    } catch {
      toast.error('Sin conexión', 'No se pudo conectar con el servidor.');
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
      const [res, certRes] = await Promise.all([
        processUploadQueue(user),
        processCertificationUploadQueue(user),
      ]);
      fetchUploadQueue(user.dni);
      const uploadedCount = res.uploaded.length + certRes.uploaded.length;
      const failedCount = res.failed.length + certRes.failed.length;
      if (uploadedCount > 0 && failedCount === 0) {
        toast.success(
          'Evidencias Enviadas',
          `${uploadedCount} evidencia(s) transmitida(s) correctamente.`
        );
      } else if (uploadedCount === 0 && failedCount === 0) {
        toast.info('Evidencias sincronizadas', 'La cola de evidencias ya se encuentra al día.');
      } else {
        toast.warning(
          'Subida Parcial',
          `${uploadedCount} exitosa(s), ${failedCount} con error. Revise el detalle e intente de nuevo.`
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

  const handleRetrySingleUpload = async (item: (typeof combinedUploads)[number]) => {
    if (!user) return;
    try {
      if (item.uploadKind === 'CERTIFICATION') {
        await resetCertificationUploadAttempt(user.dni, item.attachmentId);
      } else {
        await resetUploadAttempt(user.dni, item.evidenceId);
      }
      fetchUploadQueue(user.dni);
      toast.info('Reintentar Subida', 'La evidencia fue reiniciada para un nuevo intento de subida.');
      if (isOnline) {
        handleRetryUploads();
      }
    } catch {
      toast.error('Error', 'No se pudo reiniciar el estado de la evidencia.');
    }
  };

  const handleDiscardUpload = async (item: (typeof combinedUploads)[number]) => {
    if (!user) return;
    try {
      if (item.uploadKind === 'CERTIFICATION') {
        await dequeueCertificationUpload(user.dni, item.attachmentId);
      } else {
        await dequeueUpload(user.dni, item.evidenceId);
      }
      fetchUploadQueue(user.dni);
      toast.info('Evidencia Descartada', 'El archivo pendiente fue retirado de la cola de subida.');
    } catch {
      toast.error('Error', 'No se pudo descartar la evidencia.');
    }
  };

  const getActionSemanticIcon = (action: ClientAction): SemanticIconName => {
    if (action.type === 'ACTIVITY_CREATE') {
      const actType = action.payload.type;
      return getLaborIcon(actType);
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
      if (actType === 'PREPARACION_TERRENO') {
        const workType = act.specificData && 'workType' in act.specificData ? act.specificData.workType : 'Trabajo';
        return `Preparación de terreno (${workType})`;
      }
      if (actType === 'SIEMBRA') {
        const plantingMethod = act.specificData && 'plantingMethod' in act.specificData ? act.specificData.plantingMethod : 'Siembra';
        return `Siembra (${plantingMethod})`;
      }
      if (actType === 'DESHIERBO') {
        const method = act.specificData && 'method' in act.specificData ? act.specificData.method : 'Manual';
        return `Deshierbo (${method})`;
      }
      if (actType === 'MANTENIMIENTO_CULTIVO') {
        const maintenanceType = act.specificData && 'maintenanceType' in act.specificData ? act.specificData.maintenanceType : 'General';
        return `Mantenimiento (${maintenanceType})`;
      }
      if (actType === 'SELECCION') {
        return 'Selección de fruta';
      }
      if (actType === 'CLASIFICACION') {
        return 'Clasificación por calibre';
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

  const getActionCategoryLabel = (action: ClientAction): string => {
    if (action.type.startsWith('ACTIVITY_')) return 'Labor de Campo';
    if (action.type.startsWith('PARCEL_')) return 'Parcela';
    if (action.type.startsWith('LOT_')) return 'Lote QR';
    if (action.type.startsWith('PRODUCER_')) return 'Productor';
    return 'Sincronización';
  };

  const getActionSubtitle = (action: ClientAction): string => {
    if (action.type === 'ACTIVITY_CREATE') {
      const act = action.payload;
      const dateStr = act.date || 'Fecha actual';
      const desc = act.description || 'Registro de campo';
      return `${dateStr} • ${desc}`;
    }
    if (action.type === 'PARCEL_CREATE') {
      return `${action.payload.name} • Parcela registrada`;
    }
    if (action.type === 'LOT_CREATE') {
      return `${action.payload.code || 'Lote nuevo'} • Pasaporte QR`;
    }
    if (action.type === 'PRODUCER_CREATE') {
      return `${action.payload.fullName} • Padrón`;
    }
    if (action.type === 'USER_CREATE') {
      return `${action.payload.name} • Usuario`;
    }
    return `Ref. #${action.id.substring(0, 6).toUpperCase()} • Pendiente de envío`;
  };

  // Formateo de fecha y hora para última sincronización
  const formattedLastSync = useMemo(() => {
    if (!lastSyncTime) return 'Al día';
    try {
      const d = new Date(lastSyncTime);
      if (Number.isNaN(d.getTime())) return 'Al día';
      return d.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return 'Al día';
    }
  }, [lastSyncTime]);

  const tabsMeta: Array<{
    key: TabKey;
    label: string;
    count: number;
    icon: SemanticIconName;
    alert?: boolean;
  }> = [
    {
      key: 'pending',
      label: 'Pendientes',
      count: pendingCount,
      icon: 'clock',
    },
    {
      key: 'rejected',
      label: 'Rechazados',
      count: rejectedCount,
      icon: 'alert-circle',
      alert: rejectedCount > 0,
    },
    {
      key: 'uploads',
      label: 'Evidencias',
      count: totalUploadsCount,
      icon: 'camera',
    },
  ];

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* 1. Cabecera Unificada */}
      <Header
        title="Sincronización"
        subtitle={
          pendingCount === 0
            ? `Cola al día • ${isOnline ? 'En línea' : 'Sin señal'}`
            : `${pendingCount} registro(s) por enviar`
        }
        showBack
        showHelpTour={true}
      />

      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.canvas, isDesktop && styles.canvasDesktop]}>
          {/* 2. Tarjeta Simétrica de Estado de Red y Sincronización Manual */}
          <MotionFadeIn duration={170} distance={10}>
            <TourTarget id="prod-offline-status" padding={4} radius={16}>
              <Card variant="outlined" style={styles.telemetryCard} padding="md">
              {/* Fila Superior: Icono + Título/Subtítulo a la izquierda, Estado a la derecha */}
              <View style={styles.telemetryTopRow}>
                <View style={styles.telemetryIdentityRow}>
                  <View
                    style={[
                      styles.iconCircle,
                      {
                        backgroundColor: isOnline
                          ? colors.onlineSoft || colors.primarySoft
                          : colors.warningSoft,
                        borderColor: isOnline ? colors.primaryBorder : colors.warning,
                      },
                    ]}
                  >
                    <Icon
                      name={isOnline ? 'wifi' : 'wifi-off'}
                      size={17}
                      color={isOnline ? colors.primary : colors.warning}
                    />
                  </View>

                  <View style={styles.telemetryTextCol}>
                    <Text
                      variant="body"
                      style={[styles.telemetryTitleText, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {isOnline ? 'Dispositivo Conectado a la Red' : 'Modo Sin Cobertura (Offline)'}
                    </Text>
                    <Text
                      variant="caption"
                      style={[styles.telemetrySubText, { color: colors.textSecondary }]}
                      numberOfLines={1}
                    >
                      {isOnline
                        ? 'Enlace activo con el servidor central.'
                        : 'Tus registros se guardan en el celular y se envían al volver la señal.'}
                    </Text>
                  </View>
                </View>

                {isDesktop ? (
                  <View style={styles.desktopRightActions}>
                    <Badge
                      variant={isOnline ? 'online' : 'offline'}
                      label={isOnline ? 'En Línea' : 'Sin Conexión'}
                      size="sm"
                    />
                    <Button
                      variant="primary"
                      size="sm"
                      title={isSyncing ? 'Sincronizando...' : 'Sincronizar Ahora'}
                      iconName="sync"
                      loading={isSyncing}
                      disabled={isSyncing}
                      onPress={handleManualSync}
                      accessibilityLabel="Sincronizar acciones pendientes con el servidor"
                    />
                  </View>
                ) : (
                  <Badge
                    variant={isOnline ? 'online' : 'offline'}
                    label={isOnline ? 'En Línea' : 'Sin Señal'}
                    size="sm"
                  />
                )}
              </View>

              {/* Fila Inferior Móvil: Resumen de cola a la izquierda y botón simétrico a la derecha */}
              {!isDesktop && (
                <View
                  style={[
                    styles.telemetryBottomBar,
                    { borderTopColor: colors.border },
                  ]}
                >
                  <View style={styles.syncMetaLeft}>
                    <View
                      style={[
                        styles.statusDot,
                        {
                          backgroundColor: isOnline ? colors.primary : colors.warning,
                        },
                      ]}
                    />
                    <Text
                      variant="caption"
                      style={[styles.syncMetaText, { color: colors.textSecondary }]}
                      numberOfLines={1}
                    >
                      {lastSyncTime
                        ? `Último envío: ${formattedLastSync}`
                        : pendingCount === 0
                        ? 'Respaldo al día'
                        : `${pendingCount} en espera`}
                    </Text>
                  </View>

                  <Button
                    variant="primary"
                    size="sm"
                    title={isSyncing ? 'Sincronizando...' : 'Sincronizar Ahora'}
                    iconName="sync"
                    loading={isSyncing}
                    disabled={isSyncing}
                    onPress={handleManualSync}
                    style={styles.mobileSyncBtn}
                    accessibilityLabel="Sincronizar acciones pendientes con el servidor"
                  />
                </View>
              )}
              </Card>
            </TourTarget>
          </MotionFadeIn>

          {/* 3. Selector Simétrico de 3 Pestañas (3 columnas iguales) */}
          <MotionFadeIn duration={210} distance={10}>
            <View
            style={[
              styles.tabsContainer,
              {
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.border,
              },
            ]}
          >
            {tabsMeta.map((t) => {
              const isSelected = activeTab === t.key;
              const isDanger = Boolean(t.alert);
              return (
                <TouchableOpacity
                  key={t.key}
                  style={[
                    styles.tabButton,
                    isSelected && {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                  activeOpacity={0.8}
                  onPress={() => setActiveTab(t.key)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: isSelected }}
                >
                  {isDesktop && (
                    <Icon
                      name={t.icon}
                      size={14}
                      color={
                        isDanger
                          ? colors.danger
                          : isSelected
                          ? colors.primary
                          : colors.textSecondary
                      }
                    />
                  )}
                  <Text
                    variant="bodySm"
                    style={[
                      styles.tabButtonText,
                      {
                        color: isSelected ? colors.text : colors.textSecondary,
                        fontWeight: isSelected ? '700' : '500',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {t.label}
                  </Text>
                  <View
                    style={[
                      styles.tabCountPill,
                      {
                        backgroundColor: isDanger
                          ? colors.dangerSoft
                          : isSelected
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
                          color: isDanger
                            ? colors.danger
                            : isSelected
                            ? colors.primary
                            : colors.textSecondary,
                          fontWeight: isDanger || isSelected ? '700' : '600',
                        },
                      ]}
                    >
                      {t.count}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
            </View>
          </MotionFadeIn>

          {/* 4. Contenido de la Pestaña Activa */}
          <MotionFadeIn key={`offline-tab-${activeTab}`} duration={180} distance={8}>
            {activeTab === 'pending' ? (
            /* TAB: PENDIENTES */
            <View style={styles.tabContentColumn}>
              <Card variant="outlined" padding="md">
                <View
                  style={[
                    styles.cardHeaderRow,
                    { borderBottomColor: colors.border },
                  ]}
                >
                  <View style={styles.cardHeaderTitleGroup}>
                    <Icon name="clock" size={16} color={colors.primary} />
                    <Text
                      variant="body"
                      style={[styles.cardSectionTitle, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      Trabajos en Cola de Envío
                    </Text>
                  </View>
                  <Badge
                    variant={pendingCount === 0 ? 'online' : 'syncing'}
                    label={pendingCount === 0 ? 'Cola al día' : `${pendingCount} en cola`}
                    size="sm"
                  />
                </View>

                {pendingCount === 0 ? (
                  <EmptyState
                    compact={!isDesktop}
                    icon="check-circle"
                    title="Bandeja de Salida Limpia"
                    description="Todas las labores, parcelas y lotes han sido recibidos y respaldados en el servidor central."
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
                            <View style={styles.queueItemIdentity}>
                              <View
                                style={[
                                  styles.queueIconBox,
                                  {
                                    backgroundColor: colors.primarySoft,
                                  },
                                ]}
                              >
                                <Icon
                                  name={getActionSemanticIcon(item)}
                                  size={16}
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
                                  numberOfLines={1}
                                >
                                  {getActionSubtitle(item)}
                                </Text>
                              </View>
                            </View>

                            <Badge
                              variant="syncing"
                              label="Pendiente"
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
                                size={36}
                                borderRadius={Radius.xs}
                              />
                              <View style={styles.evidenceTextCol}>
                                <Text variant="caption" style={{ color: colors.text, fontWeight: '700' }}>
                                  Foto de Campo Adjunta
                                </Text>
                                <Text variant="caption" style={{ color: colors.textMuted, fontSize: 11 }}>
                                  Guardada en memoria local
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
                              Ref. #{item.id ? item.id.substring(0, 8).toUpperCase() : 'LOCAL'}
                            </Text>
                            <Badge
                              variant="plain"
                              label={getActionCategoryLabel(item)}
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
              <Card variant="outlined" padding="md">
                <View
                  style={[
                    styles.cardHeaderRow,
                    { borderBottomColor: colors.border },
                  ]}
                >
                  <View style={styles.cardHeaderTitleGroup}>
                    <Icon
                      name="alert-circle"
                      size={16}
                      color={rejectedCount > 0 ? colors.danger : colors.primary}
                    />
                    <Text
                      variant="body"
                      style={[styles.cardSectionTitle, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      Registros Observados por el Servidor
                    </Text>
                  </View>
                  <Badge
                    variant={rejectedCount > 0 ? 'danger' : 'success'}
                    label={rejectedCount === 0 ? 'Sin observaciones' : `${rejectedCount} observado(s)`}
                    size="sm"
                  />
                </View>

                {rejectedCount === 0 ? (
                  <EmptyState
                    compact={!isDesktop}
                    icon="check-circle"
                    title="Sin Registros Rechazados"
                    description="No hay observaciones pendientes en este dispositivo. Todos tus envíos cumplen las reglas agronómicas."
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
                              backgroundColor: colors.surfaceSubtle,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <View style={styles.queueItemTop}>
                            <View style={styles.queueItemIdentity}>
                              <View
                                style={[
                                  styles.queueIconBox,
                                  {
                                    backgroundColor: colors.dangerSoft,
                                  },
                                ]}
                              >
                                <Icon
                                  name="alert-circle"
                                  size={16}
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
                                  numberOfLines={1}
                                >
                                  {getActionSubtitle(item)}
                                </Text>
                              </View>
                            </View>

                            <Badge
                              variant="danger"
                              label={rej.code || 'OBSERVADO'}
                              size="sm"
                            />
                          </View>

                          {/* Motivo del rechazo reportado por el servidor */}
                          <View
                            style={[
                              styles.rejectedReasonBox,
                              {
                                backgroundColor: colors.dangerSoft,
                                borderColor: colors.danger,
                              },
                            ]}
                          >
                            <Icon
                              name="alert-triangle"
                              size={15}
                              color={colors.danger}
                            />
                            <View style={styles.reasonTextCol}>
                              <Text
                                variant="caption"
                                style={[styles.rejectedReasonLabel, { color: colors.danger }]}
                              >
                                Observación agronómica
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
                              Observado a las {new Date(rej.at).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}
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
                                title="Corregir"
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
              <Card variant="outlined" padding="md">
                <View
                  style={[
                    styles.cardHeaderRow,
                    { borderBottomColor: colors.border },
                  ]}
                >
                  <View style={styles.cardHeaderTitleGroup}>
                    <Icon name="camera" size={16} color={colors.primary} />
                    <Text
                      variant="body"
                      style={[styles.cardSectionTitle, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      Subida de Evidencias y Documentos
                    </Text>
                  </View>
                  <Badge
                    variant="neutral"
                    label={totalUploadsCount === 0 ? 'Sincronizadas' : `${totalUploadsCount} en cola`}
                    size="sm"
                  />
                </View>

                {totalUploadsCount > 0 && (
                  <View style={styles.uploadAllActionWrap}>
                    <Button
                      variant="primary"
                      size="sm"
                      title={
                        isUploading
                          ? 'Transmitiendo Evidencias...'
                          : 'Reintentar Subida'
                      }
                      iconName="upload"
                      loading={isUploading}
                      disabled={isUploading || totalUploadsCount === 0 || !isOnline}
                      onPress={handleRetryUploads}
                      accessibilityLabel="Transmitir todas las evidencias y documentos pendientes"
                    />
                  </View>
                )}

                {combinedUploads.length === 0 ? (
                  <EmptyState
                    compact={!isDesktop}
                    icon="camera"
                    title="Sin Archivos Pendientes"
                    description="Todas las fotografías de campo y documentos de certificación han sido transferidos al servidor central de AGRONEX."
                  />
                ) : (
                  <View style={styles.queueList}>
                    {combinedUploads.map((up) => {
                      const exhausted = up.attemptCount >= 5;
                      const progressRatio = Math.min(1, up.attemptCount / 5);
                      const isCertification = up.uploadKind === 'CERTIFICATION';
                      const uploadId = isCertification ? up.attachmentId : up.evidenceId;
                      return (
                        <View
                          key={`${up.uploadKind}-${uploadId}`}
                          style={[
                            styles.queueItemCard,
                            {
                              backgroundColor: colors.surfaceSubtle,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <View style={styles.queueItemTop}>
                            <View style={styles.queueItemIdentity}>
                              <View
                                style={[
                                  styles.queueIconBox,
                                  {
                                    backgroundColor: exhausted ? colors.dangerSoft : colors.primarySoft,
                                  },
                                ]}
                              >
                                <Icon
                                  name={isCertification ? 'file' : 'image'}
                                  size={16}
                                  color={exhausted ? colors.danger : colors.primary}
                                />
                              </View>
                              <View style={styles.queueTitleBox}>
                                <Text
                                  variant="body"
                                  style={[styles.queueItemTitle, { color: colors.text }]}
                                  numberOfLines={1}
                                >
                                  {isCertification
                                    ? `Certificación: ${up.fileName}`
                                    : `Fotografía #${up.evidenceId.substring(0, 8).toUpperCase()}`}
                                </Text>
                                <Text
                                  variant="caption"
                                  style={[styles.queueItemSub, { color: colors.textSecondary }]}
                                  numberOfLines={1}
                                >
                                  {isCertification
                                    ? `Documento de requisito • ${up.mimeType || 'archivo'}`
                                    : `Lote ${up.lotId || 'Activo'} • ${up.mimeType === 'image/png' ? 'PNG' : 'JPEG'}`}
                                  {up.sizeBytes ? ` • ${(up.sizeBytes / 1024).toFixed(0)} KB` : ''}
                                </Text>
                              </View>
                            </View>

                            <Badge
                              variant={exhausted ? 'danger' : 'warning'}
                              label={exhausted ? 'Límite (5/5)' : `Intento ${up.attemptCount}/5`}
                              size="sm"
                            />
                          </View>

                          {/* Barra de progreso de intentos */}
                          <View style={styles.uploadProgressSection}>
                            <View style={styles.uploadProgressRow}>
                              <Text variant="caption" style={{ color: colors.textSecondary, fontSize: 11 }}>
                                Reintentos: {up.attemptCount} de 5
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
                                  backgroundColor: exhausted ? colors.dangerSoft : colors.surface,
                                  borderColor: exhausted ? colors.danger : colors.border,
                                },
                              ]}
                            >
                              <Icon
                                name="alert-circle"
                                size={15}
                                color={exhausted ? colors.danger : colors.warning}
                              />
                              <View style={styles.reasonTextCol}>
                                <Text
                                  variant="caption"
                                  style={[
                                    styles.rejectedReasonLabel,
                                    { color: exhausted ? colors.danger : colors.warning },
                                  ]}
                                >
                                  Último error de transmisión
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
                                ? `Último intento: ${new Date(up.lastAttemptAt).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}`
                                : 'Pendiente de inicio'}
                            </Text>

                            <View style={styles.actionButtonGroup}>
                              <Button
                                variant="outline"
                                size="sm"
                                title="Descartar"
                                iconName="trash"
                                onPress={() => handleDiscardUpload(up)}
                                accessibilityLabel="Descartar archivo pendiente de subida"
                              />

                              <Button
                                variant={exhausted ? 'primary' : 'secondary'}
                                size="sm"
                                title="Reintentar"
                                iconName="upload"
                                onPress={() => handleRetrySingleUpload(up)}
                                accessibilityLabel="Reintentar transmisión de archivo"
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
          </MotionFadeIn>
        </View>
      </ScrollView>

      {/* 5. MODAL DE CORRECCIÓN DE ACCIÓN RECHAZADA */}
      <FormModal
        visible={Boolean(correctingItem)}
        onClose={() => setCorrectingItem(null)}
        title="Corregir Datos"
        subtitle={
          correctingItem
            ? `Labor: ${getActionTitle(correctingItem.action)}`
            : 'Corrección de registro observado'
        }
        iconName="edit"
        size="sm"
        loading={isSavingCorrection}
        submitLabel={isSavingCorrection ? 'Guardando...' : 'Reintentar Envío'}
        submitIconName="check"
        onSubmit={handleSaveCorrection}
      >
        {correctingItem && (
          <View style={styles.correctionFormBody}>
            {/* Caja con el motivo exacto de la observación */}
            <View
              style={[
                styles.rejectedReasonBox,
                {
                  backgroundColor: colors.dangerSoft,
                  borderColor: colors.danger,
                },
              ]}
            >
              <Icon name="alert-triangle" size={16} color={colors.danger} />
              <View style={styles.reasonTextCol}>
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

            {/* Campo Fecha mediante calendario interactivo */}
            <CalendarDatePicker
              label="Fecha de Labor"
              value={correctedDate}
              onChange={setCorrectedDate}
              maxDate={getTodayLimaKey()}
              helperText="Regla RN-02: Ninguna labor puede registrarse con fecha futura."
              required
            />

            {/* Campo Materia Seca si la labor es COSECHA */}
            {correctingItem.action.type === 'ACTIVITY_CREATE' &&
              correctingItem.action.payload.type === 'COSECHA' && (
                <NumberInput
                  label="Porcentaje de Materia Seca (% MS)"
                  value={correctedDryMatter}
                  onChangeText={setCorrectedDryMatter}
                  placeholder="Ejemplo: 22.5"
                  unit="% MS"
                  allowDecimals
                  helperText="Regla RN-03: Para exportación de palta Hass se exige un mínimo de 21.5% MS."
                />
              )}

            {/* Campo Descripción o Justificación */}
            <TextArea
              label="Observaciones o Justificación de la Labor"
              value={correctedDescription}
              onChangeText={setCorrectedDescription}
              rows={3}
              placeholder="Detalles corregidos de la labor realizada en campo..."
            />
          </View>
        )}
      </FormModal>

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
    paddingTop: Spacing.sm,
    paddingBottom: 40,
    alignItems: 'center',
  },
  contentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
  },
  canvas: {
    width: '100%',
    maxWidth: 760,
    gap: Spacing.sm + 2,
  },
  canvasDesktop: {
    maxWidth: 860,
    gap: Spacing.md,
  },

  // Tarjeta Simétrica de Estado de Red y Sincronización
  telemetryCard: {
    gap: Spacing.sm,
  },
  telemetryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  telemetryIdentityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  telemetryTextCol: {
    flex: 1,
    gap: 1,
  },
  telemetryTitleText: {
    fontWeight: '700',
    fontSize: 14,
    lineHeight: 18,
  },
  telemetrySubText: {
    fontSize: 12,
    lineHeight: 16,
  },
  desktopRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  telemetryBottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    gap: Spacing.sm,
  },
  syncMetaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  syncMetaText: {
    fontSize: 11.5,
    fontFamily: Fonts.mono,
  },
  mobileSyncBtn: {
    minHeight: 36,
    paddingVertical: 6,
    paddingHorizontal: Spacing.md,
  },

  // Selector Simétrico de 3 Pestañas
  tabsContainer: {
    flexDirection: 'row',
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  tabButton: {
    flex: 1,
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    borderRadius: Radius.sm,
    gap: 5,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  tabButtonText: {
    fontSize: 12.5,
  },
  tabCountPill: {
    minWidth: 20,
    height: 18,
    paddingHorizontal: 5,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabCountText: {
    fontSize: 10.5,
    lineHeight: 13,
    fontFamily: Fonts.mono,
    fontVariant: ['tabular-nums'],
  },

  // Columna de Contenido de Pestaña
  tabContentColumn: {
    width: '100%',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 10,
    marginBottom: Spacing.sm,
    borderBottomWidth: 1,
    gap: Spacing.sm,
  },
  cardHeaderTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  cardSectionTitle: {
    fontWeight: '700',
    fontSize: 14,
    lineHeight: 18,
    flex: 1,
  },
  uploadAllActionWrap: {
    marginBottom: Spacing.sm,
  },

  // Lista de Ítems en Cola
  queueList: {
    gap: Spacing.sm,
  },
  queueItemCard: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.sm + 2,
    gap: Spacing.sm,
  },
  queueItemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  queueItemIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  queueIconBox: {
    width: 34,
    height: 34,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  queueTitleBox: {
    flex: 1,
    gap: 1,
  },
  queueItemTitle: {
    fontWeight: '700',
    fontSize: 13.5,
    lineHeight: 18,
  },
  queueItemSub: {
    fontSize: 11.5,
    lineHeight: 15,
  },
  evidenceAttachmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: Radius.sm,
    borderWidth: 1,
    gap: 8,
  },
  evidenceTextCol: {
    flex: 1,
  },
  queueItemFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    gap: 8,
  },
  queueUuidText: {
    fontFamily: Fonts.mono,
    fontSize: 11,
  },

  // Registros Rechazados
  rejectedReasonBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: Radius.sm,
    borderWidth: 1,
    padding: 10,
  },
  reasonTextCol: {
    flex: 1,
    marginLeft: 8,
  },
  rejectedReasonLabel: {
    fontFamily: Fonts.heading,
    fontWeight: '700',
    fontSize: 12,
    marginBottom: 2,
  },
  rejectedReasonText: {
    lineHeight: 17,
  },
  actionButtonGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: Radius.pill,
  },

  // Modal de Corrección
  correctionFormBody: {
    gap: 12,
  },
  todayButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.xs,
    borderWidth: 1,
  },
});
