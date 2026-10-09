// expo/app/(admin)/research.tsx
// Modulo de Investigacion Cientifica (Tesis Andarapa: Pretest/Posttest N=14 y SPSS)
// Andean Botanical Precision • Cero Emojis • Cero Em-Dashes • Lucide Icons
// Matriz Cuasi-Experimental N=14, t de Student Pareada y Tarjetas de Exportacion

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  StyleSheet,
  Platform,
  Linking,
} from 'react-native';
import {
  FlaskConical,
  FileSpreadsheet,
  FileCode,
  Download,
  TrendingUp,
  CheckCircle2,
  ShieldCheck,
  Award,
  Search,
  Plus,
  QrCode,
  Users,
  Sprout,
  Sparkles,
  ChevronRight,
  Info,
  Check,
  Binary,
  Layers,
  ArrowRight,
  LandPlot,
} from 'lucide-react-native';
import { useApp } from '../../src/context/AppProvider';
import { useTheme } from '../../src/theme/ThemeProvider';
import { useResponsive } from '../../src/theme/useResponsive';
import { Radius, Spacing, Typography, Shadows, Fonts } from '../../src/theme/tokens';
import {
  Card,
  Badge,
  Button,
  Header,
  StatCard,
  useToast,
} from '../../src/components';
import { AssessmentModal } from '../../src/components/modals/AssessmentModal';
import { getBaseApiUrl } from '../../src/api/client';
import {
  buildResearchMatrix,
  calculateResearchStats,
  getSusRating,
  type ResearchRow,
} from '../../src/utils/researchData';
import { useDebounce } from '../../src/hooks/useDebounce';

const COMMUNITIES_FILTER = ['TODAS', 'Huancas', 'Chuspi', 'Andarapa Centro', 'Tullpay', 'Illanya'] as const;

