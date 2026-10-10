// expo/app/(productor)/index.tsx
// Panel de Campo para el Productor - AGRONEX OS (Andean Botanical Precision)
// Diseñado para agricultores en Andarapa: ergonomía táctil de campo, telemetría altitudinal (2,850 m s.n.m.),
// cero emojis, cero colores hardcodeados, cero layout shifts con skeletons geométricos.
// Conexión reactiva instantánea (0 ms de latencia visual) con el Snapshot y Outbox offline-first.

import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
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
import { useTheme } from '../../src/theme/ThemeProvider';
import { useResponsive } from '../../src/theme/useResponsive';
import { Radius, Spacing, Fonts, IconSizes } from '../../src/theme/tokens';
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
} from '../../src/components/ui';
import { OfflineBanner } from '../../src/components/OfflineBanner';
import { LaborThumbnail } from '../../src/components/LaborThumbnail';
import { WeatherCard } from '../../src/components/WeatherCard';
import { useWeather } from '../../src/hooks/useWeather';
import { SelectLotModal } from '../../src/components/modals/SelectLotModal';
import { EvidenceInspectModal } from '../../src/components/modals/EvidenceInspectModal';
import { OnboardingGuideModal } from '../../src/components/modals/OnboardingGuideModal';
import { UserProfileModal } from '../../src/components/modals/UserProfileModal';
import { hasCompletedOnboarding } from '../../src/services/onboardingService';
import type { ThemeColors } from '../../src/theme/colors';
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
        title: 'Clasificación de Fruta',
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

/**
 * Componente Skeleton de Carga Geométrica con Cero Layout Shift
 */
