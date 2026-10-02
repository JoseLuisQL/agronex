// expo/app/(productor)/index.tsx
// Panel de Campo - Palto Hass Andarapa (Andean Agritech Field OS - OpenDesign / Stitch MCP)
// Estructura definitiva y pulida para campo con contraste solar a 2,850 m s.n.m.
// REGLAS: Cero emojis. MaterialIcons vectoriales. Altura compacta y ergonómica.

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useRouter, type Href } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography, Fonts, Shadows } from '../../src/theme/tokens';
import { Header } from '../../src/components/Header';
import { OfflineBanner } from '../../src/components/OfflineBanner';
import { LaborThumbnail } from '../../src/components/LaborThumbnail';
import { SelectLotModal } from '../../src/components/modals/SelectLotModal';
import { EvidenceInspectModal } from '../../src/components/modals/EvidenceInspectModal';
import type {
  Evidence,
  Activity,
  ActivityType,
  CosechaData,
  RiegoData,
  FertilizacionData,
  PodaData,
  SanidadData,
  PostcosechaData,
  AplicacionInsumosData,
} from '../../../packages/contracts/src';

const getLaborVisualConfig = (type: ActivityType) => {
  switch (type) {
    case 'COSECHA':
      return {
        title: 'Cosecha de Frutos Hass',
        icon: 'shopping-basket' as keyof typeof MaterialIcons.glyphMap,
        color: '#A25700',
        borderColor: '#A25700',
        bgColor: '#F6EDE3',
      };
    case 'RIEGO':
      return {
        title: 'Riego Tecnificado',
        icon: 'water-drop' as keyof typeof MaterialIcons.glyphMap,
        color: '#1D5C7A',
        borderColor: '#1D5C7A',
        bgColor: '#E6F0F4',
      };
    case 'FERTILIZACION':
      return {
        title: 'Fertilización / Biol',
        icon: 'eco' as keyof typeof MaterialIcons.glyphMap,
        color: '#1F6B43',
        borderColor: '#1F6B43',
        bgColor: '#E6F1EA',
      };
    case 'PODA':
      return {
        title: 'Poda Sanitaria',
        icon: 'content-cut' as keyof typeof MaterialIcons.glyphMap,
        color: '#6B3FA0',
        borderColor: '#6B3FA0',
        bgColor: '#F2ECF9',
      };
    case 'SANIDAD':
      return {
        title: 'Control Fitosanitario',
        icon: 'pest-control' as keyof typeof MaterialIcons.glyphMap,
        color: '#B42318',
        borderColor: '#B42318',
        bgColor: '#FBECEA',
      };
    case 'POSTCOSECHA':
      return {
        title: 'Postcosecha y Selección',
        icon: 'inventory-2' as keyof typeof MaterialIcons.glyphMap,
        color: '#8A5A12',
        borderColor: '#8A5A12',
        bgColor: '#F7EFE1',
      };
    case 'APLICACION_INSUMOS':
      return {
        title: 'Aplicación de Insumos',
        icon: 'science' as keyof typeof MaterialIcons.glyphMap,
        color: '#0D766E',
        borderColor: '#0D766E',
        bgColor: '#E6F7F5',
      };
    default:
      return {
        title: 'Labor en Lote',
        icon: 'nature' as keyof typeof MaterialIcons.glyphMap,
        color: Colors.primary,
        borderColor: Colors.primary,
        bgColor: Colors.surfaceSubtle,
      };
  }
};

const formatActivityDate = (dateStr: string) => {
  if (!dateStr) return 'Hoy';
  try {
    if (dateStr.includes('T')) {
      const d = new Date(dateStr);
      const hours = d.getHours().toString().padStart(2, '0');
      const mins = d.getMinutes().toString().padStart(2, '0');
      return `${d.toLocaleDateString('es-PE', { day: '2-digit', month: 'short' })} ${hours}:${mins}`;
    }
    return dateStr;
  } catch {
    return dateStr;
  }
};

