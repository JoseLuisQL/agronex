// server/scripts/migrate-password-hashes.ts
// Script de Migración Idempotente para Hasheo de Contraseñas con bcrypt en PostgreSQL 17

import { withTx, type IDbClient } from '../src/db';
import { hashPassword } from '../src/security/password';

/**
 * Migra todas las contraseñas de usuarios que actualmente residan en texto plano
 * (aquellas cuyo password_hash no comience con el prefijo '$2' de bcrypt).
 */
export async function migratePasswordHashes(
  customClient?: IDbClient
): Promise<{ migratedCount: number }> {
  const runner = async (client: IDbClient) => {
    // 1. Obtener usuarios cuyas contraseñas no tengan formato bcrypt ($2a$, $2b$, $2y$)
    const result = await client.query<{ id: string; password_hash: string }>(
      `SELECT id, password_hash
       FROM users
       WHERE password_hash NOT LIKE '$2%'`
    );

    const pendingUsers = result.rows || [];
    let count = 0;

    // 2. Hashear de forma determinista y actualizar cada registro
    for (const user of pendingUsers) {
      const secureHash = await hashPassword(user.password_hash);
      await client.query(
        'UPDATE users SET password_hash = $1 WHERE id = $2',
        [secureHash, user.id]
      );
      count++;
    }

    return { migratedCount: count };
  };

  if (customClient) {
    return runner(customClient);
  }

  return withTx(runner);
}

if (import.meta.main) {
  console.log('[MIGRACION] Iniciando migracion de contraseñas a bcrypt...');
  migratePasswordHashes()
    .then(({ migratedCount }) => {
      console.log(
        `[MIGRACION] Proceso completado exitosamente. Usuarios actualizados: ${migratedCount}`
      );
      process.exit(0);
    })
    .catch((err) => {
      console.error('[MIGRACION] Error durante la ejecucion:', err);
      process.exit(1);
    });
}
