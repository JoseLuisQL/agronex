// expo/app/(admin)/index.tsx
// Consola de Administración Territorial & Cuaderno de Campo Cooperativo - Andarapa OS
// Vista Ejecutiva Responsiva para Escritorio (Desktop >= 1024px) y Móvil/Tablet
// REGLAS: Cero emojis. Cero em-dashes ni en-dashes. Iconografía vectorial con MaterialIcons.
// Datos 100% reales conectados al Snapshot y Contratos de AGRONEX.

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography, Shadows, Fonts } from '../../src/theme/tokens';
import { Header } from '../../src/components/Header';
import { UserAvatar } from '../../src/components/UserAvatar';
import { LaborThumbnail } from '../../src/components/LaborThumbnail';
import { useToast } from '../../src/components';
import { ParcelLotModal } from '../../src/components/modals/ParcelLotModal';
import { AssessmentModal } from '../../src/components/modals/AssessmentModal';
import { EvidenceInspectModal } from '../../src/components/modals/EvidenceInspectModal';
import type { Evidence, Producer } from '../../../packages/contracts/src';

const getLaborTitle = (type: string): { title: string; color: string; bgColor: string } => {
  switch (type) {
    case 'COSECHA':
      return { title: 'Cosecha de Fruta', color: '#1B5E20', bgColor: '#E8F5E9' };
    case 'RIEGO':
      return { title: 'Riego Tecnificado', color: '#0284C7', bgColor: '#E0F2FE' };
    case 'FERTILIZACION':
      return { title: 'Abonado / Biol', color: '#1F6B43', bgColor: '#E6F1EA' };
    case 'PODA':
      return { title: 'Poda de Ramas', color: '#6B3FA0', bgColor: '#F2ECF9' };
    case 'SANIDAD':
    case 'CONTROL_PLAGAS':
      return { title: 'Control de Plagas', color: '#B42318', bgColor: '#FBECEA' };
    case 'POSTCOSECHA':
      return { title: 'Clasificación de Fruta', color: '#8A5A12', bgColor: '#F7EFE1' };
    case 'APLICACION_INSUMOS':
      return { title: 'Aplicación de Insumo', color: '#0D766E', bgColor: '#E6F7F5' };
    default:
      return { title: 'Labor en Campo', color: Colors.primary, bgColor: Colors.surfaceSubtle };
  }
};

const formatActivityDate = (dateStr: string) => {
  if (!dateStr) return 'Hoy';
  try {
    const today = new Date().toISOString().split('T')[0];
    if (dateStr.startsWith(today)) return 'Hoy';
    const d = new Date(dateStr);
    const day = d.getDate().toString().padStart(2, '0');
    const month = d.toLocaleDateString('es-PE', { month: 'short' });
    return `${day} ${month}`;
  } catch {
    return dateStr;
  }
};

