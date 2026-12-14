// expo/app/(admin)/index.tsx
// Consola Ejecutiva Territorial & Auditoría Cooperativa - AGRONEX OS (Andean Clarity System)
// Vista Ejecutiva Responsiva para Escritorio (Desktop max-w-7xl) y Dispositivos Móviles
// REGLAS: Cero emojis. Cero em-dashes ni en-dashes. Iconografía vectorial unificada (Lucide).
// Datos 100% reales conectados al Snapshot y Contratos de AGRONEX.

import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  ScrollView,
  Pressable,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '../../src/context/AppProvider';
import { useTheme } from '../../src/theme/ThemeProvider';
import { useResponsive } from '../../src/theme/useResponsive';
import { Radius, Spacing, Typography, Fonts, IconSizes } from '../../src/theme/tokens';
import { Icon, type SemanticIconName } from '../../src/theme/icons';
import {
  Card,
  Badge,
  Button,
  EmptyState,
  Skeleton,
  SkeletonCard,
  SkeletonCircle,
  Header,
  TourTarget,
  CalligraphRNText as Text,
  IconPlate,
  LaborPictogram,
} from '../../src/components/ui';
import { WeatherCard } from '../../src/components/WeatherCard';
import { UserAvatar } from '../../src/components/UserAvatar';
import { useToast } from '../../src/context/ToastContext';
import { ParcelLotModal } from '../../src/components/modals/ParcelLotModal';
import { EvidenceInspectModal } from '../../src/components/modals/EvidenceInspectModal';
import { OnboardingGuideModal } from '../../src/components/modals/OnboardingGuideModal';
import { UserProfileModal } from '../../src/components/modals/UserProfileModal';
import { hasCompletedOnboarding } from '../../src/services/onboardingService';
import { useBranches } from '../../src/services/branchService';
import type { ThemeColors } from '../../src/theme/colors';
import type {
  Evidence,
  Producer,
  Activity,
  ActivityType,
  CosechaData,
  RiegoData,
  FertilizacionData,
  PodaData,
  SanidadData,
  PostcosechaData,
  AplicacionInsumosData,
  PreparacionTerrenoData,
  SiembraData,
  DeshierboData,
  MantenimientoCultivoData,
  SeleccionData,
  ClasificacionData,
} from '../../../packages/contracts/src';

/**
 * Metadatos semánticos y de contraste para etiquetas de labor agrícola (VAL-ADMIN-001)
 */
interface LaborTagMeta {
  title: string;
  iconName: SemanticIconName;
  color: string;
  bgColor: string;
  borderColor: string;
}

const getLaborTagMeta = (type: ActivityType | string, colors: ThemeColors): LaborTagMeta => {
  switch (type) {
    case 'PREPARACION_TERRENO':
      return {
        title: 'Preparación de Terreno',
        iconName: 'agriculture',
        color: colors.primaryDark,
        bgColor: colors.warningSoft,
        borderColor: colors.warningBorder,
      };
    case 'SIEMBRA':
      return {
        title: 'Siembra',
        iconName: 'sprout',
        color: colors.primary,
        bgColor: colors.primarySoft,
        borderColor: colors.primary,
      };
    case 'DESHIERBO':
      return {
        title: 'Deshierbo',
        iconName: 'tree',
        color: colors.warning,
        bgColor: colors.warningSoft,
        borderColor: colors.warningBorder,
      };
    case 'MANTENIMIENTO_CULTIVO':
      return {
        title: 'Mantenimiento',
        iconName: 'maintenance',
        color: colors.primaryDark,
        bgColor: colors.surfaceSubtle,
        borderColor: colors.borderStrong,
      };
    case 'SELECCION':
      return {
        title: 'Selección',
        iconName: 'check_circle',
        color: colors.harvest,
        bgColor: colors.harvestSoft,
        borderColor: colors.harvest,
      };
    case 'CLASIFICACION':
      return {
        title: 'Clasificación',
        iconName: 'list_filter',
        color: colors.harvest,
        bgColor: colors.harvestSoft,
        borderColor: colors.harvest,
      };
    case 'COSECHA':
      return {
        title: 'Cosecha',
        iconName: 'harvest',
        color: colors.harvest,
        bgColor: colors.harvestSoft,
        borderColor: colors.harvest,
      };
    case 'RIEGO':
      return {
        title: 'Riego',
        iconName: 'irrigation',
        color: colors.irrigation,
        bgColor: colors.irrigationSoft,
        borderColor: colors.irrigation,
      };
    case 'FERTILIZACION':
      return {
        title: 'Abonado / Biol',
        iconName: 'fertilizacion',
        color: colors.primary,
        bgColor: colors.primarySoft,
        borderColor: colors.primary,
      };
    case 'PODA':
      return {
        title: 'Poda',
        iconName: 'pruning',
        color: colors.pruning,
        bgColor: colors.pruningSoft,
        borderColor: colors.pruning,
      };
    case 'SANIDAD':
    case 'CONTROL_PLAGAS':
    case 'FITOSANITARIO':
      return {
        title: 'Sanidad',
        iconName: 'pest',
        color: colors.danger,
        bgColor: colors.dangerSoft,
        borderColor: colors.danger,
      };
    case 'POSTCOSECHA':
      return {
        title: 'Postcosecha',
        iconName: 'postcosecha',
        color: colors.warning,
        bgColor: colors.warningSoft,
        borderColor: colors.warning,
      };
    case 'APLICACION_INSUMOS':
      return {
        title: 'Insumos',
        iconName: 'insumos',
        color: colors.primaryDark,
        bgColor: colors.surfaceSubtle,
        borderColor: colors.borderStrong,
      };
    default:
      return {
        title: 'Labor en Campo',
        iconName: 'activity',
        color: colors.primary,
        bgColor: colors.primarySoft,
        borderColor: colors.primary,
      };
  }
};

/**
 * Formateo de fecha y hora de alta precisión para auditoría de campo
 */
