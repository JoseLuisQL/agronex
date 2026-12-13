// server/tests/evidenceAccessIntegration.test.ts
// Integración real con PostgreSQL de la revalidación dinámica de evidencias públicas.

import { afterAll, afterEach, beforeEach, describe, expect, it } from 'bun:test';
import bcrypt from 'bcryptjs';
import { ensureSchemaMigrated, pool, setCustomWithTx } from '../src/db';
import { canServePublicLotEvidence } from '../src/security/evidenceAccess';
import { acquireDbTestMutex, type DbTestMutexRelease } from './helpers/dbTestMutex';

describe('Revalidación dinámica SQL de evidencias públicas', () => {
  let releaseDbTestMutex: DbTestMutexRelease | undefined;

  beforeEach(async () => {
    releaseDbTestMutex = await acquireDbTestMutex();
    setCustomWithTx(null);
  });

  afterEach(async () => {
    await releaseDbTestMutex?.();
    releaseDbTestMutex = undefined;
  });

  const userId = crypto.randomUUID();
  const producerId = crypto.randomUUID();
  const parcelId = crypto.randomUUID();
  const lotId = crypto.randomUUID();
  const activityId = crypto.randomUUID();
  const evidenceId = crypto.randomUUID();
  const dni = `79${String(Math.floor(Math.random() * 1000000)).padStart(6, '0')}`;
  const canonicalPath = `/uploads/${lotId}/${evidenceId}.jpg`;
  const passwordHash = bcrypt.hashSync(`Integration-${crypto.randomUUID()}`, 10);

  afterAll(async () => {
    await pool.query('DELETE FROM evidences WHERE id = $1', [evidenceId]).catch(() => undefined);
    await pool.query('DELETE FROM activities WHERE id = $1', [activityId]).catch(() => undefined);
    await pool.query('DELETE FROM lots WHERE id = $1', [lotId]).catch(() => undefined);
    await pool.query('DELETE FROM parcels WHERE id = $1', [parcelId]).catch(() => undefined);
    await pool.query('DELETE FROM producers WHERE id = $1', [producerId]).catch(() => undefined);
    await pool.query('DELETE FROM users WHERE id = $1', [userId]).catch(() => undefined);
  });

  it('autoriza solo evidencia aprobada, subida, canonical y con lote publicado', async () => {
    await ensureSchemaMigrated();

    await pool.query(
      `INSERT INTO users (id, dni, password_hash, name, role, is_active)
       VALUES ($1, $2, $3, 'Productor Integración', 'productor', TRUE)`,
      [userId, dni, passwordHash]
    );
    await pool.query(
      `INSERT INTO producers (id, user_id, community, sector, status)
       VALUES ($1, $2, 'Huancas', 'Chuspi', 'ACTIVO')`,
      [producerId, userId]
    );
    await pool.query(
      `INSERT INTO parcels (id, producer_id, name, latitude, longitude, altitude_msnm, total_area_m2, irrigation_type, status)
       VALUES ($1, $2, 'Parcela Integración', -13.7, -73.4, 2850, 1000, 'ASPERSION', 'ACTIVA')`,
      [parcelId, producerId]
    );
    await pool.query(
      `INSERT INTO lots (id, parcel_id, producer_id, code, variety, rootstock, tree_count, year_planted, area_m2, qr_token, is_public_trace_active, status)
       VALUES ($1, $2, $3, $4, 'HASS', 'Mexicano', 10, 2024, 500, $5, TRUE, 'ACTIVO')`,
      [lotId, parcelId, producerId, `INT-${crypto.randomUUID().slice(0, 8)}`, crypto.randomUUID()]
    );
    await pool.query(
      `INSERT INTO activities (id, lot_id, producer_id, type, date, specific_data)
       VALUES ($1, $2, $3, 'RIEGO', CURRENT_DATE, '{}'::jsonb)`,
      [activityId, lotId, producerId]
    );
    await pool.query(
      `INSERT INTO evidences (id, activity_id, lot_id, remote_url, upload_status, caption, captured_at, audit_status)
       VALUES ($1, $2, $3, $4, 'UPLOADED', 'Evidencia integral', NOW(), 'APROBADO')`,
      [evidenceId, activityId, lotId, canonicalPath]
    );

    expect(await canServePublicLotEvidence(lotId, evidenceId, canonicalPath)).toBe(true);
    expect(
      await canServePublicLotEvidence(lotId, evidenceId, `/uploads/${lotId}/${crypto.randomUUID()}.jpg`)
    ).toBe(false);

    await pool.query('UPDATE lots SET is_public_trace_active = FALSE WHERE id = $1', [lotId]);
    expect(await canServePublicLotEvidence(lotId, evidenceId, canonicalPath)).toBe(false);

    await pool.query('UPDATE lots SET is_public_trace_active = TRUE WHERE id = $1', [lotId]);
    await pool.query("UPDATE evidences SET audit_status = 'RECHAZADO' WHERE id = $1", [evidenceId]);
    expect(await canServePublicLotEvidence(lotId, evidenceId, canonicalPath)).toBe(false);

    await pool.query("UPDATE evidences SET audit_status = 'APROBADO' WHERE id = $1", [evidenceId]);
    await pool.query('UPDATE activities SET deleted_at = NOW() WHERE id = $1', [activityId]);
    expect(await canServePublicLotEvidence(lotId, evidenceId, canonicalPath)).toBe(false);
  });
});
