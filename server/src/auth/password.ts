// server/src/auth/password.ts
// Utilidades Criptográficas para Hashing y Verificación de Contraseñas (bcrypt)

import bcrypt from 'bcryptjs';

const BCRYPT_ROUNDS = 10;
const BCRYPT_PREFIX_REGEX = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;

/**
 * Genera un hash seguro utilizando bcrypt con 10 rondas de salting.
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

/**
 * Verifica una contraseña en texto claro contra el hash almacenado en la base de datos.
 * Compatible con hashes bcrypt ($2a$, $2b$, $2y$) y con retrocompatibilidad
 * para contraseñas de inicialización en texto claro no migradas.
 */
export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  if (!password || !storedHash) {
    return false;
  }

  // Si el valor almacenado es un hash bcrypt estándar
  if (BCRYPT_PREFIX_REGEX.test(storedHash)) {
    return bcrypt.compare(password, storedHash);
  }

  // Retrocompatibilidad para entorno de prueba o semillas pendientes de migración
  return password === storedHash;
}
