// server/src/security/password.ts
// Utilidades Criptográficas para Hashing y Verificación de Contraseñas con bcryptjs

import bcrypt from 'bcryptjs';

const ROUNDS = 12;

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
