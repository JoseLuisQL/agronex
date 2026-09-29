// expo/app/(productor)/index.tsx
// Panel de Campo - Palto Hass Andarapa (Andean Agritech Field OS)
// Estructura definitiva y simplificada según Auditoría ISO 25010
// REGLAS: Cero emojis. MaterialIcons vectoriales. Altura compacta (<=1.5 pantallas).

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  useWindowDimensions,
} from 'react-native';
import { useRouter, type Href } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography, Shadows } from '../../src/theme/tokens';
import { Header } from '../../src/components/Header';
import { OfflineBanner } from '../../src/components/OfflineBanner';
import { LaborThumbnail } from '../../src/components/LaborThumbnail';
import { UserAvatar } from '../../src/components/UserAvatar';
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
import { asCosechaDataLike } from '../../../packages/contracts/src';

const getLaborVisualConfig = (type: ActivityType) => {
  switch (type) {
    case 'COSECHA':
      return {
        title: 'Cosecha de Frutos Hass',
        icon: 'shopping-basket' as keyof typeof MaterialIcons.glyphMap,
        color: Colors.secondary,
        borderColor: Colors.secondary,
        bgColor: Colors.secondaryContainer,
      };
    case 'RIEGO':
      return {
        title: 'Riego por Goteo',
        icon: 'water-drop' as keyof typeof MaterialIcons.glyphMap,
        color: Colors.primary,
        borderColor: Colors.primary,
        bgColor: Colors.surfaceContainerLowest,
      };
    case 'FERTILIZACION':
      return {
        title: 'Fertilización y Nutrición',
        icon: 'eco' as keyof typeof MaterialIcons.glyphMap,
        color: '#187A41',
        borderColor: '#187A41',
        bgColor: '#E8F5E9',
      };
    case 'PODA':
      return {
        title: 'Poda Sanitaria',
        icon: 'content-cut' as keyof typeof MaterialIcons.glyphMap,
        color: '#556B2F',
        borderColor: '#556B2F',
        bgColor: '#F1F8E9',
      };
    case 'SANIDAD':
      return {
        title: 'Control Fitosanitario',
        icon: 'pest-control' as keyof typeof MaterialIcons.glyphMap,
        color: Colors.tertiary,
        borderColor: Colors.tertiary,
        bgColor: '#FFF3E0',
      };
    case 'POSTCOSECHA':
      return {
        title: 'Postcosecha y Selección',
        icon: 'inventory-2' as keyof typeof MaterialIcons.glyphMap,
        color: '#2B6CB0',
        borderColor: '#2B6CB0',
        bgColor: '#EBF8FF',
      };
    case 'APLICACION_INSUMOS':
      return {
        title: 'Aplicación de Insumos',
        icon: 'science' as keyof typeof MaterialIcons.glyphMap,
        color: '#6B46C1',
        borderColor: '#6B46C1',
        bgColor: '#FAF5FF',
      };
    default:
      return {
        title: 'Labor en Lote',
        icon: 'nature' as keyof typeof MaterialIcons.glyphMap,
        color: Colors.primary,
        borderColor: Colors.primary,
        bgColor: Colors.surfaceContainerLow,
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
        // El esquema canonico de postcosecha no registra calibre: campo visual heredado
        const d = act.specificData as PostcosechaData & { caliber?: string };
        return `Selección y pesado • Calibre ${d?.caliber || '18-20'}`;
      }
      case 'APLICACION_INSUMOS': {
        // El esquema canonico usa doseTotal; dose es formato visual heredado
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
      {/* 1. Header Unificado con Saludo, Ubicación y Sincronización (Sin Redundancias) */}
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
                    <MaterialIcons name="event" size={12} color={Colors.primary} style={{ marginRight: 3 }} />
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

            {/* 4. Botón de Acción Principal Primario (56px, thumb-friendly) */}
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

            {/* 5. Resumen Clave del Lote: 3 Métricas Útiles */}
            <View style={styles.metricsCard}>
              <View style={styles.metricsHeader}>
                <Text style={styles.metricsHeaderTitle}>Resumen de Producción</Text>
                <Text style={styles.metricsHeaderSub}>Lote activo</Text>
              </View>

              <View style={styles.metricsRow}>
                {/* Métrica 1: Cosecha Acopiada */}
                <View style={styles.metricItem}>
                  <View style={styles.metricIconWrap}>
                    <MaterialIcons name="shopping-basket" size={18} color={Colors.secondary} />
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
                          ? Colors.outline
                          : productionMetrics.isDryMatterOptimal
                          ? '#187A41'
                          : Colors.tertiary
                      }
                    />
                  </View>
                  <Text
                    style={[
                      styles.metricValue,
                      {
                        color: !productionMetrics.hasDryMatterData
                          ? Colors.outline
                          : productionMetrics.isDryMatterOptimal
                          ? '#187A41'
                          : Colors.tertiary,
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
            {/* 6. Lista Limpia de Labores Recientes (Últimas 3-4) */}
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
                            borderRadius={Radius.sm}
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
    backgroundColor: Colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: 8,
    ...Shadows.tactile1,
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
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  campaignBadgeText: {
    ...Typography.labelMicro,
    color: Colors.primary,
    fontWeight: '700',
  },
  lotCodeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  lotCodeText: {
    ...Typography.titleMedium,
    color: Colors.onSurface,
    fontWeight: '800',
  },
  varietyBadge: {
    backgroundColor: Colors.primaryFixedDim,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  varietyBadgeText: {
    ...Typography.labelMicro,
    color: Colors.primary,
    fontWeight: '800',
  },
  lotDetailText: {
    ...Typography.bodySmall,
    color: Colors.onSurfaceVariant,
    fontWeight: '500',
  },
  lotActionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: 2,
  },
  lotActionBtnSecondary: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.DEFAULT,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 8,
  },
  lotActionBtnSecondaryText: {
    ...Typography.labelSmall,
    color: Colors.primary,
    fontWeight: '700',
  },

  // 3. Primary CTA Button (56px)
  primaryCtaButton: {
    minHeight: 56,
    backgroundColor: Colors.primary,
    borderRadius: Radius.lg,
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
    borderRadius: Radius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryCtaTextCol: {
    justifyContent: 'center',
  },
  primaryCtaTitle: {
    ...Typography.titleSmall,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  primaryCtaSub: {
    ...Typography.labelMicro,
    color: Colors.primaryFixed,
    marginTop: 1,
  },
  primaryCtaAddCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // 4. Production Metrics Card
  metricsCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    ...Shadows.tactile1,
  },
  metricsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  metricsHeaderTitle: {
    ...Typography.titleSmall,
    color: Colors.onSurface,
    fontWeight: '800',
  },
  metricsHeaderSub: {
    ...Typography.labelMicro,
    color: Colors.outline,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radius.DEFAULT,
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
    backgroundColor: Colors.outlineVariant,
  },
  metricValue: {
    ...Typography.titleSmall,
    color: Colors.primary,
    fontWeight: '800',
  },
  metricLabel: {
    fontSize: 10,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
  },

  // 5. Activities Section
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
    ...Typography.titleSmall,
    color: Colors.onSurface,
    fontWeight: '800',
  },
  seeAllLink: {
    ...Typography.labelSmall,
    color: Colors.primary,
    fontWeight: '700',
  },
  activitiesList: {
    gap: Spacing.xs,
  },
  activityItem: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    borderLeftWidth: 4,
    ...Shadows.tactile1,
  },
  activityItemRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    alignItems: 'center',
  },
  activityThumbBox: {
    width: 52,
    height: 52,
    borderRadius: Radius.sm,
    overflow: 'hidden',
    backgroundColor: Colors.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityThumb: {
    width: '100%',
    height: '100%',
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
    ...Typography.labelMedium,
    fontWeight: '800',
  },
  activityItemDate: {
    ...Typography.labelMicro,
    color: Colors.outline,
  },
  activityItemMeta: {
    ...Typography.bodySmall,
    color: Colors.onSurfaceVariant,
    fontSize: 11,
    lineHeight: 15,
  },
  photoWitnessPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: Colors.surfaceContainerLow,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radius.xs,
    marginTop: 2,
  },
  photoWitnessText: {
    ...Typography.labelMicro,
    color: Colors.primary,
    fontSize: 10,
    fontWeight: '600',
  },

  // Empty Card
  emptyCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.tactile1,
  },
  emptyTitle: {
    ...Typography.titleSmall,
    color: Colors.onSurface,
    fontWeight: '800',
    marginBottom: 4,
  },
  emptySubtitle: {
    ...Typography.bodySmall,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  emptyButton: {
    minHeight: 44,
    backgroundColor: Colors.primary,
    borderRadius: Radius.DEFAULT,
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyButtonText: {
    ...Typography.labelSmall,
    color: '#FFFFFF',
    fontWeight: '800',
  },
});
