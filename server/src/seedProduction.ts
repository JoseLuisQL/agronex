// server/src/seedProduction.ts
// Sembrado oficial de PRODUCCION LIMPIA para AGRONEX
// Inicializa el sistema exclusivamente con el Administrador maestro
// Cero productores de prueba, cero lotes, cero labores ficticias.

import { pool } from './db';
import { assertProvisionedPassword, hashPassword } from './security/password';
import { errorMessage } from '../../packages/contracts/src';

export interface SeedProductionOptions {
  adminDni?: string;
  adminPassword?: string;
  adminName?: string;
  adminPhone?: string;
  customClient?: any;
}

export const DEFAULT_ADMIN_DNI = process.env.ADMIN_DNI || '10000001';
export const DEFAULT_ADMIN_NAME = process.env.ADMIN_NAME || 'Ing. Administrador Agrícola';
export const DEFAULT_ADMIN_PHONE = process.env.ADMIN_PHONE || '987654321';

export async function seedProductionDatabase(options: SeedProductionOptions = {}) {
  const client = options.customClient || (await pool.connect());
  const shouldRelease = !options.customClient;

  try {
    if (shouldRelease) {
      await client.query('BEGIN');
    }

    const dni = options.adminDni || DEFAULT_ADMIN_DNI;
    const explicitPassword = options.adminPassword ?? process.env.ADMIN_PASSWORD;
    if (explicitPassword !== undefined) {
      assertProvisionedPassword(explicitPassword, 'ADMIN_PASSWORD o adminPassword');
    }
    const name = options.adminName || DEFAULT_ADMIN_NAME;
    const phone = options.adminPhone || DEFAULT_ADMIN_PHONE;

    // 0. Crear tabla de auditoria si no existe
    await client.query(`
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

    // 1. Limpiar datos de prueba (evidences antes de activities por restriccion FK ON DELETE RESTRICT)
    await client.query(`
      DELETE FROM research_assessments;
      DELETE FROM applied_actions;
      DELETE FROM evidences;
      DELETE FROM activities;
      DELETE FROM labor_schedules;
      DELETE FROM certification_requirements;
      DELETE FROM buyer_contacts;
      DELETE FROM lots;
      DELETE FROM parcels;
      DELETE FROM producers;
      DELETE FROM users WHERE role = 'productor';
    `);

    // 2. Insertar o actualizar el Administrador maestro sin colision de clave primaria (users_pkey)
    const existingAdminByDni = await client.query(
      `SELECT id, password_hash FROM users WHERE dni = $1`,
      [dni]
    );

    if (existingAdminByDni.rows.length > 0) {
      // Si el usuario ya existe por DNI, preserva su hash salvo rotación explícita.
      const existingUser = existingAdminByDni.rows[0];
      const finalHash = explicitPassword
        ? await hashPassword(explicitPassword)
        : existingUser.password_hash;
      if (!finalHash?.startsWith('$2')) {
        throw new Error('El administrador existente no tiene hash bcrypt válido; provisione ADMIN_PASSWORD.');
      }
      await client.query(
        `UPDATE users
         SET password_hash = $1,
             name = $2,
             phone = COALESCE($3, phone),
             role = 'admin',
             is_active = TRUE
         WHERE dni = $4`,
        [finalHash, name, phone, dni]
      );
    } else {
      if (!explicitPassword) {
        throw new Error(
          'ADMIN_PASSWORD o adminPassword es obligatorio para crear el administrador inicial; no existen credenciales por defecto.'
        );
      }
      const passwordHash = await hashPassword(explicitPassword);

      // Si el usuario no existe por DNI, verificar si el UUID maestro por defecto ya esta ocupado
      const defaultAdminUuid = 'aaaa0000-0000-4000-8000-000000000001';
      const existingById = await client.query(
        `SELECT id FROM users WHERE id = $1`,
        [defaultAdminUuid]
      );

      const targetId = existingById.rows.length === 0
        ? defaultAdminUuid
        : crypto.randomUUID();

      await client.query(
        `INSERT INTO users (id, dni, password_hash, name, phone, role, is_active)
         VALUES ($1, $2, $3, $4, $5, 'admin', TRUE)
         ON CONFLICT (dni) DO UPDATE SET
           password_hash = EXCLUDED.password_hash,
           name = EXCLUDED.name,
           phone = EXCLUDED.phone,
           role = 'admin',
           is_active = TRUE`,
        [targetId, dni, passwordHash, name, phone]
      );
    }

    // 3. Registrar auditoria del sembrado
    await client.query(
      `
      INSERT INTO system_audit_logs (id, action, new_mode, executed_by, reason, details)
      VALUES ($1, 'SEED_EXECUTED', 'PRODUCCION', $2, 'Inicialización limpia de producción', 'Sistema restablecido a modo producción con solo usuario administrador.');
    `,
      [crypto.randomUUID(), name]
    );

    if (shouldRelease) {
      await client.query('COMMIT');
    }

    return {
      ok: true,
      mode: 'PRODUCCION',
      admin: { dni, name, role: 'admin' },
      message: 'Base de datos inicializada en MODO PRODUCCIÓN LIMPIA.',
    };
  } catch (err) {
    if (shouldRelease) {
      await client.query('ROLLBACK');
    }
    throw err;
  } finally {
    if (shouldRelease) {
      client.release();
    }
  }
}

if (import.meta.main) {
  seedProductionDatabase()
    .then((r) => {
      console.log(`[OK] ${r.message}`);
      process.exit(0);
    })
    .catch((err) => {
      console.error('[ERROR] Error en seed de producción:', errorMessage(err));
      process.exit(1);
    });
}
