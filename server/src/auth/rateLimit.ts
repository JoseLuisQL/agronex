// server/src/auth/rateLimit.ts
// Limitador de Tasa en Memoria para Intentos Fallidos de Inicio de Sesión

interface LoginAttemptRecord {
  count: number;
  firstAttemptAt: number;
  blockedUntil?: number;
}

const MAX_FAILED_ATTEMPTS = 5;
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000; // 15 minutos
const BLOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutos de bloqueo

const loginAttempts = new Map<string, LoginAttemptRecord>();

/**
 * Verifica si una clave (DNI o IP) se encuentra temporalmente bloqueada por exceso de intentos fallidos.
 */
export function checkLoginRateLimit(key: string): {
  allowed: boolean;
  retryAfterSeconds?: number;
} {
  const now = Date.now();
  const record = loginAttempts.get(key);

  if (!record) {
    return { allowed: true };
  }

  // Verificar si aún se encuentra en periodo de bloqueo
  if (record.blockedUntil && record.blockedUntil > now) {
    const retryAfterSeconds = Math.ceil((record.blockedUntil - now) / 1000);
    return {
      allowed: false,
      retryAfterSeconds,
    };
  }

  // Si la ventana de tiempo expiró, limpiar el registro
  if (now - record.firstAttemptAt > ATTEMPT_WINDOW_MS) {
    loginAttempts.delete(key);
    return { allowed: true };
  }

  return { allowed: true };
}

/**
 * Registra un intento fallido de inicio de sesión e incrementa el contador.
 */
export function recordFailedLogin(key: string): void {
  const now = Date.now();
  const record = loginAttempts.get(key);

  if (!record || now - record.firstAttemptAt > ATTEMPT_WINDOW_MS) {
    loginAttempts.set(key, {
      count: 1,
      firstAttemptAt: now,
    });
    return;
  }

  record.count += 1;
  if (record.count >= MAX_FAILED_ATTEMPTS) {
    record.blockedUntil = now + BLOCK_DURATION_MS;
  }
}

/**
 * Restablece los intentos tras un inicio de sesión exitoso.
 */
export function resetLoginAttempts(key: string): void {
  loginAttempts.delete(key);
}

/**
 * Limpia todos los registros (utilizado en pruebas automatizadas).
 */
export function clearAllRateLimits(): void {
  loginAttempts.clear();
}
