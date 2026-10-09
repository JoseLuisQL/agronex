// expo/app/(productor)/lot/[id].tsx
// Ficha Técnica y Pasaporte QR del Productor - Palto Hass Andarapa
// Andean Botanical Precision (Enterprise Agritech OS) • Cero Emojis
// Conexión reactiva instantánea (0 ms de latencia visual) con Snapshot y Outbox offline-first.

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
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
import { Card, Badge, Header, EmptyState } from '../../../src/components/ui';
import { LaborThumbnail } from '../../../src/components/LaborThumbnail';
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
} from '../../../../packages/contracts/src';

type FilterType = 'TODAS' | ActivityType;

interface FilterOption {
  key: FilterType;
  label: string;
  icon: SemanticIconName;
}

const FILTER_OPTIONS: FilterOption[] = [
  { key: 'TODAS', label: 'Todas', icon: 'list_filter' },
  { key: 'COSECHA', label: 'Cosecha', icon: 'harvest' },
  { key: 'RIEGO', label: 'Riego', icon: 'irrigation' },
  { key: 'FERTILIZACION', label: 'Abono', icon: 'fertilizacion' },
  { key: 'PODA', label: 'Poda', icon: 'pruning' },
  { key: 'SANIDAD', label: 'Sanidad', icon: 'sanidad' },
  { key: 'POSTCOSECHA', label: 'Postcosecha', icon: 'postcosecha' },
  { key: 'APLICACION_INSUMOS', label: 'Insumos', icon: 'insumos' },
];

