// expo/app/(admin)/research.tsx
// Módulo Aislado de Investigación Científica (Tesis Andarapa: Pretest/Posttest y SPSS)
// Andean Clarity System - Cero Emojis - Cero Em-Dashes - Lucide Icons

import React, { useState, useMemo } from 'react';
import {
  View,
  ScrollView,
  Pressable,
  TextInput,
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
import { TourTarget, CalligraphRNText as Text, SystemPictogram } from '../../src/components/ui';
import { AssessmentModal } from '../../src/components/modals/AssessmentModal';
import { getBaseApiUrl } from '../../src/api/client';
import {
  buildResearchMatrix,
  calculateResearchStats,
  getSusRating,
} from '../../src/utils/researchData';
import { useDebounce } from '../../src/hooks/useDebounce';
import { criticalTFor } from '../../src/utils/statistics';

const COMMUNITIES_FILTER = ['TODAS', 'Huancas', 'Chuspi', 'Andarapa Centro', 'Tullpay', 'Illanya'] as const;

function formatScore(value: number | null): string {
  return value === null ? 'Sin datos' : String(value);
}

function formatDelta(value: number | null): string {
  if (value === null) return 'Sin datos';
  return `${value >= 0 ? '+' : ''}${value}`;
}

function formatAveragePair(pre: number | null, post: number | null): string {
  if (pre === null && post === null) return 'Sin datos';
  return `${pre === null ? 'S/D' : pre} → ${post === null ? 'S/D' : post}`;
}

export default function ResearchScreen() {
  const { token, snapshot } = useApp();
  const { colors } = useTheme();
  const { isDesktop } = useResponsive();
  const toast = useToast();

  const [downloadMsg, setDownloadMsg] = useState<string | null>(null);
  const [selectedVariable, setSelectedVariable] = useState<'VD' | 'VI'>('VD');
  const [filterText, setFilterText] = useState('');
  const debouncedFilter = useDebounce(filterText, 200);
  const [selectedCommunity, setSelectedCommunity] = useState<string>('TODAS');

  const [isAssessmentModalVisible, setIsAssessmentModalVisible] = useState(false);
  const [selectedProducerForAssessment, setSelectedProducerForAssessment] = useState<string | undefined>(undefined);
  const [defaultInstrumentForModal, setDefaultInstrumentForModal] = useState<
    'VD_GESTION_AGRICOLA' | 'VI_SISTEMA_QR' | 'SUS_USABILIDAD'
  >('VD_GESTION_AGRICOLA');

  const fullMatrix = useMemo(() => {
    return buildResearchMatrix(snapshot?.producers, snapshot?.assessments);
  }, [snapshot?.producers, snapshot?.assessments]);

  const stats = useMemo(() => {
    return calculateResearchStats(fullMatrix);
  }, [fullMatrix]);

  const filteredRows = useMemo(() => {
    return fullMatrix.filter((row) => {
      const matchesText =
        debouncedFilter.trim() === '' ||
        row.name.toLowerCase().includes(debouncedFilter.toLowerCase()) ||
        row.dni.includes(debouncedFilter) ||
        row.community.toLowerCase().includes(debouncedFilter.toLowerCase());

      const matchesCommunity =
        selectedCommunity === 'TODAS' ||
        row.community.toLowerCase().includes(selectedCommunity.toLowerCase());

      return matchesText && matchesCommunity;
    });
  }, [fullMatrix, debouncedFilter, selectedCommunity]);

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

  const handleDownloadSyntax = () => {
    const url = `${getBaseApiUrl()}/api/export/spss/syntax`;
    triggerDownload(url, 'agronex_analisis_spss.sps');
    const msg = 'Descarga iniciada: agronex_analisis_spss.sps';
    setDownloadMsg(msg);
    toast.success('Descarga Iniciada', 'Sintaxis SPSS generada.');
  };

  const handleDownloadData = () => {
    const url = `${getBaseApiUrl()}/api/export/spss/data?token=${encodeURIComponent(token || '')}`;
    triggerDownload(url, 'agronex_matriz_datos.csv');
    const msg = 'Descarga iniciada: agronex_matriz_datos.csv';
    setDownloadMsg(msg);
    toast.success('Descarga Iniciada', 'Matriz de datos exportada en CSV.');
  };

  const handleOpenAssessment = (
    producerId?: string,
    instrument: 'VD_GESTION_AGRICOLA' | 'VI_SISTEMA_QR' | 'SUS_USABILIDAD' = 'VD_GESTION_AGRICOLA'
  ) => {
    setSelectedProducerForAssessment(producerId);
    setDefaultInstrumentForModal(instrument);
    setIsAssessmentModalVisible(true);
  };

  const activeTest = selectedVariable === 'VD' ? stats.vdTest : stats.viTest;
  const activeVerdict = selectedVariable === 'VD' ? stats.vdVerdict : stats.viVerdict;
  const activeCohenD = selectedVariable === 'VD' ? stats.cohenDVd : stats.cohenDVi;

  const susInfo = getSusRating(stats.avgSus);
  const activeCriticalT = activeTest ? criticalTFor(activeTest.gl) : null;
  const activeDecisionText =
    activeVerdict === 'SIGNIFICANT'
      ? 'Significativa'
      : activeVerdict === 'NOT_SIGNIFICANT'
        ? 'No significativa'
        : 'Sin datos';
  const activeVerdictLabel =
    activeVerdict === 'SIGNIFICANT'
      ? 'Diferencia significativa'
      : activeVerdict === 'NOT_SIGNIFICANT'
        ? 'Sin diferencia significativa'
        : 'Datos insuficientes';

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Header
        title="Investigación"
        subtitle="Matriz SPSS · Andarapa"
        showBack
        rightAction={
          <Button
            title="Evaluar"
            variant="primary"
            size="sm"
            icon={<Icon name="add" size={14} color={colors.onPrimary} />}
            onPress={() => handleOpenAssessment()}
          />
        }
      />

      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.webWrapper, isDesktop && styles.webWrapperDesktop]}>
          {downloadMsg && (
            <View
              style={[
                styles.msgBanner,
                {
                  backgroundColor: colors.primarySoft,
                  borderColor: colors.primaryBorder,
                },
              ]}
            >
              <Icon name="check-circle" size={15} color={colors.primary} />
              <Text style={[styles.msgText, { color: colors.primary }]} numberOfLines={1}>
                {downloadMsg}
              </Text>
              <Pressable
                onPress={() => setDownloadMsg(null)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Cerrar aviso de descarga"
              >
                <Icon name="close" size={14} color={colors.textSecondary} />
              </Pressable>
            </View>
          )}

          {/* 4 KPIs Comparativos Compactos */}
          <View style={isDesktop ? styles.statsGridDesktop : styles.statsGrid}>
            <StatCard
              label="VD Gestión Agrícola"
              value={formatAveragePair(stats.avgVdPre, stats.avgVdPost)}
              subtext={
                stats.vdTest
                  ? `Delta ${stats.vdTest.meanDiff >= 0 ? '+' : ''}${stats.vdTest.meanDiff.toFixed(1)} pts · ${stats.vdPairCount} pares`
                  : `${stats.vdPairCount} pares completos`
              }
              icon={<Icon name="sprout" size={16} color={colors.primary} />}
              style={isDesktop ? styles.statCardDesktop : styles.statCardMobile}
            />

            <StatCard
              label="VI Sistema QR"
              value={formatAveragePair(stats.avgViPre, stats.avgViPost)}
              subtext={
                stats.viTest
                  ? `Delta ${stats.viTest.meanDiff >= 0 ? '+' : ''}${stats.viTest.meanDiff.toFixed(1)} pts · ${stats.viPairCount} pares`
                  : `${stats.viPairCount} pares completos`
              }
              icon={<Icon name="qr-code" size={16} color={colors.primary} />}
              style={isDesktop ? styles.statCardDesktop : styles.statCardMobile}
            />

            <StatCard
              label="Escala SUS"
              value={stats.avgSus === null ? 'S/D' : `${stats.avgSus} / 100`}
              subtext={`Grado ${susInfo.grade} · ${susInfo.adjective}`}
              icon={<Icon name="verified" size={16} color={colors.harvest} />}
              style={isDesktop ? styles.statCardDesktop : styles.statCardMobile}
            />

            <StatCard
              label="Productores Registrados"
              value={`N = ${stats.n}`}
              subtext="Cobertura según snapshot actual"
              icon={<Icon name="users" size={16} color={colors.primary} />}
              style={isDesktop ? styles.statCardDesktop : styles.statCardMobile}
            />
          </View>

          {/* Fila Bento: Prueba t de Student y Exportación */}
          <View style={isDesktop ? styles.bentoRowDesktop : styles.bentoColMobile}>
            {/* Tarjeta Compacta de Prueba t de Student */}
            <View style={isDesktop ? styles.hypothesisCardDesktop : undefined}>
              <TourTarget id="admin-research-hypothesis" padding={0} radius={12} style={styles.tourStretch}>
                <Card
                  style={[
                    styles.hypothesisCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.cardHeaderRow}>
                    <View style={styles.cardHeaderLeft}>
                      <Icon name="science" size={16} color={colors.primary} />
                      <Text style={[styles.cardHeaderTitle, { color: colors.text }]}>
                        Prueba t Pareada
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.variableSelector,
                        { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                      ]}
                    >
                      <Pressable
                        onPress={() => setSelectedVariable('VD')}
                        hitSlop={6}
                        style={[
                          styles.varTab,
                          selectedVariable === 'VD' && { backgroundColor: colors.primary },
                        ]}
                      >
                        <Text
                          style={[
                            styles.varTabText,
                            selectedVariable === 'VD'
                              ? { color: colors.onPrimary, fontWeight: '700' }
                              : { color: colors.textSecondary },
                          ]}
                        >
                          VD
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() => setSelectedVariable('VI')}
                        hitSlop={6}
                        style={[
                          styles.varTab,
                          selectedVariable === 'VI' && { backgroundColor: colors.primary },
                        ]}
                      >
                        <Text
                          style={[
                            styles.varTabText,
                            selectedVariable === 'VI'
                              ? { color: colors.onPrimary, fontWeight: '700' }
                              : { color: colors.textSecondary },
                          ]}
                        >
                          VI
                        </Text>
                      </Pressable>
                    </View>
                  </View>

                  {/* Veredicto e Hipótesis en 1 línea limpia */}
                  <View style={styles.verdictTopRow}>
                    <Badge
                      size="sm"
                      variant={activeVerdict === 'SIGNIFICANT' ? 'success' : activeVerdict === 'INSUFFICIENT' ? 'neutral' : 'warning'}
                      iconName={activeVerdict === 'SIGNIFICANT' ? 'verified' : 'hourglass-empty'}
                      label={activeVerdictLabel}
                    />
                    <Text style={[styles.confidencePillText, { color: colors.textMuted }]}>
                      Contraste bilateral · α = 0.05
                    </Text>
                  </View>

                  {/* Banda de 4 Indicadores Estadísticos */}
                  <View
                    style={[
                      styles.statsMetricsStrip,
                      { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                    ]}
                  >
                    <View style={[styles.metricItem, { borderRightColor: colors.border }]}>
                      <Text style={[styles.metricLabel, { color: colors.textMuted }]}>t calc.</Text>
                      <Text style={[styles.metricValue, { color: colors.primary }]}>
                        {activeTest ? activeTest.t.toFixed(2) : '-'}
                      </Text>
                    </View>

                    <View style={[styles.metricItem, { borderRightColor: colors.border }]}>
                      <Text style={[styles.metricLabel, { color: colors.textMuted }]}>t crít.</Text>
                      <Text style={[styles.metricValue, { color: colors.text }]}>
                        {activeCriticalT ? activeCriticalT.toFixed(3) : '-'}
                      </Text>
                    </View>

                    <View style={[styles.metricItem, { borderRightColor: colors.border }]}>
                      <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Decisión</Text>
                      <Text style={[styles.metricValue, { color: colors.primary }]}>
                        {activeDecisionText}
                      </Text>
                    </View>

                    <View style={[styles.metricItem, styles.metricItemLast]}>
                      <Text style={[styles.metricLabel, { color: colors.textMuted }]}>d Cohen</Text>
                      <Text style={[styles.metricValue, { color: colors.harvest }]}>
                        {activeTest ? activeCohenD.toFixed(2) : '-'}
                      </Text>
                    </View>
                  </View>
                </Card>
              </TourTarget>
            </View>

            {/* Tarjeta Compacta de Instrumentos y Exportación Científica */}
            <View style={isDesktop ? styles.exportCardDesktop : undefined}>
              <TourTarget id="admin-research-export" padding={0} radius={12} style={styles.tourStretch}>
                <Card
                  style={[
                    styles.exportCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.cardHeaderRow}>
                    <View style={styles.cardHeaderLeft}>
                      <Icon name="spss" size={16} color={colors.primary} />
                      <Text style={[styles.cardHeaderTitle, { color: colors.text }]}>
                        Instrumentos y Exportación SPSS
                      </Text>
                    </View>
                    <Badge size="sm" variant="neutral" label="IBM SPSS / R" />
                  </View>

                  <View style={styles.instrumentQuickRow}>
                    <Pressable
                      onPress={() => handleOpenAssessment(undefined, 'VD_GESTION_AGRICOLA')}
                      style={({ pressed }) => [
                        styles.instrumentChipBtn,
                        {
                          backgroundColor: pressed ? colors.primarySoft : colors.surfaceSubtle,
                          borderColor: colors.border,
                        },
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel="Aplicar Ficha VD Gestión Agrícola"
                    >
                      <Icon name="sprout" size={14} color={colors.primary} />
                      <Text style={[styles.instrumentChipText, { color: colors.text }]}>
                        Ficha VD
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => handleOpenAssessment(undefined, 'VI_SISTEMA_QR')}
                      style={({ pressed }) => [
                        styles.instrumentChipBtn,
                        {
                          backgroundColor: pressed ? colors.primarySoft : colors.surfaceSubtle,
                          borderColor: colors.border,
                        },
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel="Aplicar Ficha VI Sistema QR"
                    >
                      <Icon name="qr-code" size={14} color={colors.primary} />
                      <Text style={[styles.instrumentChipText, { color: colors.text }]}>
                        Ficha VI
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => handleOpenAssessment(undefined, 'SUS_USABILIDAD')}
                      style={({ pressed }) => [
                        styles.instrumentChipBtn,
                        {
                          backgroundColor: pressed ? colors.primarySoft : colors.surfaceSubtle,
                          borderColor: colors.border,
                        },
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel="Aplicar Escala SUS de Usabilidad"
                    >
                      <Icon name="verified" size={14} color={colors.harvest} />
                      <Text style={[styles.instrumentChipText, { color: colors.text }]}>
                        Escala SUS
                      </Text>
                    </Pressable>
                  </View>

                  <View style={styles.exportButtonsRow}>
                    <Button
                      title="Sintaxis .SPS"
                      variant="primary"
                      size="sm"
                      icon={<Icon name="file-text" size={14} color={colors.onPrimary} />}
                      onPress={handleDownloadSyntax}
                      style={{ flex: 1 }}
                    />
                    <Button
                      title="Matriz .CSV"
                      variant="outline"
                      size="sm"
                      icon={<Icon name="spss" size={14} color={colors.primary} />}
                      onPress={handleDownloadData}
                      style={{ flex: 1 }}
                    />
                  </View>
                </Card>
              </TourTarget>
            </View>
          </View>

          {/* Barra de Filtros y Búsqueda de la Matriz */}
          <View
            style={[
              styles.filterBar,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.matrixHeaderInline}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Matriz de Evaluaciones
              </Text>
              <Badge
                size="sm"
                variant="success"
                label={`${filteredRows.length}/${fullMatrix.length} productores`}
              />
            </View>

            <View
              style={[
                styles.searchInputWrapper,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                },
              ]}
            >
              <Icon name="search" size={15} color={colors.textMuted} />
              <TextInput
                value={filterText}
                onChangeText={setFilterText}
                placeholder="Buscar productor, DNI o comunidad..."
                placeholderTextColor={colors.textMuted}
                style={[styles.searchInput, { color: colors.text }]}
              />
              {filterText.length > 0 && (
                <Pressable onPress={() => setFilterText('')} hitSlop={8}>
                  <Icon name="close" size={14} color={colors.textMuted} />
                </Pressable>
              )}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.communityChipsScroll}
            >
              {COMMUNITIES_FILTER.map((comm) => {
                const isSelected = selectedCommunity === comm;
                return (
                  <Pressable
                    key={comm}
                    onPress={() => setSelectedCommunity(comm)}
                    hitSlop={6}
                    style={[
                      styles.commChip,
                      {
                        backgroundColor: isSelected ? colors.primary : colors.surfaceSubtle,
                        borderColor: isSelected ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.commChipText,
                        {
                          color: isSelected ? colors.onPrimary : colors.textSecondary,
                          fontWeight: isSelected ? '700' : '500',
                        },
                      ]}
                    >
                      {comm === 'TODAS' ? 'Todas' : comm}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Tabla de Datos de Evaluación */}
          <Card
            style={[
              styles.tableCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.tableScrollContainer}
            >
              <View style={styles.tableInner}>
                <View
                  style={[
                    styles.tableHeaderRow,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderBottomColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.colIndex}>
                    <Text style={[styles.th, { color: colors.textSecondary }]}>#</Text>
                  </View>
                  <View style={styles.colProducer}>
                    <Text style={[styles.th, { color: colors.textSecondary }]}>Productor</Text>
                  </View>
                  <View style={styles.colDni}>
                    <Text style={[styles.th, { textAlign: 'center', color: colors.textSecondary }]}>DNI</Text>
                  </View>
                  <View style={styles.colScore}>
                    <Text style={[styles.th, { textAlign: 'center', color: colors.textSecondary }]}>VD Pre</Text>
                  </View>
                  <View style={styles.colScore}>
                    <Text style={[styles.th, { textAlign: 'center', color: colors.textSecondary }]}>VD Post</Text>
                  </View>
                  <View style={styles.colDelta}>
                    <Text style={[styles.th, { textAlign: 'center', color: colors.primary }]}>Δ VD</Text>
                  </View>
                  <View style={styles.colScore}>
                    <Text style={[styles.th, { textAlign: 'center', color: colors.textSecondary }]}>VI Pre</Text>
                  </View>
                  <View style={styles.colScore}>
                    <Text style={[styles.th, { textAlign: 'center', color: colors.textSecondary }]}>VI Post</Text>
                  </View>
                  <View style={styles.colDelta}>
                    <Text style={[styles.th, { textAlign: 'center', color: colors.primary }]}>Δ VI</Text>
                  </View>
                  <View style={styles.colSus}>
                    <Text style={[styles.th, { textAlign: 'center', color: colors.harvest }]}>SUS</Text>
                  </View>
                  <View style={styles.colAction}>
                    <Text style={[styles.th, { textAlign: 'right', color: colors.textSecondary }]}>Acción</Text>
                  </View>
                </View>

                {filteredRows.map((row) => (
                  <View
                    key={row.producerId}
                    style={[
                      styles.tableRow,
                      {
                        backgroundColor: colors.surface,
                        borderBottomColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.colIndex}>
                      <Text style={[styles.tdNum, { color: colors.textMuted }]}>
                        {row.id}
                      </Text>
                    </View>

                    <View style={styles.colProducer}>
                      <Text style={[styles.tdProducerName, { color: colors.text }]} numberOfLines={1}>
                        {row.name}
                      </Text>
                      <Text style={[styles.tdProducerSub, { color: colors.textSecondary }]} numberOfLines={1}>
                        {row.community}
                      </Text>
                    </View>

                    <View style={styles.colDni}>
                      <Text style={[styles.tdMono, { textAlign: 'center', color: colors.textMuted }]}>
                        {row.dni}
                      </Text>
                    </View>

                    <View style={styles.colScore}>
                      <Text style={[styles.tdMono, { textAlign: 'center', color: colors.textSecondary }]}>
                        {formatScore(row.vdPre)}
                      </Text>
                    </View>

                    <View style={styles.colScore}>
                      <Text
                        style={[
                          styles.tdMono,
                          {
                            textAlign: 'center',
                            color: colors.primary,
                            fontWeight: '700',
                          },
                        ]}
                      >
                        {formatScore(row.vdPost)}
                      </Text>
                    </View>

                    <View style={styles.colDelta}>
                      <View style={[styles.deltaBadge, { backgroundColor: colors.primarySoft }]}>
                        <Text style={[styles.tdDelta, { color: colors.primary }]}>
                          {formatDelta(row.deltaVd)}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.colScore}>
                      <Text style={[styles.tdMono, { textAlign: 'center', color: colors.textSecondary }]}>
                        {formatScore(row.viPre)}
                      </Text>
                    </View>

                    <View style={styles.colScore}>
                      <Text
                        style={[
                          styles.tdMono,
                          {
                            textAlign: 'center',
                            color: colors.primary,
                            fontWeight: '700',
                          },
                        ]}
                      >
                        {formatScore(row.viPost)}
                      </Text>
                    </View>

                    <View style={styles.colDelta}>
                      <View style={[styles.deltaBadge, { backgroundColor: colors.primarySoft }]}>
                        <Text style={[styles.tdDelta, { color: colors.primary }]}>
                          {formatDelta(row.deltaVi)}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.colSus}>
                      <View style={[styles.susBadge, { backgroundColor: colors.harvestSoft }]}>
                        <Text style={[styles.tdSusValue, { color: colors.harvest }]}>
                          {formatScore(row.sus)}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.colAction}>
                      <Pressable
                        onPress={() => handleOpenAssessment(row.producerId)}
                        hitSlop={6}
                        style={({ pressed }) => [
                          styles.evalBtn,
                          {
                            backgroundColor: pressed ? colors.primarySoft : colors.surfaceSubtle,
                            borderColor: colors.border,
                          },
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel={`Evaluar a ${row.name}`}
                      >
                        <Icon name="science" size={12} color={colors.primary} />
                        <Text style={[styles.evalBtnText, { color: colors.primary }]}>
                          Evaluar
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                ))}

                {filteredRows.length === 0 && (
                  <View style={styles.emptyTableBox}>
                    <SystemPictogram
                      name="investigacion"
                      size={68}
                      accessibilityLabel="Investigación agrícola"
                    />
                    <Text style={[styles.emptyTableText, { color: colors.textMuted }]}>
                      Sin productores coincidentes.
                    </Text>
                  </View>
                )}
              </View>
            </ScrollView>

            <View
              style={[
                styles.tableFooterBar,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderTopColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.tableFooterText, { color: colors.textMuted }]}>
                Likert (VD/VI): 1 a 5 · S/D: sin datos · Las celdas vacías no se imputan
              </Text>
            </View>
          </Card>
        </View>
      </ScrollView>

      <AssessmentModal
        visible={isAssessmentModalVisible}
        onClose={() => setIsAssessmentModalVisible(false)}
        defaultProducerId={selectedProducerForAssessment}
        defaultInstrument={defaultInstrumentForModal}
        defaultPhase={defaultInstrumentForModal === 'SUS_USABILIDAD' ? 'POSTEST' : 'PRETEST'}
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
    padding: Spacing.sm,
    alignItems: 'center',
    paddingBottom: 36,
  },
  contentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: 56,
  },
  webWrapper: {
    width: '100%',
    maxWidth: 1120,
    gap: 12,
  },
  webWrapperDesktop: {
    maxWidth: 1260,
  },

  // Banner de Descarga
  msgBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  msgText: {
    fontSize: 12,
    fontFamily: Fonts.body,
    fontWeight: '600',
    flex: 1,
  },

  // Stats Grid
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    width: '100%',
  },
  statsGridDesktop: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  statCardDesktop: {
    flex: 1,
    minWidth: 0,
  },
  statCardMobile: {
    flex: 1,
    minWidth: '47%',
  },

  // Bento Row
  bentoRowDesktop: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'stretch',
    width: '100%',
  },
  bentoColMobile: {
    gap: 10,
    width: '100%',
  },
  tourStretch: {
    flex: 1,
  },

  // Tarjeta de Hipótesis
  hypothesisCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 14,
    gap: 12,
    justifyContent: 'space-between',
  },
  hypothesisCardDesktop: {
    flex: 1.2,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  cardHeaderTitle: {
    fontSize: 14,
    fontFamily: Fonts.heading,
    fontWeight: '800',
  },
  variableSelector: {
    flexDirection: 'row',
    padding: 2,
    borderRadius: Radius.sm,
    borderWidth: 1,
    gap: 2,
  },
  varTab: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: Radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  varTabText: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '600',
  },
  verdictTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  confidencePillText: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '600',
  },
  statsMetricsStrip: {
    flexDirection: 'row',
    borderRadius: Radius.sm,
    borderWidth: 1,
    overflow: 'hidden',
  },
  metricItem: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderRightWidth: 1,
    gap: 2,
  },
  metricItemLast: {
    borderRightWidth: 0,
  },
  metricLabel: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  metricValue: {
    fontSize: 14,
    fontFamily: Fonts.mono,
    fontWeight: '800',
  },

  // Tarjeta de Exportación
  exportCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 14,
    gap: 12,
    justifyContent: 'space-between',
  },
  exportCardDesktop: {
    flex: 1,
  },
  instrumentQuickRow: {
    flexDirection: 'row',
    gap: 8,
  },
  instrumentChipBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 38,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  instrumentChipText: {
    fontSize: 12,
    fontFamily: Fonts.heading,
    fontWeight: '700',
  },
  exportButtonsRow: {
    flexDirection: 'row',
    gap: 8,
  },

  // Barra de Filtros de Matriz
  filterBar: {
    padding: 12,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: 10,
  },
  matrixHeaderInline: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 14,
    fontFamily: Fonts.heading,
    fontWeight: '800',
  },
  searchInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    height: 40,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontFamily: Fonts.body,
  },
  communityChipsScroll: {
    flexDirection: 'row',
    gap: 6,
  },
  commChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  commChipText: {
    fontSize: 11,
    fontFamily: Fonts.body,
  },

  // Tabla
  tableCard: {
    padding: 0,
    overflow: 'hidden',
    borderWidth: 1,
    borderRadius: Radius.md,
  },
  tableScrollContainer: {
    minWidth: '100%',
  },
  tableInner: {
    minWidth: 940,
    width: '100%',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  th: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderBottomWidth: 1,
    minHeight: 48,
  },
  colIndex: {
    width: 36,
  },
  colProducer: {
    flex: 2.2,
    minWidth: 210,
    paddingRight: 12,
    gap: 2,
  },
  colDni: {
    flex: 1,
    minWidth: 90,
    alignItems: 'center',
  },
  colScore: {
    flex: 0.85,
    minWidth: 68,
    alignItems: 'center',
  },
  colDelta: {
    flex: 0.85,
    minWidth: 68,
    alignItems: 'center',
  },
  colSus: {
    flex: 0.9,
    minWidth: 72,
    alignItems: 'center',
  },
  colAction: {
    flex: 1.1,
    minWidth: 104,
    alignItems: 'flex-end',
  },
  tdNum: {
    fontSize: 11,
    fontFamily: Fonts.mono,
  },
  tdProducerName: {
    fontSize: 13,
    fontFamily: Fonts.heading,
    fontWeight: '700',
  },
  tdProducerSub: {
    fontSize: 11,
    fontFamily: Fonts.body,
  },
  tdMono: {
    fontSize: 12,
    fontFamily: Fonts.mono,
    fontVariant: ['tabular-nums'],
  },
  deltaBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tdDelta: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  susBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tdSusValue: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  evalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.xs,
    borderWidth: 1,
  },
  evalBtnText: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  emptyTableBox: {
    padding: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  tableFooterBar: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderTopWidth: 1,
  },
  tableFooterText: {
    fontSize: 11,
    fontFamily: Fonts.mono,
  },
  emptyTableText: {
    fontSize: 12,
    fontFamily: Fonts.body,
  },
});
