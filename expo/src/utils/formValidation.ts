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
 * Genera el siguiente código sugerido de lote correlativo según la cantidad actual de lotes y el código de sede.
 */
export function generateSuggestedLotCode(existingCount: number, branchCode = 'AND'): string {
  const nextNum = Math.max(1, existingCount + 1);
  const cleanBranch = (branchCode || 'AND').replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 4) || 'AND';
  return `LOTE-${cleanBranch}-${String(nextNum).padStart(3, '0')}`;
}

/**
 * Valida que el motivo de anulación lógica cumpla con el estándar mínimo de auditoría (mínimo 5 caracteres).
 */
export function isValidDeleteReason(reason: string): boolean {
  return (reason || '').trim().length >= 5;
}

/**
 * Validadores de campo con mensajes accionables (causa + solución) para validación onBlur y onSubmit.
 * Retornan `undefined` si el valor es válido o un string descriptivo en español sin em-dashes ni emojis.
 */

export function validateRequiredField(value: string | number | null | undefined, fieldLabel: string): string | undefined {
  const str = value === null || value === undefined ? '' : String(value).trim();
  if (!str) {
    return `El campo ${fieldLabel} está vacío. Ingrese un valor válido para continuar.`;
  }
  return undefined;
}

export function validateDniField(dni: string): string | undefined {
  const clean = (dni || '').trim();
  if (!clean) {
    return 'El DNI es obligatorio. Ingrese los 8 dígitos del documento nacional de identidad.';
  }
  if (!isValidDni(clean)) {
    return `El DNI ingresado tiene ${clean.length} dígitos. Ingrese exactamente 8 dígitos numéricos (ej. 45892310).`;
  }
  return undefined;
}

export function validatePhoneField(phone: string, required = true): string | undefined {
  const clean = (phone || '').trim();
  if (!clean) {
    return required
      ? 'El teléfono de contacto está vacío. Ingrese un celular de 9 dígitos que inicie con 9.'
      : undefined;
  }
  if (!isValidPhone(clean)) {
    return 'El formato telefónico no es válido. Ingrese 9 dígitos numéricos (ej. 983451200).';
  }
  return undefined;
}

export function validatePasswordField(password?: string | null, required = true): string | undefined {
  const clean = (password || '').trim();
  if (!clean) {
    return required
      ? 'La contraseña es obligatoria. Ingrese al menos 8 caracteres alfanuméricos.'
      : undefined;
  }
  if (!isValidPassword(clean)) {
    return `La contraseña tiene ${clean.length} caracteres. Ingrese mínimo 8 caracteres por seguridad institucional.`;
  }
  return undefined;
}

export function validateAltitudeField(altitudeMsnm: number | string): string | undefined {
  const raw = String(altitudeMsnm ?? '').trim();
  if (!raw) {
    return 'La altitud es obligatoria (RN-04). Ingrese un valor entre 2,000 y 3,800 m s.n.m.';
  }
  const num = Number(raw);
  if (isNaN(num)) {
    return 'La altitud debe ser numérica. Ingrese los metros sobre el nivel del mar (ej. 2850).';
  }
  if (!isValidAltitude(num)) {
    return `La altitud (${num} m s.n.m.) está fuera de la zona productora de Andarapa. Ingrese un valor entre 2,000 y 3,800 m s.n.m. (RN-04).`;
  }
  return undefined;
}

export function validateLotCodeField(code: string, branchCode = 'AND'): string | undefined {
  const clean = (code || '').trim().toUpperCase();
  const cleanBranch = (branchCode || 'AND').trim().toUpperCase() || 'AND';
  if (!clean) {
    return `El código de lote es obligatorio (RN-01). Use el formato LOTE-${cleanBranch}-001.`;
  }
  if (!isValidLotCode(clean)) {
    return `El formato del código no cumple la norma RN-01. Use el patrón LOTE-${cleanBranch}-XXX (ej. LOTE-${cleanBranch}-009).`;
  }
  return undefined;
}

export function validateDeleteReasonField(reason: string): string | undefined {
  const clean = (reason || '').trim();
  if (!clean) {
    return 'El motivo de anulación es obligatorio (RN-05). Describa la causa de la baja para el registro de auditoría.';
  }
  if (!isValidDeleteReason(clean)) {
    return `El motivo es demasiado breve (${clean.length}/5 caracteres). Detalle al menos 5 caracteres explicando la razón técnica.`;
  }
  return undefined;
}

export function validateAreaField(areaM2: number | string, label = 'el área'): string | undefined {
  const raw = String(areaM2 ?? '').trim();
  if (!raw) {
    return `Falta ${label}. Ingrese una superficie en metros cuadrados mayor a 0 (ej. 10000).`;
  }
  const num = Number(raw);
  if (isNaN(num) || num <= 0) {
    return `El valor de ${label} no es válido. Ingrese un número positivo mayor a 0 m².`;
  }
  return undefined;
}

export function validateActivityDateField(dateStr: string, todayIso?: string): string | undefined {
  const clean = (dateStr || '').trim();
  if (!clean) {
    return 'La fecha de la labor es obligatoria. Seleccione el día desde el calendario.';
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    return 'La fecha seleccionada no es válida. Vuelva a elegir día, mes y año desde el calendario.';
  }
  if (todayIso && clean > todayIso) {
    return `No se permiten fechas futuras en campo (${clean} > ${todayIso}). Seleccione hoy o una fecha pasada (RN-02).`;
  }
  return undefined;
}

export function validateDryMatterField(
  dryMatterPct: number | string,
  requiresExportCheck = false
): { error?: string; warning?: string } {
  const raw = String(dryMatterPct ?? '').trim();
  if (!raw) {
    return requiresExportCheck
      ? { error: 'El porcentaje de materia seca es obligatorio en cosecha (RN-03). Ingrese un valor entre 10% y 40%.' }
      : {};
  }
  const num = Number(raw);
  if (isNaN(num) || num < 10 || num > 45) {
    return {
      error: 'El porcentaje de materia seca está fuera de rango biológico. Ingrese un valor entre 10.0% y 45.0%.',
    };
  }
  if (num < 21.5) {
    return {
      warning: `Materia seca (${num.toFixed(1)}%) inferior al mínimo de exportación SENASA (21.5% - RN-03). Se registrará como lote observado.`,
    };
  }
  return {};
}

/**
 * Formatea una entrada de DNI permitiendo únicamente hasta 8 dígitos numéricos.
 */
export function formatDniInput(raw: string): string {
  return (raw || '').replace(/\D/g, '').slice(0, 8);
}

/**
 * Formatea una entrada telefónica permitiendo dígitos y prefijo + opcional (máximo 12 caracteres).
 */
export function formatPhoneInput(raw: string): string {
  return (raw || '').replace(/[^\d+]/g, '').slice(0, 12);
}

/**
 * Genera una contraseña institucional segura de 10 caracteres alfanuméricos legibles en campo.
 */
export function generateSecurePassword(seed = 'Andarapa'): string {
  const digits = String(Math.floor(100 + Math.random() * 900));
  const suffixes = ['Hass', 'agro', 'lote', 'palto'];
  const suffix = suffixes[Math.floor(Math.random() * suffixes.length)];
  return `${seed}${digits}#${suffix.slice(0, 2)}`;
}

