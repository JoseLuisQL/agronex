// expo/app/(productor)/offline-queue.tsx
// Bandeja de Sincronización Offline y Estado de Red - Andarapa OS
// Gestión de la cola Outbox (Persistencia local en AsyncStorage y despacho POST /api/sync)
// Soporte Responsivo Completo para Móvil y Escritorio (Desktop >= 1024px)
// REGLAS: Cero emojis. Cero em-dashes ni en-dashes. Iconografía vectorial con MaterialIcons.
// Datos 100% reales conectados al Snapshot y Contratos de AGRONEX.

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  TextInput,
  useWindowDimensions,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../src/context/AppProvider';
import { useToast } from '../../src/context/ToastContext';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography, Shadows } from '../../src/theme/tokens';
import { Header } from '../../src/components/Header';
import { UserAvatar } from '../../src/components/UserAvatar';
import { LaborThumbnail } from '../../src/components/LaborThumbnail';
import { EmptyState } from '../../src/components/EmptyState';
import { EvidenceInspectModal } from '../../src/components/modals/EvidenceInspectModal';
import { apiRequest } from '../../src/api/client';
import { loadUploadQueue, type PendingUpload } from '../../src/sync/outbox';
import { processUploadQueue } from '../../src/sync/engine';
import {
  getTodayLimaKey,
  type Evidence,
  type ClientAction,
  type RejectedAction,
} from '../../../packages/contracts/src';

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
    snapshot,
  } = useApp();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;

  const [activeTab, setActiveTab] = useState<'pending' | 'rejected' | 'uploads'>(
    tab === 'rejected' ? 'rejected' : tab === 'uploads' ? 'uploads' : 'pending'
  );
  const [handshakeStatus, setHandshakeStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [realLatency, setRealLatency] = useState<number | null>(null);
  const [inspectModalVisible, setInspectModalVisible] = useState(false);
  const [inspectEvidence, setInspectEvidence] = useState<Evidence | null>(null);

  // Cola de subidas binarias de evidencias (agro_uploads_v1_{dni})
  const [uploadQueue, setUploadQueue] = useState<PendingUpload[]>([]);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const uploadQueueRef = useCallback(
    (dni?: string) => {
      if (!dni) {
        setUploadQueue([]);
        return;
      }
      loadUploadQueue(dni)
        .then(setUploadQueue)
        .catch(() => setUploadQueue([]));
    },
    []
  );

  useEffect(() => {
    uploadQueueRef(user?.dni);
  }, [user?.dni, uploadQueueRef]);

  // Estados para corrección de registros rechazados
  const [correctingItem, setCorrectingItem] = useState<RejectedAction | null>(null);
  const [correctedDate, setCorrectedDate] = useState<string>('');
  const [correctedDescription, setCorrectedDescription] = useState<string>('');
  const [correctedDryMatter, setCorrectedDryMatter] = useState<string>('');
  const [isSavingCorrection, setIsSavingCorrection] = useState<boolean>(false);

  const pendingCount = outbox.length;

  const handleManualSync = async () => {
    if (!isOnline) {
      toast.warning(
        'Modo Sin Cobertura',
        'El dispositivo opera offline. Las acciones se encuentran seguras localmente y se enviarán automáticamente con red.'
      );
      return;
    }
    toast.info('Sincronizando Outbox', 'Enviando acciones pendientes al servidor central...');
    try {
      await syncNow();
      toast.success('Sincronización Exitosa', 'Cola de acciones procesada y datos actualizados.');
    } catch {
      toast.error('Error de Sincronización', 'No se pudo completar el ciclo con el servidor.');
    }
  };

  const handleRetryUploads = async () => {
    if (!user) return;
    if (!isOnline) {
      toast.warning(
        'Modo Sin Cobertura',
        'Las evidencias permanecen seguras en el dispositivo y se subirán automáticamente al recuperar señal.'
      );
      return;
    }
    setIsUploading(true);
    toast.info('Subiendo Evidencias', 'Transmitiendo fotos de campo al servidor...');
    try {
      const res = await processUploadQueue(user);
      uploadQueueRef(user.dni);
      if (res.uploaded.length > 0 && res.failed.length === 0) {
        toast.success(
          'Evidencias Enviadas',
          `${res.uploaded.length} evidencia(s) subida(s) correctamente al servidor.`
        );
      } else if (res.uploaded.length === 0 && res.failed.length === 0) {
        toast.info('Nada por Subir', 'La cola de evidencias ya fue procesada.');
      } else {
        toast.warning(
          'Subida Parcial',
          `${res.uploaded.length} exitosa(s), ${res.failed.length} con error. Revise el detalle e intente nuevamente.`
        );
      }
    } catch {
      toast.error('Error de Subida', 'No se pudo completar la transmisión de evidencias.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleOpenCorrectModal = (item: RejectedAction) => {
    setCorrectingItem(item);
    if (item.action.type === 'ACTIVITY_CREATE') {
      const p = item.action.payload;
      setCorrectedDate(p.date || getTodayLimaKey());
      setCorrectedDescription(p.description || '');
      if (p.specificData && 'dryMatterPercentage' in p.specificData && p.specificData.dryMatterPercentage !== undefined) {
        setCorrectedDryMatter(String(p.specificData.dryMatterPercentage));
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
        const p = correctingItem.action.payload;
        const newPayload = {
          ...p,
          date: correctedDate || p.date,
          description: correctedDescription !== undefined ? correctedDescription : p.description,
          specificData:
            p.type === 'COSECHA' && correctedDryMatter
              ? {
                  ...p.specificData,
                  dryMatterPercentage: parseFloat(correctedDryMatter),
                }
              : p.specificData,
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
      caption: localEv?.caption || `Evidencia fotográfica en cola: ${getActionTitle(item)}`,
      capturedAt: new Date().toISOString(),
    });
    setInspectModalVisible(true);
  };

  const handleForceHandshake = async () => {
    setHandshakeStatus('testing');
    toast.info('Diagnóstico de Antena', 'Enviando ping de telemetría a /api/health...');
    const startTime = performance.now();
    try {
      const res = await apiRequest('/api/health');
      const latency = Math.round(performance.now() - startTime);
      if (res.ok) {
        setRealLatency(latency);
        setHandshakeStatus('success');
        toast.success(
          'Enlace VPS Activo',
          `Servidor Hono Bun responde correctamente (${latency} ms).`
        );
        setTimeout(() => setHandshakeStatus('idle'), 4000);
      } else {
        setHandshakeStatus('error');
        toast.error('Fallo de Diagnóstico', 'El servidor respondió con código no saludable.');
        setTimeout(() => setHandshakeStatus('idle'), 4000);
      }
    } catch {
      setHandshakeStatus('error');
      toast.error('Servidor No Alcanzable', 'Sin enlace de red al backend VPS. Operando en modo campo 0 ms.');
      setTimeout(() => setHandshakeStatus('idle'), 4000);
    }
  };

  const getActionIcon = (type: string): keyof typeof MaterialIcons.glyphMap => {
    switch (type) {
      case 'ACTIVITY_CREATE':
        return 'assignment';
      case 'PARCEL_CREATE':
        return 'terrain';
      case 'LOT_CREATE':
        return 'qr-code-2';
      default:
        return 'edit-note';
    }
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

  return (
    <View style={styles.screen}>
      {/* 1. Cabecera Oficial Unificada */}
      <Header
        title="Bandeja de Sincronización"
        subtitle={pendingCount === 0 ? 'Cola al día • Modo 0 ms' : `${pendingCount} acciones pendientes de subida`}
        showBack
        rightAction={
          <TouchableOpacity
            activeOpacity={0.7}
            style={styles.antennaButton}
            onPress={handleForceHandshake}
            disabled={handshakeStatus === 'testing'}
            accessibilityLabel="Diagnóstico de enlace con el servidor"
          >
            {handshakeStatus === 'testing' ? (
              <ActivityIndicator size="small" color={Colors.primary} />
            ) : (
              <MaterialIcons name="settings-input-antenna" size={20} color={Colors.primary} />
            )}
          </TouchableOpacity>
        }
      />

      {/* 2. Contenido Principal */}
      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.canvas, isDesktop && styles.canvasDesktop]}>
          {/* ======================================================= */}
          {/* COLUMNA 1 (En Móvil: Arriba | En Escritorio: Izquierda) */}
          {/* ======================================================= */}
          <View style={[styles.columnWrapper, isDesktop && styles.columnLeftDesktop]}>
            {/* Tarjeta del Operador Titular */}
            <View style={styles.card}>
              <View style={styles.operatorRow}>
                <UserAvatar
                  name={user?.name || snapshot?.me?.name || 'Productor Titular'}
                  size={44}
                  role={user?.role || 'productor'}
                  showOnlinePip={isOnline}
                />
                <View style={styles.operatorTextGroup}>
                  <Text style={styles.operatorName}>
                    {user?.name || snapshot?.me?.name || 'Productor Titular'}
                  </Text>
                  <Text style={styles.operatorSub}>
                    DNI: {user?.dni || snapshot?.me?.dni || '---'} • Rol: {user?.role === 'admin' ? 'Administrador' : 'Productor Agrícola'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Monitor de Conectividad y Red */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <View style={styles.flexRow}>
                  <MaterialIcons name="sensors" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.cardTitle}>Estado de Conectividad</Text>
                </View>
                <View style={[styles.statusBadge, isOnline ? styles.statusBadgeOnline : styles.statusBadgeOffline]}>
                  <Text style={[styles.statusBadgeText, isOnline ? styles.statusTextOnline : styles.statusTextOffline]}>
                    {isOnline ? 'EN LÍNEA' : 'OFFLINE'}
                  </Text>
                </View>
              </View>

              <View style={styles.networkInfoGrid}>
                <View style={styles.networkTile}>
                  <Text style={styles.networkTileLabel}>ESTADO DE RED</Text>
                  <View style={styles.flexRow}>
                    <MaterialIcons
                      name={isOnline ? 'wifi' : 'wifi-off'}
                      size={16}
                      color={isOnline ? Colors.primary : Colors.outline}
                      style={{ marginRight: 4 }}
                    />
                    <Text style={styles.networkTileValue}>
                      {isOnline ? 'Conectado a Internet' : 'Sin señal de datos'}
                    </Text>
                  </View>
                </View>

                <View style={styles.networkTile}>
                  <Text style={styles.networkTileLabel}>LATENCIA AL SERVIDOR</Text>
                  <View style={styles.flexRow}>
                    <MaterialIcons name="speed" size={16} color={Colors.primary} style={{ marginRight: 4 }} />
                    <Text style={styles.networkTileValue}>
                      {realLatency !== null ? `${realLatency} ms` : isOnline ? 'Comprobando...' : 'No disponible'}
                    </Text>
                  </View>
                </View>

                <View style={styles.networkTile}>
                  <Text style={styles.networkTileLabel}>ÚLTIMA SINCRONIZACIÓN</Text>
                  <View style={styles.flexRow}>
                    <MaterialIcons name="history" size={16} color={Colors.primary} style={{ marginRight: 4 }} />
                    <Text style={styles.networkTileValue}>
                      {lastSyncTime ? new Date(lastSyncTime).toLocaleTimeString('es-PE') : 'Pendiente'}
                    </Text>
                  </View>
                </View>

                <View style={styles.networkTile}>
                  <Text style={styles.networkTileLabel}>CANAL DE MUTACIONES</Text>
                  <View style={styles.flexRow}>
                    <MaterialIcons name="dns" size={16} color={Colors.primary} style={{ marginRight: 4 }} />
                    <Text style={styles.networkTileValue}>POST /api/sync</Text>
                  </View>
                </View>
              </View>

              {/* Botón de Test de Diagnóstico */}
              <TouchableOpacity
                style={styles.handshakeActionBtn}
                activeOpacity={0.8}
                onPress={handleForceHandshake}
                disabled={handshakeStatus === 'testing'}
              >
                {handshakeStatus === 'testing' ? (
                  <ActivityIndicator size="small" color={Colors.primary} style={{ marginRight: 6 }} />
                ) : (
                  <MaterialIcons
                    name={
                      handshakeStatus === 'success'
                        ? 'check-circle'
                        : handshakeStatus === 'error'
                        ? 'error'
                        : 'sync'
                    }
                    size={18}
                    color={handshakeStatus === 'error' ? Colors.error : Colors.primary}
                    style={{ marginRight: 6 }}
                  />
                )}
                <Text
                  style={[
                    styles.handshakeActionBtnText,
                    handshakeStatus === 'error' && { color: Colors.error },
                  ]}
                >
                  {handshakeStatus === 'testing'
                    ? 'Probando enlace con el servidor...'
                    : handshakeStatus === 'success'
                    ? `Enlace Exitoso: HTTP 200 (${realLatency ?? 0} ms)`
                    : handshakeStatus === 'error'
                    ? 'Servidor No Disponible o Sin Conexión'
                    : 'Probar Enlace con Servidor (/api/health)'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Protocolo Offline-First Explicado */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <View style={styles.flexRow}>
                  <MaterialIcons name="offline-bolt" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.cardTitle}>Garantía Offline-First Radical</Text>
                </View>
              </View>

              <Text style={styles.protocolText}>
                Todas las labores capturadas en campo se guardan de forma instantánea (0 ms) en el almacenamiento local de su dispositivo dentro de la partición de su DNI. No requiere cobertura celular ni internet para continuar registrando.
              </Text>
              <Text style={styles.protocolSubtext}>
                Al volver a tener señal o WiFi, el sistema transmite las acciones pendientes en un solo lote atómico hacia el servidor central.
              </Text>
            </View>
          </View>

          {/* ======================================================= */}
          {/* COLUMNA 2 (En Móvil: Abajo | En Escritorio: Derecha)     */}
          {/* ======================================================= */}
          <View style={[styles.columnWrapper, isDesktop && styles.columnRightDesktop]}>
            {/* Selector de Pestañas: Pendientes / Rechazados */}
            <View style={styles.tabsContainer}>
              <TouchableOpacity
                style={[styles.tabButton, activeTab === 'pending' && styles.tabButtonActive]}
                activeOpacity={0.8}
                onPress={() => setActiveTab('pending')}
              >
                <MaterialIcons
                  name="outbox"
                  size={18}
                  color={activeTab === 'pending' ? Colors.primary : Colors.onSurfaceVariant}
                  style={{ marginRight: 6 }}
                />
                <Text style={[styles.tabButtonText, activeTab === 'pending' && styles.tabButtonTextActive]}>
                  Pendientes ({pendingCount})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.tabButton,
                  activeTab === 'rejected' && styles.tabButtonActive,
                  rejectedCount > 0 && styles.tabButtonAlert,
                ]}
                activeOpacity={0.8}
                onPress={() => setActiveTab('rejected')}
              >
                <MaterialIcons
                  name="report-problem"
                  size={18}
                  color={rejectedCount > 0 ? '#B91C1C' : activeTab === 'rejected' ? Colors.primary : Colors.onSurfaceVariant}
                  style={{ marginRight: 6 }}
                />
                <Text
                  style={[
                    styles.tabButtonText,
                    activeTab === 'rejected' && styles.tabButtonTextActive,
                    rejectedCount > 0 && { color: '#B91C1C', fontWeight: '800' },
                  ]}
                >
                  Rechazados ({rejectedCount})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.tabButton, activeTab === 'uploads' && styles.tabButtonActive]}
                activeOpacity={0.8}
                onPress={() => setActiveTab('uploads')}
              >
                <MaterialIcons
                  name="photo-library"
                  size={18}
                  color={activeTab === 'uploads' ? Colors.primary : Colors.onSurfaceVariant}
                  style={{ marginRight: 6 }}
                />
                <Text style={[styles.tabButtonText, activeTab === 'uploads' && styles.tabButtonTextActive]}>
                  Evidencias ({uploadQueue.length})
                </Text>
              </TouchableOpacity>
            </View>

            {activeTab === 'pending' ? (
              <>
                {/* Hero Card de Cola de Salida */}
                <View style={styles.card}>
                  <View style={styles.cardHeaderRow}>
                    <View style={styles.flexRow}>
                      <MaterialIcons name="outbox" size={20} color={Colors.primary} style={{ marginRight: 6 }} />
                      <Text style={styles.cardTitle}>Cola de Despacho (Outbox)</Text>
                    </View>
                    <View style={styles.pendingCounterPill}>
                      <Text style={styles.pendingCounterText}>{pendingCount} Pendientes</Text>
                    </View>
                  </View>

                  <Text style={styles.cardDescription}>
                    {pendingCount === 0
                      ? 'No hay registros pendientes. Todos los datos están sincronizados con el servidor.'
                      : `Hay ${pendingCount} registro(s) guardado(s) en su dispositivo esperando ser transmitidos.`}
                  </Text>

                  {/* Botón de Sincronización Manual */}
                  <TouchableOpacity
                    style={[
                      styles.syncAllButton,
                      (isSyncing || pendingCount === 0) && styles.syncAllButtonDisabled,
                    ]}
                    activeOpacity={0.85}
                    onPress={handleManualSync}
                    disabled={isSyncing || pendingCount === 0}
                  >
                    {isSyncing ? (
                      <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: 8 }} />
                    ) : (
                      <MaterialIcons name="cloud-upload" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                    )}
                    <Text style={styles.syncAllButtonText}>
                      {isSyncing
                        ? 'Sincronizando...'
                        : pendingCount === 0
                        ? 'Todo Sincronizado'
                        : 'Sincronizar Todo Ahora'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Listado de Acciones en Cola */}
                <View style={styles.card}>
                  <View style={styles.cardHeaderRow}>
                    <Text style={styles.cardTitle}>Registros en Cola Local</Text>
                    <Text style={styles.queueOrderNote}>Orden de captura (FIFO)</Text>
                  </View>

                  {pendingCount === 0 ? (
                    <EmptyState
                      icon="check-circle"
                      title="Bandeja Limpia"
                      description="Todas las labores, parcelas y lotes están guardados y reconciliados con el servidor."
                    />
                  ) : (
                    <View style={styles.queueItemsList}>
                      {outbox.map((item, index) => {
                        const localEvidence = 'localEvidence' in item ? item.localEvidence : undefined;
                        const hasEvidence = localEvidence && localEvidence.length > 0;
                        return (
                          <View key={item.id || index} style={styles.queueItemCard}>
                            <View style={styles.queueItemTop}>
                              <View style={styles.flexRow}>
                                <View style={styles.queueIconBox}>
                                  <MaterialIcons
                                    name={getActionIcon(item.type)}
                                    size={18}
                                    color={Colors.primary}
                                  />
                                </View>
                                <View style={{ marginLeft: 8, flex: 1 }}>
                                  <Text style={styles.queueItemTitle} numberOfLines={1}>
                                    {getActionTitle(item)}
                                  </Text>
                                  <Text style={styles.queueItemSub} numberOfLines={2}>
                                    {getActionSubtitle(item)}
                                  </Text>
                                </View>
                              </View>
                              <View style={styles.queueStatusBadge}>
                                <Text style={styles.queueStatusBadgeText}>Pendiente</Text>
                              </View>
                            </View>

                            {/* Evidencia Fotográfica adjunta si existe */}
                            {hasEvidence && (
                              <View style={styles.queueEvidenceRow}>
                                <LaborThumbnail
                                  photoUri={localEvidence?.[0]?.base64OrUri || null}
                                  type={item.type === 'ACTIVITY_CREATE' ? item.payload.type : 'COSECHA'}
                                  size={40}
                                  borderRadius={Radius.xs}
                                />
                                <View style={styles.queueEvidenceMeta}>
                                  <Text style={styles.queueEvidenceTitle}>Evidencia Fotográfica de Campo</Text>
                                  <Text style={styles.queueEvidenceSub}>Adjunto en almacenamiento local</Text>
                                </View>
                                <TouchableOpacity
                                  style={styles.inspectEvidenceBtn}
                                  onPress={() => handleInspectItem(item)}
                                >
                                  <MaterialIcons name="zoom-in" size={16} color={Colors.primary} style={{ marginRight: 2 }} />
                                  <Text style={styles.inspectEvidenceBtnText}>Ver</Text>
                                </TouchableOpacity>
                              </View>
                            )}

                            <View style={styles.queueItemFooter}>
                              <Text style={styles.queueItemUuid}>
                                ID: {item.id ? item.id.substring(0, 13) : '---'}...
                              </Text>
                              <Text style={styles.queueItemTypeBadge}>{item.type}</Text>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  )}
                </View>
              </>
            ) : activeTab === 'uploads' ? (
              <>
                {/* Hero Card de Cola de Subidas Binarias */}
                <View style={styles.card}>
                  <View style={styles.cardHeaderRow}>
                    <View style={styles.flexRow}>
                      <MaterialIcons name="photo-library" size={20} color={Colors.primary} style={{ marginRight: 6 }} />
                      <Text style={styles.cardTitle}>Subida de Evidencias Fotográficas</Text>
                    </View>
                    <View style={styles.pendingCounterPill}>
                      <Text style={styles.pendingCounterText}>{uploadQueue.length} en Cola</Text>
                    </View>
                  </View>

                  <Text style={styles.cardDescription}>
                    {uploadQueue.length === 0
                      ? 'No hay evidencias pendientes de subida. Las fotos adjuntas a sus labores ya fueron transmitidas al servidor.'
                      : 'Las fotografías se transmiten de forma independiente a las acciones (POST /api/upload) tras sincronizar el outbox. Puede reintentar la transmisión manualmente.'}
                  </Text>

                  <TouchableOpacity
                    style={[
                      styles.syncAllButton,
                      (isUploading || uploadQueue.length === 0) && styles.syncAllButtonDisabled,
                    ]}
                    activeOpacity={0.85}
                    onPress={handleRetryUploads}
                    disabled={isUploading || uploadQueue.length === 0}
                  >
                    {isUploading ? (
                      <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: 8 }} />
                    ) : (
                      <MaterialIcons name="cloud-upload" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                    )}
                    <Text style={styles.syncAllButtonText}>
                      {isUploading
                        ? 'Subiendo evidencias...'
                        : uploadQueue.length === 0
                        ? 'Evidencias al Día'
                        : 'Reintentar Subida Ahora'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Listado de Subidas Pendientes */}
                <View style={styles.card}>
                  <View style={styles.cardHeaderRow}>
                    <Text style={styles.cardTitle}>Detalle de Evidencias en Cola</Text>
                    <Text style={styles.queueOrderNote}>Maximo 5 reintentos por evidencia</Text>
                  </View>

                  {uploadQueue.length === 0 ? (
                    <EmptyState
                      icon="check-circle"
                      title="Sin Fotos Pendientes"
                      description="Todas las evidencias fotográficas de campo fueron transmitidas al servidor central."
                    />
                  ) : (
                    <View style={styles.queueItemsList}>
                      {uploadQueue.map((up) => {
                        const exhausted = up.attemptCount >= 5;
                        return (
                          <View key={up.evidenceId} style={[styles.queueItemCard, exhausted && styles.rejectedItemCard]}>
                            <View style={styles.queueItemTop}>
                              <View style={styles.flexRow}>
                                <View style={[styles.queueIconBox, exhausted && styles.rejectedIconBox]}>
                                  <MaterialIcons
                                    name="image"
                                    size={18}
                                    color={exhausted ? '#BA1A1A' : Colors.primary}
                                  />
                                </View>
                                <View style={{ marginLeft: 8, flex: 1 }}>
                                  <Text style={styles.queueItemTitle} numberOfLines={1}>
                                    Evidencia {up.evidenceId.substring(0, 13)}...
                                  </Text>
                                  <Text style={styles.queueItemSub} numberOfLines={1}>
                                    Lote {up.lotId || '---'} • {up.mimeType === 'image/png' ? 'PNG' : 'JPEG'}
                                    {up.sizeBytes ? ` • ${(up.sizeBytes / 1024).toFixed(0)} KB` : ''}
                                  </Text>
                                </View>
                              </View>
                              <View
                                style={[
                                  exhausted ? styles.rejectedCodeBadge : styles.queueStatusBadge,
                                ]}
                              >
                                <Text
                                  style={[
                                    exhausted ? styles.rejectedCodeBadgeText : styles.queueStatusBadgeText,
                                  ]}
                                >
                                  {exhausted ? 'FALLO DEFINITIVO' : `Intento ${up.attemptCount}/5`}
                                </Text>
                              </View>
                            </View>

                            {up.error && (
                              <View style={styles.rejectedReasonBox}>
                                <MaterialIcons name="error-outline" size={16} color="#BA1A1A" style={{ marginRight: 6, marginTop: 1 }} />
                                <View style={{ flex: 1 }}>
                                  <Text style={styles.rejectedReasonLabel}>ULTIMO ERROR DE SUBIDA:</Text>
                                  <Text style={styles.rejectedReasonText}>{up.error}</Text>
                                </View>
                              </View>
                            )}

                            <View style={styles.queueItemFooter}>
                              <Text style={styles.queueItemUuid}>
                                {up.lastAttemptAt
                                  ? `Ultimo intento: ${new Date(up.lastAttemptAt).toLocaleTimeString('es-PE')}`
                                  : 'Sin intentos de transmision'}
                              </Text>
                              <Text style={styles.queueItemTypeBadge}>POST /api/upload</Text>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  )}
                </View>
              </>
            ) : (
              <>
                {/* Hero Card de Rechazados */}
                <View style={[styles.card, rejectedCount > 0 && styles.cardRejectedBorder]}>
                  <View style={styles.cardHeaderRow}>
                    <View style={styles.flexRow}>
                      <MaterialIcons name="report-problem" size={20} color={rejectedCount > 0 ? '#BA1A1A' : Colors.primary} style={{ marginRight: 6 }} />
                      <Text style={styles.cardTitle}>Registros Rechazados</Text>
                    </View>
                    <View style={[styles.rejectedCounterPill, rejectedCount === 0 && styles.pendingCounterPill]}>
                      <Text style={[styles.rejectedCounterText, rejectedCount === 0 && styles.pendingCounterText]}>
                        {rejectedCount} Rechazado{rejectedCount > 1 ? 's' : ''}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.cardDescription}>
                    {rejectedCount === 0
                      ? 'No hay registros rechazados. Todas las labores enviadas cumplieron con las reglas agronómicas y de validación.'
                      : 'Estas acciones fueron rechazadas por reglas agronómicas (RN-02 fecha futura, RN-03 materia seca, RN-04 altitud), falta de permisos o validación. No se reenviarán automáticamente. Puede corregir sus datos o descartarlas.'}
                  </Text>
                </View>

                {/* Listado de Rechazados */}
                <View style={styles.card}>
                  <View style={styles.cardHeaderRow}>
                    <Text style={styles.cardTitle}>Detalle de Rechazos</Text>
                    <Text style={styles.queueOrderNote}>Intervención requerida</Text>
                  </View>

                  {rejectedCount === 0 ? (
                    <EmptyState
                      icon="check-circle"
                      title="Sin Registros Rechazados"
                      description="No hay errores pendientes de corrección en este dispositivo."
                    />
                  ) : (
                    <View style={styles.queueItemsList}>
                      {rejectedActions.map((rej, index) => {
                        const item = rej.action;
                        return (
                          <View key={item.id || index} style={[styles.queueItemCard, styles.rejectedItemCard]}>
                            <View style={styles.queueItemTop}>
                              <View style={styles.flexRow}>
                                <View style={[styles.queueIconBox, styles.rejectedIconBox]}>
                                  <MaterialIcons
                                    name={getActionIcon(item.type)}
                                    size={18}
                                    color="#BA1A1A"
                                  />
                                </View>
                                <View style={{ marginLeft: 8, flex: 1 }}>
                                  <Text style={styles.queueItemTitle} numberOfLines={1}>
                                    {getActionTitle(item)}
                                  </Text>
                                  <Text style={styles.queueItemSub} numberOfLines={2}>
                                    {getActionSubtitle(item)}
                                  </Text>
                                </View>
                              </View>
                              <View style={styles.rejectedCodeBadge}>
                                <Text style={styles.rejectedCodeBadgeText}>
                                  {rej.code || 'RECHAZADO'}
                                </Text>
                              </View>
                            </View>

                            {/* Caja con el motivo exacto del servidor */}
                            <View style={styles.rejectedReasonBox}>
                              <MaterialIcons name="error-outline" size={16} color="#BA1A1A" style={{ marginRight: 6, marginTop: 1 }} />
                              <View style={{ flex: 1 }}>
                                <Text style={styles.rejectedReasonLabel}>MOTIVO DEL RECHAZO:</Text>
                                <Text style={styles.rejectedReasonText}>{rej.error || 'Acción rechazada por el servidor'}</Text>
                              </View>
                            </View>

                            <View style={styles.queueItemFooter}>
                              <Text style={styles.queueItemUuid}>
                                Hora: {new Date(rej.at).toLocaleTimeString('es-PE')}
                              </Text>
                              <View style={styles.actionButtonsRow}>
                                <TouchableOpacity
                                  style={styles.discardButton}
                                  activeOpacity={0.8}
                                  onPress={() => handleDiscard(item.id)}
                                >
                                  <MaterialIcons name="delete-outline" size={16} color="#BA1A1A" style={{ marginRight: 4 }} />
                                  <Text style={styles.discardButtonText}>Descartar</Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                  style={styles.correctButton}
                                  activeOpacity={0.8}
                                  onPress={() => handleOpenCorrectModal(rej)}
                                >
                                  <MaterialIcons name="edit" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
                                  <Text style={styles.correctButtonText}>Corregir</Text>
                                </TouchableOpacity>
                              </View>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  )}
                </View>
              </>
            )}
          </View>
        </View>
      </ScrollView>

      {/* MODAL DE CORRECCIÓN DE ACCIÓN RECHAZADA */}
      <Modal
        visible={Boolean(correctingItem)}
        transparent
        animationType="fade"
        onRequestClose={() => setCorrectingItem(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, isDesktop && styles.modalCardDesktop]}>
            <View style={styles.modalHeaderRow}>
              <View style={styles.flexRow}>
                <MaterialIcons name="edit-note" size={24} color={Colors.primary} style={{ marginRight: 8 }} />
                <Text style={styles.modalTitle}>Corregir Registro Rechazado</Text>
              </View>
              <TouchableOpacity
                onPress={() => setCorrectingItem(null)}
                style={styles.modalCloseBtn}
              >
                <MaterialIcons name="close" size={20} color={Colors.onSurfaceVariant} />
              </TouchableOpacity>
            </View>

            {correctingItem && (
              <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                {/* Caja de error original */}
                <View style={styles.rejectedReasonBox}>
                  <MaterialIcons name="error-outline" size={18} color="#BA1A1A" style={{ marginRight: 8, marginTop: 1 }} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rejectedReasonLabel}>
                      RECHAZADO POR [{correctingItem.code || 'VALIDACIÓN'}]:
                    </Text>
                    <Text style={styles.rejectedReasonText}>
                      {correctingItem.error || 'Infracción de reglas de negocio'}
                    </Text>
                  </View>
                </View>

                <Text style={styles.modalSectionLabel}>Registro: {getActionTitle(correctingItem.action)}</Text>

                {/* Campo Fecha (con opción de asignar fecha actual de Andarapa) */}
                <View style={styles.inputGroup}>
                  <View style={styles.inputLabelRow}>
                    <Text style={styles.inputLabel}>Fecha de Labor (YYYY-MM-DD)</Text>
                    <TouchableOpacity
                      onPress={() => setCorrectedDate(getTodayLimaKey())}
                      style={styles.todayButton}
                    >
                      <MaterialIcons name="today" size={14} color={Colors.primary} style={{ marginRight: 4 }} />
                      <Text style={styles.todayButtonText}>Fecha de Hoy</Text>
                    </TouchableOpacity>
                  </View>
                  <TextInput
                    style={styles.textInput}
                    value={correctedDate}
                    onChangeText={setCorrectedDate}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={Colors.outline}
                  />
                  <Text style={styles.inputHelper}>
                    Regla RN-02: Ninguna labor puede registrarse con fecha futura.
                  </Text>
                </View>

                {/* Campo Materia Seca si es COSECHA */}
                {correctingItem.action.type === 'ACTIVITY_CREATE' && correctingItem.action.payload.type === 'COSECHA' && (
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Porcentaje de Materia Seca (% MS)</Text>
                    <TextInput
                      style={styles.textInput}
                      value={correctedDryMatter}
                      onChangeText={setCorrectedDryMatter}
                      placeholder="Ej: 22.0"
                      keyboardType="numeric"
                      placeholderTextColor={Colors.outline}
                    />
                    <Text style={styles.inputHelper}>
                      Regla RN-03: Para exportación de palta Hass se exige un mínimo de 21.5% MS.
                    </Text>
                  </View>
                )}

                {/* Campo Descripción */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Observaciones o Descripción</Text>
                  <TextInput
                    style={[styles.textInput, styles.textArea]}
                    value={correctedDescription}
                    onChangeText={setCorrectedDescription}
                    multiline
                    numberOfLines={3}
                    placeholder="Detalles corregidos de la labor realizada en campo..."
                    placeholderTextColor={Colors.outline}
                  />
                </View>
              </ScrollView>
            )}

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setCorrectingItem(null)}
                disabled={isSavingCorrection}
              >
                <Text style={styles.cancelBtnText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.saveCorrectionBtn}
                onPress={handleSaveCorrection}
                disabled={isSavingCorrection}
              >
                {isSavingCorrection ? (
                  <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: 6 }} />
                ) : (
                  <MaterialIcons name="send" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                )}
                <Text style={styles.saveCorrectionBtnText}>
                  {isSavingCorrection ? 'Guardando...' : 'Guardar y Reenviar'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL DE INSPECCIÓN DE EVIDENCIA */}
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
    backgroundColor: '#F7F9F8',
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
    paddingTop: Spacing.md,
  },
  canvas: {
    width: '100%',
    maxWidth: 600,
    gap: Spacing.md,
  },
  canvasDesktop: {
    maxWidth: 1200,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.lg,
  },
  columnWrapper: {
    width: '100%',
    gap: Spacing.md,
  },
  columnLeftDesktop: {
    flex: 1,
  },
  columnRightDesktop: {
    flex: 1,
  },

  // Technical Band
  technicalBand: {
    width: '100%',
    backgroundColor: '#1C3624',
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  bandTitle: {
    color: '#9AF7B0',
    fontSize: 10,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  bandRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bandSubtext: {
    color: '#B2F1BE',
    fontSize: 10,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
  },

  // Top App Bar
  topAppBar: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Colors.outlineVariant,
  },
  topAppBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  backButton: {
    padding: 4,
  },
  screenTitle: {
    ...Typography.titleSmall,
    color: Colors.onSurface,
    fontWeight: '800',
  },
  screenSubtitle: {
    ...Typography.labelMicro,
    color: Colors.primary,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  antennaButton: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceContainerLow,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Cards
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    ...Shadows.tactile1,
    gap: Spacing.sm,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: {
    ...Typography.titleSmall,
    color: Colors.onSurface,
    fontWeight: '800',
  },
  cardDescription: {
    ...Typography.bodySmall,
    color: Colors.onSurfaceVariant,
  },

  // Operator
  operatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  operatorTextGroup: {
    flex: 1,
  },
  operatorName: {
    ...Typography.titleSmall,
    color: Colors.onSurface,
    fontWeight: '800',
  },
  operatorSub: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
  },

  // Network monitor
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.xs,
  },
  statusBadgeOnline: {
    backgroundColor: '#E8F5E9',
  },
  statusBadgeOffline: {
    backgroundColor: '#FFDAD6',
  },
  statusBadgeText: {
    ...Typography.labelMicro,
    fontWeight: '800',
  },
  statusTextOnline: {
    color: Colors.primary,
  },
  statusTextOffline: {
    color: '#BA1A1A',
  },
  networkInfoGrid: {
    gap: Spacing.xs,
  },
  networkTile: {
    backgroundColor: Colors.surfaceContainerLow,
    padding: 8,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    gap: 2,
  },
  networkTileLabel: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  networkTileValue: {
    ...Typography.labelSmall,
    color: Colors.onSurface,
    fontWeight: '700',
  },
  handshakeActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceContainerHigh,
    paddingVertical: 9,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    marginTop: 4,
  },
  handshakeActionBtnText: {
    ...Typography.labelSmall,
    color: Colors.primary,
    fontWeight: '700',
  },

  // Protocol
  protocolText: {
    ...Typography.bodySmall,
    color: Colors.onSurface,
    lineHeight: 18,
  },
  protocolSubtext: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
    lineHeight: 14,
  },

  // Hero Outbox
  pendingCounterPill: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.xs,
  },
  pendingCounterText: {
    ...Typography.labelMicro,
    color: Colors.primary,
    fontWeight: '800',
  },
  syncAllButton: {
    minHeight: 48,
    backgroundColor: Colors.primary,
    borderRadius: Radius.DEFAULT,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.tactile2,
  },
  syncAllButtonDisabled: {
    backgroundColor: Colors.outlineVariant,
  },
  syncAllButtonText: {
    ...Typography.labelMedium,
    color: '#FFFFFF',
    fontWeight: '800',
  },

  // Queue List
  queueOrderNote: {
    ...Typography.labelMicro,
    color: Colors.outline,
  },
  emptyQueueCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xl,
    gap: 6,
  },
  emptyQueueTitle: {
    ...Typography.titleSmall,
    color: Colors.onSurface,
    fontWeight: '800',
  },
  emptyQueueDesc: {
    ...Typography.bodySmall,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
    maxWidth: 280,
  },
  queueItemsList: {
    gap: Spacing.xs,
  },
  queueItemCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.sm,
    padding: 10,
    gap: 8,
  },
  queueItemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  queueIconBox: {
    width: 32,
    height: 32,
    borderRadius: Radius.xs,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  queueItemTitle: {
    ...Typography.labelMedium,
    color: Colors.onSurface,
    fontWeight: '800',
  },
  queueItemSub: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
    marginTop: 1,
  },
  queueStatusBadge: {
    backgroundColor: '#FFF8E1',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  queueStatusBadgeText: {
    ...Typography.labelMicro,
    color: '#A25700',
    fontWeight: '800',
  },
  queueEvidenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLow,
    padding: 6,
    borderRadius: Radius.xs,
    gap: 8,
  },
  queueEvidenceMeta: {
    flex: 1,
  },
  queueEvidenceTitle: {
    ...Typography.labelMicro,
    color: Colors.onSurface,
    fontWeight: '700',
  },
  queueEvidenceSub: {
    ...Typography.labelMicro,
    color: Colors.outline,
    fontSize: 10,
  },
  inspectEvidenceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.xs,
  },
  inspectEvidenceBtnText: {
    ...Typography.labelMicro,
    color: Colors.primary,
    fontWeight: '700',
  },
  queueItemFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.outlineVariant,
  },
  queueItemUuid: {
    ...Typography.labelMicro,
    color: Colors.outline,
    fontFamily: Typography.fonts.mono,
  },
  queueItemTypeBadge: {
    ...Typography.labelMicro,
    color: Colors.primary,
    fontWeight: '700',
  },

  // Utils
  flexRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  // Tabs: Pendientes / Rechazados
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: Radius.sm,
    padding: 3,
    gap: 4,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: Radius.xs,
  },
  tabButtonActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tabButtonAlert: {
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  tabButtonText: {
    ...Typography.labelSmall,
    color: Colors.onSurfaceVariant,
    fontWeight: '600',
  },
  tabButtonTextActive: {
    color: Colors.primary,
    fontWeight: '800',
  },

  // Rechazados
  cardRejectedBorder: {
    borderLeftWidth: 4,
    borderLeftColor: '#BA1A1A',
  },
  rejectedCounterPill: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  rejectedCounterText: {
    ...Typography.labelMicro,
    color: '#B91C1C',
    fontWeight: '800',
  },
  rejectedItemCard: {
    borderColor: '#FECACA',
    backgroundColor: '#FFF5F5',
  },
  rejectedIconBox: {
    backgroundColor: '#FEE2E2',
  },
  rejectedCodeBadge: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  rejectedCodeBadgeText: {
    ...Typography.labelMicro,
    color: '#B91C1C',
    fontFamily: Typography.fonts.mono,
    fontWeight: '800',
  },
  rejectedReasonBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: Radius.xs,
    padding: 8,
    marginVertical: 4,
  },
  rejectedReasonLabel: {
    ...Typography.labelMicro,
    color: '#B91C1C',
    fontWeight: '800',
    marginBottom: 2,
  },
  rejectedReasonText: {
    ...Typography.bodySmall,
    color: '#7F1D1D',
    fontSize: 12,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  discardButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.xs,
  },
  discardButtonText: {
    ...Typography.labelMicro,
    color: '#BA1A1A',
    fontWeight: '700',
  },
  correctButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radius.xs,
  },
  correctButtonText: {
    ...Typography.labelMicro,
    color: '#FFFFFF',
    fontWeight: '700',
  },

  // Modal de Corrección
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  modalCard: {
    width: '100%',
    maxWidth: 520,
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.md,
    maxHeight: '90%',
    overflow: 'hidden',
  },
  modalCardDesktop: {
    maxWidth: 600,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 4,
    borderBottomWidth: 1,
    borderBottomColor: Colors.outlineVariant,
  },
  modalTitle: {
    ...Typography.titleSmall,
    color: Colors.onSurface,
    fontWeight: '800',
  },
  modalCloseBtn: {
    padding: 4,
  },
  modalBody: {
    padding: Spacing.md,
  },
  modalSectionLabel: {
    ...Typography.labelMedium,
    color: Colors.onSurface,
    fontWeight: '800',
    marginTop: 10,
    marginBottom: 6,
  },
  inputGroup: {
    marginVertical: 6,
    gap: 4,
  },
  inputLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  inputLabel: {
    ...Typography.labelSmall,
    color: Colors.onSurface,
    fontWeight: '700',
  },
  todayButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
    backgroundColor: '#E8F5E9',
  },
  todayButtonText: {
    ...Typography.labelMicro,
    color: Colors.primary,
    fontWeight: '700',
  },
  textInput: {
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.xs,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    color: Colors.onSurface,
    backgroundColor: Colors.surfaceContainerLowest,
  },
  textArea: {
    minHeight: 64,
    textAlignVertical: 'top',
  },
  inputHelper: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
    fontSize: 11,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderTopWidth: 1,
    borderTopColor: Colors.outlineVariant,
    backgroundColor: '#F8FAFC',
  },
  cancelBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.xs,
  },
  cancelBtnText: {
    ...Typography.labelSmall,
    color: Colors.onSurfaceVariant,
    fontWeight: '700',
  },
  saveCorrectionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.xs,
  },
  saveCorrectionBtnText: {
    ...Typography.labelSmall,
    color: '#FFFFFF',
    fontWeight: '800',
  },
});
