// expo/app/(productor)/index.tsx
// Panel de Campo para el Productor - AGRONEX OS (Andean Clarity System)
// Diseñado para agricultores en Andarapa: ergonomía táctil de campo, telemetría altitudinal (2,850 m s.n.m.),
// cero emojis, cero colores hardcodeados, cero layout shifts con skeletons geométricos.
// Conexión reactiva instantánea (0 ms de latencia visual) con el Snapshot y Outbox offline-first.

import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  ScrollView,
  Pressable,
  StyleSheet,
  Platform,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { useRouter, type Href } from 'expo-router';
import { useApp } from '../../src/context/AppProvider';
import { useToast } from '../../src/context/ToastContext';
import { useTheme } from '../../src/theme/ThemeProvider';
import { useResponsive } from '../../src/theme/useResponsive';
import { Radius, Spacing, Fonts, Shadows } from '../../src/theme/tokens';
import { ScalePresets, getSpringConfig, useReducedMotion } from '../../src/theme/motion';
import { Icon, type SemanticIconName } from '../../src/theme/icons';
import {
  Card,
  Badge,
  Button,
  EmptyState,
  Skeleton,
  SkeletonCard,
  CalligraphRNText as Text,
  SkeletonCircle,
  Header,
  TourTarget,
  IconPlate,
  ActionTile,
  LaborPictogram,
  SyncStatusPill,
  MotionFadeIn,
} from '../../src/components/ui';
import { OfflineBanner } from '../../src/components/OfflineBanner';
import { LaborThumbnail } from '../../src/components/LaborThumbnail';
import { useWeather } from '../../src/hooks/useWeather';
import { SelectLotModal } from '../../src/components/modals/SelectLotModal';
import { EvidenceInspectModal } from '../../src/components/modals/EvidenceInspectModal';
import { OnboardingGuideModal } from '../../src/components/modals/OnboardingGuideModal';
import { UserProfileModal } from '../../src/components/modals/UserProfileModal';
import { hasCompletedOnboarding } from '../../src/services/onboardingService';
import { useBranches } from '../../src/services/branchService';
import type { ThemeColors } from '../../src/theme/colors';
import { getTodayLimaKey } from '../../../packages/contracts/src';
import type {
  Evidence,
  Activity,
  ActivityType,
  CosechaData,
  RiegoData,
  FertilizacionData,
  PodaData,
  SanidadData,
  AplicacionInsumosData,
  PreparacionTerrenoData,
  SiembraData,
  DeshierboData,
  MantenimientoCultivoData,
  SeleccionData,
  ClasificacionData,
  PostcosechaData,
} from '../../../packages/contracts/src';

function triggerLightHaptic() {
  if (Platform.OS !== 'web') {
    try {
      const Haptics = require('expo-haptics');
      Haptics.impactAsync?.(Haptics.ImpactFeedbackStyle?.Light);
    } catch {
      // Entorno sin soporte de hápticos
    }
  }
}

interface LaborVisualMeta {
  title: string;
  iconName: SemanticIconName;
  color: string;
  bgColor: string;
}

const getLaborVisualMeta = (type: ActivityType, colors: ThemeColors): LaborVisualMeta => {
  switch (type) {
    case 'PREPARACION_TERRENO':
      return {
        title: 'Preparación de Terreno',
        iconName: 'agriculture',
        color: colors.primaryDark,
        bgColor: colors.warningSoft,
      };
    case 'SIEMBRA':
      return {
        title: 'Siembra',
        iconName: 'sprout',
        color: colors.primary,
        bgColor: colors.primarySoft,
      };
    case 'DESHIERBO':
      return {
        title: 'Deshierbo',
        iconName: 'tree',
        color: colors.warning,
        bgColor: colors.warningSoft,
      };
    case 'MANTENIMIENTO_CULTIVO':
      return {
        title: 'Mantenimiento de Cultivo',
        iconName: 'maintenance',
        color: colors.primaryDark,
        bgColor: colors.surfaceSubtle,
      };
    case 'SELECCION':
      return {
        title: 'Selección de Fruta',
        iconName: 'check_circle',
        color: colors.harvest,
        bgColor: colors.harvestSoft,
      };
    case 'CLASIFICACION':
      return {
        title: 'Clasificación por Calibre',
        iconName: 'package',
        color: colors.harvest,
        bgColor: colors.harvestSoft,
      };
    case 'COSECHA':
      return {
        title: 'Cosecha de Palta',
        iconName: 'harvest',
        color: colors.harvest,
        bgColor: colors.harvestSoft,
      };
    case 'RIEGO':
      return {
        title: 'Riego del Lote',
        iconName: 'irrigation',
        color: colors.irrigation,
        bgColor: colors.irrigationSoft,
      };
    case 'FERTILIZACION':
      return {
        title: 'Abonado / Biol',
        iconName: 'fertilizacion',
        color: colors.primary,
        bgColor: colors.primarySoft,
      };
    case 'PODA':
      return {
        title: 'Poda de Ramas',
        iconName: 'pruning',
        color: colors.pruning,
        bgColor: colors.pruningSoft,
      };
    case 'SANIDAD':
      return {
        title: 'Control de Plagas',
        iconName: 'pest',
        color: colors.danger,
        bgColor: colors.dangerSoft,
      };
    case 'POSTCOSECHA':
      return {
        title: 'Postcosecha y Almacén',
        iconName: 'postcosecha',
        color: colors.tertiary,
        bgColor: colors.tertiarySoft,
      };
    case 'APLICACION_INSUMOS':
      return {
        title: 'Aplicación de Insumo',
        iconName: 'insumos',
        color: colors.info,
        bgColor: colors.infoSoft,
      };
    default:
      return {
        title: 'Labor en Lote',
        iconName: 'arbol',
        color: colors.primary,
        bgColor: colors.surfaceSubtle,
      };
  }
};