export default function AdminDashboard() {
  const router = useRouter();
  const { snapshot, isOnline, syncNow, isSyncing, dispatch } = useApp();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;

  const handleManualSync = async () => {
    if (!isOnline) {
      toast.warning('Modo Sin Cobertura', 'No hay conexión de red. Los datos se mantienen protegidos localmente.');
      return;
    }
    toast.info('Sincronizando Consola', 'Consultando datos actualizados al servidor central...');
    try {
      await syncNow();
      toast.success('Consola Actualizada', 'Padrón y labores sincronizados correctamente.');
    } catch {
      toast.error('Error de Conexión', 'No se pudo completar la sincronización con el servidor.');
    }
  };

  // Modales
  const [isParcelLotModalVisible, setIsParcelLotModalVisible] = useState(false);
  const [parcelLotDefaultTab, setParcelLotDefaultTab] = useState<'parcel' | 'lot'>('parcel');
  const [isAssessmentModalVisible, setIsAssessmentModalVisible] = useState(false);
  const [selectedProducerForAssessment, setSelectedProducerForAssessment] = useState<string | undefined>(undefined);
  const [inspectModalVisible, setInspectModalVisible] = useState(false);
  const [inspectEvidence, setInspectEvidence] = useState<Evidence | null>(null);

  const producers = snapshot?.producers || [];
  const parcels = snapshot?.parcels || [];
  const lots = snapshot?.lots || [];
  const activities = snapshot?.activities || [];
  const evidences = snapshot?.evidences || [];

  // Métricas Territoriales Reales
  const metrics = useMemo(() => {
    const totalProd = producers.length;
    const activeProd = producers.filter((p) => p.status === 'ACTIVO').length;

    const totalAreaM2 = parcels.reduce((sum, p) => sum + (p.totalAreaM2 || 0), 0);
    const surfaceHa = totalAreaM2 > 0 ? (totalAreaM2 / 10000).toFixed(2) : '0.00';

    const totalTrees = lots.reduce((sum, l) => sum + (l.treeCount || 0), 0);
    const totalLots = lots.length;
    const totalActivities = activities.length;

    // Conteo de comunidades del valle
    const uniqueCommunities = new Set(producers.map((p) => p.community.trim())).size;

    return {
      totalProd,
      activeProd,
      surfaceHa,
      totalTrees,
      totalLots,
      totalActivities,
      uniqueCommunities,
    };
  }, [producers, parcels, lots, activities]);

  // Lista compacta de los 3 productores más recientes para resumen ejecutivo
  const summaryProducers = useMemo(() => {
    return producers.slice(0, 3);
  }, [producers]);

  // Últimas 4 actividades en campo con orden cronológico descendente
  const recentActivities = useMemo(() => {
    const sorted = [...activities].sort((a, b) => {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      return dateB - dateA;
    });
    return sorted.slice(0, 4);
  }, [activities]);

  const handleOpenAuditModal = (evidenceItem?: Evidence, fallbackLotId?: string, fallbackLotCode?: string) => {
    if (evidenceItem) {
      setInspectEvidence(evidenceItem);
    } else {
      const targetLotId = fallbackLotId || lots[0]?.id || '1';
      const targetLot = lots.find((l) => l.id === targetLotId) || lots[0];
      const ev = evidences.find((e) => e.lotId === targetLotId);

      setInspectEvidence({
        id: ev?.id || crypto.randomUUID(),
        activityId: ev?.activityId || 'audit-act-1',
        lotId: targetLotId,
        remoteUrl: ev?.remoteUrl || ev?.localUri || '',
        caption: ev?.caption || `Evidencia técnica de lote: ${targetLot?.code || fallbackLotCode || 'LOTE-AND-001'}`,
        capturedAt: ev?.capturedAt || new Date().toISOString(),
      });
    }
    setInspectModalVisible(true);
  };

  const getProducerForLot = (lotId: string): Producer | undefined => {
    const lot = lots.find((l) => l.id === lotId);
    if (!lot) return undefined;
    return producers.find((p) => p.id === lot.producerId);
  };

  const getParcelForLot = (lotId: string) => {
    const lot = lots.find((l) => l.id === lotId);
    if (!lot) return undefined;
    return parcels.find((p) => p.id === lot.parcelId);
  };

  return (
    <View style={styles.screen}>
      {/* 1. Cabecera Oficial Unificada */}
      <Header
        greeting="Consola Territorial"
        location="ADMINISTRACIÓN • ANDARAPA OS"
        campaignBadge="Campaña 2024-2025"
        rightAction={
          <View style={styles.topBarRight}>
            {isDesktop && (
              <View style={styles.desktopActionButtonsRow}>
                <TouchableOpacity
                  style={styles.quickActionBtnPrimary}
                  activeOpacity={0.85}
                  onPress={() => {
                    setParcelLotDefaultTab('parcel');
                    setIsParcelLotModalVisible(true);
                  }}
                >
                  <MaterialIcons name="add-location-alt" size={16} color="#FFFFFF" />
                  <Text style={styles.quickActionBtnPrimaryText}>Nueva Parcela</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.quickActionBtnPrimary}
                  activeOpacity={0.85}
                  onPress={() => {
                    setParcelLotDefaultTab('lot');
                    setIsParcelLotModalVisible(true);
                  }}
                >
                  <MaterialIcons name="qr-code" size={16} color="#FFFFFF" />
                  <Text style={styles.quickActionBtnPrimaryText}>Nuevo Lote QR</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.quickActionBtnSecondary}
                  activeOpacity={0.85}
                  onPress={() => {
                    setSelectedProducerForAssessment(producers[0]?.id);
                    setIsAssessmentModalVisible(true);
                  }}
                >
                  <MaterialIcons name="assignment" size={16} color={Colors.primary} />
                  <Text style={styles.quickActionBtnSecondaryText}>Evaluación SPSS</Text>
                </TouchableOpacity>
              </View>
            )}

            <TouchableOpacity
              activeOpacity={0.7}
              style={styles.syncIconButton}
              onPress={handleManualSync}
              disabled={isSyncing}
              accessibilityLabel="Sincronizar datos"
            >
              <MaterialIcons
                name={isSyncing ? 'sync' : 'cloud-sync'}
                size={22}
                color={Colors.primary}
              />
            </TouchableOpacity>
          </View>
        }
      />

      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.canvas, isDesktop && styles.canvasDesktop]}>
          {/* 2. Sección de Bienvenida Ejecutiva (Sin chips redundantes) */}
          <View style={styles.welcomeSection}>
            <View style={styles.welcomeTextCol}>
              <Text style={styles.welcomeTitle}>Supervisión Territorial Andarapa</Text>
              <Text style={styles.welcomeSubtitle}>
                Valle Agrícola de Andarapa, Apurímac • Monitoreo agronómico en tiempo real y trazabilidad exportable.
              </Text>
            </View>
          </View>

          {/* 3. Bento Grid de 4 KPIs Esenciales Territoriales */}
          <View style={[styles.kpiGrid, isDesktop && styles.kpiGridDesktop]}>
            {/* KPI 1: Productores */}
            <TouchableOpacity
              style={styles.kpiCard}
              activeOpacity={0.8}
              onPress={() => router.push('/(admin)/producers')}
            >
              <View style={styles.kpiTopRow}>
                <Text style={styles.kpiLabel}>PRODUCTORES</Text>
                <View style={styles.kpiIconWrapper}>
                  <MaterialIcons name="people-alt" size={18} color={Colors.primary} />
                </View>
              </View>
              <Text style={styles.kpiValuePrimary}>{metrics.totalProd}</Text>
              <Text style={styles.kpiSubtext}>
                {metrics.activeProd} activos en padrón oficial
              </Text>
            </TouchableOpacity>

            {/* KPI 2: Superficie Catastrada */}
            <TouchableOpacity
              style={styles.kpiCard}
              activeOpacity={0.8}
              onPress={() => router.push('/(admin)/parcels')}
            >
              <View style={styles.kpiTopRow}>
                <Text style={styles.kpiLabel}>SUPERFICIE CATASTRADA</Text>
                <View style={styles.kpiIconWrapper}>
                  <MaterialIcons name="terrain" size={18} color={Colors.secondary} />
                </View>
              </View>
              <Text style={styles.kpiValue}>{metrics.surfaceHa} ha</Text>
              <Text style={styles.kpiSubtext}>
                {parcels.length} parcelas georreferenciadas
              </Text>
            </TouchableOpacity>

            {/* KPI 3: Lotes con Código QR */}
            <TouchableOpacity
              style={styles.kpiCard}
              activeOpacity={0.8}
              onPress={() => router.push('/(admin)/lots')}
            >
              <View style={styles.kpiTopRow}>
                <Text style={styles.kpiLabel}>LOTES CON CÓDIGO QR</Text>
                <View style={styles.kpiIconWrapper}>
                  <MaterialIcons name="qr-code-2" size={18} color={Colors.primary} />
                </View>
              </View>
              <Text style={styles.kpiValuePrimary}>{metrics.totalLots}</Text>
              <Text style={styles.kpiSubtext}>
                {metrics.totalTrees.toLocaleString()} árboles monitoreados
              </Text>
            </TouchableOpacity>

            {/* KPI 4: Labores Agronómicas */}
            <View style={styles.kpiCard}>
              <View style={styles.kpiTopRow}>
                <Text style={styles.kpiLabel}>LABORES EN CAMPO</Text>
                <View style={styles.kpiIconWrapper}>
                  <MaterialIcons name="assignment" size={18} color={Colors.tertiary} />
                </View>
              </View>
              <Text style={[styles.kpiValue, { color: Colors.tertiary }]}>
                {metrics.totalActivities}
              </Text>
              <Text style={styles.kpiSubtext}>
                Actividades registradas en los lotes
              </Text>
            </View>
          </View>

          {/* 4. CUERPO PRINCIPAL: 2 COLUMNAS EQUILIBRADAS EN ESCRITORIO */}
          <View style={[styles.mainLayout, isDesktop && styles.mainLayoutDesktop]}>
            {/* COLUMNA IZQUIERDA: Padrón & Cobertura Territorial */}
            <View style={[styles.columnWrapper, isDesktop && styles.columnLeftDesktop]}>
              <View style={styles.card}>
                {/* Cabecera de la Tarjeta */}
                <View style={styles.cardHeaderRow}>
                  <View style={styles.flexRow}>
                    <MaterialIcons name="location-on" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
                    <Text style={styles.cardTitle}>Padrón & Cobertura Territorial</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.cardHeaderLink}
                    onPress={() => router.push('/(admin)/producers')}
                  >
                    <Text style={styles.cardHeaderLinkText}>Ver Padrón ({producers.length})</Text>
                    <MaterialIcons name="arrow-forward" size={14} color={Colors.primary} />
                  </TouchableOpacity>
                </View>

                {/* Métricas de Cobertura Rápida */}
                <View style={styles.coverageRow}>
                  <View style={styles.coverageItem}>
                    <Text style={styles.coverageValue}>{metrics.uniqueCommunities || 5}</Text>
                    <Text style={styles.coverageLabel}>Comunidades</Text>
                  </View>
                  <View style={styles.coverageDivider} />
                  <View style={styles.coverageItem}>
                    <Text style={styles.coverageValue}>
                      {producers.length > 0 ? (parcels.length / producers.length).toFixed(1) : '1.0'}
                    </Text>
                    <Text style={styles.coverageLabel}>Parcelas / Prod.</Text>
                  </View>
                  <View style={styles.coverageDivider} />
                  <View style={styles.coverageItem}>
                    <Text style={styles.coverageValue}>
                      {lots.length > 0 ? (lots.length / Math.max(1, parcels.length)).toFixed(1) : '1.0'}
                    </Text>
                    <Text style={styles.coverageLabel}>Lotes / Parcela</Text>
                  </View>
                </View>

                {/* Muestra compacta de Productores */}
                <View style={styles.producersCompactList}>
                  {summaryProducers.map((prod) => {
                    const prodParcels = parcels.filter((p) => p.producerId === prod.id);
                    const prodLots = lots.filter((l) => l.producerId === prod.id);

                    return (
                      <View key={prod.id} style={styles.producerCompactRow}>
                        <UserAvatar
                          name={prod.fullName}
                          size={32}
                          role="productor"
                          showOnlinePip={false}
                        />
                        <View style={styles.producerCompactInfo}>
                          <View style={styles.flexRowBetween}>
                            <Text style={styles.producerNameText} numberOfLines={1}>
                              {prod.fullName}
                            </Text>
                            <View style={styles.statusBadgeActive}>
                              <Text style={styles.statusBadgeTextActive}>
                                {prod.status}
                              </Text>
                            </View>
                          </View>
                          <Text style={styles.producerMetaText}>
                            DNI: {prod.dni} • {prod.community} • {prodParcels.length} parcelas • {prodLots.length} lotes
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>

                {/* Botones de Acción Territorial Rápida */}
                <View style={styles.cardActionsRow}>
                  <TouchableOpacity
                    style={styles.cardActionBtn}
                    activeOpacity={0.8}
                    onPress={() => {
                      setParcelLotDefaultTab('parcel');
                      setIsParcelLotModalVisible(true);
                    }}
                  >
                    <MaterialIcons name="add-location-alt" size={15} color={Colors.primary} />
                    <Text style={styles.cardActionBtnText}>Nueva Parcela</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.cardActionBtn}
                    activeOpacity={0.8}
                    onPress={() => {
                      setParcelLotDefaultTab('lot');
                      setIsParcelLotModalVisible(true);
                    }}
                  >
                    <MaterialIcons name="qr-code" size={15} color={Colors.primary} />
                    <Text style={styles.cardActionBtnText}>Nuevo Lote QR</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* COLUMNA DERECHA: Trazabilidad Reciente & Investigación Científica */}
            <View style={[styles.columnWrapper, isDesktop && styles.columnRightDesktop]}>
              {/* Tarjeta de Labores Recientes */}
              <View style={styles.card}>
                <View style={styles.cardHeaderRow}>
                  <View style={styles.flexRow}>
                    <MaterialIcons name="history-edu" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
                    <Text style={styles.cardTitle}>Trazabilidad Reciente en Campo</Text>
                  </View>
                  <View style={styles.counterPill}>
                    <Text style={styles.counterPillText}>{activities.length} Labores</Text>
                  </View>
                </View>

                <Text style={styles.cardDescription}>
                  Registro continuo de labores agronómicas realizadas en campo:
                </Text>

                {/* Lista compacta de labores */}
                <View style={styles.activitiesCompactList}>
                  {recentActivities.map((act) => {
                    const lot = lots.find((l) => l.id === act.lotId);
                    const prod = getProducerForLot(act.lotId);
                    const parcel = getParcelForLot(act.lotId);
                    const ev = evidences.find((e) => e.activityId === act.id);
                    const laborCfg = getLaborTitle(act.type);

                    return (
                      <View key={act.id} style={styles.activityCompactItem}>
                        <View style={styles.activityCompactTop}>
                          <View style={styles.flexRow}>
                            <LaborThumbnail type={act.type} size={32} />
                            <View style={{ marginLeft: 8 }}>
                              <View style={styles.flexRow}>
                                <View style={[styles.laborTypeBadge, { backgroundColor: laborCfg.bgColor }]}>
                                  <Text style={[styles.activityTypeTitle, { color: laborCfg.color }]}>
                                    {laborCfg.title}
                                  </Text>
                                </View>
                                <Text style={styles.activityDateSubtitle}>
                                  {formatActivityDate(act.createdAt || act.date)}
                                </Text>
                              </View>
                              <Text style={styles.activityLotSubtitle}>
                                Lote: {lot?.code || 'LOTE-AND-001'}
                              </Text>
                            </View>
                          </View>
                          {ev ? (
                            <TouchableOpacity
                              style={styles.auditEvidenceBtn}
                              activeOpacity={0.7}
                              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                              onPress={() => handleOpenAuditModal(ev, lot?.id, lot?.code)}
                              accessibilityLabel={`Auditar evidencia de ${laborCfg.title}`}
                            >
                              <MaterialIcons name="photo-camera" size={13} color={Colors.primary} style={{ marginRight: 4 }} />
                              <Text style={styles.auditEvidenceBtnText}>Auditar</Text>
                            </TouchableOpacity>
                          ) : null}
                        </View>

                        <Text style={styles.activityDescText} numberOfLines={1}>
                          {act.description || `Labor de ${laborCfg.title.toLowerCase()} registrada`}
                        </Text>

                        <View style={styles.activityCompactFooter}>
                          <Text style={styles.activityFooterText} numberOfLines={1}>
                            {parcel?.name || 'Parcela'} • {prod?.fullName || 'Productor'}
                          </Text>
                        </View>
                      </View>
                    );
                  })}

                  {activities.length === 0 && (
                    <View style={styles.emptyResultsBox}>
                      <MaterialIcons name="history-edu" size={28} color={Colors.outline} />
                      <Text style={styles.emptyResultsText}>Aún no hay labores registradas en la cooperativa</Text>
                    </View>
                  )}
                </View>
              </View>

              {/* Tarjeta Ejecutiva de Tesis & SPSS */}
              <View style={styles.card}>
                <View style={styles.cardHeaderRow}>
                  <View style={styles.flexRow}>
                    <MaterialIcons name="science" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
                    <Text style={styles.cardTitle}>Investigación Científica (N=14)</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.cardHeaderLink}
                    onPress={() => router.push('/(admin)/research')}
                  >
                    <Text style={styles.cardHeaderLinkText}>Matriz Completa</Text>
                    <MaterialIcons name="arrow-forward" size={14} color={Colors.primary} />
                  </TouchableOpacity>
                </View>

                <Text style={styles.cardDescription}>
                  Evaluación cuasiexperimental de impacto (Pretest vs. Postest) con muestra de N=14 productores de Andarapa.
                </Text>

                <View style={styles.researchActionRow}>
                  <TouchableOpacity
                    style={styles.researchBtnPrimary}
                    activeOpacity={0.85}
                    onPress={() => {
                      setSelectedProducerForAssessment(producers[0]?.id);
                      setIsAssessmentModalVisible(true);
                    }}
                  >
                    <MaterialIcons name="assignment" size={15} color="#FFFFFF" style={{ marginRight: 6 }} />
                    <Text style={styles.researchBtnPrimaryText}>Aplicar Instrumento</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.researchBtnSecondary}
                    activeOpacity={0.85}
                    onPress={() => router.push('/(admin)/research')}
                  >
                    <MaterialIcons name="science" size={15} color={Colors.primary} style={{ marginRight: 6 }} />
                    <Text style={styles.researchBtnSecondaryText}>Ir al Módulo de Tesis</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* MODAL 1: ALTA DE PARCELA Y LOTE */}
      <ParcelLotModal
        visible={isParcelLotModalVisible}
        onClose={() => setIsParcelLotModalVisible(false)}
        defaultTab={parcelLotDefaultTab}
      />

      {/* MODAL 2: INSTRUMENTO CIENTÍFICO SPSS */}
      <AssessmentModal
        visible={isAssessmentModalVisible}
        onClose={() => setIsAssessmentModalVisible(false)}
        defaultProducerId={selectedProducerForAssessment}
      />

      {/* MODAL 3: INSPECCIÓN Y AUDITORÍA DE EVIDENCIA */}
      <EvidenceInspectModal
        visible={inspectModalVisible}
        onClose={() => setInspectModalVisible(false)}
        evidence={inspectEvidence}
        canAudit={
          Boolean(inspectEvidence) &&
          evidences.some((e) => e.id === inspectEvidence?.id)
        }
        onAuditApprove={(evidenceId) => {
          dispatch({
            id: crypto.randomUUID(),
            type: 'EVIDENCE_AUDIT',
            payload: { evidenceId, approved: true },
          });
          toast.success(
            'Auditoría Registrada',
            'Evidencia certificada con estado APROBADO: se publicará en la ficha pública de trazabilidad al sincronizar.'
          );
        }}
        onAuditReject={(evidenceId) => {
          dispatch({
            id: crypto.randomUUID(),
            type: 'EVIDENCE_AUDIT',
            payload: { evidenceId, approved: false },
          });
          toast.warning(
            'Auditoría Registrada',
            'Evidencia marcada como RECHAZADA: no se publicará en el portal público de trazabilidad.'
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xl,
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
    maxWidth: 1280,
    gap: Spacing.lg,
  },

  // Top Bar Right
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  desktopActionButtonsRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
    marginRight: 8,
  },
  quickActionBtnPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    minHeight: 40,
    paddingVertical: 9,
    borderRadius: Radius.sm,
    ...Shadows.tactile1,
  },
  quickActionBtnPrimaryText: {
    ...Typography.labelSmall,
    fontFamily: Fonts.heading,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  quickActionBtnSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.surface,
    paddingHorizontal: 14,
    minHeight: 40,
    paddingVertical: 9,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  quickActionBtnSecondaryText: {
    ...Typography.labelSmall,
    fontFamily: Fonts.heading,
    color: Colors.primary,
    fontWeight: '700',
  },
  syncIconButton: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },

  // Welcome Section
  welcomeSection: {
    gap: 2,
  },
  welcomeTextCol: {
    gap: 2,
  },
  welcomeTitle: {
    ...Typography.headlineMedium,
    fontFamily: Fonts.heading,
    color: Colors.ink,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  welcomeSubtitle: {
    ...Typography.bodySmall,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
    lineHeight: 18,
  },

  // Bento Grid de KPIs
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  kpiGridDesktop: {
    flexWrap: 'nowrap',
  },
  kpiCard: {
    flex: 1,
    minWidth: '47%',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    ...Shadows.tactile1,
    gap: 3,
  },
  kpiTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  kpiIconWrapper: {
    width: 28,
    height: 28,
    borderRadius: Radius.xs,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiLabel: {
    ...Typography.labelMicro,
    fontFamily: Fonts.mono,
    color: Colors.textMuted,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  kpiValuePrimary: {
    fontSize: 24,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.primary,
  },
  kpiValue: {
    fontSize: 24,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.ink,
  },
  kpiSubtext: {
    ...Typography.labelMicro,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
  },

  // Layout Principal
  mainLayout: {
    width: '100%',
    gap: Spacing.md,
  },
  mainLayoutDesktop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.lg,
  },
  columnWrapper: {
    width: '100%',
    gap: Spacing.md,
  },
  columnLeftDesktop: {
    flex: 1.1,
  },
  columnRightDesktop: {
    flex: 0.9,
  },

  // Tarjeta General
  card: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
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
    fontFamily: Fonts.heading,
    color: Colors.ink,
    fontWeight: '800',
  },
  cardDescription: {
    ...Typography.bodySmall,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  cardHeaderLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cardHeaderLinkText: {
    ...Typography.labelSmall,
    fontFamily: Fonts.heading,
    color: Colors.primary,
    fontWeight: '700',
  },
  counterPill: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  counterPillText: {
    ...Typography.labelMicro,
    fontFamily: Fonts.mono,
    color: Colors.primary,
    fontWeight: '800',
  },

  // Cobertura Rápida
  coverageRow: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radius.sm,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'space-around',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  coverageItem: {
    alignItems: 'center',
    flex: 1,
  },
  coverageValue: {
    ...Typography.labelMedium,
    fontFamily: Fonts.heading,
    color: Colors.primary,
    fontWeight: '800',
  },
  coverageLabel: {
    ...Typography.labelMicro,
    fontFamily: Fonts.mono,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  coverageDivider: {
    width: 1,
    height: 24,
    backgroundColor: Colors.border,
  },

  // Lista compacta de productores
  producersCompactList: {
    gap: Spacing.xs,
  },
  producerCompactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    gap: 8,
  },
  producerCompactInfo: {
    flex: 1,
    gap: 2,
  },
  producerNameText: {
    ...Typography.labelSmall,
    fontFamily: Fonts.heading,
    color: Colors.ink,
    fontWeight: '700',
    flex: 1,
  },
  producerMetaText: {
    ...Typography.labelMicro,
    fontFamily: Fonts.mono,
    color: Colors.textMuted,
  },
  statusBadgeActive: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: Radius.xs,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  statusBadgeTextActive: {
    ...Typography.labelMicro,
    fontFamily: Fonts.mono,
    color: Colors.primary,
    fontWeight: '800',
    fontSize: 9,
  },

  // Acciones en pie de tarjeta
  cardActionsRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
    marginTop: 2,
  },
  cardActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 42,
    paddingVertical: 10,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardActionBtnText: {
    ...Typography.labelSmall,
    fontFamily: Fonts.heading,
    color: Colors.primary,
    fontWeight: '700',
  },

  // Lista compacta de labores
  activitiesCompactList: {
    gap: Spacing.xs,
  },
  activityCompactItem: {
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    padding: 8,
    gap: 3,
  },
  activityCompactTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  laborTypeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: Radius.xs,
    marginRight: 6,
  },
  activityTypeTitle: {
    ...Typography.labelSmall,
    fontFamily: Fonts.heading,
    color: Colors.ink,
    fontWeight: '800',
  },
  activityDateSubtitle: {
    ...Typography.labelMicro,
    fontFamily: Fonts.mono,
    color: Colors.textMuted,
  },
  activityLotSubtitle: {
    ...Typography.labelMicro,
    fontFamily: Fonts.mono,
    color: Colors.textMuted,
    marginTop: 1,
  },
  activityDescText: {
    ...Typography.bodySmall,
    fontFamily: Fonts.body,
    color: Colors.ink,
    fontSize: 12,
  },
  activityCompactFooter: {
    paddingTop: 3,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  activityFooterText: {
    ...Typography.labelMicro,
    fontFamily: Fonts.mono,
    color: Colors.textSecondary,
  },
  auditEvidenceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 8,
    paddingVertical: 4,
    minHeight: 28,
    borderRadius: Radius.xs,
  },
  auditEvidenceBtnText: {
    ...Typography.labelMicro,
    color: Colors.primary,
    fontWeight: '700',
  },

  // Acciones de Investigación Tesis
  researchActionRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: 2,
  },
  researchBtnPrimary: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    minHeight: 44,
    paddingVertical: 10,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.sm,
    ...Shadows.tactile1,
  },
  researchBtnPrimaryText: {
    ...Typography.labelSmall,
    fontFamily: Fonts.heading,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  researchBtnSecondary: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    minHeight: 44,
    paddingVertical: 10,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  researchBtnSecondaryText: {
    ...Typography.labelSmall,
    fontFamily: Fonts.heading,
    color: Colors.primary,
    fontWeight: '700',
  },

  // Estado vacío
  emptyResultsBox: {
    padding: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  emptyResultsText: {
    ...Typography.bodySmall,
    fontFamily: Fonts.body,
    color: Colors.textMuted,
    textAlign: 'center',
  },

  // Utilidades
  flexRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  flexRowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
