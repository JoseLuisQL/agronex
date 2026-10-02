// expo/app/(productor)/lot/[id].tsx
// Ficha Técnica y Pasaporte QR - Lote Agrícola Palto Hass Andarapa
// Diseño Limpio, Minimalista y Responsivo (Escritorio / Móvil)
// REGLAS: Cero emojis. MaterialIcons vectoriales. Sin em-dashes. Tipado estricto.

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../../src/context/AppProvider';
import { Colors } from '../../../src/theme/colors';
import { Radius, Spacing, Typography, Shadows, Fonts } from '../../../src/theme/tokens';
import { Header } from '../../../src/components/Header';
import { Badge } from '../../../src/components/Badge';
import { UserAvatar } from '../../../src/components/UserAvatar';
import { LaborThumbnail } from '../../../src/components/LaborThumbnail';
import { QrCodeRenderer } from '../../../src/components/QrCodeRenderer';
import { DeleteActivityModal } from '../../../src/components/modals/DeleteActivityModal';
import type { Activity, ActivityType, CosechaData } from '../../../../packages/contracts/src';

type FilterType = 'TODAS' | ActivityType;

const FILTER_OPTIONS: { key: FilterType; label: string; icon: keyof typeof MaterialIcons.glyphMap }[] = [
  { key: 'TODAS', label: 'Todas', icon: 'list-alt' },
  { key: 'COSECHA', label: 'Cosecha', icon: 'shopping-basket' },
  { key: 'RIEGO', label: 'Riego', icon: 'water-drop' },
  { key: 'SANIDAD', label: 'Sanidad', icon: 'shield' },
  { key: 'FERTILIZACION', label: 'Nutrición', icon: 'eco' },
  { key: 'PODA', label: 'Poda', icon: 'content-cut' },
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

  // Actividades del lote
  const lotActivities = useMemo(() => {
    const raw = (snapshot?.activities || []).filter((a) => a.lotId === lot?.id);
    return [...raw].sort(
      (a, b) => new Date(b.date || b.createdAt).getTime() - new Date(a.date || a.createdAt).getTime()
    );
  }, [snapshot?.activities, lot?.id]);

  // Filtrado reactivo de actividades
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

    if (values.length === 0) {
      return {
        hasData: false,
        avg: null,
        isOptimal: false,
        progress: 0,
        totalBoxes: 0,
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

  const openPublicTrace = (url: string) => {
    router.push(`/trace/${qrToken}` as any);
  };

  // ==========================================
  // SECCIÓN 1: IDENTIDAD Y FICHA AGRONÓMICA
  // ==========================================
  const renderIdentityCard = () => (
    <View style={styles.card}>
      <View style={styles.identityHeader}>
        <View style={styles.identityLeft}>
          <View style={styles.tagRow}>
            <View style={styles.varietyBadge}>
              <Text style={styles.varietyBadgeText}>PALTO {lot?.variety || 'HASS'}</Text>
            </View>
            <Badge
              size="sm"
              variant={lot?.status === 'ACTIVO' ? 'success' : 'neutral'}
              label={lot?.status || 'ACTIVO'}
            />
          </View>
          <Text style={styles.lotCodeTitle}>Lote {lot?.code || '01'}</Text>
          <View style={styles.parcelLocationRow}>
            <MaterialIcons name="landscape" size={15} color={Colors.primary} style={{ marginRight: 4 }} />
            <Text style={styles.parcelNameText}>
              {parcel?.name || 'Parcela Huaycco'} • Sector {producer?.sector || 'Andarapa'}
            </Text>
          </View>
        </View>

        {/* Productor Titular */}
        <View style={styles.producerBox}>
          <UserAvatar name={producer?.fullName || 'Productor'} role="productor" size={40} />
          <View style={styles.producerInfo}>
            <Text style={styles.producerLabel}>TITULAR RESPONSABLE</Text>
            <Text style={styles.producerName} numberOfLines={1}>
              {producer?.fullName || 'Productor Titular'}
            </Text>
            <Text style={styles.producerDni}>
              {producer?.dni ? `DNI ${producer.dni}` : 'Comunidad Andarapa'}
            </Text>
          </View>
        </View>
      </View>

      {/* Grilla Agronómica Esencial (2x2 Móvil / 4 Columnas Escritorio) */}
      <View style={styles.paramsGrid}>
        {/* Parámetro 1: Superficie */}
        <View style={styles.paramItem}>
          <View style={styles.paramIconCircle}>
            <MaterialIcons name="square-foot" size={16} color={Colors.primary} />
          </View>
          <View style={styles.paramTextContainer}>
            <Text style={styles.paramLabel}>SUPERFICIE</Text>
            <Text style={styles.paramValue}>
              {lot?.areaM2 ? `${(lot.areaM2 / 10000).toFixed(2)} Ha` : '0.50 Ha'}
            </Text>
            <Text style={styles.paramSub}>
              {lot?.areaM2 ? `${lot.areaM2.toLocaleString()} m²` : '5,000 m²'}
            </Text>
          </View>
        </View>

        {/* Parámetro 2: Población de árboles */}
        <View style={styles.paramItem}>
          <View style={styles.paramIconCircle}>
            <MaterialIcons name="park" size={16} color={Colors.primary} />
          </View>
          <View style={styles.paramTextContainer}>
            <Text style={styles.paramLabel}>ÁRBOLES HASS</Text>
            <Text style={styles.paramValue}>
              {lot?.treeCount ? `${lot.treeCount} plantas` : '180 plantas'}
            </Text>
            <Text style={styles.paramSub}>En producción</Text>
          </View>
        </View>

        {/* Parámetro 3: Altitud y Riego */}
        <View style={styles.paramItem}>
          <View style={styles.paramIconCircle}>
            <MaterialIcons name="terrain" size={16} color={Colors.primary} />
          </View>
          <View style={styles.paramTextContainer}>
            <Text style={styles.paramLabel}>ALTITUD (RN-04)</Text>
            <Text style={styles.paramValue}>
              {parcel?.altitudeMsnm ? `${parcel.altitudeMsnm} msnm` : '2,850 msnm'}
            </Text>
            <Text style={styles.paramSub}>
              Riego {parcel?.irrigationType ? parcel.irrigationType.toLowerCase() : 'goteo'}
            </Text>
          </View>
        </View>

        {/* Parámetro 4: Patrón y Antigüedad */}
        <View style={styles.paramItem}>
          <View style={styles.paramIconCircle}>
            <MaterialIcons name="history-edu" size={16} color={Colors.primary} />
          </View>
          <View style={styles.paramTextContainer}>
            <Text style={styles.paramLabel}>PORTAINJERTO</Text>
            <Text style={styles.paramValue}>
              {lot?.rootstock ? `Patrón ${lot.rootstock}` : 'Patrón Zutano'}
            </Text>
            <Text style={styles.paramSub}>
              {lot?.yearPlanted ? `Plantado en ${lot.yearPlanted}` : 'Establecido 2020'}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );

  // ==========================================
  // SECCIÓN 2: PASAPORTE QR (RN-01 INMUTABLE)
  // ==========================================
  const renderQrPassportCard = () => (
    <View style={styles.card}>
      <View style={styles.sectionHeaderRow}>
        <View style={styles.sectionTitleGroup}>
          <MaterialIcons name="qr-code-scanner" size={20} color={Colors.primary} style={{ marginRight: 6 }} />
          <Text style={styles.sectionTitle}>Pasaporte QR de Trazabilidad</Text>
        </View>
        <Badge size="sm" variant="success" iconName="verified" label="RN-01 INMUTABLE" />
      </View>

      <Text style={styles.qrDescriptionText}>
        Código digital oficial para compradores, acopiadores y fiscalizadores fitosanitarios.
      </Text>

      <View style={styles.qrContainer}>
        <QrCodeRenderer
          token={qrToken}
          size={isDesktop ? 200 : 175}
          ecl="H"
          meta={{
            lotCode: lot?.code,
            parcelName: parcel?.name,
            producerName: producer?.fullName,
            variety: lot?.variety,
            altitudeMsnm: parcel?.altitudeMsnm,
          }}
          showActions={true}
          showMetaCard={false}
          onOpenTrace={openPublicTrace}
        />
      </View>
    </View>
  );

  // ==========================================
  // SECCIÓN 3: CONTROL DE CALIDAD Y COSECHA (RN-03)
  // ==========================================
  const renderQualityCard = () => (
    <View style={styles.card}>
      <View style={styles.sectionHeaderRow}>
        <View style={styles.sectionTitleGroup}>
          <MaterialIcons name="science" size={20} color={Colors.primary} style={{ marginRight: 6 }} />
          <Text style={styles.sectionTitle}>Control de Calidad y Cosecha</Text>
        </View>
        <Text style={styles.rn03Badge}>NORMA RN-03</Text>
      </View>

      {dryMatterMetrics.hasData ? (
        <View style={styles.qualityBody}>
          <View style={styles.qualityTopRow}>
            <View>
              <Text style={styles.qualityMetricLabel}>MATERIA SECA PROMEDIO</Text>
              <Text style={styles.qualityMetricNumber}>{dryMatterMetrics.avg}% MS</Text>
            </View>
            <View
              style={[
                styles.qualityStatusBadge,
                dryMatterMetrics.isOptimal ? styles.qualityStatusBadgeOptimal : styles.qualityStatusBadgeDev,
              ]}
            >
              <MaterialIcons
                name={dryMatterMetrics.isOptimal ? 'check-circle' : 'hourglass-top'}
                size={14}
                color={dryMatterMetrics.isOptimal ? Colors.primary : Colors.tertiary}
                style={{ marginRight: 4 }}
              />
              <Text
                style={[
                  styles.qualityStatusText,
                  dryMatterMetrics.isOptimal ? styles.qualityStatusTextOptimal : styles.qualityStatusTextDev,
                ]}
              >
                {dryMatterMetrics.isOptimal ? 'ÓPTIMO EXPORTACIÓN' : 'EN MADURACIÓN'}
              </Text>
            </View>
          </View>

          {/* Barra de Progreso con umbral 21.5% */}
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
            <Text style={styles.progressLegendText}>Mínimo técnico SENASA: 21.5%</Text>
            <Text style={styles.progressLegendText}>
              {dryMatterMetrics.totalBoxes > 0
                ? `${dryMatterMetrics.totalBoxes} jabas acopiadas`
                : `${harvestActs.length} registros de cosecha`}
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.emptyQualityBox}>
          <MaterialIcons name="eco" size={24} color={Colors.outline} />
          <Text style={styles.emptyQualityTitle}>Sin cosechas asentadas</Text>
          <Text style={styles.emptyQualitySub}>
            El porcentaje de materia seca se calculará automáticamente al registrar labores de cosecha.
          </Text>
        </View>
      )}
    </View>
  );

  // ==========================================
  // SECCIÓN 4: BITÁCORA DE LABORES AGRONÓMICAS
  // ==========================================
  const renderActivitiesSection = () => (
    <View style={styles.card}>
      <View style={styles.activitiesHeaderRow}>
        <View>
          <View style={styles.sectionTitleGroup}>
            <MaterialIcons name="assignment" size={20} color={Colors.primary} style={{ marginRight: 6 }} />
            <Text style={styles.sectionTitle}>Labores Agronómicas</Text>
          </View>
          <Text style={styles.activitiesCountSub}>
            {lotActivities.length === 1
              ? '1 labor registrada en el lote'
              : `${lotActivities.length} labores registradas en el lote`}
          </Text>
        </View>

        {/* Botón CTA para registrar nueva labor */}
        <TouchableOpacity
          style={styles.addLaborBtn}
          onPress={navigateToRegisterActivity}
          activeOpacity={0.8}
        >
          <MaterialIcons name="add" size={18} color="#FFFFFF" style={{ marginRight: 4 }} />
          <Text style={styles.addLaborBtnText}>Registrar Labor</Text>
        </TouchableOpacity>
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
                size={14}
                color={isSelected ? '#FFFFFF' : Colors.primary}
                style={{ marginRight: 4 }}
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
          <MaterialIcons name="history" size={32} color={Colors.outline} />
          <Text style={styles.emptyActivitiesTitle}>
            {activeFilter === 'TODAS'
              ? 'No hay labores registradas en este lote'
              : `Sin labores de tipo ${activeFilter.toLowerCase()}`}
          </Text>
          <Text style={styles.emptyActivitiesDesc}>
            Registre las labores de riego, nutrición, poda o cosecha para mantener el cuaderno de campo al día.
          </Text>
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={navigateToRegisterActivity}
            activeOpacity={0.85}
          >
            <MaterialIcons name="add-task" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
            <Text style={styles.emptyActionBtnText}>Registrar Labor Ahora</Text>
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

            // Detalle descriptivo según tipo
            let specificSummary = '';
            if (act.type === 'COSECHA') {
              const boxes = specific?.boxCount ? `${specific.boxCount} jabas` : '';
              const dm = specific?.dryMatterPercentage ? `${specific.dryMatterPercentage}% MS` : '';
              specificSummary = [boxes, dm].filter(Boolean).join(' • ') || 'Corte de cosecha exportable';
            } else if (act.type === 'RIEGO') {
              const method = specific?.method ? `Riego por ${String(specific.method).toLowerCase()}` : 'Riego';
              const hours = specific?.durationHours ? `${specific.durationHours} hrs` : '';
              specificSummary = [method, hours].filter(Boolean).join(' • ');
            } else if (act.type === 'SANIDAD') {
              const prod = specific?.productName ? String(specific.productName) : '';
              const pest = specific?.targetPest ? `Control de ${specific.targetPest}` : '';
              specificSummary = [prod, pest].filter(Boolean).join(' • ') || 'Monitoreo fitosanitario';
            } else if (act.type === 'FERTILIZACION') {
              const fert = specific?.fertilizerName ? String(specific.fertilizerName) : 'Nutrición';
              const dose = specific?.doseKg ? `${specific.doseKg} kg` : '';
              specificSummary = [fert, dose].filter(Boolean).join(' • ');
            } else if (act.type === 'PODA') {
              specificSummary = specific?.pruningType
                ? `Poda ${String(specific.pruningType).toLowerCase()}`
                : 'Manejo de canopia';
            } else {
              specificSummary = act.description || 'Labor técnica ejecutada en campo';
            }

            return (
              <View key={act.id} style={styles.activityItem}>
                <LaborThumbnail
                  photoUri={photoUri}
                  type={act.type}
                  size={44}
                  borderRadius={Radius.sm}
                  style={{ marginRight: Spacing.sm }}
                />

                <View style={styles.activityContent}>
                  <View style={styles.activityMetaRow}>
                    <View style={styles.activityTypeGroup}>
                      <Text style={styles.activityTypeTitle}>{formatActivityTypeName(act.type)}</Text>
                      {act.isAudited && (
                        <View style={styles.auditedBadge}>
                          <MaterialIcons name="verified" size={11} color={Colors.primaryDark} style={{ marginRight: 2 }} />
                          <Text style={styles.auditedBadgeText}>AUDITADA</Text>
                        </View>
                      )}
                    </View>
                    <View style={styles.activityActionsGroup}>
                      <View
                        style={[
                          styles.activityStatusTag,
                          isPendingSync ? styles.activityStatusTagPending : styles.activityStatusTagSynced,
                        ]}
                      >
                        <Text
                          style={[
                            styles.activityStatusTagText,
                            isPendingSync ? styles.activityStatusTagTextPending : styles.activityStatusTagTextSynced,
                          ]}
                        >
                          {isPendingSync ? 'PENDIENTE SYNC' : 'SINCRONIZADO'}
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={styles.deleteActivityBtn}
                        onPress={() => setActivityToDelete(act)}
                        activeOpacity={0.7}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        accessibilityLabel="Anular labor agronómica"
                      >
                        <MaterialIcons
                          name="delete-outline"
                          size={16}
                          color={act.isAudited ? Colors.textMuted : Colors.danger}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <Text style={styles.activitySummaryText}>{specificSummary}</Text>

                  <View style={styles.activityFooterRow}>
                    <View style={styles.activityFooterItem}>
                      <MaterialIcons name="event" size={13} color={Colors.outline} style={{ marginRight: 3 }} />
                      <Text style={styles.activityFooterText}>{act.date}</Text>
                    </View>
                    <View style={styles.activityFooterItem}>
                      <MaterialIcons name="person" size={13} color={Colors.outline} style={{ marginRight: 3 }} />
                      <Text style={styles.activityFooterText}>
                        {producer?.fullName ? producer.fullName.split(' ')[0] : 'Operador'}
                      </Text>
                    </View>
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
        subtitle={`${parcel?.name || 'Parcela Huaycco'} • ${parcel?.altitudeMsnm || 2850} msnm`}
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

              {/* Columna Derecha: Bitácora de Labores Agronómicas */}
              <View style={styles.desktopColRight}>
                {renderActivitiesSection()}
              </View>
            </View>
          ) : (
            /* ========================================= */
            /* MODO MÓVIL (FLUJO COMPACTO Y ERGONÓMICO)  */
            /* ========================================= */
            <View style={styles.mobileStack}>
              {renderIdentityCard()}
              {renderQrPassportCard()}
              {renderQualityCard()}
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

function formatActivityTypeName(type: ActivityType): string {
  switch (type) {
    case 'COSECHA':
      return 'Cosecha de Exportación';
    case 'RIEGO':
      return 'Riego Tecnificado';
    case 'SANIDAD':
      return 'Control Fitosanitario';
    case 'FERTILIZACION':
      return 'Nutrición del Suelo';
    case 'PODA':
      return 'Poda de Manejo';
    case 'POSTCOSECHA':
      return 'Manejo Postcosecha';
    case 'APLICACION_INSUMOS':
      return 'Aplicación de Insumos';
    default:
      return type;
  }
}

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
    paddingBottom: 60,
    alignItems: 'center',
  },
  contentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    paddingBottom: 80,
  },
  canvas: {
    width: '100%',
    maxWidth: 600,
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

  // 1. Identidad
  identityHeader: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingBottom: Spacing.sm + 4,
    marginBottom: Spacing.sm + 4,
    gap: Spacing.xs,
  },
  identityLeft: {
    gap: 4,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  varietyBadge: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.xs,
  },
  varietyBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.primary,
    letterSpacing: 0.5,
  },
  lotCodeTitle: {
    fontSize: 22,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.ink,
    letterSpacing: -0.5,
  },
  parcelLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  parcelNameText: {
    fontSize: 13,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  producerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLow,
    padding: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: 4,
  },
  producerInfo: {
    marginLeft: 10,
    flex: 1,
  },
  producerLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 0.5,
  },
  producerName: {
    fontSize: 13,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    color: Colors.ink,
  },
  producerDni: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    color: Colors.textSecondary,
  },

  // Parámetros Agronómicos (2x2 en móvil / 4 columnas en desktop)
  paramsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  paramItem: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '48%',
    backgroundColor: Colors.surfaceContainerLow,
    padding: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  paramIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  paramTextContainer: {
    flex: 1,
  },
  paramLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 0.5,
  },
  paramValue: {
    fontSize: 12,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    color: Colors.ink,
  },
  paramSub: {
    fontSize: 10,
    color: Colors.textSecondary,
  },

  // 2. Pasaporte QR
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  sectionTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 15,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.ink,
  },
  qrDescriptionText: {
    fontSize: 12,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
    lineHeight: 16,
  },
  qrContainer: {
    alignItems: 'center',
    paddingTop: Spacing.xs,
  },

  // 3. Calidad y Cosecha
  rn03Badge: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.primary,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
    letterSpacing: 0.5,
  },
  qualityBody: {
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: Spacing.sm + 2,
    gap: 8,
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
    fontSize: 18,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.ink,
  },
  qualityStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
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
    fontSize: 10,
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
    height: 8,
    backgroundColor: Colors.surfaceContainerHighest,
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
  },
  progressLegendText: {
    fontSize: 10,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  emptyQualityBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    gap: 4,
  },
  emptyQualityTitle: {
    fontSize: 13,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    color: Colors.ink,
  },
  emptyQualitySub: {
    fontSize: 11,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    maxWidth: 280,
  },

  // 4. Labores Agronómicas
  activitiesHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  activitiesCountSub: {
    fontSize: 11,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  addLaborBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    height: 38,
    borderRadius: Radius.sm,
  },
  addLaborBtnText: {
    fontSize: 12,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  filterScroll: {
    flexDirection: 'row',
    gap: 6,
    paddingBottom: Spacing.sm,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    height: 30,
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
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },

  // Lista de Actividades
  activitiesList: {
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 10,
  },
  activityContent: {
    flex: 1,
  },
  activityMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  activityTypeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    flexWrap: 'wrap',
  },
  activityTypeTitle: {
    fontSize: 13,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    color: Colors.ink,
  },
  auditedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: Radius.xs,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  auditedBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.primaryDark,
  },
  activityActionsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  deleteActivityBtn: {
    padding: 4,
    borderRadius: Radius.xs,
    backgroundColor: Colors.dangerSoft,
  },
  activityStatusTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  activityStatusTagPending: {
    backgroundColor: Colors.warningSoft,
  },
  activityStatusTagSynced: {
    backgroundColor: Colors.primaryLight,
  },
  activityStatusTagText: {
    fontSize: 9,
    fontWeight: '800',
  },
  activityStatusTagTextPending: {
    color: Colors.warning,
  },
  activityStatusTagTextSynced: {
    color: Colors.primary,
  },
  activitySummaryText: {
    fontSize: 12,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  activityFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 4,
  },
  activityFooterItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  activityFooterText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    color: Colors.textMuted,
  },

  // Estado vacío
  emptyActivitiesBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xl,
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: Spacing.xs,
    paddingHorizontal: Spacing.md,
    gap: 6,
  },
  emptyActivitiesTitle: {
    fontSize: 13,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    color: Colors.ink,
    textAlign: 'center',
  },
  emptyActivitiesDesc: {
    fontSize: 11,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    maxWidth: 280,
    marginBottom: 8,
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    height: 38,
    borderRadius: Radius.sm,
  },
  emptyActionBtnText: {
    fontSize: 12,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
