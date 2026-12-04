// expo/app/(admin)/reports.tsx
// Módulo de Reportes por Productor, Parcela y Lote con Exportación Excel (.xlsx)
// Incluye matriz Pretest/Postest para la investigación de tesis - Andarapa
// Andean Botanical Precision - Cero Emojis - Cero Em-Dashes - Lucide Icons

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

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Header
        title="Reportes"
        subtitle="Productor, parcela y lote - Exportación Excel"
        showBack
        rightAction={
          <Button
            title="Excel"
            variant="primary"
            size="sm"
            icon={<Icon name="spreadsheet" size={14} color={colors.onPrimary} />}
            onPress={handleExportExcel}
          />
        }
      />

      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.webWrapper, isDesktop && styles.webWrapperDesktop]}>
          {/* KPIs del alcance filtrado */}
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

          {/* Filtros jerárquicos del reporte */}
          <Card style={[styles.filterCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.cardHeaderRow}>
              <Icon name="filter" size={15} color={colors.primary} />
              <Text style={[styles.cardHeaderTitle, { color: colors.text }]}>
                Alcance del Reporte
              </Text>
            </View>

            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Productor:</Text>
            <View style={styles.chipsRow}>
              <Pressable
                onPress={() => {
                  setFilterProducerId('TODOS');
                  setFilterParcelId('TODAS');
                  setFilterLotId('TODOS');
                }}
                style={[
                  styles.chip,
                  {
                    backgroundColor: filterProducerId === 'TODOS' ? colors.primarySoft : colors.surface,
                    borderColor: filterProducerId === 'TODOS' ? colors.primary : colors.border,
                  },
                ]}
                accessibilityRole="radio"
                accessibilityState={{ selected: filterProducerId === 'TODOS' }}
                accessibilityLabel="Todos los productores"
              >
                <Text style={[styles.chipText, { color: filterProducerId === 'TODOS' ? colors.primary : colors.text }]}>
                  Todos
                </Text>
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
                      styles.chip,
                      {
                        backgroundColor: isSel ? colors.primarySoft : colors.surface,
                        borderColor: isSel ? colors.primary : colors.border,
                      },
                    ]}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: isSel }}
                    accessibilityLabel={prod.fullName}
                  >
                    <Text style={[styles.chipText, { color: isSel ? colors.primary : colors.text }]} numberOfLines={1}>
                      {prod.fullName.split(' ')[0]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {availableParcels.length > 0 && (
              <>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Parcela:</Text>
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
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Lote:</Text>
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
          </Card>

          {/* Tarjeta de exportación Excel */}
          <Card style={[styles.exportCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.cardHeaderRow}>
              <Icon name="spreadsheet" size={16} color={colors.primary} />
              <Text style={[styles.cardHeaderTitle, { color: colors.text }]}>
                Exportación Excel Integral (.xlsx)
              </Text>
            </View>
            <Text style={[styles.exportDescription, { color: colors.textSecondary }]}>
              El reporte incluye 8 hojas de cálculo: Productores, Parcelas, Lotes, Labores con control de
              retrasos y correcciones, Programación, Certificaciones, Compradores con atribución QR y la
              matriz Pretest-Postest de la investigación.
            </Text>
            <View style={styles.badgesRow}>
              <Badge variant="success" size="sm" label={`Certificación ${certProgress}%`} />
              <Badge variant="info" size="sm" label={`VI ${researchStats.viPre} a ${researchStats.viPost}`} />
              <Badge variant="info" size="sm" label={`VD ${researchStats.vdPre} a ${researchStats.vdPost}`} />
            </View>
            <Button
              title="Descargar Reporte Excel"
              variant="primary"
              size="md"
              iconName="download"
              onPress={handleExportExcel}
            />
          </Card>

          {/* Resumen pretest/postest para investigación */}
          <Card style={[styles.filterCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.cardHeaderRow}>
              <Icon name="science" size={15} color={colors.primary} />
              <Text style={[styles.cardHeaderTitle, { color: colors.text }]}>
                Indicadores Pretest - Postest (N=14)
              </Text>
            </View>
            <View style={styles.researchGrid}>
              <View style={styles.researchItem}>
                <Text style={[styles.researchLabel, { color: colors.textSecondary }]}>VI Sistema QR</Text>
                <Text style={[styles.researchValue, { color: colors.text }]}>
                  {researchStats.viPre} a {researchStats.viPost}
                </Text>
              </View>
              <View style={styles.researchItem}>
                <Text style={[styles.researchLabel, { color: colors.textSecondary }]}>VD Gestión Agrícola</Text>
                <Text style={[styles.researchValue, { color: colors.text }]}>
                  {researchStats.vdPre} a {researchStats.vdPost}
                </Text>
              </View>
            </View>
            <Text style={[styles.exportDescription, { color: colors.textMuted }]}>
              La matriz completa por productor se incluye en la hoja Pretest-Postest del archivo Excel exportado.
            </Text>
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
  filterCard: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: 8,
  },
  exportCard: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: 8,
    alignItems: 'flex-start',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardHeaderTitle: {
    fontFamily: Fonts.heading,
    fontSize: 15,
    fontWeight: '700',
  },
  fieldLabel: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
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
  exportDescription: {
    fontFamily: Fonts.body,
    fontSize: 12,
    lineHeight: 18,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  researchGrid: {
    flexDirection: 'row',
    gap: 16,
    flexWrap: 'wrap',
  },
  researchItem: {
    gap: 2,
  },
  researchLabel: {
    fontFamily: Fonts.body,
    fontSize: 11,
  },
  researchValue: {
    fontFamily: Fonts.heading,
    fontSize: 16,
    fontWeight: '700',
  },
});