const formatActivityDate = (dateStr: string) => {
  if (!dateStr) return 'Hoy';
  try {
    const dateKey = dateStr.slice(0, 10);
    if (dateKey === getTodayLimaKey()) {
      return 'Hoy';
    }
    const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
    const d = dateOnlyMatch
      ? new Date(Number(dateOnlyMatch[1]), Number(dateOnlyMatch[2]) - 1, Number(dateOnlyMatch[3]))
      : new Date(dateStr);
    const day = d.getDate().toString().padStart(2, '0');
    const month = d.toLocaleDateString('es-PE', { month: 'short' });
    return `${day} ${month}`;
  } catch {
    return dateStr;
  }
};

const renderSimpleActivityText = (act: Activity) => {
  switch (act.type) {
    case 'PREPARACION_TERRENO': {
      const d = act.specificData as PreparacionTerrenoData | undefined;
      if (d?.workType) {
        return `Preparación de terreno: ${d.workType.toLowerCase()} (${d.method.toLowerCase()})`;
      }
      return 'Preparación de terreno realizada';
    }
    case 'SIEMBRA': {
      const d = act.specificData as SiembraData | undefined;
      if (d?.plantsCount) {
        return `Siembra: ${d.plantsCount} plantas registradas`;
      }
      return 'Siembra o replante realizado';
    }
    case 'DESHIERBO': {
      const d = act.specificData as DeshierboData | undefined;
      if (d?.method) {
        return `Deshierbo por método ${d.method.toLowerCase()}`;
      }
      return 'Deshierbo realizado en el lote';
    }
    case 'MANTENIMIENTO_CULTIVO': {
      const d = act.specificData as MantenimientoCultivoData | undefined;
      if (d?.maintenanceType) {
        return `Mantenimiento del cultivo: ${d.maintenanceType.toLowerCase().replace(/_/g, ' ')}`;
      }
      return 'Mantenimiento del cultivo realizado';
    }
    case 'SELECCION': {
      const d = act.specificData as SeleccionData | undefined;
      if (d?.totalKg) {
        return `Selección de fruta: ${d.selectedKg || 0} kg aptos de ${d.totalKg} kg`;
      }
      return 'Selección de fruta realizada';
    }
    case 'CLASIFICACION': {
      const d = act.specificData as ClasificacionData | undefined;
      if (d?.totalKg) {
        return `Clasificación por calibre: ${d.totalKg} kg evaluados`;
      }
      return 'Clasificación por calibre realizada';
    }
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
        const methodLabel =
          d.method === 'GOTEO'
            ? 'goteo'
            : d.method === 'GRAVEDAD'
            ? 'gravedad'
            : d.method === 'ASPERSION'
            ? 'aspersión'
            : d.method === 'MICROASPERSION'
            ? 'microaspersión'
            : d.method === 'SURCOS'
            ? 'surcos'
            : 'otro método';
        const methodText = d.method ? ` por ${methodLabel}` : '';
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
        const pruningLabels: Record<string, string> = {
          FORMACION: 'de formación',
          MANTENIMIENTO: 'de mantenimiento',
          SANITARIA: 'sanitaria',
          REJUVENECIMIENTO: 'de rejuvenecimiento',
        };
        return `Poda ${pruningLabels[d.pruningType] || 'realizada'}`;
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
      const d = act.specificData as PostcosechaData | undefined;
      if (d?.processType) {
        return `Postcosecha: ${d.processType.toLowerCase()}`;
      }
      return act.description || 'Trabajo de postcosecha y almacenamiento';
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

/**
 * Componente Skeleton de Carga Geométrica con Cero Layout Shift
 */
function DashboardGeometricSkeleton({ isDesktop, isWidescreen }: { isDesktop: boolean; isWidescreen: boolean }) {
  const { colors } = useTheme();

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={[styles.skeletonHeader, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <SkeletonCircle size={36} />
          <View style={{ gap: 6 }}>
            <Skeleton width={130} height={16} borderRadius="xs" />
            <Skeleton width={180} height={12} borderRadius="xs" />
          </View>
        </View>
        <SkeletonCircle size={36} />
      </View>

      <View style={[styles.telemetryBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <View style={[styles.telemetryInner, isDesktop && styles.telemetryInnerDesktop]}>
          <View style={styles.telemetrySegment}>
            <Skeleton width={96} height={16} borderRadius="xs" />
          </View>
          <View style={[styles.telemetryDivider, { backgroundColor: colors.border }]} />
          <View style={styles.telemetrySegment}>
            <Skeleton width={96} height={16} borderRadius="xs" />
          </View>
          <View style={[styles.telemetryDivider, { backgroundColor: colors.border }]} />
          <View style={styles.telemetrySegment}>
            <Skeleton width={80} height={16} borderRadius="xs" />
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.canvas, isDesktop && styles.canvasDesktop, isWidescreen && styles.canvasWidescreen]}>
          <View style={[styles.columnWrapper, isWidescreen && styles.columnLeftDesktop]}>
            <SkeletonCard height={116} borderRadius="lg" padding={Spacing.md}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ gap: 6 }}>
                  <Skeleton width={95} height={11} borderRadius="xs" />
                  <Skeleton width={140} height={18} borderRadius="xs" />
                </View>
                <Skeleton width={65} height={24} borderRadius="full" />
              </View>
            </SkeletonCard>

            <Skeleton height={64} borderRadius="lg" />

            <SkeletonCard height={140} borderRadius="lg" padding={Spacing.md}>
              <Skeleton width={160} height={14} borderRadius="xs" style={{ marginBottom: 14 }} />
              <View style={{ flexDirection: 'row', gap: 16 }}>
                <View style={{ flex: 1, gap: 6 }}>
                  <Skeleton width={90} height={11} borderRadius="xs" />
                  <Skeleton width={70} height={24} borderRadius="xs" />
                </View>
                <View style={{ flex: 1, gap: 6 }}>
                  <Skeleton width={90} height={11} borderRadius="xs" />
                  <Skeleton width={50} height={24} borderRadius="xs" />
                </View>
              </View>
            </SkeletonCard>
          </View>

          <View style={[styles.columnWrapper, isWidescreen && styles.columnRightDesktop]}>
            <SkeletonCard height={340} borderRadius="lg" padding={Spacing.md}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <Skeleton width={140} height={16} borderRadius="xs" />
                <Skeleton width={70} height={12} borderRadius="xs" />
              </View>
              <View style={{ gap: 12 }}>
                {[1, 2, 3].map((i) => (
                  <View
                    key={i}
                    style={{
                      flexDirection: 'row',
                      gap: 12,
                      alignItems: 'center',
                      paddingVertical: 10,
                    }}
                  >
                    <SkeletonCircle size={36} />
                    <View style={{ flex: 1, gap: 6 }}>
                      <Skeleton width={110} height={13} borderRadius="xs" />
                      <Skeleton width="75%" height={11} borderRadius="xs" />
                    </View>
                  </View>
                ))}
              </View>
            </SkeletonCard>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

/**
 * Botón Hero Táctil de Campo (Acción Primaria de Registro)
 */
function HeroRecordLaborButton({
  onPress,
}: {
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const scale = useSharedValue<number>(ScalePresets.normal);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(ScalePresets.cardPressed, getSpringConfig('press', reducedMotion));
    triggerLightHaptic();
  };

  const handlePressOut = () => {
    scale.value = withSpring(ScalePresets.normal, getSpringConfig('press', reducedMotion));
  };

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        testID="hero-record-labor-btn"
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={({ pressed }) => [
          styles.heroRecordBtn,
          Shadows.activeCard,
          {
            backgroundColor: pressed ? colors.primaryDark : colors.primary,
          },
        ]}
        accessibilityRole="button"
        accessibilityLabel="Registrar Labor en el cuaderno de campo"
      >
        <View style={styles.heroBtnLeft}>
          <View
            style={[
              styles.heroBtnIconBox,
              {
                backgroundColor: `${colors.onPrimary}24`,
              },
            ]}
          >
            <Icon name="plus" size={34} color={colors.onPrimary} />
          </View>
          <View style={styles.heroBtnTextCol}>
            <Text style={[styles.heroBtnTitle, { color: colors.onPrimary }]}>
              Registrar labor
            </Text>
            <Text style={[styles.heroBtnSubtitle, { color: colors.onPrimaryContainer }]}>
              Toca aquí para anotar tu trabajo
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.heroBtnArrowChip,
            { backgroundColor: `${colors.onPrimary}24` },
          ]}
        >
          <Icon name="arrow_right" size={17} color={colors.onPrimary} />
        </View>
      </Pressable>
    </Animated.View>
  );
}

