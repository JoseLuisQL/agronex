// expo/app/(productor)/lot/[id].tsx
// Ficha Técnica y Pasaporte QR del Productor - Palto Hass Andarapa
// Diseñado para agricultores: ultra simple, tipografía grande, cero jerga técnica, cero emojis.
// Conexión reactiva con Snapshot y Outbox (offline-first).

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
  Share,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../../src/context/AppProvider';
import { Colors } from '../../../src/theme/colors';
import { Radius, Spacing, Typography, Shadows, Fonts } from '../../../src/theme/tokens';
import { Header } from '../../../src/components/Header';
import { Badge } from '../../../src/components/Badge';
import { LaborThumbnail } from '../../../src/components/LaborThumbnail';
import { QrCodeRenderer } from '../../../src/components/QrCodeRenderer';
import { DeleteActivityModal } from '../../../src/components/modals/DeleteActivityModal';
import { TracePassportIllustration } from '../../../src/components/illustrations';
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

const FILTER_OPTIONS: { key: FilterType; label: string; icon: keyof typeof MaterialIcons.glyphMap }[] = [
  { key: 'TODAS', label: 'Todas', icon: 'list-alt' },
  { key: 'COSECHA', label: 'Cosecha', icon: 'shopping-basket' },
  { key: 'RIEGO', label: 'Riego', icon: 'water-drop' },
  { key: 'FERTILIZACION', label: 'Abono', icon: 'eco' },
  { key: 'SANIDAD', label: 'Sanidad', icon: 'pest-control' },
  { key: 'PODA', label: 'Poda', icon: 'content-cut' },
  { key: 'POSTCOSECHA', label: 'Postcosecha', icon: 'inventory-2' },
  { key: 'APLICACION_INSUMOS', label: 'Insumos', icon: 'science' },
];