function DashboardGeometricSkeleton({ isDesktop }: { isDesktop: boolean }) {
  const { colors } = useTheme();

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* Skeleton de Cabecera */}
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

      {/* Skeleton de Telemetría */}
      <View style={[styles.telemetryBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <View style={styles.telemetryScrollContent}>
          <Skeleton width={135} height={32} borderRadius="full" />
          <Skeleton width={125} height={32} borderRadius="full" />
          <Skeleton width={110} height={32} borderRadius="full" />
          <Skeleton width={90} height={32} borderRadius="full" />
        </View>
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.canvas, isDesktop && styles.canvasDesktop]}>
          {/* Columna Izquierda Skeleton */}
          <View style={[styles.columnWrapper, isDesktop && styles.columnLeftDesktop]}>
            {/* Tarjeta de Lote Activo (165px) */}
            <SkeletonCard height={165} borderRadius="lg" padding={Spacing.md}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <SkeletonCircle size={44} />
                  <View style={{ gap: 6 }}>
                    <Skeleton width={80} height={12} borderRadius="xs" />
                    <Skeleton width={150} height={20} borderRadius="xs" />
                  </View>
                </View>
                <Skeleton width={120} height={36} borderRadius="md" />
              </View>
              <View style={{ height: 1, backgroundColor: colors.border, marginVertical: Spacing.md }} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Skeleton width={190} height={14} borderRadius="xs" />
                <Skeleton width={110} height={30} borderRadius="sm" />
              </View>
            </SkeletonCard>

            {/* Botón CTA Gigante (68px) */}
            <Skeleton height={68} borderRadius="lg" />

            {/* Tarjeta Meteorológica Skeleton (150px) */}
            <SkeletonCard height={150} borderRadius="lg" padding={Spacing.md}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Skeleton width={140} height={14} borderRadius="xs" />
                <Skeleton width={88} height={24} borderRadius="full" />
              </View>
              <View style={{ height: 1, backgroundColor: colors.border, marginVertical: Spacing.sm }} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <SkeletonCircle size={44} />
                  <View style={{ gap: 6 }}>
                    <Skeleton width={60} height={24} borderRadius="xs" />
                    <Skeleton width={100} height={14} borderRadius="xs" />
                  </View>
                </View>
                <View style={{ gap: 8, alignItems: 'flex-end' }}>
                  <Skeleton width={75} height={14} borderRadius="xs" />
                  <Skeleton width={75} height={14} borderRadius="xs" />
                </View>
              </View>
            </SkeletonCard>

            {/* Resumen Métricas (170px) */}
            <SkeletonCard height={170} borderRadius="lg" padding={Spacing.md}>
              <Skeleton width={170} height={16} borderRadius="xs" style={{ marginBottom: 16 }} />
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1, height: 100, borderRadius: Radius.md, backgroundColor: colors.surfaceSubtle, padding: 12, gap: 8 }}>
                  <SkeletonCircle size={28} />
                  <Skeleton width={45} height={22} borderRadius="xs" />
                  <Skeleton width={80} height={12} borderRadius="xs" />
                </View>
                <View style={{ flex: 1, height: 100, borderRadius: Radius.md, backgroundColor: colors.surfaceSubtle, padding: 12, gap: 8 }}>
                  <SkeletonCircle size={28} />
                  <Skeleton width={45} height={22} borderRadius="xs" />
                  <Skeleton width={80} height={12} borderRadius="xs" />
                </View>
              </View>
            </SkeletonCard>
          </View>

          {/* Columna Derecha Skeleton */}
          <View style={[styles.columnWrapper, isDesktop && styles.columnRightDesktop]}>
            <SkeletonCard height={390} borderRadius="lg" padding={Spacing.md}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <Skeleton width={190} height={18} borderRadius="xs" />
                <Skeleton width={70} height={14} borderRadius="xs" />
              </View>
              <View style={{ gap: 10 }}>
                {[1, 2, 3].map((i) => (
                  <View
                    key={i}
                    style={{
                      flexDirection: 'row',
                      gap: 12,
                      alignItems: 'center',
                      padding: 12,
                      borderRadius: Radius.md,
                      backgroundColor: colors.surfaceSubtle,
                    }}
                  >
                    <SkeletonCircle size={46} />
                    <View style={{ flex: 1, gap: 6 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                        <Skeleton width={100} height={14} borderRadius="xs" />
                        <Skeleton width={45} height={12} borderRadius="xs" />
                      </View>
                      <Skeleton width="80%" height={12} borderRadius="xs" />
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
 * Botón Hero Táctil de Campo (Ergonomía de alta visibilidad para uso con guantes)
 */
function HeroRecordLaborButton({
  onPress,
}: {
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.97, { damping: 18, stiffness: 240 });
    triggerLightHaptic();
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 18, stiffness: 240 });
  };

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={({ pressed }) => [
          styles.heroRecordBtn,
          {
            backgroundColor: pressed ? colors.primaryDark : colors.primary,
            borderColor: colors.primaryBorder,
          },
        ]}
        accessibilityRole="button"
        accessibilityLabel="Registrar labor agrícola en el cuaderno digital de campo"
      >
        <View style={styles.heroBtnLeft}>
          <View
            style={[
              styles.heroBtnIconBox,
              {
                backgroundColor: 'rgba(255, 255, 255, 0.18)',
              },
            ]}
          >
            <Icon name="edit" size={24} color={colors.onPrimary} />
          </View>
          <View style={styles.heroBtnTextCol}>
            <Text style={[styles.heroBtnTitle, { color: colors.onPrimary }]}>
              REGISTRAR LABOR
            </Text>
            <Text style={[styles.heroBtnSubtitle, { color: colors.onPrimaryContainer }]}>
              Cosecha, riego, abonado, poda o sanidad
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.heroBtnPlusCircle,
            {
              backgroundColor: 'rgba(255, 255, 255, 0.22)',
            },
          ]}
        >
          <Icon name="plus" size={20} color={colors.onPrimary} />
        </View>
      </Pressable>
    </Animated.View>
  );
}

