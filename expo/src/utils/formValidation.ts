// expo/src/utils/formValidation.ts
// Validadores puros y utilitarios para formularios y modales del frontend
// Estandarización de reglas de negocio RN-01 a RN-05 y normas de seguridad institucional

/**
 * Valida que un DNI peruano contenga exactamente 8 dígitos numéricos.
 */
export function isValidDni(dni: string): boolean {
  return /^\d{8}$/.test((dni || '').trim());
}

/**
 * Valida un número telefónico de contacto en Perú (9 dígitos móviles o fijo con código).
 */
export function isValidPhone(phone: string): boolean {
  const clean = (phone || '').replace(/[\s-]/g, '').trim();
  return /^(\+?51)?9\d{8}$/.test(clean) || (clean.length >= 6 && clean.length <= 12 && /^\d+$/.test(clean));
}

/**
 * Valida que una contraseña cumpla con la norma de seguridad institucional (mínimo 8 caracteres).
 */
export function isValidPassword(password?: string | null): boolean {
  return Boolean(password && password.trim().length >= 8);
}

/**
 * Valida el rango altitudinal reglamentario de la microcuenca de Andarapa (RN-04: 2,000 a 3,800 m s.n.m.).
 */
export function isValidAltitude(altitudeMsnm: number | string): boolean {
  const num = typeof altitudeMsnm === 'number' ? altitudeMsnm : Number(altitudeMsnm);
  return !isNaN(num) && num >= 2000 && num <= 3800;
}

/**
 * Valida el formato inmutable del código de lote correlativo (RN-01: LOTE-AND-XXX).
 */
export function isValidLotCode(code: string): boolean {
  return /^LOTE-[A-Z]{3,4}-\d{3,4}$/.test((code || '').trim().toUpperCase());
}

/**
 * Genera el siguiente código sugerido de lote correlativo según la cantidad actual de lotes.
 */
export function generateSuggestedLotCode(existingCount: number): string {
  const nextNum = Math.max(1, existingCount + 1);
  return `LOTE-AND-${String(nextNum).padStart(3, '0')}`;
}

/**
 * Valida que el motivo de anulación lógica cumpla con el estándar mínimo de auditoría (mínimo 5 caracteres).
 */
export function isValidDeleteReason(reason: string): boolean {
  return (reason || '').trim().length >= 5;
}
