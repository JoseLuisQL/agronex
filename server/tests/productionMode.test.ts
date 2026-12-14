// server/tests/productionMode.test.ts
// Pruebas automatizadas para Conmutacion de Modo Produccion y Despliegue Docker Compose
// Fulfills: VAL-PRODMODE-001 y VAL-PRODMODE-002

import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import fs from 'fs';
import path from 'path';
import { app } from '../src/index';
import { pool, withTx, setCustomWithTx } from '../src/db';
import { seedProductionDatabase } from '../src/seedProduction';
import { seedDatabase } from '../src/seedAll';
import { ensureAuditLogsTable } from '../src/routes/system';
import { acquireDbTestMutex, type DbTestMutexRelease } from './helpers/dbTestMutex';

const TEST_ADMIN_PASSWORD = `TestAdmin-${crypto.randomUUID()}`;

async function expectRejectsWithMessage(promise: Promise<unknown>, message: string) {
  let caught: unknown;
  try {
    await promise;
  } catch (error) {
    caught = error;
  }
  expect(caught).toBeDefined();
  const errorMessage = caught instanceof Error ? caught.message : String(caught);
  expect(errorMessage).toContain(message);
}

async function provisionTestAdmin() {
  return seedProductionDatabase({
    adminDni: '10000001',
    adminName: 'Ing. Administrador Andarapa',
    adminPassword: TEST_ADMIN_PASSWORD,
  });
}

