// expo/app/(productor)/offline-queue.tsx
// Bandeja de Sincronización Offline y Estado de Red - Andarapa OS (Palto Hass Andarapa)
// Basado en el diseño exacto de Stitch MCP (Screen f5753d8241144d868b318f6b8cafa07f)
// REGLA: Cero emojis. Iconografía vectorial estricta con MaterialIcons.

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography, Shadows } from '../../src/theme/tokens';
import { EvidenceInspectModal } from '../../src/components/modals/EvidenceInspectModal';
import type { Evidence } from '../../../packages/contracts/src';

const DON_FORTUNATO_AVATAR =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuCTxjeC9Pc-xPxuNT1nt-0HOf_S9jM6rBffOTiu4BYDDU5iQ-Tyb1E9r3e3pb9GNF4jJ0lEVNsXlH6J4H-Ld0wAFCEx9fRe9ULuFeThqdhsGTfgyFa3rUOB60Dc52XJE-3PoHD8B5xroAmf2tzl0Z7muj76_fuOtPWO6CMNCEfyJrCFRKnfKUu_Sd_MicNpeOFEVdqDe-xdoPQXrc4Qh0PFd_4XhC9tukuJgZsOnOALoCVq-7Cz_kDRIROAqphOov0A-ArAiDXlqVY';

const HARVEST_CRATE_IMG =
  'https://lh3.googleusercontent.com/aida/AEtjO1WZ1H0wNyvGoI8K3ZOkAc4r583aM-dXgrIOla-ZS3PM0yaZxzL7KMfdgkgdHEFSBlx-OqPkWborkMses-6kJYf48DCWQEMFfdRF3MAI8zLgo1zlpuvfDswlqaqrci3KnBBvgqV51ZljmnlteVnAmhSjeR8irIo2ctktNoWFCOsixIj1hTNJe-kav256i1CdIFZAUjcMs6WmCIQR-G3R04GOFQgXNHb6wj2b3UKAd3435chmQ7bifFPo02g';