export default function LotDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const { snapshot, outbox } = useApp();
  const { colors } = useTheme();
  const { isDesktop } = useResponsive();

  const [activeFilter, setActiveFilter] = useState<FilterType>('TODAS');
  const [activityToDelete, setActivityToDelete] = useState<Activity | null>(null);
  const [copiedToken, setCopiedToken] = useState(false);

  // Lote actual o primer lote disponible del snapshot
  const lot = useMemo(() => {
    return snapshot?.lots.find((l) => l.id === id) || snapshot?.lots[0];
  }, [snapshot?.lots, id]);

  // Parcela y productor asociados al lote
  const parcel = useMemo(() => {
    return snapshot?.parcels.find((p) => p.id === lot?.parcelId) || snapshot?.parcels[0];
  }, [snapshot?.parcels, lot?.parcelId]);

  const producer = useMemo(() => {
    return snapshot?.producers.find((p) => p.id === parcel?.producerId) || snapshot?.producers[0];
  }, [snapshot?.producers, parcel?.producerId]);

  // Actividades del lote ordenadas cronológicamente (más recientes primero)
  const lotActivities = useMemo(() => {
    const raw = (snapshot?.activities || []).filter((a) => a.lotId === lot?.id);
    return [...raw].sort(
      (a, b) => new Date(b.date || b.createdAt).getTime() - new Date(a.date || a.createdAt).getTime()
    );
  }, [snapshot?.activities, lot?.id]);

  // Filtrado de actividades instantáneo en memoria (0 ms de latencia)
  const filteredActivities = useMemo(() => {
    if (activeFilter === 'TODAS') return lotActivities;
    return lotActivities.filter((a) => a.type === activeFilter);
  }, [lotActivities, activeFilter]);

  // Métricas de Cosecha y Materia Seca (RN-03: Mínimo 21.5% para Hass de exportación)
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
        progress: 0,
        totalBoxes,
        totalKg,
      };
    }

    const avg = Number((values.reduce((s, v) => s + v, 0) / values.length).toFixed(1));
    const isOptimal = avg >= 21.5;
    const progress = Math.min(100, Math.max(5, ((avg - 15) / (30 - 15)) * 100));

    return {
      hasData: true,
      avg,
      isOptimal,
      progress,
      totalBoxes,
      totalKg,
    };
  }, [harvestActs]);

  const qrToken = lot?.qrToken || '00000000-0000-0000-0000-000000000000';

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

  const handleCopyToken = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(qrToken);
      }
      setCopiedToken(true);
      setTimeout(() => setCopiedToken(false), 2200);
    } catch {
      setCopiedToken(true);
      setTimeout(() => setCopiedToken(false), 2200);
    }
  };

  const handleShareQr = async () => {
    try {
      await Share.share({
        title: `Pasaporte QR - ${lot?.code || 'Lote'}`,
        message: `Pasaporte de Trazabilidad del Lote ${lot?.code || ''} (Palto ${lot?.variety || 'Hass'}):\n${traceUrl}\nMuestra el origen y las labores agrícolas certificadas en Andarapa.`,
        url: traceUrl,
      });
    } catch {
      // Ignorar cancelaciones
    }
  };

  // ==========================================
  // SECCIÓN 1: FICHA TÉCNICA DE PALTO HASS
  // (Variedad, Portainjerto, Año, Árboles, Área)
  // ==========================================
  const renderIdentityCard = () => (
    <Card variant="default" padding="md" style={styles.card}>
      <View style={[styles.lotHeaderBox, { borderBottomColor: colors.border }]}>
        <View style={styles.lotBadgeRow}>
          <Badge
            variant="neutral"
            size="sm"
            iconName="lot"
            label="FICHA TÉCNICA CATASTRADA"
          />
          <Badge
            variant="success"
            size="sm"
            iconName="check_circle"
            label={lot?.status === 'ACTIVO' ? 'Lote Activo' : lot?.status || 'Lote Activo'}
          />
        </View>

        <Text style={[styles.lotBigCode, { color: colors.text }]}>
          {lot?.code || 'LOTE-AND-001'}
        </Text>

        <Text style={[styles.lotLocationText, { color: colors.textSecondary }]}>
          {parcel?.name || 'Parcela Principal'} • Sector {producer?.sector || 'Andarapa'}
        </Text>
      </View>

      {/* 5 Datos Técnicos del Palto Hass */}
      <View style={styles.techSpecsGrid}>
        {/* 1. Variedad */}
        <View
          style={[
            styles.techSpecBox,
            { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
          ]}
        >
          <View style={[styles.techSpecIconWrap, { backgroundColor: colors.primarySoft }]}>
            <Icon name="fruit" size={18} color={colors.primary} />
          </View>
          <Text style={[styles.techSpecLabel, { color: colors.textMuted }]}>VARIEDAD</Text>
          <Text style={[styles.techSpecValue, { color: colors.text }]}>
            Palto {lot?.variety || 'Hass'}
          </Text>
        </View>

        {/* 2. Portainjerto */}
        <View
          style={[
            styles.techSpecBox,
            { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
          ]}
        >
          <View style={[styles.techSpecIconWrap, { backgroundColor: colors.primarySoft }]}>
            <Icon name="sprout" size={18} color={colors.primary} />
          </View>
          <Text style={[styles.techSpecLabel, { color: colors.textMuted }]}>PORTAINJERTO</Text>
          <Text style={[styles.techSpecValue, { color: colors.text }]}>
            {lot?.rootstock || 'Topa Topa'}
          </Text>
        </View>

        {/* 3. Año de Plantación */}
        <View
          style={[
            styles.techSpecBox,
            { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
          ]}
        >
          <View style={[styles.techSpecIconWrap, { backgroundColor: colors.primarySoft }]}>
            <Icon name="calendar" size={18} color={colors.primary} />
          </View>
          <Text style={[styles.techSpecLabel, { color: colors.textMuted }]}>PLANTACIÓN</Text>
          <Text style={[styles.techSpecValue, { color: colors.text }]}>
            {lot?.yearPlanted ? `Año ${lot.yearPlanted}` : 'Año 2020'}
          </Text>
        </View>

        {/* 4. Cantidad de Árboles */}
        <View
          style={[
            styles.techSpecBox,
            { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
          ]}
        >
          <View style={[styles.techSpecIconWrap, { backgroundColor: colors.primarySoft }]}>
            <Icon name="tree" size={18} color={colors.primary} />
          </View>
          <Text style={[styles.techSpecLabel, { color: colors.textMuted }]}>POBLACIÓN</Text>
          <Text style={[styles.techSpecValue, { color: colors.text }]}>
            {lot?.treeCount || 0} plantas
          </Text>
        </View>

        {/* 5. Área de Superficie */}
        <View
          style={[
            styles.techSpecBox,
            { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
          ]}
        >
          <View style={[styles.techSpecIconWrap, { backgroundColor: colors.primarySoft }]}>
            <Icon name="lot" size={18} color={colors.primary} />
          </View>
          <Text style={[styles.techSpecLabel, { color: colors.textMuted }]}>SUPERFICIE</Text>
          <Text style={[styles.techSpecValue, { color: colors.text }]}>
            {lot?.areaM2
              ? lot.areaM2 >= 10000
                ? `${(lot.areaM2 / 10000).toFixed(2)} ha`
                : `${lot.areaM2.toLocaleString('es-PE')} m²`
              : '0.50 ha'}
          </Text>
        </View>

        {/* 6. Altitud Andina */}
        <View
          style={[
            styles.techSpecBox,
            { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
          ]}
        >
          <View style={[styles.techSpecIconWrap, { backgroundColor: colors.primarySoft }]}>
            <Icon name="mountain" size={18} color={colors.primary} />
          </View>
          <Text style={[styles.techSpecLabel, { color: colors.textMuted }]}>ALTITUD</Text>
          <Text style={[styles.techSpecValue, { color: colors.text }]}>
            {parcel?.altitudeMsnm || 2850} msnm
          </Text>
        </View>
      </View>

      {/* Titular Propietario */}
      <View
        style={[
          styles.producerFooterRow,
          { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
        ]}
      >
        <View style={[styles.producerAvatarBox, { backgroundColor: colors.primarySoft }]}>
          <Icon name="user" size={18} color={colors.primary} />
        </View>
        <View style={styles.producerInfoCol}>
          <Text style={[styles.producerLabelSmall, { color: colors.textMuted }]}>
            TITULAR DEL LOTE
          </Text>
          <Text style={[styles.producerFullName, { color: colors.text }]}>
            {producer?.fullName || 'Productor Registrado'}
          </Text>
        </View>
        {producer?.dni && (
          <View
            style={[
              styles.dniBadge,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.dniBadgeText, { color: colors.textSecondary }]}>
              DNI {producer.dni}
            </Text>
          </View>
        )}
      </View>
    </Card>
  );

  // ==========================================
  // SECCIÓN 2: PASAPORTE QR DE TRAZABILIDAD
  // (SVG QR, Copiar Token, Compartir, Ver Ficha)
  // ==========================================
  const renderQrPassportCard = () => (
    <Card variant="default" padding="md" style={styles.card}>
      <View style={styles.sectionHeaderRow}>
        <View style={[styles.sectionHeaderIconWrap, { backgroundColor: colors.primarySoft }]}>
          <Icon name="qr" size={20} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Pasaporte QR de Trazabilidad
          </Text>
          <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
            Código SVG verificable en campo y mercado
          </Text>
        </View>
        <Badge
          variant="success"
          size="sm"
          iconName="verified"
          label="Nivel H • ISO 18004"
        />
      </View>

      {/* Código QR nítido en SVG sobre marco blanco */}
      <View style={styles.qrContainer}>
        <View style={[styles.qrFrameWrapper, { borderColor: colors.border }]}>
          <QRCode
            value={traceUrl}
            size={isDesktop ? 200 : 180}
            color="#0C100D"
            backgroundColor="#FFFFFF"
            ecl="H"
            quietZone={8}
          />
        </View>
        <Text style={[styles.qrScanHint, { color: colors.textSecondary }]}>
          Escanee con cualquier smartphone para consultar la ficha pública de origen y labores.
        </Text>
      </View>

      {/* Fila del Token con Botón de Copiar */}
      <View
        style={[
          styles.tokenBox,
          { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
        ]}
      >
        <View style={styles.tokenCol}>
          <Text style={[styles.tokenLabel, { color: colors.textMuted }]}>
            TOKEN INMUTABLE (RN-01)
          </Text>
          <Text
            style={[styles.tokenValue, { color: colors.text }]}
            numberOfLines={1}
            ellipsizeMode="middle"
          >
            {qrToken}
          </Text>
        </View>
        <Pressable
          style={({ pressed }) => [
            styles.copyTokenBtn,
            {
              backgroundColor: copiedToken ? colors.primary : colors.surface,
              borderColor: copiedToken ? colors.primary : colors.border,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
          onPress={handleCopyToken}
          accessibilityRole="button"
          accessibilityLabel="Copiar token inmutable al portapapeles"
        >
          <View style={{ marginRight: 5 }}>
            <Icon
              name={copiedToken ? 'check' : 'copy'}
              size={14}
              color={copiedToken ? '#FFFFFF' : colors.primary}
            />
          </View>
          <Text
            style={[
              styles.copyTokenBtnText,
              { color: copiedToken ? '#FFFFFF' : colors.text },
            ]}
          >
            {copiedToken ? 'Copiado' : 'Copiar Token'}
          </Text>
        </Pressable>
      </View>

      {/* Botones de Acción: Compartir y Ver Ficha */}
      <View style={styles.qrActionButtonsStack}>
        <Pressable
          style={({ pressed }) => [
            styles.bigShareBtn,
            {
              backgroundColor: colors.primary,
              opacity: pressed ? 0.88 : 1,
            },
          ]}
          onPress={handleShareQr}
          accessibilityRole="button"
          accessibilityLabel="Compartir Pasaporte QR"
        >
          <View style={{ marginRight: 8 }}>
            <Icon name="share" size={18} color="#FFFFFF" />
          </View>
          <Text style={styles.bigShareBtnText}>Compartir Pasaporte QR</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.bigTraceBtn,
            {
              backgroundColor: colors.surfaceSubtle,
              borderColor: colors.border,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
          onPress={openPublicTrace}
          accessibilityRole="button"
          accessibilityLabel="Ver ficha pública de trazabilidad"
        >
          <View style={{ marginRight: 8 }}>
            <Icon name="external_link" size={17} color={colors.primary} />
          </View>
          <Text style={[styles.bigTraceBtnText, { color: colors.primary }]}>
            Ver Ficha Pública
          </Text>
        </Pressable>
      </View>
    </Card>
  );

  // ==========================================
  // SECCIÓN 3: CONTROL DE MADUREZ Y COSECHA
  // (RN-03: Mínimo 21.5% materia seca exportación)
  // ==========================================
  const renderQualityCard = () => (
    <Card variant="default" padding="md" style={styles.card}>
      <View style={styles.sectionHeaderRow}>
        <View style={[styles.sectionHeaderIconWrap, { backgroundColor: colors.harvestSoft }]}>
          <Icon name="harvest" size={20} color={colors.harvest} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Materia Seca y Cosecha
          </Text>
          <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
            Estándar de exportabilidad RN-03 (≥ 21.5%)
          </Text>
        </View>
      </View>

      {dryMatterMetrics.hasData ? (
        <View
          style={[
            styles.qualityBody,
            { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
          ]}
        >
          <View style={styles.qualityTopRow}>
            <View>
              <Text style={[styles.qualityMetricLabel, { color: colors.textMuted }]}>
                MATERIA SECA PROMEDIO
              </Text>
              <Text style={[styles.qualityMetricNumber, { color: colors.text }]}>
                {dryMatterMetrics.avg}%
              </Text>
            </View>

            <Badge
              variant={dryMatterMetrics.isOptimal ? 'success' : 'warning'}
              size="sm"
              iconName={dryMatterMetrics.isOptimal ? 'check_circle' : 'clock'}
              label={dryMatterMetrics.isOptimal ? 'APTO EXPORTACIÓN (≥ 21.5%)' : 'EN MADURACIÓN'}
            />
          </View>

          <View
            style={[
              styles.progressBarTrack,
              { backgroundColor: colors.border },
            ]}
          >
            <View
              style={[
                styles.progressBarFill,
                {
                  width: `${dryMatterMetrics.progress}%`,
                  backgroundColor: dryMatterMetrics.isOptimal ? colors.primary : colors.harvest,
                },
              ]}
            />
          </View>

          <View style={styles.progressLegendRow}>
            <Text style={[styles.progressLegendText, { color: colors.textSecondary }]}>
              Umbral mínimo de corte: 21.5%
            </Text>
            <Text style={[styles.progressLegendText, { color: colors.textSecondary }]}>
              {dryMatterMetrics.totalBoxes > 0
                ? `${dryMatterMetrics.totalBoxes} jabas (${dryMatterMetrics.totalKg} kg)`
                : `${harvestActs.length} cosechas registradas`}
            </Text>
          </View>
        </View>
      ) : (
        <View
          style={[
            styles.emptyQualityBox,
            { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
          ]}
        >
          <View style={[styles.emptyQualityIconWrap, { backgroundColor: colors.primarySoft }]}>
            <Icon name="sprout" size={22} color={colors.primary} />
          </View>
          <Text style={[styles.emptyQualityTitle, { color: colors.text }]}>
            Sin cosechas registradas en este lote
          </Text>
          <Text style={[styles.emptyQualitySub, { color: colors.textSecondary }]}>
            Al registrar cosechas, el sistema calculará automáticamente la materia seca promedio para certificar si la fruta está lista para exportación.
          </Text>
        </View>
      )}
    </Card>
  );

  // ==========================================
  // SECCIÓN 4: BOTÓN DE ACCIÓN RÁPIDA
  // ==========================================
  const renderHeroAddButton = () => (
    <Pressable
      style={({ pressed }) => [
        styles.heroAddBtn,
        {
          backgroundColor: colors.primary,
          opacity: pressed ? 0.9 : 1,
        },
      ]}
      onPress={navigateToRegisterActivity}
      accessibilityRole="button"
      accessibilityLabel="Anotar labor agronómica en este lote"
    >
      <View style={styles.heroAddBtnLeft}>
        <View style={styles.heroAddBtnIconBox}>
          <Icon name="plus" size={24} color="#FFFFFF" />
        </View>
        <View style={styles.heroAddBtnTexts}>
          <Text style={styles.heroAddBtnTitle}>ANOTAR LABOR EN ESTE LOTE</Text>
          <Text style={styles.heroAddBtnSub}>
            Toca aquí para registrar cosecha, riego, abono, poda o sanidad
          </Text>
        </View>
      </View>
      <View style={styles.heroAddBtnChevronCircle}>
        <Icon name="chevron_right" size={20} color="#FFFFFF" />
      </View>
    </Pressable>
  );

  // ==========================================
  // SECCIÓN 5: CUADERNO DE LABORES Y FILTROS
  // (Filtros horizontales instantáneos)
  // ==========================================
  const renderActivitiesSection = () => (
    <Card variant="default" padding="md" style={styles.card}>
      <View style={styles.activitiesHeaderRow}>
        <View style={styles.sectionHeaderRow}>
          <View style={[styles.sectionHeaderIconWrap, { backgroundColor: colors.primarySoft }]}>
            <Icon name="book" size={20} color={colors.primary} />
          </View>
          <View>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Cuaderno de Labores
            </Text>
            <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
              {lotActivities.length === 1
                ? '1 labor registrada en este lote'
                : `${lotActivities.length} labores registradas en este lote`}
            </Text>
          </View>
        </View>
      </View>

      {/* Píldoras de Filtro Rápido Horizontal (Instantáneo) */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterScroll}
        style={styles.filterScrollView}
      >
        {FILTER_OPTIONS.map((opt) => {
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
                  backgroundColor: isSelected ? colors.primary : colors.surfaceSubtle,
                  borderColor: isSelected ? colors.primary : colors.border,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
              onPress={() => setActiveFilter(opt.key)}
              accessibilityRole="button"
              accessibilityLabel={`Filtrar por ${opt.label}, ${count} labores`}
            >
              <View style={{ marginRight: 6 }}>
                <Icon
                  name={opt.icon}
                  size={14}
                  color={isSelected ? '#FFFFFF' : colors.primary}
                />
              </View>
              <Text
                style={[
                  styles.filterChipText,
                  { color: isSelected ? '#FFFFFF' : colors.text },
                ]}
              >
                {opt.label} ({count})
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Lista de Actividades Filtradas */}
      {filteredActivities.length === 0 ? (
        <EmptyState
          icon="lot"
          title={
            activeFilter === 'TODAS'
              ? 'No hay labores anotadas en este lote'
              : `Sin labores de ${activeFilter.toLowerCase()}`
          }
          description="Anota tus riegos, abonados, podas o cosechas para mantener al día el cuaderno de campo."
          actionLabel="Anotar Labor Ahora"
          onAction={navigateToRegisterActivity}
        />
      ) : (
        <View style={styles.activitiesList}>
          {filteredActivities.map((act) => {
            const isPendingSync = outbox.some((o) => o.id === act.id);
            const specific = (act.specificData || {}) as unknown as Record<string, unknown>;

            // Encontrar evidencia fotográfica vinculada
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
                  styles.activityCard,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: colors.border,
                  },
                ]}
              >
                <LaborThumbnail
                  photoUri={photoUri}
                  type={act.type}
                  size={52}
                  borderRadius={Radius.md}
                  style={{ marginRight: Spacing.sm }}
                />

                <View style={styles.activityCardContent}>
                  <View style={styles.activityCardTopRow}>
                    <View style={styles.activityTitleCol}>
                      <Text style={[styles.activityNameText, { color: colors.text }]}>
                        {getLaborFriendlyTitle(act.type)}
                      </Text>
                      <Text style={[styles.activityDateText, { color: colors.textMuted }]}>
                        {laborDate}
                      </Text>
                    </View>

                    {/* Botón anular labor o indicador de auditoría */}
                    {act.isAudited ? (
                      <View
                        style={[styles.deleteActivityBtn, { backgroundColor: colors.surface }]}
                        accessibilityLabel="Labor auditada por técnico (inmutable)"
                      >
                        <Icon name="lock" size={15} color={colors.textMuted} />
                      </View>
                    ) : (
                      <Pressable
                        style={({ pressed }) => [
                          styles.deleteActivityBtn,
                          {
                            backgroundColor: colors.dangerSoft,
                            opacity: pressed ? 0.7 : 1,
                          },
                        ]}
                        onPress={() => setActivityToDelete(act)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        accessibilityRole="button"
                        accessibilityLabel="Anular labor del cuaderno"
                      >
                        <Icon name="trash" size={15} color={colors.danger} />
                      </Pressable>
                    )}
                  </View>

                  {/* Resumen descriptivo en lenguaje de campo */}
                  <Text style={[styles.activitySummaryText, { color: colors.textSecondary }]}>
                    {laborSummary}
                  </Text>

                  {/* Badges de estado de sincronización y auditoría */}
                  <View style={styles.activityStatusRow}>
                    {isPendingSync ? (
                      <Badge
                        variant="warning"
                        size="sm"
                        iconName="wifi_off"
                        label="Guardado en celular"
                      />
                    ) : (
                      <Badge
                        variant="success"
                        size="sm"
                        iconName="check_circle"
                        label="Guardado seguro"
                      />
                    )}

                    {act.isAudited && (
                      <Badge
                        variant="neutral"
                        size="sm"
                        iconName="verified"
                        label="Verificado por técnico"
                      />
                    )}
                  </View>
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
        title={`Lote ${lot?.code || '01'}`}
        subtitle={`${parcel?.name || 'Parcela'} • Sector ${producer?.sector || 'Andarapa'}`}
        showBack
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.canvas, isDesktop && styles.canvasDesktop]}>
          {isDesktop ? (
            /* ========================================= */
            /* MODO ESCRITORIO (2 COLUMNAS BALANCEADAS)  */
            /* ========================================= */
            <View style={styles.desktopGrid}>
              {/* Columna Izquierda: Ficha Técnica + Pasaporte QR + Calidad */}
              <View style={styles.desktopColLeft}>
                {renderIdentityCard()}
                {renderQrPassportCard()}
                {renderQualityCard()}
              </View>

              {/* Columna Derecha: Botón de Anotar + Cuaderno de Labores */}
              <View style={styles.desktopColRight}>
                {renderHeroAddButton()}
                {renderActivitiesSection()}
              </View>
            </View>
          ) : (
            /* ========================================= */
            /* MODO MÓVIL (FLUJO SIMPLE Y ERGONÓMICO)    */
            /* ========================================= */
            <View style={styles.mobileStack}>
              {renderIdentityCard()}
              {renderQrPassportCard()}
              {renderQualityCard()}
              {renderHeroAddButton()}
              {renderActivitiesSection()}
            </View>
          )}
        </View>
      </ScrollView>

      <DeleteActivityModal
        visible={!!activityToDelete}
        onClose={() => setActivityToDelete(null)}
        activity={activityToDelete}
        lotCode={lot?.code}
      />
    </View>
  );
}

// ==========================================
// FUNCIONES AUXILIARES DE LENGUAJE DE CAMPO
// ==========================================

function getLaborFriendlyTitle(type: ActivityType): string {
  switch (type) {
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
      return 'Clasificación de Fruta';
    case 'APLICACION_INSUMOS':
      return 'Aplicación de Insumo';
    default:
      return 'Labor Agrícola';
  }
}

function renderSimpleLaborSummary(act: Activity): string {
  const specific = (act.specificData || {}) as Record<string, any>;

  switch (act.type) {
    case 'COSECHA': {
      const d = specific as CosechaData;
      const boxes = d?.boxCount ? `${d.boxCount} jabas cosechadas` : 'Cosecha realizada';
      const kg = d?.totalKg ? `(~${d.totalKg} kg)` : '';
      const dm = d?.dryMatterPercentage ? `• ${d.dryMatterPercentage}% materia seca` : '';
      return [boxes, kg, dm].filter(Boolean).join(' ');
    }
    case 'RIEGO': {
      const d = specific as RiegoData;
      const hours = d?.durationHours ? `${d.durationHours} horas de riego` : 'Riego realizado';
      const method =
        d?.method === 'GOTEO'
          ? 'por goteo'
          : d?.method === 'GRAVEDAD'
          ? 'por gravedad'
          : d?.method === 'ASPERSION'
          ? 'por aspersión'
          : '';
      return [hours, method].filter(Boolean).join(' ');
    }
    case 'FERTILIZACION': {
      const d = specific as FertilizacionData;
      const fert = d?.fertilizerName || 'Biol / Abono';
      const dose = d?.doseKg ? `(${d.doseKg} kg)` : '';
      return `Abonado con ${fert} ${dose}`.trim();
    }
    case 'SANIDAD': {
      const d = specific as SanidadData;
      const pest = d?.targetPest ? `Control contra ${d.targetPest}` : 'Control fitosanitario';
      const prod = d?.productName ? `con ${d.productName}` : '';
      return [pest, prod].filter(Boolean).join(' ');
    }
    case 'PODA': {
      const d = specific as PodaData;
      const type =
        d?.pruningType === 'SANITARIA'
          ? 'de ramas secas'
          : d?.pruningType === 'FORMACION'
          ? 'de formación'
          : 'de mantenimiento';
      return `Poda ${type}`;
    }
    case 'POSTCOSECHA':
      return 'Clasificación y pesado de fruta';
    case 'APLICACION_INSUMOS': {
      const d = specific as AplicacionInsumosData;
      return d?.productName ? `Aplicación de ${d.productName}` : 'Aplicación de insumo foliar';
    }
    default:
      return act.description || 'Labor agrícola realizada en el lote';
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
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: 70,
    alignItems: 'center',
  },
  contentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    paddingBottom: 90,
  },
  canvas: {
    width: '100%',
    maxWidth: 640,
  },
  canvasDesktop: {
    maxWidth: 1120,
  },

  // Layouts
  desktopGrid: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.lg,
    width: '100%',
  },
  desktopColLeft: {
    flex: 1,
    gap: Spacing.md,
  },
  desktopColRight: {
    flex: 1.15,
    gap: Spacing.md,
  },
  mobileStack: {
    width: '100%',
    gap: Spacing.md,
  },

  // Tarjeta Base
  card: {
    width: '100%',
  },

  // 1. Identidad del Lote
  lotHeaderBox: {
    borderBottomWidth: 1,
    paddingBottom: Spacing.sm + 2,
    marginBottom: Spacing.sm + 4,
  },
  lotBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
    flexWrap: 'wrap',
    gap: 6,
  },
  lotBigCode: {
    fontSize: 26,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    letterSpacing: -0.5,
    marginVertical: 4,
  },
  lotLocationText: {
    fontSize: 13,
    fontFamily: Fonts.body,
    fontWeight: '500',
  },

  // Cuadrícula de 6 especificaciones técnicas
  techSpecsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: Spacing.sm + 4,
  },
  techSpecBox: {
    flexBasis: '31%',
    flexGrow: 1,
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: 10,
    alignItems: 'center',
    minHeight: 88,
    justifyContent: 'center',
  },
  techSpecIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 5,
  },
  techSpecLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 2,
    textAlign: 'center',
  },
  techSpecValue: {
    fontSize: 12,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    textAlign: 'center',
  },

  // Productor Titular
  producerFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  producerAvatarBox: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  producerInfoCol: {
    flex: 1,
  },
  producerLabelSmall: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  producerFullName: {
    fontSize: 13,
    fontFamily: Fonts.heading,
    fontWeight: '700',
  },
  dniBadge: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.xs,
  },
  dniBadgeText: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '600',
  },

  // 2. Pasaporte QR
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
    gap: 10,
  },
  sectionHeaderIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 15,
    fontFamily: Fonts.heading,
    fontWeight: '700',
  },
  sectionSubtitle: {
    fontSize: 12,
    fontFamily: Fonts.body,
    marginTop: 1,
  },
  qrContainer: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  qrFrameWrapper: {
    backgroundColor: '#FFFFFF',
    padding: Spacing.xs,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrScanHint: {
    fontSize: 11,
    fontFamily: Fonts.body,
    textAlign: 'center',
    marginTop: Spacing.sm,
    maxWidth: 320,
    lineHeight: 15,
  },
  tokenBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    marginVertical: Spacing.xs,
    gap: 10,
  },
  tokenCol: {
    flex: 1,
  },
  tokenLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  tokenValue: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '600',
    marginTop: 2,
  },
  copyTokenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    height: 34,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  copyTokenBtnText: {
    fontSize: 12,
    fontWeight: '700',
    fontFamily: Fonts.heading,
  },
  qrActionButtonsStack: {
    gap: 8,
    marginTop: Spacing.sm,
  },
  bigShareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
  },
  bigShareBtnText: {
    fontSize: 14,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  bigTraceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
  },
  bigTraceBtnText: {
    fontSize: 13,
    fontFamily: Fonts.heading,
    fontWeight: '600',
  },

  // 3. Calidad y Cosecha
  qualityBody: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.sm + 4,
    gap: 8,
    marginTop: Spacing.xs,
  },
  qualityTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  qualityMetricLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  qualityMetricNumber: {
    fontSize: 22,
    fontFamily: Fonts.heading,
    fontWeight: '700',
  },
  progressBarTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressLegendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 4,
  },
  progressLegendText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '500',
  },
  emptyQualityBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: 6,
  },
  emptyQualityIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyQualityTitle: {
    fontSize: 13,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyQualitySub: {
    fontSize: 11,
    fontFamily: Fonts.body,
    textAlign: 'center',
    maxWidth: 320,
    lineHeight: 16,
  },

  // 4. Botón Hero para Anotar Labor
  heroAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Radius.lg,
    paddingVertical: 14,
    paddingHorizontal: 16,
    minHeight: 64,
  },
  heroAddBtnLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  heroAddBtnIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  heroAddBtnTexts: {
    flex: 1,
  },
  heroAddBtnTitle: {
    fontSize: 13,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  heroAddBtnSub: {
    fontSize: 11,
    fontFamily: Fonts.body,
    color: 'rgba(255, 255, 255, 0.85)',
    marginTop: 2,
  },
  heroAddBtnChevronCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },

  // 5. Historial de Labores
  activitiesHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  filterScrollView: {
    marginBottom: Spacing.sm,
  },
  filterScroll: {
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 4,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 34,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 12,
    fontFamily: Fonts.heading,
    fontWeight: '600',
  },

  // Tarjetas de Actividades
  activitiesList: {
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  activityCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: 12,
  },
  activityCardContent: {
    flex: 1,
  },
  activityCardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  activityTitleCol: {
    flex: 1,
  },
  activityNameText: {
    fontSize: 13,
    fontFamily: Fonts.heading,
    fontWeight: '700',
  },
  activityDateText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    marginTop: 1,
  },
  deleteActivityBtn: {
    width: 30,
    height: 30,
    borderRadius: Radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  activitySummaryText: {
    fontSize: 12,
    fontFamily: Fonts.body,
    marginTop: 4,
    lineHeight: 16,
  },
  activityStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    flexWrap: 'wrap',
  },
});