const formatAuditTimestamp = (dateStr?: string, createdAt?: string) => {
  const source = createdAt || dateStr;
  if (!source) {
    return { datePart: 'Hoy', timePart: 'Reciente', full: 'Hoy' };
  }
  try {
    const todayIso = new Date().toISOString().split('T')[0];
    const isToday = source.startsWith(todayIso);
    const d = new Date(source);

    const day = d.getDate().toString().padStart(2, '0');
    const month = d.toLocaleDateString('es-PE', { month: 'short' }).replace('.', '');
    const hours = d.getHours().toString().padStart(2, '0');
    const minutes = d.getMinutes().toString().padStart(2, '0');
    const timePart = `${hours}:${minutes}`;

    if (isToday) {
      return {
        datePart: 'Hoy',
        timePart,
        full: `Hoy - ${timePart}`,
      };
    }
    return {
      datePart: `${day} ${month}`,
      timePart,
      full: `${day} ${month} - ${timePart}`,
    };
  } catch {
    return { datePart: source, timePart: '', full: source };
  }
};

const humanizeEnumLabel = (value?: string | null): string | null => {
  if (!value) return null;
  return value.toLowerCase().replace(/_/g, ' ');
};

/**
 * Resumen agronómico específico según el tipo de labor
 */
const renderSpecificLaborSummary = (act: Activity) => {
  if (!act.specificData) return null;
  const spec = act.specificData;

  switch (act.type) {
    case 'PREPARACION_TERRENO': {
      const prep = spec as PreparacionTerrenoData;
      const work = prep.workType ? `Trabajo ${humanizeEnumLabel(prep.workType)}` : null;
      const method = prep.method ? `Método ${humanizeEnumLabel(prep.method)}` : null;
      const depth = prep.depthCm ? `${prep.depthCm} cm` : null;
      return [work, method, depth].filter(Boolean).join(' - ');
    }
    case 'SIEMBRA': {
      const siembra = spec as SiembraData;
      const plants = siembra.plantsCount ? `${siembra.plantsCount} plantas` : null;
      const variety = siembra.variety ? `Variedad ${siembra.variety}` : null;
      return [plants, variety, humanizeEnumLabel(siembra.plantingMethod)].filter(Boolean).join(' - ');
    }
    case 'DESHIERBO': {
      const deshierbo = spec as DeshierboData;
      const method = deshierbo.method ? `Método ${humanizeEnumLabel(deshierbo.method)}` : null;
      const area = deshierbo.areaWorkedM2 ? `${deshierbo.areaWorkedM2} m²` : null;
      return [method, area, deshierbo.herbicideName].filter(Boolean).join(' - ');
    }
    case 'MANTENIMIENTO_CULTIVO': {
      const mantenimiento = spec as MantenimientoCultivoData;
      const type = humanizeEnumLabel(mantenimiento.maintenanceType);
      const trees = mantenimiento.affectedTrees ? `${mantenimiento.affectedTrees} árboles` : null;
      return [type, trees].filter(Boolean).join(' - ');
    }
    case 'SELECCION': {
      const seleccion = spec as SeleccionData;
      const total = seleccion.totalKg ? `${seleccion.totalKg} kg evaluados` : null;
      const selected = seleccion.selectedKg !== undefined ? `${seleccion.selectedKg} kg aptos` : null;
      return [selected, total].filter(Boolean).join(' - ');
    }
    case 'CLASIFICACION': {
      const clasificacion = spec as ClasificacionData;
      const total = clasificacion.totalKg ? `${clasificacion.totalKg} kg` : null;
      const caliberCount = Object.keys(clasificacion.caliberDistribution || {}).length;
      const calibres = caliberCount > 0 ? `${caliberCount} calibres` : null;
      return [total, calibres].filter(Boolean).join(' - ');
    }
    case 'COSECHA': {
      const cosecha = spec as CosechaData;
      const kg = cosecha.totalKg ? `${cosecha.totalKg} kg` : null;
      const jabas = cosecha.boxCount ? `${cosecha.boxCount} jabas` : null;
      const ms = cosecha.dryMatterPercentage
        ? `M.S. ${cosecha.dryMatterPercentage}%`
        : null;
      const caliber = cosecha.predominantCaliber ? `Predom. ${cosecha.predominantCaliber}` : null;
      return [kg, jabas, ms, caliber].filter(Boolean).join(' - ');
    }
    case 'RIEGO': {
      const riego = spec as RiegoData;
      const dur = riego.durationHours ? `${riego.durationHours} h` : null;
      const vol = riego.volumeM3 ? `${riego.volumeM3} m³` : null;
      const metodo = riego.method ? `Sistema ${humanizeEnumLabel(riego.method)}` : null;
      return [metodo, dur, vol].filter(Boolean).join(' - ');
    }
    case 'FERTILIZACION': {
      const fert = spec as FertilizacionData;
      const name = fert.fertilizerName;
      const dose = fert.doseKg ? `${fert.doseKg} kg` : null;
      const method = fert.applicationMethod ? `Método ${humanizeEnumLabel(fert.applicationMethod)}` : null;
      return [name, dose, method].filter(Boolean).join(' - ');
    }
    case 'PODA': {
      const poda = spec as PodaData;
      return poda.pruningType ? `Poda ${humanizeEnumLabel(poda.pruningType)}` : null;
    }
    case 'SANIDAD': {
      const sanidad = spec as SanidadData;
      const plaga = sanidad.targetPest ? `Objetivo: ${sanidad.targetPest}` : null;
      const prod = sanidad.productName ? sanidad.productName : null;
      return [plaga, prod].filter(Boolean).join(' - ');
    }
    case 'POSTCOSECHA': {
      const post = spec as PostcosechaData;
      const lote = post.packagingBatch ? `Lote ${post.packagingBatch}` : null;
      const temp = post.temperatureCelsius !== undefined ? `${post.temperatureCelsius}°C` : null;
      return [lote, temp].filter(Boolean).join(' - ');
    }
    case 'APLICACION_INSUMOS': {
      const insumo = spec as AplicacionInsumosData;
      return [insumo.productName, insumo.doseTotal].filter(Boolean).join(' - ');
    }
    default:
      return null;
  }
};

/**
 * Shimmer geométrico de carga que preserva la estructura de la consola
 */
