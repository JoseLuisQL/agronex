// server/src/seedAll.ts
// Sembrado integral de datos reales en PostgreSQL 17 para AGRONEX
// Distrito de Andarapa, Andahuaylas, Apurímac, Perú

import { pool } from './db';
import { assertProvisionedPassword, generateTemporaryPassword, hashPassword } from './security/password';
import { errorMessage } from '../../packages/contracts/src';

export interface SeedAllOptions {
  customClient?: any;
  producerPassword?: string;
  adminPassword?: string;
}

export async function seedDatabase(options: SeedAllOptions = {}) {
  const client = options.customClient || (await pool.connect());
  const shouldRelease = !options.customClient;
  try {
    if (shouldRelease) {
      await client.query('BEGIN');
    }

    console.log('Sembrando datos reales de pruebas en PostgreSQL (agronex_v2)...');

    const explicitProducerPassword = options.producerPassword ?? process.env.SEED_PRODUCER_PASSWORD;
    const generatedProducerPassword = explicitProducerPassword
      ? undefined
      : generateTemporaryPassword(14);
    const seedPassword = explicitProducerPassword || generatedProducerPassword!;
    const explicitAdminPassword = options.adminPassword ?? process.env.ADMIN_PASSWORD;
    if (explicitProducerPassword !== undefined) {
      assertProvisionedPassword(explicitProducerPassword, 'SEED_PRODUCER_PASSWORD o producerPassword');
    }
    if (explicitAdminPassword !== undefined) {
      assertProvisionedPassword(explicitAdminPassword, 'ADMIN_PASSWORD o adminPassword');
    }

    const seedHash = await hashPassword(seedPassword);

    // 0. Tabla de auditoría del sistema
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

    // 1. Administrador inicial: preserva su hash salvo rotación explícita.
    const adminDni = process.env.ADMIN_DNI || '10000001';
    const existingAdminRes = await client.query(
      `SELECT id, password_hash FROM users WHERE dni = $1`,
      [adminDni]
    );
    let adminUserId: string;
    if (existingAdminRes.rows.length > 0) {
      const existingAdmin = existingAdminRes.rows[0];
      adminUserId = existingAdmin.id;
      if (explicitAdminPassword) {
        await client.query(
          `UPDATE users
           SET password_hash = $1,
               name = 'Ing. Administrador Agrícola',
               phone = '987654321',
               role = 'admin',
               is_active = TRUE
           WHERE dni = $2`,
          [await hashPassword(explicitAdminPassword), adminDni]
        );
      } else {
        if (!existingAdmin.password_hash?.startsWith('$2')) {
          throw new Error('El administrador existente no tiene hash bcrypt válido; provisione ADMIN_PASSWORD.');
        }
        await client.query(
          `UPDATE users
           SET name = 'Ing. Administrador Agrícola',
               phone = '987654321',
               role = 'admin',
               is_active = TRUE
           WHERE dni = $1`,
          [adminDni]
        );
      }
    } else {
      if (!explicitAdminPassword) {
        throw new Error(
          'ADMIN_PASSWORD o adminPassword es obligatorio para crear el administrador inicial; no existen credenciales por defecto.'
        );
      }
      adminUserId = 'aaaa0000-0000-4000-8000-000000000001';
      await client.query(
        `INSERT INTO users (id, dni, password_hash, name, phone, role, is_active)
         VALUES ($1, $2, $3, 'Ing. Administrador Agrícola', '987654321', 'admin', TRUE)`,
        [adminUserId, adminDni, await hashPassword(explicitAdminPassword)]
      );
    }

    // 2. Los 14 Productores Oficiales de Andarapa
    const producersData = [
      { id: 'c0000000-0000-4000-8000-000000000001', userId: 'bbbb0000-0000-4000-8000-000000000002', dni: '20000002', name: 'Don Fortunato Quispe Condori', phone: '984112233', comm: 'Huancas', sec: 'Chuspi', parcelName: 'Parcela Chuspi Alta', alt: 2850, areaM2: 12500, irr: 'GOTEO', lotCode: 'LOTE-AND-001', qr: '55555555-5555-4555-8555-555555555555', trees: 320, planted: 2021, variety: 'HASS', rootstock: 'Zutano', pre: 11, post: 24 },
      { id: 'c0000000-0000-4000-8000-000000000002', userId: 'bbbb0000-0000-4000-8000-000000000003', dni: '20000003', name: 'Benancio Alcarraz Rojas', phone: '983224455', comm: 'Huancas', sec: 'Centro', parcelName: 'Parcela Huancas Centro', alt: 2890, areaM2: 9800, irr: 'GOTEO', lotCode: 'LOTE-AND-002', qr: '55555555-5555-4555-8555-555555555556', trees: 250, planted: 2020, variety: 'HASS', rootstock: 'Topa Topa', pre: 12, post: 23 },
      { id: 'c0000000-0000-4000-8000-000000000003', userId: 'bbbb0000-0000-4000-8000-000000000004', dni: '20000004', name: 'Saturnino Cárdenas Vega', phone: '982335566', comm: 'Chuspi', sec: 'Valle Alto', parcelName: 'Parcela Valle Alto', alt: 2940, areaM2: 11200, irr: 'ASPERSION', lotCode: 'LOTE-AND-003', qr: '55555555-5555-4555-8555-555555555557', trees: 280, planted: 2019, variety: 'HASS', rootstock: 'Zutano', pre: 10, post: 25 },
      { id: 'c0000000-0000-4000-8000-000000000004', userId: 'bbbb0000-0000-4000-8000-000000000005', dni: '20000005', name: 'Teófila Mendoza Palomino', phone: '981446677', comm: 'Chuspi', sec: 'El Mirador', parcelName: 'Parcela El Mirador', alt: 2920, areaM2: 8600, irr: 'GOTEO', lotCode: 'LOTE-AND-004', qr: '55555555-5555-4555-8555-555555555558', trees: 220, planted: 2021, variety: 'HASS', rootstock: 'Duke 7', pre: 9, post: 22 },
      { id: 'c0000000-0000-4000-8000-000000000005', userId: 'bbbb0000-0000-4000-8000-000000000006', dni: '20000006', name: 'Celedonio Huamán Bendezú', phone: '980557788', comm: 'Andarapa Centro', sec: 'San Martín', parcelName: 'Parcela San Martín', alt: 2870, areaM2: 10500, irr: 'GOTEO', lotCode: 'LOTE-AND-005', qr: '55555555-5555-4555-8555-555555555559', trees: 270, planted: 2020, variety: 'HASS', rootstock: 'Topa Topa', pre: 11, post: 24 },
      { id: 'c0000000-0000-4000-8000-000000000006', userId: 'bbbb0000-0000-4000-8000-000000000007', dni: '20000007', name: 'Justina Vivanco Barrientos', phone: '979668899', comm: 'Andarapa Centro', sec: 'Santa Rosa', parcelName: 'Parcela Santa Rosa', alt: 2860, areaM2: 14000, irr: 'GOTEO', lotCode: 'LOTE-AND-006', qr: '55555555-5555-4555-8555-555555555560', trees: 350, planted: 2018, variety: 'HASS', rootstock: 'Zutano', pre: 13, post: 25 },
      { id: 'c0000000-0000-4000-8000-000000000007', userId: 'bbbb0000-0000-4000-8000-000000000008', dni: '20000008', name: 'Flabio Gómez Altamirano', phone: '978779900', comm: 'Tullpay', sec: 'Bajo', parcelName: 'Parcela Tullpay Bajo', alt: 2810, areaM2: 9200, irr: 'GRAVEDAD', lotCode: 'LOTE-AND-007', qr: '55555555-5555-4555-8555-555555555561', trees: 230, planted: 2021, variety: 'HASS', rootstock: 'Topa Topa', pre: 10, post: 23 },
      { id: 'c0000000-0000-4000-8000-000000000008', userId: 'bbbb0000-0000-4000-8000-000000000009', dni: '20000009', name: 'Primitiva Carrasco Lima', phone: '977880011', comm: 'Tullpay', sec: 'Alto', parcelName: 'Parcela Tullpay Alto', alt: 2950, areaM2: 7800, irr: 'ASPERSION', lotCode: 'LOTE-AND-008', qr: '55555555-5555-4555-8555-555555555562', trees: 200, planted: 2022, variety: 'HASS', rootstock: 'Duke 7', pre: 8, post: 21 },
      { id: 'c0000000-0000-4000-8000-000000000009', userId: 'bbbb0000-0000-4000-8000-000000000010', dni: '20000010', name: 'Bonifacio Pillaca Pérez', phone: '976991122', comm: 'Illanya', sec: 'Sector 1', parcelName: 'Parcela Illanya Uno', alt: 2880, areaM2: 10100, irr: 'GOTEO', lotCode: 'LOTE-AND-009', qr: '55555555-5555-4555-8555-555555555563', trees: 260, planted: 2020, variety: 'HASS', rootstock: 'Zutano', pre: 11, post: 24 },
      { id: 'c0000000-0000-4000-8000-000000000010', userId: 'bbbb0000-0000-4000-8000-000000000011', dni: '20000011', name: 'Herminia Gutiérrez Ramos', phone: '975002233', comm: 'Illanya', sec: 'Sector 2', parcelName: 'Parcela Illanya Dos', alt: 2890, areaM2: 8900, irr: 'GOTEO', lotCode: 'LOTE-AND-010', qr: '55555555-5555-4555-8555-555555555564', trees: 220, planted: 2021, variety: 'HASS', rootstock: 'Topa Topa', pre: 10, post: 22 },
      { id: 'c0000000-0000-4000-8000-000000000011', userId: 'bbbb0000-0000-4000-8000-000000000012', dni: '20000012', name: 'Nemesio Sauñe Ccahuana', phone: '974113344', comm: 'Huancas', sec: 'Cuchicancha', parcelName: 'Parcela Cuchicancha', alt: 2910, areaM2: 12000, irr: 'GOTEO', lotCode: 'LOTE-AND-011', qr: '55555555-5555-4555-8555-555555555565', trees: 310, planted: 2019, variety: 'HASS', rootstock: 'Zutano', pre: 12, post: 25 },
      { id: 'c0000000-0000-4000-8000-000000000012', userId: 'bbbb0000-0000-4000-8000-000000000013', dni: '20000013', name: 'Rosalía Yupanqui Allcca', phone: '973224455', comm: 'Chuspi', sec: 'La Florida', parcelName: 'Parcela La Florida', alt: 2900, areaM2: 9500, irr: 'ASPERSION', lotCode: 'LOTE-AND-012', qr: '55555555-5555-4555-8555-555555555566', trees: 240, planted: 2020, variety: 'HASS', rootstock: 'Topa Topa', pre: 10, post: 23 },
      { id: 'c0000000-0000-4000-8000-000000000013', userId: 'bbbb0000-0000-4000-8000-000000000014', dni: '20000014', name: 'Wenceslao Cuadros Meza', phone: '972335566', comm: 'Andarapa Centro', sec: 'Progreso', parcelName: 'Parcela Progreso', alt: 2860, areaM2: 11800, irr: 'GOTEO', lotCode: 'LOTE-AND-013', qr: '55555555-5555-4555-8555-555555555567', trees: 290, planted: 2019, variety: 'HASS', rootstock: 'Zutano', pre: 11, post: 24 },
      { id: 'c0000000-0000-4000-8000-000000000014', userId: 'bbbb0000-0000-4000-8000-000000000015', dni: '20000015', name: 'Epifania Miranda Valenzuela', phone: '971446677', comm: 'Tullpay', sec: 'Pampa', parcelName: 'Parcela La Pampa', alt: 2830, areaM2: 8500, irr: 'GRAVEDAD', lotCode: 'LOTE-AND-014', qr: '55555555-5555-4555-8555-555555555568', trees: 210, planted: 2021, variety: 'HASS', rootstock: 'Topa Topa', pre: 9, post: 22 },
    ];

    for (const p of producersData) {
      // 2.1 Usuario
      await client.query(`
        INSERT INTO users (id, dni, password_hash, name, phone, role, is_active)
        VALUES ($1, $2, $3, $4, $5, 'productor', TRUE)
        ON CONFLICT (dni) DO UPDATE SET
          name = EXCLUDED.name,
          phone = EXCLUDED.phone,
          password_hash = EXCLUDED.password_hash,
          is_active = EXCLUDED.is_active;
      `, [p.userId, p.dni, seedHash, p.name, p.phone]);

      // 2.2 Productor
      await client.query(`
        INSERT INTO producers (id, user_id, community, sector, status)
        VALUES ($1, $2, $3, $4, 'ACTIVO')
        ON CONFLICT (user_id) DO UPDATE SET
          community = EXCLUDED.community,
          sector = EXCLUDED.sector,
          status = EXCLUDED.status;
      `, [p.id, p.userId, p.comm, p.sec]);

      // 2.3 Parcela
      const parcelId = 'd' + p.id.substring(1);
      await client.query(`
        INSERT INTO parcels (id, producer_id, name, latitude, longitude, altitude_msnm, total_area_m2, irrigation_type, status)
        VALUES ($1, $2, $3, -13.5823, -73.3541, $4, $5, $6, 'ACTIVA')
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          altitude_msnm = EXCLUDED.altitude_msnm,
          total_area_m2 = EXCLUDED.total_area_m2;
      `, [parcelId, p.id, p.parcelName, p.alt, p.areaM2, p.irr]);

      // 2.4 Lote
      const lotId = 'e' + p.id.substring(1);
      await client.query(`
        INSERT INTO lots (id, parcel_id, producer_id, code, variety, rootstock, tree_count, year_planted, area_m2, qr_token, is_public_trace_active, status)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, TRUE, 'ACTIVO')
        ON CONFLICT (code) DO UPDATE SET
          tree_count = EXCLUDED.tree_count,
          area_m2 = EXCLUDED.area_m2;
      `, [lotId, parcelId, p.id, p.lotCode, p.variety, p.rootstock, p.trees, p.planted, p.areaM2 * 0.4, p.qr]);

      // 2.5 Evaluaciones Pretest y Postest (SPSS)
      const preAssId = 'a1' + p.id.substring(2);
      const postAssId = 'a2' + p.id.substring(2);
      await client.query(`
        INSERT INTO research_assessments (id, producer_id, instrument_type, phase, responses, total_score, evaluated_at, evaluated_by)
        VALUES ($1, $2, 'VD_GESTION_AGRICOLA', 'PRETEST', '{"q1": 2, "q2": 2, "q3": 2, "q4": 2, "q5": 2}', $3, '2024-03-01T10:00:00Z', $4)
        ON CONFLICT (id) DO NOTHING;
      `, [preAssId, p.id, p.pre, adminUserId]);

      await client.query(`
        INSERT INTO research_assessments (id, producer_id, instrument_type, phase, responses, total_score, evaluated_at, evaluated_by)
        VALUES ($1, $2, 'VD_GESTION_AGRICOLA', 'POSTEST', '{"q1": 5, "q2": 5, "q3": 5, "q4": 5, "q5": 4}', $3, '2024-11-15T15:00:00Z', $4)
        ON CONFLICT (id) DO NOTHING;
      `, [postAssId, p.id, p.post, adminUserId]);
    }

    // 2.6 Registrar auditoría del sembrado
    await client.query(
      `
      INSERT INTO system_audit_logs (id, action, new_mode, executed_by, reason, details)
      VALUES ($1, 'SEED_EXECUTED', 'PRUEBAS', 'Sistema', 'Sembrado completo de pruebas', 'Sembrados N=14 productores con parcelas, lotes, evaluaciones SPSS y administrador.');
    `,
      [crypto.randomUUID()]
    );

    if (shouldRelease) {
      await client.query('COMMIT');
    }
    console.log('[OK] Base de datos real sembrada exitosamente con N=14 productores, parcelas, lotes y SPSS.');
    return {
      ok: true,
      mode: 'PRUEBAS',
      message: 'Base de datos sembrada con datos de prueba (N=14 productores).',
      generatedProducerPassword,
    };
  } catch (err) {
    if (shouldRelease) {
      await client.query('ROLLBACK');
    }
    console.error('[ERROR] Error al sembrar base de datos:', errorMessage(err));
    throw err;
  } finally {
    if (shouldRelease) {
      client.release();
    }
  }
}

if (import.meta.main) {
  if (!process.env.SEED_PRODUCER_PASSWORD) {
    console.error('[ERROR] SEED_PRODUCER_PASSWORD es obligatorio para sembrar datos demo por CLI; no existen credenciales por defecto.');
    process.exit(1);
  }
  seedDatabase().then(() => process.exit(0)).catch(() => process.exit(1));
}