export default function ProductorDashboard() {
  const router = useRouter();
  const { colors } = useTheme();
  const { isDesktop, isWidescreen, width } = useResponsive();
  const { activeBranch } = useBranches();
  const toast = useToast();
  const {
    user,
    snapshot,
    isOnline,
    isSyncing,
    pendingSyncCount,
    rejectedCount,
    lastSyncTime,
    syncNow,
    isLoadingSession,
    logout,
  } = useApp();

  const producer = snapshot?.producers.find((p) => p.dni === user?.dni) || snapshot?.producers[0];
  const parcels = snapshot?.parcels || [];
  const lots = snapshot?.lots || [];
  const activities = snapshot?.activities || [];
  const evidences = snapshot?.evidences || [];

  // Lote Activo Seleccionado: la selección manual se deriva contra el snapshot canónico.
  // Si la selección persistida no existe en el snapshot (p. ej. arranque inicial), se usa el primer lote disponible.
  const [selectedLotId, setSelectedLotId] = useState<string>('');
  const [isLotModalVisible, setIsLotModalVisible] = useState(false);

  const effectiveLotId = lots.some((l) => l.id === selectedLotId)
    ? selectedLotId
    : lots[0]?.id || '';
  const activeLot = lots.find((l) => l.id === effectiveLotId);
  const activeParcel = parcels.find((p) => p.id === activeLot?.parcelId) || parcels[0];
  const altitudeMsnm = activeParcel?.altitudeMsnm || activeBranch.altitudeMsnm;

  // Telemetría Meteorológica en Tiempo Real (Open-Meteo & Resiliencia Offline-First)
  const {
    weather,
    isRefreshing: isWeatherRefreshing,
    isCached: isWeatherCached,
    refetch: refetchWeather,
  } = useWeather({
    isOnline,
    latitude: activeParcel?.latitude ?? activeBranch.latitude,
    longitude: activeParcel?.longitude ?? activeBranch.longitude,
    refreshIntervalMs: 60000,
  });

  // Reloj reactivo cada 30s para mantener actualizado el indicador de sincronización en tiempo real
  const [liveTick, setLiveTick] = useState<number>(0);
  useEffect(() => {
    const timer = setInterval(() => {
      setLiveTick((prev) => prev + 1);
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  // Modal de Inspección de Evidencia Fotográfica
  const [inspectModalVisible, setInspectModalVisible] = useState(false);
  const [inspectEvidence, setInspectEvidence] = useState<Evidence | null>(null);

  // Modales de Guía de Primer Uso y Perfil de Usuario (VAL-ONBOARD-001)
  const [isOnboardingVisible, setIsOnboardingVisible] = useState(false);
  const [isProfileModalVisible, setIsProfileModalVisible] = useState(false);

  useEffect(() => {
    let isMounted = true;
    hasCompletedOnboarding('productor').then((completed) => {
      if (isMounted && !completed) {
        setIsOnboardingVisible(true);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const weatherTempLabel = weather ? `${Math.round(weather.temperature)}°` : '19°';
  const weatherConditionLabel = useMemo(() => {
    const raw = weather?.conditionText || 'Soleado';
    if (!isDesktop && raw.toLowerCase() === 'cielo despejado') {
      return 'Despejado';
    }
    if (!isDesktop && raw.toLowerCase() === 'parcialmente nublado') {
      return 'Parc. nublado';
    }
    if (!isDesktop && raw.toLowerCase() === 'mayormente despejado') {
      return 'Despejado';
    }
    return raw;
  }, [weather?.conditionText, isDesktop]);

  // Estado unificado e interactivo Online / Offline y Sincronización en Tiempo Real
  const realtimeConnectivityMeta = useMemo(() => {
    if (isSyncing || isWeatherRefreshing) {
      return {
        label: 'Sincronizando',
        iconName: 'sync' as SemanticIconName,
        dotColor: colors.primaryText,
        textColor: colors.primaryText,
        mode: 'syncing' as const,
      };
    }

    if (!isOnline) {
      const offlineLabel =
        pendingSyncCount > 0 ? `Local (${pendingSyncCount})` : 'Sin señal';
      return {
        label: offlineLabel,
        iconName: 'wifi_off' as SemanticIconName,
        dotColor: colors.warning,
        textColor: colors.warning,
        mode: 'offline' as const,
      };
    }

    if (rejectedCount > 0) {
      return {
        label: `Revisar (${rejectedCount})`,
        iconName: 'alert_circle' as SemanticIconName,
        dotColor: colors.danger,
        textColor: colors.danger,
        mode: 'attention' as const,
      };
    }

    if (pendingSyncCount > 0) {
      return {
        label: `Pendientes (${pendingSyncCount})`,
        iconName: 'sync' as SemanticIconName,
        dotColor: colors.warning,
        textColor: colors.warning,
        mode: 'pending' as const,
      };
    }

    return {
      label: 'En línea',
      iconName: 'wifi' as SemanticIconName,
      dotColor: colors.online,
      textColor: colors.primaryText,
      mode: 'online' as const,
    };
  }, [
    isSyncing,
    isWeatherRefreshing,
    isOnline,
    rejectedCount,
    pendingSyncCount,
    lastSyncTime,
    liveTick,
    colors,
  ]);

  const handleWeatherTelemetryPress = async () => {
    triggerLightHaptic();
    if (!isOnline) {
      toast.info(
        'Clima en modo local',
        `Mostrando lectura guardada (${weatherTempLabel} • ${weather?.conditionText || 'Soleado'}).`
      );
      return;
    }
    await refetchWeather();
    toast.success(
      'Clima actualizado',
      `${weatherTempLabel} • ${weather?.conditionText || 'Cielo despejado'} en Andarapa.`
    );
  };

  const handleConnectivityControlPress = async () => {
    triggerLightHaptic();
    if (!isOnline || rejectedCount > 0) {
      router.push('/(productor)/offline-queue' as Href);
      return;
    }
    await Promise.all([syncNow(), refetchWeather()]);
  };

  // Actividades filtradas por lote activo (Reductor optimista con 0 ms de latencia visual)
  const displayActivities = useMemo(() => {
    const lotFiltered = activities.filter((a) => !effectiveLotId || a.lotId === effectiveLotId);
    return lotFiltered.sort(
      (a, b) => new Date(b.date || b.createdAt).getTime() - new Date(a.date || a.createdAt).getTime()
    );
  }, [activities, effectiveLotId]);

  // Resumen agronómico y productivo del lote activo
  const productionMetrics = useMemo(() => {
    const lotActivities = activities.filter((a) => !effectiveLotId || a.lotId === effectiveLotId);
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
  }, [activities, effectiveLotId]);

  // Si aún se está restaurando la sesión o no hay snapshot inicial, renderizar el skeleton geométrico
  if (isLoadingSession || !snapshot) {
    return <DashboardGeometricSkeleton isDesktop={isDesktop} isWidescreen={isWidescreen} />;
  }

  // Saludo personalizado del productor
  const fullName = user?.name || producer?.fullName || 'Productor';
  const isDonFortunato = fullName.toLowerCase().includes('fortunato');
  const firstName = isDonFortunato ? 'Don Fortunato' : fullName.split(' ')[0];

  const locationSubtitle = activeParcel?.name
    ? activeParcel.name.toLowerCase().startsWith('parcela')
      ? `${activeParcel.name} • ${activeBranch.name}`
      : `Parcela ${activeParcel.name} • ${activeBranch.name}`
    : `${activeBranch.name}, ${activeBranch.region}`;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* 1. Header Unificado con Saludo Personalizado */}
      <Header
        greeting={`Hola, ${firstName}`}
        subtitle={locationSubtitle}
        showAvatar={true}
        showThemeToggle={true}
        onHelpTourPress={() => setIsOnboardingVisible(true)}
        onAvatarPress={() => setIsProfileModalVisible(true)}
      />

      {/* 2. Barra Minimalista y Simétrica de Telemetría (3 Segmentos Equilibrados) */}
      <View
        testID="dashboard-telemetry-bar"
        style={[
          styles.telemetryBar,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={[styles.telemetryInner, isDesktop && styles.telemetryInnerDesktop]}>
          {/* Segmento 1: Clima en Tiempo Real */}
          <Pressable
            testID="telemetry-weather-btn"
            onPress={handleWeatherTelemetryPress}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={`Clima actual: ${weatherTempLabel}, ${weatherConditionLabel}. Toca para actualizar en tiempo real`}
            style={({ pressed }) => [
              styles.telemetrySegment,
              isDesktop && styles.telemetrySegmentDesktop,
              pressed && { opacity: 0.72 },
            ]}
          >
            <IconPlate
              iconName={weather?.iconName || 'sun'}
              tone="harvest"
              size="sm"
              bordered={false}
            />
            <Text style={[styles.telemetryPrimaryValue, { color: colors.text }]}>
              {weatherTempLabel}
            </Text>
            {width >= 560 ? (
              <Text
                style={[styles.telemetrySecondaryLabel, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                {weatherConditionLabel}
              </Text>
            ) : null}
          </Pressable>

          <View style={[styles.telemetryDivider, { backgroundColor: colors.borderStrong }]} />

          {/* Segmento 2: Altitud Andina (RN-04) */}
          <View style={[styles.telemetrySegment, isDesktop && styles.telemetrySegmentDesktop]}>
            <IconPlate iconName="mountain" tone="primary" size="sm" bordered={false} />
            <Text
              style={[styles.telemetryPrimaryValue, { color: colors.textSecondary }]}
              numberOfLines={1}
            >
              {width >= 560
                ? `${altitudeMsnm.toLocaleString('es-PE')} m s.n.m.`
                : `${altitudeMsnm.toLocaleString('es-PE')} m`}
            </Text>
          </View>

          <View style={[styles.telemetryDivider, { backgroundColor: colors.borderStrong }]} />

          {/* Segmento 3: Estado Online / Offline en Tiempo Real */}
          <Pressable
            testID="telemetry-connectivity-pill"
            onPress={handleConnectivityControlPress}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={`Estado de conexión y sincronización: ${realtimeConnectivityMeta.label}. Toca para sincronizar o ver cola offline`}
            style={({ pressed }) => [
              styles.telemetrySegment,
              isDesktop && styles.telemetrySegmentDesktop,
              pressed && { opacity: 0.75 },
            ]}
          >
            <SyncStatusPill
              compact
              state={
                realtimeConnectivityMeta.mode === 'syncing' || realtimeConnectivityMeta.mode === 'pending'
                  ? 'pending'
                  : realtimeConnectivityMeta.mode === 'attention'
                  ? 'error'
                  : realtimeConnectivityMeta.mode === 'offline'
                  ? pendingSyncCount > 0
                    ? 'local'
                    : 'offline'
                  : 'synced'
              }
              label={
                realtimeConnectivityMeta.mode === 'syncing'
                  ? 'Enviando'
                  : realtimeConnectivityMeta.mode === 'attention'
                  ? 'Revisar'
                  : realtimeConnectivityMeta.mode === 'offline'
                  ? pendingSyncCount > 0
                    ? 'En el teléfono'
                    : 'Sin señal'
                  : realtimeConnectivityMeta.mode === 'pending'
                  ? 'Por enviar'
                  : 'Enviado'
              }
            />
          </Pressable>
        </View>
      </View>

      {/* 3. Alerta de Sincronización en Campo si aplica */}
      <OfflineBanner />

      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.canvas, isDesktop && styles.canvasDesktop, isWidescreen && styles.canvasWidescreen]}>
          {/* COLUMNA IZQUIERDA: Lote Activo, CTA de Registro y Métricas */}
          <View style={[styles.columnWrapper, isWidescreen && styles.columnLeftDesktop]}>
            {/* Tarjeta de Parcela y Lote Activo */}
            <MotionFadeIn duration={170} distance={10}>
              <TourTarget id="prod-lot-card" padding={6} radius={16}>
              <Card
                variant="default"
                padding={Spacing.md}
                radius="lg"
                style={styles.lotHeroCard}
              >
                <Pressable
                  onPress={() => router.push(`/(productor)/lot/${activeLot?.id || '1'}` as Href)}
                  style={({ pressed }) => [
                    styles.lotMainButton,
                    pressed && { backgroundColor: colors.surfaceSubtle },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Ver lote y QR de ${activeParcel?.name || 'la parcela activa'}`}
                >
                  <IconPlate iconName="parcela" tone="neutral" size="md" bordered={false} />
                  <View style={styles.lotTitleGroup}>
                    <Text style={[styles.lotHeroCode, { color: colors.textMuted }]}>
                      {activeLot?.code || 'LOTE-AND-001'}
                    </Text>
                    <Text style={[styles.lotParcelName, { color: colors.text }]} numberOfLines={1}>
                      {activeParcel?.name || 'Parcela activa'}
                    </Text>
                    <Text style={[styles.lotDetailText, { color: colors.textSecondary }]} numberOfLines={1}>
                      {activeLot?.treeCount || 0} plantas • Palto {activeLot?.variety ? activeLot.variety.charAt(0).toUpperCase() + activeLot.variety.slice(1).toLowerCase() : 'Hass'}
                    </Text>
                  </View>
                  <Icon name="chevron_right" size={20} color={colors.textMuted} />
                </Pressable>

                <View style={[styles.lotActionsRow, { borderTopColor: colors.border }]}>
                  <Pressable
                    onPress={() => setIsLotModalVisible(true)}
                    style={({ pressed }) => [
                      styles.lotInlineAction,
                      pressed && { opacity: 0.7 },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Cambiar de lote"
                  >
                    <Icon name="swap" size={16} color={colors.primaryText} />
                    <Text style={[styles.lotInlineActionText, { color: colors.primaryText }]}>
                      Cambiar lote
                    </Text>
                  </Pressable>

                  <Badge variant="online" size="sm" label="Activo" />
                </View>
              </Card>
              </TourTarget>
            </MotionFadeIn>

            <MotionFadeIn duration={210} distance={12}>
              <TourTarget id="prod-cta-section" padding={4} radius={16}>
              {/* BOTÓN PRINCIPAL HERO: REGISTRAR LABOR */}
              <HeroRecordLaborButton
                onPress={() =>
                  router.push({
                    pathname: '/(productor)/register-activity',
                    params: { lotId: activeLot?.id || effectiveLotId },
                  } as any)
                }
              />
              </TourTarget>
            </MotionFadeIn>

            <MotionFadeIn duration={240} distance={12}>
              <ActionTile
                title="Certificaciones"
                subtitle="Revisa requisitos y evidencias"
                iconName="shield-check"
                tone="primary"
                compact
                onPress={() => router.push('/(productor)/certifications' as Href)}
                accessibilityLabel="Abrir autoevaluación de certificaciones"
              />
            </MotionFadeIn>

            {/* Resumen de Producción del Lote Activo */}
            <MotionFadeIn duration={270} distance={12}>
              <Card
              variant="default"
              padding={Spacing.md}
              radius="lg"
              style={styles.summaryCard}
            >
                <View style={styles.summaryHeader}>
                  <Text style={[styles.summaryTitle, { color: colors.text }]}>
                    Resumen de Producción
                  </Text>
                  {productionMetrics.hasDryMatterData && (
                    <Badge
                      variant={productionMetrics.isDryMatterOptimal ? 'success' : 'warning'}
                      size="sm"
                      label={`${productionMetrics.avgDryMatter}% M.S.`}
                      iconName="check_circle"
                    />
                  )}
                </View>

                <View style={[styles.summaryTilesRow, { borderTopColor: colors.border }]}>
                  <View style={[styles.summaryTile, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
                    <LaborPictogram type="COSECHA" size="sm" bordered={false} />
                    <Text style={[styles.summaryTileNumber, { color: colors.text }]}>
                      {productionMetrics.totalHarvestKg}
                      <Text style={[styles.summaryTileUnit, { color: colors.textSecondary }]}> kg</Text>
                    </Text>
                    <Text style={[styles.summaryTileLabel, { color: colors.textSecondary }]}>
                      {productionMetrics.totalHarvestBoxes === 1
                        ? 'en 1 jaba'
                        : `en ${productionMetrics.totalHarvestBoxes} jabas`}
                    </Text>
                  </View>

                  <View style={[styles.summaryTile, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
                    <IconPlate iconName="check" tone="success" size="sm" shape="circle" bordered={false} />
                    <Text style={[styles.summaryTileNumber, { color: colors.text }]}>
                      {productionMetrics.totalLabors}
                    </Text>
                    <Text style={[styles.summaryTileLabel, { color: colors.textSecondary }]}>
                      labores hechas
                    </Text>
                  </View>

                  <Pressable
                    onPress={() => router.push('/(productor)/offline-queue' as Href)}
                    style={({ pressed }) => [
                      styles.summaryTile,
                      {
                        backgroundColor: pressed ? colors.syncSoft : colors.surfaceSubtle,
                        borderColor: pendingSyncCount > 0 ? colors.sync : colors.border,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`${pendingSyncCount} labores por enviar. Abrir cola de sincronización`}
                  >
                    <IconPlate iconName="sync" tone="sync" size="sm" bordered={false} />
                    <Text style={[styles.summaryTileNumber, { color: pendingSyncCount > 0 ? colors.sync : colors.text }]}>
                      {pendingSyncCount}
                    </Text>
                    <Text style={[styles.summaryTileLabel, { color: colors.textSecondary }]}>
                      por enviar
                    </Text>
                  </Pressable>
                </View>
              </Card>
            </MotionFadeIn>
          </View>

          {/* COLUMNA DERECHA: Últimas Labores */}
          <View style={[styles.columnWrapper, isWidescreen && styles.columnRightDesktop]}>
            <MotionFadeIn duration={300} distance={14}>
              <Card
              variant="default"
              padding={Spacing.md}
              radius="lg"
              style={styles.historyCard}
            >
              <View style={styles.historyHeader}>
                <Text style={[styles.historyTitle, { color: colors.text }]}>
                  Últimas Labores
                </Text>
                {displayActivities.length > 0 ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onPress={() => router.push(`/(productor)/lot/${activeLot?.id || '1'}` as Href)}
                    accessibilityLabel="Ver todas las labores del lote"
                  >
                    Ver todas ({displayActivities.length})
                  </Button>
                ) : null}
              </View>

              {displayActivities.length === 0 ? (
                <View style={styles.historyEmptyWrap}>
                  <EmptyState
                    illustration="emptyFieldNotebook"
                    title="Aún no tienes trabajos anotados"
                    description="Toca el botón Registrar Labor cuando termines de regar, abonar o cosechar."
                    actionLabel="Anotar mi primer trabajo"
                    onAction={() =>
                      router.push({
                        pathname: '/(productor)/register-activity',
                        params: { lotId: activeLot?.id || effectiveLotId },
                      } as any)
                    }
                    compact={false}
                  />
                </View>
              ) : (
                <View style={styles.historyList}>
                  {displayActivities.slice(0, 5).map((act) => {
                    const cfg = getLaborVisualMeta(act.type, colors);
                    const matchedEvidence = evidences.find((e) => e.activityId === act.id);
                    const photoUri = matchedEvidence?.remoteUrl || matchedEvidence?.localUri;

                    return (
                      <Pressable
                        key={act.id}
                        style={({ pressed }) => [
                          styles.historyItemRow,
                          {
                            borderTopColor: colors.border,
                            backgroundColor: pressed ? colors.surfaceSubtle : 'transparent',
                          },
                        ]}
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
                        <View
                          style={[
                            styles.laborThumbnailWrap,
                            {
                              backgroundColor: photoUri ? colors.surfaceSubtle : cfg.bgColor,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          {photoUri ? (
                            <LaborThumbnail
                              photoUri={photoUri}
                              type={act.type}
                              size={40}
                              borderRadius={Radius.sm}
                            />
                          ) : (
                            <LaborPictogram type={act.type} size="sm" bordered={false} />
                          )}
                        </View>

                        <View style={styles.historyItemTextCol}>
                          <View style={styles.historyItemTitleRow}>
                            <Text
                              style={[styles.historyItemTitle, { color: colors.text }]}
                              numberOfLines={1}
                            >
                              {cfg.title}
                            </Text>
                            {photoUri ? (
                              <Icon name="camera" size={12} color={colors.primaryText} />
                            ) : null}
                          </View>
                          <Text
                            style={[styles.historyItemBody, { color: colors.textSecondary }]}
                            numberOfLines={1}
                          >
                            {renderSimpleActivityText(act)}
                          </Text>
                        </View>

                        <View style={styles.historyItemRight}>
                          <Text style={[styles.dateText, { color: colors.textMuted }]}>
                            {formatActivityDate(act.date || act.createdAt)}
                          </Text>
                          <Icon name="chevron_right" size={16} color={colors.textMuted} />
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              )}
              </Card>
            </MotionFadeIn>
          </View>
        </View>
      </ScrollView>

      {/* MODAL 1: SELECTOR DE LOTE ACTIVO */}
      <SelectLotModal
        visible={isLotModalVisible}
        onClose={() => setIsLotModalVisible(false)}
        lots={lots}
        selectedLotId={effectiveLotId}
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

      {/* MODAL 3: GUÍA INTERACTIVA DE PRIMER USO (VAL-ONBOARD-001) */}
      <OnboardingGuideModal
        visible={isOnboardingVisible}
        onClose={() => setIsOnboardingVisible(false)}
        role="productor"
      />

      {/* MODAL 4: PERFIL DE USUARIO CON ACCESO A GUÍA */}
      <UserProfileModal
        visible={isProfileModalVisible}
        onClose={() => setIsProfileModalVisible(false)}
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
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xl,
    alignItems: 'center',
    flexGrow: 1,
  },
  contentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
  },
  canvas: {
    width: '100%',
    maxWidth: 640,
    gap: Spacing.md,
    flex: 1,
  },
  canvasDesktop: {
    maxWidth: 760,
  },
  canvasWidescreen: {
    maxWidth: 1280,
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: Spacing.xl,
  },
  columnWrapper: {
    width: '100%',
    gap: Spacing.md,
  },
  columnLeftDesktop: {
    flex: 5,
    gap: Spacing.lg,
  },
  columnRightDesktop: {
    flex: 7,
    gap: Spacing.md,
  },

  // Barra Minimalista y Simétrica de Telemetría (3 Segmentos Equilibrados)
  telemetryBar: {
    borderBottomWidth: 1,
    minHeight: 62,
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: Spacing.sm,
    zIndex: 10,
  },
  telemetryInner: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  telemetryInnerDesktop: {
    maxWidth: 1280,
    justifyContent: 'center',
    gap: 28,
  },
  telemetrySegment: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 4,
    minWidth: 0,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  telemetrySegmentDesktop: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 'auto' as any,
    paddingHorizontal: 0,
  },
  telemetryPrimaryValue: {
    fontFamily: Fonts.mono,
    fontSize: 18,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.1,
  },
  telemetrySecondaryLabel: {
    fontFamily: Fonts.body,
    fontSize: 13,
    fontWeight: '600',
    flexShrink: 1,
  },
  telemetryDivider: {
    width: 1,
    height: 16,
    flexShrink: 0,
  },
  telemetryStatusDot: {
    width: 7,
    height: 7,
    borderRadius: Radius.full,
    flexShrink: 0,
  },
  telemetryStatusText: {
    fontFamily: Fonts.body,
    fontSize: 12.5,
    fontWeight: '600',
    letterSpacing: -0.1,
  },

  // Tarjeta de Parcela y Lote Activo
  lotHeroCard: {
    width: '100%',
    gap: Spacing.sm,
  },
  lotMainButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    minHeight: 68,
    borderRadius: Radius.md,
    marginHorizontal: -Spacing.xs,
    paddingHorizontal: Spacing.xs,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  lotTitleGroup: {
    flex: 1,
    gap: 2,
  },
  lotCodeRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  lotHeroCode: {
    fontFamily: Fonts.mono,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.1,
    fontVariant: ['tabular-nums'],
  },
  lotParcelName: {
    fontFamily: Fonts.heading,
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 23,
  },
  lotVarietyText: {
    fontFamily: Fonts.body,
    fontSize: 13,
    fontWeight: '500',
  },
  lotDetailText: {
    fontFamily: Fonts.body,
    fontSize: 13,
    fontWeight: '500',
    marginTop: 1,
  },
  lotActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: Spacing.sm,
    marginTop: Spacing.xs,
  },
  lotInlineAction: {
    flexShrink: 0,
    paddingHorizontal: Spacing.sm,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: Radius.sm,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  lotInlineActionText: {
    fontFamily: Fonts.body,
    fontSize: 13,
    fontWeight: '600',
  },
  lotActionDivider: {
    width: 1,
    height: 20,
  },

  // Hero CTA Botón Principal
  heroRecordBtn: {
    minHeight: 112,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.base,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  heroBtnLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.base,
    flex: 1,
  },
  heroBtnIconBox: {
    width: 64,
    height: 64,
    borderRadius: Radius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroBtnTextCol: {
    justifyContent: 'center',
    flex: 1,
  },
  heroBtnTitle: {
    fontFamily: Fonts.heading,
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 26,
    letterSpacing: 0.2,
  },
  heroBtnSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 14,
    marginTop: 3,
    fontWeight: '400',
  },
  heroBtnArrowChip: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: Spacing.sm,
  },

  // Acceso directo a autoevaluación de certificaciones
  certificationShortcut: {
    minHeight: 64,
    borderWidth: 1,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  certificationShortcutIcon: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  certificationShortcutTextCol: {
    flex: 1,
    gap: 2,
  },
  certificationShortcutTitle: {
    fontFamily: Fonts.heading,
    fontSize: 13,
    fontWeight: '700',
  },
  certificationShortcutSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 11,
    lineHeight: 15,
  },

  // Resumen de Producción
  summaryCard: {
    width: '100%',
    gap: Spacing.sm,
  },
  summaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryTitle: {
    fontFamily: Fonts.heading,
    fontSize: 14,
    fontWeight: '600',
  },
  summaryTilesRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    borderTopWidth: 1,
    paddingTop: Spacing.md,
  },
  summaryTile: {
    flex: 1,
    minHeight: 112,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    alignItems: 'flex-start',
    justifyContent: 'center',
    gap: 5,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  summaryTileNumber: {
    fontFamily: Fonts.heading,
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 30,
    fontVariant: ['tabular-nums'],
  },
  summaryTileUnit: {
    fontFamily: Fonts.body,
    fontSize: 15,
    fontWeight: '700',
  },
  summaryTileLabel: {
    fontFamily: Fonts.body,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 16,
  },
  summaryStrip: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderTopWidth: 1,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xs,
  },
  summaryMetricCol: {
    flex: 1,
    justifyContent: 'center',
    gap: 2,
  },
  summaryVerticalHairline: {
    width: 1,
    marginHorizontal: Spacing.lg,
  },
  summaryMetricLabel: {
    fontFamily: Fonts.body,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  summaryMetricValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
    marginTop: 5,
  },
  summaryNumber: {
    fontFamily: Fonts.mono,
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 28,
    fontVariant: ['tabular-nums'],
  },
  summaryUnitInline: {
    fontFamily: Fonts.body,
    fontSize: 12.5,
    fontWeight: '500',
  },
  summarySub: {
    fontFamily: Fonts.body,
    fontSize: 12,
    marginTop: 3,
  },

  // Últimas Labores
  historyCard: {
    width: '100%',
    gap: Spacing.xs,
    flex: 1,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  historyTitle: {
    fontFamily: Fonts.heading,
    fontSize: 14,
    fontWeight: '600',
  },
  historyList: {
    width: '100%',
  },
  historyItemRow: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    borderTopWidth: 1,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  laborThumbnailWrap: {
    width: 40,
    height: 40,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  historyItemTextCol: {
    flex: 1,
    gap: 2,
  },
  historyItemTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  historyItemTitle: {
    fontFamily: Fonts.heading,
    fontSize: 13.5,
    fontWeight: '600',
  },
  historyItemBody: {
    fontFamily: Fonts.body,
    fontSize: 12.5,
    lineHeight: 17,
  },
  historyItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dateText: {
    fontFamily: Fonts.mono,
    fontSize: 11,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  historyEmptyWrap: {
    flex: 1,
    justifyContent: 'center',
    minHeight: 280,
  },
  historyEmptyIconBox: {
    width: 56,
    height: 56,
    borderRadius: Radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Skeleton de Header
  skeletonHeader: {
    height: 58,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