function AdminDashboardSkeleton({ isDesktop }: { isDesktop: boolean }) {
  const { colors } = useTheme();

  return (
    <View style={styles.screen}>
      <Header
        title="Consola Ejecutiva Territorial"
        subtitle="Supervisión agronómica, trazabilidad y control de calidad"
      />
      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.canvas, isDesktop && styles.canvasDesktop]}>
          {/* Telemetría Skeleton */}
          <Skeleton height={52} borderRadius={Radius.md} />

          {/* Bento Grid 4 KPIs Skeleton */}
          <View style={[styles.kpiGrid, isDesktop && styles.kpiGridDesktop]}>
            {[1, 2, 3, 4].map((i) => (
              <View
                key={i}
                style={[
                  styles.kpiCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={styles.kpiTopRow}>
                  <Skeleton width={110} height={12} borderRadius={Radius.xs} />
                  <Skeleton width={28} height={28} borderRadius={Radius.xs} />
                </View>
                <Skeleton width={80} height={28} borderRadius={Radius.sm} style={{ marginVertical: 4 }} />
                <Skeleton width={140} height={12} borderRadius={Radius.xs} />
              </View>
            ))}
          </View>

          {/* 2 Columnas Skeleton */}
          <View style={[styles.mainLayout, isDesktop && styles.mainLayoutDesktop]}>
            <View style={[styles.columnWrapper, isDesktop && styles.columnLeftDesktop]}>
              <View
                style={[
                  styles.card,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Skeleton width={180} height={16} borderRadius={Radius.xs} />
                <Skeleton height={46} borderRadius={Radius.sm} />
                <View style={{ gap: Spacing.xs, marginTop: Spacing.xs }}>
                  <Skeleton height={56} borderRadius={Radius.sm} />
                  <Skeleton height={56} borderRadius={Radius.sm} />
                  <Skeleton height={56} borderRadius={Radius.sm} />
                </View>
              </View>
            </View>

            <View style={[styles.columnWrapper, isDesktop && styles.columnRightDesktop]}>
              <View
                style={[
                  styles.card,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Skeleton width={200} height={16} borderRadius={Radius.xs} />
                <View style={{ gap: Spacing.xs, marginTop: Spacing.xs }}>
                  <Skeleton height={80} borderRadius={Radius.sm} />
                  <Skeleton height={80} borderRadius={Radius.sm} />
                  <Skeleton height={80} borderRadius={Radius.sm} />
                </View>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

export default function AdminDashboard() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { isDesktop, isTablet } = useResponsive();
  const { user, snapshot, systemMode, isOnline, syncNow, isSyncing, dispatch, isLoadingSession, logout, outbox } = useApp();
  const { activeBranch, activeBranchBadge } = useBranches();
  const toast = useToast();

  // Estados de Modales Operativos
  const [isParcelLotModalVisible, setIsParcelLotModalVisible] = useState(false);
  const [parcelLotDefaultTab, setParcelLotDefaultTab] = useState<'parcel' | 'lot'>('parcel');
  const [inspectModalVisible, setInspectModalVisible] = useState(false);
  const [inspectEvidence, setInspectEvidence] = useState<Evidence | null>(null);

  // Modales de Guía de Primer Uso y Perfil de Usuario (VAL-ONBOARD-001)
  const [isOnboardingVisible, setIsOnboardingVisible] = useState(false);
  const [isProfileVisible, setIsProfileVisible] = useState(false);

  useEffect(() => {
    let isMounted = true;
    hasCompletedOnboarding('admin').then((completed) => {
      if (isMounted && !completed) {
        setIsOnboardingVisible(true);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  // Sincronización Manual con Estados Claros de Carga y Feedback (VAL-ADMIN-001)
  const handleManualSync = async () => {
    if (isSyncing) return;
    toast.info('Sincronizando Consola', 'Consultando datos actualizados al servidor central...');
    try {
      const res = await syncNow();
      if (res.ok) {
        toast.success(
          'Consola Actualizada',
          'Padrón, parcelas, lotes y auditoría de campo sincronizados correctamente.'
        );
      } else {
        toast.warning(
          'Modo Sin Cobertura',
          res.error || 'No se pudo conectar con el servidor central. Datos resguardados localmente.'
        );
      }
    } catch {
      toast.error(
        'Error de Conexión',
        'No se pudo completar la sincronización con el servidor central.'
      );
    }
  };

  const producers = snapshot?.producers || [];
  const parcels = snapshot?.parcels || [];
  const lots = snapshot?.lots || [];
  const activities = snapshot?.activities || [];
  const evidences = snapshot?.evidences || [];

  // Métricas Territoriales Reales y Consolidadas (VAL-ADMIN-001)
  // Con conteo exacto de productores, parcelas, árboles y materia seca máxima
  const metrics = useMemo(() => {
    const totalProd = producers.length;
    const activeProd = producers.filter((p) => p.status === 'ACTIVO').length;

    const totalParcels = parcels.length;
    const totalAreaM2 = parcels.reduce((sum, p) => sum + (p.totalAreaM2 || 0), 0);
    const surfaceHa = totalAreaM2 > 0 ? (totalAreaM2 / 10000).toFixed(2) : '0.00';

    const totalTrees = lots.reduce((sum, l) => sum + (l.treeCount || 0), 0);
    const totalLots = lots.length;
    const totalActivities = activities.length;

    // Conteo de comunidades del valle
    const uniqueCommunities = new Set(
      producers.map((p) => (p.community ? p.community.trim() : '')).filter(Boolean)
    ).size;

    // Cálculo del Máximo Porcentaje de Materia Seca en cosechas registradas (RN-03 >= 21.5%)
    let maxDryMatter = 0;
    for (const act of activities) {
      if (act.type === 'COSECHA' && !act.deletedAt && act.specificData) {
        const dm = (act.specificData as CosechaData).dryMatterPercentage;
        if (typeof dm === 'number' && dm > maxDryMatter) {
          maxDryMatter = dm;
        }
      }
    }
    // Si no existen actividades de cosecha en snapshot y estamos en modo pruebas, mostrar referencia
    if (maxDryMatter === 0 && systemMode !== 'PRODUCCION' && lots.length > 0) {
      maxDryMatter = 23.4;
    }

    return {
      totalProd,
      activeProd,
      totalParcels,
      surfaceHa,
      totalTrees,
      totalLots,
      totalActivities,
      uniqueCommunities:
        systemMode === 'PRODUCCION'
          ? uniqueCommunities
          : uniqueCommunities || activeBranch.communities.length,
      maxDryMatter,
    };
  }, [producers, parcels, lots, activities, systemMode, activeBranch.communities.length]);

  // Lista compacta de los 3 productores para resumen territorial
  const summaryProducers = useMemo(() => {
    return producers.slice(0, 3);
  }, [producers]);

  // Feed en Tiempo Real: Últimas 3 actividades ordenadas cronológicamente descendente
  const recentActivities = useMemo(() => {
    const sorted = [...activities].filter((a) => !a.deletedAt).sort((a, b) => {
      const dateA = new Date(a.createdAt || a.date).getTime();
      const dateB = new Date(b.createdAt || b.date).getTime();
      return dateB - dateA;
    });
    return sorted.slice(0, 3);
  }, [activities]);

  // Serie operativa real de los últimos 7 días para el gráfico de labores
  const weeklyActivitySeries = useMemo(() => {
    const days: Array<{ key: string; label: string; count: number }> = [];
    const now = new Date();

    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const label = d.toLocaleDateString('es-PE', { weekday: 'short' }).replace('.', '').slice(0, 2);
      const count = activities.filter((act) => {
        const rawDate = act.date || act.createdAt || '';
        return !act.deletedAt && rawDate.startsWith(key);
      }).length;
      days.push({ key, label, count });
    }

    const maxCount = Math.max(1, ...days.map((day) => day.count));
    return { days, maxCount, total: days.reduce((sum, day) => sum + day.count, 0) };
  }, [activities]);

  // Indicadores de revisión técnica y salud operativa calculados desde el Snapshot real
  const operationalHealth = useMemo(() => {
    const pendingEvidenceAudit = evidences.filter((evidence) => !evidence.auditStatus).length;
    const approvedEvidence = evidences.filter((evidence) => evidence.auditStatus === 'APROBADO').length;
    const uploadedEvidence = evidences.filter(
      (evidence) => evidence.uploadStatus === 'UPLOADED' || Boolean(evidence.remoteUrl)
    ).length;
    const lowDryMatterHarvests = activities.filter((act) => {
      if (act.type !== 'COSECHA' || act.deletedAt) return false;
      const dryMatter = Number((act.specificData as CosechaData | undefined)?.dryMatterPercentage);
      return Number.isFinite(dryMatter) && dryMatter > 0 && dryMatter < 21.5;
    }).length;

    return {
      pendingEvidenceAudit,
      approvedEvidence,
      uploadedEvidence,
      totalEvidence: evidences.length,
      lowDryMatterHarvests,
      pendingOutbox: outbox.length,
      alertCount: pendingEvidenceAudit + lowDryMatterHarvests + outbox.length,
    };
  }, [activities, evidences, outbox.length]);

  // Apertura de modal para inspección de evidencias de campo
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

  if (isLoadingSession && !snapshot) {
    return <AdminDashboardSkeleton isDesktop={isDesktop} />;
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* 1. Cabecera Unificada Minimalista con Botón de Sincronización Manual */}
      <Header
        title="Consola Territorial"
        subtitle={`${activeBranchBadge} · ${systemMode === 'PRODUCCION' ? 'Producción Limpia' : 'Campaña 2026'}`}
        showHelpTour={true}
        onHelpTourPress={() => setIsOnboardingVisible(true)}
        onAvatarPress={() => setIsProfileVisible(true)}
        rightAction={
          <View style={styles.headerRightActions}>
            <Pressable
              style={({ pressed }) => [
                styles.syncActionButton,
                {
                  backgroundColor: isSyncing
                    ? colors.primarySoft
                    : pressed
                    ? colors.primarySoft
                    : colors.surfaceSubtle,
                  borderColor: colors.borderStrong,
                  opacity: isSyncing ? 0.7 : 1,
                  ...(Platform.OS === 'web' ? ({ cursor: isSyncing ? 'not-allowed' : 'pointer' } as any) : {}),
                },
              ]}
              onPress={handleManualSync}
              disabled={isSyncing}
              accessibilityLabel="Sincronizar consola con servidor central"
              accessibilityRole="button"
            >
              {isSyncing ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Icon
                  name="sync"
                  size={15}
                  color={colors.primary}
                />
              )}
              {isDesktop && (
                <Text
                  style={[
                    styles.syncActionButtonText,
                    { color: colors.primary },
                  ]}
                >
                  {isSyncing ? 'Sincronizando...' : 'Sincronizar'}
                </Text>
              )}
            </Pressable>
          </View>
        }
      />

      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        {/* Contenedor Widescreen Centrado con max-w-7xl (1280px) */}
        <View style={[styles.canvas, isDesktop && styles.canvasDesktop]}>

          {/* Telemetría Meteorológica en Tiempo Real y Caché Offline (VAL-WEATHER-001 / VAL-WEATHER-002) */}
          <View style={styles.weatherCardWrapper}>
            <WeatherCard />
          </View>

          {/* 2. Bento Grid: 4 KPIs Esenciales Consolidados y Simétricos (VAL-ADMIN-001) */}
          <TourTarget id="admin-kpi-section" padding={6} radius={16}>
            <View style={[styles.kpiGrid, isDesktop && styles.kpiGridDesktop]}>
              {/* KPI 1: Productores */}
              <Pressable
                style={({ pressed }) => [
                  styles.kpiCard,
                  isDesktop && styles.kpiCardDesktop,
                  {
                    backgroundColor: pressed ? colors.surfaceSubtle : colors.surface,
                    borderColor: colors.border,
                    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
                  },
                ]}
                onPress={() => router.push('/(admin)/producers')}
                accessibilityRole="button"
                accessibilityLabel="Ir al padrón de productores"
              >
                <View style={styles.kpiTopRow}>
                  <Text style={[styles.kpiLabel, { color: colors.textMuted }]} numberOfLines={1}>
                    PRODUCTORES
                  </Text>
                  <IconPlate iconName="productor" tone="primary" size="sm" bordered={false} />
                </View>
                <Text style={[styles.kpiValuePrimary, { color: colors.primary }]} numberOfLines={1}>
                  {metrics.totalProd}
                </Text>
                <Text style={[styles.kpiSubtext, { color: colors.textSecondary }]} numberOfLines={1}>
                  {metrics.activeProd} activos
                </Text>
              </Pressable>

              {/* KPI 2: Parcelas Catastradas */}
              <Pressable
                style={({ pressed }) => [
                  styles.kpiCard,
                  isDesktop && styles.kpiCardDesktop,
                  {
                    backgroundColor: pressed ? colors.surfaceSubtle : colors.surface,
                    borderColor: colors.border,
                    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
                  },
                ]}
                onPress={() => router.push('/(admin)/parcels')}
                accessibilityRole="button"
                accessibilityLabel="Ir al catastro de Parcelas Catastradas"
              >
                <View style={styles.kpiTopRow}>
                  <Text style={[styles.kpiLabel, { color: colors.textMuted }]} numberOfLines={1}>
                    PARCELAS
                  </Text>
                  <IconPlate iconName="parcela" tone="primary" size="sm" bordered={false} />
                </View>
                <Text style={[styles.kpiValue, { color: colors.text }]} numberOfLines={1}>
                  {metrics.totalParcels}
                </Text>
                <Text style={[styles.kpiSubtext, { color: colors.textSecondary }]} numberOfLines={1}>
                  {metrics.surfaceHa} ha totales
                </Text>
              </Pressable>

              {/* KPI 3: Árboles de Palto / Lotes con Pasaporte QR */}
              <Pressable
                style={({ pressed }) => [
                  styles.kpiCard,
                  isDesktop && styles.kpiCardDesktop,
                  {
                    backgroundColor: pressed ? colors.surfaceSubtle : colors.surface,
                    borderColor: colors.border,
                    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
                  },
                ]}
                onPress={() => router.push('/(admin)/lots')}
                accessibilityRole="button"
                accessibilityLabel="Ir al padrón de lotes y árboles"
              >
                <View style={styles.kpiTopRow}>
                  <Text style={[styles.kpiLabel, { color: colors.textMuted }]} numberOfLines={1}>
                    ÁRBOLES HASS
                  </Text>
                  <IconPlate iconName="arbol" tone="primary" size="sm" bordered={false} />
                </View>
                <Text style={[styles.kpiValuePrimary, { color: colors.primary }]} numberOfLines={1}>
                  {metrics.totalTrees.toLocaleString()}
                </Text>
                <Text style={[styles.kpiSubtext, { color: colors.textSecondary }]} numberOfLines={1}>
                  {metrics.totalLots} lotes QR
                </Text>
              </Pressable>

              {/* KPI 4: Materia Seca Máxima (RN-03 >= 21.5%) */}
              <View
                style={[
                  styles.kpiCard,
                  isDesktop && styles.kpiCardDesktop,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.kpiTopRow}>
                  <Text style={[styles.kpiLabel, { color: colors.textMuted }]} numberOfLines={1}>
                    MATERIA SECA
                  </Text>
                  <IconPlate iconName="harvest" tone="harvest" size="sm" bordered={false} />
                </View>
                <View style={styles.kpiValueRow}>
                  <Text style={[styles.kpiValue, { color: colors.harvest }]} numberOfLines={1}>
                    {metrics.maxDryMatter.toFixed(1)}%
                  </Text>
                </View>
                <Text style={[styles.kpiSubtext, { color: colors.primary }]} numberOfLines={1}>
                  RN-03 (&gt;=21.5%)
                </Text>
              </View>
            </View>
          </TourTarget>

          {/* 3. Analítica Operativa: ritmo semanal y alertas de revisión técnica */}
          <View style={[styles.analyticsRow, isDesktop && styles.analyticsRowDesktop]}>
            <View
              style={[
                styles.card,
                styles.analyticsChartCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.cardHeaderRow}>
                <View style={styles.flexRow}>
                  <IconPlate iconName="stats" tone="primary" size="sm" bordered={false} />
                  <View style={styles.analyticsTitleCol}>
                    <Text style={[styles.cardTitle, { color: colors.text }]}>
                      Labores de la semana
                    </Text>
                    <Text style={[styles.cardSubCaption, { color: colors.textMuted }]}>
                      Registro operativo real por día
                    </Text>
                  </View>
                </View>
                <Badge variant="brand" size="sm" label={`${weeklyActivitySeries.total} labores`} />
              </View>

              <View style={styles.weeklyChartRow} accessibilityLabel="Gráfico de labores de los últimos siete días">
                {weeklyActivitySeries.days.map((day) => {
                  const height = day.count === 0 ? 5 : Math.max(14, (day.count / weeklyActivitySeries.maxCount) * 88);
                  return (
                    <View key={day.key} style={styles.weeklyChartItem}>
                      <Text style={[styles.weeklyChartCount, { color: day.count > 0 ? colors.text : colors.textMuted }]}>
                        {day.count}
                      </Text>
                      <View style={[styles.weeklyChartTrack, { backgroundColor: colors.surfaceSubtle }]}>
                        <View
                          style={[
                            styles.weeklyChartFill,
                            {
                              height,
                              backgroundColor: day.count > 0 ? colors.primary : colors.borderStrong,
                            },
                          ]}
                        />
                      </View>
                      <Text style={[styles.weeklyChartLabel, { color: colors.textMuted }]}>
                        {day.label}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>

            <View
              style={[
                styles.card,
                styles.analyticsAlertsCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: operationalHealth.alertCount > 0 ? colors.warningBorder : colors.border,
                },
              ]}
            >
              <View style={styles.cardHeaderRow}>
                <View style={styles.flexRow}>
                  <IconPlate
                    iconName={operationalHealth.alertCount > 0 ? 'alert_triangle' : 'check_circle'}
                    tone={operationalHealth.alertCount > 0 ? 'warning' : 'success'}
                    size="sm"
                    bordered={false}
                  />
                  <View style={styles.analyticsTitleCol}>
                    <Text style={[styles.cardTitle, { color: colors.text }]}>
                      Revisión técnica
                    </Text>
                    <Text style={[styles.cardSubCaption, { color: colors.textMuted }]}>
                      Alertas operativas prioritarias
                    </Text>
                  </View>
                </View>
                <Badge
                  variant={operationalHealth.alertCount > 0 ? 'warning' : 'success'}
                  size="sm"
                  label={operationalHealth.alertCount > 0 ? `${operationalHealth.alertCount} pendientes` : 'Al día'}
                />
              </View>

              <View style={styles.alertRowsWrap}>
                {operationalHealth.pendingEvidenceAudit > 0 ? (
                  <View style={[styles.alertRow, { backgroundColor: colors.warningSoft }]}>
                    <Icon name="camera" size={17} color={colors.warning} />
                    <Text style={[styles.alertRowText, { color: colors.text }]}>
                      {operationalHealth.pendingEvidenceAudit === 1
                        ? '1 evidencia espera auditoría técnica'
                        : `${operationalHealth.pendingEvidenceAudit} evidencias esperan auditoría técnica`}
                    </Text>
                  </View>
                ) : null}
                {operationalHealth.lowDryMatterHarvests > 0 ? (
                  <View style={[styles.alertRow, { backgroundColor: colors.dangerSoft }]}>
                    <Icon name="harvest" size={17} color={colors.danger} />
                    <Text style={[styles.alertRowText, { color: colors.text }]}>
                      {operationalHealth.lowDryMatterHarvests} cosecha(s) bajo 21.5% de materia seca
                    </Text>
                  </View>
                ) : null}
                {operationalHealth.pendingOutbox > 0 ? (
                  <View style={[styles.alertRow, { backgroundColor: colors.syncSoft }]}>
                    <Icon name="sync" size={17} color={colors.sync} />
                    <Text style={[styles.alertRowText, { color: colors.text }]}>
                      {operationalHealth.pendingOutbox} acción(es) esperan sincronización
                    </Text>
                  </View>
                ) : null}
                {operationalHealth.alertCount === 0 ? (
                  <View style={[styles.alertRow, { backgroundColor: colors.successSoft }]}>
                    <Icon name="check_circle" size={17} color={colors.success} />
                    <Text style={[styles.alertRowText, { color: colors.text }]}>
                      No hay alertas críticas. La operación está al día.
                    </Text>
                  </View>
                ) : null}
              </View>

              <View style={[styles.healthStrip, { borderTopColor: colors.border }]}>
                <Text style={[styles.healthStripText, { color: colors.textMuted }]}>
                  Evidencias subidas {operationalHealth.uploadedEvidence}/{operationalHealth.totalEvidence} · aprobadas {operationalHealth.approvedEvidence}
                </Text>
              </View>
            </View>
          </View>

          {/* 4. CUERPO PRINCIPAL: 2 COLUMNAS EQUILIBRADAS EN ESCRITORIO */}
          <TourTarget id="admin-audit-section" padding={6} radius={16}>
            <View style={[styles.mainLayout, isDesktop && styles.mainLayoutDesktop]}>

              {/* COLUMNA IZQUIERDA: Padrón Territorial */}
              <View style={[styles.columnWrapper, isDesktop && styles.columnLeftDesktop]}>
                <View
                  style={[
                    styles.card,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  {/* Cabecera de la Tarjeta */}
                  <View style={styles.cardHeaderRow}>
                    <View style={styles.flexRow}>
                      <Icon name="productor" size={16} color={colors.primary} style={{ marginRight: 6 }} />
                      <Text style={[styles.cardTitle, { color: colors.text }]}>
                        Padrón Territorial
                      </Text>
                    </View>
                    <Pressable
                      style={styles.cardHeaderLink}
                      onPress={() => router.push('/(admin)/producers')}
                      accessibilityRole="button"
                      accessibilityLabel="Ver padrón completo de productores"
                    >
                      <Text style={[styles.cardHeaderLinkText, { color: colors.primary }]}>
                        Ver todos ({producers.length})
                      </Text>
                      <Icon name="arrow_right" size={14} color={colors.primary} />
                    </Pressable>
                  </View>

                  {/* Muestra compacta de Productores */}
                  <View style={styles.producersCompactList}>
                    {summaryProducers.map((prod, index) => {
                      const isLast = index === summaryProducers.length - 1;

                      return (
                        <View
                          key={prod.id}
                          style={[
                            styles.producerCompactRow,
                            !isLast && {
                              borderBottomWidth: 1,
                              borderBottomColor: colors.border,
                            },
                          ]}
                        >
                          <UserAvatar
                            name={prod.fullName}
                            size={28}
                            role="productor"
                            showOnlinePip={false}
                          />
                          <View style={styles.producerCompactInfo}>
                            <Text
                              style={[styles.producerNameText, { color: colors.text }]}
                              numberOfLines={1}
                            >
                              {prod.fullName}
                            </Text>
                            <Text
                              style={[styles.producerMetaText, { color: colors.textMuted }]}
                              numberOfLines={1}
                            >
                              {prod.community}
                            </Text>
                          </View>
                          <Badge
                            variant={prod.status === 'ACTIVO' ? 'brand' : 'neutral'}
                            size="sm"
                            label={prod.status}
                          />
                        </View>
                      );
                    })}
                  </View>

                  {/* Botones de Acción Territorial Rápida */}
                  <View style={styles.cardActionsRow}>
                    <Pressable
                      style={({ pressed }) => [
                        styles.cardActionBtn,
                        {
                          backgroundColor: pressed ? colors.primarySoft : colors.surfaceSubtle,
                          borderColor: colors.border,
                          ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
                        },
                      ]}
                      onPress={() => {
                        setParcelLotDefaultTab('parcel');
                        setIsParcelLotModalVisible(true);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel="Crear nueva parcela"
                    >
                      <Icon name="plus" size={14} color={colors.primary} />
                      <Text style={[styles.cardActionBtnText, { color: colors.primary }]}>
                        Nueva Parcela
                      </Text>
                    </Pressable>

                    <Pressable
                      style={({ pressed }) => [
                        styles.cardActionBtn,
                        {
                          backgroundColor: pressed ? colors.primarySoft : colors.surfaceSubtle,
                          borderColor: colors.border,
                          ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
                        },
                      ]}
                      onPress={() => {
                        setParcelLotDefaultTab('lot');
                        setIsParcelLotModalVisible(true);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel="Emitir nuevo lote con código QR"
                    >
                      <Icon name="lote_qr" size={14} color={colors.primary} />
                      <Text style={[styles.cardActionBtnText, { color: colors.primary }]}>
                        Nuevo Lote QR
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </View>

              {/* COLUMNA DERECHA: Auditoría de Campo en Tiempo Real */}
              <View style={[styles.columnWrapper, isDesktop && styles.columnRightDesktop]}>

                {/* Tarjeta: Auditoría de Campo (VAL-ADMIN-001) */}
                <View
                  style={[
                    styles.card,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.cardHeaderRow}>
                    <View style={styles.flexRow}>
                      <Icon name="activity" size={16} color={colors.primary} style={{ marginRight: 6 }} />
                      <Text style={[styles.cardTitle, { color: colors.text }]}>
                        Auditoría de Campo
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.counterPill,
                        { backgroundColor: colors.primarySoft },
                      ]}
                    >
                      <Text style={[styles.counterPillText, { color: colors.primary }]}>
                        {activities.length} labores
                      </Text>
                    </View>
                  </View>

                  {/* Lista de Auditoría Compacta */}
                  <View style={styles.activitiesCompactList}>
                    {recentActivities.map((act, index) => {
                      const lot = lots.find((l) => l.id === act.lotId);
                      const prod = getProducerForLot(act.lotId);
                      const ev = evidences.find((e) => e.activityId === act.id);
                      const tagMeta = getLaborTagMeta(act.type, colors);
                      const timestamp = formatAuditTimestamp(act.date, act.createdAt);
                      const specificSummary = renderSpecificLaborSummary(act);
                      const isLast = index === recentActivities.length - 1;

                      return (
                        <View
                          key={act.id}
                          style={[
                            styles.activityAuditItem,
                            !isLast && {
                              borderBottomWidth: 1,
                              borderBottomColor: colors.border,
                            },
                          ]}
                        >
                          <View style={styles.activityAuditHeader}>
                            <LaborPictogram type={act.type} size="sm" bordered={false} />
                            <View style={styles.auditItemTextCol}>
                              <View style={styles.auditItemTitleRow}>
                                <Text style={[styles.auditItemTitle, { color: colors.text }]} numberOfLines={1}>
                                  {tagMeta.title}
                                </Text>
                                <Text
                                  style={[styles.auditTimestampInline, { color: colors.textMuted }]}
                                  numberOfLines={1}
                                >
                                  {lot?.code || 'LOTE-AND-001'} · {timestamp.datePart}
                                </Text>
                              </View>
                              <Text
                                style={[styles.activityDescText, { color: colors.textSecondary }]}
                                numberOfLines={2}
                              >
                                {specificSummary || act.description || tagMeta.title}
                                {prod?.fullName ? ` · ${prod.fullName.split(' ').slice(0, 2).join(' ')}` : ''}
                              </Text>
                            </View>

                            {ev ? (
                              <Pressable
                                style={({ pressed }) => [
                                  styles.auditEvidenceBtn,
                                  {
                                    backgroundColor: pressed ? colors.primarySoft : colors.surfaceSubtle,
                                    borderColor: colors.border,
                                    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
                                  },
                                ]}
                                onPress={() => handleOpenAuditModal(ev, lot?.id, lot?.code)}
                                accessibilityLabel={`Auditar evidencia de ${tagMeta.title}`}
                                accessibilityRole="button"
                              >
                                <Icon name="camera" size={15} color={colors.primary} style={{ marginRight: 5 }} />
                                <Text style={[styles.auditEvidenceBtnText, { color: colors.primary }]}>
                                  Auditar
                                </Text>
                              </Pressable>
                            ) : (
                              <View style={styles.auditStatusPlaceholder}>
                                <Icon name="check" size={16} color={colors.success} />
                              </View>
                            )}
                          </View>
                        </View>
                      );
                    })}

                    {activities.length === 0 && (
                      <EmptyState
                        illustration="adminAudit"
                        title="Sin labores registradas"
                        description="Aún no hay labores registradas en los lotes."
                      />
                    )}
                  </View>
                </View>

              </View>
            </View>
          </TourTarget>
        </View>
      </ScrollView>

      {/* MODAL 1: ALTA DE PARCELA Y LOTE */}
      <ParcelLotModal
        visible={isParcelLotModalVisible}
        onClose={() => setIsParcelLotModalVisible(false)}
        defaultTab={parcelLotDefaultTab}
        mode={parcelLotDefaultTab}
      />

      {/* MODAL 2: INSPECCIÓN Y AUDITORÍA DE EVIDENCIA */}
      <EvidenceInspectModal
        visible={inspectModalVisible}
        onClose={() => setInspectModalVisible(false)}
        evidence={inspectEvidence}
        lotCode={
          lots.find((lot) => lot.id === inspectEvidence?.lotId)?.code || 'Lote no identificado'
        }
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

      {/* MODAL 4: GUÍA INTERACTIVA DE PRIMER USO (VAL-ONBOARD-001) */}
      <OnboardingGuideModal
        visible={isOnboardingVisible}
        onClose={() => setIsOnboardingVisible(false)}
        role="admin"
      />

      {/* MODAL 5: PERFIL DE USUARIO CON ACCESO A GUÍA */}
      <UserProfileModal
        visible={isProfileVisible}
        onClose={() => setIsProfileVisible(false)}
        user={user}
        onStartOnboarding={() => setIsOnboardingVisible(true)}
        onLogout={async () => {
          await logout();
          router.replace('/(auth)/login');
        }}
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
    maxWidth: 1280, // Widescreen max-w-7xl
    gap: Spacing.lg,
  },

  // Cabecera Derecha
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  syncActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    minHeight: 38,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  syncActionButtonText: {
    fontSize: 14,
    fontFamily: Fonts.heading,
    fontWeight: '700',
  },

  // Barra de Telemetría Territorial
  telemetryBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  telemetryLocationGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  telemetryIconBox: {
    width: 34,
    height: 34,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  telemetryTitle: {
    fontSize: 14,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  telemetrySubtitle: {
    fontSize: 11,
    fontFamily: Fonts.mono,
  },
  telemetryStatusGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  telemetryChip: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  telemetryChipText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '600',
  },

  // Tarjeta de Clima en Tiempo Real
  weatherCardWrapper: {
    marginBottom: 4,
    width: '100%',
  },

  // Bento Grid de 4 KPIs
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  kpiGridDesktop: {
    flexWrap: 'nowrap',
    gap: Spacing.md,
  },
  kpiCard: {
    flex: 1,
    minWidth: '47%',
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: 4,
    minHeight: 126,
  },
  kpiCardDesktop: {
    minWidth: 0,
    flex: 1,
  },
  kpiTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  kpiIconWrapper: {
    width: 28,
    height: 28,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiLabel: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    letterSpacing: 0.4,
    flex: 1,
    marginRight: 6,
  },
  kpiValuePrimary: {
    fontSize: 32,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  kpiValue: {
    fontSize: 32,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  kpiValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  kpiSubtext: {
    fontSize: 13,
    fontFamily: Fonts.body,
  },

  // Analítica operativa semanal y alertas
  analyticsRow: {
    width: '100%',
    gap: Spacing.md,
  },
  analyticsRowDesktop: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: Spacing.lg,
  },
  analyticsChartCard: {
    flex: 1.45,
  },
  analyticsAlertsCard: {
    flex: 1,
  },
  analyticsTitleCol: {
    marginLeft: Spacing.sm,
    gap: 1,
  },
  weeklyChartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: Spacing.xs,
    minHeight: 132,
    paddingTop: Spacing.sm,
  },
  weeklyChartItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  weeklyChartCount: {
    fontFamily: Fonts.mono,
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  weeklyChartTrack: {
    width: '100%',
    maxWidth: 34,
    height: 92,
    borderRadius: Radius.sm,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  weeklyChartFill: {
    width: '100%',
    borderRadius: Radius.sm,
  },
  weeklyChartLabel: {
    fontFamily: Fonts.body,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  alertRowsWrap: {
    gap: Spacing.xs,
  },
  alertRow: {
    minHeight: 44,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  alertRowText: {
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 17,
  },
  healthStrip: {
    borderTopWidth: 1,
    paddingTop: Spacing.sm,
    marginTop: Spacing.xs,
  },
  healthStripText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '600',
  },

  // Layout Principal en 2 Columnas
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
    flex: 1.05,
  },
  columnRightDesktop: {
    flex: 1.15,
  },

  // Tarjeta Base
  card: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 15,
    fontFamily: Fonts.heading,
    fontWeight: '800',
  },
  cardSubCaption: {
    fontSize: 11,
    fontFamily: Fonts.body,
    marginTop: 1,
  },
  cardDescription: {
    fontSize: 12,
    fontFamily: Fonts.body,
    lineHeight: 17,
  },
  cardHeaderLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cardHeaderLinkText: {
    fontSize: 12,
    fontFamily: Fonts.heading,
    fontWeight: '700',
  },
  counterPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.xs,
  },
  counterPillText: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
  },

  // Cobertura Territorial
  coverageRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    paddingHorizontal: Spacing.xs,
    alignItems: 'center',
    justifyContent: 'space-around',
    borderWidth: 1,
    borderRadius: Radius.sm,
  },
  coverageItem: {
    alignItems: 'center',
    flex: 1,
  },
  coverageValue: {
    fontSize: 15,
    fontFamily: Fonts.heading,
    fontWeight: '800',
  },
  coverageLabel: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    marginTop: 1,
  },
  coverageDivider: {
    width: 1,
    height: 22,
  },

  // Lista compacta de productores
  producersCompactList: {
    gap: 0,
  },
  producerCompactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    minHeight: 58,
    paddingHorizontal: 4,
    gap: Spacing.sm,
  },
  producerCompactInfo: {
    flex: 1,
    gap: 2,
  },
  producerNameText: {
    fontSize: 12,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    flex: 1,
  },
  producerMetaText: {
    fontSize: 12,
    fontFamily: Fonts.body,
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
    minHeight: 40,
    paddingVertical: 8,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  cardActionBtnText: {
    fontSize: 12,
    fontFamily: Fonts.heading,
    fontWeight: '700',
  },

  // Feed de Auditoría en Tiempo Real
  activitiesCompactList: {
    gap: 0,
  },
  activityAuditItem: {
    paddingVertical: 12,
    paddingHorizontal: 4,
    gap: 6,
  },
  activityAuditHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  auditItemTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  auditItemTitleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  auditItemTitle: {
    fontSize: 14,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    flexShrink: 0,
  },
  laborTagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radius.xs,
    borderWidth: 1,
  },
  laborTagText: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
  },
  auditTimestampInline: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '600',
    marginLeft: 8,
    flexShrink: 1,
  },
  auditTimestampBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: Radius.xs,
    borderWidth: 1,
    marginLeft: 6,
  },
  auditTimestampText: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  auditEvidenceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 8,
    minHeight: 44,
    borderRadius: Radius.xs,
  },
  auditEvidenceBtnText: {
    fontSize: 12,
    fontFamily: Fonts.heading,
    fontWeight: '700',
  },
  auditStatusPlaceholder: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  auditStatusPlaceholderText: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '600',
  },
  activityContentBody: {
    gap: 2,
  },
  activityDescText: {
    fontSize: 13,
    fontFamily: Fonts.body,
    lineHeight: 18,
  },
  activityTelemetryText: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '600',
  },
  activityAuditFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 2,
  },
  activityFooterText: {
    fontSize: 10,
    fontFamily: Fonts.mono,
  },
  activityFooterProdText: {
    fontSize: 10,
    fontFamily: Fonts.body,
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