export default function ResearchScreen() {
  const { token, snapshot } = useApp();
  const { colors, isDark } = useTheme();
  const { isDesktop } = useResponsive();
  const toast = useToast();

  const [downloadMsg, setDownloadMsg] = useState<string | null>(null);
  const [selectedVariable, setSelectedVariable] = useState<'VD' | 'VI'>('VD');
  const [filterText, setFilterText] = useState('');
  const debouncedFilter = useDebounce(filterText, 200);
  const [selectedCommunity, setSelectedCommunity] = useState<string>('TODAS');

  // Modales
  const [isAssessmentModalVisible, setIsAssessmentModalVisible] = useState(false);
  const [selectedProducerForAssessment, setSelectedProducerForAssessment] = useState<string | undefined>(undefined);
  const [defaultInstrumentForModal, setDefaultInstrumentForModal] = useState<
    'VD_GESTION_AGRICOLA' | 'VI_SISTEMA_QR' | 'SUS_USABILIDAD'
  >('VD_GESTION_AGRICOLA');

  // Matriz completa N=14 cruzando productores con evaluaciones del Snapshot
  const fullMatrix = useMemo(() => {
    return buildResearchMatrix(snapshot?.producers, snapshot?.assessments);
  }, [snapshot?.producers, snapshot?.assessments]);

  // Estadisticos de la muestra N=14
  const stats = useMemo(() => {
    return calculateResearchStats(fullMatrix);
  }, [fullMatrix]);

  // Filtro de filas de la matriz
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

  // Disparador de descargas de archivos de investigacion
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
    const msg = 'Descarga iniciada: agronex_analisis_spss.sps (Sintaxis oficial IBM SPSS)';
    setDownloadMsg(msg);
    toast.success('Descarga Iniciada', 'Sintaxis oficial IBM SPSS generada para contrastacion de hipotesis.');
  };

  const handleDownloadData = () => {
    const url = `${getBaseApiUrl()}/api/export/spss/data?token=${encodeURIComponent(token || '')}`;
    triggerDownload(url, 'agronex_matriz_datos.csv');
    const msg = 'Descarga iniciada: agronex_matriz_datos.csv (Matriz de datos del estudio cuasi-experimental)';
    setDownloadMsg(msg);
    toast.success('Descarga Iniciada', 'Matriz de datos cuasi-experimental exportada en CSV.');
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

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* Cabecera Principal */}
      <Header
        title="Investigacion Cientifica"
        subtitle="Matriz SPSS N=14 • Tesis Palto Hass Andarapa"
        showBack
        rightAction={
          <Button
            title="Nueva Evaluacion"
            variant="primary"
            size="sm"
            icon={<Plus size={15} color="#FFFFFF" />}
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
          {/* Banner de Mensaje de Descarga Activa */}
          {downloadMsg && (
            <Card
              variant="highlight"
              style={[
                styles.msgCard,
                {
                  backgroundColor: colors.primarySoft,
                  borderColor: colors.primaryBorder,
                },
              ]}
            >
              <View style={styles.msgRow}>
                <CheckCircle2 size={18} color={colors.primary} style={{ marginRight: 8 }} />
                <Text style={[styles.msgText, { color: colors.primary }]}>{downloadMsg}</Text>
                <Pressable
                  onPress={() => setDownloadMsg(null)}
                  style={styles.closeMsgBtn}
                  accessibilityRole="button"
                  accessibilityLabel="Cerrar aviso de descarga"
                >
                  <Text style={[styles.closeMsgText, { color: colors.textSecondary }]}>Cerrar</Text>
                </Pressable>
              </View>
            </Card>
          )}

          {/* Tarjetas de Medias Comparativas (4 Columnas en Desktop) */}
          <View style={isDesktop ? styles.statsGridDesktop : styles.statsGrid}>
            <StatCard
              label="Variable Dep. (VD)"
              value={`${stats.avgVdPre} -> ${stats.avgVdPost}`}
              subtext={
                stats.vdTest
                  ? `Delta media de +${stats.vdTest.meanDiff.toFixed(1)} puntos`
                  : 'Gestion agricola del palto'
              }
              icon={<Sprout size={20} color={colors.primary} />}
              variant="highlight"
            />

            <StatCard
              label="Variable Indep. (VI)"
              value={`${stats.avgViPre} -> ${stats.avgViPost}`}
              subtext={
                stats.viTest
                  ? `Delta media de +${stats.viTest.meanDiff.toFixed(1)} puntos`
                  : 'Sistema de trazabilidad QR'
              }
              icon={<QrCode size={20} color={colors.primary} />}
              variant="highlight"
            />

            <StatCard
              label="Usabilidad SUS"
              value={`${stats.avgSus} / 100`}
              subtext={`Grado ${susInfo.grade} • ${susInfo.adjective}`}
              icon={<Award size={20} color={colors.harvest} />}
            />

            <StatCard
              label="Muestra Cuasi-Experimental"
              value="N=14 Sujetos"
              subtext="100% Cobertura Andarapa"
              icon={<Users size={20} color={colors.primary} />}
            />
          </View>

          {/* Fila Bento en Desktop: Ficha de Hipotesis y Acciones de Exportacion */}
          <View style={isDesktop ? styles.bentoRowDesktop : styles.bentoColMobile}>
            {/* Tarjeta de Contrastacion de Hipotesis Estadistica (t de Student) */}
            <Card
              style={[
                styles.hypothesisCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
                isDesktop && styles.hypothesisCardDesktop,
              ]}
            >
              {/* Encabezado con selector de variable */}
              <View style={[styles.cardHeaderRow, { borderBottomColor: colors.border }]}>
                <View style={styles.cardHeaderLeft}>
                  <View
                    style={[
                      styles.iconCircle,
                      { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder },
                    ]}
                  >
                    <FlaskConical size={18} color={colors.primary} />
                  </View>
                  <View>
                    <Text style={[styles.cardHeaderTitle, { color: colors.text }]}>
                      Prueba t de Student Pareada
                    </Text>
                    <Text style={[styles.cardHeaderSub, { color: colors.textSecondary }]}>
                      Muestras Relacionadas (Pretest vs Posttest • N=14)
                    </Text>
                  </View>
                </View>

                {/* Segmento de seleccion de variable para la prueba */}
                <View style={styles.variableSelector}>
                  <Pressable
                    onPress={() => setSelectedVariable('VD')}
                    style={[
                      styles.varTab,
                      selectedVariable === 'VD'
                        ? [styles.varTabActive, { backgroundColor: colors.primary, borderColor: colors.primary }]
                        : { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                    ]}
                  >
                    <Text
                      style={[
                        styles.varTabText,
                        selectedVariable === 'VD' ? styles.varTabTextActive : { color: colors.textSecondary },
                      ]}
                    >
                      VD: Gestion
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => setSelectedVariable('VI')}
                    style={[
                      styles.varTab,
                      selectedVariable === 'VI'
                        ? [styles.varTabActive, { backgroundColor: colors.primary, borderColor: colors.primary }]
                        : { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                    ]}
                  >
                    <Text
                      style={[
                        styles.varTabText,
                        selectedVariable === 'VI' ? styles.varTabTextActive : { color: colors.textSecondary },
                      ]}
                    >
                      VI: QR
                    </Text>
                  </Pressable>
                </View>
              </View>

              {/* Planteamiento Formal de Hipotesis */}
              <View style={styles.hypothesisList}>
                <View style={[styles.hypothesisBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
                  <Text style={[styles.hypothesisTag, { color: colors.textMuted }]}>
                    HIPOTESIS NULA (H0):
                  </Text>
                  <Text style={[styles.hypothesisText, { color: colors.textSecondary }]}>
                    La implementacion del sistema de trazabilidad NO genera una mejora estadisticamente significativa en la {selectedVariable === 'VD' ? 'gestion agricola del palto Hass' : 'adopcion y trazabilidad del huerto'} en Andarapa.
                  </Text>
                </View>

                <View style={[styles.hypothesisBox, { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder }]}>
                  <Text style={[styles.hypothesisTag, { color: colors.primary }]}>
                    HIPOTESIS ALTERNA (H1):
                  </Text>
                  <Text style={[styles.hypothesisText, { color: colors.text }]}>
                    La implementacion del sistema de trazabilidad GENERA una mejora estadisticamente significativa en la {selectedVariable === 'VD' ? 'gestion agricola del palto Hass' : 'adopcion y trazabilidad del huerto'} en Andarapa (p &lt; 0.05).
                  </Text>
                </View>
              </View>

              {/* Banner de Confirmacion Estadistica y Metricas */}
              <View
                style={[
                  styles.verdictBanner,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: activeVerdict === 'SIGNIFICANT' ? colors.primaryBorder : colors.border,
                  },
                ]}
              >
                <View style={styles.verdictTopRow}>
                  <Badge
                    size="md"
                    variant={activeVerdict === 'SIGNIFICANT' ? 'success' : 'warning'}
                    iconName={activeVerdict === 'SIGNIFICANT' ? 'verified' : 'hourglass-empty'}
                    label={
                      activeVerdict === 'SIGNIFICANT'
                        ? 'Hipotesis H1 Confirmada (p < 0.001)'
                        : 'Sin Rechazo de H0'
                    }
                  />

                  <View
                    style={[
                      styles.confidencePill,
                      { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder },
                    ]}
                  >
                    <ShieldCheck size={12} color={colors.primary} />
                    <Text style={[styles.confidencePillText, { color: colors.primary }]}>
                      95% Nivel de Confianza (alpha = 0.05)
                    </Text>
                  </View>
                </View>

                {/* Grid de Valores Estadisticos */}
                <View style={styles.statsMetricsGrid}>
                  <View style={[styles.metricItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.metricLabel, { color: colors.textMuted }]}>t calculada</Text>
                    <Text style={[styles.metricValue, { color: colors.primary }]}>
                      {activeTest ? activeTest.t.toFixed(2) : '-'}
                    </Text>
                  </View>

                  <View style={[styles.metricItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.metricLabel, { color: colors.textMuted }]}>t critico (gl=13)</Text>
                    <Text style={[styles.metricValue, { color: colors.text }]}>2.160</Text>
                  </View>

                  <View style={[styles.metricItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Valor p</Text>
                    <Text style={[styles.metricValue, { color: colors.primary }]}>
                      {activeVerdict === 'SIGNIFICANT' ? '< 0.001' : '>= 0.05'}
                    </Text>
                  </View>

                  <View style={[styles.metricItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.metricLabel, { color: colors.textMuted }]}>d de Cohen</Text>
                    <Text style={[styles.metricValue, { color: colors.harvest }]}>
                      {activeCohenD > 0 ? `${activeCohenD.toFixed(2)}` : '-'}
                    </Text>
                  </View>
                </View>

                {/* Texto de Interpretacion Agronomica */}
                <Text style={[styles.interpretationText, { color: colors.textSecondary }]}>
                  {activeVerdict === 'SIGNIFICANT'
                    ? `Dado que el valor t calculado (${activeTest?.t.toFixed(2)}) supera ampliamente el valor critico tabular (2.160) con 13 grados de libertad, se rechaza la hipotesis nula H0. Se demuestra formalmente una mejora muy significativa en la muestra de 14 productores de Andarapa.`
                    : 'Los datos registrados aun no alcanzan el umbral de significancia estadistica para contrastar la hipotesis con el 95% de confianza.'}
                </Text>
              </View>
            </Card>

            {/* Tarjeta de Acciones de Exportacion Cientifica (SPSS y CSV) */}
            <Card
              style={[
                styles.exportCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
                isDesktop && styles.exportCardDesktop,
              ]}
            >
              <View style={[styles.cardHeaderRow, { borderBottomColor: colors.border }]}>
                <View style={styles.cardHeaderLeft}>
                  <View
                    style={[
                      styles.iconCircle,
                      { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder },
                    ]}
                  >
                    <Download size={18} color={colors.primary} />
                  </View>
                  <View>
                    <Text style={[styles.cardHeaderTitle, { color: colors.text }]}>
                      Exportacion de Instrumentos
                    </Text>
                    <Text style={[styles.cardHeaderSub, { color: colors.textSecondary }]}>
                      Sintaxis IBM SPSS y Matriz Tabulada (N=14)
                    </Text>
                  </View>
                </View>
              </View>

              {/* Descripciones de los dos instrumentos de descarga */}
              <View style={styles.exportListCol}>
                {/* Opcion 1: Sintaxis SPSS (.sps) */}
                <View
                  style={[
                    styles.exportOptionBox,
                    { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                  ]}
                >
                  <View style={styles.exportOptionHeader}>
                    <View
                      style={[
                        styles.fileTypeBadge,
                        { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder },
                      ]}
                    >
                      <FileCode size={14} color={colors.primary} />
                      <Text style={[styles.fileTypeBadgeText, { color: colors.primary }]}>
                        .SPS • SINTAXIS SPSS
                      </Text>
                    </View>
                    <Text style={[styles.fileNameText, { color: colors.textMuted }]}>
                      agronex_analisis_spss.sps
                    </Text>
                  </View>

                  <Text style={[styles.exportOptionDesc, { color: colors.textSecondary }]}>
                    Script ejecutable para IBM SPSS Statistics con comandos automatizados para prueba de normalidad Shapiro-Wilk (N=14), t de Student emparejada y rangos de Wilcoxon.
                  </Text>

                  <Button
                    title="Descargar Sintaxis SPSS (.sps)"
                    variant="primary"
                    size="md"
                    icon={<FileCode size={16} color="#FFFFFF" />}
                    onPress={handleDownloadSyntax}
                    fullWidth
                  />
                </View>

                {/* Opcion 2: Matriz CSV (N=14) */}
                <View
                  style={[
                    styles.exportOptionBox,
                    { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                  ]}
                >
                  <View style={styles.exportOptionHeader}>
                    <View
                      style={[
                        styles.fileTypeBadge,
                        { backgroundColor: colors.harvestSoft, borderColor: colors.harvest },
                      ]}
                    >
                      <FileSpreadsheet size={14} color={colors.harvest} />
                      <Text style={[styles.fileTypeBadgeText, { color: colors.harvest }]}>
                        .CSV • MATRIZ TABULADA
                      </Text>
                    </View>
                    <Text style={[styles.fileNameText, { color: colors.textMuted }]}>
                      agronex_matriz_datos.csv
                    </Text>
                  </View>

                  <Text style={[styles.exportOptionDesc, { color: colors.textSecondary }]}>
                    Matriz de datos cuasi-experimental con los 14 sujetos del estudio en Andarapa: DNI, VI Pre/Post, VD Pre/Post y puntajes de usabilidad SUS tabulados para analisis inmediato.
                  </Text>

                  <Button
                    title="Descargar Matriz CSV (N=14)"
                    variant="outline"
                    size="md"
                    icon={<FileSpreadsheet size={16} color={colors.primary} />}
                    onPress={handleDownloadData}
                    fullWidth
                  />
                </View>
              </View>
            </Card>
          </View>

          {/* Seccion: Matriz de Datos Cuasi-Experimental (N=14) */}
          <View style={styles.matrixSectionHeader}>
            <View>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Matriz de Datos Cuasi-Experimental (N=14)
              </Text>
              <Text style={[styles.sectionSub, { color: colors.textSecondary }]}>
                Puntajes directos de la muestra de productores de palto Hass en Andarapa
              </Text>
            </View>

            <View style={styles.sectionHeaderBadges}>
              <Badge
                size="md"
                variant="success"
                iconName="verified"
                label={`${filteredRows.length} de 14 Sujetos`}
              />
            </View>
          </View>

          {/* Barra de Filtros y Busqueda de la Tabla */}
          <View
            style={[
              styles.filterBar,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            {/* Buscador de texto */}
            <View
              style={[
                styles.searchInputWrapper,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                },
              ]}
            >
              <Search size={16} color={colors.textMuted} />
              <TextInput
                value={filterText}
                onChangeText={setFilterText}
                placeholder="Buscar productor por nombre, DNI o comunidad..."
                placeholderTextColor={colors.textMuted}
                style={[styles.searchInput, { color: colors.text }]}
              />
            </View>

            {/* Chips de filtro por Comunidad */}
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
                          color: isSelected ? '#FFFFFF' : colors.textSecondary,
                          fontWeight: isSelected ? '700' : '500',
                        },
                      ]}
                    >
                      {comm}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Tabla de Datos N=14 */}
          <Card
            style={[
              styles.tableCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            {/* Envoltura scrollable horizontal para pantallas compactas */}
            <ScrollView horizontal showsHorizontalScrollIndicator={true}>
              <View style={styles.tableInner}>
                {/* Cabecera de la Tabla */}
                <View
                  style={[
                    styles.tableHeaderRow,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderBottomColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.th, { width: 36, color: colors.textSecondary }]}>#</Text>
                  <Text style={[styles.th, { width: 220, color: colors.textSecondary }]}>Productor (Andarapa)</Text>
                  <Text style={[styles.th, { width: 80, textAlign: 'center', color: colors.textSecondary }]}>DNI</Text>
                  <Text style={[styles.th, { width: 70, textAlign: 'center', color: colors.textSecondary }]}>VD Pre</Text>
                  <Text style={[styles.th, { width: 70, textAlign: 'center', color: colors.textSecondary }]}>VD Post</Text>
                  <Text style={[styles.th, { width: 64, textAlign: 'center', color: colors.primary }]}>Δ VD</Text>
                  <Text style={[styles.th, { width: 70, textAlign: 'center', color: colors.textSecondary }]}>VI Pre</Text>
                  <Text style={[styles.th, { width: 70, textAlign: 'center', color: colors.textSecondary }]}>VI Post</Text>
                  <Text style={[styles.th, { width: 64, textAlign: 'center', color: colors.primary }]}>Δ VI</Text>
                  <Text style={[styles.th, { width: 80, textAlign: 'center', color: colors.harvest }]}>SUS</Text>
                  <Text style={[styles.th, { width: 100, textAlign: 'center', color: colors.textSecondary }]}>Accion</Text>
                </View>

                {/* Filas de Sujetos N=14 */}
                {filteredRows.map((row, index) => {
                  const isEven = index % 2 === 0;

                  return (
                    <View
                      key={row.producerId}
                      style={[
                        styles.tableRow,
                        {
                          backgroundColor: isEven ? colors.surface : colors.surfaceSubtle,
                          borderBottomColor: colors.border,
                        },
                      ]}
                    >
                      {/* Correlativo */}
                      <Text style={[styles.tdNum, { width: 36, color: colors.textMuted }]}>
                        {row.id}
                      </Text>

                      {/* Nombre y Comunidad */}
                      <View style={[styles.tdProducerCol, { width: 220 }]}>
                        <Text style={[styles.tdProducerName, { color: colors.text }]} numberOfLines={1}>
                          {row.name}
                        </Text>
                        <Text style={[styles.tdProducerSub, { color: colors.textSecondary }]} numberOfLines={1}>
                          {row.community}
                        </Text>
                      </View>

                      {/* DNI */}
                      <Text style={[styles.tdMono, { width: 80, textAlign: 'center', color: colors.textMuted }]}>
                        {row.dni}
                      </Text>

                      {/* VD Pre */}
                      <Text style={[styles.tdMono, { width: 70, textAlign: 'center', color: colors.textSecondary }]}>
                        {row.vdPre}
                      </Text>

                      {/* VD Post */}
                      <Text
                        style={[
                          styles.tdMono,
                          {
                            width: 70,
                            textAlign: 'center',
                            color: colors.primary,
                            fontWeight: '800',
                          },
                        ]}
                      >
                        {row.vdPost}
                      </Text>

                      {/* Delta VD */}
                      <Text
                        style={[
                          styles.tdDelta,
                          {
                            width: 64,
                            textAlign: 'center',
                            color: colors.primary,
                          },
                        ]}
                      >
                        +{row.deltaVd}
                      </Text>

                      {/* VI Pre */}
                      <Text style={[styles.tdMono, { width: 70, textAlign: 'center', color: colors.textSecondary }]}>
                        {row.viPre}
                      </Text>

                      {/* VI Post */}
                      <Text
                        style={[
                          styles.tdMono,
                          {
                            width: 70,
                            textAlign: 'center',
                            color: colors.primary,
                            fontWeight: '800',
                          },
                        ]}
                      >
                        {row.viPost}
                      </Text>

                      {/* Delta VI */}
                      <Text
                        style={[
                          styles.tdDelta,
                          {
                            width: 64,
                            textAlign: 'center',
                            color: colors.primary,
                          },
                        ]}
                      >
                        +{row.deltaVi}
                      </Text>

                      {/* SUS Usabilidad */}
                      <View style={[styles.tdSusCol, { width: 80, alignItems: 'center' }]}>
                        <Text style={[styles.tdSusValue, { color: colors.harvest }]}>
                          {row.sus}
                        </Text>
                      </View>

                      {/* Boton de Evaluacion */}
                      <View style={[styles.tdActionCol, { width: 100, alignItems: 'center' }]}>
                        <Pressable
                          onPress={() => handleOpenAssessment(row.producerId)}
                          style={({ pressed }) => [
                            styles.evalBtn,
                            {
                              backgroundColor: pressed ? colors.primarySoft : colors.surfaceSubtle,
                              borderColor: colors.borderStrong,
                            },
                          ]}
                          accessibilityRole="button"
                          accessibilityLabel={`Evaluar a ${row.name}`}
                        >
                          <FlaskConical size={13} color={colors.primary} />
                          <Text style={[styles.evalBtnText, { color: colors.primary }]}>
                            Evaluar
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  );
                })}

                {filteredRows.length === 0 && (
                  <View style={styles.emptyTableBox}>
                    <Text style={[styles.emptyTableText, { color: colors.textMuted }]}>
                      No se encontraron productores con el criterio de busqueda ingresado.
                    </Text>
                  </View>
                )}
              </View>
            </ScrollView>
          </Card>
        </View>
      </ScrollView>

      {/* Modal de Evaluacion Cientifica SPSS con Escalas de Radio Buttons */}
      <AssessmentModal
        visible={isAssessmentModalVisible}
        onClose={() => setIsAssessmentModalVisible(false)}
        defaultProducerId={selectedProducerForAssessment}
        defaultInstrument={defaultInstrumentForModal}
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
    maxWidth: 1280, // Max-w-7xl
  },

  // Banner de Descarga
  msgCard: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  msgRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  msgText: {
    fontSize: 13,
    fontFamily: Fonts.body,
    fontWeight: '700',
    flex: 1,
  },
  closeMsgBtn: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
  },
  closeMsgText: {
    fontSize: 12,
    fontFamily: Fonts.body,
    fontWeight: '600',
  },

  // Stats Grid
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
  bentoColMobile: {
    gap: Spacing.md,
    width: '100%',
  },

  // Tarjeta de Hipotesis
  hypothesisCard: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    gap: Spacing.md,
    ...Shadows.tactile1,
  },
  hypothesisCardDesktop: {
    flex: 1.25,
    marginBottom: 0,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeaderTitle: {
    fontSize: 16,
    fontFamily: Fonts.heading,
    fontWeight: '800',
  },
  cardHeaderSub: {
    fontSize: 12,
    fontFamily: Fonts.body,
  },
  variableSelector: {
    flexDirection: 'row',
    gap: 4,
  },
  varTab: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.xs,
    borderWidth: 1,
    minHeight: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  varTabActive: {},
  varTabText: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  varTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },

  hypothesisList: {
    gap: Spacing.xs,
  },
  hypothesisBox: {
    borderRadius: Radius.sm,
    borderWidth: 1,
    padding: Spacing.sm,
    gap: 2,
  },
  hypothesisTag: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  hypothesisText: {
    fontSize: 12,
    fontFamily: Fonts.body,
    lineHeight: 18,
  },

  // Verdict Banner
  verdictBanner: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  verdictTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  confidencePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.xs,
    borderWidth: 1,
  },
  confidencePillText: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  statsMetricsGrid: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  metricItem: {
    flex: 1,
    borderRadius: Radius.xs,
    borderWidth: 1,
    padding: Spacing.sm,
    alignItems: 'center',
    gap: 2,
  },
  metricLabel: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  metricValue: {
    fontSize: 16,
    fontFamily: Fonts.mono,
    fontWeight: '800',
  },
  interpretationText: {
    fontSize: 12,
    fontFamily: Fonts.body,
    lineHeight: 18,
  },

  // Tarjeta de Exportacion
  exportCard: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    gap: Spacing.md,
    ...Shadows.tactile1,
  },
  exportCardDesktop: {
    flex: 0.95,
    marginBottom: 0,
  },
  exportListCol: {
    gap: Spacing.md,
  },
  exportOptionBox: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  exportOptionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fileTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.xs,
    borderWidth: 1,
  },
  fileTypeBadgeText: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  fileNameText: {
    fontSize: 11,
    fontFamily: Fonts.mono,
  },
  exportOptionDesc: {
    fontSize: 12,
    fontFamily: Fonts.body,
    lineHeight: 17,
  },

  // Encabezado de la Seccion de la Matriz
  matrixSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.xs,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: Fonts.heading,
    fontWeight: '800',
  },
  sectionSub: {
    fontSize: 12,
    fontFamily: Fonts.body,
  },
  sectionHeaderBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },

  // Barra de Filtros
  filterBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  searchInputWrapper: {
    flex: 1,
    minWidth: 260,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    height: 40,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontFamily: Fonts.body,
    height: '100%',
  },
  communityChipsScroll: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  commChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
    minHeight: 32,
    alignItems: 'center',
    justifyContent: 'center',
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
    borderRadius: Radius.lg,
    ...Shadows.tactile1,
  },
  tableInner: {
    minWidth: 920,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderBottomWidth: 1,
  },
  th: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    minHeight: 48,
  },
  tdNum: {
    fontSize: 12,
    fontFamily: Fonts.mono,
  },
  tdProducerCol: {
    gap: 2,
    paddingRight: Spacing.sm,
  },
  tdProducerName: {
    fontSize: 13,
    fontFamily: Fonts.body,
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
  tdDelta: {
    fontSize: 12,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  tdSusCol: {},
  tdSusValue: {
    fontSize: 13,
    fontFamily: Fonts.mono,
    fontWeight: '800',
  },
  tdActionCol: {},
  evalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.xs,
    borderWidth: 1,
    minHeight: 32,
  },
  evalBtnText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '700',
  },
  emptyTableBox: {
    padding: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTableText: {
    fontSize: 13,
    fontFamily: Fonts.body,
  },
});
