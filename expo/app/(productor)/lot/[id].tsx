// expo/app/(productor)/lot/[id].tsx
// Ficha Técnica y Pasaporte QR del Productor - Palto Hass Andarapa
// Andean Clarity System (Impeccable Distill) - Cero Emojis - Cero Em-Dashes - Cero Datos Repetitivos

import React, { useState, useMemo } from 'react';
import {
  View,
  ScrollView,
  Pressable,
  StyleSheet,
  Share,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import { useApp } from '../../../src/context/AppProvider';
import { useTheme } from '../../../src/theme/ThemeProvider';
import { useResponsive } from '../../../src/theme/useResponsive';
import { Radius, Spacing, Fonts } from '../../../src/theme/tokens';
import { Icon, type SemanticIconName } from '../../../src/theme/icons';
import {
  Card,
  Badge,
  Header,
  EmptyState,
  TourTarget,
  MotionFadeIn,
  CalligraphRNText as Text,
  IconPlate,
  LaborPictogram,
} from '../../../src/components/ui';
import { LaborThumbnail } from '../../../src/components/LaborThumbnail';
import { LotGpsMapCard } from '../../../src/components/LotGpsMapCard';
import { DeleteActivityModal } from '../../../src/components/modals/DeleteActivityModal';
import type {
  Activity,
  ActivityType,
  CosechaData,
  RiegoData,
  FertilizacionData,
  PodaData,
  SanidadData,
  AplicacionInsumosData,
  ActivitySpecificData,
  PreparacionTerrenoData,
  SiembraData,
  DeshierboData,
  MantenimientoCultivoData,
  SeleccionData,
  ClasificacionData,
  PostcosechaData,
} from '../../../../packages/contracts/src';

type FilterType = 'TODAS' | ActivityType;

interface FilterOption {
  key: FilterType;
  label: string;
  icon: SemanticIconName;
  optional?: boolean;
}

const FILTER_OPTIONS: FilterOption[] = [
  { key: 'TODAS', label: 'Todas', icon: 'list_filter' },
  { key: 'PREPARACION_TERRENO', label: 'Terreno', icon: 'agriculture', optional: true },
  { key: 'SIEMBRA', label: 'Siembra', icon: 'sprout', optional: true },
  { key: 'COSECHA', label: 'Cosecha', icon: 'harvest' },
  { key: 'RIEGO', label: 'Riego', icon: 'irrigation' },
  { key: 'FERTILIZACION', label: 'Abono', icon: 'fertilizacion' },
  { key: 'PODA', label: 'Poda', icon: 'pruning' },
  { key: 'SANIDAD', label: 'Sanidad', icon: 'sanidad' },
  { key: 'DESHIERBO', label: 'Deshierbo', icon: 'tree', optional: true },
  { key: 'MANTENIMIENTO_CULTIVO', label: 'Mantenimiento', icon: 'maintenance', optional: true },
  { key: 'SELECCION', label: 'Selección', icon: 'check_circle', optional: true },
  { key: 'CLASIFICACION', label: 'Clasificación', icon: 'package', optional: true },
  { key: 'POSTCOSECHA', label: 'Postcosecha', icon: 'postcosecha', optional: true },
  { key: 'APLICACION_INSUMOS', label: 'Insumos', icon: 'insumos', optional: true },
];

function formatTitleCase(raw?: string, fallback = 'Hass'): string {
  const val = (raw || fallback).trim();
  if (!val) return fallback;
  return val
    .toLowerCase()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export default function LotDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const { snapshot, outbox, isOnline } = useApp();
  const { colors } = useTheme();
  const { isDesktop } = useResponsive();

  const [activeFilter, setActiveFilter] = useState<FilterType>('TODAS');
  const [activityToDelete, setActivityToDelete] = useState<Activity | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const lot = useMemo(() => {
    return snapshot?.lots.find((l) => l.id === id) || snapshot?.lots[0];
  }, [snapshot?.lots, id]);

  const parcel = useMemo(() => {
    return snapshot?.parcels.find((p) => p.id === lot?.parcelId) || snapshot?.parcels[0];
  }, [snapshot?.parcels, lot?.parcelId]);

  const lotActivities = useMemo(() => {
    const raw = (snapshot?.activities || []).filter((a) => a.lotId === lot?.id);
    return [...raw].sort(
      (a, b) => new Date(b.date || b.createdAt).getTime() - new Date(a.date || a.createdAt).getTime()
    );
  }, [snapshot?.activities, lot?.id]);

  const filteredActivities = useMemo(() => {
    if (activeFilter === 'TODAS') return lotActivities;
    return lotActivities.filter((a) => a.type === activeFilter);
  }, [lotActivities, activeFilter]);

  const visibleFilterOptions = useMemo(() => {
    return FILTER_OPTIONS.filter(
      (opt) => !opt.optional || lotActivities.some((a) => a.type === opt.key)
    );
  }, [lotActivities]);

  const harvestActs = useMemo(() => {
    return lotActivities.filter((a) => a.type === 'COSECHA');
  }, [lotActivities]);

  const dryMatterMetrics = useMemo(() => {
    const values = harvestActs
      .map((a) => Number((a.specificData as unknown as CosechaData)?.dryMatterPercentage))
      .filter((v) => !isNaN(v) && v > 0);

    const totalBoxes = harvestActs.reduce((sum, a) => {
      const b = Number((a.specificData as unknown as CosechaData)?.boxCount) || 0;
      return sum + b;
    }, 0);

    const totalKg = harvestActs.reduce((sum, a) => {
      const d = a.specificData as unknown as CosechaData;
      const kg = Number(d?.totalKg) || (Number(d?.boxCount) ? Number(d.boxCount) * 20 : 0);
      return sum + kg;
    }, 0);

    if (values.length === 0) {
      return {
        hasData: false,
        avg: null,
        isOptimal: false,
        totalBoxes,
        totalKg,
      };
    }

    const avg = Number((values.reduce((s, v) => s + v, 0) / values.length).toFixed(1));
    const isOptimal = avg >= 21.5;

    return {
      hasData: true,
      avg,
      isOptimal,
      totalBoxes,
      totalKg,
    };
  }, [harvestActs]);

  const qrToken = lot?.qrToken || '00000000-0000-0000-0000-000000000000';
  const isTracePublic = Boolean(lot?.isPublicTraceActive);

  const traceUrl = useMemo(() => {
    if (typeof window !== 'undefined' && window.location?.origin) {
      return `${window.location.origin}/trace/${qrToken}`;
    }
    return `https://agronex.pe/trace/${qrToken}`;
  }, [qrToken]);

  const navigateToRegisterActivity = () => {
    if (lot?.id) {
      router.push({
        pathname: '/(productor)/register-activity',
        params: { lotId: lot.id },
      } as any);
    } else {
      router.push('/(productor)/register-activity' as any);
    }
  };

  const openPublicTrace = () => {
    router.push(`/trace/${qrToken}` as any);
  };

  const handleCopyOrShare = async () => {
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(traceUrl);
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
        return;
      }
      await Share.share({
        title: `Pasaporte QR - ${lot?.code || 'Lote'}`,
        message: `Pasaporte de Trazabilidad del Lote ${lot?.code || ''} (Palto ${formatTitleCase(lot?.variety)}):\n${traceUrl}`,
        url: traceUrl,
      });
    } catch {
      // Ignorar cancelaciones
    }
  };

  if (!lot) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <Header title="Detalle de Lote" showBack />
        <View style={styles.notFoundWrap}>
          <EmptyState
            icon="lot"
            title="Lote no encontrado"
            description="No se encontró información para este lote en el padrón local."
            actionLabel="Volver al Inicio"
            onAction={() => router.replace('/(productor)' as any)}
          />
        </View>
      </View>
    );
  }

  // Formato limpio en hectáreas (ej. 0.50 ha en lugar de 5,000 m²)
  const surfaceAreaLabel = lot.areaM2
    ? `${(lot.areaM2 / 10000).toFixed(2)} ha`
    : '0.50 ha';

  const varietyClean = `Palto ${formatTitleCase(lot.variety, 'Hass')}`;
  const rootstockClean = formatTitleCase(lot.rootstock, 'Topa Topa');

  // ==========================================
  // SECCIÓN 1: FICHA TÉCNICA Y PASAPORTE QR (SIN DATOS REPETIDOS)
  // ==========================================
  const renderIdentityAndPassportCard = () => (
    <TourTarget id="prod-lot-qr-card" padding={4} radius={16}>
      <Card variant="default" padding="md" style={styles.card}>
        {/* Cabecera de Sección Limpia (El código del lote y parcela ya están en el Header superior) */}
        <View style={styles.cardHeaderRow}>
          <View style={styles.sectionHeaderLeft}>
            <View
              style={[
                styles.sectionIconBadge,
                {
                  backgroundColor: colors.primarySoft,
                  borderColor: colors.primaryBorder,
                },
              ]}
            >
              <Icon name="lot" size={14} color={colors.primary} />
            </View>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Ficha Técnica del Lote
            </Text>
          </View>
          <Badge
            variant="success"
            size="sm"
            iconName="check_circle"
            label={lot.status === 'ACTIVO' ? 'Activo' : formatTitleCase(lot.status, 'Activo')}
          />
        </View>

        {/* Cuadrícula Simétrica 3x2 de Especificaciones Técnicas */}
        <View
          style={[
            styles.specTable,
            { borderColor: colors.border, backgroundColor: colors.surfaceSubtle },
          ]}
        >
          {/* Fila 1: Variedad | Portainjerto | Siembra */}
          <View style={[styles.specRow, { borderBottomColor: colors.border }]}>
            <View style={[styles.specCell, styles.specCellBorderRight, { borderRightColor: colors.border }]}>
              <Text style={[styles.techSpecLabel, { color: colors.textMuted }]}>Variedad</Text>
              <Text style={[styles.techSpecValue, { color: colors.text }]}>
                {varietyClean}
              </Text>
            </View>
            <View style={[styles.specCell, styles.specCellBorderRight, { borderRightColor: colors.border }]}>
              <Text style={[styles.techSpecLabel, { color: colors.textMuted }]}>Portainjerto</Text>
              <Text style={[styles.techSpecValue, { color: colors.text }]}>
                {rootstockClean}
              </Text>
            </View>
            <View style={styles.specCell}>
              <Text style={[styles.techSpecLabel, { color: colors.textMuted }]}>Siembra</Text>
              <Text style={[styles.techSpecValue, { color: colors.text }]}>
                {lot.yearPlanted || 2020}
              </Text>
            </View>
          </View>

          {/* Fila 2: Árboles | Superficie | Altitud */}
          <View style={styles.specRowLast}>
            <View style={[styles.specCell, styles.specCellBorderRight, { borderRightColor: colors.border }]}>
              <Text style={[styles.techSpecLabel, { color: colors.textMuted }]}>Árboles</Text>
              <Text style={[styles.techSpecValue, { color: colors.text }]}>
                {lot.treeCount || 0} plantas
              </Text>
            </View>
            <View style={[styles.specCell, styles.specCellBorderRight, { borderRightColor: colors.border }]}>
              <Text style={[styles.techSpecLabel, { color: colors.textMuted }]}>Superficie</Text>
              <Text style={[styles.techSpecValue, { color: colors.text }]}>
                {surfaceAreaLabel}
              </Text>
            </View>
            <View style={styles.specCell}>
              <Text style={[styles.techSpecLabel, { color: colors.textMuted }]}>Altitud</Text>
              <Text style={[styles.techSpecValue, { color: colors.text }]}>
                {parcel?.altitudeMsnm || 2850} msnm
              </Text>
            </View>
          </View>
        </View>

        {/* Pasaporte QR Horizontal Minimalista */}
        <View style={[styles.passportSection, { borderTopColor: colors.border }]}>
          <View style={styles.passportMainRow}>
            <View
              style={[
                styles.qrFrameWrapper,
                {
                  backgroundColor: colors.onPrimary,
                  borderColor: colors.border,
                },
              ]}
            >
              <QRCode
                value={traceUrl}
                size={108}
                color={colors.primaryDark}
                backgroundColor={colors.onPrimary}
                ecl="H"
                quietZone={4}
              />
            </View>

            <View style={styles.passportMetaCol}>
              <Text style={[styles.passportTitle, { color: colors.text }]}>
                Pasaporte Digital QR
              </Text>
              <Text style={[styles.passportSub, { color: colors.textSecondary }]}>
                {isTracePublic
                  ? 'Escanea o comparte este código con compradores para mostrar el origen del lote.'
                  : 'Pasaporte privado. El administrador lo publicará después de registrar la autorización del titular.'}
              </Text>
              {!isTracePublic ? (
                <Badge variant="warning" size="sm" iconName="lock" label="No compartir todavía" />
              ) : null}

              {/* Acciones Simétricas 50% / 50% */}
              <View style={styles.qrActionRow}>
                <Pressable
                  style={({ pressed }) => [
                    styles.primaryActionBtn,
                    {
                      backgroundColor: copiedLink ? colors.primaryDark : colors.primary,
                      borderColor: colors.primary,
                      opacity: !isTracePublic ? 0.48 : pressed ? 0.88 : 1,
                      ...(Platform.OS === 'web' ? ({ cursor: isTracePublic ? 'pointer' : 'not-allowed' } as any) : {}),
                    },
                  ]}
                  onPress={handleCopyOrShare}
                  disabled={!isTracePublic}
                  accessibilityRole="button"
                  accessibilityLabel={isTracePublic ? 'Compartir o copiar enlace del pasaporte QR' : 'Pasaporte privado no disponible para compartir'}
                  accessibilityState={{ disabled: !isTracePublic }}
                >
                  <Icon
                    name={copiedLink ? 'check' : Platform.OS === 'web' ? 'copy' : 'share'}
                    size={13}
                    color={colors.onPrimary}
                  />
                  <Text style={[styles.primaryActionBtnText, { color: colors.onPrimary }]}>
                    {copiedLink
                      ? 'Copiado'
                      : !isTracePublic
                      ? 'No publicado'
                      : Platform.OS === 'web'
                      ? 'Copiar Enlace'
                      : 'Compartir QR'}
                  </Text>
                </Pressable>

                <Pressable
                  style={({ pressed }) => [
                    styles.secondaryActionBtn,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.border,
                      opacity: !isTracePublic ? 0.48 : pressed ? 0.8 : 1,
                      ...(Platform.OS === 'web' ? ({ cursor: isTracePublic ? 'pointer' : 'not-allowed' } as any) : {}),
                    },
                  ]}
                  onPress={openPublicTrace}
                  disabled={!isTracePublic}
                  accessibilityRole="button"
                  accessibilityLabel={isTracePublic ? 'Ver vista pública de trazabilidad' : 'Vista pública no publicada'}
                  accessibilityState={{ disabled: !isTracePublic }}
                >
                  <Icon name="external_link" size={13} color={colors.primary} />
                  <Text style={[styles.secondaryActionBtnText, { color: colors.primary }]}>
                    {isTracePublic ? 'Vista Pública' : 'Privado'}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </Card>
    </TourTarget>
  );

  // ==========================================
  // SECCIÓN 1.5: MAPA GPS INTERACTIVO DEL LOTE (ONLINE + OFFLINE)
  // ==========================================
  const renderGpsMapCard = () => (
    <LotGpsMapCard
      lotCode={lot.code || 'LOTE-AND-001'}
      parcelName={parcel?.name || 'Parcela Andarapa'}
      sectorName={(parcel as { sector?: string } | undefined)?.sector}
      latitude={parcel?.latitude}
      longitude={parcel?.longitude}
      altitudeMsnm={parcel?.altitudeMsnm || 2850}
      areaM2={lot.areaM2}
      treeCount={lot.treeCount}
      variety={lot.variety}
      isOnline={isOnline}
    />
  );

  // ==========================================
  // SECCIÓN 2: RESUMEN DE COSECHA (3 COLUMNAS SIMÉTRICAS)
  // ==========================================
  const renderQualityCard = () => (
    <Card variant="default" padding="md" style={styles.card}>
      <View style={styles.cardHeaderRow}>
        <View style={styles.sectionHeaderLeft}>
          <View
            style={[
              styles.sectionIconBadge,
              {
                backgroundColor: colors.harvestSoft,
                borderColor: colors.border,
              },
            ]}
          >
            <Icon name="harvest" size={14} color={colors.harvest} />
          </View>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Resumen de Cosecha
          </Text>
        </View>

        <Badge
          variant={
            !dryMatterMetrics.hasData
              ? 'neutral'
              : dryMatterMetrics.isOptimal
              ? 'success'
              : 'warning'
          }
          size="sm"
          iconName={
            !dryMatterMetrics.hasData
              ? 'clock'
              : dryMatterMetrics.isOptimal
              ? 'check_circle'
              : 'warning'
          }
          label={
            !dryMatterMetrics.hasData
              ? 'Sin Cosechas'
              : dryMatterMetrics.isOptimal
              ? 'Apto Exportación'
              : 'Bajo 21.5% MS'
          }
        />
      </View>

      {/* Cuadrícula Simétrica de 3 Métricas */}
      <View
        style={[
          styles.qualityMetricsGrid,
          { borderColor: colors.border, backgroundColor: colors.surfaceSubtle },
        ]}
      >
        <View style={[styles.qualityMetricCell, { borderRightColor: colors.border }]}>
          <Text style={[styles.qualityMetricLabel, { color: colors.textMuted }]}>
            Materia Seca
          </Text>
          <Text
            style={[
              styles.qualityMetricNumber,
              {
                color: !dryMatterMetrics.hasData
                  ? colors.textMuted
                  : dryMatterMetrics.isOptimal
                  ? colors.primary
                  : colors.harvest,
              },
            ]}
          >
            {dryMatterMetrics.hasData ? `${dryMatterMetrics.avg}%` : '-'}
          </Text>
        </View>

        <View style={[styles.qualityMetricCell, { borderRightColor: colors.border }]}>
          <Text style={[styles.qualityMetricLabel, { color: colors.textMuted }]}>
            Cosechas
          </Text>
          <Text style={[styles.qualityMetricNumber, { color: colors.text }]}>
            {dryMatterMetrics.totalBoxes > 0
              ? `${dryMatterMetrics.totalBoxes} jabas`
              : `${harvestActs.length}`}
          </Text>
        </View>

        <View style={styles.qualityMetricCellLast}>
          <Text style={[styles.qualityMetricLabel, { color: colors.textMuted }]}>
            Volumen Total
          </Text>
          <Text style={[styles.qualityMetricNumber, { color: colors.text }]}>
            {dryMatterMetrics.totalKg} kg
          </Text>
        </View>
      </View>
    </Card>
  );

  // ==========================================
  // SECCIÓN 3: CUADERNO DE LABORES
  // ==========================================
  const renderActivitiesSection = () => (
    <Card variant="default" padding="md" style={styles.card}>
      <View style={styles.cardHeaderRow}>
        <View style={styles.sectionHeaderLeft}>
          <View
            style={[
              styles.sectionIconBadge,
              {
                backgroundColor: colors.primarySoft,
                borderColor: colors.primaryBorder,
              },
            ]}
          >
            <Icon name="book" size={14} color={colors.primary} />
          </View>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Cuaderno de Labores
          </Text>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.inlineAddBtn,
            {
              backgroundColor: pressed ? colors.primaryDark : colors.primary,
              borderColor: colors.primaryBorder,
              ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
            },
          ]}
          onPress={navigateToRegisterActivity}
          accessibilityRole="button"
          accessibilityLabel="Anotar labor agronómica en este lote"
        >
          <Icon name="plus" size={13} color={colors.onPrimary} />
          <Text style={[styles.inlineAddBtnText, { color: colors.onPrimary }]}>
            Anotar Labor
          </Text>
        </Pressable>
      </View>

      {/* Píldoras de Filtro Limpias (Sin contadores "(0)" repetitivos) */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterScroll}
        style={styles.filterScrollView}
      >
        {visibleFilterOptions.map((opt) => {
          const isSelected = activeFilter === opt.key;
          const count =
            opt.key === 'TODAS'
              ? lotActivities.length
              : lotActivities.filter((a) => a.type === opt.key).length;

          return (
            <Pressable
              key={opt.key}
              style={({ pressed }) => [
                styles.filterChip,
                {
                  backgroundColor: isSelected ? colors.primarySoft : colors.surfaceSubtle,
                  borderColor: isSelected ? colors.primary : colors.border,
                  opacity: pressed ? 0.8 : 1,
                  ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
                },
              ]}
              onPress={() => setActiveFilter(opt.key)}
              accessibilityRole="button"
              accessibilityLabel={`Filtrar por ${opt.label}`}
            >
              {opt.key === 'TODAS' ? (
                <IconPlate
                  iconName={opt.icon}
                  tone={isSelected ? 'primary' : 'neutral'}
                  size={28}
                  bordered={false}
                />
              ) : (
                <LaborPictogram
                  type={opt.key}
                  size={28}
                  bordered={false}
                />
              )}
              <Text
                style={[
                  styles.filterChipText,
                  { color: isSelected ? colors.primary : colors.text },
                ]}
              >
                {count > 0 ? `${opt.label} (${count})` : opt.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Lista de Actividades */}
      {filteredActivities.length === 0 ? (
        <EmptyState
          illustration="emptyFieldNotebook"
          title={
            activeFilter === 'TODAS'
              ? 'Aún no hay labores registradas'
              : 'Sin labores en esta categoría'
          }
          description="Anota tus riegos, abonados, podas o cosechas para mantener al día el cuaderno del lote."
          actionLabel="Registrar Labor"
          onAction={navigateToRegisterActivity}
        />
      ) : (
        <View style={[styles.activitiesList, { borderTopColor: colors.border }]}>
          {filteredActivities.map((act, index) => {
            const isPendingSync = outbox.some((o) => o.id === act.id);
            const specific = (act.specificData || {}) as unknown as Record<string, unknown>;
            const isLast = index === filteredActivities.length - 1;

            const matchedEvidence = (snapshot?.evidences || []).find((e) => e.activityId === act.id);
            const photoUri =
              matchedEvidence?.remoteUrl ||
              matchedEvidence?.localUri ||
              (typeof specific?.photoUri === 'string' ? specific.photoUri : null);

            const laborSummary = renderSimpleLaborSummary(act);
            const laborDate = formatFieldDate(act.date || act.createdAt);

            return (
              <View
                key={act.id}
                style={[
                  styles.activityRow,
                  !isLast && {
                    borderBottomWidth: 1,
                    borderBottomColor: colors.border,
                  },
                ]}
              >
                <LaborThumbnail
                  photoUri={photoUri}
                  type={act.type}
                  size={48}
                  borderRadius={Radius.sm}
                  style={{ marginRight: 10 }}
                />

                <View style={styles.activityRowContent}>
                  <View style={styles.activityRowTop}>
                    <View style={styles.activityTitleInline}>
                      <Text style={[styles.activityNameText, { color: colors.text }]}>
                        {getLaborFriendlyTitle(act.type)}
                      </Text>

                      {/* Solo mostrar insignia si está pendiente de subir o auditada (evita repetir "Sincronizado" en cada fila) */}
                      {(isPendingSync || act.isAudited) && (
                        <View
                          style={[
                            styles.statusMicroPill,
                            {
                              backgroundColor: isPendingSync
                                ? colors.warningSoft
                                : colors.primarySoft,
                              borderColor: isPendingSync
                                ? colors.warning
                                : colors.primaryBorder,
                            },
                          ]}
                        >
                          <Icon
                            name={isPendingSync ? 'wifi_off' : 'verified'}
                            size={10}
                            color={isPendingSync ? colors.warning : colors.primary}
                          />
                          <Text
                            style={[
                              styles.statusMicroPillText,
                              {
                                color: isPendingSync ? colors.warning : colors.primary,
                              },
                            ]}
                          >
                            {isPendingSync ? 'En celular' : 'Verificado'}
                          </Text>
                        </View>
                      )}
                    </View>

                    <View style={styles.activityRightMeta}>
                      <Text style={[styles.activityDateText, { color: colors.textMuted }]}>
                        {laborDate}
                      </Text>

                      {act.isAudited ? (
                        <View
                          style={[
                            styles.deleteActivityBtn,
                            { backgroundColor: colors.surfaceSubtle },
                          ]}
                          accessibilityLabel="Labor auditada por técnico (inmutable)"
                        >
                          <Icon name="lock" size={12} color={colors.textMuted} />
                        </View>
                      ) : (
                        <Pressable
                          style={({ pressed }) => [
                            styles.deleteActivityBtn,
                            {
                              backgroundColor: pressed ? colors.dangerSoft : 'transparent',
                              opacity: pressed ? 0.8 : 1,
                              ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
                            },
                          ]}
                          onPress={() => setActivityToDelete(act)}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                          accessibilityRole="button"
                          accessibilityLabel="Anular labor del cuaderno"
                        >
                          <Icon name="trash" size={13} color={colors.textMuted} />
                        </Pressable>
                      )}
                    </View>
                  </View>

                  <Text style={[styles.activitySummaryText, { color: colors.textSecondary }]}>
                    {laborSummary}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </Card>
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Header
        title={lot.code || 'Detalle de Lote'}
        subtitle={parcel?.name || 'Parcela Principal'}
        showBack
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.canvas, isDesktop && styles.canvasDesktop]}>
          {isDesktop ? (
            <View style={styles.desktopGrid}>
              <View style={styles.desktopColLeft}>
                <MotionFadeIn duration={170} distance={10}>{renderIdentityAndPassportCard()}</MotionFadeIn>
                <MotionFadeIn duration={220} distance={12}>{renderGpsMapCard()}</MotionFadeIn>
                <MotionFadeIn duration={270} distance={12}>{renderQualityCard()}</MotionFadeIn>
              </View>
              <View style={styles.desktopColRight}>
                <MotionFadeIn duration={310} distance={14}>{renderActivitiesSection()}</MotionFadeIn>
              </View>
            </View>
          ) : (
            <View style={styles.mobileStack}>
              <MotionFadeIn duration={170} distance={10}>{renderIdentityAndPassportCard()}</MotionFadeIn>
              <MotionFadeIn duration={220} distance={12}>{renderGpsMapCard()}</MotionFadeIn>
              <MotionFadeIn duration={270} distance={12}>{renderQualityCard()}</MotionFadeIn>
              <MotionFadeIn duration={310} distance={14}>{renderActivitiesSection()}</MotionFadeIn>
            </View>
          )}
        </View>
      </ScrollView>

      <DeleteActivityModal
        visible={!!activityToDelete}
        onClose={() => setActivityToDelete(null)}
        activity={activityToDelete}
        lotCode={lot.code}
      />
    </View>
  );
}

// ==========================================
// FUNCIONES AUXILIARES DE LENGUAJE DE CAMPO
// ==========================================

function getLaborFriendlyTitle(type: ActivityType): string {
  switch (type) {
    case 'PREPARACION_TERRENO':
      return 'Preparación de Terreno';
    case 'SIEMBRA':
      return 'Siembra';
    case 'DESHIERBO':
      return 'Deshierbo';
    case 'MANTENIMIENTO_CULTIVO':
      return 'Mantenimiento del Cultivo';
    case 'SELECCION':
      return 'Selección de Fruta';
    case 'CLASIFICACION':
      return 'Clasificación por Calibre';
    case 'COSECHA':
      return 'Cosecha de Palta';
    case 'RIEGO':
      return 'Riego del Lote';
    case 'FERTILIZACION':
      return 'Abonado / Biol';
    case 'SANIDAD':
      return 'Control de Plagas';
    case 'PODA':
      return 'Poda de Ramas';
    case 'POSTCOSECHA':
      return 'Postcosecha y Almacén';
    case 'APLICACION_INSUMOS':
      return 'Aplicación de Insumo';
    default:
      return 'Labor Agrícola';
  }
}

function renderSimpleLaborSummary(act: Activity): string {
  const specific = (act.specificData || {}) as ActivitySpecificData;

  switch (act.type) {
    case 'PREPARACION_TERRENO': {
      const d = specific as PreparacionTerrenoData;
      const work = d.workType ? d.workType.toLowerCase() : 'trabajo de terreno';
      const method = d.method ? `• método ${d.method.toLowerCase()}` : '';
      return [work, method].filter(Boolean).join(' ');
    }
    case 'SIEMBRA': {
      const d = specific as SiembraData;
      const plants = d.plantsCount ? `${d.plantsCount} plantas` : 'Siembra realizada';
      const variety = d.variety ? `• variedad ${d.variety}` : '';
      return [plants, variety].filter(Boolean).join(' ');
    }
    case 'DESHIERBO': {
      const d = specific as DeshierboData;
      const method = d.method ? `Método ${d.method.toLowerCase()}` : 'Deshierbo realizado';
      const area = d.areaWorkedM2 ? `• ${d.areaWorkedM2} m2` : '';
      return [method, area].filter(Boolean).join(' ');
    }
    case 'MANTENIMIENTO_CULTIVO': {
      const d = specific as MantenimientoCultivoData;
      const type = d.maintenanceType ? d.maintenanceType.toLowerCase() : 'mantenimiento general';
      const trees = d.affectedTrees ? `• ${d.affectedTrees} árboles` : '';
      return [type, trees].filter(Boolean).join(' ');
    }
    case 'SELECCION': {
      const d = specific as SeleccionData;
      const selected = d.selectedKg !== undefined ? `${d.selectedKg} kg aptos` : 'Selección realizada';
      const total = d.totalKg ? `de ${d.totalKg} kg` : '';
      return [selected, total].filter(Boolean).join(' ');
    }
    case 'CLASIFICACION': {
      const d = specific as ClasificacionData;
      const total = d.totalKg ? `${d.totalKg} kg clasificados` : 'Clasificación realizada';
      const caliberCount = Object.keys(d.caliberDistribution || {}).length;
      const calibres = caliberCount > 0 ? `• ${caliberCount} calibres` : '';
      return [total, calibres].filter(Boolean).join(' ');
    }
    case 'COSECHA': {
      const d = specific as CosechaData;
      const boxes = d?.boxCount ? `${d.boxCount} jabas` : 'Cosecha realizada';
      const kg = d?.totalKg ? `(${d.totalKg} kg)` : '';
      const dm = d?.dryMatterPercentage ? `• ${d.dryMatterPercentage}% MS` : '';
      const caliber = d?.predominantCaliber ? `• ${d.predominantCaliber}` : '';
      return [boxes, kg, dm, caliber].filter(Boolean).join(' ');
    }
    case 'RIEGO': {
      const d = specific as RiegoData;
      const hours = d?.durationHours ? `${d.durationHours} h de riego` : 'Riego realizado';
      const method =
        d?.method === 'GOTEO'
          ? 'por goteo'
          : d?.method === 'GRAVEDAD'
          ? 'por gravedad'
          : d?.method === 'ASPERSION'
          ? 'por aspersión'
          : d?.method === 'MICROASPERSION'
          ? 'por microaspersión'
          : d?.method === 'SURCOS'
          ? 'por surcos'
          : d?.method === 'OTRO'
          ? 'por otro método'
          : '';
      return [hours, method].filter(Boolean).join(' ');
    }
    case 'FERTILIZACION': {
      const d = specific as FertilizacionData;
      const fert = d?.fertilizerName || 'Biol / Abono';
      const dose = d?.doseKg ? `(${d.doseKg} kg)` : '';
      return [fert, dose].filter(Boolean).join(' ');
    }
    case 'SANIDAD': {
      const d = specific as SanidadData;
      const pest = d?.targetPest || 'Control fitosanitario';
      const prod = d?.productName ? `• ${d.productName}` : '';
      return [pest, prod].filter(Boolean).join(' ');
    }
    case 'PODA': {
      const d = specific as PodaData;
      const type =
        d?.pruningType === 'SANITARIA'
          ? 'Ramas secas'
          : d?.pruningType === 'FORMACION'
          ? 'Formación de copa'
          : 'Mantenimiento';
      return type;
    }
    case 'POSTCOSECHA': {
      const d = specific as PostcosechaData;
      const process = d.processType ? d.processType.toLowerCase() : 'postcosecha';
      const batch = d.packagingBatch ? `• lote ${d.packagingBatch}` : '';
      return [process, batch].filter(Boolean).join(' ');
    }
    case 'APLICACION_INSUMOS': {
      const d = specific as AplicacionInsumosData;
      return d?.productName || 'Insumo foliar';
    }
    default:
      return act.description || 'Labor registrada';
  }
}

function formatFieldDate(dateStr?: string): string {
  if (!dateStr) return 'Hoy';
  try {
    const now = new Date();
    const todayYMD = now.toISOString().split('T')[0];
    if (dateStr.startsWith(todayYMD)) {
      return 'Hoy';
    }

    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const yestYMD = yesterday.toISOString().split('T')[0];
    if (dateStr.startsWith(yestYMD)) {
      return 'Ayer';
    }

    const parts = dateStr.split('T')[0].split('-');
    if (parts.length === 3) {
      const monthIndex = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic'];
      const monthName = months[monthIndex] || '';
      return `${day} ${monthName}`;
    }

    const d = new Date(dateStr);
    return `${d.getDate()} ${d.toLocaleDateString('es-PE', { month: 'short' })}`;
  } catch {
    return dateStr;
  }
}

// ==========================================
// ESTILOS VISUALES ANDEAN BOTANICAL PRECISION
// ==========================================

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  notFoundWrap: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.md,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm + 4,
    paddingBottom: 64,
    alignItems: 'center',
  },
  contentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    paddingBottom: 80,
  },
  canvas: {
    width: '100%',
    maxWidth: 640,
  },
  canvasDesktop: {
    maxWidth: 1200,
  },

  desktopGrid: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    width: '100%',
  },
  desktopColLeft: {
    flex: 1,
    gap: 12,
  },
  desktopColRight: {
    flex: 1,
    gap: 12,
  },
  mobileStack: {
    width: '100%',
    gap: 12,
  },

  card: {
    width: '100%',
  },

  // Cabeceras unificadas de sección
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 8,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  sectionIconBadge: {
    width: 28,
    height: 28,
    borderRadius: Radius.xs,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  sectionTitle: {
    fontSize: 14,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    letterSpacing: -0.2,
  },

  // Cuadrícula Simétrica 3x2 con bordes hairline de 1px
  specTable: {
    borderWidth: 1,
    borderRadius: Radius.md,
    overflow: 'hidden',
  },
  specRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  specRowLast: {
    flexDirection: 'row',
  },
  specCell: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 8,
    paddingHorizontal: 10,
    justifyContent: 'center',
  },
  specCellBorderRight: {
    borderRightWidth: 1,
  },
  techSpecLabel: {
    fontSize: 10.5,
    fontFamily: Fonts.body,
    fontWeight: '600',
    marginBottom: 1,
  },
  techSpecValue: {
    fontSize: 12.5,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    lineHeight: 16,
  },

  // Pasaporte Digital QR Horizontal y Limpio
  passportSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  passportMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  qrFrameWrapper: {
    padding: 5,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  passportMetaCol: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  passportTitle: {
    fontSize: 13.5,
    fontFamily: Fonts.heading,
    fontWeight: '700',
  },
  passportSub: {
    fontSize: 11.5,
    fontFamily: Fonts.body,
    lineHeight: 15,
  },
  qrActionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  primaryActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    minHeight: 34,
    borderRadius: Radius.sm,
    borderWidth: 1,
    paddingHorizontal: 8,
  },
  primaryActionBtnText: {
    fontSize: 14,
    fontFamily: Fonts.heading,
    fontWeight: '700',
  },
  secondaryActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    minHeight: 34,
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: 8,
  },
  secondaryActionBtnText: {
    fontSize: 13,
    fontFamily: Fonts.heading,
    fontWeight: '600',
  },

  // 2. Cuadrícula de Cosecha de 3 Columnas Simétricas
  qualityMetricsGrid: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: Radius.md,
    overflow: 'hidden',
  },
  qualityMetricCell: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRightWidth: 1,
    justifyContent: 'center',
  },
  qualityMetricCellLast: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 8,
    paddingHorizontal: 10,
    justifyContent: 'center',
  },
  qualityMetricLabel: {
    fontSize: 10.5,
    fontFamily: Fonts.body,
    fontWeight: '600',
  },
  qualityMetricNumber: {
    fontSize: 14,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },

  // 3. Cuaderno de Labores
  inlineAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    minHeight: 44,
    borderRadius: Radius.sm,
    borderWidth: 1,
    flexShrink: 0,
  },
  inlineAddBtnText: {
    fontSize: 11.5,
    fontFamily: Fonts.heading,
    fontWeight: '700',
  },
  filterScrollView: {
    marginBottom: 6,
  },
  filterScroll: {
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 2,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    minHeight: 44,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 11.5,
    fontFamily: Fonts.heading,
    fontWeight: '600',
  },

  // Filas de Actividades compactas
  activitiesList: {
    borderTopWidth: 1,
    marginTop: 4,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    minHeight: 72,
  },
  activityRowContent: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  activityRowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  activityTitleInline: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
    minWidth: 0,
  },
  activityNameText: {
    fontSize: 15,
    fontFamily: Fonts.heading,
    fontWeight: '700',
  },
  statusMicroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  statusMicroPillText: {
    fontSize: 10,
    fontFamily: Fonts.body,
    fontWeight: '600',
  },
  activityRightMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 0,
  },
  activityDateText: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '600',
  },
  deleteActivityBtn: {
    width: 44,
    height: 44,
    borderRadius: Radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activitySummaryText: {
    fontSize: 12,
    fontFamily: Fonts.body,
    lineHeight: 16,
  },
});
