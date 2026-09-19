// server/src/db.ts
// Conexión nativa con PostgreSQL 17 y Helper Transaccional withTx

import { Pool, PoolClient, type QueryResult, type QueryResultRow } from 'pg';

export interface IDbClient {
  query<R extends QueryResultRow = any, I extends any[] = any[]>(
    queryText: string,
    values?: I
  ): Promise<QueryResult<R>>;
}

export const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL ||
    'postgresql://agronex:agronex_pass@localhost:5432/agronex_db',
  max: 20,
  idleTimeoutMillis: 30000,
});

let customWithTx:
  | (<T>(callback: (client: IDbClient) => Promise<T>) => Promise<T>)
  | null = null;

export function setCustomWithTx(fn: typeof customWithTx) {
  customWithTx = fn;
}

/**
 * Ejecuta un bloque de operaciones dentro de una transacción ACID atómica.
 * En caso de cualquier error, ejecuta ROLLBACK y relanza la excepción.
 */
export async function withTx<T>(
  callback: (client: PoolClient | IDbClient) => Promise<T>
): Promise<T> {
  if (customWithTx) {
    return customWithTx(callback);
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
