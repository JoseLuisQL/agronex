// expo/src/components/modals/AssessmentModal.tsx
// Modal Minimalista de Evaluación Científica Cuantitativa SPSS (Pretest / Posttest)
// Andean Botanical Precision - Cero emojis - Cero em-dashes - Iconografía vectorial Lucide

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  Platform,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Fonts } from '../../theme/tokens';
import {
  FormModal,
  FormRow,
  SegmentedControl,
  Select,
  Badge,
  CalligraphRNText as Text,
} from '../ui';
import { useApp } from '../../context/AppProvider';
import { useToast } from '../../context/ToastContext';
import { LIKERT_OPTIONS } from '../../utils/researchData';
import type { ClientAction, Producer } from '../../../../packages/contracts/src';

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
    dimension: 'COSTOS-01',
    statement: 'Control sistemático de costos de fertilización y jornales.',
  },
  {
    id: 'q2',
    dimension: 'BROMATO-02',
    statement: 'Medición de materia seca (>=21.5%) para reducir descartes en cosecha.',
  },
  {
    id: 'q3',
    dimension: 'INOCUIDAD-03',
    statement: 'Cumplimiento de normativas BPA SENASA con registro offline.',
  },
  {
    id: 'q4',
    dimension: 'COMERCIO-04',
    statement: 'Mejora en negociación y precio por kilo con certificación trazable.',
  },
  {
    id: 'q5',
    dimension: 'DECISION-05',
    statement: 'Agilidad en decisiones agronómicas mediante ficha técnica de lote.',
  },
];

const QUESTIONS_VI: QuestionItem[] = [
  {
    id: 'q1',
    dimension: 'ACCESO-01',
    statement: 'Visualización en tiempo real del historial de inocuidad vía QR.',
  },
  {
    id: 'q2',
    dimension: 'AUDITORIA-02',
    statement: 'Transparencia demostrable en auditorías fitosanitarias oficiales.',
  },
  {
    id: 'q3',
    dimension: 'INTEGRIDAD-03',
    statement: 'Inmutabilidad del código de lote frente a alteraciones posteriores.',
  },
  {
    id: 'q4',
    dimension: 'ORIGEN-04',
    statement: 'Valoración del origen andino y altitud del fruto en destino.',
  },
  {
    id: 'q5',
    dimension: 'PORTAL-05',
    statement: 'Rapidez y legibilidad del portal público en móvil y escritorio.',
  },
];

const QUESTIONS_SUS: QuestionItem[] = [
  {
    id: 'q1',
    dimension: 'FACILIDAD-01',
    statement: 'Facilidad de uso de AGRONEX durante la jornada en campo.',
  },
  {
    id: 'q2',
    dimension: 'ESTRUCTURA-02',
    statement: 'Funciones del cuaderno claras y sin complejidad innecesaria.',
  },
  {
    id: 'q3',
    dimension: 'OFFLINE-03',
    statement: 'Seguridad al registrar labores sin conexión celular a internet.',
  },
  {
    id: 'q4',
    dimension: 'APRENDIZAJE-04',
    statement: 'Rápida curva de aprendizaje para productores de la sede.',
  },
  {
    id: 'q5',
    dimension: 'COHESION-05',
    statement: 'Integración fluida entre registro, trazabilidad y sincronización.',
  },
];

const LIKERT_LABEL_MAP: Record<number, string> = {
  1: 'Desacuerdo total',
  2: 'En desacuerdo',
  3: 'Neutral',
  4: 'De acuerdo',
  5: 'Total acuerdo',
};

