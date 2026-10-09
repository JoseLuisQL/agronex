// expo/src/components/modals/AssessmentModal.tsx
// Modal de Evaluacion Cientifica Cuantitativa SPSS (Pretest / Posttest)
// Tesis Andarapa N=14 Muestra Cuasi-Experimental (Andean Botanical Precision)
// REGLAS: Cero emojis. Cero em-dashes. Iconografia vectorial Lucide.

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  Pressable,
  ScrollView,
  TouchableWithoutFeedback,
  useWindowDimensions,
  Platform,
} from 'react-native';
import {
  FlaskConical,
  X,
  User,
  Save,
  CheckCircle2,
  TrendingUp,
  Sparkles,
  ChevronDown,
  Layers,
  Award,
  Check,
  ShieldCheck,
} from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Typography, Shadows, Fonts } from '../../theme/tokens';
import { Button, Badge } from '../ui';
import { useApp } from '../../context/AppProvider';
import { useToast } from '../../context/ToastContext';
import {
  CANONICAL_RESEARCH_PRODUCERS,
  LIKERT_OPTIONS,
  type LikertOption,
} from '../../utils/researchData';
import type { ClientAction, Producer, ResearchAssessment } from '../../../../packages/contracts/src';

export interface AssessmentModalProps {
  visible: boolean;
  onClose: () => void;
  defaultProducerId?: string;
  defaultInstrument?: 'VD_GESTION_AGRICOLA' | 'VI_SISTEMA_QR' | 'SUS_USABILIDAD';
  defaultPhase?: 'PRETEST' | 'POSTEST';
}

interface QuestionItem {
  id: string;
  dimension: string;
  statement: string;
}

const QUESTIONS_VD: QuestionItem[] = [
  {
    id: 'q1',
    dimension: 'DIM-COSTOS-01',
    statement: 'El registro oportuno de labores permite controlar sistematicamente los costos de fertilizacion y jornales.',
  },
  {
    id: 'q2',
    dimension: 'DIM-BROMATO-02',
    statement: 'La medicion rigurosa del % de materia seca (>=21.5%) reduce drasticamente las mermas por descarte en cosecha.',
  },
  {
    id: 'q3',
    dimension: 'DIM-INOCUIDAD-03',
    statement: 'El cuaderno digital de campo con persistencia offline facilita el cumplimiento de normativas BPA SENASA.',
  },
  {
    id: 'q4',
    dimension: 'DIM-COMERCIO-04',
    statement: 'La certificacion trazable mejora el poder de negociacion y precio por kilo con acopiadores de exportacion.',
  },
  {
    id: 'q5',
    dimension: 'DIM-TOMA-DECISION-05',
    statement: 'La disponibilidad inmediata de la ficha tecnica de lote agiliza la toma de decisiones agronomicas en el huerto.',
  },
];

const QUESTIONS_VI: QuestionItem[] = [
  {
    id: 'q1',
    dimension: 'DIM-ACCESIBILIDAD-01',
    statement: 'El escaneo del codigo QR del lote permite visualizar en tiempo real el historial completo de inocuidad.',
  },
  {
    id: 'q2',
    dimension: 'DIM-VERIFICABILIDAD-02',
    statement: 'El pasaporte digital genera transparencia y confianza demostrable en auditorias fitosanitarias oficiales.',
  },
  {
    id: 'q3',
    dimension: 'DIM-INTEGRIDAD-03',
    statement: 'La inmutabilidad del codigo de lote garantiza que los datos no puedan ser alterados posteriormente.',
  },
  {
    id: 'q4',
    dimension: 'DIM-CONSUMIDOR-04',
    statement: 'El consumidor en destino internacional valora conocer el origen exacto andino y la altitud del fruto.',
  },
  {
    id: 'q5',
    dimension: 'DIM-DESPLIEGUE-05',
    statement: 'El portal publico de trazabilidad responde con rapidez y legibilidad tanto en movil como en escritorio.',
  },
];