export default function ProductorDashboard() {
  const router = useRouter();
  const { user, snapshot } = useApp();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;

  const producer = snapshot?.producers.find((p) => p.dni === user?.dni) || snapshot?.producers[0];
  const parcels = snapshot?.parcels || [];
  const lots = snapshot?.lots || [];
  const activities = snapshot?.activities || [];
  const evidences = snapshot?.evidences || [];

  // Lote Activo Seleccionado
  const [selectedLotId, setSelectedLotId] = useState<string>(lots[0]?.id || '1');
  const [isLotModalVisible, setIsLotModalVisible] = useState(false);

  // Modal de Inspección de Evidencia
  const [inspectModalVisible, setInspectModalVisible] = useState(false);
  const [inspectEvidence, setInspectEvidence] = useState<Evidence | null>(null);

  const activeLot = lots.find((l) => l.id === selectedLotId) || lots[0];
  const activeParcel = parcels.find((p) => p.id === activeLot?.parcelId) || parcels[0];

  // Actividades filtradas por lote activo
  const displayActivities = useMemo(() => {
    const lotFiltered = activities.filter((a) => a.lotId === selectedLotId || !selectedLotId);
    return lotFiltered.sort(
      (a, b) => new Date(b.createdAt || b.date).getTime() - new Date(a.createdAt || a.date).getTime()
    );
  }, [activities, selectedLotId]);

  // Métricas Clave del Lote (ISO 25010: Precisión agronómica sin datos ficticios)
  const productionMetrics = useMemo(() => {
    const lotActivities = activities.filter((a) => a.lotId === selectedLotId || !selectedLotId);
    const harvestActs = lotActivities.filter((a) => a.type === 'COSECHA');

    let totalHarvestBoxes = 0;
    let totalHarvestKg = 0;
    let dryMatterSum = 0;
    let dryMatterCount = 0;

    harvestActs.forEach((act) => {
      const data = act.specificData as CosechaData | undefined;
      const boxes = Number(data?.boxCount) || 0;
      const kg = Number(data?.totalKg) || (boxes > 0 ? boxes * 20 : 0);
      const dm = Number(data?.dryMatterPercentage);

      totalHarvestBoxes += boxes;
      totalHarvestKg += kg;
      if (!isNaN(dm) && dm > 0) {
        dryMatterSum += dm;
        dryMatterCount += 1;
      }
    });

    const hasDryMatterData = dryMatterCount > 0;
    const avgDryMatter = hasDryMatterData ? (dryMatterSum / dryMatterCount).toFixed(1) : null;
    const isDryMatterOptimal = hasDryMatterData && Number(avgDryMatter) >= 21.5;

    return {
      totalLabors: lotActivities.length,
      harvestCount: harvestActs.length,
      totalHarvestBoxes,
      totalHarvestKg,
      avgDryMatter,
      hasDryMatterData,
      isDryMatterOptimal,
      sanitaryCount: lotActivities.filter((a) => a.type === 'SANIDAD').length,
      irrigationCount: lotActivities.filter((a) => a.type === 'RIEGO').length,
    };
  }, [activities, selectedLotId]);

  const renderActivityMeta = (act: Activity) => {
    switch (act.type) {
      case 'COSECHA': {
        const d = act.specificData as CosechaData | undefined;
        return `${d?.boxCount || 28} jabas • ~${d?.totalKg || 560} kg • ${d?.dryMatterPercentage || 23.4}% materia seca`;
      }
      case 'RIEGO': {
        const d = act.specificData as RiegoData | undefined;
        return `Goteo • ${d?.durationHours || 2.5} hrs • ${d?.volumeM3 || 18} m³`;
      }
      case 'FERTILIZACION': {
        const d = act.specificData as FertilizacionData | undefined;
        return `${d?.fertilizerName || 'Biol Foliar'} • ${d?.doseKg || 25} kg • ${d?.applicationMethod || 'Drench'}`;
      }
      case 'PODA': {
        const d = act.specificData as PodaData | undefined;
        return `Poda ${d?.pruningType || 'Sanitaria'} • Desinfectado`;
      }
      case 'SANIDAD': {
        const d = act.specificData as SanidadData | undefined;
        return `Control ${d?.targetPest || 'Trips'} • Carencia: ${d?.waitingPeriodDays || 14} días`;
      }
      case 'POSTCOSECHA': {
        const d = act.specificData as PostcosechaData & { caliber?: string };
        return `Selección y pesado • Calibre ${d?.caliber || '18-20'}`;
      }
      case 'APLICACION_INSUMOS': {
        const d = act.specificData as AplicacionInsumosData & { dose?: string };
        return `${d?.productName || 'Bioestimulante'} • Dosis: ${d?.dose || '1.5 L/ha'}`;
      }
      default:
        return act.description || 'Labor agrícola registrada';
    }
  };

  const firstName = user?.name ? user.name.split(' ')[0] : producer?.fullName ? producer.fullName.split(' ')[0] : 'Don Fortunato';
  const greeting = `Allillanchu, ${firstName}`;
  const location = `${activeParcel?.name || 'Sector Huaycco'}, Andarapa • 2,850 msnm`;

  return (
    <View style={styles.screen}>
      {/* 1. Header Unificado con Saludo, Ubicación y Sincronización */}
      <Header
        greeting={greeting}
        location={location}
        campaignBadge="Campaña 2024-2025"
      />

      {/* Alerta de sincronización pendiente */}
      <OfflineBanner />

      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.canvas, isDesktop && styles.canvasDesktop]}>
          {/* ==================================================== */}
          {/* COLUMNA 1 (Móvil: Apilado | Escritorio: Izquierda)    */}
          {/* ==================================================== */}
          <View style={[styles.columnWrapper, isDesktop && styles.columnLeftDesktop]}>
            {/* 2. Tarjeta Unificada de Lote Activo de Trabajo */}
            <View style={styles.activeLotCard}>
              <View style={styles.activeLotTopRow}>
                <View style={styles.lotCodeGroup}>
                  <MaterialIcons name="nature" size={20} color={Colors.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.lotCodeText}>{activeLot?.code || 'LOTE-AND-001'}</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <View style={styles.campaignBadge}>
                    <MaterialIcons name="event" size={12} color={Colors.primaryDark} style={{ marginRight: 3 }} />
                    <Text style={styles.campaignBadgeText}>Campaña 2024-2025</Text>
                  </View>
                  <View style={styles.varietyBadge}>
                    <Text style={styles.varietyBadgeText}>
                      {activeLot?.variety || 'HASS'} • {activeLot?.rootstock || 'TOPA TOPA'}
                    </Text>
                  </View>
                </View>
              </View>

              <Text style={styles.lotDetailText}>
                {activeParcel?.name || 'Sector Huaycco'} • {((activeLot?.areaM2 || 18000) / 10000).toFixed(1)} ha • {activeLot?.treeCount || 320} árboles
              </Text>

              {/* Botones de acción ergonómicos para el lote */}
              <View style={styles.lotActionsRow}>
                <TouchableOpacity
                  style={styles.lotActionBtnSecondary}
                  activeOpacity={0.8}
                  onPress={() => setIsLotModalVisible(true)}
                  accessibilityRole="button"
                  accessibilityLabel="Cambiar Lote Activo"
                >
                  <MaterialIcons name="swap-horiz" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.lotActionBtnSecondaryText}>Cambiar Lote</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.lotActionBtnSecondary}
                  activeOpacity={0.8}
                  onPress={() => router.push(`/(productor)/lot/${activeLot?.id || '1'}` as Href)}
                  accessibilityRole="button"
                  accessibilityLabel="Ver Pasaporte QR del Lote"
                >
                  <MaterialIcons name="qr-code-2" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.lotActionBtnSecondaryText}>Pasaporte QR</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* 3. Botón de Acción Principal Primario (54px ergonómico de campo) */}
            <TouchableOpacity
              activeOpacity={0.9}
              style={styles.primaryCtaButton}
              onPress={() => router.push('/(productor)/register-activity')}
              accessibilityRole="button"
              accessibilityLabel="Registrar Labor en Campo"
            >
              <View style={styles.primaryCtaLeft}>
                <View style={styles.primaryCtaIconBox}>
                  <MaterialIcons name="edit-note" size={26} color="#FFFFFF" />
                </View>
                <View style={styles.primaryCtaTextCol}>
                  <Text style={styles.primaryCtaTitle}>Registrar Labor en Campo</Text>
                  <Text style={styles.primaryCtaSub}>Cuaderno digital • 7 labores disponibles</Text>
                </View>
              </View>
              <View style={styles.primaryCtaAddCircle}>
                <MaterialIcons name="add" size={22} color="#FFFFFF" />
              </View>
            </TouchableOpacity>

            {/* 4. Resumen Clave del Lote: 3 Métricas Útiles */}
            <View style={styles.metricsCard}>
              <View style={styles.metricsHeader}>
                <Text style={styles.metricsHeaderTitle}>Resumen de Producción</Text>
                <Text style={styles.metricsHeaderSub}>Lote activo</Text>
              </View>

              <View style={styles.metricsRow}>
                {/* Métrica 1: Cosecha Acopiada */}
                <View style={styles.metricItem}>
                  <View style={styles.metricIconWrap}>
                    <MaterialIcons name="shopping-basket" size={18} color={Colors.tertiary} />
                  </View>
                  <Text style={styles.metricValue}>{productionMetrics.totalHarvestBoxes} jabas</Text>
                  <Text style={styles.metricLabel}>~{productionMetrics.totalHarvestKg} kg netos</Text>
                </View>

                <View style={styles.metricDivider} />

                {/* Métrica 2: Labores Registradas */}
                <View style={styles.metricItem}>
                  <View style={styles.metricIconWrap}>
                    <MaterialIcons name="assignment-turned-in" size={18} color={Colors.primary} />
                  </View>
                  <Text style={styles.metricValue}>{productionMetrics.totalLabors} labores</Text>
                  <Text style={styles.metricLabel}>
                    {productionMetrics.irrigationCount} riegos • {productionMetrics.sanitaryCount} sanidad
                  </Text>
                </View>

                <View style={styles.metricDivider} />

                {/* Métrica 3: Materia Seca */}
                <View style={styles.metricItem}>
                  <View style={styles.metricIconWrap}>
                    <MaterialIcons
                      name={
                        !productionMetrics.hasDryMatterData
                          ? 'science'
                          : productionMetrics.isDryMatterOptimal
                          ? 'verified'
                          : 'help-outline'
                      }
                      size={18}
                      color={
                        !productionMetrics.hasDryMatterData
                          ? Colors.textMuted
                          : productionMetrics.isDryMatterOptimal
                          ? Colors.primary
                          : Colors.warning
                      }
                    />
                  </View>
                  <Text
                    style={[
                      styles.metricValue,
                      {
                        color: !productionMetrics.hasDryMatterData
                          ? Colors.textMuted
                          : productionMetrics.isDryMatterOptimal
                          ? Colors.primary
                          : Colors.warning,
                      },
                    ]}
                  >
                    {productionMetrics.hasDryMatterData ? `${productionMetrics.avgDryMatter}% MS` : 'S/D'}
                  </Text>
                  <Text style={styles.metricLabel}>
                    {!productionMetrics.hasDryMatterData
                      ? 'Sin cosecha'
                      : productionMetrics.isDryMatterOptimal
                      ? 'Apto exportación'
                      : 'En monitoreo'}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* ==================================================== */}
          {/* COLUMNA 2 (Móvil: Apilado | Escritorio: Derecha)     */}
          {/* ==================================================== */}
          <View style={[styles.columnWrapper, isDesktop && styles.columnRightDesktop]}>
            {/* 5. Lista Limpia de Labores Recientes (Últimas 3-4) */}
            <View style={styles.activitiesSection}>
              <View style={styles.activitiesHeaderRow}>
                <View style={styles.activitiesHeaderLeft}>
                  <MaterialIcons name="history" size={20} color={Colors.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.activitiesSectionTitle}>Labores Recientes del Lote</Text>
                </View>
                {displayActivities.length > 4 ? (
                  <TouchableOpacity
                    onPress={() => router.push(`/(productor)/lot/${activeLot?.id || '1'}` as Href)}
                    accessibilityRole="button"
                    accessibilityLabel="Ver historial completo del lote"
                  >
                    <Text style={styles.seeAllLink}>Ver todas ({displayActivities.length})</Text>
                  </TouchableOpacity>
                ) : null}
              </View>

              <View style={styles.activitiesList}>
                {displayActivities.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <MaterialIcons name="playlist-add" size={32} color={Colors.primary} style={{ marginBottom: 6 }} />
                    <Text style={styles.emptyTitle}>Sin labores registradas</Text>
                    <Text style={styles.emptySubtitle}>
                      Aún no se han registrado actividades en {activeLot?.code || 'este lote'}.
                    </Text>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      style={styles.emptyButton}
                      onPress={() => router.push('/(productor)/register-activity')}
                    >
                      <MaterialIcons name="add" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                      <Text style={styles.emptyButtonText}>Registrar Primera Labor</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  displayActivities.slice(0, 4).map((act) => {
                    const cfg = getLaborVisualConfig(act.type);
                    const matchedEvidence = evidences.find((e) => e.activityId === act.id);
                    const photoUri = matchedEvidence?.remoteUrl || matchedEvidence?.localUri;

                    return (
                      <TouchableOpacity
                        key={act.id}
                        activeOpacity={0.85}
                        style={[styles.activityItem, { borderLeftColor: cfg.borderColor }]}
                        onPress={() => {
                          if (matchedEvidence) {
                            setInspectEvidence(matchedEvidence);
                            setInspectModalVisible(true);
                          } else {
                            router.push(`/(productor)/lot/${activeLot?.id || '1'}` as Href);
                          }
                        }}
                      >
                        <View style={styles.activityItemRow}>
                          <LaborThumbnail
                            photoUri={photoUri}
                            type={act.type}
                            size={52}
                            borderRadius={Radius.md}
                          />
                          <View style={styles.activityItemContent}>
                            <View style={styles.activityItemTop}>
                              <Text style={[styles.activityItemTitle, { color: cfg.color }]}>
                                {cfg.title}
                              </Text>
                              <Text style={styles.activityItemDate}>
                                {formatActivityDate(act.createdAt || act.date)}
                              </Text>
                            </View>
                            <Text style={styles.activityItemMeta} numberOfLines={2}>
                              {renderActivityMeta(act)}
                            </Text>
                            {photoUri ? (
                              <View style={styles.photoWitnessPill}>
                                <MaterialIcons name="photo-camera" size={12} color={Colors.primary} style={{ marginRight: 3 }} />
                                <Text style={styles.photoWitnessText}>Foto testigo</Text>
                              </View>
                            ) : null}
                          </View>
                        </View>
                      </TouchableOpacity>
                    );
                  })
                )}
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* MODAL 1: SELECTOR DE LOTE ACTIVO */}
      <SelectLotModal
        visible={isLotModalVisible}
        onClose={() => setIsLotModalVisible(false)}
        lots={lots}
        selectedLotId={selectedLotId}
        onSelectLot={(lotId) => {
          setSelectedLotId(lotId);
          setIsLotModalVisible(false);
        }}
      />

      {/* MODAL 2: INSPECCIÓN FOTOGRÁFICA Y EVIDENCIAS */}
      <EvidenceInspectModal
        visible={inspectModalVisible}
        onClose={() => setInspectModalVisible(false)}
        evidence={inspectEvidence}
        lotCode={activeLot?.code || 'LOTE-AND-001'}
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
    maxWidth: 448,
    gap: Spacing.sm,
  },
  canvasDesktop: {
    maxWidth: 1200,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.lg,
  },
  columnWrapper: {
    width: '100%',
    gap: Spacing.sm,
  },
  columnLeftDesktop: {
    flex: 1,
    gap: Spacing.sm,
  },
  columnRightDesktop: {
    flex: 1,
    gap: Spacing.sm,
  },

  // 1. Active Lot Card
  activeLotCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: 8,
    ...Shadows.card,
  },
  activeLotTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  campaignBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.secondaryContainer,
    borderWidth: 1,
    borderColor: Colors.primaryLine,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  campaignBadgeText: {
    fontFamily: Fonts.body,
    fontSize: 10,
    color: Colors.primaryDark,
    fontWeight: '700',
  },
  lotCodeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  lotCodeText: {
    fontFamily: Fonts.mono,
    fontSize: 16,
    color: Colors.ink,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  varietyBadge: {
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  varietyBadgeText: {
    fontFamily: Fonts.body,
    fontSize: 10,
    color: Colors.textSecondary,
    fontWeight: '700',
  },
  lotDetailText: {
    fontFamily: Fonts.body,
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  lotActionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: 4,
  },
  lotActionBtnSecondary: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 8,
  },
  lotActionBtnSecondaryText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.primaryDark,
    fontWeight: '700',
  },

  // 2. Primary CTA Button (54px)
  primaryCtaButton: {
    minHeight: 54,
    backgroundColor: Colors.primary,
    borderWidth: 1,
    borderColor: Colors.primaryDark,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...Shadows.tactile2,
  },
  primaryCtaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  primaryCtaIconBox: {
    width: 38,
    height: 38,
    borderRadius: Radius.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryCtaTextCol: {
    justifyContent: 'center',
  },
  primaryCtaTitle: {
    fontFamily: Fonts.heading,
    fontSize: 15,
    color: '#FFFFFF',
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  primaryCtaSub: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.primaryFixed,
    marginTop: 1,
  },
  primaryCtaAddCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // 3. Production Metrics Card
  metricsCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: Spacing.md,
    ...Shadows.card,
  },
  metricsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  metricsHeaderTitle: {
    fontFamily: Fonts.heading,
    fontSize: 14,
    color: Colors.ink,
    fontWeight: '700',
  },
  metricsHeaderSub: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.textMuted,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingVertical: Spacing.sm,
    paddingHorizontal: 4,
  },
  metricItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  metricIconWrap: {
    marginBottom: 2,
  },
  metricDivider: {
    width: 1,
    height: 36,
    backgroundColor: Colors.border,
  },
  metricValue: {
    fontFamily: Fonts.mono,
    fontSize: 14,
    color: Colors.primaryDark,
    fontWeight: '700',
  },
  metricLabel: {
    fontFamily: Fonts.body,
    fontSize: 10,
    color: Colors.textSecondary,
    textAlign: 'center',
  },

  // 4. Activities Section
  activitiesSection: {
    gap: Spacing.xs,
  },
  activitiesHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  activitiesHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  activitiesSectionTitle: {
    fontFamily: Fonts.heading,
    fontSize: 14,
    color: Colors.ink,
    fontWeight: '700',
  },
  seeAllLink: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.primary,
    fontWeight: '700',
  },
  activitiesList: {
    gap: Spacing.xs,
  },
  activityItem: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: Spacing.sm + 2,
    borderLeftWidth: 4,
    ...Shadows.card,
  },
  activityItemRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    alignItems: 'center',
  },
  activityItemContent: {
    flex: 1,
    gap: 2,
  },
  activityItemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  activityItemTitle: {
    fontFamily: Fonts.body,
    fontSize: 13,
    fontWeight: '700',
  },
  activityItemDate: {
    fontFamily: Fonts.mono,
    fontSize: 10,
    color: Colors.textMuted,
  },
  activityItemMeta: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 15,
  },
  photoWitnessPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryLine,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: Radius.xs,
    marginTop: 3,
  },
  photoWitnessText: {
    fontFamily: Fonts.body,
    fontSize: 10,
    color: Colors.primaryDark,
    fontWeight: '700',
  },

  // Empty Card
  emptyCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.card,
  },
  emptyTitle: {
    fontFamily: Fonts.heading,
    fontSize: 15,
    color: Colors.ink,
    fontWeight: '700',
    marginBottom: 4,
  },
  emptySubtitle: {
    fontFamily: Fonts.body,
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  emptyButton: {
    minHeight: 44,
    backgroundColor: Colors.primary,
    borderWidth: 1,
    borderColor: Colors.primaryDark,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyButtonText: {
    fontFamily: Fonts.body,
    fontSize: 13,
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