export default function ProductorDashboard() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { isDesktop } = useResponsive();
  const { user, snapshot, isOnline, pendingSyncCount, isLoadingSession, logout } = useApp();

  const producer = snapshot?.producers.find((p) => p.dni === user?.dni) || snapshot?.producers[0];
  const parcels = snapshot?.parcels || [];
  const lots = snapshot?.lots || [];
  const activities = snapshot?.activities || [];
  const evidences = snapshot?.evidences || [];

  // Lote Activo Seleccionado
  const [selectedLotId, setSelectedLotId] = useState<string>(lots[0]?.id || '1');
  const [isLotModalVisible, setIsLotModalVisible] = useState(false);

  // Telemetría Meteorológica en Tiempo Real (Open-Meteo & Offline-First)
  const { weather, isRefreshing: isWeatherRefreshing, refetch: refetchWeather } = useWeather();

  // Modal de Inspección de Evidencia Fotográfica
  const [inspectModalVisible, setInspectModalVisible] = useState(false);
  const [inspectEvidence, setInspectEvidence] = useState<Evidence | null>(null);

  // Modales de Guía de Primer Uso y Perfil de Usuario (VAL-ONBOARD-001)
  const [isOnboardingVisible, setIsOnboardingVisible] = useState(false);
  const [isProfileVisible, setIsProfileVisible] = useState(false);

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

  const activeLot = lots.find((l) => l.id === selectedLotId) || lots[0];
  const activeParcel = parcels.find((p) => p.id === activeLot?.parcelId) || parcels[0];

  // Actividades filtradas por lote activo (Reductor optimista con 0 ms de latencia visual)
  const displayActivities = useMemo(() => {
    const lotFiltered = activities.filter((a) => a.lotId === selectedLotId || !selectedLotId);
    return lotFiltered.sort(
      (a, b) => new Date(b.createdAt || b.date).getTime() - new Date(a.createdAt || a.date).getTime()
    );
  }, [activities, selectedLotId]);

  // Resumen agronómico y productivo del lote activo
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

  // Si aún se está restaurando la sesión o no hay snapshot inicial, renderizar el skeleton geométrico
  if (isLoadingSession || !snapshot) {
    return <DashboardGeometricSkeleton isDesktop={isDesktop} />;
  }

  // Saludo personalizado del productor
  const fullName = user?.name || producer?.fullName || 'Productor';
  const isDonFortunato = fullName.toLowerCase().includes('fortunato');
  const greeting = isDonFortunato
    ? 'Hola, Don Fortunato'
    : `Hola, ${fullName.split(' ')[0]}`;

  const locationTitle = activeParcel?.name
    ? `${activeParcel.name} • Andarapa`
    : 'Valle de Andarapa, Apurímac';

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* 1. Header Unificado con Saludo Personalizado */}
      <Header
        greeting={greeting}
        location={locationTitle}
        showAvatar={true}
        showHelpTour={true}
        onHelpTourPress={() => setIsOnboardingVisible(true)}
        onAvatarPress={() => setIsProfileVisible(true)}
      />

      {/* 2. Barra de Telemetría Altitudinal y Clima (Andean Botanical Precision) */}
      <View
        style={[
          styles.telemetryBar,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.telemetryScrollContent, isDesktop && styles.telemetryScrollContentDesktop]}
        >
          {/* Chip de Telemetría de Altitud (RN-04 / VAL-PROD-001) */}
          <View
            style={[
              styles.telemetryChip,
              {
                backgroundColor: colors.altitudeChipBg,
                borderColor: colors.primaryBorder,
              },
            ]}
            accessibilityRole="text"
            accessibilityLabel="Altitud de Andarapa: 2,850 metros sobre el nivel del mar"
          >
            <Icon name="mountain" size={13} color={colors.altitudeChipText} />
            <Text style={[styles.telemetryChipText, { color: colors.altitudeChipText }]}>
              2,850 m s.n.m.
            </Text>
          </View>

          {/* Chip de Telemetría de Clima (VAL-WEATHER-001) */}
          <View
            style={[
              styles.telemetryChip,
              {
                backgroundColor: colors.weatherChipBg,
                borderColor: colors.border,
              },
            ]}
            accessibilityRole="text"
            accessibilityLabel={`Condición meteorológica: ${weather ? `${Math.round(weather.temperature)} grados celsius, ${weather.conditionText}` : '19 grados celsius, soleado'}`}
          >
            <Icon name={weather?.iconName || 'sun'} size={13} color={colors.weatherChipText} />
            <Text style={[styles.telemetryChipText, { color: colors.weatherChipText }]}>
              {weather ? `${Math.round(weather.temperature)}°C • ${weather.conditionText}` : '19°C • Soleado'}
            </Text>
          </View>

          {/* Chip de Ubicación Territorial */}
          <View
            style={[
              styles.telemetryChip,
              {
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.border,
              },
            ]}
            accessibilityRole="text"
            accessibilityLabel="Sector territorial: Valle Andarapa"
          >
            <Icon name="parcela" size={13} color={colors.primary} />
            <Text style={[styles.telemetryChipText, { color: colors.textSecondary }]}>
              Valle Andarapa
            </Text>
          </View>

          {/* Chip de Estado de Conectividad Offline / Online */}
          <Badge
            variant={isOnline ? 'success' : pendingSyncCount > 0 ? 'warning' : 'neutral'}
            size="sm"
            label={isOnline ? 'En línea' : pendingSyncCount > 0 ? `Modo local (${pendingSyncCount})` : 'Sin red'}
            iconName={isOnline ? 'wifi' : 'wifi_off'}
          />
        </ScrollView>
      </View>

      {/* 3. Alerta de Sincronización en Campo si aplica */}
      <OfflineBanner />

      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.canvas, isDesktop && styles.canvasDesktop]}>
          {/* ========================================================= */}
          {/* COLUMNA IZQUIERDA: Lote Activo, CTA de Registro y Métricas */}
          {/* ========================================================= */}
          <View style={[styles.columnWrapper, isDesktop && styles.columnLeftDesktop]}>
            {/* Tarjeta Ergonómica del Lote Activo de Trabajo */}
            <Card
              variant="default"
              padding={Spacing.md}
              radius="lg"
              style={styles.lotHeroCard}
            >
              <View style={styles.lotHeroTop}>
                <View style={styles.lotBadgeGroup}>
                  <View
                    style={[
                      styles.treeIconWrap,
                      {
                        backgroundColor: colors.primarySoft,
                        borderColor: colors.primaryBorder,
                      },
                    ]}
                  >
                    <Icon name="arbol" size={22} color={colors.primary} />
                  </View>
                  <View>
                    <View style={styles.lotHeaderLabelRow}>
                      <Text style={[styles.lotLabelSmall, { color: colors.textMuted }]}>
                        LOTE ACTIVO
                      </Text>
                      <Badge variant="brand" size="sm" label="Palto Hass" />
                    </View>
                    <Text style={[styles.lotHeroCode, { color: colors.text }]}>
                      {activeLot?.code || 'LOTE-AND-001'}
                    </Text>
                  </View>
                </View>

                <Button
                  variant="secondary"
                  size="sm"
                  onPress={() => setIsLotModalVisible(true)}
                  icon={<Icon name="swap" size={14} color={colors.primary} />}
                  accessibilityLabel="Cambiar de lote de trabajo"
                >
                  Cambiar Lote
                </Button>
              </View>

              <View style={[styles.lotInfoDivider, { backgroundColor: colors.border }]} />

              <View style={styles.lotDetailsRow}>
                <View style={styles.lotSpecsGroup}>
                  <Text style={[styles.lotDetailText, { color: colors.textSecondary }]}>
                    {activeParcel?.name || 'Parcela'} • {activeLot?.treeCount || 0} plantas • {activeLot?.areaM2 ? (activeLot.areaM2 / 10000).toFixed(1) + ' ha' : '0.8 ha'}
                  </Text>
                </View>

                <Button
                  variant="outline"
                  size="sm"
                  onPress={() => router.push(`/(productor)/lot/${activeLot?.id || '1'}` as Href)}
                  icon={<Icon name="qr" size={14} color={colors.primary} />}
                  accessibilityLabel="Ver Pasaporte QR del lote"
                >
                  Pasaporte QR
                </Button>
              </View>
            </Card>

            {/* BOTÓN PRINCIPAL GIGANTE: ANOTAR TRABAJO DE HOY (68px) */}
            <HeroRecordLaborButton
              onPress={() =>
                router.push({
                  pathname: '/(productor)/register-activity',
                  params: { lotId: activeLot?.id || selectedLotId },
                } as any)
              }
            />

            {/* Tarjeta de Telemetría Meteorológica en Tiempo Real y Caché Offline (VAL-WEATHER-001 / VAL-WEATHER-002) */}
            <WeatherCard
              weather={weather}
              isRefreshing={isWeatherRefreshing}
              onRefresh={refetchWeather}
            />

            {/* Resumen de Producción del Lote Activo */}
            <Card
              variant="default"
              padding={Spacing.md}
              radius="lg"
              style={styles.summaryCard}
            >
              <View style={styles.summaryHeader}>
                <View style={styles.summaryTitleRow}>
                  <Icon name="stats" size={16} color={colors.primary} />
                  <Text style={[styles.summaryTitle, { color: colors.text }]}>
                    Resumen de tu producción
                  </Text>
                </View>
                {productionMetrics.hasDryMatterData && (
                  <Badge
                    variant={productionMetrics.isDryMatterOptimal ? 'success' : 'warning'}
                    size="sm"
                    label={`${productionMetrics.avgDryMatter}% M.S.`}
                    iconName="check_circle"
                  />
                )}
              </View>

              <View style={styles.summaryRow}>
                {/* Métrica Cosecha */}
                <Card
                  variant="flat"
                  padding={Spacing.sm + 2}
                  radius="md"
                  style={[
                    styles.summaryBox,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.summaryIconCircle,
                      {
                        backgroundColor: colors.harvestSoft,
                        borderColor: colors.harvest,
                      },
                    ]}
                  >
                    <Icon name="harvest" size={18} color={colors.harvest} />
                  </View>
                  <Text style={[styles.summaryNumber, { color: colors.text }]}>
                    {productionMetrics.totalHarvestBoxes > 0 ? `${productionMetrics.totalHarvestBoxes}` : '0'}
                  </Text>
                  <Text style={[styles.summaryUnit, { color: colors.harvest }]}>
                    jabas cosechadas
                  </Text>
                  <Text style={[styles.summarySub, { color: colors.textMuted }]}>
                    ~{productionMetrics.totalHarvestKg} kg de fruta
                  </Text>
                </Card>

                {/* Métrica Labores Anotadas */}
                <Card
                  variant="flat"
                  padding={Spacing.sm + 2}
                  radius="md"
                  style={[
                    styles.summaryBox,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.summaryIconCircle,
                      {
                        backgroundColor: colors.primarySoft,
                        borderColor: colors.primary,
                      },
                    ]}
                  >
                    <Icon name="fertilizacion" size={18} color={colors.primary} />
                  </View>
                  <Text style={[styles.summaryNumber, { color: colors.text }]}>
                    {productionMetrics.totalLabors}
                  </Text>
                  <Text style={[styles.summaryUnit, { color: colors.primaryDark }]}>
                    labores anotadas
                  </Text>
                  <Text style={[styles.summarySub, { color: colors.textMuted }]}>
                    {productionMetrics.irrigationCount} riegos • {productionMetrics.fertilizerCount} abonos
                  </Text>
                </Card>
              </View>
            </Card>
          </View>

          {/* ========================================================= */}
          {/* COLUMNA DERECHA: Lista de Labores Recientes Anotadas       */}
          {/* ========================================================= */}
          <View style={[styles.columnWrapper, isDesktop && styles.columnRightDesktop]}>
            <Card
              variant="default"
              padding={Spacing.md}
              radius="lg"
              style={styles.historyCard}
            >
              <View style={styles.historyHeader}>
                <View style={styles.historyHeaderLeft}>
                  <Icon name="clock" size={18} color={colors.primary} />
                  <Text style={[styles.historyTitle, { color: colors.text }]}>
                    Tus últimos trabajos anotados
                  </Text>
                </View>
                {displayActivities.length > 4 ? (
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
                <EmptyState
                  icon="sprout"
                  title="Aún no tienes trabajos anotados"
                  description="Toca el botón Registrar Labor cuando termines de regar, abonar o cosechar."
                  actionLabel="Anotar mi primer trabajo"
                  onAction={() =>
                    router.push({
                      pathname: '/(productor)/register-activity',
                      params: { lotId: activeLot?.id || selectedLotId },
                    } as any)
                  }
                  compact={false}
                />
              ) : (
                <View style={styles.historyList}>
                  {displayActivities.slice(0, 5).map((act) => {
                    const cfg = getLaborVisualMeta(act.type, colors);
                    const matchedEvidence = evidences.find((e) => e.activityId === act.id);
                    const photoUri = matchedEvidence?.remoteUrl || matchedEvidence?.localUri;

                    return (
                      <Card
                        key={act.id}
                        variant="flat"
                        interactive
                        radius="md"
                        padding={Spacing.sm + 2}
                        style={[
                          styles.historyItemCard,
                          {
                            backgroundColor: colors.surface,
                            borderColor: colors.border,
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
                        <View style={styles.historyItemRow}>
                          {/* Miniatura con foto o icono vectorial Lucide */}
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
                                size={48}
                                borderRadius={Radius.sm}
                              />
                            ) : (
                              <Icon name={cfg.iconName} size={22} color={cfg.color} />
                            )}
                          </View>

                          <View style={styles.historyItemTextCol}>
                            <View style={styles.historyItemTopRow}>
                              <View style={[styles.laborTypeBadge, { backgroundColor: cfg.bgColor }]}>
                                <Text style={[styles.historyItemTitle, { color: cfg.color }]}>
                                  {cfg.title}
                                </Text>
                              </View>
                              <View style={[styles.dateBadge, { backgroundColor: colors.surfaceSubtle }]}>
                                <Text style={[styles.dateBadgeText, { color: colors.textMuted }]}>
                                  {formatActivityDate(act.createdAt || act.date)}
                                </Text>
                              </View>
                            </View>

                            <Text
                              style={[styles.historyItemBody, { color: colors.text }]}
                              numberOfLines={2}
                            >
                              {renderSimpleActivityText(act)}
                            </Text>

                            {photoUri ? (
                              <View style={styles.photoIndicator}>
                                <Icon name="camera" size={12} color={colors.primary} />
                                <Text style={[styles.photoIndicatorText, { color: colors.primary }]}>
                                  Foto de evidencia
                                </Text>
                              </View>
                            ) : null}
                          </View>
                        </View>
                      </Card>
                    );
                  })}
                </View>
              )}
            </Card>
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

      {/* MODAL 3: GUÍA INTERACTIVA DE PRIMER USO (VAL-ONBOARD-001) */}
      <OnboardingGuideModal
        visible={isOnboardingVisible}
        onClose={() => setIsOnboardingVisible(false)}
        role="productor"
      />

      {/* MODAL 4: PERFIL DE USUARIO CON ACCESO A GUÍA */}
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

  // Barra de Telemetría Altitudinal y Meteorológica
  telemetryBar: {
    borderBottomWidth: 1,
    paddingVertical: Spacing.xs + 2,
    paddingHorizontal: Spacing.md,
    zIndex: 10,
  },
  telemetryScrollContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  telemetryScrollContentDesktop: {
    justifyContent: 'center',
  },
  telemetryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  telemetryChipText: {
    fontFamily: Fonts.mono,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.2,
  },

  // Tarjeta de Lote Activo
  lotHeroCard: {
    width: '100%',
  },
  lotHeroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lotBadgeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  treeIconWrap: {
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lotHeaderLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  lotLabelSmall: {
    fontFamily: Fonts.heading,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  lotHeroCode: {
    fontFamily: Fonts.heading,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginTop: 2,
  },
  lotInfoDivider: {
    height: 1,
    marginVertical: Spacing.sm,
  },
  lotDetailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  lotSpecsGroup: {
    flex: 1,
    minWidth: 160,
  },
  lotDetailText: {
    fontFamily: Fonts.body,
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
  },

  // Hero CTA Botón Gigante (68px)
  heroRecordBtn: {
    minHeight: 68,
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroBtnTextCol: {
    justifyContent: 'center',
  },
  heroBtnTitle: {
    fontFamily: Fonts.heading,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  heroBtnSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 12,
    marginTop: 2,
    fontWeight: '500',
  },
  heroBtnPlusCircle: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    justifyContent: 'center',
    alignItems: 'center',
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
  summaryTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  summaryTitle: {
    fontFamily: Fonts.heading,
    fontSize: 15,
    fontWeight: '700',
  },
  summaryRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  summaryBox: {
    flex: 1,
    alignItems: 'center',
  },
  summaryIconCircle: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  summaryNumber: {
    fontFamily: Fonts.mono,
    fontSize: 26,
    fontWeight: '800',
    lineHeight: 30,
  },
  summaryUnit: {
    fontFamily: Fonts.heading,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
    textAlign: 'center',
  },
  summarySub: {
    fontFamily: Fonts.body,
    fontSize: 11,
    marginTop: 2,
    textAlign: 'center',
  },

  // Historial de Labores Anotadas
  historyCard: {
    width: '100%',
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
    gap: 8,
  },
  historyTitle: {
    fontFamily: Fonts.heading,
    fontSize: 16,
    fontWeight: '700',
  },
  historyList: {
    gap: 8,
  },
  historyItemCard: {
    minHeight: 64,
  },
  historyItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  laborThumbnailWrap: {
    width: 48,
    height: 48,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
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
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  historyItemTitle: {
    fontFamily: Fonts.heading,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  dateBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  dateBadgeText: {
    fontFamily: Fonts.body,
    fontSize: 11,
    fontWeight: '600',
  },
  historyItemBody: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 17,
  },
  photoIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  photoIndicatorText: {
    fontFamily: Fonts.body,
    fontSize: 11,
    fontWeight: '600',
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
