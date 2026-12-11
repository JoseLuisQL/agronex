// server/src/security/password.ts
// Utilidades Criptográficas para Hashing y Verificación de Contraseñas con bcryptjs

import bcrypt from 'bcryptjs';

const ROUNDS = 12;

/**
 * Caracteres alfanuméricos seguros para generación de contraseñas temporales,
 * omitiendo caracteres visualmente ambiguos (0, O, 1, I, l) para facilitar
 * su transcripción física en campo por productores y administradores.
 */
const SECURE_CHARSET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz';

/**
 * Genera una contraseña temporal aleatoria criptográficamente segura.
 */
export function generateTemporaryPassword(length: number = 10): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => SECURE_CHARSET[byte % SECURE_CHARSET.length]).join('');
}

/**
 * Exige una contraseña explícita mínimamente usable antes de provisionar cuentas.
 */
export function assertProvisionedPassword(plain: string, label: string): void {
  if (typeof plain !== 'string' || plain.length < 8 || plain.trim().length === 0) {
    throw new Error(`${label} debe tener al menos 8 caracteres no vacíos.`);
  }
}

/**
 * Genera un hash seguro utilizando bcrypt con 12 rondas de salting.
 */
export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, ROUNDS);
}

/**
 * Verifica una contraseña en texto claro contra el hash almacenado en la base de datos.
 * Rechaza de forma estricta cualquier valor que no comience con el prefijo estándar de bcrypt ('$2').
 * Utiliza comparación en tiempo constante provista por bcrypt.
 */
export async function verifyPassword(
  plain: string,
  hash: string
): Promise<boolean> {
  if (!plain || !hash || !hash.startsWith('$2')) {
    return false;
  }
  return bcrypt.compare(plain, hash);
}
