// expo/src/utils/statistics.ts
// Estadistica descriptiva e inferencial basica (t de Student para muestras
// relacionadas) calculada sobre datos reales de snapshot.assessments.
// Funciones puras para poder testearlas sin dependencias.

export interface PairedTResult {
  t: number;
  gl: number;
  meanDiff: number;
  n: number;
}

/** Tabla critica t bilateral (alpha = 0.05) para gl = 1..30; expansion asintotica para gl > 30. */
export const CRITICAL_T_005_TWO_TAILED: number[] = [
  12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228,
  2.201, 2.179, 2.160, 2.145, 2.131, 2.120, 2.110, 2.101, 2.093, 2.086,
  2.080, 2.074, 2.069, 2.064, 2.060, 2.056, 2.052, 2.048, 2.045, 2.042,
];

export function criticalTFor(gl: number): number {
  if (gl < 1) return NaN;
  if (gl <= 30) return CRITICAL_T_005_TWO_TAILED[gl - 1];
  // Expansión de Cornish-Fisher alrededor de z(0.975). Evita degradar la prueba
  // a una aproximación normal cuando gl apenas supera 30 (por ejemplo gl=31).
  const z = 1.959963984540054;
  const z2 = z * z;
  const z3 = z2 * z;
  const z5 = z3 * z2;
  const z7 = z5 * z2;
  return (
    z +
    (z3 + z) / (4 * gl) +
    (5 * z5 + 16 * z3 + 3 * z) / (96 * gl * gl) +
    (3 * z7 + 19 * z5 + 17 * z3 - 15 * z) / (384 * gl * gl * gl)
  );
}

/** Media aritmetica simple; null si la lista esta vacia. */
export function mean(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/**
 * Prueba t de Student para muestras relacionadas (pretest vs postest).
 * Retorna null si no hay al menos 2 pares completos o la desviacion es nula.
 */
export function computePairedT(
  pairs: { pre: number; post: number }[]
): PairedTResult | null {
  const n = pairs.length;
  if (n < 2) return null;

  const diffs = pairs.map((p) => p.post - p.pre);
  const meanDiff = diffs.reduce((a, b) => a + b, 0) / n;
  const variance =
    diffs.reduce((acc, d) => acc + (d - meanDiff) ** 2, 0) / (n - 1);
  const sd = Math.sqrt(variance);
  if (sd === 0) return null;

  const se = sd / Math.sqrt(n);
  return { t: meanDiff / se, gl: n - 1, meanDiff, n };
}

/** Veredicto honesto de contrastacion de hipotesis con los datos disponibles. */
export function pairedTVerdict(result: PairedTResult | null): 'SIGNIFICANT' | 'NOT_SIGNIFICANT' | 'INSUFFICIENT' {
  if (!result) return 'INSUFFICIENT';
  const critical = criticalTFor(result.gl);
  return Math.abs(result.t) > critical ? 'SIGNIFICANT' : 'NOT_SIGNIFICANT';
}