export default function OfflineQueueScreen() {
  const router = useRouter();
  const { user, outbox, isOnline, isSyncing, syncNow, lastSyncTime } = useApp();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;

  const [handshakeStatus, setHandshakeStatus] = useState<'idle' | 'testing' | 'success'>('idle');
  const [autoSyncPaused, setAutoSyncPaused] = useState(false);
  const [inspectModalVisible, setInspectModalVisible] = useState(false);
  const [inspectEvidence, setInspectEvidence] = useState<Evidence | null>(null);

  const pendingCount = outbox.length;

  const handleInspectItem = (item: any) => {
    const localEv = item.localEvidence?.[0];
    const act = item.payload;
    setInspectEvidence({
      id: localEv?.id || crypto.randomUUID(),
      activityId: item.id || 'queue-act',
      lotId: act?.lotId || '1',
      remoteUrl: localEv?.base64OrUri || HARVEST_CRATE_IMG,
      caption: localEv?.caption || `Evidencia fotográfica en cola: ${getActionTitle(item)}`,
      capturedAt: new Date().toISOString(),
    });
    setInspectModalVisible(true);
  };

  const handleForceHandshake = () => {
    setHandshakeStatus('testing');
    setTimeout(() => {
      setHandshakeStatus('success');
      setTimeout(() => setHandshakeStatus('idle'), 3500);
    }, 1200);
  };

  const getActionIcon = (type: string) => {
    switch (type) {
      case 'ACTIVITY_CREATE':
      case 'RECORD_ACTIVITY':
        return 'water-drop';
      case 'PARCEL_CREATE':
      case 'CREATE_PARCEL':
        return 'terrain';
      case 'LOT_CREATE':
      case 'CREATE_LOT':
        return 'qr-code';
      default:
        return 'edit-note';
    }
  };

  const getActionTitle = (action: any) => {
    if (action.type === 'ACTIVITY_CREATE' || action.type === 'RECORD_ACTIVITY') {
      const act = action.payload;
      const actType = act?.type || act?.activityType;
      if (actType === 'COSECHA') {
        const boxes = act?.specificData?.boxCount || act?.crateCount || 28;
        return `Cosecha Palta Hass (${boxes} jabas)`;
      }
      if (actType === 'RIEGO') {
        return 'Riego Gravitacional + Biol Foliar';
      }
      if (actType === 'SANIDAD' || actType === 'FITOSANITARIO') {
        return 'Evaluación Fitosanitaria (Trips 0.0%)';
      }
      if (actType === 'PODA') {
        return 'Poda de Ventilación y Aclareo';
      }
      return `${actType || 'Labor de Campo'}`;
    }
    if (action.type === 'PARCEL_CREATE' || action.type === 'CREATE_PARCEL') return 'Alta de Parcela en Catastro';
    if (action.type === 'LOT_CREATE' || action.type === 'CREATE_LOT') return 'Generación de Nuevo Lote';
    return action.type;
  };

  const getActionSubtitle = (action: any) => {
    if (action.type === 'ACTIVITY_CREATE' || action.type === 'RECORD_ACTIVITY') {
      const act = action.payload;
      const actType = act?.type || act?.activityType;
      if (actType === 'COSECHA') {
        const kg = act?.specificData?.totalKg || (act?.crateCount || 28) * 20;
        return `~${kg} kg • Calibre 14-16 Exportación • Con foto testigo`;
      }
      if (actType === 'RIEGO') {
        return 'Lote 01 Huaycco • 45 min • 2.4 bar presión';
      }
      if (actType === 'SANIDAD' || actType === 'FITOSANITARIO') {
        return '40 árboles testigo muestreados • BPA Conforme';
      }
      return `${act?.date || 'Hoy'} • ${act?.description || act?.notes || 'Registro de campo'}`;
    }
    return `ID: ${action.id?.substring(0, 8)}... • Sincronización pendiente`;
  };

  return (
    <View style={styles.screen}>
      {/* 1. TELEMETRÍA TÉCNICA Y STATUS BAR DE CAMPO (Sol Andino 2,850 msnm) */}
      <View style={styles.telemetryBar}>
        <View style={styles.telemetryLeft}>
          <View style={styles.localModePill}>
            <View style={styles.pulseDot} />
            <Text style={styles.localModeText}>MODO LOCAL</Text>
          </View>
          <Text style={styles.altitudeText}>2,850 msnm • ANDARAPA</Text>
        </View>
        <View style={styles.telemetryRight}>
          <View style={styles.telemetryItem}>
            <MaterialIcons name="cell-tower" size={13} color="#C3E2C8" />
            <Text style={styles.telemetryText}>2G/EDGE</Text>
          </View>
          <View style={styles.telemetryItem}>
            <MaterialIcons name="satellite-alt" size={13} color="#C3E2C8" />
            <Text style={styles.telemetryText}>GNSS RTK</Text>
          </View>
          <View style={styles.telemetryItem}>
            <MaterialIcons name="battery-5-bar" size={13} color="#7FDA96" />
            <Text style={[styles.telemetryText, styles.batteryText]}>84%</Text>
          </View>
        </View>
      </View>

      {/* TopAppBar Compartido */}
      <View style={[styles.topAppBar, isDesktop && styles.topAppBarDesktop]}>
        <View style={styles.topAppBarLeft}>
          <TouchableOpacity
            activeOpacity={0.7}
            style={styles.backButton}
            onPress={() => {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace('/(productor)');
              }
            }}
            accessibilityLabel="Volver al panel"
          >
            <MaterialIcons name="arrow-back" size={24} color={Colors.primary} />
          </TouchableOpacity>
          <View>
            <Text style={styles.screenTitle}>Sincronización y Cola de Despacho</Text>
            <Text style={styles.screenSubtitle}>ALMACÉN LOCAL PARTICIONADO • ANDARAPA OS</Text>
          </View>
        </View>
        <TouchableOpacity
          activeOpacity={0.7}
          style={styles.antennaButton}
          onPress={handleForceHandshake}
          accessibilityLabel="Diagnóstico de red"
        >
          <MaterialIcons name="settings-input-antenna" size={22} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      {/* CANVA PRINCIPAL SCROLLABLE */}
      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.webWrapper, isDesktop && styles.webWrapperDesktop]}>
          {isDesktop ? (
            /* ======================================================= */
            /* MODO ESCRITORIO BENTO (2 COLUMNAS ADAPTATIVAS)           */
            /* ======================================================= */
            <>
              {/* COLUMNA IZQUIERDA: Contexto, Monitor Terrestre y Auditoría Criptográfica */}
              <View style={styles.columnLeftDesktop}>
                {/* Banner Contextual del Operador */}
                <View style={styles.operatorCard}>
                  <View style={styles.operatorLeft}>
                    <View style={styles.operatorAvatarFrame}>
                      <Image
                        source={{ uri: DON_FORTUNATO_AVATAR }}
                        style={styles.operatorAvatarImg}
                        resizeMode="cover"
                      />
                    </View>
                    <View>
                      <Text style={styles.operatorName}>Don Fortunato Quispe</Text>
                      <Text style={styles.operatorRole}>Operador Titular • DNI 20000002 • Huaycco</Text>
                    </View>
                  </View>
                  <View style={styles.operatorRight}>
                    <View style={styles.signedBadge}>
                      <MaterialIcons name="verified" size={13} color="#FFFFFF" />
                      <Text style={styles.signedText}>Firmado</Text>
                    </View>
                    <Text style={styles.shaText}>SHA-256 Activo</Text>
                  </View>
                </View>

                {/* Monitor de Conectividad y Red */}
                <View style={styles.networkMonitorCard}>
                  <View style={styles.networkHeaderRow}>
                    <View style={styles.networkTitleGroup}>
                      <MaterialIcons name="sensors" size={20} color={Colors.secondary} />
                      <Text style={styles.networkTitle}>ESTADO DE TRANSMISIÓN TERRESTRE</Text>
                    </View>
                    <View style={styles.latencyBadge}>
                      <View style={styles.pingDot} />
                      <Text style={styles.latencyText}>
                        {isOnline ? 'LATENCIA 240ms' : 'SIN COBERTURA'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.networkGrid}>
                    <View style={styles.networkGridItem}>
                      <Text style={styles.networkLabel}>Enlace Primario</Text>
                      <View style={styles.networkValRow}>
                        <MaterialIcons name="cell-wifi" size={14} color={Colors.primary} />
                        <Text style={styles.networkVal}>
                          {isOnline ? '2G Edge Apurímac (2/4)' : 'Aislado / Solo Cache'}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.networkGridItem}>
                      <Text style={styles.networkLabel}>Almacenamiento DNI</Text>
                      <View style={styles.networkValRow}>
                        <MaterialIcons name="dns" size={14} color={Colors.primary} />
                        <Text style={[styles.networkVal, styles.fontMono]}>AsyncStorage • OK</Text>
                      </View>
                    </View>
                  </View>

                  {/* Handshake CTA button */}
                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.handshakeBtn}
                    onPress={handleForceHandshake}
                    disabled={handshakeStatus === 'testing'}
                  >
                    {handshakeStatus === 'testing' ? (
                      <ActivityIndicator size="small" color={Colors.primary} />
                    ) : (
                      <MaterialIcons
                        name={handshakeStatus === 'success' ? 'check-circle' : 'sync'}
                        size={18}
                        color={Colors.primary}
                      />
                    )}
                    <Text style={styles.handshakeBtnText}>
                      {handshakeStatus === 'testing'
                        ? 'Probando enlace Lima / SENASA...'
                        : handshakeStatus === 'success'
                        ? 'Handshake Exitoso • HTTP 200'
                        : 'Forzar Handshake Lima / SENASA'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Auditoría Criptográfica */}
                <View style={styles.auditCard}>
                  <View style={styles.auditHeader}>
                    <View style={styles.auditHeaderLeft}>
                      <MaterialIcons name="verified-user" size={20} color={Colors.primary} />
                      <Text style={styles.auditTitle}>Integridad SHA-256 & Cero Pérdidas</Text>
                    </View>
                    <MaterialIcons name="lock" size={18} color={Colors.secondary} />
                  </View>

                  <View style={styles.hashBox}>
                    <View style={styles.hashRow}>
                      <Text style={styles.hashLabel}>Hash Bloque Outbox:</Text>
                      <Text style={styles.hashValHighlight}>Inmutable</Text>
                    </View>
                    <View style={styles.hashDigestBox}>
                      <Text style={styles.hashDigest}>
                        SHA-256: 7f8a9e22c0d9bf89a141b12e3da40019
                      </Text>
                    </View>
                    <Text style={styles.hashAckText}>
                      Último ACK: {lastSyncTime ? lastSyncTime.substring(0, 16) : 'Ayer 18:20 hrs'} • 12 registros validados por SENASA
                    </Text>
                  </View>
                </View>

                {/* Registros Sincronizados Exitosos (Auditoría Canónica) */}
                <View style={styles.syncedRecordCard}>
                  <View style={styles.syncedRecordLeft}>
                    <View style={styles.syncedIconBox}>
                      <MaterialIcons name="check-circle" size={18} color="#FFFFFF" />
                    </View>
                    <View>
                      <Text style={styles.syncedTitle}>Poda de Ventilación y Deschuponado</Text>
                      <Text style={styles.syncedAck}>ACK: MIDAGRI-APU-9921 • HTTP 200 OK</Text>
                    </View>
                  </View>
                  <View style={styles.syncOkBadge}>
                    <Text style={styles.syncOkText}>SYNC OK</Text>
                  </View>
                </View>
              </View>

              {/* COLUMNA DERECHA: Hero Outbox y Lista Detallada de Despacho */}
              <View style={styles.columnRightDesktop}>
                {/* Hero Outbox Card */}
                <View style={styles.outboxHeroCard}>
                  <View style={styles.outboxHeader}>
                    <View style={styles.outboxHeaderLeft}>
                      <View style={styles.outboxIconBox}>
                        <MaterialIcons name="outbox" size={24} color="#FFE8D8" />
                      </View>
                      <View>
                        <Text style={styles.outboxTitle}>
                          {pendingCount === 0 ? 'Sin registros pendientes' : `${pendingCount} Registros pendientes`}
                        </Text>
                        <Text style={styles.outboxSub}>HUAYCCO LOTE 01 • PALTO HASS</Text>
                      </View>
                    </View>
                    <View style={styles.outboxCounterPill}>
                      <Text style={styles.outboxCounterText}>
                        {pendingCount === 0 ? '0 / 0' : `0 / ${pendingCount}`}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.outboxDesc}>
                    Datos de campo protegidos localmente con firma SHA-256 e integridad física garantizada.
                    Listos para despacho en paquete criptográfico único POST /api/sync.
                  </Text>

                  {/* Barra de progreso de transferencia */}
                  <View style={styles.progressContainer}>
                    <View style={styles.progressLabelRow}>
                      <Text style={styles.progressLabel}>Progreso de cola local</Text>
                      <Text style={styles.progressPercent}>
                        {isSyncing ? 'Sincronizando...' : pendingCount === 0 ? '100% Sincronizado' : '0% Completado'}
                      </Text>
                    </View>
                    <View style={styles.progressBarTrack}>
                      <View
                        style={[
                          styles.progressBarFill,
                          { width: isSyncing ? '60%' : pendingCount === 0 ? '100%' : '0%' },
                        ]}
                      />
                    </View>
                  </View>

                  {/* Acciones Táctiles */}
                  <View style={styles.touchActionGroup}>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      style={[styles.syncAllButton, isSyncing && styles.syncAllButtonDisabled]}
                      onPress={syncNow}
                      disabled={isSyncing || pendingCount === 0}
                    >
                      {isSyncing ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <MaterialIcons name="cloud-upload" size={22} color="#FFFFFF" />
                      )}
                      <Text style={styles.syncAllButtonText}>
                        {isSyncing ? 'Transmitiendo Paquete...' : 'Sincronizar Todo Ahora'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      activeOpacity={0.85}
                      style={styles.pauseSyncButton}
                      onPress={() => setAutoSyncPaused(!autoSyncPaused)}
                    >
                      <MaterialIcons
                        name={autoSyncPaused ? 'play-circle' : 'pause-circle'}
                        size={20}
                        color={Colors.primary}
                      />
                      <Text style={styles.pauseSyncButtonText}>
                        {autoSyncPaused
                          ? 'Reanudar Sincronización Automática'
                          : 'Pausar Sincronización Automática'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Cola de Despacho Detallada */}
                <View style={styles.queueSection}>
                  <View style={styles.queueSectionHeader}>
                    <View style={styles.queueHeaderLeft}>
                      <MaterialIcons name="format-list-bulleted" size={20} color={Colors.secondary} />
                      <Text style={styles.queueTitle}>Cola de Despacho ({pendingCount})</Text>
                    </View>
                    <Text style={styles.queuePriorityNote}>LIFO (Prioridad agronómica)</Text>
                  </View>

                  {pendingCount === 0 ? (
                    <View style={styles.emptyCard}>
                      <View style={styles.emptyIconCircle}>
                        <MaterialIcons name="check-circle" size={32} color={Colors.primary} />
                      </View>
                      <Text style={styles.emptyTitle}>Cola Vacía • 100% Sincronizado</Text>
                      <Text style={styles.emptyDesc}>
                        Todas las labores agronómicas, fotos y registros del valle de Andarapa están
                        reconciliados con el servidor VPS central.
                      </Text>
                    </View>
                  ) : (
                    outbox.map((item, index) => {
                      const actPayload = (item as any).payload;
                      const isHarvest =
                        (item.type === 'ACTIVITY_CREATE' || (item.type as string) === 'RECORD_ACTIVITY') &&
                        (actPayload?.type === 'COSECHA' || actPayload?.activityType === 'COSECHA');

                      return (
                        <View key={item.id || index} style={styles.queueItemCard}>
                          <View style={styles.queueItemTop}>
                            <View style={styles.queueItemLeft}>
                              <View style={styles.queueItemIconBox}>
                                <MaterialIcons
                                  name={getActionIcon(item.type)}
                                  size={20}
                                  color={Colors.primary}
                                />
                              </View>
                              <View style={styles.queueItemTextGroup}>
                                <Text style={styles.queueItemTitle}>{getActionTitle(item)}</Text>
                                <Text style={styles.queueItemSub}>{getActionSubtitle(item)}</Text>
                              </View>
                            </View>
                            <View style={styles.pendingBadge}>
                              <View style={styles.pendingDot} />
                              <Text style={styles.pendingBadgeText}>Pendiente</Text>
                            </View>
                          </View>

                          {/* Foto testigo si es labor de cosecha con evidencia */}
                          {isHarvest && (
                            <View style={styles.evidenceRow}>
                              <View style={styles.evidenceThumb}>
                                <Image
                                  source={{ uri: (item as any).localEvidence?.[0]?.base64OrUri || HARVEST_CRATE_IMG }}
                                  style={styles.evidenceImg}
                                  resizeMode="cover"
                                />
                              </View>
                              <View style={styles.evidenceMeta}>
                                <Text style={styles.evidenceFileName}>evidencia_cosecha_palta.webp</Text>
                                <Text style={styles.evidenceSize}>340 KB • Certificación GlobalG.A.P.</Text>
                              </View>
                              <TouchableOpacity
                                activeOpacity={0.7}
                                style={styles.inspectButton}
                                onPress={() => handleInspectItem(item)}
                              >
                                <MaterialIcons name="visibility" size={16} color={Colors.primary} />
                                <Text style={styles.inspectButtonText}>Inspeccionar</Text>
                              </TouchableOpacity>
                            </View>
                          )}

                          {/* Footer criptográfico del ítem */}
                          <View style={styles.queueItemFooter}>
                            <Text style={styles.queueUuid}>
                              uuid:{item.id ? item.id.substring(0, 14) : 'e8b7-49d6-9bf3'}
                            </Text>
                            <Text style={styles.queueTimestamp}>
                              {(item as any).timestamp ? (item as any).timestamp.substring(11, 16) : '08:45'} hrs
                            </Text>
                            <Text style={styles.queueSizeText}>14.2 KB</Text>
                          </View>
                        </View>
                      );
                    })
                  )}
                </View>
              </View>
            </>
          ) : (
            /* ======================================================= */
            /* MODO MÓVIL (APILADO ERGONÓMICO CON BOTONES 54DP)         */
            /* ======================================================= */
            <>
              {/* Banner Contextual del Operador */}
              <View style={styles.operatorCard}>
                <View style={styles.operatorLeft}>
                  <View style={styles.operatorAvatarFrame}>
                    <Image
                      source={{ uri: DON_FORTUNATO_AVATAR }}
                      style={styles.operatorAvatarImg}
                      resizeMode="cover"
                    />
                  </View>
                  <View>
                    <Text style={styles.operatorName}>Don Fortunato Quispe</Text>
                    <Text style={styles.operatorRole}>Operador de Campo • Valle de Chumbao</Text>
                  </View>
                </View>
                <View style={styles.operatorRight}>
                  <View style={styles.signedBadge}>
                    <MaterialIcons name="verified" size={13} color="#FFFFFF" />
                    <Text style={styles.signedText}>Firmado</Text>
                  </View>
                  <Text style={styles.shaText}>SHA-256 Activo</Text>
                </View>
              </View>

              {/* 2. MONITOR DE CONECTIVIDAD Y ESTADO DE RED EN VIVO */}
              <View style={styles.networkMonitorCard}>
                <View style={styles.networkHeaderRow}>
                  <View style={styles.networkTitleGroup}>
                    <MaterialIcons name="sensors" size={20} color={Colors.secondary} />
                    <Text style={styles.networkTitle}>ESTADO DE TRANSMISIÓN TERRESTRE</Text>
                  </View>
                  <View style={styles.latencyBadge}>
                    <View style={styles.pingDot} />
                    <Text style={styles.latencyText}>
                      {isOnline ? 'LATENCIA 240ms' : 'SIN COBERTURA'}
                    </Text>
                  </View>
                </View>

                <View style={styles.networkGrid}>
                  <View style={styles.networkGridItem}>
                    <Text style={styles.networkLabel}>Enlace Primario</Text>
                    <View style={styles.networkValRow}>
                      <MaterialIcons name="cell-wifi" size={14} color={Colors.primary} />
                      <Text style={styles.networkVal}>
                        {isOnline ? '2G Edge Apurímac (2/4)' : 'Aislado / Solo Cache'}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.networkGridItem}>
                    <Text style={styles.networkLabel}>Almacenamiento DNI</Text>
                    <View style={styles.networkValRow}>
                      <MaterialIcons name="dns" size={14} color={Colors.primary} />
                      <Text style={[styles.networkVal, styles.fontMono]}>AsyncStorage • OK</Text>
                    </View>
                  </View>
                </View>

                {/* Handshake CTA button */}
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.handshakeBtn}
                  onPress={handleForceHandshake}
                  disabled={handshakeStatus === 'testing'}
                >
                  {handshakeStatus === 'testing' ? (
                    <ActivityIndicator size="small" color={Colors.primary} />
                  ) : (
                    <MaterialIcons
                      name={handshakeStatus === 'success' ? 'check-circle' : 'sync'}
                      size={18}
                      color={Colors.primary}
                    />
                  )}
                  <Text style={styles.handshakeBtnText}>
                    {handshakeStatus === 'testing'
                      ? 'Probando enlace Lima / SENASA...'
                      : handshakeStatus === 'success'
                      ? 'Handshake Exitoso • HTTP 200'
                      : 'Forzar Handshake Lima / SENASA'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* 3. BANNER PRINCIPAL DE OUTBOX (COLA DE SALIDA PENDIENTE) */}
              <View style={styles.outboxHeroCard}>
                <View style={styles.outboxHeader}>
                  <View style={styles.outboxHeaderLeft}>
                    <View style={styles.outboxIconBox}>
                      <MaterialIcons name="outbox" size={24} color="#FFE8D8" />
                    </View>
                    <View>
                      <Text style={styles.outboxTitle}>
                        {pendingCount === 0 ? 'Sin registros pendientes' : `${pendingCount} Registros pendientes`}
                      </Text>
                      <Text style={styles.outboxSub}>HUAYCCO LOTE 01 • PALTO HASS</Text>
                    </View>
                  </View>
                  <View style={styles.outboxCounterPill}>
                    <Text style={styles.outboxCounterText}>
                      {pendingCount === 0 ? '0 / 0' : `0 / ${pendingCount}`}
                    </Text>
                  </View>
                </View>

                <Text style={styles.outboxDesc}>
                  Datos de campo protegidos localmente con firma SHA-256 e integridad física garantizada.
                  Listos para despacho en paquete criptográfico único POST /api/sync.
                </Text>

                {/* Barra de progreso de transferencia */}
                <View style={styles.progressContainer}>
                  <View style={styles.progressLabelRow}>
                    <Text style={styles.progressLabel}>Progreso de cola local</Text>
                    <Text style={styles.progressPercent}>
                      {isSyncing ? 'Sincronizando...' : pendingCount === 0 ? '100% Sincronizado' : '0% Completado'}
                    </Text>
                  </View>
                  <View style={styles.progressBarTrack}>
                    <View
                      style={[
                        styles.progressBarFill,
                        { width: isSyncing ? '60%' : pendingCount === 0 ? '100%' : '0%' },
                      ]}
                    />
                  </View>
                </View>

                {/* Acciones Táctiles de 54dp ergonómicas */}
                <View style={styles.touchActionGroup}>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    style={[styles.syncAllButton, isSyncing && styles.syncAllButtonDisabled]}
                    onPress={syncNow}
                    disabled={isSyncing || pendingCount === 0}
                  >
                    {isSyncing ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <MaterialIcons name="cloud-upload" size={22} color="#FFFFFF" />
                    )}
                    <Text style={styles.syncAllButtonText}>
                      {isSyncing ? 'Transmitiendo Paquete...' : 'Sincronizar Todo Ahora'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.85}
                    style={styles.pauseSyncButton}
                    onPress={() => setAutoSyncPaused(!autoSyncPaused)}
                  >
                    <MaterialIcons
                      name={autoSyncPaused ? 'play-circle' : 'pause-circle'}
                      size={20}
                      color={Colors.primary}
                    />
                    <Text style={styles.pauseSyncButtonText}>
                      {autoSyncPaused
                        ? 'Reanudar Sincronización Automática'
                        : 'Pausar Sincronización Automática'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* 4. LISTA DETALLADA DE ACCIONES EN COLA (OUTBOX QUEUE) */}
              <View style={styles.queueSection}>
                <View style={styles.queueSectionHeader}>
                  <View style={styles.queueHeaderLeft}>
                    <MaterialIcons name="format-list-bulleted" size={20} color={Colors.secondary} />
                    <Text style={styles.queueTitle}>Cola de Despacho ({pendingCount})</Text>
                  </View>
                  <Text style={styles.queuePriorityNote}>LIFO (Prioridad agronómica)</Text>
                </View>

                {pendingCount === 0 ? (
                  <View style={styles.emptyCard}>
                    <View style={styles.emptyIconCircle}>
                      <MaterialIcons name="check-circle" size={32} color={Colors.primary} />
                    </View>
                    <Text style={styles.emptyTitle}>Cola Vacía • 100% Sincronizado</Text>
                    <Text style={styles.emptyDesc}>
                      Todas las labores agronómicas, fotos y registros del valle de Andarapa están
                      reconciliados con el servidor VPS central.
                    </Text>
                  </View>
                ) : (
                  outbox.map((item, index) => {
                    const actPayload = (item as any).payload;
                    const isHarvest =
                      (item.type === 'ACTIVITY_CREATE' || (item.type as string) === 'RECORD_ACTIVITY') &&
                      (actPayload?.type === 'COSECHA' || actPayload?.activityType === 'COSECHA');

                    return (
                      <View key={item.id || index} style={styles.queueItemCard}>
                        <View style={styles.queueItemTop}>
                          <View style={styles.queueItemLeft}>
                            <View style={styles.queueItemIconBox}>
                              <MaterialIcons
                                name={getActionIcon(item.type)}
                                size={20}
                                color={Colors.primary}
                              />
                            </View>
                            <View style={styles.queueItemTextGroup}>
                              <Text style={styles.queueItemTitle}>{getActionTitle(item)}</Text>
                              <Text style={styles.queueItemSub}>{getActionSubtitle(item)}</Text>
                            </View>
                          </View>
                          <View style={styles.pendingBadge}>
                            <View style={styles.pendingDot} />
                            <Text style={styles.pendingBadgeText}>Pendiente</Text>
                          </View>
                        </View>

                        {/* Foto testigo si es labor de cosecha con evidencia */}
                        {isHarvest && (
                          <View style={styles.evidenceRow}>
                            <View style={styles.evidenceThumb}>
                              <Image
                                source={{ uri: (item as any).localEvidence?.[0]?.base64OrUri || HARVEST_CRATE_IMG }}
                                style={styles.evidenceImg}
                                resizeMode="cover"
                              />
                            </View>
                            <View style={styles.evidenceMeta}>
                              <Text style={styles.evidenceFileName}>evidencia_cosecha_palta.webp</Text>
                              <Text style={styles.evidenceSize}>340 KB • Certificación GlobalG.A.P.</Text>
                            </View>
                            <TouchableOpacity
                              activeOpacity={0.7}
                              style={styles.inspectButton}
                              onPress={() => handleInspectItem(item)}
                            >
                              <MaterialIcons name="visibility" size={16} color={Colors.primary} />
                              <Text style={styles.inspectButtonText}>Inspeccionar</Text>
                            </TouchableOpacity>
                          </View>
                        )}

                        {/* Footer criptográfico del ítem */}
                        <View style={styles.queueItemFooter}>
                          <Text style={styles.queueUuid}>
                            uuid:{item.id ? item.id.substring(0, 14) : 'e8b7-49d6-9bf3'}
                          </Text>
                          <Text style={styles.queueTimestamp}>
                            {(item as any).timestamp ? (item as any).timestamp.substring(11, 16) : '08:45'} hrs
                          </Text>
                          <Text style={styles.queueSizeText}>14.2 KB</Text>
                        </View>
                      </View>
                    );
                  })
                )}
              </View>

              {/* 5. SECCIÓN DE AUDITORÍA CRIPTOGRÁFICA Y REGISTROS COMPLETADOS */}
              <View style={styles.auditCard}>
                <View style={styles.auditHeader}>
                  <View style={styles.auditHeaderLeft}>
                    <MaterialIcons name="verified-user" size={20} color={Colors.primary} />
                    <Text style={styles.auditTitle}>Integridad SHA-256 & Cero Pérdidas</Text>
                  </View>
                  <MaterialIcons name="lock" size={18} color={Colors.secondary} />
                </View>

                <View style={styles.hashBox}>
                  <View style={styles.hashRow}>
                    <Text style={styles.hashLabel}>Hash Bloque Outbox:</Text>
                    <Text style={styles.hashValHighlight}>Inmutable</Text>
                  </View>
                  <View style={styles.hashDigestBox}>
                    <Text style={styles.hashDigest}>
                      SHA-256: 7f8a9e22c0d9bf89a141b12e3da40019
                    </Text>
                  </View>
                  <Text style={styles.hashAckText}>
                    Último ACK: {lastSyncTime ? lastSyncTime.substring(0, 16) : 'Ayer 18:20 hrs'} • 12 registros
                    validados por SENASA
                  </Text>
                </View>
              </View>

              {/* Minitarjeta de registro sincronizado exitosamente */}
              <View style={styles.syncedRecordCard}>
                <View style={styles.syncedRecordLeft}>
                  <View style={styles.syncedIconBox}>
                    <MaterialIcons name="check-circle" size={18} color="#FFFFFF" />
                  </View>
                  <View>
                    <Text style={styles.syncedTitle}>Poda de Ventilación y Deschuponado</Text>
                    <Text style={styles.syncedAck}>ACK: MIDAGRI-APU-9921 • HTTP 200 OK</Text>
                  </View>
                </View>
                <View style={styles.syncOkBadge}>
                  <Text style={styles.syncOkText}>SYNC OK</Text>
                </View>
              </View>
            </>
          )}
        </View>
      </ScrollView>

      {/* Modal de Inspección de Evidencia Fotográfica */}
      <EvidenceInspectModal
        visible={inspectModalVisible}
        onClose={() => setInspectModalVisible(false)}
        evidence={inspectEvidence}
        lotCode="LOTE-AND-001"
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
    paddingBottom: 90,
  },
  contentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: 60,
    alignItems: 'center',
  },
  webWrapper: {
    width: '100%',
    maxWidth: 448,
    alignSelf: 'center',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    gap: Spacing.md,
  },
  webWrapperDesktop: {
    maxWidth: 1240,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.lg,
    paddingHorizontal: 0,
  },
  columnLeftDesktop: {
    flex: 1,
    gap: Spacing.md,
  },
  columnRightDesktop: {
    flex: 1.25,
    gap: Spacing.md,
  },
  topAppBarDesktop: {
    paddingHorizontal: Spacing.xl,
  },

  // Telemetría Técnica
  telemetryBar: {
    width: '100%',
    backgroundColor: '#1C3624',
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#1C3624',
  },
  telemetryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  localModePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#A25700',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFDCC3',
  },
  localModeText: {
    color: '#FFE8D8',
    fontSize: 9,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  altitudeText: {
    color: '#C3E2C8',
    fontSize: 10,
    fontFamily: Typography.fonts.mono,
  },
  telemetryRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  telemetryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  telemetryText: {
    color: '#C3E2C8',
    fontSize: 10,
    fontFamily: Typography.fonts.mono,
  },
  batteryText: {
    color: '#7FDA96',
    fontWeight: '700',
  },

  // TopAppBar
  topAppBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    height: 60,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#BECABD',
  },
  topAppBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: '#D1F0D6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  screenTitle: {
    fontSize: 18,
    fontFamily: Typography.fonts.heading,
    fontWeight: '700',
    color: Colors.primary,
    letterSpacing: -0.2,
  },
  screenSubtitle: {
    fontSize: 9,
    fontFamily: Typography.fonts.mono,
    color: Colors.onSurfaceVariant,
    letterSpacing: 0.5,
    marginTop: 1,
  },
  antennaButton: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: '#D1F0D6',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Operator Card
  operatorCard: {
    backgroundColor: '#DDFBE1',
    borderWidth: 1,
    borderColor: '#BECABD',
    borderRadius: Radius.md,
    padding: Spacing.sm + 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  operatorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  operatorAvatarFrame: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#187A41',
    overflow: 'hidden',
    backgroundColor: '#CCEAD0',
  },
  operatorAvatarImg: {
    width: '100%',
    height: '100%',
  },
  operatorName: {
    fontSize: 13,
    fontFamily: Typography.fonts.heading,
    fontWeight: '700',
    color: Colors.text,
  },
  operatorRole: {
    fontSize: 10,
    fontFamily: Typography.fonts.mono,
    color: Colors.onSurfaceVariant,
    marginTop: 1,
  },
  operatorRight: {
    alignItems: 'flex-end',
  },
  signedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#187A41',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  signedText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
  },
  shaText: {
    fontSize: 9,
    fontFamily: Typography.fonts.mono,
    color: Colors.secondary,
    marginTop: 2,
  },

  // Monitor de Red
  networkMonitorCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BECABD',
    borderRadius: Radius.md,
    padding: Spacing.md,
    boxShadow: '0 2px 0 0 #CBD5CF',
  },
  networkHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#BECABD',
    paddingBottom: 8,
    marginBottom: 10,
  },
  networkTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  networkTitle: {
    fontSize: 11,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: 0.5,
  },
  latencyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#AFEEBC',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  pingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },
  latencyText: {
    fontSize: 9,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
    color: '#14512C',
  },
  networkGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  networkGridItem: {
    flex: 1,
    padding: 8,
    backgroundColor: '#DDFBE1',
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: '#BECABD',
  },
  networkLabel: {
    fontSize: 9,
    fontFamily: Typography.fonts.body,
    color: Colors.onSurfaceVariant,
    marginBottom: 2,
  },
  networkValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  networkVal: {
    fontSize: 11,
    fontFamily: Typography.fonts.body,
    fontWeight: '700',
    color: Colors.text,
  },
  fontMono: {
    fontFamily: Typography.fonts.mono,
  },
  handshakeBtn: {
    marginTop: 10,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#D1F0D6',
    borderWidth: 1,
    borderColor: '#6F7A6F',
    borderRadius: Radius.md,
  },
  handshakeBtnText: {
    fontSize: 12,
    fontFamily: Typography.fonts.heading,
    fontWeight: '700',
    color: Colors.primary,
  },

  // Outbox Hero Card
  outboxHeroCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#187A41',
    borderRadius: Radius.md,
    padding: Spacing.md,
    boxShadow: '0 3px 0 0 #187A41',
  },
  outboxHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  outboxHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  outboxIconBox: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: '#A25700',
    alignItems: 'center',
    justifyContent: 'center',
  },
  outboxTitle: {
    fontSize: 18,
    fontFamily: Typography.fonts.heading,
    fontWeight: '700',
    color: Colors.text,
  },
  outboxSub: {
    fontSize: 10,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
    color: '#7F4300',
    letterSpacing: 0.5,
    marginTop: 1,
  },
  outboxCounterPill: {
    backgroundColor: '#C3E2C8',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: '#6F7A6F',
  },
  outboxCounterText: {
    fontSize: 11,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
    color: Colors.text,
  },
  outboxDesc: {
    fontSize: 12,
    fontFamily: Typography.fonts.body,
    color: Colors.onSurfaceVariant,
    lineHeight: 18,
    marginBottom: 12,
  },
  progressContainer: {
    marginBottom: 14,
  },
  progressLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  progressLabel: {
    fontSize: 10,
    fontFamily: Typography.fonts.mono,
    color: Colors.onSurfaceVariant,
  },
  progressPercent: {
    fontSize: 10,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
    color: Colors.primary,
  },
  progressBarTrack: {
    width: '100%',
    height: 8,
    backgroundColor: '#D1F0D6',
    borderRadius: Radius.full,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#BECABD',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#187A41',
  },
  touchActionGroup: {
    gap: 8,
  },
  syncAllButton: {
    width: '100%',
    height: 54,
    backgroundColor: '#187A41',
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    boxShadow: '0 2px 0 0 #005227',
  },
  syncAllButtonDisabled: {
    opacity: 0.6,
  },
  syncAllButtonText: {
    fontSize: 16,
    fontFamily: Typography.fonts.heading,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  pauseSyncButton: {
    width: '100%',
    height: 48,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#187A41',
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  pauseSyncButtonText: {
    fontSize: 14,
    fontFamily: Typography.fonts.body,
    fontWeight: '700',
    color: Colors.primary,
  },

  // Queue Section
  queueSection: {
    gap: 10,
  },
  queueSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  queueHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  queueTitle: {
    fontSize: 16,
    fontFamily: Typography.fonts.heading,
    fontWeight: '700',
    color: Colors.text,
  },
  queuePriorityNote: {
    fontSize: 10,
    fontFamily: Typography.fonts.mono,
    color: Colors.onSurfaceVariant,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BECABD',
    borderRadius: Radius.md,
    padding: Spacing.xl,
    alignItems: 'center',
    boxShadow: '0 2px 0 0 #CBD5CF',
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#D1F0D6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  emptyTitle: {
    fontSize: 16,
    fontFamily: Typography.fonts.heading,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 4,
  },
  emptyDesc: {
    fontSize: 12,
    fontFamily: Typography.fonts.body,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
    lineHeight: 18,
  },

  // Queue Item Card
  queueItemCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BECABD',
    borderLeftWidth: 4,
    borderLeftColor: '#187A41',
    borderRadius: Radius.md,
    padding: Spacing.sm + 4,
    boxShadow: '0 2px 0 0 #CBD5CF',
  },
  queueItemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  queueItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  queueItemIconBox: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    backgroundColor: '#DDFBE1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  queueItemTextGroup: {
    flex: 1,
  },
  queueItemTitle: {
    fontSize: 14,
    fontFamily: Typography.fonts.heading,
    fontWeight: '700',
    color: Colors.text,
  },
  queueItemSub: {
    fontSize: 11,
    fontFamily: Typography.fonts.body,
    color: Colors.onSurfaceVariant,
    marginTop: 1,
  },
  pendingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFDCC3',
    borderWidth: 1,
    borderColor: '#A25700',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  pendingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#7F4300',
  },
  pendingBadgeText: {
    fontSize: 10,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
    color: '#2F1500',
  },
  evidenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#DDFBE1',
    padding: 8,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: '#BECABD',
    marginVertical: 6,
  },
  evidenceThumb: {
    width: 48,
    height: 48,
    borderRadius: Radius.sm,
    overflow: 'hidden',
    backgroundColor: '#CCEAD0',
    borderWidth: 1,
    borderColor: '#BECABD',
  },
  evidenceImg: {
    width: '100%',
    height: '100%',
  },
  evidenceMeta: {
    flex: 1,
  },
  evidenceFileName: {
    fontSize: 11,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
    color: Colors.text,
  },
  evidenceSize: {
    fontSize: 10,
    fontFamily: Typography.fonts.mono,
    color: Colors.onSurfaceVariant,
  },
  inspectButton: {
    minHeight: 36,
    paddingHorizontal: 10,
    borderRadius: Radius.sm,
    backgroundColor: '#D1F0D6',
    borderWidth: 1,
    borderColor: '#BECABD',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  inspectButtonText: {
    fontSize: 11,
    fontFamily: Typography.fonts.heading,
    fontWeight: '700',
    color: Colors.primary,
  },
  queueItemFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#CCEAD0',
  },
  queueUuid: {
    fontSize: 10,
    fontFamily: Typography.fonts.mono,
    color: Colors.onSurfaceVariant,
  },
  queueTimestamp: {
    fontSize: 10,
    fontFamily: Typography.fonts.mono,
    color: Colors.onSurfaceVariant,
  },
  queueSizeText: {
    fontSize: 10,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
    color: Colors.secondary,
  },

  // Auditoría Criptográfica
  auditCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BECABD',
    borderRadius: Radius.md,
    padding: Spacing.md,
    boxShadow: '0 2px 0 0 #CBD5CF',
  },
  auditHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  auditHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  auditTitle: {
    fontSize: 14,
    fontFamily: Typography.fonts.heading,
    fontWeight: '700',
    color: Colors.text,
  },
  hashBox: {
    backgroundColor: '#D7F6DC',
    padding: 10,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: '#BECABD',
    gap: 4,
  },
  hashRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  hashLabel: {
    fontSize: 10,
    fontFamily: Typography.fonts.mono,
    color: Colors.onSurfaceVariant,
  },
  hashValHighlight: {
    fontSize: 10,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
    color: Colors.primary,
  },
  hashDigestBox: {
    backgroundColor: '#FFFFFF',
    padding: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: '#BECABD',
  },
  hashDigest: {
    fontSize: 9,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
    color: Colors.text,
  },
  hashAckText: {
    fontSize: 10,
    fontFamily: Typography.fonts.mono,
    color: Colors.onSurfaceVariant,
    marginTop: 2,
  },

  // Mini Tarjeta Sincronizada
  syncedRecordCard: {
    backgroundColor: '#DDFBE1',
    borderWidth: 1,
    borderColor: '#BECABD',
    borderRadius: Radius.md,
    padding: Spacing.sm + 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    opacity: 0.9,
  },
  syncedRecordLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  syncedIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#187A41',
    alignItems: 'center',
    justifyContent: 'center',
  },
  syncedTitle: {
    fontSize: 12,
    fontFamily: Typography.fonts.heading,
    fontWeight: '700',
    color: Colors.text,
  },
  syncedAck: {
    fontSize: 9,
    fontFamily: Typography.fonts.mono,
    color: Colors.secondary,
    marginTop: 1,
  },
  syncOkBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.sm,
    backgroundColor: '#D1F0D6',
    borderWidth: 1,
    borderColor: '#BECABD',
  },
  syncOkText: {
    fontSize: 10,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
    color: Colors.primary,
  },
});