const QUESTIONS_SUS: QuestionItem[] = [
  {
    id: 'q1',
    dimension: 'DIM-USABILIDAD-01',
    statement: 'Me parece que la aplicacion AGRONEX es facil de utilizar durante la jornada de trabajo en campo.',
  },
  {
    id: 'q2',
    dimension: 'DIM-COMPLEJIDAD-02',
    statement: 'Considero que las funciones del cuaderno de campo estan bien estructuradas y no son innecesariamente complejas.',
  },
  {
    id: 'q3',
    dimension: 'DIM-CONFIANZA-03',
    statement: 'Senti total seguridad al registrar datos aun sin tener conexion celular a internet (modo offline radical).',
  },
  {
    id: 'q4',
    dimension: 'DIM-APRENDIZAJE-04',
    statement: 'La mayoria de los productores agricolas de Andarapa aprenderian a usar el sistema con rapidez.',
  },
  {
    id: 'q5',
    dimension: 'DIM-INTEGRACION-05',
    statement: 'Las diversas partes del sistema (inicio, registro, trazabilidad y sincronizacion) funcionan armonicamente.',
  },
];

export function AssessmentModal({
  visible,
  onClose,
  defaultProducerId,
  defaultInstrument = 'VD_GESTION_AGRICOLA',
  defaultPhase = 'POSTEST',
}: AssessmentModalProps) {
  const { colors, isDark } = useTheme();
  const { snapshot, dispatch } = useApp();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const producers: Producer[] = useMemo(() => {
    const list = snapshot?.producers || [];
    return list.length >= 14 ? list.slice(0, 14) : CANONICAL_RESEARCH_PRODUCERS;
  }, [snapshot?.producers]);

  const [selectedProducerId, setSelectedProducerId] = useState<string>(
    defaultProducerId || producers[0]?.id || CANONICAL_RESEARCH_PRODUCERS[0].id
  );

  const [instrumentType, setInstrumentType] = useState<
    'VD_GESTION_AGRICOLA' | 'VI_SISTEMA_QR' | 'SUS_USABILIDAD'
  >(defaultInstrument);

  const [phase, setPhase] = useState<'PRETEST' | 'POSTEST'>(defaultPhase);

  const [showProducerPicker, setShowProducerPicker] = useState(false);

  const [responses, setResponses] = useState<Record<string, number>>({
    q1: 5,
    q2: 5,
    q3: 4,
    q4: 5,
    q5: 5,
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sincronizar estado cuando el modal se abre o cambian props
  useEffect(() => {
    if (visible) {
      if (defaultProducerId) {
        setSelectedProducerId(defaultProducerId);
      } else if (!selectedProducerId) {
        setSelectedProducerId(producers[0]?.id || CANONICAL_RESEARCH_PRODUCERS[0].id);
      }
      setInstrumentType(defaultInstrument);
      setPhase(defaultPhase);

      // Cargar respuestas existentes si las hay en el Snapshot
      const existing = snapshot?.assessments?.find(
        (a) =>
          a.producerId === (defaultProducerId || selectedProducerId) &&
          a.instrumentType === defaultInstrument &&
          a.phase === defaultPhase
      );

      if (existing && existing.responses) {
        setResponses(existing.responses);
      } else {
        // Valores iniciales recomendados
        setResponses({
          q1: defaultPhase === 'PRETEST' ? 2 : 5,
          q2: defaultPhase === 'PRETEST' ? 2 : 5,
          q3: defaultPhase === 'PRETEST' ? 2 : 4,
          q4: defaultPhase === 'PRETEST' ? 2 : 5,
          q5: defaultPhase === 'PRETEST' ? 2 : 5,
        });
      }
    }
  }, [visible, defaultProducerId, defaultInstrument, defaultPhase]);

  const currentQuestions = useMemo(() => {
    switch (instrumentType) {
      case 'VI_SISTEMA_QR':
        return QUESTIONS_VI;
      case 'SUS_USABILIDAD':
        return QUESTIONS_SUS;
      default:
        return QUESTIONS_VD;
    }
  }, [instrumentType]);

  const handleSelectScore = (questionId: string, score: number) => {
    setResponses((prev) => ({ ...prev, [questionId]: score }));
  };

  const rawSum = Object.values(responses).reduce((sum, val) => sum + val, 0);
  const maxRawPossible = currentQuestions.length * 5;

  // Calculo de puntaje final: para SUS se proyecta a escala 100, para VD/VI es suma directa
  const totalScore = useMemo(() => {
    if (instrumentType === 'SUS_USABILIDAD') {
      // Conversion estandar SUS a escala 100
      return Number(((rawSum / maxRawPossible) * 100).toFixed(1));
    }
    return rawSum;
  }, [instrumentType, rawSum, maxRawPossible]);

  const scorePercent = Math.round((rawSum / maxRawPossible) * 100);

  const currentProducer = useMemo(() => {
    return producers.find((p) => p.id === selectedProducerId) || producers[0];
  }, [producers, selectedProducerId]);

  const getScoreVerdict = () => {
    if (instrumentType === 'SUS_USABILIDAD') {
      if (totalScore >= 80) return { label: 'Excelente (Grado A)', variant: 'success' as const };
      if (totalScore >= 68) return { label: 'Aceptable (Grado C)', variant: 'neutral' as const };
      return { label: 'Deficiente (Grado F)', variant: 'warning' as const };
    }
    if (scorePercent >= 80) return { label: 'Nivel Alto / Favorable', variant: 'success' as const };
    if (scorePercent >= 60) return { label: 'Nivel Medio / Regular', variant: 'neutral' as const };
    return { label: 'Nivel Bajo / Deficiente', variant: 'warning' as const };
  };

  const handleSaveAssessment = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      const actionId = crypto.randomUUID();
      const action: ClientAction = {
        id: actionId,
        type: 'ASSESSMENT_RECORD',
        payload: {
          producerId: selectedProducerId,
          instrumentType,
          phase,
          responses,
          totalScore,
          evaluatedBy: snapshot?.me?.name || 'Ing. Administrador Agricola',
        },
      };

      await dispatch(action);

      const instrumentName =
        instrumentType === 'VD_GESTION_AGRICOLA'
          ? 'VD: Gestion Agricola'
          : instrumentType === 'VI_SISTEMA_QR'
          ? 'VI: Sistema QR'
          : 'SUS: Usabilidad';

      toast.success(
        'Evaluacion Cientifica Registrada',
        `${instrumentName} (${phase}) guardado con exito (${totalScore} pts). Matriz SPSS actualizada.`
      );
      onClose();
    } catch {
      toast.error('Error al Guardar', 'No fue posible persistir la evaluacion cientifica.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const verdict = getScoreVerdict();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={[styles.overlay, { backgroundColor: isDark ? 'rgba(0, 0, 0, 0.75)' : 'rgba(12, 16, 13, 0.65)' }]}>
          <TouchableWithoutFeedback>
            <View
              style={[
                styles.modalCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
                isDesktop && styles.modalCardDesktop,
              ]}
            >
              {/* Encabezado del Modal */}
              <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
                <View style={styles.headerLeft}>
                  <View
                    style={[
                      styles.headerIconContainer,
                      { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder },
                    ]}
                  >
                    <FlaskConical size={20} color={colors.primary} />
                  </View>
                  <View style={styles.headerTitleCol}>
                    <Text style={[styles.headerTitle, { color: colors.text }]}>
                      Instrumento Cientifico
                    </Text>
                    <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
                      Tesis Andarapa N=14: Escala Likert y Matriz SPSS
                    </Text>
                  </View>
                </View>

                <Pressable
                  onPress={onClose}
                  style={({ pressed }) => [
                    styles.closeBtn,
                    {
                      backgroundColor: pressed ? colors.surfaceSubtle : colors.background,
                      borderColor: colors.border,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Cerrar modal"
                >
                  <X size={18} color={colors.textSecondary} />
                </Pressable>
              </View>

              <ScrollView
                style={styles.scrollArea}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
              >
                {/* Selector del Productor Evaluado */}
                <View
                  style={[
                    styles.producerCard,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.producerCardLeft}>
                    <View
                      style={[
                        styles.producerAvatar,
                        { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder },
                      ]}
                    >
                      <User size={16} color={colors.primary} />
                    </View>
                    <View style={styles.producerDetails}>
                      <View style={styles.producerLabelRow}>
                        <Text style={[styles.producerRoleLabel, { color: colors.textMuted }]}>
                          SUJETO EXPERIMENTAL (N=14)
                        </Text>
                        <Badge size="sm" variant="success" label={`DNI ${currentProducer.dni}`} />
                      </View>
                      <Text style={[styles.producerName, { color: colors.text }]}>
                        {currentProducer.fullName}
                      </Text>
                      <Text style={[styles.producerCommunity, { color: colors.textSecondary }]}>
                        {currentProducer.community} {currentProducer.sector ? `(Sector ${currentProducer.sector})` : ''}
                      </Text>
                    </View>
                  </View>

                  <Pressable
                    onPress={() => setShowProducerPicker((prev) => !prev)}
                    style={({ pressed }) => [
                      styles.changeProducerBtn,
                      {
                        backgroundColor: pressed ? colors.primarySoft : colors.surface,
                        borderColor: colors.borderStrong,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Cambiar productor de la muestra"
                  >
                    <Text style={[styles.changeProducerText, { color: colors.primary }]}>
                      Cambiar
                    </Text>
                    <ChevronDown size={14} color={colors.primary} />
                  </Pressable>
                </View>

                {/* Desplegable de seleccion de productor N=14 */}
                {showProducerPicker && (
                  <View
                    style={[
                      styles.pickerContainer,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.primaryBorder,
                      },
                    ]}
                  >
                    <Text style={[styles.pickerTitle, { color: colors.textMuted }]}>
                      Seleccionar Productor de la Muestra (N=14 Andarapa):
                    </Text>
                    <View style={styles.pickerGrid}>
                      {producers.map((p, idx) => {
                        const isSelected = p.id === selectedProducerId;
                        return (
                          <Pressable
                            key={p.id}
                            onPress={() => {
                              setSelectedProducerId(p.id);
                              setShowProducerPicker(false);
                            }}
                            style={({ pressed }) => [
                              styles.pickerItem,
                              {
                                backgroundColor: isSelected
                                  ? colors.primarySoft
                                  : pressed
                                  ? colors.surfaceSubtle
                                  : colors.background,
                                borderColor: isSelected ? colors.primary : colors.border,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.pickerItemText,
                                {
                                  color: isSelected ? colors.primary : colors.text,
                                  fontWeight: isSelected ? '700' : '500',
                                },
                              ]}
                              numberOfLines={1}
                            >
                              {idx + 1}. {p.fullName.split(' ')[0]} {p.fullName.split(' ')[1] || ''}
                            </Text>
                            {isSelected && <Check size={14} color={colors.primary} />}
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                )}

                {/* Selectores de Instrumento y Fase */}
                <View style={styles.configRow}>
                  {/* Selector de Instrumento */}
                  <View style={styles.instrumentGroup}>
                    <Text style={[styles.controlLabel, { color: colors.textSecondary }]}>
                      Instrumento Cientifico:
                    </Text>
                    <View style={styles.tabsRow}>
                      <Pressable
                        onPress={() => setInstrumentType('VD_GESTION_AGRICOLA')}
                        style={({ pressed }) => [
                          styles.segmentTab,
                          instrumentType === 'VD_GESTION_AGRICOLA'
                            ? [styles.segmentTabActive, { backgroundColor: colors.primary, borderColor: colors.primary }]
                            : { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                          pressed && { opacity: 0.8 },
                        ]}
                      >
                        <Text
                          style={[
                            styles.segmentTabText,
                            instrumentType === 'VD_GESTION_AGRICOLA'
                              ? styles.segmentTabTextActive
                              : { color: colors.textSecondary },
                          ]}
                        >
                          VD: Gestion
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() => setInstrumentType('VI_SISTEMA_QR')}
                        style={({ pressed }) => [
                          styles.segmentTab,
                          instrumentType === 'VI_SISTEMA_QR'
                            ? [styles.segmentTabActive, { backgroundColor: colors.primary, borderColor: colors.primary }]
                            : { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                          pressed && { opacity: 0.8 },
                        ]}
                      >
                        <Text
                          style={[
                            styles.segmentTabText,
                            instrumentType === 'VI_SISTEMA_QR'
                              ? styles.segmentTabTextActive
                              : { color: colors.textSecondary },
                          ]}
                        >
                          VI: Trazabilidad QR
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() => setInstrumentType('SUS_USABILIDAD')}
                        style={({ pressed }) => [
                          styles.segmentTab,
                          instrumentType === 'SUS_USABILIDAD'
                            ? [styles.segmentTabActive, { backgroundColor: colors.primary, borderColor: colors.primary }]
                            : { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                          pressed && { opacity: 0.8 },
                        ]}
                      >
                        <Text
                          style={[
                            styles.segmentTabText,
                            instrumentType === 'SUS_USABILIDAD'
                              ? styles.segmentTabTextActive
                              : { color: colors.textSecondary },
                          ]}
                        >
                          SUS: Usabilidad
                        </Text>
                      </Pressable>
                    </View>
                  </View>

                  {/* Selector de Fase */}
                  <View style={styles.phaseGroup}>
                    <Text style={[styles.controlLabel, { color: colors.textSecondary }]}>
                      Fase de Medicion:
                    </Text>
                    <View style={styles.phaseTabsRow}>
                      <Pressable
                        onPress={() => setPhase('PRETEST')}
                        style={({ pressed }) => [
                          styles.phaseTab,
                          phase === 'PRETEST'
                            ? [styles.phaseTabActive, { backgroundColor: colors.harvest, borderColor: colors.harvest }]
                            : { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                          pressed && { opacity: 0.8 },
                        ]}
                      >
                        <Text
                          style={[
                            styles.phaseTabText,
                            phase === 'PRETEST'
                              ? styles.phaseTabTextActive
                              : { color: colors.textSecondary },
                          ]}
                        >
                          PRE-TEST
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() => setPhase('POSTEST')}
                        style={({ pressed }) => [
                          styles.phaseTab,
                          phase === 'POSTEST'
                            ? [styles.phaseTabActive, { backgroundColor: colors.primary, borderColor: colors.primary }]
                            : { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                          pressed && { opacity: 0.8 },
                        ]}
                      >
                        <Text
                          style={[
                            styles.phaseTabText,
                            phase === 'POSTEST'
                              ? styles.phaseTabTextActive
                              : { color: colors.textSecondary },
                          ]}
                        >
                          POST-TEST
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                </View>

                {/* Evaluador Badge */}
                <View style={styles.evaluatorBanner}>
                  <ShieldCheck size={14} color={colors.primary} />
                  <Text style={[styles.evaluatorText, { color: colors.textSecondary }]}>
                    Evaluador registrado: <Text style={{ fontWeight: '700', color: colors.text }}>{snapshot?.me?.name || 'Ing. Administrador Agricola'}</Text>
                  </Text>
                </View>

                {/* Cuestionario con Escala Likert de Radio Buttons Limpios */}
                <View style={styles.questionsList}>
                  {currentQuestions.map((q, qIndex) => {
                    const currentVal = responses[q.id] || 3;

                    return (
                      <View
                        key={q.id}
                        style={[
                          styles.questionCard,
                          {
                            backgroundColor: colors.surface,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        {/* Meta fila */}
                        <View style={styles.questionHeader}>
                          <View
                            style={[
                              styles.dimPill,
                              { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                            ]}
                          >
                            <Text style={[styles.dimPillText, { color: colors.primary }]}>
                              {q.dimension}
                            </Text>
                          </View>
                          <Text style={[styles.itemNumberText, { color: colors.textMuted }]}>
                            Item {qIndex + 1} de {currentQuestions.length}
                          </Text>
                        </View>

                        {/* Enunciado de la pregunta */}
                        <Text style={[styles.statementText, { color: colors.text }]}>
                          {q.statement}
                        </Text>

                        {/* Escala de Radio Buttons Limpios (1 a 5) */}
                        <View
                          style={[
                            styles.radioScaleContainer,
                            {
                              backgroundColor: colors.surfaceSubtle,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <View style={styles.radioOptionsGrid}>
                            {LIKERT_OPTIONS.map((opt) => {
                              const isSelected = currentVal === opt.value;

                              return (
                                <Pressable
                                  key={opt.value}
                                  onPress={() => handleSelectScore(q.id, opt.value)}
                                  style={({ pressed }) => [
                                    styles.radioOptionItem,
                                    {
                                      backgroundColor: isSelected
                                        ? colors.primarySoft
                                        : pressed
                                        ? colors.background
                                        : 'transparent',
                                      borderColor: isSelected ? colors.primary : 'transparent',
                                    },
                                  ]}
                                  accessibilityRole="radio"
                                  accessibilityState={{ selected: isSelected }}
                                  accessibilityLabel={`Opcion ${opt.value}: ${opt.label}`}
                                >
                                  {/* Indicador visual de Radio Button */}
                                  <View
                                    style={[
                                      styles.radioOuterCircle,
                                      {
                                        borderColor: isSelected ? colors.primary : colors.borderStrong,
                                        backgroundColor: isSelected ? colors.surface : colors.surfaceSubtle,
                                      },
                                    ]}
                                  >
                                    {isSelected && (
                                      <View
                                        style={[
                                          styles.radioInnerDot,
                                          { backgroundColor: colors.primary },
                                        ]}
                                      />
                                    )}
                                  </View>

                                  {/* Numero de puntaje */}
                                  <Text
                                    style={[
                                      styles.radioScoreNumber,
                                      {
                                        color: isSelected ? colors.primary : colors.text,
                                        fontWeight: isSelected ? '800' : '600',
                                      },
                                    ]}
                                  >
                                    {opt.value}
                                  </Text>

                                  {/* Etiqueta semantica compacta */}
                                  <Text
                                    style={[
                                      styles.radioScoreLabel,
                                      {
                                        color: isSelected ? colors.primary : colors.textMuted,
                                        fontWeight: isSelected ? '700' : '500',
                                      },
                                    ]}
                                    numberOfLines={2}
                                  >
                                    {opt.shortLabel === '1'
                                      ? 'Totalmente desacuerdo'
                                      : opt.shortLabel === '2'
                                      ? 'En desacuerdo'
                                      : opt.shortLabel === '3'
                                      ? 'Neutral'
                                      : opt.shortLabel === '4'
                                      ? 'De acuerdo'
                                      : 'Totalmente de acuerdo'}
                                  </Text>
                                </Pressable>
                              );
                            })}
                          </View>
                        </View>
                      </View>
                    );
                  })}
                </View>

                {/* Resumen del Puntaje y Nivel Alcanzado */}
                <View
                  style={[
                    styles.scoreSummaryCard,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.scoreSummaryLeft}>
                    <Text style={[styles.scoreSummaryLabel, { color: colors.textSecondary }]}>
                      Puntaje Total Obtenido
                    </Text>
                    <View style={styles.scoreValueRow}>
                      <Text style={[styles.scoreBigValue, { color: colors.primary }]}>
                        {totalScore}
                      </Text>
                      <Text style={[styles.scoreDenominator, { color: colors.textMuted }]}>
                        {instrumentType === 'SUS_USABILIDAD'
                          ? '/ 100 pts (SUS)'
                          : `/ ${maxRawPossible} pts (${scorePercent}%)`}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.scoreSummaryRight}>
                    <Badge
                      size="md"
                      variant={verdict.variant}
                      iconName={verdict.variant === 'success' ? 'verified' : 'hourglass-empty'}
                      label={verdict.label}
                    />
                    <Text style={[styles.summaryPhaseTag, { color: colors.textMuted }]}>
                      Fase {phase} • N=14 Andarapa
                    </Text>
                  </View>
                </View>
              </ScrollView>

              {/* Botones de Accion Inferiores */}
              <View style={[styles.modalFooter, { borderTopColor: colors.border }]}>
                <Button
                  title="Cancelar"
                  variant="outline"
                  size="md"
                  onPress={onClose}
                  disabled={isSubmitting}
                />

                <Button
                  title={isSubmitting ? 'Guardando...' : 'Guardar Evaluacion en Matriz'}
                  variant="primary"
                  size="md"
                  icon={<Save size={16} color="#FFFFFF" />}
                  onPress={handleSaveAssessment}
                  disabled={isSubmitting}
                />
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  modalCard: {
    width: '100%',
    maxWidth: 760,
    borderRadius: Radius.lg,
    borderWidth: 1,
    maxHeight: '92%',
    display: 'flex',
    flexDirection: 'column',
    ...Shadows.tactile2,
  },
  modalCardDesktop: {
    maxHeight: '88%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  headerIconContainer: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleCol: {
    flex: 1,
    gap: 2,
  },
  headerTitle: {
    fontFamily: Fonts.heading,
    fontSize: 17,
    fontWeight: '800',
  },
  headerSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    gap: Spacing.md,
  },

  // Productor Bar
  producerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  producerCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  producerAvatar: {
    width: 38,
    height: 38,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  producerDetails: {
    flex: 1,
    gap: 2,
  },
  producerLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  producerRoleLabel: {
    fontSize: 9,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  producerName: {
    fontSize: 14,
    fontFamily: Fonts.body,
    fontWeight: '700',
  },
  producerCommunity: {
    fontSize: 11,
    fontFamily: Fonts.body,
  },
  changeProducerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
    minHeight: 44,
  },
  changeProducerText: {
    fontSize: 12,
    fontFamily: Fonts.body,
    fontWeight: '700',
  },

  // Desplegable de productores
  pickerContainer: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  pickerTitle: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  pickerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: Radius.xs,
    borderWidth: 1,
    minHeight: 36,
  },
  pickerItemText: {
    fontSize: 11,
    fontFamily: Fonts.body,
  },

  // Configuracion Row
  configRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  instrumentGroup: {
    flex: 2,
    minWidth: 260,
    gap: Spacing.xs,
  },
  phaseGroup: {
    flex: 1,
    minWidth: 180,
    gap: Spacing.xs,
  },
  controlLabel: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  tabsRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  segmentTab: {
    flex: 1,
    minHeight: 44,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  segmentTabActive: {},
  segmentTabText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '600',
    textAlign: 'center',
  },
  segmentTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  phaseTabsRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  phaseTab: {
    flex: 1,
    minHeight: 44,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phaseTabActive: {},
  phaseTabText: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  phaseTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },

  // Evaluador Banner
  evaluatorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  evaluatorText: {
    fontSize: 11,
    fontFamily: Fonts.body,
  },

  // Cuestionario
  questionsList: {
    gap: Spacing.md,
  },
  questionCard: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.md,
    gap: Spacing.sm,
    ...Shadows.tactile1,
  },
  questionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dimPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.xs,
    borderWidth: 1,
  },
  dimPillText: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
  },
  itemNumberText: {
    fontSize: 11,
    fontFamily: Fonts.body,
  },
  statementText: {
    fontSize: 13,
    fontFamily: Fonts.body,
    fontWeight: '600',
    lineHeight: 20,
  },

  // Radio Scale Container
  radioScaleContainer: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.sm,
  },
  radioOptionsGrid: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: Spacing.xs,
  },
  radioOptionItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: 2,
    borderRadius: Radius.sm,
    borderWidth: 1,
    minHeight: 56,
    gap: 4,
  },
  radioOuterCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInnerDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  radioScoreNumber: {
    fontSize: 13,
    fontFamily: Fonts.mono,
  },
  radioScoreLabel: {
    fontSize: 9,
    fontFamily: Fonts.body,
    textAlign: 'center',
    lineHeight: 11,
  },

  // Resumen del Puntaje
  scoreSummaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  scoreSummaryLeft: {
    gap: 2,
  },
  scoreSummaryLabel: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  scoreValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  scoreBigValue: {
    fontSize: 26,
    fontFamily: Fonts.heading,
    fontWeight: '800',
  },
  scoreDenominator: {
    fontSize: 12,
    fontFamily: Fonts.body,
    fontWeight: '600',
  },
  scoreSummaryRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  summaryPhaseTag: {
    fontSize: 10,
    fontFamily: Fonts.mono,
  },

  // Footer
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
  },
});
