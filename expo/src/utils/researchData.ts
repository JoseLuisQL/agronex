// expo/src/utils/researchData.ts
// Módulo de Investigación Científica: evaluaciones reales Pretest/Postest y SUS
// Tesis Andarapa. RN-14: los datos faltantes no se convierten en respuestas.
// Andean Botanical Precision: Cero emojis. Cero em-dashes. Tipado estricto.

import type { Producer, ResearchAssessment } from '../../../packages/contracts/src';
import { computePairedT, pairedTVerdict, type PairedTResult } from './statistics';

export interface ResearchRow {
  id: number;
  producerId: string;
  name: string;
  community: string;
  dni: string;
  viPre: number | null;
  viPost: number | null;
  deltaVi: number | null;
  vdPre: number | null;
  vdPost: number | null;
  deltaVd: number | null;
  sus: number | null;
  isCustomEvaluated: boolean;
  completedInstruments: number;
  totalInstruments: number;
}

export interface ResearchStatsSummary {
  n: number;
  viPairCount: number;
  vdPairCount: number;
  susCount: number;
  avgViPre: number | null;
  avgViPost: number | null;
  avgVdPre: number | null;
  avgVdPost: number | null;
  avgSus: number | null;
  viTest: PairedTResult | null;
  vdTest: PairedTResult | null;
  viVerdict: 'SIGNIFICANT' | 'NOT_SIGNIFICANT' | 'INSUFFICIENT';
  vdVerdict: 'SIGNIFICANT' | 'NOT_SIGNIFICANT' | 'INSUFFICIENT';
  cohenDVi: number;
  cohenDVd: number;
}

export interface LikertOption {
  value: number;
  label: string;
  shortLabel: string;
  description: string;
}

export const LIKERT_OPTIONS: LikertOption[] = [
  {
    value: 1,
    label: 'Totalmente en desacuerdo',
    shortLabel: '1',
    description: 'Nivel deficiente o muy bajo',
  },
  {
    value: 2,
    label: 'En desacuerdo',
    shortLabel: '2',
    description: 'Nivel bajo con carencias',
  },
  {
    value: 3,
    label: 'Neutral',
    shortLabel: '3',
    description: 'Nivel regular o intermedio',
  },
  {
    value: 4,
    label: 'De acuerdo',
    shortLabel: '4',
    description: 'Nivel favorable o bueno',
  },
  {
    value: 5,
    label: 'Totalmente de acuerdo',
    shortLabel: '5',
    description: 'Nivel óptimo o excelente',
  },
];

function round1(value: number): number {
  return Number(value.toFixed(1));
}

function averageNullable(values: Array<number | null>): number | null {
  const present = values.filter((value): value is number => typeof value === 'number');
  if (present.length === 0) return null;
  return round1(present.reduce((acc, value) => acc + value, 0) / present.length);
}

function deltaNullable(post: number | null, pre: number | null): number | null {
  if (post === null || pre === null) return null;
  return round1(post - pre);
}

function newestFirst(a: ResearchAssessment, b: ResearchAssessment): number {
  return Date.parse(b.evaluatedAt) - Date.parse(a.evaluatedAt);
}

/**
 * Construye la matriz de investigación únicamente con productores reales del Snapshot
 * y puntajes efectivamente registrados. No existe matriz canónica ni puntaje de relleno:
 * una celda sin evaluación permanece como null para preservar RN-14.
 */