export function AssessmentModal({
  visible,
  onClose,
  defaultProducerId,
  defaultInstrument = 'VD_GESTION_AGRICOLA',
  defaultPhase = 'PRETEST',
}: AssessmentModalProps) {
  const { colors } = useTheme();
  const { snapshot, dispatch } = useApp();
  const toast = useToast();

  const producers: Producer[] = useMemo(() => {
    return (snapshot?.producers || []).filter((producer) => producer.status === 'ACTIVO');
  }, [snapshot?.producers]);

  const [selectedProducerId, setSelectedProducerId] = useState<string>(
    defaultProducerId || producers[0]?.id || ''
  );

  const [instrumentType, setInstrumentType] = useState<
    'VD_GESTION_AGRICOLA' | 'VI_SISTEMA_QR' | 'SUS_USABILIDAD'
  >(defaultInstrument);

  const [phase, setPhase] = useState<'PRETEST' | 'POSTEST'>(defaultPhase);

  const [responses, setResponses] = useState<Record<string, number>>({});

  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      const defaultIsSelectable = Boolean(
        defaultProducerId && producers.some((producer) => producer.id === defaultProducerId)
      );
      const currentIsSelectable = producers.some((producer) => producer.id === selectedProducerId);
      const targetProdId = defaultIsSelectable
        ? defaultProducerId || ''
        : defaultProducerId
        ? ''
        : currentIsSelectable
        ? selectedProducerId
        : producers[0]?.id || '';
      setSelectedProducerId(targetProdId);
      setInstrumentType(defaultInstrument);
      setPhase(defaultPhase);

      const existing = snapshot?.assessments?.find(
        (a) =>
          a.producerId === targetProdId &&
          a.instrumentType === defaultInstrument &&
          a.phase === defaultPhase
      );

      if (existing && existing.responses) {
        setResponses(existing.responses);
      } else {
        setResponses({});
      }
    }
  }, [visible, defaultProducerId, defaultInstrument, defaultPhase]);

  useEffect(() => {
    if (!visible) return;
    const existing = snapshot?.assessments?.find(
      (a) =>
        a.producerId === selectedProducerId &&
        a.instrumentType === instrumentType &&
        a.phase === phase
    );
    if (existing && existing.responses) {
      setResponses(existing.responses);
    } else {
      setResponses({});
    }
  }, [selectedProducerId, instrumentType, phase]);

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

  const answeredCount = currentQuestions.filter((question) => {
    const value = responses[question.id];
    return typeof value === 'number' && value >= 1 && value <= 5;
  }).length;
  const isComplete = answeredCount === currentQuestions.length;
  const rawSum = currentQuestions.reduce((sum, question) => sum + (responses[question.id] || 0), 0);
  const maxRawPossible = currentQuestions.length * 5;

  const totalScore = useMemo(() => {
    if (!isComplete) return null;
    if (instrumentType === 'SUS_USABILIDAD') {
      return Number(((rawSum / maxRawPossible) * 100).toFixed(1));
    }
    return rawSum;
  }, [instrumentType, rawSum, maxRawPossible, isComplete]);

  const scorePercent = isComplete ? Math.round((rawSum / maxRawPossible) * 100) : 0;

  const producerSelectOptions = useMemo(
    () =>
      producers.map((p, idx) => ({
        value: p.id,
        label: `${idx + 1}. ${p.fullName}`,
        subtitle: `DNI ${p.dni} · ${p.community}`,
        iconName: 'user' as const,
      })),
    [producers]
  );

  const getScoreVerdict = () => {
    if (!isComplete || totalScore === null) {
      return { label: `${answeredCount}/${currentQuestions.length} ítems`, variant: 'neutral' as const };
    }
    if (instrumentType === 'SUS_USABILIDAD') {
      if (totalScore >= 80) return { label: 'Grado A', variant: 'success' as const };
      if (totalScore >= 68) return { label: 'Grado C', variant: 'neutral' as const };
      return { label: 'Grado F', variant: 'warning' as const };
    }
    if (scorePercent >= 80) return { label: 'Alto', variant: 'success' as const };
    if (scorePercent >= 60) return { label: 'Medio', variant: 'neutral' as const };
    return { label: 'Bajo', variant: 'warning' as const };
  };

  const handleSaveAssessment = async () => {
    if (isSubmitting) return;
    const selectedProducer = producers.find((producer) => producer.id === selectedProducerId);
    if (!selectedProducerId || !selectedProducer) {
      toast.error('Productor requerido', 'Seleccione un productor activo elegible para evaluación.');
      return;
    }
    if (!isComplete || totalScore === null) {
      toast.error('Instrumento incompleto', 'Responde los 5 ítems antes de guardar.');
      return;
    }
    if (!snapshot?.me?.id) {
      toast.error('Sesión inválida', 'No fue posible identificar al evaluador.');
      return;
    }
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
          evaluatedBy: snapshot.me.id,
        },
      };

      await dispatch(action);

      const instrumentName =
        instrumentType === 'VD_GESTION_AGRICOLA'
          ? 'VD: Gestión Agrícola'
          : instrumentType === 'VI_SISTEMA_QR'
          ? 'VI: Sistema QR'
          : 'SUS: Usabilidad';

      toast.success(
        'Evaluación Registrada',
        `${instrumentName} (${phase}) guardado (${totalScore} pts).`
      );
      onClose();
    } catch {
      toast.error('Error al Guardar', 'No fue posible persistir la evaluación.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const verdict = getScoreVerdict();

  return (
    <FormModal
      visible={visible}
      onClose={onClose}
      title="Instrumento Científico"
      subtitle="Escala Likert (1 a 5) · Sin respuestas prellenadas"
      iconName="flask"
      size="md"
      loading={isSubmitting}
      submitLabel={isSubmitting ? 'Guardando...' : 'Guardar Evaluación'}
      submitIconName="clipboard_check"
      onSubmit={handleSaveAssessment}
    >
      <View style={styles.formWrapper}>
        {/* 1. Productor Evaluado */}
        <Select
          label="Productor Evaluado"
          required
          value={selectedProducerId}
          onChange={setSelectedProducerId}
          options={producerSelectOptions}
          searchable
          searchPlaceholder="Buscar por nombre, DNI o comunidad..."
          accessibilityLabel="Cambiar productor de la muestra"
        />

        {/* 2. Instrumento y Fase en 2 Columnas */}
        <FormRow columns={2} forceRowOnMobile gap="sm">
          <SegmentedControl
            label="Instrumento"
            value={instrumentType}
            onChange={setInstrumentType}
            options={[
              { value: 'VD_GESTION_AGRICOLA', label: 'VD' },
              { value: 'VI_SISTEMA_QR', label: 'VI QR' },
              { value: 'SUS_USABILIDAD', label: 'SUS' },
            ]}
          />

          <SegmentedControl
            label="Fase"
            value={phase}
            onChange={setPhase}
            options={[
              { value: 'PRETEST', label: 'Pre-Test' },
              { value: 'POSTEST', label: 'Post-Test' },
            ]}
          />
        </FormRow>

        {/* 3. Matriz Compacta de 5 Ítems Likert */}
        <View
          style={[
            styles.matrixContainer,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          {/* Barra superior de leyenda y puntaje en vivo */}
          <View
            style={[
              styles.matrixHeaderBar,
              {
                backgroundColor: colors.surfaceSubtle,
                borderBottomColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.scaleLegendText, { color: colors.textSecondary }]}>
              1: Desacuerdo · 3: Neutral · 5: Acuerdo
            </Text>

            <View style={styles.liveScoreRight}>
              <Text style={[styles.liveScoreValue, { color: colors.primary }]}>
                {totalScore === null ? '--' : totalScore}
                <Text style={[styles.liveScoreMax, { color: colors.textMuted }]}>
                  {instrumentType === 'SUS_USABILIDAD'
                    ? '/100'
                    : `/${maxRawPossible} (${scorePercent}%)`}
                </Text>
              </Text>
              <Badge
                size="sm"
                variant={verdict.variant}
                label={verdict.label}
              />
            </View>
          </View>

          {/* Filas de Preguntas */}
          {currentQuestions.map((q, qIndex) => {
            const currentVal = responses[q.id] ?? null;
            const currentLabel = currentVal === null ? 'Sin respuesta' : LIKERT_LABEL_MAP[currentVal] || 'Sin respuesta';
            const isLast = qIndex === currentQuestions.length - 1;

            return (
              <View
                key={q.id}
                style={[
                  styles.questionRow,
                  !isLast && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: colors.border,
                  },
                ]}
              >
                <View style={styles.questionTextCol}>
                  <View style={styles.questionMetaRow}>
                    <Text style={[styles.itemNumberBadge, { color: colors.primary }]}>
                      #{qIndex + 1}
                    </Text>
                    <Text style={[styles.dimPillText, { color: colors.textMuted }]}>
                      {q.dimension}
                    </Text>
                    <Text style={[styles.selectedLabelPill, { color: colors.textSecondary }]}>
                      · {currentLabel}
                    </Text>
                  </View>
                  <Text
                    style={[styles.statementText, { color: colors.text }]}
                    numberOfLines={2}
                  >
                    {q.statement}
                  </Text>
                </View>

                <View style={styles.radioOptionsRow}>
                  {LIKERT_OPTIONS.map((opt) => {
                    const isSelected = currentVal === opt.value;

                    return (
                      <Pressable
                        key={opt.value}
                        onPress={() => handleSelectScore(q.id, opt.value)}
                        hitSlop={6}
                        style={({ pressed }) => [
                          styles.radioOptionBtn,
                          {
                            backgroundColor: isSelected
                              ? colors.primary
                              : pressed
                              ? colors.primarySoft
                              : colors.surfaceSubtle,
                            borderColor: isSelected ? colors.primary : colors.border,
                          },
                        ]}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: isSelected }}
                        accessibilityLabel={`Opción ${opt.value}: ${opt.label}`}
                      >
                        <Text
                          style={[
                            styles.radioScoreNumber,
                            {
                              color: isSelected ? colors.onPrimary : colors.text,
                              fontWeight: isSelected ? '800' : '600',
                            },
                          ]}
                        >
                          {opt.value}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            );
          })}
        </View>
      </View>
    </FormModal>
  );
}

const styles = StyleSheet.create({
  formWrapper: {
    gap: 10,
  },
  matrixContainer: {
    borderWidth: 1,
    borderRadius: Radius.sm,
    overflow: 'hidden',
  },
  matrixHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderBottomWidth: 1,
    gap: 8,
    flexWrap: 'wrap',
  },
  scaleLegendText: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '600',
  },
  liveScoreRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveScoreValue: {
    fontSize: 13,
    fontFamily: Fonts.mono,
    fontWeight: '800',
  },
  liveScoreMax: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '600',
  },
  questionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 10,
    flexWrap: 'wrap',
  },
  questionTextCol: {
    flex: 1,
    minWidth: 180,
    gap: 2,
  },
  questionMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  itemNumberBadge: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
  },
  dimPillText: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  selectedLabelPill: {
    fontSize: 10,
    fontFamily: Fonts.body,
  },
  statementText: {
    fontSize: 12,
    fontFamily: Fonts.body,
    fontWeight: '500',
    lineHeight: 16,
  },
  radioOptionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  radioOptionBtn: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.xs,
    borderWidth: 1,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  radioScoreNumber: {
    fontSize: 12,
    fontFamily: Fonts.mono,
  },
});
