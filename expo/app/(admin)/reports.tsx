// expo/app/(admin)/reports.tsx
// Módulo de Reportes por Productor, Parcela y Lote con Exportación Excel (.xlsx)
// Incluye matriz Pretest/Postest para la investigación de tesis - Andarapa
// Andean Botanical Precision - Cero Emojis - Cero Em-Dashes - Lucide Icons
//
import React, { useMemo, useState } from 'react';
import {
  View,
  ScrollView,
  Pressable,
  StyleSheet,
  Platform,
  Linking,
} from 'react-native';
import { useApp } from '../../src/context/AppProvider';
import { useTheme } from '../../src/theme/ThemeProvider';
import { useResponsive } from '../../src/theme/useResponsive';
import { Icon } from '../../src/theme/icons';
import { Radius, Spacing, Fonts } from '../../src/theme/tokens';
import {
  Card,
  Badge,
  Button,
  Header,
  StatCard,
  GuideStrip,
  StepHeader,
  useToast,
} from '../../src/components';
import { CalligraphRNText as Text } from '../../src/components/ui';
import { getBaseApiUrl } from '../../src/api/client';
import {
  computeScheduleDelayDays,
  getTodayLimaKey,
} from '../../../packages/contracts/src';

export default function ReportsScreen() {
  const { token, snapshot } = useApp();
  const { colors } = useTheme();
  const { isDesktop } = useResponsive();
  const toast = useToast();

  const todayKey = snapshot?.todayKey || getTodayLimaKey();
  const producers = useMemo(() => snapshot?.producers || [], [snapshot?.producers]);
  const parcels = useMemo(() => snapshot?.parcels || [], [snapshot?.parcels]);
  const lots = useMemo(() => snapshot?.lots || [], [snapshot?.lots]);
  const activities = useMemo(() => snapshot?.activities || [], [snapshot?.activities]);
  const schedules = useMemo(() => snapshot?.schedules || [], [snapshot?.schedules]);
  const buyerContacts = useMemo(() => snapshot?.buyerContacts || [], [snapshot?.buyerContacts]);
  const requirements = useMemo(
    () => snapshot?.certificationRequirements || [],
    [snapshot?.certificationRequirements]
  );
  const assessments = useMemo(() => snapshot?.assessments || [], [snapshot?.assessments]);

  const [filterProducerId, setFilterProducerId] = useState<string>('TODOS');
  const [filterParcelId, setFilterParcelId] = useState<string>('TODAS');
  const [filterLotId, setFilterLotId] = useState<string>('TODOS');

  const availableParcels = useMemo(() => {
    if (filterProducerId === 'TODOS') return parcels;
    return parcels.filter((p) => p.producerId === filterProducerId);
  }, [parcels, filterProducerId]);

  const availableLots = useMemo(() => {
    return lots.filter((l) => {
      if (filterProducerId !== 'TODOS' && l.producerId !== filterProducerId) return false;
      if (filterParcelId !== 'TODAS' && l.parcelId !== filterParcelId) return false;
      return true;
    });
  }, [lots, filterProducerId, filterParcelId]);

  const scopedStats = useMemo(() => {
    const lotIds = new Set(
      lots
        .filter((l) => {
          if (filterProducerId !== 'TODOS' && l.producerId !== filterProducerId) return false;
          if (filterParcelId !== 'TODAS' && l.parcelId !== filterParcelId) return false;
          if (filterLotId !== 'TODOS' && l.id !== filterLotId) return false;
          return true;
        })
        .map((l) => l.id)
    );
    const scopedActs = activities.filter((a) => lotIds.has(a.lotId) && !a.deletedAt);
    const scopedSchedules = schedules.filter((s) => lotIds.has(s.lotId));
    const delayedCount = scopedSchedules.filter(
      (s) => s.status === 'PENDIENTE' && computeScheduleDelayDays(s, todayKey) > 0
    ).length;
    const corrections = scopedActs.filter((a) => a.correctsActivityId).length;
    const repetitions = scopedActs.filter((a) => a.repetitionOfActivityId).length;
    const totalKg = scopedActs
      .filter((a) => a.type === 'COSECHA')
      .reduce((acc, a) => {
        const sd = a.specificData as { totalKg?: number };
        return acc + (Number(sd?.totalKg) || 0);
      }, 0);
    const scopedProducers = new Set(
      lots.filter((l) => lotIds.has(l.id)).map((l) => l.producerId)
    );
    const qrOpportunities = buyerContacts.filter(
      (b) =>
        scopedProducers.has(b.producerId) &&
        b.origin === 'QR_PUBLICO' &&
        ['OPORTUNIDAD', 'NEGOCIACION', 'CERRADO'].includes(b.status)
    ).length;
    return {
      activitiesCount: scopedActs.length,
      delayedCount,
      corrections,
      repetitions,
      totalKg: Math.round(totalKg * 100) / 100,
      qrOpportunities,
    };
  }, [activities, schedules, lots, buyerContacts, filterProducerId, filterParcelId, filterLotId, todayKey]);

  // Indicadores pretest/postest para la investigación
  const researchStats = useMemo(() => {
    let viPreSum = 0, viPreN = 0, viPostSum = 0, viPostN = 0;
    let vdPreSum = 0, vdPreN = 0, vdPostSum = 0, vdPostN = 0;
    for (const a of assessments) {
      if (a.instrumentType === 'VI_SISTEMA_QR' && a.phase === 'PRETEST') { viPreSum += a.totalScore; viPreN++; }
      if (a.instrumentType === 'VI_SISTEMA_QR' && a.phase === 'POSTEST') { viPostSum += a.totalScore; viPostN++; }
      if (a.instrumentType === 'VD_GESTION_AGRICOLA' && a.phase === 'PRETEST') { vdPreSum += a.totalScore; vdPreN++; }
      if (a.instrumentType === 'VD_GESTION_AGRICOLA' && a.phase === 'POSTEST') { vdPostSum += a.totalScore; vdPostN++; }
    }
    return {
      viPre: viPreN ? (viPreSum / viPreN).toFixed(1) : '-',
      viPost: viPostN ? (viPostSum / viPostN).toFixed(1) : '-',
      vdPre: vdPreN ? (vdPreSum / vdPreN).toFixed(1) : '-',
      vdPost: vdPostN ? (vdPostSum / vdPostN).toFixed(1) : '-',
    };
  }, [assessments]);

  const triggerDownload = (url: string, filename: string) => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const a = document.createElement('a');
      a.href = url;
      a.setAttribute('download', filename);
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } else {
      Linking.openURL(url);
    }
  };

  const handleExportExcel = () => {
    const params = new URLSearchParams();
    params.set('token', token || '');
    if (filterProducerId !== 'TODOS') params.set('producerId', filterProducerId);
    if (filterParcelId !== 'TODAS') params.set('parcelId', filterParcelId);
    if (filterLotId !== 'TODOS') params.set('lotId', filterLotId);
    const url = `${getBaseApiUrl()}/api/export/excel/report?${params.toString()}`;
    triggerDownload(url, 'agronex_reporte_integral.xlsx');
    toast.success(
      'Descarga Iniciada',
      'Reporte Excel integral con 8 hojas: productores, parcelas, lotes, labores, programación, certificaciones, compradores y pretest-postest.'
    );
  };

  const certProgress = useMemo(() => {
    if (requirements.length === 0) return 0;
    const completed = requirements.filter((r) => r.status === 'CUMPLIDO').length;
    return Math.round((completed / requirements.length) * 100);
  }, [requirements]);

  // Derivados del alcance elegido para la guia secuencial
  const hasCustomScope =
    filterProducerId !== 'TODOS' || filterParcelId !== 'TODAS' || filterLotId !== 'TODOS';

  const scopeLotCount = useMemo(() => {
    return lots.filter((l) => {
      if (filterProducerId !== 'TODOS' && l.producerId !== filterProducerId) return false;
      if (filterParcelId !== 'TODAS' && l.parcelId !== filterParcelId) return false;
      if (filterLotId !== 'TODOS' && l.id !== filterLotId) return false;
      return true;
    }).length;
  }, [lots, filterProducerId, filterParcelId, filterLotId]);

  const scopeSummary = useMemo(() => {
    const prodLabel =
      filterProducerId === 'TODOS'
        ? 'todos los productores'
        : producers.find((x) => x.id === filterProducerId)?.fullName || 'productor';
    const parcelLabel =
      filterParcelId === 'TODAS'
        ? 'todas las parcelas'
        : parcels.find((x) => x.id === filterParcelId)?.name || 'parcela';
    const lotLabel =
      filterLotId === 'TODOS'
        ? 'todos los lotes'
        : lots.find((x) => x.id === filterLotId)?.code || 'lote';
    return `${prodLabel}, ${parcelLabel}, ${lotLabel}`;
  }, [filterProducerId, filterParcelId, filterLotId, producers, parcels, lots]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Header
        title="Reportes"
        subtitle="Siga los 3 pasos para obtener su Excel"
        showBack
      />

      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.webWrapper, isDesktop && styles.webWrapperDesktop]}>
          <GuideStrip
            steps={[
              {
                icon: 'filter',
                title: 'Elige el alcance',
                description: 'Productor, parcela o lote que quieres analizar.',
              },
              {
                icon: 'stats',
                title: 'Revisa resultados',
                description: 'Los indicadores se calculan al instante.',
              },
              {
                icon: 'download',
                title: 'Descarga el Excel',
                description: 'Un archivo con 8 hojas listo para tu investigación.',
              },
            ]}
          />

          {/* PASO 1: Alcance del reporte */}
          <Card style={[styles.stepCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <StepHeader
              step={1}
              title="Elige qué incluir en el reporte"
              description="Puedes dejar todo en general o acotar por productor, parcela y lote. Todo lo que elijas aquí se refleja en los pasos siguientes."
              complete={hasCustomScope}
            />

            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
              ¿De qué productor quieres el reporte?
            </Text>
            <ScrollView
              style={[styles.producerPicker, { borderColor: colors.border, backgroundColor: colors.background }]}
              nestedScrollEnabled
              showsVerticalScrollIndicator
            >
              <Pressable
                onPress={() => {
                  setFilterProducerId('TODOS');
                  setFilterParcelId('TODAS');
                  setFilterLotId('TODOS');
                }}
                style={[
                  styles.producerRow,
                  filterProducerId === 'TODOS' && {
                    backgroundColor: colors.primarySoft,
                    borderLeftColor: colors.primary,
                  },
                ]}
                accessibilityRole="radio"
                accessibilityState={{ selected: filterProducerId === 'TODOS' }}
                accessibilityLabel="Todos los productores"
              >
                <View
                  style={[
                    styles.radioOuter,
                    { borderColor: filterProducerId === 'TODOS' ? colors.primary : colors.textMuted },
                  ]}
                >
                  {filterProducerId === 'TODOS' ? (
                    <View style={[styles.radioInner, { backgroundColor: colors.primary }]} />
                  ) : null}
                </View>
                <View style={styles.producerRowTextCol}>
                  <Text style={[styles.producerRowName, { color: colors.text }]}>
                    Todos los productores
                  </Text>
                  <Text style={[styles.producerRowMeta, { color: colors.textSecondary }]}>
                    Reporte general de la cooperativa ({producers.length} productores)
                  </Text>
                </View>
              </Pressable>
              {producers.map((prod) => {
                const isSel = filterProducerId === prod.id;
                return (
                  <Pressable
                    key={prod.id}
                    onPress={() => {
                      setFilterProducerId(isSel ? 'TODOS' : prod.id);
                      setFilterParcelId('TODAS');
                      setFilterLotId('TODOS');
                    }}
                    style={[
                      styles.producerRow,
                      isSel && { backgroundColor: colors.primarySoft, borderLeftColor: colors.primary },
                    ]}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: isSel }}
                    accessibilityLabel={`Productor ${prod.fullName}`}
                  >
                    <View
                      style={[styles.radioOuter, { borderColor: isSel ? colors.primary : colors.textMuted }]}
                    >
                      {isSel ? <View style={[styles.radioInner, { backgroundColor: colors.primary }]} /> : null}
                    </View>
                    <View style={styles.producerRowTextCol}>
                      <Text style={[styles.producerRowName, { color: colors.text }]} numberOfLines={1}>
                        {prod.fullName}
                      </Text>
                      <Text style={[styles.producerRowMeta, { color: colors.textSecondary }]}>
                        {prod.community}{prod.sector ? ` - ${prod.sector}` : ''}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>

            {availableParcels.length > 0 && (
              <>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                  ¿Alguna parcela en particular? (opcional)
                </Text>
                <View style={styles.chipsRow}>
                  <Pressable
                    onPress={() => {
                      setFilterParcelId('TODAS');
                      setFilterLotId('TODOS');
                    }}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: filterParcelId === 'TODAS' ? colors.primarySoft : colors.surface,
                        borderColor: filterParcelId === 'TODAS' ? colors.primary : colors.border,
                      },
                    ]}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: filterParcelId === 'TODAS' }}
                    accessibilityLabel="Todas las parcelas"
                  >
                    <Text style={[styles.chipText, { color: filterParcelId === 'TODAS' ? colors.primary : colors.text }]}>
                      Todas
                    </Text>
                  </Pressable>
                  {availableParcels.map((parcel) => {
                    const isSel = filterParcelId === parcel.id;
                    return (
                      <Pressable
                        key={parcel.id}
                        onPress={() => {
                          setFilterParcelId(isSel ? 'TODAS' : parcel.id);
                          setFilterLotId('TODOS');
                        }}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: isSel ? colors.primarySoft : colors.surface,
                            borderColor: isSel ? colors.primary : colors.border,
                          },
                        ]}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: isSel }}
                        accessibilityLabel={parcel.name}
                      >
                        <Text style={[styles.chipText, { color: isSel ? colors.primary : colors.text }]} numberOfLines={1}>
                          {parcel.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            )}

            {availableLots.length > 0 && (
              <>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                  ¿Algún lote en particular? (opcional)
                </Text>
                <View style={styles.chipsRow}>
                  <Pressable
                    onPress={() => setFilterLotId('TODOS')}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: filterLotId === 'TODOS' ? colors.primarySoft : colors.surface,
                        borderColor: filterLotId === 'TODOS' ? colors.primary : colors.border,
                      },
                    ]}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: filterLotId === 'TODOS' }}
                    accessibilityLabel="Todos los lotes"
                  >
                    <Text style={[styles.chipText, { color: filterLotId === 'TODOS' ? colors.primary : colors.text }]}>
                      Todos
                    </Text>
                  </Pressable>
                  {availableLots.map((lot) => {
                    const isSel = filterLotId === lot.id;
                    return (
                      <Pressable
                        key={lot.id}
                        onPress={() => setFilterLotId(isSel ? 'TODOS' : lot.id)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: isSel ? colors.primarySoft : colors.surface,
                            borderColor: isSel ? colors.primary : colors.border,
                          },
                        ]}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: isSel }}
                        accessibilityLabel={lot.code}
                      >
                        <Text style={[styles.chipText, { color: isSel ? colors.primary : colors.text }]}>
                          {lot.code}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            )}

            <View style={[styles.scopeSummaryBox, { backgroundColor: colors.primarySoft, borderColor: colors.primary }]}>
              <Icon name="check-circle" size={14} color={colors.primary} />
              <Text style={[styles.scopeSummaryText, { color: colors.text }]}>
                Tu reporte incluirá: {scopeSummary} ({scopeLotCount}{' '}
                {scopeLotCount === 1 ? 'lote' : 'lotes'})
              </Text>
            </View>
          </Card>

          {/* PASO 2: Resultados del alcance */}
          <Card style={[styles.stepCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <StepHeader
              step={2}
              title="Revisa los resultados del alcance elegido"
              description="Estos indicadores se actualizan solos cada vez que cambias la selección del paso 1."
            />
            <View style={isDesktop ? styles.statsGridDesktop : styles.statsGrid}>
              <StatCard
                label="Labores Registradas"
                value={String(scopedStats.activitiesCount)}
                subtext={`${scopedStats.totalKg} kg cosechados`}
                icon={<Icon name="clipboard_check" size={16} color={colors.primary} />}
                style={isDesktop ? styles.statCardDesktop : styles.statCardMobile}
              />
              <StatCard
                label="Retrasos de Plan"
                value={String(scopedStats.delayedCount)}
                subtext="Programaciones vencidas"
                icon={<Icon name="clock" size={16} color={colors.danger} />}
                style={isDesktop ? styles.statCardDesktop : styles.statCardMobile}
              />
              <StatCard
                label="Correcciones"
                value={String(scopedStats.corrections)}
                subtext={`${scopedStats.repetitions} repeticiones`}
                icon={<Icon name="wrench" size={16} color={colors.harvest} />}
                style={isDesktop ? styles.statCardDesktop : styles.statCardMobile}
              />
              <StatCard
                label="Oportunidades QR"
                value={String(scopedStats.qrOpportunities)}
                subtext="Atribuibles al escaneo"
                icon={<Icon name="qr-code" size={16} color={colors.primary} />}
                style={isDesktop ? styles.statCardDesktop : styles.statCardMobile}
              />
            </View>
            {scopedStats.activitiesCount === 0 ? (
              <View style={[styles.hintBox, { borderColor: colors.border, backgroundColor: colors.background }]}>
                <Icon name="info" size={13} color={colors.textMuted} />
                <Text style={[styles.hintText, { color: colors.textSecondary }]}>
                  Este alcance aún no tiene labores registradas. El Excel se generará con las fichas de
                  productores, parcelas y lotes, pero sin labores en campo.
                </Text>
              </View>
            ) : null}
          </Card>

          {/* PASO 3: Descarga del Excel */}
          <Card style={[styles.stepCard, styles.downloadCard, { backgroundColor: colors.surface, borderColor: colors.primary }]}>
            <StepHeader
              step={3}
              title="Descarga tu reporte Excel"
              description="Un solo archivo .xlsx con 8 hojas: Productores, Parcelas, Lotes, Labores, Programación, Certificaciones, Compradores y la matriz Pretest-Postest de tu investigación."
            />
            <Button
              title="Descargar Reporte Excel"
              variant="primary"
              size="lg"
              iconName="download"
              onPress={handleExportExcel}
              style={styles.downloadButton}
            />
            <View style={styles.badgesRow}>
              <Badge variant="success" size="sm" label={`Certificación ${certProgress}%`} />
              <Badge variant="info" size="sm" label={`VI ${researchStats.viPre} a ${researchStats.viPost}`} />
              <Badge variant="info" size="sm" label={`VD ${researchStats.vdPre} a ${researchStats.vdPost}`} />
            </View>
            <View style={[styles.hintBox, { borderColor: colors.border, backgroundColor: colors.background }]}>
              <Icon name="science" size={13} color={colors.primary} />
              <Text style={[styles.hintText, { color: colors.textSecondary }]}>
                Para tu comparación pretest y postest: la hoja Pretest-Postest del Excel trae la matriz por
                productor con VI Sistema QR ({researchStats.viPre} a {researchStats.viPost}) y VD Gestión
                Agrícola ({researchStats.vdPre} a {researchStats.vdPost}).
              </Text>
            </View>
          </Card>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  container: { flex: 1 },
  content: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: 64,
  },
  contentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
  },
  webWrapper: { width: '100%', gap: Spacing.sm },
  webWrapperDesktop: { maxWidth: 1280, alignSelf: 'center' },
  stepCard: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: 8,
  },
  downloadCard: {
    borderWidth: 1.5,
    alignItems: 'stretch',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statsGridDesktop: {
    flexDirection: 'row',
    gap: 12,
  },
  statCardMobile: { width: '47%', flexGrow: 1 },
  statCardDesktop: { flex: 1 },
  fieldLabel: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  producerPicker: {
    maxHeight: 216,
    borderWidth: 1,
    borderRadius: Radius.md,
  },
  producerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 44,
    borderLeftWidth: 3,
    borderLeftColor: 'transparent',
  },
  producerRowTextCol: {
    flex: 1,
    gap: 1,
  },
  producerRowName: {
    fontFamily: Fonts.heading,
    fontSize: 13,
    fontWeight: '600',
  },
  producerRowMeta: {
    fontFamily: Fonts.body,
    fontSize: 11,
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    minHeight: 34,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    fontFamily: Fonts.heading,
    fontSize: 12,
    fontWeight: '600',
  },
  scopeSummaryBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 6,
  },
  scopeSummaryText: {
    fontFamily: Fonts.heading,
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  hintBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 4,
  },
  hintText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    lineHeight: 17,
    flex: 1,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  downloadButton: {
    alignSelf: 'flex-start',
    marginTop: 2,
  },
});