describe('VAL-PRODMODE-001: Conmutacion a Produccion Limpia sin fallos SQL ni colisiones de claves primarias', () => {
  let releaseDbTestMutex: DbTestMutexRelease | undefined;

  beforeEach(async () => {
    releaseDbTestMutex = await acquireDbTestMutex();
    setCustomWithTx(null);
  });

  afterEach(async () => {
    setCustomWithTx(null);
    await releaseDbTestMutex?.();
    releaseDbTestMutex = undefined;
  });

  it('1.1. seedProduction.ts no referencia tabla inexistente evidence_uploads y elimina de evidences antes de activities', () => {
    const seedProdPath = path.resolve(__dirname, '../src/seedProduction.ts');
    const content = fs.readFileSync(seedProdPath, 'utf-8');

    // Debe eliminar de evidences
    expect(content).toContain('DELETE FROM evidences;');
    // No debe contener evidence_uploads
    expect(content).not.toContain('evidence_uploads');

    // Debe eliminar evidences antes de activities para respetar la FK ON DELETE RESTRICT
    const evidencesIndex = content.indexOf('DELETE FROM evidences;');
    const activitiesIndex = content.indexOf('DELETE FROM activities;');
    expect(evidencesIndex).toBeGreaterThan(-1);
    expect(activitiesIndex).toBeGreaterThan(-1);
    expect(evidencesIndex).toBeLessThan(activitiesIndex);
  });

  it('1.2. seedProductionDatabase inicializa correctamente el modo produccion limpia en la base de datos real', async () => {
    const result = await provisionTestAdmin();

    expect(result.ok).toBe(true);
    expect(result.mode).toBe('PRODUCCION');
    expect(result.admin.dni).toBe('10000001');

    // Verificar en la BD que productores fueron limpiados pero el admin permanece
    const prodRes = await pool.query('SELECT COUNT(*) as count FROM producers');
    expect(Number(prodRes.rows[0].count)).toBe(0);

    const userRes = await pool.query("SELECT dni, role FROM users WHERE role = 'admin'");
    expect(userRes.rows.length).toBeGreaterThan(0);
    expect(userRes.rows.some((u: any) => u.dni === '10000001')).toBe(true);
  });

  it('1.3. seedProductionDatabase es idempotente y no genera colisiones de clave primaria users_pkey al ejecutarse repetidas veces', async () => {
    // Primera ejecucion
    const res1 = await provisionTestAdmin();
    expect(res1.ok).toBe(true);

    // Segunda ejecucion consecutiva (mismo DNI)
    const res2 = await provisionTestAdmin();
    expect(res2.ok).toBe(true);

    // Tercera ejecucion con DNI secundario cuando el admin previo existe
    const res3 = await seedProductionDatabase({
      adminDni: '99887766',
      adminName: 'Admin Secundario',
      adminPassword: `TestAdminSecondary-${crypto.randomUUID()}`,
    });
    expect(res3.ok).toBe(true);
    expect(res3.admin.dni).toBe('99887766');

    // Verificar que no hubo error users_pkey y ambos usuarios tienen IDs unicos
    const adminsRes = await pool.query("SELECT id, dni FROM users WHERE role = 'admin'");
    const ids = adminsRes.rows.map((u: any) => u.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(ids.length);
  });

  it('1.3a. el servidor valida MEDIA_SIGNING_SECRET al arrancar cuando es obligatorio o esta configurado', () => {
    const indexPath = path.resolve(__dirname, '../src/index.ts');
    const content = fs.readFileSync(indexPath, 'utf-8');
    expect(content).toContain("process.env.NODE_ENV === 'production'");
    expect(content).toContain('process.env.MEDIA_SIGNING_SECRET !== undefined');
    expect(content).toContain('getMediaSigningSecret();');
  });

  it('1.3b. seedProductionDatabase rechaza crear un administrador inicial sin contraseña explícita', async () => {
    let unusedDni = '99999998';
    const existingDni = await pool.query('SELECT 1 FROM users WHERE dni = $1', [unusedDni]);
    if (existingDni.rowCount && existingDni.rowCount > 0) {
      unusedDni = '99999997';
    }
    const previousAdminPassword = process.env.ADMIN_PASSWORD;
    delete process.env.ADMIN_PASSWORD;
    try {
      await expectRejectsWithMessage(
        seedProductionDatabase({
          adminDni: unusedDni,
          adminName: 'Administrador Sin Provision',
        }),
        'ADMIN_PASSWORD o adminPassword es obligatorio'
      );
    } finally {
      if (previousAdminPassword !== undefined) {
        process.env.ADMIN_PASSWORD = previousAdminPassword;
      }
    }
  });

  it('1.3c. sembrados rechazan contraseñas explícitas débiles antes de mutar datos', async () => {
    await expectRejectsWithMessage(
      seedProductionDatabase({
        adminDni: '10000001',
        adminName: 'Ing. Administrador Andarapa',
        adminPassword: 'corta',
      }),
      'al menos 8 caracteres'
    );

    await expectRejectsWithMessage(
      seedDatabase({
        producerPassword: 'corta',
      }),
      'al menos 8 caracteres'
    );

    await expectRejectsWithMessage(
      seedProductionDatabase({
        adminDni: '10000001',
        adminName: 'Ing. Administrador Andarapa',
        adminPassword: '',
      }),
      'al menos 8 caracteres'
    );

    await expectRejectsWithMessage(
      seedDatabase({
        producerPassword: '',
      }),
      'al menos 8 caracteres'
    );
  });

  it('1.3d. un administrador heredado con hash no bcrypt exige rotación explícita', async () => {
    const legacyDni = '99999996';
    const legacyPlaintext = `LegacyPlain-${crypto.randomUUID()}`;
    await pool.query('DELETE FROM users WHERE dni = $1', [legacyDni]);
    await pool.query(
      `INSERT INTO users (id, dni, password_hash, name, phone, role, is_active)
       VALUES ($1, $2, $3, 'Admin Legado', '987654321', 'admin', TRUE)`,
      [crypto.randomUUID(), legacyDni, legacyPlaintext]
    );

    const previousAdminPassword = process.env.ADMIN_PASSWORD;
    delete process.env.ADMIN_PASSWORD;
    try {
      await expectRejectsWithMessage(
        seedProductionDatabase({
          adminDni: legacyDni,
          adminName: 'Admin Legado',
        }),
        'hash bcrypt válido'
      );
    } finally {
      if (previousAdminPassword !== undefined) {
        process.env.ADMIN_PASSWORD = previousAdminPassword;
      }
      await pool.query('DELETE FROM users WHERE dni = $1', [legacyDni]);
    }
  });

  it('1.4. ensureAuditLogsTable es idempotente y garantiza la existencia de system_audit_logs', async () => {
    await withTx(async (client) => {
      await ensureAuditLogsTable(client);

      const checkRes = await client.query(`
        SELECT column_name, data_type
        FROM information_schema.columns
        WHERE table_name = 'system_audit_logs'
      `);
      expect(checkRes.rows.length).toBeGreaterThan(0);
      const cols = checkRes.rows.map((r: any) => r.column_name);
      expect(cols).toContain('id');
      expect(cols).toContain('action');
      expect(cols).toContain('new_mode');
      expect(cols).toContain('executed_by');
      expect(cols).toContain('created_at');
    });
  });

  it('1.5a. POST /api/system/mode rechaza PRODUCCION sin frase de confirmacion explícita', async () => {
    await provisionTestAdmin();
    const loginRes = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dni: '10000001',
        password: TEST_ADMIN_PASSWORD,
      }),
    });
    expect(loginRes.status).toBe(200);
    const loginJson = await loginRes.json();

    const modeRes = await app.request('/api/system/mode', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-AGRO-Token': loginJson.token,
      },
      body: JSON.stringify({
        mode: 'PRODUCCION',
        reason: 'Intento sin confirmacion',
      }),
    });

    expect(modeRes.status).toBe(400);
    const modeJson = await modeRes.json();
    expect(modeJson.ok).toBe(false);
    expect(modeJson.error).toContain('PRODUCCION_CONFIRM');
  });

  it('1.5. POST /api/system/mode conmuta a PRODUCCION y registra auditoria en system_audit_logs', async () => {
    await provisionTestAdmin();
    // Autenticar primero como admin para obtener sesion
    const loginRes = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dni: '10000001',
        password: TEST_ADMIN_PASSWORD,
      }),
    });
    expect(loginRes.status).toBe(200);
    const loginJson = await loginRes.json();
    const adminToken = loginJson.token;
    expect(adminToken).toBeDefined();

    const rotatedAdminPassword = `RotatedAdmin-${crypto.randomUUID()}`;

    const weakPasswordRes = await app.request('/api/system/mode', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-AGRO-Token': adminToken,
      },
      body: JSON.stringify({
        mode: 'PRODUCCION',
        confirmToken: 'PRODUCCION_CONFIRM',
        adminPassword: 'corto',
      }),
    });
    expect(weakPasswordRes.status).toBe(400);

    // Conmutar a PRODUCCION rotando explícitamente la credencial administrativa heredada
    const modeRes = await app.request('/api/system/mode', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-AGRO-Token': adminToken,
      },
      body: JSON.stringify({
        mode: 'PRODUCCION',
        reason: 'Pase a produccion limpia verificado por test automatizado',
        confirmToken: 'PRODUCCION_CONFIRM',
        adminPassword: rotatedAdminPassword,
      }),
    });

    expect(modeRes.status).toBe(200);
    const modeJson = await modeRes.json();
    expect(modeJson.ok).toBe(true);
    expect(modeJson.mode).toBe('PRODUCCION');

    const oldLoginRes = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dni: '10000001',
        password: TEST_ADMIN_PASSWORD,
      }),
    });
    expect(oldLoginRes.status).toBe(401);

    const rotatedLoginRes = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dni: '10000001',
        password: rotatedAdminPassword,
      }),
    });
    expect(rotatedLoginRes.status).toBe(200);

    // Verificar registro de auditoria
    const auditRes = await pool.query(
      `SELECT * FROM system_audit_logs WHERE action = 'SWITCH_MODE' AND new_mode = 'PRODUCCION' ORDER BY created_at DESC LIMIT 1`
    );
    expect(auditRes.rows.length).toBe(1);
    const log = auditRes.rows[0];
    expect(log.action).toBe('SWITCH_MODE');
    expect(log.new_mode).toBe('PRODUCCION');
    expect(log.reason).toBe('Pase a produccion limpia verificado por test automatizado');
  });

  it('1.6. POST /api/system/mode permite volver a PRUEBAS restaurando los N=14 productores', async () => {
    await provisionTestAdmin();
    const loginRes = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dni: '10000001',
        password: TEST_ADMIN_PASSWORD,
      }),
    });
    expect(loginRes.status).toBe(200);
    const loginJson = await loginRes.json();
    const adminToken = loginJson.token;

    const previousSeedPassword = process.env.SEED_PRODUCER_PASSWORD;
    delete process.env.SEED_PRODUCER_PASSWORD;
    let modeRes: Response;
    try {
      modeRes = await app.request('/api/system/mode', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-AGRO-Token': adminToken,
        },
        body: JSON.stringify({
          mode: 'PRUEBAS',
          reason: 'Restablecimiento de entorno de pruebas N=14',
        }),
      });
    } finally {
      if (previousSeedPassword !== undefined) {
        process.env.SEED_PRODUCER_PASSWORD = previousSeedPassword;
      }
    }

    expect(modeRes!.status).toBe(200);
    const modeJson = await modeRes!.json();
    expect(modeJson.ok).toBe(true);
    expect(modeJson.mode).toBe('PRUEBAS');
    expect(modeJson.generatedProducerPassword).toMatch(/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz]{14}$/);

    const producerLoginRes = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dni: '20000002',
        password: modeJson.generatedProducerPassword,
      }),
    });
    expect(producerLoginRes.status).toBe(200);

    const wrongProducerLoginRes = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dni: '20000002',
        password: `WrongSeed-${crypto.randomUUID()}`,
      }),
    });
    expect(wrongProducerLoginRes.status).toBe(401);

    // Verificar que los 14 productores fueron restablecidos
    const prodRes = await pool.query('SELECT COUNT(*) as count FROM producers');
    expect(Number(prodRes.rows[0].count)).toBe(14);
  });
});

