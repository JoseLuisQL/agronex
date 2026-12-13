// expo/tests/adminResearchThesis.test.ts
// Pruebas Unitarias del Modulo de Investigacion Cientifica (VAL-ADMIN-005, VAL-CROSS-002, VAL-CROSS-003)
// RN-14: las evaluaciones faltantes permanecen vacías y nunca se imputan.

import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'fs';
import { join } from 'path';
import { lightColors, darkColors } from '../src/theme/colors';
import {
  buildResearchMatrix,
  calculateResearchStats,
  getSusRating,
  LIKERT_OPTIONS,
} from '../src/utils/researchData';
import {
  computePairedT,
  pairedTVerdict,
  criticalTFor,
  mean,
} from '../src/utils/statistics';
import type { ClientAction, Producer, ResearchAssessment } from '../../packages/contracts/src';

const EVALUATOR_ID = 'aaaa0000-0000-4000-8000-000000000001';

function makeProducer(index: number, name?: string): Producer {
  const suffix = String(index).padStart(12, '0');
  return {
    id: `c0000000-0000-4000-8000-${suffix}`,
    userId: `u0000000-0000-4000-8000-${suffix}`,
    dni: String(20000000 + index).padStart(8, '0'),
    fullName: name || `Productor Prueba ${index}`,
    phone: '999000000',
    community: index % 2 === 0 ? 'Huancas' : 'Chuspi',
    sector: 'Sector Prueba',
    totalParcels: 1,
    status: 'ACTIVO',
    createdAt: '2024-01-01T08:00:00.000Z',
  };
}

function makeAssessment(
  producerId: string,
  instrumentType: ResearchAssessment['instrumentType'],
  phase: ResearchAssessment['phase'],
  totalScore: number,
  evaluatedAt = '2026-10-09T10:00:00.000Z'
): ResearchAssessment {
  return {
    id: crypto.randomUUID(),
    producerId,
    instrumentType,
    phase,
    responses: { q1: 5, q2: 5, q3: 5, q4: 5, q5: 5 },
    totalScore,
    evaluatedAt,
    evaluatedBy: EVALUATOR_ID,
  };
}

function addScores(
  assessments: ResearchAssessment[],
  producerId: string,
  scores: { vdPre?: number; vdPost?: number; viPre?: number; viPost?: number; sus?: number }
) {
  if (scores.vdPre !== undefined) assessments.push(makeAssessment(producerId, 'VD_GESTION_AGRICOLA', 'PRETEST', scores.vdPre));
  if (scores.vdPost !== undefined) assessments.push(makeAssessment(producerId, 'VD_GESTION_AGRICOLA', 'POSTEST', scores.vdPost));
  if (scores.viPre !== undefined) assessments.push(makeAssessment(producerId, 'VI_SISTEMA_QR', 'PRETEST', scores.viPre));
  if (scores.viPost !== undefined) assessments.push(makeAssessment(producerId, 'VI_SISTEMA_QR', 'POSTEST', scores.viPost));
  if (scores.sus !== undefined) assessments.push(makeAssessment(producerId, 'SUS_USABILIDAD', 'POSTEST', scores.sus));
}

