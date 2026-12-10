// packages/contracts/src/utils.ts
// Utilidades tipadas compartidas por los tres workspaces (contracts, server,
// functions, expo) para eliminar el uso de `any` en limites dinamicos.

/** Extrae el mensaje de un valor capturado en un catch de tipo desconocido. */
export function errorMessage(err: unknown): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'string' && err) return err;
  return 'Error desconocido';
}

/** Vista parcial y segura de datos especificos de COSECHA recibidos del cliente. */
export interface CosechaDataLike {
  destiny?: unknown;
  dryMatterPercentage?: unknown;
  totalKg?: unknown;
  boxCount?: unknown;
  cratesCount?: unknown;
}

export function asCosechaDataLike(value: unknown): CosechaDataLike | null {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    return value as CosechaDataLike;
  }
  return null;
}

/**
 * Senal de infraccion RN-03 a partir del specificData crudo del cliente:
 * true si declara destino EXPORTACION o reporta materia seca por debajo
 * del umbral de exportacion (21.5%). Complementa el refine del esquema Zod
 * para clasificar el errorCode de rechazos por accion.
 */
export function cosechaRn03Signal(
  type: string,
  specificData: unknown,
  minDryMatter = 21.5
): boolean {
  if (type !== 'COSECHA') return false;
  const sd = asCosechaDataLike(specificData);
  if (!sd) return false;
  if (sd.destiny === 'EXPORTACION') return true;
  return (
    sd.dryMatterPercentage !== undefined &&
    Number(sd.dryMatterPercentage) < minDryMatter
  );
}
