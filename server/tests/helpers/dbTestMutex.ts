// server/tests/helpers/dbTestMutex.ts
// Mutex transversal de base de datos para pruebas que mutan o dependen del estado global.
// Usa un advisory lock de PostgreSQL, por lo que también protege ejecuciones en workers/procesos separados.

import type { PoolClient } from 'pg';
import { pool } from '../../src/db';

const DB_TEST_MUTEX_KEY = 92417731;

export type DbTestMutexRelease = () => Promise<void>;

export async function acquireDbTestMutex(): Promise<DbTestMutexRelease> {
  const client: PoolClient = await pool.connect();
  let released = false;

  await client.query('SELECT pg_advisory_lock($1)', [DB_TEST_MUTEX_KEY]);

  return async () => {
    if (released) return;
    released = true;
    try {
      await client.query('SELECT pg_advisory_unlock($1)', [DB_TEST_MUTEX_KEY]);
    } finally {
      client.release();
    }
  };
}