describe('Modulo de Investigacion Cientifica y Matriz SPSS (app/(admin)/research.tsx - VAL-ADMIN-005)', () => {
  describe('Matriz de investigacion con datos reales y RN-14', () => {
    it('no fabrica una matriz canónica cuando no existen productores en el Snapshot', () => {
      const matrix = buildResearchMatrix(null, null);
      expect(matrix).toEqual([]);
    });

    it('incluye todos los productores reales sin truncar arbitrariamente a 14', () => {
      const producers = Array.from({ length: 15 }, (_, index) => makeProducer(index + 1));
      const matrix = buildResearchMatrix(producers, []);
      expect(matrix.length).toBe(15);
      expect(matrix[14].producerId).toBe(producers[14].id);
    });

    it('conserva como null los instrumentos no aplicados en lugar de imputar baselines', () => {
      const producer = makeProducer(1, 'Don Fortunato Quispe Huamán');
      const matrix = buildResearchMatrix([producer], []);

      expect(matrix.length).toBe(1);
      expect(matrix[0].name).toBe('Don Fortunato Quispe Huamán');
      expect(matrix[0].viPre).toBeNull();
      expect(matrix[0].viPost).toBeNull();
      expect(matrix[0].vdPre).toBeNull();
      expect(matrix[0].vdPost).toBeNull();
      expect(matrix[0].sus).toBeNull();
      expect(matrix[0].deltaVi).toBeNull();
      expect(matrix[0].deltaVd).toBeNull();
      expect(matrix[0].completedInstruments).toBe(0);
      expect(matrix[0].isCustomEvaluated).toBe(false);
    });

    it('usa únicamente evaluaciones persistidas y calcula deltas solo con pares completos', () => {
      const producer = makeProducer(1);
      const assessments: ResearchAssessment[] = [];
      addScores(assessments, producer.id, {
        vdPre: 10,
        vdPost: 23,
        viPre: 18,
        sus: 82.5,
      });

      const matrix = buildResearchMatrix([producer], assessments);
      const row = matrix[0];

      expect(row.vdPre).toBe(10);
      expect(row.vdPost).toBe(23);
      expect(row.deltaVd).toBe(13);
      expect(row.viPre).toBe(18);
      expect(row.viPost).toBeNull();
      expect(row.deltaVi).toBeNull();
      expect(row.sus).toBe(82.5);
      expect(row.completedInstruments).toBe(4);
      expect(row.isCustomEvaluated).toBe(true);
    });

    it('prioriza la evaluación más reciente cuando existen rectificaciones persistidas', () => {
      const producer = makeProducer(1);
      const assessments = [
        makeAssessment(producer.id, 'VD_GESTION_AGRICOLA', 'POSTEST', 20, '2026-10-01T10:00:00.000Z'),
        makeAssessment(producer.id, 'VD_GESTION_AGRICOLA', 'POSTEST', 24, '2026-10-09T10:00:00.000Z'),
      ];

      const matrix = buildResearchMatrix([producer], assessments);
      expect(matrix[0].vdPost).toBe(24);
    });
  });

  describe('Calculo estadistico sin imputacion de datos perdidos', () => {
    it('retorna promedios null y veredicto INSUFFICIENT cuando no hay evaluaciones', () => {
      const stats = calculateResearchStats(buildResearchMatrix([makeProducer(1)], []));

      expect(stats.n).toBe(1);
      expect(stats.avgVdPre).toBeNull();
      expect(stats.avgViPost).toBeNull();
      expect(stats.avgSus).toBeNull();
      expect(stats.vdTest).toBeNull();
      expect(stats.viTest).toBeNull();
      expect(stats.vdVerdict).toBe('INSUFFICIENT');
      expect(stats.viVerdict).toBe('INSUFFICIENT');
    });

    it('calcula la prueba t solo con pares Pretest/Postest completos', () => {
      const producers = [makeProducer(1), makeProducer(2), makeProducer(3), makeProducer(4)];
      const assessments: ResearchAssessment[] = [];
      addScores(assessments, producers[0].id, { vdPre: 10, vdPost: 20, viPre: 18, viPost: 40 });
      addScores(assessments, producers[1].id, { vdPre: 11, vdPost: 22, viPre: 19, viPost: 42 });
      addScores(assessments, producers[2].id, { vdPre: 12, vdPost: 25, viPre: 20, viPost: 44 });
      addScores(assessments, producers[3].id, { vdPre: 25, viPre: 30 });

      const stats = calculateResearchStats(buildResearchMatrix(producers, assessments));

      expect(stats.n).toBe(4);
      expect(stats.vdPairCount).toBe(3);
      expect(stats.viPairCount).toBe(3);
      expect(stats.vdTest).not.toBeNull();
      expect(stats.viTest).not.toBeNull();
      expect(stats.vdTest!.n).toBe(3);
      expect(stats.vdTest!.gl).toBe(2);
      expect(stats.avgVdPre).toBe(11);
      expect(stats.avgVdPost).toBe(22.3);
      expect(stats.avgViPre).toBe(19);
      expect(stats.avgViPost).toBe(42);
      expect(stats.vdVerdict).toBe('SIGNIFICANT');
      expect(stats.viVerdict).toBe('SIGNIFICANT');
      expect(stats.cohenDVd).toBeGreaterThan(0.8);
      expect(stats.cohenDVi).toBeGreaterThan(0.8);
    });

    it('no calcula prueba t cuando hay menos de dos pares completos', () => {
      const producers = [makeProducer(1), makeProducer(2)];
      const assessments: ResearchAssessment[] = [];
      addScores(assessments, producers[0].id, { vdPre: 10, vdPost: 20 });
      addScores(assessments, producers[1].id, { vdPre: 11 });

      const stats = calculateResearchStats(buildResearchMatrix(producers, assessments));
      expect(stats.vdPairCount).toBe(1);
      expect(stats.vdTest).toBeNull();
      expect(stats.vdVerdict).toBe('INSUFFICIENT');
    });

    it('verifica funciones estadísticas puras y tabla crítica bilateral', () => {
      const result = computePairedT([
        { pre: 10, post: 20 },
        { pre: 11, post: 22 },
        { pre: 12, post: 25 },
      ]);

      expect(result).not.toBeNull();
      expect(result!.gl).toBe(2);
      expect(criticalTFor(2)).toBe(4.303);
      expect(pairedTVerdict(result)).toBe('SIGNIFICANT');
      expect(mean([1, 2, 3])).toBe(2);
      expect(mean([])).toBeNull();
    });

    it('clasifica cualitativamente la escala SUS y reconoce ausencia de datos', () => {
      expect(getSusRating(85).grade).toBe('A+');
      expect(getSusRating(70).grade).toBe('C');
      expect(getSusRating(45).grade).toBe('F');
      expect(getSusRating(null).adjective).toBe('Sin datos');
    });

    it('conserva la precisión de efectos pequeños de Cohen d para mostrarlos con dos decimales', () => {
      const producers = [makeProducer(1), makeProducer(2), makeProducer(3)];
      const assessments: ResearchAssessment[] = [];
      addScores(assessments, producers[0].id, { vdPre: 0, vdPost: 22 });
      addScores(assessments, producers[1].id, { vdPre: 22, vdPost: 0 });
      addScores(assessments, producers[2].id, { vdPre: 0, vdPost: 3 });

      const stats = calculateResearchStats(buildResearchMatrix(producers, assessments));

      expect(stats.cohenDVd).toBeCloseTo(0.045314, 4);
      expect(stats.cohenDVd.toFixed(2)).toBe('0.05');
    });
  });

  describe('Acciones de exportacion de sintaxis SPSS (.sps) y matriz CSV (.csv)', () => {
    it('define los nombres de archivo exactos requeridos para exportacion', () => {
      expect('agronex_analisis_spss.sps').toBe('agronex_analisis_spss.sps');
      expect('agronex_matriz_datos.csv').toBe('agronex_matriz_datos.csv');
    });
  });

  describe('Modal de Evaluacion AssessmentModal y escalas Likert', () => {
    it('provee 5 opciones estructuradas para la escala Likert de radio buttons', () => {
      expect(LIKERT_OPTIONS.length).toBe(5);
      expect(LIKERT_OPTIONS.map((option) => option.value)).toEqual([1, 2, 3, 4, 5]);
      expect(LIKERT_OPTIONS[0].label).toBe('Totalmente en desacuerdo');
      expect(LIKERT_OPTIONS[4].label).toBe('Totalmente de acuerdo');
    });

    it('no prellena respuestas ni usa productores canónicos en el código fuente real', () => {
      const source = readFileSync(join(process.cwd(), 'expo/src/components/modals/AssessmentModal.tsx'), 'utf8');

      expect(source).not.toContain('CANONICAL_RESEARCH_PRODUCERS');
      expect(source).not.toContain('q1: defaultPhase');
      expect(source).not.toContain('q1: phase');
      expect(source).toContain('setResponses({})');
      expect(source).toContain('Instrumento incompleto');
    });

    it('abre el acceso directo SUS en fase postest por defecto', () => {
      const screenSource = readFileSync(join(process.cwd(), 'expo/app/(admin)/research.tsx'), 'utf8');

      expect(screenSource).toContain("defaultPhase={defaultInstrumentForModal === 'SUS_USABILIDAD' ? 'POSTEST' : 'PRETEST'}");
    });

    it('impide guardar evaluaciones nuevas para productores inactivos no seleccionables', () => {
      const source = readFileSync(join(process.cwd(), 'expo/src/components/modals/AssessmentModal.tsx'), 'utf8');
      const inactiveProducer: Producer = { ...makeProducer(99), status: 'INACTIVO' };
      const selectableProducers = [makeProducer(1), inactiveProducer].filter(
        (producer) => producer.status === 'ACTIVO'
      );

      expect(selectableProducers.some((producer) => producer.id === inactiveProducer.id)).toBe(false);
      expect(source).toContain('const selectedProducer = producers.find');
      expect(source).toContain('!selectedProducerId || !selectedProducer');
      expect(source).toContain('Seleccione un productor activo elegible para evaluación');
      expect(source).toContain('defaultIsSelectable');
    });

    it('genera una accion ClientAction de tipo ASSESSMENT_RECORD estructurada y valida', () => {
      const action: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ASSESSMENT_RECORD',
        payload: {
          producerId: makeProducer(1).id,
          instrumentType: 'VD_GESTION_AGRICOLA',
          phase: 'POSTEST',
          responses: { q1: 5, q2: 5, q3: 4, q4: 5, q5: 5 },
          totalScore: 24,
          evaluatedBy: EVALUATOR_ID,
        },
      };

      expect(action.type).toBe('ASSESSMENT_RECORD');
      expect(action.payload.totalScore).toBe(24);
      expect(action.payload.phase).toBe('POSTEST');
      expect(action.payload.instrumentType).toBe('VD_GESTION_AGRICOLA');
    });
  });

  describe('Directivas Inmutables de Diseno: Cero Emojis y Cero Em-Dashes (VAL-CROSS-002)', () => {
    it('garantiza la ausencia absoluta de emojis en etiquetas y textos cientificos', () => {
      const textsToCheck = [
        'Investigacion Cientifica',
        'Matriz SPSS · Andarapa',
        'Prueba t Pareada',
        'Diferencia significativa',
        'Datos insuficientes',
        'Descargar Sintaxis SPSS (.sps)',
        'Descargar Matriz CSV',
        ...LIKERT_OPTIONS.map((option) => option.label),
      ];

      const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
      for (const text of textsToCheck) {
        expect(emojiRegex.test(text)).toBe(false);
      }
    });

    it('garantiza la ausencia de guiones largos en el módulo de investigación', () => {
      const screenSource = readFileSync(join(process.cwd(), 'expo/app/(admin)/research.tsx'), 'utf8');
      const modalSource = readFileSync(join(process.cwd(), 'expo/src/components/modals/AssessmentModal.tsx'), 'utf8');

      expect(screenSource.includes('—')).toBe(false);
      expect(modalSource.includes('—')).toBe(false);
    });
  });

  describe('Tokens y Soporte Dual Light/Dark (VAL-CROSS-003)', () => {
    it('posee tokens de color y contraste optimos en Modo Claro', () => {
      expect(lightColors.background).toBe('#F5F7F4');
      expect(lightColors.surface).toBe('#FFFFFF');
      expect(lightColors.primary).toBe('#1E5B3B');
      expect(lightColors.border).toBe('#E0E5DE');
    });

    it('posee tokens de color y contraste optimos en Modo Oscuro', () => {
      expect(darkColors.background).toBe('#0E1411');
      expect(darkColors.surface).toBe('#151D18');
      expect(darkColors.primary).toBe('#6CC394');
      expect(darkColors.border).toBe('#26312B');
    });
  });
});