describe('VAL-PRODMODE-002: Despliegue de produccion con variables de entorno normalizadas y CORS configurado', () => {
  const prodComposePath = path.resolve(__dirname, '../../docker-compose.prod.yml');
  const prodComposeContent = fs.readFileSync(prodComposePath, 'utf-8');
  const devComposePath = path.resolve(__dirname, '../../docker-compose.yml');
  const devComposeContent = fs.readFileSync(devComposePath, 'utf-8');
  const envExampleContent = fs.readFileSync(path.resolve(__dirname, '../../.env.example'), 'utf-8');

  it('2.0. entornos docker y plantillas no contienen credenciales de base de datos por defecto', () => {
    const legacyDbPassword = ['agronex', 'pass'].join('_');
    expect(devComposeContent).toContain('POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?POSTGRES_PASSWORD_REQUERIDO}');
    expect(devComposeContent).not.toContain(legacyDbPassword);
    expect(prodComposeContent).not.toContain(legacyDbPassword);
    expect(envExampleContent).not.toContain(legacyDbPassword);
    expect(envExampleContent).toContain('POSTGRES_PASSWORD=');
    expect(envExampleContent).toContain('MEDIA_SIGNING_SECRET=');
  });

  it('2.1. docker-compose.prod.yml define POSTGRES_PASSWORD y POSTGRES_USER sin usar DB_USER ni DB_PASSWORD', () => {
    // Debe usar POSTGRES_USER
    expect(prodComposeContent).toContain('POSTGRES_USER: ${POSTGRES_USER:-agronex}');
    // Debe usar POSTGRES_PASSWORD
    expect(prodComposeContent).toContain('POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?Se requiere POSTGRES_PASSWORD segura para producción}');
    // Debe usar POSTGRES_DB
    expect(prodComposeContent).toContain('POSTGRES_DB: ${POSTGRES_DB:-agronex_db}');

    // No debe usar DB_USER ni DB_PASSWORD ni DB_NAME
    expect(prodComposeContent).not.toContain('${DB_USER');
    expect(prodComposeContent).not.toContain('${DB_PASSWORD');
    expect(prodComposeContent).not.toContain('${DB_NAME');
  });

  it('2.2. docker-compose.prod.yml define CORS_ORIGINS, PUBLIC_TRACE_URL y firma de medios en agronex-api', () => {
    expect(prodComposeContent).toContain('CORS_ORIGINS:');
    expect(prodComposeContent).toContain('PUBLIC_TRACE_URL:');
    expect(prodComposeContent).toContain('MEDIA_SIGNING_SECRET: ${MEDIA_SIGNING_SECRET:?Se requiere MEDIA_SIGNING_SECRET segura para producción}');
    expect(prodComposeContent).toContain('${CORS_ORIGINS');
    expect(prodComposeContent).toContain('${PUBLIC_TRACE_URL');
  });

  it('2.3. docker-compose.prod.yml alinea la cadena DATABASE_URL con POSTGRES_USER y POSTGRES_PASSWORD', () => {
    expect(prodComposeContent).toContain(
      'DATABASE_URL: ${DATABASE_URL:-postgresql://${POSTGRES_USER:-agronex}:${POSTGRES_PASSWORD}@agronex-db:5432/${POSTGRES_DB:-agronex_db}}'
    );
  });

  it('2.4. healthcheck de agronex-db en docker-compose.prod.yml utiliza variables POSTGRES_USER y POSTGRES_DB', () => {
    expect(prodComposeContent).toContain('pg_isready -U $${POSTGRES_USER} -d $${POSTGRES_DB}');
  });
});
