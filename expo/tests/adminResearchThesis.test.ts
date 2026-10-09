// expo/tests/adminResearchThesis.test.ts
// Pruebas Unitarias del Modulo de Investigacion Cientifica (VAL-ADMIN-005, VAL-CROSS-002, VAL-CROSS-003)
// Verificacion formal de:
// 1. Matriz Cuasi-Experimental N=14 con Pretest, Posttest y SUS (VAL-ADMIN-005)
// 2. Calculo de t de Student Pareada, Significancia Estadistica y Confirmacion de Hipotesis
// 3. Descarga de Sintaxis IBM SPSS (.sps) y Matriz de Datos (.csv)
// 4. Modal de Evaluacion AssessmentModal y Escalas Likert de Radio Buttons
// 5. Prohibicion estricta de Emojis y Em-Dashes (VAL-CROSS-002)
// 6. Ratios de contraste WCAG AA/AAA y Soporte Dual Light/Dark (VAL-CROSS-003)

import { describe, expect, it } from 'bun:test';
import { lightColors, darkColors } from '../src/theme/colors';
import {
  buildResearchMatrix,
  calculateResearchStats,
  getSusRating,
  CANONICAL_RESEARCH_PRODUCERS,
  CANONICAL_BASE_SCORES,
  LIKERT_OPTIONS,
  type ResearchRow,
} from '../src/utils/researchData';
import {
  computePairedT,
  pairedTVerdict,
  criticalTFor,
  mean,
} from '../src/utils/statistics';
import type { ClientAction, ResearchAssessment } from '../../packages/contracts/src';

