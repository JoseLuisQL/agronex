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

      // 3. Columnas de usuarios para entornos preexistentes (paridad con schema.sql)
      await db.query(`
        ALTER TABLE users ADD COLUMN IF NOT EXISTS name VARCHAR(128);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(15);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN DEFAULT FALSE;
      `);

      // 4. Tabla de auditoría del sistema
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

      // 5. Tabla de configuración del sistema (modo de mantenimiento)
      await db.query(`
        CREATE TABLE IF NOT EXISTS system_settings (
          id VARCHAR(32) PRIMARY KEY DEFAULT 'default',
          maintenance_mode BOOLEAN DEFAULT FALSE,
          maintenance_message TEXT DEFAULT '',
          updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
          updated_by VARCHAR(128)
        );
        INSERT INTO system_settings (id, maintenance_mode, maintenance_message)
        VALUES ('default', FALSE, '')
        ON CONFLICT (id) DO NOTHING;
      `);

      // 6. Programación y control de labores (retrasos, repeticiones y correcciones)
      await db.query(`
        ALTER TABLE activities ADD COLUMN IF NOT EXISTS scheduled_date DATE;
        ALTER TABLE activities ADD COLUMN IF NOT EXISTS responsible_name VARCHAR(120);
        ALTER TABLE activities ADD COLUMN IF NOT EXISTS schedule_id UUID;
        ALTER TABLE activities ADD COLUMN IF NOT EXISTS repetition_of_activity_id UUID;
        ALTER TABLE activities ADD COLUMN IF NOT EXISTS corrects_activity_id UUID;
        ALTER TABLE activities ADD COLUMN IF NOT EXISTS correction_reason TEXT;
      `);

      await db.query(`
        CREATE TABLE IF NOT EXISTS labor_schedules (
          id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          lot_id UUID NOT NULL REFERENCES lots(id) ON DELETE CASCADE,
          producer_id UUID NOT NULL REFERENCES producers(id) ON DELETE RESTRICT,
          activity_type VARCHAR(32) NOT NULL,
          planned_date DATE NOT NULL,
          responsible_name VARCHAR(120),
          notes TEXT,
          status VARCHAR(16) DEFAULT 'PENDIENTE' CHECK (status IN ('PENDIENTE', 'EJECUTADA', 'CANCELADA')),
          executed_activity_id UUID,
          executed_date DATE,
          repetition_of_schedule_id UUID,
          reprogrammed_from_id UUID,
          cancel_reason TEXT,
          created_by UUID REFERENCES users(id),
          created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMPTZ
        );
      `);

      await db.query(`
        CREATE TABLE IF NOT EXISTS certification_requirements (
          id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          producer_id UUID NOT NULL REFERENCES producers(id) ON DELETE CASCADE,
          certification_type VARCHAR(24) NOT NULL,
          requirement VARCHAR(300) NOT NULL,
          status VARCHAR(16) DEFAULT 'PENDIENTE',
          notes TEXT,
          due_date DATE,
          completed_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMPTZ
        );
      `);

      await db.query(`
        ALTER TABLE certification_requirements ADD COLUMN IF NOT EXISTS certification_product VARCHAR(24) DEFAULT 'PALTA_HASS';
        ALTER TABLE certification_requirements ADD COLUMN IF NOT EXISTS institution VARCHAR(120);
        ALTER TABLE certification_requirements ADD COLUMN IF NOT EXISTS catalog_item_id VARCHAR(120);
        ALTER TABLE certification_requirements ADD COLUMN IF NOT EXISTS catalog_version VARCHAR(80);
        ALTER TABLE certification_requirements ADD COLUMN IF NOT EXISTS requirement_code VARCHAR(80);
        ALTER TABLE certification_requirements ADD COLUMN IF NOT EXISTS is_mandatory BOOLEAN DEFAULT TRUE;
        ALTER TABLE certification_requirements ADD COLUMN IF NOT EXISTS evidence_required BOOLEAN DEFAULT FALSE;
        ALTER TABLE certification_requirements ADD COLUMN IF NOT EXISTS evidence_attachments JSONB DEFAULT '[]'::jsonb;
        CREATE INDEX IF NOT EXISTS idx_cert_requirements_catalog
          ON certification_requirements(producer_id, certification_type, certification_product)
          WHERE catalog_item_id IS NOT NULL;
      `);

      try {
        await db.query(`
          DROP INDEX IF EXISTS idx_cert_requirements_catalog_unique;
          CREATE UNIQUE INDEX IF NOT EXISTS idx_cert_requirements_catalog_product_unique
            ON certification_requirements(producer_id, certification_type, certification_product, catalog_item_id)
            WHERE catalog_item_id IS NOT NULL;
        `);
      } catch (e) {
        console.warn('[DB MIGRATION] Indice unico de catalogo de certificacion no aplicado aun:', e);
      }

      await db.query(`
        CREATE TABLE IF NOT EXISTS buyer_contacts (
          id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          producer_id UUID NOT NULL REFERENCES producers(id) ON DELETE CASCADE,
          lot_id UUID REFERENCES lots(id) ON DELETE SET NULL,
          company_name VARCHAR(160) NOT NULL,
          contact_name VARCHAR(120),
          phone VARCHAR(24),
          email VARCHAR(160),
          country VARCHAR(80),
          channel VARCHAR(80),
          origin VARCHAR(16) NOT NULL,
          status VARCHAR(16) DEFAULT 'CONTACTADO',
          contact_date DATE NOT NULL,
          notes TEXT,
          created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMPTZ
        );
      `);

      // Corrección no destructiva para bases que hayan quedado con el esquema
      // intermedio de buyer_contacts durante iteraciones de desarrollo:
      // agrega únicamente las columnas faltantes sin eliminar datos ni columnas.
      await db.query(`
        ALTER TABLE buyer_contacts ADD COLUMN IF NOT EXISTS phone VARCHAR(24);
        ALTER TABLE buyer_contacts ADD COLUMN IF NOT EXISTS email VARCHAR(160);
        ALTER TABLE buyer_contacts ADD COLUMN IF NOT EXISTS country VARCHAR(80);
        ALTER TABLE buyer_contacts ADD COLUMN IF NOT EXISTS channel VARCHAR(80);
        ALTER TABLE buyer_contacts ADD COLUMN IF NOT EXISTS origin VARCHAR(16) DEFAULT 'OTRO';
        ALTER TABLE buyer_contacts ADD COLUMN IF NOT EXISTS status VARCHAR(16) DEFAULT 'CONTACTADO';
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

export interface SystemSettings {
  id?: string;
  maintenance_mode: boolean;
  maintenance_message: string;
  updated_at?: string;
  updated_by?: string;
  system_mode?: string;
}

export async function getSystemSettings(client?: IDbClient): Promise<SystemSettings> {
  const runner = async (db: IDbClient): Promise<SystemSettings> => {
    try {
      const res = await db.query(
        `SELECT maintenance_mode, maintenance_message, updated_at, updated_by
         FROM system_settings WHERE id = 'default' LIMIT 1`
      );
      if (res.rows && res.rows.length > 0) {
        return {
          maintenance_mode: Boolean(res.rows[0].maintenance_mode),
          maintenance_message: res.rows[0].maintenance_message || '',
          updated_at: res.rows[0].updated_at ? new Date(res.rows[0].updated_at).toISOString() : undefined,
          updated_by: res.rows[0].updated_by || undefined,
        };
      }
      return {
        maintenance_mode: false,
        maintenance_message: '',
      };
    } catch {
      return {
        maintenance_mode: false,
        maintenance_message: '',
      };
    }
  };

  if (client) {
    return runner(client);
  }
  if (customWithTx) {
    return customWithTx(runner);
  }
  const c = await pool.connect();
  try {
    return await runner(c);
  } finally {
    c.release();
  }
}

export async function updateSystemSettings(
  changes: { maintenance_mode?: boolean; maintenance_message?: string; updated_by?: string },
  client?: IDbClient
): Promise<SystemSettings> {
  const runner = async (db: IDbClient): Promise<SystemSettings> => {
    try {
      await db.query(`
        CREATE TABLE IF NOT EXISTS system_settings (
          id VARCHAR(32) PRIMARY KEY DEFAULT 'default',
          maintenance_mode BOOLEAN DEFAULT FALSE,
          maintenance_message TEXT DEFAULT '',
          updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
          updated_by VARCHAR(128)
        );
      `);
      await db.query(`
        INSERT INTO system_settings (id, maintenance_mode, maintenance_message)
        VALUES ('default', FALSE, '')
        ON CONFLICT (id) DO NOTHING;
      `);
    } catch {
      // ignore
    }

    const current = await getSystemSettings(db);
    const newMode = changes.maintenance_mode !== undefined ? changes.maintenance_mode : current.maintenance_mode;
    const newMessage = changes.maintenance_message !== undefined ? changes.maintenance_message : current.maintenance_message;
    const updatedBy = changes.updated_by || null;

    await db.query(
      `UPDATE system_settings
       SET maintenance_mode = $1, maintenance_message = $2, updated_at = CURRENT_TIMESTAMP, updated_by = $3
       WHERE id = 'default'`,
      [newMode, newMessage, updatedBy]
    );

    return {
      maintenance_mode: newMode,
      maintenance_message: newMessage,
      updated_by: updatedBy || undefined,
    };
  };

  if (client) {
    return runner(client);
  }
  if (customWithTx) {
    return customWithTx(runner);
  }
  const c = await pool.connect();
  try {
    return await runner(c);
  } finally {
    c.release();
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