export default function LotDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const { snapshot, outbox } = useApp();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;

  const [activeFilter, setActiveFilter] = useState<FilterType>('TODAS');
  const [activityToDelete, setActivityToDelete] = useState<Activity | null>(null);

  // Lote actual o primer lote disponible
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

  // Filtrado de actividades
  const filteredActivities = useMemo(() => {
    if (activeFilter === 'TODAS') return lotActivities;
    return lotActivities.filter((a) => a.type === activeFilter);
  }, [lotActivities, activeFilter]);

  // Métricas reales de Cosecha y Materia Seca (RN-03: Mínimo 21.5% para Hass de exportación)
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

  const handleShareQr = async () => {
    try {
      const traceUrl = `https://agronex.pe/trace/${qrToken}`;
      await Share.share({
        title: `Pasaporte QR - ${lot?.code || 'Lote'}`,
        message: `Pasaporte de Trazabilidad del Lote ${lot?.code || ''} (Palto ${lot?.variety || 'Hass'}):\n${traceUrl}\nMuestra el origen y las labores agrícolas certificadas en Andarapa.`,
        url: traceUrl,
      });
    } catch {
      // Ignorar cancelaciones de usuario
    }
  };

  // ==========================================
  // SECCIÓN 1: IDENTIDAD CLARA DEL LOTE
  // ==========================================
  const renderIdentityCard = () => (
    <View style={styles.card}>
      <View style={styles.lotHeaderBox}>
        <View style={styles.lotBadgeRow}>
          <View style={styles.lotTypePill}>
            <MaterialIcons name="eco" size={14} color={Colors.primary} style={{ marginRight: 4 }} />
            <Text style={styles.lotTypePillText}>LOTE DE PRODUCCIÓN</Text>
          </View>
          <View style={styles.lotActivePill}>
            <MaterialIcons name="check-circle" size={14} color={Colors.primary} style={{ marginRight: 4 }} />
            <Text style={styles.lotActivePillText}>Lote Activo</Text>
          </View>
        </View>

        {/* Código grande del lote */}
        <Text style={styles.lotBigCode}>{lot?.code || 'LOTE-AND-001'}</Text>

        <Text style={styles.lotLocationText}>
          {parcel?.name || 'Parcela'} • Sector {producer?.sector || 'Andarapa'}
        </Text>
      </View>

      {/* 3 Datos Principales de Campo */}
      <View style={styles.quickStatsRow}>
        {/* Variedad */}
        <View style={styles.quickStatBox}>
          <View style={styles.quickStatIconWrap}>
            <MaterialIcons name="spa" size={22} color={Colors.primary} />
          </View>
          <Text style={styles.quickStatLabel}>VARIEDAD</Text>
          <Text style={styles.quickStatValue}>Palto {lot?.variety || 'Hass'}</Text>
          <Text style={styles.quickStatSub}>Calidad Exportación</Text>
        </View>

        {/* Árboles */}
        <View style={styles.quickStatBox}>
          <View style={styles.quickStatIconWrap}>
            <MaterialIcons name="park" size={22} color={Colors.primary} />
          </View>
          <Text style={styles.quickStatLabel}>ÁRBOLES</Text>
          <Text style={styles.quickStatValue}>{lot?.treeCount || 180} plantas</Text>
          <Text style={styles.quickStatSub}>En producción</Text>
        </View>

        {/* Sector y Altitud */}
        <View style={styles.quickStatBox}>
          <View style={styles.quickStatIconWrap}>
            <MaterialIcons name="landscape" size={22} color={Colors.primary} />
          </View>
          <Text style={styles.quickStatLabel}>SECTOR</Text>
          <Text style={styles.quickStatValue}>{producer?.sector || 'Andarapa'}</Text>
          <Text style={styles.quickStatSub}>{parcel?.altitudeMsnm || 2850} msnm</Text>
        </View>
      </View>

      {/* Propietario Titular */}
      <View style={styles.producerFooterRow}>
        <View style={styles.producerAvatarBox}>
          <MaterialIcons name="person" size={20} color={Colors.primary} />
        </View>
        <View style={styles.producerInfoCol}>
          <Text style={styles.producerLabelSmall}>TITULAR DEL LOTE</Text>
          <Text style={styles.producerFullName}>{producer?.fullName || 'Productor Registrado'}</Text>
        </View>
        {producer?.dni && (
          <View style={styles.dniBadge}>
            <Text style={styles.dniBadgeText}>DNI {producer.dni}</Text>
          </View>
        )}
      </View>
    </View>
  );

  // ==========================================
  // SECCIÓN 2: PASAPORTE QR DE TRAZABILIDAD
  // ==========================================
  const renderQrPassportCard = () => (
    <View style={styles.card}>
      <View style={styles.sectionHeaderRow}>
        <MaterialIcons name="qr-code-2" size={24} color={Colors.primary} style={{ marginRight: 8 }} />
        <View>
          <Text style={styles.sectionTitle}>Pasaporte QR de Trazabilidad</Text>
          <Text style={styles.sectionSubtitle}>Identificación oficial del lote para exportación</Text>
        </View>
      </View>

      {/* Ilustración de Trazabilidad y Rutas de Exportación Internacional */}
      <View style={styles.passportBannerCard}>
        <TracePassportIllustration width="100%" height={130} />
      </View>

      {/* Mensaje de orientación claro y sin tecnicismos */}
      <View style={styles.qrAdviceCard}>
        <MaterialIcons
          name="verified"
          size={24}
          color={Colors.primary}
          style={styles.qrAdviceIcon}
        />
        <Text style={styles.qrAdviceMessage}>
          Muestra este código al inspector de SENASA o al comprador para demostrar el origen y las labores de tu palta.
        </Text>
      </View>

      {/* Código QR grande y limpio */}
      <View style={styles.qrContainer}>
        <QrCodeRenderer
          token={qrToken}
          size={isDesktop ? 220 : 190}
          ecl="H"
          meta={{
            lotCode: lot?.code,
            parcelName: parcel?.name,
            producerName: producer?.fullName,
            variety: lot?.variety,
            altitudeMsnm: parcel?.altitudeMsnm,
          }}
          showActions={false}
          showMetaCard={false}
          simpleMode={true}
          customHint="Escanea con la cámara de cualquier celular para ver la trazabilidad"
          onOpenTrace={openPublicTrace}
        />
      </View>

      {/* Botones Grandes Táctiles para Campo */}
      <View style={styles.qrActionButtonsStack}>
        {/* Botón Principal: Compartir QR */}
        <TouchableOpacity
          style={styles.bigShareBtn}
          onPress={handleShareQr}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Compartir Pasaporte QR con comprador o inspector"
        >
          <MaterialIcons name="share" size={22} color="#FFFFFF" style={{ marginRight: 8 }} />
          <Text style={styles.bigShareBtnText}>Compartir Pasaporte QR</Text>
        </TouchableOpacity>

        {/* Botón Secundario: Ver lo que ve el comprador */}
        <TouchableOpacity
          style={styles.bigTraceBtn}
          onPress={openPublicTrace}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Ver la ficha pública de trazabilidad del lote"
        >
          <MaterialIcons name="visibility" size={20} color={Colors.primary} style={{ marginRight: 8 }} />
          <Text style={styles.bigTraceBtnText}>Ver lo que ve el Comprador</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  // ==========================================
  // SECCIÓN 3: CONTROL DE MADUREZ Y COSECHA
  // ==========================================
  const renderQualityCard = () => (
    <View style={styles.card}>
      <View style={styles.sectionHeaderRow}>
        <MaterialIcons name="eco" size={22} color={Colors.primary} style={{ marginRight: 8 }} />
        <View>
          <Text style={styles.sectionTitle}>Madurez de la Fruta (Materia Seca)</Text>
          <Text style={styles.sectionSubtitle}>Medición técnica para autorizar la cosecha</Text>
        </View>
      </View>

      {dryMatterMetrics.hasData ? (
        <View style={styles.qualityBody}>
          <View style={styles.qualityTopRow}>
            <View>
              <Text style={styles.qualityMetricLabel}>MATERIA SECA PROMEDIO</Text>
              <Text style={styles.qualityMetricNumber}>{dryMatterMetrics.avg}%</Text>
            </View>

            <View
              style={[
                styles.qualityStatusBadge,
                dryMatterMetrics.isOptimal ? styles.qualityStatusBadgeOptimal : styles.qualityStatusBadgeDev,
              ]}
            >
              <MaterialIcons
                name={dryMatterMetrics.isOptimal ? 'check-circle' : 'hourglass-top'}
                size={16}
                color={dryMatterMetrics.isOptimal ? Colors.primary : Colors.tertiary}
                style={{ marginRight: 6 }}
              />
              <Text
                style={[
                  styles.qualityStatusText,
                  dryMatterMetrics.isOptimal ? styles.qualityStatusTextOptimal : styles.qualityStatusTextDev,
                ]}
              >
                {dryMatterMetrics.isOptimal ? 'LISTO PARA COSECHA' : 'EN MADURACIÓN'}
              </Text>
            </View>
          </View>

          {/* Barra de Progreso */}
          <View style={styles.progressBarTrack}>
            <View
              style={[
                styles.progressBarFill,
                {
                  width: `${dryMatterMetrics.progress}%`,
                  backgroundColor: dryMatterMetrics.isOptimal ? Colors.primary : Colors.tertiary,
                },
              ]}
            />
          </View>

          <View style={styles.progressLegendRow}>
            <Text style={styles.progressLegendText}>Mínimo para exportar: 21.5% SENASA</Text>
            <Text style={styles.progressLegendText}>
              {dryMatterMetrics.totalBoxes > 0
                ? `${dryMatterMetrics.totalBoxes} jabas cosechadas`
                : `${harvestActs.length} cosechas anotadas`}
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.emptyQualityBox}>
          <View style={styles.emptyQualityIconWrap}>
            <MaterialIcons name="eco" size={24} color={Colors.primary} />
          </View>
          <Text style={styles.emptyQualityTitle}>Aún no has anotado cosechas en este lote</Text>
          <Text style={styles.emptyQualitySub}>
            Cuando anotes cosechas, aquí se calculará la materia seca de tu fruta para saber si ya está lista para exportar.
          </Text>
        </View>
      )}
    </View>
  );

  // ==========================================
  // SECCIÓN 4: BOTÓN GIGANTE PARA ANOTAR LABOR
  // ==========================================
  const renderHeroAddButton = () => (
    <TouchableOpacity
      activeOpacity={0.88}
      style={styles.heroAddBtn}
      onPress={navigateToRegisterActivity}
      accessibilityRole="button"
      accessibilityLabel="Anotar labor agronómica en este lote"
    >
      <View style={styles.heroAddBtnLeft}>
        <View style={styles.heroAddBtnIconBox}>
          <MaterialIcons name="edit-note" size={30} color="#FFFFFF" />
        </View>
        <View style={styles.heroAddBtnTexts}>
          <Text style={styles.heroAddBtnTitle}>ANOTAR TRABAJO EN ESTE LOTE</Text>
          <Text style={styles.heroAddBtnSub}>Toca aquí para anotar cosecha, riego, abono o poda</Text>
        </View>
      </View>
      <View style={styles.heroAddBtnPlusCircle}>
        <MaterialIcons name="add" size={24} color="#FFFFFF" />
      </View>
    </TouchableOpacity>
  );

  // ==========================================
  // SECCIÓN 5: HISTORIAL SIMPLIFICADO DE LABORES
  // ==========================================
  const renderActivitiesSection = () => (
    <View style={styles.card}>
      <View style={styles.activitiesHeaderRow}>
        <View>
          <View style={styles.sectionHeaderRow}>
            <MaterialIcons name="menu-book" size={22} color={Colors.primary} style={{ marginRight: 8 }} />
            <Text style={styles.sectionTitle}>Cuaderno de Labores</Text>
          </View>
          <Text style={styles.activitiesCountSub}>
            {lotActivities.length === 1
              ? '1 labor anotada en este lote'
              : `${lotActivities.length} labores anotadas en este lote`}
          </Text>
        </View>
      </View>

      {/* Píldoras de Filtro Rápido */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterScroll}
      >
        {FILTER_OPTIONS.map((opt) => {
          const isSelected = activeFilter === opt.key;
          const count =
            opt.key === 'TODAS'
              ? lotActivities.length
              : lotActivities.filter((a) => a.type === opt.key).length;

          return (
            <TouchableOpacity
              key={opt.key}
              style={[styles.filterChip, isSelected && styles.filterChipActive]}
              onPress={() => setActiveFilter(opt.key)}
              activeOpacity={0.7}
            >
              <MaterialIcons
                name={opt.icon}
                size={16}
                color={isSelected ? '#FFFFFF' : Colors.primary}
                style={{ marginRight: 6 }}
              />
              <Text style={[styles.filterChipText, isSelected && styles.filterChipTextActive]}>
                {opt.label} ({count})
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Lista de Actividades */}
      {filteredActivities.length === 0 ? (
        <View style={styles.emptyActivitiesBox}>
          <MaterialIcons name="assignment" size={36} color={Colors.outline} />
          <Text style={styles.emptyActivitiesTitle}>
            {activeFilter === 'TODAS'
              ? 'No hay labores anotadas en este lote'
              : `Sin labores de ${activeFilter.toLowerCase()}`}
          </Text>
          <Text style={styles.emptyActivitiesDesc}>
            Anota tus riegos, abonados, podas o cosechas para mantener al día el cuaderno de campo.
          </Text>
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={navigateToRegisterActivity}
            activeOpacity={0.85}
          >
            <MaterialIcons name="add" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
            <Text style={styles.emptyActionBtnText}>Anotar Labor Ahora</Text>
          </TouchableOpacity>
        </View>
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

            // Resumen descriptivo en lenguaje de campo sencillo
            const laborSummary = renderSimpleLaborSummary(act);
            const laborDate = formatFieldDate(act.date || act.createdAt);

            return (
              <View key={act.id} style={styles.activityCard}>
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
                      <Text style={styles.activityNameText}>{getLaborFriendlyTitle(act.type)}</Text>
                      <Text style={styles.activityDateText}>{laborDate}</Text>
                    </View>

                    {/* Botón anular labor o indicador de auditoría */}
                    {act.isAudited ? (
                      <View
                        style={styles.deleteActivityBtn}
                        accessibilityLabel="Labor auditada por técnico (no modificable)"
                      >
                        <MaterialIcons
                          name="lock"
                          size={16}
                          color={Colors.textMuted}
                        />
                      </View>
                    ) : (
                      <TouchableOpacity
                        style={styles.deleteActivityBtn}
                        onPress={() => setActivityToDelete(act)}
                        activeOpacity={0.7}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        accessibilityLabel="Anular labor"
                      >
                        <MaterialIcons
                          name="delete-outline"
                          size={18}
                          color={Colors.danger}
                        />
                      </TouchableOpacity>
                    )}
                  </View>

                  {/* Resumen en lenguaje de campo */}
                  <Text style={styles.activitySummaryText}>{laborSummary}</Text>

                  {/* Badges de estado claros */}
                  <View style={styles.activityStatusRow}>
                    {isPendingSync ? (
                      <View style={styles.statusPillPending}>
                        <MaterialIcons name="cloud-queue" size={13} color={Colors.warning} style={{ marginRight: 4 }} />
                        <Text style={styles.statusPillPendingText}>Guardado en celular</Text>
                      </View>
                    ) : (
                      <View style={styles.statusPillSynced}>
                        <MaterialIcons name="cloud-done" size={13} color={Colors.primary} style={{ marginRight: 4 }} />
                        <Text style={styles.statusPillSyncedText}>Guardado seguro</Text>
                      </View>
                    )}

                    {act.isAudited && (
                      <View style={styles.statusPillAudited}>
                        <MaterialIcons name="verified" size={13} color={Colors.primaryDark} style={{ marginRight: 4 }} />
                        <Text style={styles.statusPillAuditedText}>Verificado por técnico</Text>
                      </View>
                    )}
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );

  return (
    <View style={styles.screen}>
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
              {/* Columna Izquierda: Identidad + Pasaporte QR + Calidad */}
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
      const method = d?.method === 'GOTEO' ? 'por goteo' : d?.method === 'GRAVEDAD' ? 'por gravedad' : d?.method === 'ASPERSION' ? 'por aspersión' : '';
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
      const pest = d?.targetPest ? `Curación contra ${d.targetPest}` : 'Control fitosanitario';
      const prod = d?.productName ? `con ${d.productName}` : '';
      return [pest, prod].filter(Boolean).join(' ');
    }
    case 'PODA': {
      const d = specific as PodaData;
      const type = d?.pruningType === 'SANITARIA' ? 'de ramas secas' : d?.pruningType === 'FORMACION' ? 'de formación' : 'de mantenimiento';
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
// ESTILOS VISUALES LIMPIOS Y PROFESIONALES
// ==========================================

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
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
    maxWidth: 1200,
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
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    ...Shadows.tactile1,
  },

  // 1. Identidad del Lote
  lotHeaderBox: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingBottom: Spacing.sm + 2,
    marginBottom: Spacing.sm + 2,
  },
  lotBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  lotTypePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.xs,
  },
  lotTypePillText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.primary,
    letterSpacing: 0.5,
  },
  lotActivePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.xs,
  },
  lotActivePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  lotBigCode: {
    fontSize: 26,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.ink,
    letterSpacing: -0.5,
    marginVertical: 2,
  },
  lotLocationText: {
    fontSize: 14,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
    fontWeight: '500',
  },

  // 3 Datos Rápidos de Campo
  quickStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: Spacing.sm + 4,
  },
  quickStatBox: {
    flex: 1,
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 10,
    alignItems: 'center',
  },
  quickStatIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  quickStatLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  quickStatValue: {
    fontSize: 13,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.ink,
    textAlign: 'center',
  },
  quickStatSub: {
    fontSize: 10,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
    marginTop: 2,
    textAlign: 'center',
  },

  // Productor Titular
  producerFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLow,
    padding: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  producerAvatarBox: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  producerInfoCol: {
    flex: 1,
  },
  producerLabelSmall: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 0.5,
  },
  producerFullName: {
    fontSize: 13,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    color: Colors.ink,
  },
  dniBadge: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.xs,
  },
  dniBadgeText: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    color: Colors.textSecondary,
  },

  // 2. Pasaporte QR
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.ink,
  },
  sectionSubtitle: {
    fontSize: 12,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
  },
  passportBannerCard: {
    width: '100%',
    borderRadius: Radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceContainerLow,
    marginVertical: Spacing.xs,
  },
  qrAdviceCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.surfaceContainerHigh,
    borderRadius: Radius.md,
    borderLeftWidth: 4,
    borderLeftColor: Colors.primary,
    padding: Spacing.sm + 2,
    marginVertical: Spacing.sm,
  },
  qrAdviceIcon: {
    marginRight: 10,
    marginTop: 1,
  },
  qrAdviceMessage: {
    flex: 1,
    fontSize: 13,
    fontFamily: Fonts.body,
    color: Colors.ink,
    lineHeight: 18,
    fontWeight: '500',
  },
  qrContainer: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  qrActionButtonsStack: {
    gap: 10,
    marginTop: Spacing.sm,
  },
  bigShareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 52,
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    ...Shadows.tactile1,
  },
  bigShareBtnText: {
    fontSize: 15,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  bigTraceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 46,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
  },
  bigTraceBtnText: {
    fontSize: 14,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    color: Colors.primary,
  },

  // 3. Calidad y Cosecha
  qualityBody: {
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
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
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 0.5,
  },
  qualityMetricNumber: {
    fontSize: 22,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.ink,
  },
  qualityStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.xs,
    borderWidth: 1,
  },
  qualityStatusBadgeOptimal: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.borderStrong,
  },
  qualityStatusBadgeDev: {
    backgroundColor: Colors.warningSoft,
    borderColor: Colors.border,
  },
  qualityStatusText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  qualityStatusTextOptimal: {
    color: Colors.primaryDark,
  },
  qualityStatusTextDev: {
    color: Colors.tertiary,
  },
  progressBarTrack: {
    height: 10,
    backgroundColor: Colors.surfaceContainerHighest,
    borderRadius: 5,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 5,
  },
  progressLegendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressLegendText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  emptyQualityBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    gap: 6,
  },
  emptyQualityIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyQualityTitle: {
    fontSize: 14,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    color: Colors.ink,
    textAlign: 'center',
  },
  emptyQualitySub: {
    fontSize: 12,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    maxWidth: 320,
    lineHeight: 16,
  },

  // 4. Botón Hero Gigante para Anotar Labor
  heroAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.primary,
    borderRadius: Radius.lg,
    paddingVertical: 14,
    paddingHorizontal: 16,
    ...Shadows.tactile1,
  },
  heroAddBtnLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  heroAddBtnIconBox: {
    width: 44,
    height: 44,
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
    fontSize: 14,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  heroAddBtnSub: {
    fontSize: 11,
    fontFamily: Fonts.body,
    color: 'rgba(255, 255, 255, 0.85)',
    marginTop: 2,
  },
  heroAddBtnPlusCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },

  // 5. Historial de Labores
  activitiesHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  activitiesCountSub: {
    fontSize: 12,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  smallAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    height: 36,
    borderRadius: Radius.sm,
  },
  smallAddBtnText: {
    fontSize: 12,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  filterScroll: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: Spacing.sm,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 34,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },

  // Tarjetas de Actividades
  activitiesList: {
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  activityCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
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
    fontSize: 14,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.ink,
  },
  activityDateText: {
    fontSize: 12,
    fontFamily: Fonts.body,
    color: Colors.textMuted,
    marginTop: 1,
  },
  deleteActivityBtn: {
    padding: 4,
    borderRadius: Radius.xs,
    backgroundColor: Colors.dangerSoft,
    marginLeft: 6,
  },
  activitySummaryText: {
    fontSize: 13,
    fontFamily: Fonts.body,
    color: Colors.text,
    marginTop: 4,
    lineHeight: 17,
  },
  activityStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    flexWrap: 'wrap',
  },
  statusPillPending: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.warningSoft,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  statusPillPendingText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.warning,
  },
  statusPillSynced: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  statusPillSyncedText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  statusPillAudited: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  statusPillAuditedText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.primaryDark,
  },

  // Estado vacío de actividades
  emptyActivitiesBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.lg,
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: Spacing.xs,
    paddingHorizontal: Spacing.md,
    gap: 6,
  },
  emptyActivitiesTitle: {
    fontSize: 14,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    color: Colors.ink,
    textAlign: 'center',
  },
  emptyActivitiesDesc: {
    fontSize: 12,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    maxWidth: 300,
    lineHeight: 16,
    marginBottom: 6,
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    height: 40,
    borderRadius: Radius.sm,
  },
  emptyActionBtnText: {
    fontSize: 13,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