export function buildResearchMatrix(
  producersList?: Producer[] | null,
  assessmentsList?: ResearchAssessment[] | null
): ResearchRow[] {
  const effectiveProducers = producersList || [];
  const assessments = assessmentsList || [];

  return effectiveProducers.map((producer, index) => {
    const mine = assessments
      .filter((assessment) => assessment.producerId === producer.id)
      .sort(newestFirst);

    const pickScore = (instrument: ResearchAssessment['instrumentType'], phase: ResearchAssessment['phase']): number | null => {
      const match = mine.find(
        (assessment) => assessment.instrumentType === instrument && assessment.phase === phase
      );
      return match ? Number(match.totalScore) : null;
    };

    const susMatch = mine.find((assessment) => assessment.instrumentType === 'SUS_USABILIDAD');

    const viPre = pickScore('VI_SISTEMA_QR', 'PRETEST');
    const viPost = pickScore('VI_SISTEMA_QR', 'POSTEST');
    const vdPre = pickScore('VD_GESTION_AGRICOLA', 'PRETEST');
    const vdPost = pickScore('VD_GESTION_AGRICOLA', 'POSTEST');
    const sus = susMatch ? Number(susMatch.totalScore) : null;

    const completedInstruments = [viPre, viPost, vdPre, vdPost, sus].filter(
      (value) => value !== null
    ).length;

    return {
      id: index + 1,
      producerId: producer.id,
      name: producer.fullName,
      community: producer.community || 'Andarapa',
      dni: producer.dni,
      viPre,
      viPost,
      deltaVi: deltaNullable(viPost, viPre),
      vdPre,
      vdPost,
      deltaVd: deltaNullable(vdPost, vdPre),
      sus,
      isCustomEvaluated: mine.length > 0,
      completedInstruments,
      totalInstruments: 5,
    };
  });
}

function completePairs(
  rows: ResearchRow[],
  preKey: 'viPre' | 'vdPre',
  postKey: 'viPost' | 'vdPost'
): { pre: number; post: number }[] {
  return rows
    .filter((row) => row[preKey] !== null && row[postKey] !== null)
    .map((row) => ({ pre: row[preKey] as number, post: row[postKey] as number }));
}

function calcCohenD(pairs: { pre: number; post: number }[], test: PairedTResult | null): number {
  if (!test || test.n < 2) return 0;
  const diffs = pairs.map((pair) => pair.post - pair.pre);
  const variance = diffs.reduce((acc, diff) => acc + (diff - test.meanDiff) ** 2, 0) / (test.n - 1);
  const sd = Math.sqrt(variance);
  return sd > 0 ? round1(test.meanDiff / sd) : 0;
}

/**
 * Calcula estadísticos descriptivos e inferenciales sin imputar valores perdidos.
 * Las pruebas t usan solo pares Pretest/Postest completos.
 */
export function calculateResearchStats(rows: ResearchRow[]): ResearchStatsSummary {
  const viPairs = completePairs(rows, 'viPre', 'viPost');
  const vdPairs = completePairs(rows, 'vdPre', 'vdPost');
  const viTest = computePairedT(viPairs);
  const vdTest = computePairedT(vdPairs);

  return {
    n: rows.length,
    viPairCount: viPairs.length,
    vdPairCount: vdPairs.length,
    susCount: rows.filter((row) => row.sus !== null).length,
    // Las medias comparativas usan los mismos pares completos de la prueba t.
    avgViPre: averageNullable(viPairs.map((pair) => pair.pre)),
    avgViPost: averageNullable(viPairs.map((pair) => pair.post)),
    avgVdPre: averageNullable(vdPairs.map((pair) => pair.pre)),
    avgVdPost: averageNullable(vdPairs.map((pair) => pair.post)),
    avgSus: averageNullable(rows.map((row) => row.sus)),
    viTest,
    vdTest,
    viVerdict: pairedTVerdict(viTest),
    vdVerdict: pairedTVerdict(vdTest),
    cohenDVi: calcCohenD(viPairs, viTest),
    cohenDVd: calcCohenD(vdPairs, vdTest),
  };
}

/**
 * Determina el nivel cualitativo de la escala SUS (Bangor et al., 2009).
 */
export function getSusRating(score: number | null): {
  grade: string;
  adjective: string;
  isAcceptable: boolean;
} {
  if (score === null) return { grade: 'S/D', adjective: 'Sin datos', isAcceptable: false };
  if (score >= 85) return { grade: 'A+', adjective: 'Excelente', isAcceptable: true };
  if (score >= 80.3) return { grade: 'A', adjective: 'Excelente', isAcceptable: true };
  if (score >= 74) return { grade: 'B', adjective: 'Bueno', isAcceptable: true };
  if (score >= 68) return { grade: 'C', adjective: 'Aceptable', isAcceptable: true };
  if (score >= 51) return { grade: 'D', adjective: 'Marginal', isAcceptable: false };
  return { grade: 'F', adjective: 'No aceptable', isAcceptable: false };
}
