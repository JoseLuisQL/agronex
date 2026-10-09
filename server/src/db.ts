// server/src/db.ts
// Conexión nativa con PostgreSQL 17 y Helper Transaccional withTx

import { Pool, PoolClient, type QueryResult, type QueryResultRow } from 'pg';

export interface IDbClient {
  query<R extends QueryResultRow = any, I extends any[] = any[]>(
    queryText: string,
    values?: I
  ): Promise<QueryResult<R>>;
}

// Cero credenciales por defecto en el codigo (Norma de Seguridad 8.2):
// DATABASE_URL debe inyectarse siempre desde variables de entorno validas.
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error(
    'DATABASE_URL no esta definida. Configure la variable de entorno (ver .env.example) tanto en VPS como en CI.'
  );
}

export const pool = new Pool({
  connectionString: databaseUrl,
  max: 20,
  idleTimeoutMillis: 30000,
});

/**
 * Migración idempotente para asegurar que todas las columnas de auditoría y sistema existan
 * sin importar el estado previo de PostgreSQL.
 */
export async function ensureSchemaMigrated(client?: IDbClient): Promise<void> {
  const runner = async (db: IDbClient) => {
    try {
      // 1. Columnas de borrado lógico en actividades
      await db.query(`
        ALTER TABLE activities ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;
        ALTER TABLE activities ADD COLUMN IF NOT EXISTS deleted_by UUID REFERENCES users(id);
        ALTER TABLE activities ADD COLUMN IF NOT EXISTS delete_reason TEXT;
      `);

      // 2. Columnas de auditoría técnica y estado de subida en evidencias
      await db.query(`
        ALTER TABLE evidences ADD COLUMN IF NOT EXISTS audit_status VARCHAR(16)
          CHECK (audit_status IS NULL OR audit_status IN ('APROBADO', 'RECHAZADO'));
        ALTER TABLE evidences ADD COLUMN IF NOT EXISTS audited_by UUID REFERENCES users(id);
        ALTER TABLE evidences ADD COLUMN IF NOT EXISTS audited_at TIMESTAMP WITH TIME ZONE;
        ALTER TABLE evidences ADD COLUMN IF NOT EXISTS upload_status VARCHAR(16) DEFAULT 'PENDING'
          CHECK (upload_status IS NULL OR upload_status IN ('PENDING', 'UPLOADED', 'FAILED'));
      `);

      // 3. Tabla de auditoría del sistema
      await db.query(`
        CREATE TABLE IF NOT EXISTS system_audit_logs (
          id VARCHAR(64) PRIMARY KEY,
          action VARCHAR(64) NOT NULL,
          previous_mode VARCHAR(32),
          new_mode VARCHAR(32) NOT NULL,
          executed_by VARCHAR(128) NOT NULL,
          reason TEXT,
          details TEXT,
          created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
        );
      `);
    } catch (e) {
      console.warn('[DB MIGRATION] Aviso durante migración preventiva:', e);
    }
  };

  if (client) {
    await runner(client);
  } else {
    const c = await pool.connect();
    try {
      await runner(c);
    } finally {
      c.release();
    }
  }
}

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
  callback: (client: IDbClient) => Promise<T>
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
