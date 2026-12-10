// expo/tests/statistics.test.ts
// Pruebas de la estadistica inferencial calculada sobre datos reales del snapshot

import { describe, expect, it } from 'bun:test';
import {
  computePairedT,
  mean,
  pairedTVerdict,
  criticalTFor,
} from '../src/utils/statistics';

describe('Estadistica del Modulo de Investigacion (t de Student, datos reales)', () => {
  it('mean retorna null sin datos y la media correcta con datos', () => {
    expect(mean([])).toBeNull();
    expect(mean([10, 20, 30])).toBe(20);
  });

  it('computePairedT retorna null con menos de 2 pares o desviacion nula', () => {
    expect(computePairedT([])).toBeNull();
    expect(computePairedT([{ pre: 10, post: 20 }])).toBeNull();
    // Diferencias identicas => sd = 0 => no calculable
    expect(computePairedT([
      { pre: 10, post: 20 },
      { pre: 30, post: 40 },
    ])).toBeNull();
  });

  it('detecta mejora estadisticamente significativa con datos fuertemente consistentes', () => {
    const result = computePairedT([
      { pre: 18, post: 45 },
      { pre: 17, post: 44 },
      { pre: 19, post: 46 },
      { pre: 16, post: 42 },
      { pre: 20, post: 47 },
    ]);
    expect(result).not.toBeNull();
    expect(result?.gl).toBe(4);
    expect(pairedTVerdict(result)).toBe('SIGNIFICANT');
  });

  it('clasifica cambios pequenos e inconsistentes como no significativos', () => {
    const result = computePairedT([
      { pre: 10, post: 12 },
      { pre: 20, post: 17 },
      { pre: 15, post: 14 },
      { pre: 30, post: 32 },
    ]);
    expect(result).not.toBeNull();
    expect(pairedTVerdict(result)).toBe('NOT_SIGNIFICANT');
  });

  it('retorna INSUFFICIENT sin pares suficientes', () => {
    expect(pairedTVerdict(null)).toBe('INSUFFICIENT');
  });

  it('criticalTFor cubre gl 1..30 y mantiene la corrección de Student para gl mayores', () => {
    expect(criticalTFor(1)).toBeCloseTo(12.706, 3);
    expect(criticalTFor(13)).toBeCloseTo(2.16, 2);
    expect(criticalTFor(30)).toBeCloseTo(2.042, 3);
    expect(criticalTFor(31)).toBeCloseTo(2.0395, 3);
    expect(criticalTFor(60)).toBeCloseTo(2.0003, 3);
    expect(criticalTFor(120)).toBeCloseTo(1.9799, 3);
  });

  it('no declara significativo un t de 2.00 con gl 31', () => {
    expect(
      pairedTVerdict({
        t: 2.0,
        gl: 31,
        meanDiff: 1,
        n: 32,
      })
    ).toBe('NOT_SIGNIFICANT');
  });
});
