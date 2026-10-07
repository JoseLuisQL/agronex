// expo/app/(productor)/index.tsx
// Panel de Campo para el Productor - AGRONEX OS
// Diseñado para agricultores en Andarapa: fácil de usar, tipografía grande, cero jerga informática, cero emojis.
// Conexión en tiempo real con el Snapshot y Outbox offline-first.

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
import {
  AvocadoTreeIcon,
  QrPassportIcon,
  OfflineShieldIcon,
  HarvestCrateIcon,
} from '../../src/components/icons';
import {
  AndarapaTerracesBanner,
  OfflineVaultIllustration,
} from '../../src/components/illustrations';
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
        title: 'Cosecha de Palta',
        icon: 'shopping-basket' as keyof typeof MaterialIcons.glyphMap,
        color: '#A25700',
        borderColor: '#A25700',
        bgColor: '#F6EDE3',
      };
    case 'RIEGO':
      return {
        title: 'Riego del Lote',
        icon: 'water-drop' as keyof typeof MaterialIcons.glyphMap,
        color: '#1D5C7A',
        borderColor: '#1D5C7A',
        bgColor: '#E6F0F4',
      };
    case 'FERTILIZACION':
      return {
        title: 'Abonado / Biol',
        icon: 'eco' as keyof typeof MaterialIcons.glyphMap,
        color: '#1F6B43',
        borderColor: '#1F6B43',
        bgColor: '#E6F1EA',
      };
    case 'PODA':
      return {
        title: 'Poda de Ramas',
        icon: 'content-cut' as keyof typeof MaterialIcons.glyphMap,
        color: '#6B3FA0',
        borderColor: '#6B3FA0',
        bgColor: '#F2ECF9',
      };
    case 'SANIDAD':
      return {
        title: 'Control de Plagas',
        icon: 'pest-control' as keyof typeof MaterialIcons.glyphMap,
        color: '#B42318',
        borderColor: '#B42318',
        bgColor: '#FBECEA',
      };
    case 'POSTCOSECHA':
      return {
        title: 'Clasificación de Fruta',
        icon: 'inventory-2' as keyof typeof MaterialIcons.glyphMap,
        color: '#8A5A12',
        borderColor: '#8A5A12',
        bgColor: '#F7EFE1',
      };
    case 'APLICACION_INSUMOS':
      return {
        title: 'Aplicación de Insumo',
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
    const today = new Date().toISOString().split('T')[0];
    if (dateStr.startsWith(today)) {
      return 'Hoy';
    }
    const d = new Date(dateStr);
    const day = d.getDate().toString().padStart(2, '0');
    const month = d.toLocaleDateString('es-PE', { month: 'short' });
    return `${day} ${month}`;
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

  // Resumen comprensible para el productor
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
      irrigationCount: lotActivities.filter((a) => a.type === 'RIEGO').length,
      fertilizerCount: lotActivities.filter((a) => a.type === 'FERTILIZACION').length,
    };
  }, [activities, selectedLotId]);

  // Descripción humana y sencilla de la labor
  const renderSimpleActivityText = (act: Activity) => {
    switch (act.type) {
      case 'COSECHA': {
        const d = act.specificData as CosechaData | undefined;
        if (d?.boxCount) {
          const kgText = d.totalKg ? ` (~${d.totalKg} kg)` : '';
          return `Cosecha: ${d.boxCount} jabas${kgText}`;
        }
        return 'Cosecha de palto Hass registrada';
      }
      case 'RIEGO': {
        const d = act.specificData as RiegoData | undefined;
        if (d?.durationHours) {
          const methodText = d.method ? ` por ${d.method === 'GOTEO' ? 'goteo' : 'surco'}` : '';
          return `Riego: ${d.durationHours} horas${methodText}`;
        }
        return 'Riego realizado en el lote';
      }
      case 'FERTILIZACION': {
        const d = act.specificData as FertilizacionData | undefined;
        if (d?.fertilizerName) {
          const doseText = d.doseKg ? ` (${d.doseKg} kg)` : '';
          return `Abonamiento: ${d.fertilizerName}${doseText}`;
        }
        return 'Fertilización / abonamiento realizado';
      }
      case 'PODA': {
        const d = act.specificData as PodaData | undefined;
        if (d?.pruningType) {
          return `Poda ${d.pruningType === 'SANITARIA' ? 'de ramas secas' : 'de formación'}`;
        }
        return 'Poda de árboles de palto';
      }
      case 'SANIDAD': {
        const d = act.specificData as SanidadData | undefined;
        if (d?.targetPest) {
          return `Control sanitario contra ${d.targetPest}`;
        }
        return 'Control de plagas y sanidad vegetal';
      }
      case 'POSTCOSECHA': {
        return act.description || 'Clasificación y selección de fruta';
      }
      case 'APLICACION_INSUMOS': {
        const d = act.specificData as AplicacionInsumosData | undefined;
        if (d?.productName) {
          return `Aplicación de insumo: ${d.productName}`;
        }
        return 'Aplicación de insumo agrícola';
      }
      default:
        return act.description || 'Labor agrícola realizada';
    }
  };

  const firstName = user?.name ? user.name.split(' ')[0] : producer?.fullName ? producer.fullName.split(' ')[0] : 'Productor';
  const greeting = `Allillanchu, ${firstName}`;
  const location = `${activeParcel?.name || 'Sector Huaycco'} • Andarapa (2,850 msnm)`;

  return (
    <View style={styles.screen}>
      {/* 1. Header con Saludo y Ubicación Clara */}
      <Header
        greeting={greeting}
        location={location}
        campaignBadge="Campaña 2024-2025"
      />

      {/* Alerta de Sincronización en Campo */}
      <OfflineBanner />

      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.canvas, isDesktop && styles.canvasDesktop]}>
          <View style={[styles.columnWrapper, isDesktop && styles.columnLeftDesktop]}>
            {/* Banner Panorámico Oficial: Terrazas Andinas de Andarapa */}
            <View style={styles.landscapeBannerCard}>
              <AndarapaTerracesBanner width="100%" height={124} />
              <View style={styles.landscapeBannerOverlay}>
                <View style={styles.landscapeBadge}>
                  <MaterialIcons name="terrain" size={14} color="#FFFFFF" style={{ marginRight: 4 }} />
                  <Text style={styles.landscapeBadgeText}>Andarapa • 2,850 msnm</Text>
                </View>
                <View style={styles.landscapeVarietyBadge}>
                  <Text style={styles.landscapeVarietyText}>Palto Hass de Exportación</Text>
                </View>
              </View>
            </View>

            {/* 2. Tarjeta Clara del Lote Actual de Trabajo */}
            <View style={styles.lotHeroCard}>
              <View style={styles.lotHeroTop}>
                <View style={styles.lotBadgeGroup}>
                  <View style={styles.treeIconWrap}>
                    <AvocadoTreeIcon size={26} />
                  </View>
                  <View>
                    <Text style={styles.lotLabelSmall}>ESTÁS TRABAJANDO EN:</Text>
                    <Text style={styles.lotHeroCode}>{activeLot?.code || 'LOTE-AND-001'}</Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.changeLotBtn}
                  activeOpacity={0.8}
                  onPress={() => setIsLotModalVisible(true)}
                  accessibilityRole="button"
                  accessibilityLabel="Cambiar de lote de trabajo"
                >
                  <MaterialIcons name="swap-horiz" size={20} color={Colors.primary} style={{ marginRight: 4 }} />
                  <Text style={styles.changeLotBtnText}>Cambiar Lote</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.lotInfoDivider} />

              <View style={styles.lotDetailsRow}>
                <Text style={styles.lotDetailText}>
                  {activeParcel?.name || 'Sector Huaycco'} • Variedad Palto Hass • {activeLot?.treeCount || 320} plantas
                </Text>

                <TouchableOpacity
                  style={styles.qrBadgeLink}
                  activeOpacity={0.8}
                  onPress={() => router.push(`/(productor)/lot/${activeLot?.id || '1'}` as Href)}
                  accessibilityRole="button"
                  accessibilityLabel="Ver Pasaporte QR del lote"
                >
                  <QrPassportIcon size={18} style={{ marginRight: 4 }} />
                  <Text style={styles.qrBadgeLinkText}>Pasaporte QR</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* 3. BOTÓN HERO GIGANTE: ANOTAR TRABAJO DE HOY (64px altura, imposible de perder) */}
            <TouchableOpacity
              activeOpacity={0.88}
              style={styles.heroRecordBtn}
              onPress={() =>
                router.push({
                  pathname: '/(productor)/register-activity',
                  params: { lotId: activeLot?.id || selectedLotId },
                } as any)
              }
              accessibilityRole="button"
              accessibilityLabel="Anotar trabajo de hoy en el cuaderno de campo"
            >
              <View style={styles.heroBtnLeft}>
                <View style={styles.heroBtnIconBox}>
                  <MaterialIcons name="edit-note" size={32} color="#FFFFFF" />
                </View>
                <View style={styles.heroBtnTextCol}>
                  <Text style={styles.heroBtnTitle}>ANOTAR TRABAJO DE HOY</Text>
                  <Text style={styles.heroBtnSubtitle}>Toca aquí para anotar cosecha, riego o abono</Text>
                </View>
              </View>
              <View style={styles.heroBtnPlusCircle}>
                <MaterialIcons name="add" size={26} color="#FFFFFF" />
              </View>
            </TouchableOpacity>

            {/* 4. Tarjeta de Paz Mental (Offline-First con Ilustración de Bóveda Local) */}
            <View style={styles.peaceCard}>
              <View style={styles.peaceCardIllustration}>
                <OfflineVaultIllustration width={84} height={64} />
              </View>
              <View style={styles.peaceTextCol}>
                <View style={styles.peaceTitleRow}>
                  <OfflineShieldIcon size={20} style={{ marginRight: 6 }} />
                  <Text style={styles.peaceTitle}>Puedes trabajar sin internet</Text>
                </View>
                <Text style={styles.peaceSubtitle}>
                  Tus anotaciones quedan guardadas seguras en este teléfono y se enviarán cuando tengas señal.
                </Text>
              </View>
            </View>

            {/* 5. Resumen Amigable de la Producción del Lote */}
            <View style={styles.summaryCard}>
              <Text style={styles.summaryTitle}>Resumen de tu producción</Text>

              <View style={styles.summaryRow}>
                {/* Cosecha */}
                <View style={styles.summaryBox}>
                  <View style={styles.summaryIconCircleHarvest}>
                    <HarvestCrateIcon size={22} />
                  </View>
                  <Text style={styles.summaryNumber}>
                    {productionMetrics.totalHarvestBoxes > 0 ? `${productionMetrics.totalHarvestBoxes}` : '0'}
                  </Text>
                  <Text style={styles.summaryUnit}>jabas cosechadas</Text>
                  <Text style={styles.summarySub}>~{productionMetrics.totalHarvestKg} kg de fruta</Text>
                </View>

                {/* Labores anotadas */}
                <View style={styles.summaryBox}>
                  <View style={styles.summaryIconCircleLabors}>
                    <MaterialIcons name="assignment-turned-in" size={20} color={Colors.primary} />
                  </View>
                  <Text style={styles.summaryNumber}>{productionMetrics.totalLabors}</Text>
                  <Text style={styles.summaryUnit}>labores anotadas</Text>
                  <Text style={styles.summarySub}>
                    {productionMetrics.irrigationCount} riegos • {productionMetrics.fertilizerCount} abonos
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* COLUMNA 2: Lista de Labores Anotadas */}
          <View style={[styles.columnWrapper, isDesktop && styles.columnRightDesktop]}>
            <View style={styles.historyCard}>
              <View style={styles.historyHeader}>
                <View style={styles.historyHeaderLeft}>
                  <MaterialIcons name="history" size={22} color={Colors.primary} style={{ marginRight: 8 }} />
                  <Text style={styles.historyTitle}>Tus últimos trabajos anotados</Text>
                </View>
                {displayActivities.length > 4 ? (
                  <TouchableOpacity
                    onPress={() => router.push(`/(productor)/lot/${activeLot?.id || '1'}` as Href)}
                    accessibilityRole="button"
                    accessibilityLabel="Ver todas las labores del lote"
                  >
                    <Text style={styles.historySeeAll}>Ver todas ({displayActivities.length})</Text>
                  </TouchableOpacity>
                ) : null}
              </View>

              {displayActivities.length === 0 ? (
                <View style={styles.emptyHistoryBox}>
                  <MaterialIcons name="playlist-add" size={40} color={Colors.primary} style={{ marginBottom: 8 }} />
                  <Text style={styles.emptyHistoryTitle}>Aún no tienes trabajos anotados</Text>
                  <Text style={styles.emptyHistorySubtitle}>
                    Toca el botón verde de arriba cuando termines de regar, abonar o cosechar.
                  </Text>
                  <TouchableOpacity
                    style={styles.emptyAddBtn}
                    onPress={() =>
                      router.push({
                        pathname: '/(productor)/register-activity',
                        params: { lotId: activeLot?.id || selectedLotId },
                      } as any)
                    }
                    activeOpacity={0.85}
                  >
                    <MaterialIcons name="add" size={20} color="#FFFFFF" style={{ marginRight: 6 }} />
                    <Text style={styles.emptyAddBtnText}>Anotar mi primer trabajo</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.historyList}>
                  {displayActivities.slice(0, 5).map((act) => {
                    const cfg = getLaborVisualConfig(act.type);
                    const matchedEvidence = evidences.find((e) => e.activityId === act.id);
                    const photoUri = matchedEvidence?.remoteUrl || matchedEvidence?.localUri;

                    return (
                      <TouchableOpacity
                        key={act.id}
                        activeOpacity={0.8}
                        style={styles.historyItem}
                        onPress={() => {
                          if (matchedEvidence) {
                            setInspectEvidence(matchedEvidence);
                            setInspectModalVisible(true);
                          } else {
                            router.push(`/(productor)/lot/${activeLot?.id || '1'}` as Href);
                          }
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={`Labor ${cfg.title}. ${renderSimpleActivityText(act)}`}
                      >
                        <View style={styles.historyItemRow}>
                          <LaborThumbnail
                            photoUri={photoUri}
                            type={act.type}
                            size={56}
                            borderRadius={Radius.md}
                          />

                          <View style={styles.historyItemTextCol}>
                            <View style={styles.historyItemTopRow}>
                              <View style={[styles.laborTypeBadge, { backgroundColor: cfg.bgColor }]}>
                                <Text style={[styles.historyItemTitle, { color: cfg.color }]}>
                                  {cfg.title}
                                </Text>
                              </View>
                              <View style={styles.dateBadge}>
                                <Text style={styles.dateBadgeText}>
                                  {formatActivityDate(act.createdAt || act.date)}
                                </Text>
                              </View>
                            </View>

                            <Text style={styles.historyItemBody}>
                              {renderSimpleActivityText(act)}
                            </Text>

                            {photoUri ? (
                              <View style={styles.photoIndicator}>
                                <MaterialIcons name="photo-camera" size={13} color={Colors.primary} style={{ marginRight: 4 }} />
                                <Text style={styles.photoIndicatorText}>Foto de evidencia</Text>
                              </View>
                            ) : null}
                          </View>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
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
    maxWidth: 640,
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
    flex: 1.1,
    gap: Spacing.md,
  },
  columnRightDesktop: {
    flex: 1,
    gap: Spacing.md,
  },

  // Banner Panorámico Oficial de Andarapa
  landscapeBannerCard: {
    width: '100%',
    borderRadius: Radius.lg,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceContainerLow,
    position: 'relative',
    ...Shadows.card,
  },
  landscapeBannerOverlay: {
    position: 'absolute',
    bottom: 8,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  landscapeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(31, 107, 67, 0.92)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
  },
  landscapeBadgeText: {
    fontFamily: Fonts.heading,
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  landscapeVarietyBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  landscapeVarietyText: {
    fontFamily: Fonts.heading,
    fontSize: 10,
    fontWeight: '700',
    color: Colors.primaryDark,
  },

  // Tarjeta de Lote Activo
  lotHeroCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    ...Shadows.card,
  },
  lotHeroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lotBadgeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  treeIconWrap: {
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primaryFixed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lotLabelSmall: {
    fontFamily: Fonts.heading,
    fontSize: 11,
    fontWeight: '700',
    color: Colors.inkMuted,
    letterSpacing: 0.5,
  },
  lotHeroCode: {
    fontFamily: Fonts.heading,
    fontSize: 20,
    fontWeight: '800',
    color: Colors.primaryDark,
    letterSpacing: -0.3,
  },
  changeLotBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLow,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.primaryLine,
  },
  changeLotBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },
  lotInfoDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: Spacing.sm,
  },
  lotDetailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  lotDetailText: {
    fontFamily: Fonts.body,
    fontSize: 13,
    color: Colors.ink,
    fontWeight: '500',
  },
  qrBadgeLink: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.secondaryContainer,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.primaryLine,
  },
  qrBadgeLinkText: {
    fontFamily: Fonts.heading,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primaryDark,
  },

  // Hero CTA Botón Gigante (64px)
  heroRecordBtn: {
    minHeight: 68,
    backgroundColor: Colors.primary,
    borderWidth: 1.5,
    borderColor: Colors.primaryDark,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...Shadows.tactile2,
  },
  heroBtnLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heroBtnIconBox: {
    width: 46,
    height: 46,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroBtnTextCol: {
    justifyContent: 'center',
  },
  heroBtnTitle: {
    fontFamily: Fonts.heading,
    fontSize: 17,
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  heroBtnSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.onPrimaryContainer,
    marginTop: 2,
    fontWeight: '500',
  },
  heroBtnPlusCircle: {
    width: 38,
    height: 38,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Tarjeta de Paz Mental Offline
  peaceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primaryFixed,
    borderWidth: 1,
    borderColor: Colors.primaryLine,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: 12,
  },
  peaceCardIllustration: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  peaceTextCol: {
    flex: 1,
  },
  peaceTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  peaceTitle: {
    fontFamily: Fonts.heading,
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  peaceSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.ink,
    marginTop: 2,
    lineHeight: 16,
  },

  // Resumen de Producción
  summaryCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    ...Shadows.card,
  },
  summaryTitle: {
    fontFamily: Fonts.heading,
    fontSize: 15,
    fontWeight: '700',
    color: Colors.ink,
    marginBottom: Spacing.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  summaryBox: {
    flex: 1,
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radius.md,
    padding: Spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  summaryIconCircleHarvest: {
    width: 36,
    height: 36,
    borderRadius: Radius.pill,
    backgroundColor: Colors.tertiarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  summaryIconCircleLabors: {
    width: 36,
    height: 36,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primaryFixed,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  summaryNumber: {
    fontFamily: Fonts.mono,
    fontSize: 26,
    fontWeight: '800',
    color: Colors.ink,
    lineHeight: 30,
  },
  summaryUnit: {
    fontFamily: Fonts.heading,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primaryDark,
    marginTop: 2,
    textAlign: 'center',
  },
  summarySub: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.inkMuted,
    marginTop: 2,
    textAlign: 'center',
  },

  // Historial de Labores Anotadas
  historyCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    ...Shadows.card,
    gap: Spacing.sm,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  historyTitle: {
    fontFamily: Fonts.heading,
    fontSize: 16,
    fontWeight: '700',
    color: Colors.ink,
  },
  historySeeAll: {
    fontFamily: Fonts.heading,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },
  emptyHistoryBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.md,
  },
  emptyHistoryTitle: {
    fontFamily: Fonts.heading,
    fontSize: 15,
    fontWeight: '700',
    color: Colors.ink,
    textAlign: 'center',
    marginBottom: 4,
  },
  emptyHistorySubtitle: {
    fontFamily: Fonts.body,
    fontSize: 13,
    color: Colors.inkMuted,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: Spacing.md,
  },
  emptyAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.md,
  },
  emptyAddBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  historyList: {
    gap: 8,
  },
  historyItem: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: Spacing.sm + 2,
    minHeight: 64,
  },
  historyItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  historyItemTextCol: {
    flex: 1,
  },
  historyItemTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  laborTypeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: Radius.xs,
  },
  historyItemTitle: {
    fontFamily: Fonts.heading,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  dateBadge: {
    backgroundColor: Colors.surfaceContainerLow,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  dateBadgeText: {
    fontFamily: Fonts.body,
    fontSize: 11,
    fontWeight: '600',
    color: Colors.inkMuted,
  },
  historyItemBody: {
    fontFamily: Fonts.body,
    fontSize: 13,
    color: Colors.ink,
    lineHeight: 17,
  },
  photoIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  photoIndicatorText: {
    fontFamily: Fonts.body,
    fontSize: 11,
    fontWeight: '600',
    color: Colors.primary,
  },
});
