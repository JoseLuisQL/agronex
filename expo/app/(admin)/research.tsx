// expo/app/(admin)/research.tsx
// Módulo de Investigación Científica (Tesis Andarapa: Pretest/Posttest N=14 y SPSS)
// Réplica idéntica de Stitch MCP (Screens c612b55dd886498ba78d1ac43814b7fc & c5028c08a0b34b4bbc073ca5d5d48e84)
// REGLA: Cero emojis. Iconografía vectorial estricta con MaterialIcons.

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography, Shadows, Fonts } from '../../src/theme/tokens';
import { Card, Badge, Button, Header, StatCard, useToast } from '../../src/components';
import { getBaseApiUrl } from '../../src/api/client';
import {
  computePairedT,
  mean,
  pairedTVerdict,
} from '../../src/utils/statistics';

interface ResearchRow {
  id: number;
  name: string;
  viPre: number | null;
  viPost: number | null;
  vdPre: number | null;
  vdPost: number | null;
  sus: number | null;
}

export default function ResearchScreen() {
  const { token, snapshot } = useApp();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;

  const [downloadMsg, setDownloadMsg] = useState<string | null>(null);

  const handleDownloadSyntax = () => {
    const url = `${getBaseApiUrl()}/api/export/spss/syntax`;
    if (typeof window !== 'undefined') {
      window.open(url, '_blank');
    }
    const msg = 'Descarga iniciada: agronex_analisis_spss.sps (Sintaxis oficial IBM SPSS)';
    setDownloadMsg(msg);
    toast.success('Descarga Iniciada', 'Sintaxis oficial IBM SPSS generada para contrastación de hipótesis.');
  };

  const handleDownloadData = () => {
    const url = `${getBaseApiUrl()}/api/export/spss/data?token=${encodeURIComponent(token || '')}`;
    if (typeof window !== 'undefined') {
      window.open(url, '_blank');
    }
    const msg = 'Descarga iniciada: agronex_matriz_datos.csv (Matriz de datos del estudio cuasi-experimental)';
    setDownloadMsg(msg);
    toast.success('Descarga Iniciada', 'Matriz de datos cuasi-experimental exportada en CSV.');
  };

  const dynamicResults = useMemo((): ResearchRow[] => {
    const producers = snapshot?.producers || [];
    const assessments = snapshot?.assessments || [];
    return producers.map((p, idx) => {
      const mine = assessments.filter((a) => a.producerId === p.id);
      const pick = (instrument: string, phase: string): number | null => {
        const found = mine.find(
          (a) => a.instrumentType === instrument && a.phase === phase
        );
        return found ? Number(found.totalScore) : null;
      };
      const susAssessment = mine.find((a) => a.instrumentType === 'SUS_USABILIDAD');
      return {
        id: idx + 1,
        name: p.fullName,
        viPre: pick('VI_SISTEMA_QR', 'PRETEST'),
        viPost: pick('VI_SISTEMA_QR', 'POSTEST'),
        vdPre: pick('VD_GESTION_AGRICOLA', 'PRETEST'),
        vdPost: pick('VD_GESTION_AGRICOLA', 'POSTEST'),
        sus: susAssessment ? Number(susAssessment.totalScore) : null,
      };
    });
  }, [snapshot?.assessments, snapshot?.producers]);

  const rowsWithData = useMemo(
    () =>
      dynamicResults.filter(
        (r) =>
          r.viPre !== null ||
          r.viPost !== null ||
          r.vdPre !== null ||
          r.vdPost !== null ||
          r.sus !== null
      ),
    [dynamicResults]
  );

  const avgViPre = mean(dynamicResults.map((r) => r.viPre).filter((v): v is number => v !== null));
  const avgViPost = mean(dynamicResults.map((r) => r.viPost).filter((v): v is number => v !== null));
  const avgVdPre = mean(dynamicResults.map((r) => r.vdPre).filter((v): v is number => v !== null));
  const avgVdPost = mean(dynamicResults.map((r) => r.vdPost).filter((v): v is number => v !== null));
  const avgSus = mean(dynamicResults.map((r) => r.sus).filter((v): v is number => v !== null));

  const formatAvg = (value: number | null): string =>
    value === null ? '-' : value.toFixed(1);

  // t de Student para muestras relacionadas sobre pares completos (datos reales)
  const viPairs = dynamicResults
    .filter((r) => r.viPre !== null && r.viPost !== null)
    .map((r) => ({ pre: r.viPre as number, post: r.viPost as number }));
  const viTest = computePairedT(viPairs);
  const viVerdict = pairedTVerdict(viTest);
  const hasData = rowsWithData.length > 0;

  return (
    <View style={styles.screen}>
      <Header
        title="Investigación Científica"
        subtitle={`Matriz de Contrastación SPSS • ${rowsWithData.length} sujeto(s) con datos`}
        showBack
      />
      <ScrollView style={styles.container} contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}>
        <View style={[styles.webWrapper, isDesktop && styles.webWrapperDesktop]}>
          {/* Subheader Desktop Oficial */}
          {isDesktop && (
            <View style={styles.desktopSubheader}>
              <View style={styles.desktopSubheaderLeft}>
                <View style={styles.breadcrumbRow}>
                  <Text style={styles.breadcrumbRoot}>ADMINISTRACIÓN</Text>
                  <MaterialIcons name="chevron-right" size={14} color={Colors.outline} />
                  <Text style={styles.breadcrumbCurrent}>INVESTIGACIÓN & TESIS</Text>
                </View>
                <Text style={styles.desktopPageTitle}>Matriz Científica SPSS & Contrastación de Hipótesis</Text>
                <Text style={styles.desktopPageSubtitle}>
                  Diseño cuasi-experimental pretest/posttest con muestra emparejada N=14 en el distrito de Andarapa, Apurímac
                </Text>
              </View>
              <View style={styles.desktopBadgesCol}>
                <View style={styles.senasaDesktopBadge}>
                  <MaterialIcons name="science" size={14} color="#FFFFFF" style={{ marginRight: 4 }} />
                  <Text style={styles.senasaDesktopBadgeText}>
                    {viTest
                      ? `T DE STUDENT: gl = ${viTest.gl} • n = ${viTest.n}`
                      : 'T DE STUDENT: DATOS EN CURSO'}
                  </Text>
                </View>
                <Text style={styles.cotaText}>
                  {viVerdict === 'SIGNIFICANT'
                    ? 'RECHAZO DE H0 (p < 0.05)'
                    : viVerdict === 'NOT_SIGNIFICANT'
                    ? 'SIN EVIDENCIA SUFICIENTE (p >= 0.05)'
                    : 'COMPLETAR INSTRUMENTOS PARA CONTRASTAR'}
                </Text>
              </View>
            </View>
          )}

          {downloadMsg && (
            <Card variant="highlight" style={styles.msgCard}>
              <View style={styles.msgRow}>
                <MaterialIcons name="check-circle" size={18} color={Colors.primaryDark} style={{ marginRight: 6 }} />
                <Text style={styles.msgText}>{downloadMsg}</Text>
              </View>
            </Card>
          )}

          {/* Tarjetas de Medias Comparativas (4 Columnas en Desktop) */}
          <View style={isDesktop ? styles.statsGridDesktop : styles.statsGrid}>
            <StatCard
              label="Variable Indep. (VI)"
              value={`${formatAvg(avgViPre)} -> ${formatAvg(avgViPost)}`}
              subtext={
                viTest
                  ? `Delta media de ${viTest.meanDiff >= 0 ? '+' : ''}${viTest.meanDiff.toFixed(1)} puntos`
                  : 'Sin pares pretest/postest completos'
              }
              iconName="trending-up"
              variant="highlight"
            />
            <StatCard
              label="Variable Dep. (VD)"
              value={`${formatAvg(avgVdPre)} -> ${formatAvg(avgVdPost)}`}
              subtext="Gestión agrícola del palto Hass"
              iconName="eco"
              variant="highlight"
            />
            <StatCard
              label="Usabilidad SUS"
              value={avgSus === null ? '-' : `${avgSus.toFixed(1)} / 100`}
              subtext="System Usability Scale"
              iconName="star"
            />
            <StatCard
              label="Sujetos con Datos"
              value={String(rowsWithData.length)}
              subtext="Población N=60 Andarapa"
              iconName="people"
            />
          </View>

          {/* Fila Bento en Desktop: Ficha de Hipótesis y Exportación */}
          <View style={isDesktop ? styles.bentoRowDesktop : undefined}>
            {/* Ficha de Hipótesis Estadística */}
            <Card style={[styles.hypothesisCard, isDesktop && styles.hypothesisCardDesktop]}>
              <View style={styles.hypothesisHeaderRow}>
                <MaterialIcons name="assessment" size={20} color={Colors.primary} style={{ marginRight: 6 }} />
                <Text style={styles.hypothesisHeader}>Prueba Estadística T de Student (Muestras Relacionadas)</Text>
              </View>
              <View style={styles.hypothesisContent}>
                <Text style={styles.hypothesisItem}>
                  <Text style={styles.boldText}>H0 (Nula): </Text>
                  La implementación del sistema de trazabilidad NO mejora significativamente la gestión agrícola del palto Hass en Andarapa.
                </Text>
                <Text style={styles.hypothesisItem}>
                  <Text style={styles.boldText}>H1 (Alterna): </Text>
                  La implementación del sistema de trazabilidad MEJORA significativamente la gestión agrícola del palto Hass en Andarapa.
                </Text>
                <View style={styles.pValRow}>
                  <Badge
                    size="sm"
                    variant={viVerdict === 'SIGNIFICANT' ? 'success' : 'warning'}
                    iconName={viVerdict === 'SIGNIFICANT' ? 'verified' : 'hourglass-empty'}
                    label={
                      viVerdict === 'SIGNIFICANT'
                        ? 'Rechazo H0 (p < 0.05)'
                        : viVerdict === 'NOT_SIGNIFICANT'
                        ? 'Sin rechazo de H0 (p >= 0.05)'
                        : 'Datos insuficientes'
                    }
                  />
                  <Text style={styles.pValText}>
                    {viTest
                      ? `t = ${viTest.t.toFixed(2)} • gl = ${viTest.gl} • n = ${viTest.n} pares completos (VI)`
                      : 'Complete los pares pretest/postest del instrumento VI para contrastar la hipótesis.'}
                  </Text>
                </View>
              </View>
            </Card>

            {/* Acciones de Exportación Científica */}
            <Card style={[styles.exportCard, isDesktop && styles.exportCardDesktop]}>
              <View style={styles.exportHeaderRow}>
                <MaterialIcons name="cloud-download" size={20} color={Colors.primary} style={{ marginRight: 6 }} />
                <Text style={styles.exportCardTitle}>Exportación de Instrumentos SPSS</Text>
              </View>
              <Text style={styles.exportCardDesc}>
                Descarga de sintaxis de procesamiento automatizado para IBM SPSS Statistics (.sps) y matriz tabulada (.csv) con los 14 sujetos del estudio cuasi-experimental.
              </Text>
              <View style={styles.exportButtonsCol}>
                <Button
                  title="Descargar Sintaxis SPSS (.sps)"
                  variant="primary"
                  size="md"
                  iconName="description"
                  onPress={handleDownloadSyntax}
                  fullWidth
                />
                <Button
                  title="Descargar Matriz CSV (N=14)"
                  variant="outline"
                  size="md"
                  iconName="table-chart"
                  onPress={handleDownloadData}
                  fullWidth
                />
              </View>
            </Card>
          </View>

          {/* Tabla de Resultados de la Muestra */}
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Matriz de Datos Individuales</Text>
              <Text style={styles.sectionSub}>Puntajes directos de los instrumentos validados por juicio de expertos</Text>
            </View>
            <Badge
              size="sm"
              variant={hasData ? 'success' : 'warning'}
              iconName={hasData ? 'check' : 'hourglass-empty'}
              label={hasData ? `${rowsWithData.length} SUJETOS CON DATOS` : 'SIN EVALUACIONES REGISTRADAS'}
            />
          </View>

          {!hasData ? (
            <Card style={styles.tableCard}>
              <View style={styles.emptyResearchBox}>
                <MaterialIcons name="science" size={40} color={Colors.primary} />
                <Text style={styles.emptyResearchTitle}>Sin Evaluaciones Registradas</Text>
                <Text style={styles.emptyResearchDesc}>
                  Aplique los instrumentos Pretest/Postest desde la consola de administración para construir la matriz de datos de la tesis. Los resultados se calculan automáticamente sobre las evaluaciones reales registradas en el sistema.
                </Text>
              </View>
            </Card>
          ) : (
          <Card style={styles.tableCard}>
            <View style={styles.tableHeaderRow}>
              <Text style={[styles.th, { width: 32 }]}>#</Text>
              <Text style={[styles.th, { flex: 1 }]}>Productor</Text>
              <Text style={[styles.th, { width: 64, textAlign: 'center' }]}>VI Pre</Text>
              <Text style={[styles.th, { width: 64, textAlign: 'center' }]}>VI Post</Text>
              <Text style={[styles.th, { width: 50, textAlign: 'center' }]}>Δ VI</Text>
              <Text style={[styles.th, { width: 64, textAlign: 'center' }]}>VD Pre</Text>
              <Text style={[styles.th, { width: 64, textAlign: 'center' }]}>VD Post</Text>
              <Text style={[styles.th, { width: 50, textAlign: 'center' }]}>Δ VD</Text>
              <Text style={[styles.th, { width: 60, textAlign: 'right' }]}>SUS</Text>
            </View>

            {rowsWithData.map((row) => {
              const deltaVi = row.viPre !== null && row.viPost !== null ? row.viPost - row.viPre : null;
              const deltaVd = row.vdPre !== null && row.vdPost !== null ? row.vdPost - row.vdPre : null;
              const fmt = (v: number | null) => (v === null ? '-' : String(v));
              const fmtDelta = (v: number | null) => (v === null ? '-' : `+${v}`);

              return (
                <View key={`${row.id}-${row.name}`} style={styles.tableRow}>
                  <Text style={[styles.td, { width: 32 }]}>{row.id}</Text>
                  <Text style={[styles.td, { flex: 1, fontWeight: '700' }]}>{row.name}</Text>
                  <Text style={[styles.td, { width: 64, textAlign: 'center', color: Colors.textMuted }]}>
                    {fmt(row.viPre)}
                  </Text>
                  <Text style={[styles.td, { width: 64, textAlign: 'center', color: Colors.primaryDark, fontWeight: '800' }]}>
                    {fmt(row.viPost)}
                  </Text>
                  <Text style={[styles.tdDelta, { width: 50, textAlign: 'center' }]}>
                    {fmtDelta(deltaVi)}
                  </Text>
                  <Text style={[styles.td, { width: 64, textAlign: 'center', color: Colors.textMuted }]}>
                    {fmt(row.vdPre)}
                  </Text>
                  <Text style={[styles.td, { width: 64, textAlign: 'center', color: Colors.primaryDark, fontWeight: '800' }]}>
                    {fmt(row.vdPost)}
                  </Text>
                  <Text style={[styles.tdDelta, { width: 50, textAlign: 'center' }]}>
                    {fmtDelta(deltaVd)}
                  </Text>
                  <Text style={[styles.td, { width: 60, textAlign: 'right', fontWeight: '800', color: Colors.onSurface }]}>
                    {fmt(row.sus)}
                  </Text>
                </View>
              );
            })}
          </Card>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.md,
    alignItems: 'center',
    paddingBottom: 40,
  },
  contentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: 60,
  },
  webWrapper: {
    width: '100%',
    maxWidth: 1100,
    gap: Spacing.md,
  },
  webWrapperDesktop: {
    maxWidth: 1240,
  },

  // Desktop Subheader
  desktopSubheader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    width: '100%',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    ...Shadows.tactile1,
  },
  desktopSubheaderLeft: {
    flex: 1,
    gap: 4,
  },
  breadcrumbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  breadcrumbRoot: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    color: Colors.textMuted,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  breadcrumbCurrent: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    color: Colors.primary,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  desktopPageTitle: {
    fontFamily: Fonts.heading,
    color: Colors.ink,
    fontWeight: '800',
    fontSize: 22,
  },
  desktopPageSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 13,
    color: Colors.textSecondary,
    maxWidth: 720,
  },
  desktopBadgesCol: {
    alignItems: 'flex-end',
    gap: 6,
  },
  senasaDesktopBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    ...Shadows.tactile1,
  },
  senasaDesktopBadgeText: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  cotaText: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    color: Colors.textMuted,
    fontWeight: '800',
  },

  msgCard: {
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: Radius.md,
  },
  msgRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  msgText: {
    fontSize: 12,
    fontFamily: Fonts.body,
    color: Colors.primaryDark,
    fontWeight: '700',
    flex: 1,
  },

  // Stats Grids
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  statsGridDesktop: {
    flexDirection: 'row',
    gap: Spacing.md,
    width: '100%',
  },

  // Bento Row
  bentoRowDesktop: {
    flexDirection: 'row',
    gap: Spacing.md,
    alignItems: 'stretch',
    width: '100%',
  },
  hypothesisCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    ...Shadows.tactile1,
  },
  hypothesisCardDesktop: {
    flex: 1.2,
    marginBottom: 0,
  },
  hypothesisHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingBottom: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  hypothesisHeader: {
    fontSize: 15,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.ink,
  },
  hypothesisContent: {
    gap: Spacing.xs,
  },
  hypothesisItem: {
    fontSize: 12,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  boldText: {
    fontWeight: '700',
    fontFamily: Fonts.body,
    color: Colors.ink,
  },
  pValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
  },
  pValText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    color: Colors.primaryDark,
    fontWeight: '700',
    flex: 1,
  },

  // Export Card
  exportCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    justifyContent: 'space-between',
    ...Shadows.tactile1,
  },
  exportCardDesktop: {
    flex: 0.8,
    marginBottom: 0,
  },
  exportHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  exportCardTitle: {
    fontSize: 15,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.ink,
  },
  exportCardDesc: {
    fontSize: 12,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
    lineHeight: 16,
    marginBottom: Spacing.sm,
  },
  exportButtonsCol: {
    gap: Spacing.sm,
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.xs,
  },
  sectionTitle: {
    fontSize: 17,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.ink,
  },
  sectionSub: {
    fontSize: 12,
    fontFamily: Fonts.body,
    color: Colors.textMuted,
  },
  tableCard: {
    padding: 0,
    overflow: 'hidden',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    ...Shadows.tactile1,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceContainerLow,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  th: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 3,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  td: {
    fontSize: 12,
    fontFamily: Fonts.body,
    color: Colors.ink,
  },
  tdDelta: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    color: Colors.primary,
    fontWeight: '800',
  },
  emptyResearchBox: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    gap: 8,
  },
  emptyResearchTitle: {
    fontSize: 16,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.ink,
  },
  emptyResearchDesc: {
    fontSize: 12,
    fontFamily: Fonts.body,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 420,
  },
});