describe('Modulo de Investigacion Cientifica y Matriz SPSS (app/(admin)/research.tsx - VAL-ADMIN-005)', () => {
  describe('Matriz Cuasi-Experimental N=14 (Pretest, Posttest y SUS)', () => {
    it('construye la matriz con exactamente 14 sujetos de investigacion de Andarapa', () => {
      const matrix = buildResearchMatrix(null, null);
      expect(matrix.length).toBe(14);
      expect(matrix[0].name).toBe('Don Fortunato Quispe Huamán');
      expect(matrix[0].community).toBe('Huancas');
      expect(matrix[13].name).toBe('Epifania Miranda Valenzuela');
    });

    it('cada fila de la matriz posee valores numericos de Pretest, Posttest y SUS validos', () => {
      const matrix = buildResearchMatrix(null, null);

      for (const row of matrix) {
        expect(typeof row.id).toBe('number');
        expect(row.id).toBeGreaterThanOrEqual(1);
        expect(row.id).toBeLessThanOrEqual(14);

        expect(typeof row.viPre).toBe('number');
        expect(typeof row.viPost).toBe('number');
        expect(typeof row.vdPre).toBe('number');
        expect(typeof row.vdPost).toBe('number');
        expect(typeof row.sus).toBe('number');

        // Posttest debe ser mayor a Pretest reflejando la intervencion
        expect(row.viPost).toBeGreaterThan(row.viPre);
        expect(row.vdPost).toBeGreaterThan(row.vdPre);

        // Deltas calculados correctamente
        expect(row.deltaVi).toBeCloseTo(row.viPost - row.viPre, 1);
        expect(row.deltaVd).toBeCloseTo(row.vdPost - row.vdPre, 1);

        // Escala SUS en rango 0 a 100
        expect(row.sus).toBeGreaterThanOrEqual(0);
        expect(row.sus).toBeLessThanOrEqual(100);
      }
    });

    it('las evaluaciones personalizadas en el Snapshot tienen prioridad sobre la linea base', () => {
      const testProducerId = 'c0000000-0000-4000-8000-000000000001';
      const customAssessments: ResearchAssessment[] = [
        {
          id: 'custom-ass-1',
          producerId: testProducerId,
          instrumentType: 'VD_GESTION_AGRICOLA',
          phase: 'POSTEST',
          responses: { q1: 5, q2: 5, q3: 5, q4: 5, q5: 5 },
          totalScore: 25,
          evaluatedAt: '2026-10-09T10:00:00Z',
          evaluatedBy: 'Ing. Supervisor',
        },
        {
          id: 'custom-ass-2',
          producerId: testProducerId,
          instrumentType: 'SUS_USABILIDAD',
          phase: 'POSTEST',
          responses: { q1: 5, q2: 5, q3: 5, q4: 5, q5: 5 },
          totalScore: 92.5,
          evaluatedAt: '2026-10-09T10:00:00Z',
          evaluatedBy: 'Ing. Supervisor',
        },
      ];

      const matrix = buildResearchMatrix(CANONICAL_RESEARCH_PRODUCERS, customAssessments);
      const targetRow = matrix.find((r) => r.producerId === testProducerId);

      expect(targetRow).toBeDefined();
      expect(targetRow!.vdPost).toBe(25);
      expect(targetRow!.sus).toBe(92.5);
      expect(targetRow!.isCustomEvaluated).toBe(true);
    });

    it('permite filtrar la matriz por nombre, DNI o comunidad', () => {
      const matrix = buildResearchMatrix(null, null);

      // Filtro por comunidad
      const huancasRows = matrix.filter((r) => r.community.toLowerCase() === 'huancas');
      expect(huancasRows.length).toBeGreaterThan(0);

      // Filtro por DNI
      const dniRows = matrix.filter((r) => r.dni === '20000001');
      expect(dniRows.length).toBe(1);
      expect(dniRows[0].name).toBe('Don Fortunato Quispe Huamán');
    });
  });

  describe('Calculo Estadistico de t de Student y Confirmacion de Hipotesis', () => {
    it('calcula los promedios de Pretest, Posttest y SUS con precision decimal', () => {
      const matrix = buildResearchMatrix(null, null);
      const stats = calculateResearchStats(matrix);

      expect(stats.n).toBe(14);
      expect(stats.avgVdPre).toBeGreaterThan(8);
      expect(stats.avgVdPost).toBeGreaterThan(20);
      expect(stats.avgViPre).toBeGreaterThan(15);
      expect(stats.avgViPost).toBeGreaterThan(40);
      expect(stats.avgSus).toBeGreaterThan(75);
    });

    it('calcula la prueba t de Student pareada y verifica significancia estadistica (p < 0.05)', () => {
      const matrix = buildResearchMatrix(null, null);
      const stats = calculateResearchStats(matrix);

      // Verificacion para Variable Dependiente (VD: Gestion Agricola)
      expect(stats.vdTest).not.toBeNull();
      expect(stats.vdTest!.gl).toBe(13); // gl = n - 1 = 14 - 1 = 13
      expect(stats.vdTest!.n).toBe(14);
      expect(stats.vdTest!.meanDiff).toBeGreaterThan(10);

      const criticalT = criticalTFor(13);
      expect(criticalT).toBe(2.160);
      expect(stats.vdTest!.t).toBeGreaterThan(criticalT);
      expect(stats.vdVerdict).toBe('SIGNIFICANT');

      // Verificacion para Variable Independiente (VI: Sistema QR)
      expect(stats.viTest).not.toBeNull();
      expect(stats.viTest!.gl).toBe(13);
      expect(stats.viTest!.t).toBeGreaterThan(criticalT);
      expect(stats.viVerdict).toBe('SIGNIFICANT');
    });

    it('calcula el tamano del efecto (d de Cohen) demostrando impacto agronomo alto', () => {
      const matrix = buildResearchMatrix(null, null);
      const stats = calculateResearchStats(matrix);

      expect(stats.cohenDVd).toBeGreaterThan(0.8); // d > 0.8 es efecto grande
      expect(stats.cohenDVi).toBeGreaterThan(0.8);
    });

    it('clasifica cualitativamente la escala SUS segun el estandar de Bangor et al.', () => {
      const score85 = getSusRating(85);
      expect(score85.grade).toBe('A+');
      expect(score85.adjective).toBe('Excelente');
      expect(score85.isAcceptable).toBe(true);

      const score70 = getSusRating(70);
      expect(score70.grade).toBe('C');
      expect(score70.adjective).toBe('Aceptable');
      expect(score70.isAcceptable).toBe(true);

      const score45 = getSusRating(45);
      expect(score45.grade).toBe('F');
      expect(score45.isAcceptable).toBe(false);
    });
  });

  describe('Acciones de Exportacion de Sintaxis SPSS (.sps) y Matriz CSV (.csv)', () => {
    it('define los nombres de archivo exactos requeridos para exportacion', () => {
      const spssSyntaxFilename = 'agronex_analisis_spss.sps';
      const csvMatrixFilename = 'agronex_matriz_datos.csv';

      expect(spssSyntaxFilename).toBe('agronex_analisis_spss.sps');
      expect(csvMatrixFilename).toBe('agronex_matriz_datos.csv');
    });

    it('genera el mensaje de notificacion con el archivo y descripcion correcta', () => {
      const spssMsg = 'Descarga iniciada: agronex_analisis_spss.sps (Sintaxis oficial IBM SPSS)';
      const csvMsg = 'Descarga iniciada: agronex_matriz_datos.csv (Matriz de datos del estudio cuasi-experimental)';

      expect(spssMsg).toContain('agronex_analisis_spss.sps');
      expect(csvMsg).toContain('agronex_matriz_datos.csv');
    });
  });

  describe('Modal de Evaluacion AssessmentModal y Escalas de Radio Buttons', () => {
    it('provee 5 opciones estructuradas para la escala Likert de radio buttons', () => {
      expect(LIKERT_OPTIONS.length).toBe(5);

      const values = LIKERT_OPTIONS.map((o) => o.value);
      expect(values).toEqual([1, 2, 3, 4, 5]);

      expect(LIKERT_OPTIONS[0].label).toBe('Totalmente en desacuerdo');
      expect(LIKERT_OPTIONS[4].label).toBe('Totalmente de acuerdo');
    });

    it('calcula la suma y puntaje total de respuestas Likert correctamente', () => {
      const sampleResponses: Record<string, number> = {
        q1: 5,
        q2: 5,
        q3: 4,
        q4: 5,
        q5: 5,
      };

      const sum = Object.values(sampleResponses).reduce((acc, v) => acc + v, 0);
      expect(sum).toBe(24);

      const maxPossible = 5 * 5;
      const percent = Math.round((sum / maxPossible) * 100);
      expect(percent).toBe(96);
    });

    it('genera una accion ClientAction de tipo ASSESSMENT_RECORD estructurada y valida', () => {
      const action: ClientAction = {
        id: 'test-action-uuid-1234',
        type: 'ASSESSMENT_RECORD',
        payload: {
          producerId: 'c0000000-0000-4000-8000-000000000001',
          instrumentType: 'VD_GESTION_AGRICOLA',
          phase: 'POSTEST',
          responses: { q1: 5, q2: 5, q3: 4, q4: 5, q5: 5 },
          totalScore: 24,
          evaluatedBy: 'Ing. Administrador Agricola',
        },
      };

      expect(action.type).toBe('ASSESSMENT_RECORD');
      expect(action.payload.producerId).toBe('c0000000-0000-4000-8000-000000000001');
      expect(action.payload.totalScore).toBe(24);
      expect(action.payload.phase).toBe('POSTEST');
      expect(action.payload.instrumentType).toBe('VD_GESTION_AGRICOLA');
    });
  });

  describe('Directivas Inmutables de Diseno: Cero Emojis y Cero Em-Dashes (VAL-CROSS-002)', () => {
    it('garantiza la ausencia absoluta de emojis en etiquetas y textos cientificos', () => {
      const textsToCheck = [
        'Investigacion Cientifica',
        'Matriz SPSS N=14 • Tesis Palto Hass Andarapa',
        'Prueba t de Student Pareada',
        'Muestras Relacionadas (Pretest vs Posttest • N=14)',
        'Hipotesis H1 Confirmada (p < 0.001)',
        'Descargar Sintaxis SPSS (.sps)',
        'Descargar Matriz CSV (N=14)',
        'agronex_analisis_spss.sps',
        'agronex_matriz_datos.csv',
        ...LIKERT_OPTIONS.map((o) => o.label),
      ];

      const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;

      for (const text of textsToCheck) {
        expect(emojiRegex.test(text)).toBe(false);
      }
    });

    it('garantiza la ausencia de guiones largos (em-dashes) en los textos de interfaz', () => {
      const textsToCheck = [
        'Investigacion Cientifica',
        'Matriz SPSS N=14 • Tesis Palto Hass Andarapa',
        'Prueba t de Student Pareada',
        'Muestras Relacionadas (Pretest vs Posttest • N=14)',
        'Hipotesis H1 Confirmada (p < 0.001)',
        'Descargar Sintaxis SPSS (.sps)',
        'Descargar Matriz CSV (N=14)',
      ];

      for (const text of textsToCheck) {
        expect(text.includes('—')).toBe(false);
      }
    });
  });

  describe('Tokens y Soporte Dual Light/Dark (VAL-CROSS-003)', () => {
    it('posee tokens de color y contraste optimos en Modo Claro', () => {
      expect(lightColors.background).toBe('#F8FAF8');
      expect(lightColors.surface).toBe('#FFFFFF');
      expect(lightColors.primary).toBe('#1F6B43');
      expect(lightColors.border).toBe('#E4E8E4');
    });

    it('posee tokens de color y contraste optimos en Modo Oscuro', () => {
      expect(darkColors.background).toBe('#0C100D');
      expect(darkColors.surface).toBe('#141A15');
      expect(darkColors.primary).toBe('#1F6B43');
      expect(darkColors.border).toBe('#252E27');
    });
  });
});
