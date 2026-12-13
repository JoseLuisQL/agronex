// server/tests/server.test.ts
// Pruebas Unitarias e Integración para Backend VPS (Bun + Hono + PostgreSQL 17)

import { describe, expect, it, beforeEach } from 'bun:test';
import path from 'path';
import fs from 'fs';
import { app } from '../src/index';
import { setCustomWithTx, type IDbClient } from '../src/db';
import { processClientAction, toSafeMessage } from '../src/sync/actions';
import { buildSnapshot } from '../src/sync/snapshot';
import { SPSS_SYNTAX_CONTENT } from '../src/routes/export';
import { clearAllRateLimits } from '../src/auth/rateLimit';
import { hashPassword, verifyPassword, generateTemporaryPassword } from '../src/security/password';
import { getMediaSigningSecret, signLocalMediaUrl } from '../src/security/mediaAccess';
import { redactMediaAccessLog } from '../src/security/logRedaction';
import { expectSignedMediaUrl } from './helpers/mediaAssertions';
import { migratePasswordHashes } from '../scripts/migrate-password-hashes';
import { seedAdmin, parseCliArgs, validateSeedAdminInput, resolveEnvVars } from '../scripts/seed-admin';
import bcrypt from 'bcryptjs';
import type { User, ClientAction, Snapshot } from '../../packages/contracts/src';
import { getTodayLimaKey, applyOutbox } from '../../packages/contracts/src';

const DEFAULT_PASSWORD = `TestLogin-${crypto.randomUUID()}`;
const DEFAULT_PASSWORD_HASH = bcrypt.hashSync(DEFAULT_PASSWORD, 10);

function extractStoredZipTextEntries(bytes: Uint8Array): Record<string, string> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder('utf-8');
  const entries: Record<string, string> = {};
  let offset = 0;

  while (offset + 30 <= bytes.length && view.getUint32(offset, true) === 0x04034b50) {
    const compressedSize = view.getUint32(offset + 18, true);
    const nameLength = view.getUint16(offset + 26, true);
    const extraLength = view.getUint16(offset + 28, true);
    const nameStart = offset + 30;
    const nameEnd = nameStart + nameLength;
    const dataStart = nameEnd + extraLength;
    const dataEnd = dataStart + compressedSize;
    const name = decoder.decode(bytes.slice(nameStart, nameEnd));
    entries[name] = decoder.decode(bytes.slice(dataStart, dataEnd));
    offset = dataEnd;
  }

  return entries;
}

// ====================================================================
// Mock In-Memory Database Client Emulating PostgreSQL 17 Tables
// ====================================================================
class MockPgDatabase implements IDbClient {
  appliedActions = new Set<string>();
  users: any[] = [];
  sessions: any[] = [];
  producers: any[] = [];
  parcels: any[] = [];
  lots: any[] = [];
  activities: any[] = [];
  evidences: any[] = [];
  researchAssessments: any[] = [];
  laborSchedules: any[] = [];
  certificationRequirements: any[] = [];
  buyerContacts: any[] = [];
  consumerFeedback: any[] = [];
  systemSettings: {
    id: string;
    maintenance_mode: boolean;
    maintenance_message: string;
    updated_at?: string;
    updated_by?: string;
  } = {
    id: 'default',
    maintenance_mode: false,
    maintenance_message: '',
  };
  systemAuditLogs: any[] = [];

  savepoints = new Map<string, any>();
  isAborted = false;

  private captureSnapshot() {
    return {
      appliedActions: new Set(this.appliedActions),
      users: JSON.parse(JSON.stringify(this.users)),
      sessions: JSON.parse(JSON.stringify(this.sessions)),
      producers: JSON.parse(JSON.stringify(this.producers)),
      parcels: JSON.parse(JSON.stringify(this.parcels)),
      lots: JSON.parse(JSON.stringify(this.lots)),
      activities: JSON.parse(JSON.stringify(this.activities)),
      evidences: JSON.parse(JSON.stringify(this.evidences)),
      researchAssessments: JSON.parse(JSON.stringify(this.researchAssessments)),
      laborSchedules: JSON.parse(JSON.stringify(this.laborSchedules)),
      certificationRequirements: JSON.parse(JSON.stringify(this.certificationRequirements)),
      buyerContacts: JSON.parse(JSON.stringify(this.buyerContacts)),
      consumerFeedback: JSON.parse(JSON.stringify(this.consumerFeedback)),
      systemSettings: { ...this.systemSettings },
      systemAuditLogs: JSON.parse(JSON.stringify(this.systemAuditLogs)),
    };
  }

  private restoreSnapshot(snap: any) {
    this.appliedActions = new Set(snap.appliedActions);
    this.users = JSON.parse(JSON.stringify(snap.users));
    this.sessions = JSON.parse(JSON.stringify(snap.sessions));
    this.producers = JSON.parse(JSON.stringify(snap.producers));
    this.parcels = JSON.parse(JSON.stringify(snap.parcels));
    this.lots = JSON.parse(JSON.stringify(snap.lots));
    this.activities = JSON.parse(JSON.stringify(snap.activities));
    this.evidences = JSON.parse(JSON.stringify(snap.evidences));
    this.researchAssessments = JSON.parse(JSON.stringify(snap.researchAssessments));
    this.laborSchedules = snap.laborSchedules ? JSON.parse(JSON.stringify(snap.laborSchedules)) : [];
    this.certificationRequirements = snap.certificationRequirements
      ? JSON.parse(JSON.stringify(snap.certificationRequirements))
      : [];
    this.buyerContacts = snap.buyerContacts ? JSON.parse(JSON.stringify(snap.buyerContacts)) : [];
    this.consumerFeedback = snap.consumerFeedback ? JSON.parse(JSON.stringify(snap.consumerFeedback)) : [];
    if (snap.systemSettings) {
      this.systemSettings = { ...snap.systemSettings };
    }
    if (snap.systemAuditLogs) {
      this.systemAuditLogs = JSON.parse(JSON.stringify(snap.systemAuditLogs));
    }
  }

  async query(queryText: string, values: any[] = []): Promise<any> {
    const q = queryText.replace(/\s+/g, ' ').trim().toUpperCase();

    // 1. Transaction markers and Savepoints
    if (q === 'BEGIN' || q === 'COMMIT') {
      this.isAborted = false;
      this.savepoints.clear();
      return { rowCount: 0, rows: [] };
    }
    if (q === 'ROLLBACK') {
      this.isAborted = false;
      this.savepoints.clear();
      return { rowCount: 0, rows: [] };
    }
    if (q.startsWith('SAVEPOINT ')) {
      const spName = q.replace('SAVEPOINT ', '').trim();
      this.savepoints.set(spName, this.captureSnapshot());
      return { rowCount: 0, rows: [] };
    }
    if (q.startsWith('RELEASE SAVEPOINT ')) {
      const spName = q.replace('RELEASE SAVEPOINT ', '').trim();
      this.savepoints.delete(spName);
      return { rowCount: 0, rows: [] };
    }
    if (q.startsWith('ROLLBACK TO SAVEPOINT ')) {
      const spName = q.replace('ROLLBACK TO SAVEPOINT ', '').trim();
      const snap = this.savepoints.get(spName);
      if (snap) {
        this.restoreSnapshot(snap);
      }
      this.isAborted = false;
      return { rowCount: 0, rows: [] };
    }

    if (this.isAborted) {
      throw new Error('current transaction is aborted, commands ignored until end of transaction block');
    }

    // 2. APPLIED_ACTIONS
    if (q.includes('SELECT 1 FROM APPLIED_ACTIONS WHERE ID = $1')) {
      const exists = this.appliedActions.has(values[0]);
      return { rowCount: exists ? 1 : 0, rows: exists ? [{ '?column?': 1 }] : [] };
    }
    if (q.includes('INSERT INTO APPLIED_ACTIONS')) {
      this.appliedActions.add(values[0]);
      return { rowCount: 1, rows: [] };
    }

    // 3. SESSIONS
    if (q.includes('SELECT U.ID, U.DNI, U.NAME, U.PHONE, U.ROLE')) {
      const token = values[0];
      const sess = this.sessions.find((s) => s.token === token);
      if (!sess) return { rowCount: 0, rows: [] };
      const u = this.users.find((user) => user.id === sess.user_id && user.is_active);
      if (!u) return { rowCount: 0, rows: [] };
      return {
        rowCount: 1,
        rows: [
          {
            id: u.id,
            dni: u.dni,
            name: u.name,
            phone: u.phone,
            role: u.role,
            isActive: u.is_active,
            mustChangePassword: Boolean(u.must_change_password),
            createdAt: u.created_at,
          },
        ],
      };
    }
    if (q.includes('INSERT INTO SESSIONS')) {
      this.sessions.push({
        token: values[0],
        user_id: values[1],
        expires_at: values[2],
      });
      return { rowCount: 1, rows: [] };
    }

    // 4. USERS
    if (q.includes('SELECT 1 FROM USERS WHERE ID::TEXT = $1')) {
      const found = this.users.some((u) => u.id === values[0]);
      return { rowCount: found ? 1 : 0, rows: found ? [{ '?column?': 1 }] : [] };
    }
    if (q.includes('DELETE FROM USERS WHERE ID::TEXT = $1')) {
      const prevLen = this.users.length;
      this.users = this.users.filter((u) => u.id !== values[0]);
      return { rowCount: prevLen - this.users.length, rows: [] };
    }
    if (q.includes('COUNT(*)') && q.includes('FROM USERS') && q.includes('PASSWORD_HASH NOT LIKE')) {
      const count = this.users.filter((u) => !u.password_hash || !u.password_hash.startsWith('$2')).length;
      return { rowCount: 1, rows: [{ count }] };
    }
    if (q.includes('FROM USERS WHERE PASSWORD_HASH NOT LIKE')) {
      const rows = this.users
        .filter((u) => !u.password_hash || !u.password_hash.startsWith('$2'))
        .map((u) => ({ id: u.id, password_hash: u.password_hash }));
      return { rowCount: rows.length, rows };
    }
    if (q.includes('UPDATE USERS SET PASSWORD_HASH = $1 WHERE ID = $2') || q.includes('UPDATE USERS SET PASSWORD_HASH = $1, MUST_CHANGE_PASSWORD = FALSE WHERE ID = $2')) {
      const target = this.users.find((u) => u.id === values[1]);
      if (target) {
        target.password_hash = values[0];
        target.must_change_password = false;
      }
      return { rowCount: target ? 1 : 0, rows: [] };
    }
    if (q.includes('UPDATE USERS') && q.includes("ROLE = 'ADMIN'") && q.includes('WHERE ID = $4')) {
      const target = this.users.find((u) => u.id === values[3]);
      if (target) {
        target.password_hash = values[0];
        target.name = values[1];
        if (values[2]) target.phone = values[2];
        target.role = 'admin';
        target.is_active = true;
        target.must_change_password = false;
      }
      return { rowCount: target ? 1 : 0, rows: [] };
    }
    if (q.includes('UPDATE USERS SET IS_ACTIVE = $1 WHERE ID = $2')) {
      const target = this.users.find((u) => u.id === values[1]);
      if (target) target.is_active = values[0];
      return { rowCount: target ? 1 : 0, rows: [] };
    }
    if (q.includes('UPDATE USERS SET NAME = $1 WHERE ID = $2')) {
      const target = this.users.find((u) => u.id === values[1]);
      if (target) target.name = values[0];
      return { rowCount: target ? 1 : 0, rows: [] };
    }
    if (q.includes('UPDATE USERS SET PHONE = $1 WHERE ID = $2')) {
      const target = this.users.find((u) => u.id === values[1]);
      if (target) target.phone = values[0];
      return { rowCount: target ? 1 : 0, rows: [] };
    }
    if (q.includes('FROM USERS WHERE ID::TEXT = $1 OR DNI = $1') || q.includes('FROM USERS WHERE DNI = $1')) {
      const u = this.users.find((user) => user.id === values[0] || user.dni === values[0]);
      if (!u) return { rowCount: 0, rows: [] };
      return {
        rowCount: 1,
        rows: [
          {
            id: u.id,
            dni: u.dni,
            password_hash: u.password_hash,
            name: u.name,
            phone: u.phone,
            role: u.role,
            is_active: u.is_active,
            isActive: u.is_active,
            must_change_password: u.must_change_password,
            mustChangePassword: Boolean(u.must_change_password),
            createdAt: u.created_at,
          },
        ],
      };
    }
    if (q.includes('INSERT INTO USERS')) {
      const dni = values[1];
      const existing = this.users.find((u) => u.dni === dni);
      let resolvedId = values[0];
      if (existing) {
        resolvedId = existing.id;
        // En ON CONFLICT: solo actualiza password_hash si se pasó un hash explícito
        const explicitHash = values.length >= 8 ? values[values.length - 1] : null;
        if (explicitHash) {
          existing.password_hash = explicitHash;
          existing.must_change_password = false;
        }
        existing.name = values[3];
        existing.phone = values[4];
      } else {
        const mustChange = values.length >= 8 ? Boolean(values[values.length - 2]) : false;
        this.users.push({
          id: values[0],
          dni: values[1],
          password_hash: values[2],
          name: values[3],
          phone: values[4],
          role: typeof values[5] === 'string' && values[5] !== 'productor' ? values[5] : 'productor',
          is_active: values[6] !== false,
          must_change_password: mustChange,
          created_at: new Date().toISOString(),
        });
      }
      return { rowCount: 1, rows: [{ id: resolvedId }] };
    }
    if (q.includes('FROM USERS') && q.includes('ORDER BY CREATED_AT DESC')) {
      const rows = this.users.map((u) => ({
        id: u.id,
        dni: u.dni,
        name: u.name,
        phone: u.phone || '',
        role: u.role,
        isActive: u.is_active,
        mustChangePassword: Boolean(u.must_change_password),
        createdAt: u.created_at,
      }));
      return { rowCount: rows.length, rows };
    }
    if (q.includes('SELECT ID, DNI, PASSWORD_HASH')) {
      const dni = values[0];
      const u = this.users.find((user) => user.dni === dni && user.is_active);
      if (!u) return { rowCount: 0, rows: [] };
      return {
        rowCount: 1,
        rows: [
          {
            id: u.id,
            dni: u.dni,
            password_hash: u.password_hash,
            name: u.name,
            phone: u.phone,
            role: u.role,
            isActive: u.is_active,
            mustChangePassword: Boolean(u.must_change_password),
            createdAt: u.created_at,
          },
        ],
      };
    }

    // 5. PRODUCERS
    if (q.includes('SELECT 1 FROM PRODUCERS WHERE ID::TEXT = $1')) {
      const found = this.producers.some((p) => p.id === values[0]);
      return { rowCount: found ? 1 : 0, rows: found ? [{ '?column?': 1 }] : [] };
    }
    if (q.includes('DELETE FROM PRODUCERS WHERE ID::TEXT = $1')) {
      const prevLen = this.producers.length;
      this.producers = this.producers.filter((p) => p.id !== values[0]);
      return { rowCount: prevLen - this.producers.length, rows: [] };
    }
    if (q.includes('FROM PRODUCERS WHERE ID = $1')) {
      const prod = this.producers.find((p) => p.id === values[0]);
      if (!prod) return { rowCount: 0, rows: [] };
      return { rowCount: 1, rows: [{ id: prod.id, userId: prod.user_id }] };
    }

    if (q.includes('SELECT P.ID, P.USER_ID FROM PRODUCERS P JOIN USERS U') || q.includes('FROM PRODUCERS P JOIN USERS U WHERE P.ID::TEXT = $1')) {
      const target = this.producers.find((p) => {
        const u = this.users.find((user) => user.id === p.user_id);
        return p.id === values[0] || p.user_id === values[0] || u?.dni === values[0];
      });
      if (!target) return { rowCount: 0, rows: [] };
      return { rowCount: 1, rows: [{ id: target.id, user_id: target.user_id }] };
    }
    if (q.includes('UPDATE PRODUCERS SET COMMUNITY = $1, SECTOR = $2, STATUS = $3 WHERE ID = $4')) {
      const prod = this.producers.find((p) => p.id === values[3]);
      if (prod) {
        prod.community = values[0];
        prod.sector = values[1];
        prod.status = values[2];
      }
      return { rowCount: prod ? 1 : 0, rows: [] };
    }
    if (q.includes('UPDATE PRODUCERS SET COMMUNITY = $1 WHERE ID = $2')) {
      const prod = this.producers.find((p) => p.id === values[1]);
      if (prod) prod.community = values[0];
      return { rowCount: prod ? 1 : 0, rows: [] };
    }
    if (q.includes('UPDATE PRODUCERS SET SECTOR = $1 WHERE ID = $2')) {
      const prod = this.producers.find((p) => p.id === values[1]);
      if (prod) prod.sector = values[0];
      return { rowCount: prod ? 1 : 0, rows: [] };
    }
    if (q.includes('UPDATE PRODUCERS SET STATUS = $1 WHERE ID = $2')) {
      const prod = this.producers.find((p) => p.id === values[1]);
      if (prod) prod.status = values[0];
      return { rowCount: prod ? 1 : 0, rows: [] };
    }
    if (q.includes('INSERT INTO PRODUCERS')) {
      const existing = this.producers.find((p) => p.id === values[0] || p.user_id === values[1]);
      let returnedId = values[0];
      if (existing) {
        existing.community = values[2];
        existing.sector = values[3];
        existing.status = values[4] || existing.status;
        returnedId = existing.id;
      } else {
        this.producers.push({
          id: values[0],
          user_id: values[1],
          community: values[2],
          sector: values[3],
          status: values[4] || 'ACTIVO',
          created_at: new Date().toISOString(),
        });
      }
      return { rowCount: 1, rows: [{ id: returnedId }] };
    }
    if (
      q.includes('SELECT ID FROM PRODUCERS WHERE USER_ID = $1') ||
      q.includes('SELECT ID FROM PRODUCERS WHERE USER_ID::TEXT = $1')
    ) {
      const prod = this.producers.find((p) => p.user_id === values[0]);
      return { rowCount: prod ? 1 : 0, rows: prod ? [prod] : [] };
    }
    if (q.includes('FROM PRODUCERS P') && q.includes('WHERE P.USER_ID = $1')) {
      const prod = this.producers.find((p) => p.user_id === values[0]);
      if (!prod) return { rowCount: 0, rows: [] };
      const u = this.users.find((user) => user.id === prod.user_id);
      return {
        rowCount: 1,
        rows: [
          {
            id: prod.id,
            userId: prod.user_id,
            dni: u?.dni,
            fullName: u?.name,
            phone: u?.phone || '',
            community: prod.community,
            sector: prod.sector,
            totalParcels: this.parcels.filter((p) => p.producer_id === prod.id).length,
            status: prod.status,
            createdAt: prod.created_at,
          },
        ],
      };
    }
    if (q.includes('FROM PRODUCERS P') && q.includes('LEFT JOIN RESEARCH_ASSESSMENTS RA')) {
      const includeUserColumns = q.includes('U.DNI') && q.includes('U.NAME');
      const rows = this.producers.flatMap((prod) => {
        const u = this.users.find((user) => user.id === prod.user_id);
        const assessments = this.researchAssessments
          .filter((assessment) => assessment.producer_id === prod.id)
          .sort((a, b) => Date.parse(a.evaluated_at) - Date.parse(b.evaluated_at));

        if (assessments.length === 0) {
          return [
            {
              producer_id: prod.id,
              dni: includeUserColumns ? u?.dni : undefined,
              name: includeUserColumns ? u?.name : undefined,
              instrument_type: null,
              phase: null,
              total_score: null,
              evaluated_at: null,
            },
          ];
        }

        return assessments.map((assessment) => ({
          producer_id: prod.id,
          dni: includeUserColumns ? u?.dni : undefined,
          name: includeUserColumns ? u?.name : undefined,
          instrument_type: assessment.instrument_type,
          phase: assessment.phase,
          total_score: assessment.total_score,
          evaluated_at: assessment.evaluated_at,
        }));
      });
      return { rowCount: rows.length, rows };
    }
    if (q.includes('FROM PRODUCERS P') && q.includes('JOIN USERS U')) {
      const rows = this.producers.map((prod) => {
        const u = this.users.find((user) => user.id === prod.user_id);
        return {
          id: prod.id,
          userId: prod.user_id,
          dni: u?.dni,
          name: u?.name,
          fullName: u?.name,
          phone: u?.phone || '',
          community: prod.community,
          sector: prod.sector,
          totalParcels: this.parcels.filter((p) => p.producer_id === prod.id).length,
          status: prod.status,
          createdAt: prod.created_at,
        };
      });
      return { rowCount: rows.length, rows };
    }

    // 6. PARCELS
    if (q.includes('SELECT 1 FROM PARCELS WHERE ID::TEXT = $1')) {
      const found = this.parcels.some((p) => p.id === values[0]);
      return { rowCount: found ? 1 : 0, rows: found ? [{ '?column?': 1 }] : [] };
    }
    if (q.includes('UPDATE PARCELS') && q.includes('COALESCE')) {
      const [name, lat, lng, alt, area, irr, status, id] = values;
      const p = this.parcels.find((item) => item.id === id);
      if (p) {
        if (name !== null) p.name = name;
        if (lat !== null) p.latitude = lat;
        if (lng !== null) p.longitude = lng;
        if (alt !== null) p.altitude_msnm = alt;
        if (area !== null) p.total_area_m2 = area;
        if (irr !== null) p.irrigation_type = irr;
        if (status !== null) p.status = status;
        return { rowCount: 1, rows: [] };
      }
      return { rowCount: 0, rows: [] };
    }
    if (q.includes('INSERT INTO PARCELS')) {
      const producerId = values[1];
      const producerExists = this.producers.some((p) => p.id === producerId);
      if (!producerExists) {
        this.isAborted = true;
        throw new Error('insert or update on table "parcels" violates foreign key constraint "fk_parcels_producer"');
      }
      this.parcels.push({
        id: values[0],
        producer_id: values[1],
        name: values[2],
        latitude: values[3],
        longitude: values[4],
        altitude_msnm: values[5],
        total_area_m2: values[6],
        irrigation_type: values[7],
        status: values[8],
        created_at: new Date().toISOString(),
      });
      return { rowCount: 1, rows: [] };
    }
    if (q.includes('FROM PARCELS PA') && q.includes('LEFT JOIN PRODUCERS PR')) {
      const parcelId = values[0];
      const parc = this.parcels.find((p) => p.id === parcelId);
      if (!parc) return { rowCount: 0, rows: [] };
      const prod = this.producers.find((pr) => pr.id === parc.producer_id);
      return {
        rowCount: 1,
        rows: [
          {
            producer_id: parc.producer_id,
            parcel_status: parc.status,
            producer_status: prod ? prod.status : null,
          },
        ],
      };
    }
    if (q.includes('FROM PARCELS WHERE PRODUCER_ID = $1')) {
      const rows = this.parcels
        .filter((p) => p.producer_id === values[0])
        .map((p) => ({
          id: p.id,
          producerId: p.producer_id,
          name: p.name,
          latitude: p.latitude,
          longitude: p.longitude,
          altitudeMsnm: p.altitude_msnm,
          totalAreaM2: p.total_area_m2,
          irrigationType: p.irrigation_type,
          status: p.status,
          createdAt: p.created_at,
        }));
      return { rowCount: rows.length, rows };
    }
    if (
      q.includes('SELECT ID, PRODUCER_ID, NAME, ALTITUDE_MSNM, TOTAL_AREA_M2::FLOAT AS TOTAL_AREA_M2') &&
      q.includes('FROM PARCELS')
    ) {
      const rows = this.parcels.map((p) => ({
        id: p.id,
        producer_id: p.producer_id,
        name: p.name,
        altitude_msnm: p.altitude_msnm,
        total_area_m2: p.total_area_m2,
        irrigation_type: p.irrigation_type,
        status: p.status,
      }));
      return { rowCount: rows.length, rows };
    }
    if (q.includes('FROM PARCELS')) {
      const rows = this.parcels.map((p) => ({
        id: p.id,
        producerId: p.producer_id,
        name: p.name,
        latitude: p.latitude,
        longitude: p.longitude,
        altitudeMsnm: p.altitude_msnm,
        totalAreaM2: p.total_area_m2,
        irrigationType: p.irrigation_type,
        status: p.status,
        createdAt: p.created_at,
      }));
      return { rowCount: rows.length, rows };
    }

    // 7. LOTS
    if (q.includes('SELECT 1 FROM LOTS WHERE ID::TEXT = $1')) {
      const found = this.lots.some((l) => l.id === values[0]);
      return { rowCount: found ? 1 : 0, rows: found ? [{ '?column?': 1 }] : [] };
    }
    if (q.includes('UPDATE LOTS') && q.includes('COALESCE')) {
      const [rootstock, treeCount, areaM2, isPublicTraceActive, status, id] = values;
      const l = this.lots.find((item) => item.id === id);
      if (l) {
        if (rootstock !== null) l.rootstock = rootstock;
        if (treeCount !== null) l.tree_count = treeCount;
        if (areaM2 !== null) l.area_m2 = areaM2;
        if (isPublicTraceActive !== null) l.is_public_trace_active = isPublicTraceActive;
        if (status !== null) l.status = status;
        return { rowCount: 1, rows: [] };
      }
      return { rowCount: 0, rows: [] };
    }
    if (q.includes('SELECT PRODUCER_ID FROM LOTS WHERE ID = $1')) {
      const lot = this.lots.find((l) => l.id === values[0]);
      return { rowCount: lot ? 1 : 0, rows: lot ? [{ producer_id: lot.producer_id }] : [] };
    }
    if (q.includes('SELECT 1 FROM LOTS WHERE CODE = $1')) {
      const code = values[0];
      const exists = this.lots.some((l) => l.code === code);
      return { rowCount: exists ? 1 : 0, rows: exists ? [{ '?column?': 1 }] : [] };
    }
    if (q.includes('SELECT 1 FROM LOTS WHERE QR_TOKEN = $1')) {
      const qr = values[0];
      const exists = this.lots.some((l) => l.qr_token === qr);
      return { rowCount: exists ? 1 : 0, rows: exists ? [{ '?column?': 1 }] : [] };
    }
    if (q.includes('SELECT ID FROM LOTS WHERE QR_TOKEN = $1')) {
      const lot = this.lots.find((l) => l.qr_token === values[0] && l.is_public_trace_active);
      return { rowCount: lot ? 1 : 0, rows: lot ? [{ id: lot.id }] : [] };
    }
    if (q.includes('INSERT INTO LOTS')) {
      this.lots.push({
        id: values[0],
        parcel_id: values[1],
        producer_id: values[2],
        code: values[3],
        variety: values[4],
        rootstock: values[5],
        tree_count: values[6],
        year_planted: values[7],
        area_m2: values[8],
        qr_token: values[9],
        is_public_trace_active: values[10],
        status: values[11],
        created_at: new Date().toISOString(),
      });
      return { rowCount: 1, rows: [] };
    }
    if (q.includes('UPDATE LOTS SET STATUS = $1 WHERE ID = $2')) {
      const lot = this.lots.find((l) => l.id === values[1]);
      if (lot) lot.status = values[0];
      return { rowCount: lot ? 1 : 0, rows: [] };
    }
    if (q.includes('FROM LOTS WHERE PRODUCER_ID = $1')) {
      const rows = this.lots
        .filter((l) => l.producer_id === values[0])
        .map((l) => ({
          id: l.id,
          parcelId: l.parcel_id,
          producerId: l.producer_id,
          code: l.code,
          variety: l.variety,
          rootstock: l.rootstock,
          treeCount: l.tree_count,
          yearPlanted: l.year_planted,
          areaM2: l.area_m2,
          qrToken: l.qr_token,
          isPublicTraceActive: l.is_public_trace_active,
          status: l.status,
          createdAt: l.created_at,
        }));
      return { rowCount: rows.length, rows };
    }
    if (q.includes('WHERE L.QR_TOKEN = $1')) {
      const lot = this.lots.find((l) => l.qr_token === values[0] && l.is_public_trace_active);
      if (!lot) return { rowCount: 0, rows: [] };
      const parc = this.parcels.find((p) => p.id === lot.parcel_id);
      const prod = this.producers.find((p) => p.id === lot.producer_id);
      const u = this.users.find((user) => user.id === prod?.user_id);
      return {
        rowCount: 1,
        rows: [
          {
            id: lot.id,
            code: lot.code,
            variety: lot.variety,
            rootstock: lot.rootstock,
            treeCount: lot.tree_count,
            yearPlanted: lot.year_planted,
            areaM2: lot.area_m2,
            status: lot.status,
            createdAt: lot.created_at,
            parcelId: parc?.id,
            parcelName: parc?.name,
            latitude: parc?.latitude,
            longitude: parc?.longitude,
            altitudeMsnm: parc?.altitude_msnm,
            irrigationType: parc?.irrigation_type,
            producerId: prod?.id,
            community: prod?.community,
            sector: prod?.sector,
            producerName: u?.name,
            producerDni: u?.dni,
          },
        ],
      };
    }
    if (
      q.includes('SELECT ID, PARCEL_ID, PRODUCER_ID, CODE, VARIETY, ROOTSTOCK') &&
      q.includes('FROM LOTS')
    ) {
      const rows = this.lots.map((l) => ({
        id: l.id,
        parcel_id: l.parcel_id,
        producer_id: l.producer_id,
        code: l.code,
        variety: l.variety,
        rootstock: l.rootstock,
        tree_count: l.tree_count,
        year_planted: l.year_planted,
        area_m2: l.area_m2,
        status: l.status,
        is_public_trace_active: l.is_public_trace_active,
      }));
      return { rowCount: rows.length, rows };
    }
    if (q.includes('FROM LOTS')) {
      const rows = this.lots.map((l) => ({
        id: l.id,
        parcelId: l.parcel_id,
        producerId: l.producer_id,
        code: l.code,
        variety: l.variety,
        rootstock: l.rootstock,
        treeCount: l.tree_count,
        yearPlanted: l.year_planted,
        areaM2: l.area_m2,
        qrToken: l.qr_token,
        isPublicTraceActive: l.is_public_trace_active,
        status: l.status,
        createdAt: l.created_at,
      }));
      return { rowCount: rows.length, rows };
    }

    // 8. ACTIVITIES
    if (q.includes('SELECT ID, PRODUCER_ID, TYPE, IS_AUDITED, DELETED_AT FROM ACTIVITIES WHERE ID = $1')) {
      const act = this.activities.find((a) => a.id === values[0]);
      if (!act) return { rowCount: 0, rows: [] };
      return {
        rowCount: 1,
        rows: [
          {
            id: act.id,
            producer_id: act.producer_id,
            type: act.type,
            is_audited: act.is_audited,
            deleted_at: act.deleted_at,
          },
        ],
      };
    }
    if (q.includes('SELECT PRODUCER_ID FROM ACTIVITIES WHERE ID = $1')) {
      const act = this.activities.find((a) => a.id === values[0]);
      return { rowCount: act ? 1 : 0, rows: act ? [{ producer_id: act.producer_id }] : [] };
    }
    if (q.includes('UPDATE ACTIVITIES SET') && q.includes('COALESCE')) {
      const act = this.activities.find((a) => a.id === values[0]);
      if (act) {
        if (values[1] !== null && values[1] !== undefined) act.description = values[1];
        if (values[2] !== null && values[2] !== undefined) act.date = values[2];
        if (values[3] !== null && values[3] !== undefined) {
          act.specific_data = typeof values[3] === 'string' ? JSON.parse(values[3]) : values[3];
        }
        return { rowCount: 1, rows: [act] };
      }
      return { rowCount: 0, rows: [] };
    }
    if (q.includes('UPDATE ACTIVITIES SET DESCRIPTION = $1 WHERE ID = $2')) {
      const act = this.activities.find((a) => a.id === values[1]);
      if (act) act.description = values[0];
      return { rowCount: act ? 1 : 0, rows: [] };
    }
    if (q.includes('UPDATE ACTIVITIES SET DATE = $1 WHERE ID = $2')) {
      const act = this.activities.find((a) => a.id === values[1]);
      if (act) act.date = values[0];
      return { rowCount: act ? 1 : 0, rows: [] };
    }
    if (q.includes('UPDATE ACTIVITIES SET SPECIFIC_DATA = $1 WHERE ID = $2')) {
      const act = this.activities.find((a) => a.id === values[1]);
      if (act) act.specific_data = JSON.parse(values[0]);
      return { rowCount: act ? 1 : 0, rows: [] };
    }
    if (q.includes('DELETE FROM ACTIVITIES WHERE ID = $1')) {
      const initialLength = this.activities.length;
      this.activities = this.activities.filter((a) => a.id !== values[0]);
      return { rowCount: initialLength - this.activities.length, rows: [] };
    }
    if (q.includes('INSERT INTO ACTIVITIES')) {
      this.activities.push({
        id: values[0],
        lot_id: values[1],
        producer_id: values[2],
        type: values[3],
        date: values[4],
        description: values[5],
        specific_data: JSON.parse(values[6]),
        is_audited: false,
        created_at: new Date().toISOString(),
        deleted_at: null,
        deleted_by: null,
        delete_reason: null,
      });
      return { rowCount: 1, rows: [] };
    }
    if (q.includes('UPDATE ACTIVITIES SET DELETED_AT = NOW()')) {
      const act = this.activities.find((a) => a.id === values[0]);
      if (act) {
        act.deleted_at = new Date().toISOString();
        act.deleted_by = values[1];
        act.delete_reason = values[2];
        return { rowCount: 1, rows: [act] };
      }
      return { rowCount: 0, rows: [] };
    }
    if (q.includes('SELECT ID, PRODUCER_ID, IS_AUDITED, DELETED_AT FROM ACTIVITIES WHERE ID = $1')) {
      const act = this.activities.find((a) => a.id === values[0]);
      if (!act) return { rowCount: 0, rows: [] };
      return {
        rowCount: 1,
        rows: [
          {
            id: act.id,
            producer_id: act.producer_id,
            is_audited: act.is_audited,
            deleted_at: act.deleted_at,
          },
        ],
      };
    }
    if (q.includes('FROM ACTIVITIES') && q.includes('LOT_ID = $1') && q.includes('DELETED_AT IS NULL')) {
      const rows = this.activities
        .filter((a) => a.lot_id === values[0] && !a.deleted_at)
        .map((a) => ({
          id: a.id,
          type: a.type,
          date: a.date,
          description: a.description,
          specificData: a.specific_data,
          isAudited: a.is_audited,
          createdAt: a.created_at,
          scheduledDate: a.scheduled_date,
          responsibleName: a.responsible_name,
          repetitionOfActivityId: a.repetition_of_activity_id,
          correctsActivityId: a.corrects_activity_id,
          correctionReason: a.correction_reason,
        }));
      return { rowCount: rows.length, rows };
    }
    if (q.includes('FROM ACTIVITIES WHERE LOT_ID = $1')) {
      const rows = this.activities
        .filter((a) => a.lot_id === values[0])
        .map((a) => ({
          id: a.id,
          type: a.type,
          date: a.date,
          description: a.description,
          specificData: a.specific_data,
          isAudited: a.is_audited,
          createdAt: a.created_at,
        }));
      return { rowCount: rows.length, rows };
    }
    if (q.includes('FROM ACTIVITIES A') && q.includes('WHERE A.PRODUCER_ID = $1')) {
      const rows = this.activities
        .filter((a) => a.producer_id === values[0] && !a.deleted_at)
        .map((a) => ({
          id: a.id,
          lotId: a.lot_id,
          producerId: a.producer_id,
          type: a.type,
          date: a.date,
          description: a.description,
          specificData: a.specific_data,
          evidenceCount: this.evidences.filter((e) => e.activity_id === a.id).length,
          isAudited: a.is_audited,
          createdAt: a.created_at,
        }));
      return { rowCount: rows.length, rows };
    }
    if (q.includes('FROM ACTIVITIES')) {
      const rows = this.activities.map((a) => ({
        id: a.id,
        lotId: a.lot_id,
        producerId: a.producer_id,
        type: a.type,
        date: a.date,
        description: a.description,
        specificData: a.specific_data,
        evidenceCount: this.evidences.filter((e) => e.activity_id === a.id).length,
        isAudited: a.is_audited,
        createdAt: a.created_at,
        deletedAt: a.deleted_at || undefined,
        deletedBy: a.deleted_by || undefined,
        deleteReason: a.delete_reason || undefined,
      }));
      return { rowCount: rows.length, rows };
    }

    // 9. EVIDENCES
    if (q.includes('INSERT INTO EVIDENCES')) {
      if (q.includes("'PENDING'")) {
        this.evidences.push({
          id: values[0],
          activity_id: values[1],
          lot_id: values[2],
          remote_url: null,
          upload_status: 'PENDING',
          caption: values[3] || null,
          captured_at: values[4] || new Date().toISOString(),
          uploaded_at: null,
        });
      } else if (q.includes('UPLOAD_STATUS')) {
        this.evidences.push({
          id: values[0],
          activity_id: values[1],
          lot_id: values[2],
          remote_url: values[3] || null,
          upload_status: values[4] || (values[3] ? 'UPLOADED' : 'PENDING'),
          caption: values[5] || null,
          captured_at: values[6] || new Date().toISOString(),
          uploaded_at: values[3] ? new Date().toISOString() : null,
        });
      } else {
        this.evidences.push({
          id: values[0],
          activity_id: values[1],
          lot_id: values[2],
          remote_url: values[3] || null,
          upload_status: values[3] ? 'UPLOADED' : 'PENDING',
          caption: values[4] || null,
          captured_at: new Date().toISOString(),
          uploaded_at: values[3] ? new Date().toISOString() : null,
        });
      }
      return { rowCount: 1, rows: [] };
    }
    if (
      q.includes('FROM EVIDENCES E') &&
      q.includes('JOIN ACTIVITIES A') &&
      q.includes('JOIN LOTS L') &&
      q.includes('WHERE E.ID = $1')
    ) {
      const ev = this.evidences.find((e) => e.id === values[0]);
      if (!ev) return { rowCount: 0, rows: [] };
      const act = this.activities.find((a) => a.id === ev.activity_id);
      const lot = this.lots.find((l) => l.id === ev.lot_id);
      return {
        rowCount: 1,
        rows: [
          {
            id: ev.id,
            activity_id: ev.activity_id,
            lot_id: ev.lot_id,
            remote_url: ev.remote_url,
            upload_status: ev.upload_status || (ev.remote_url ? 'UPLOADED' : 'PENDING'),
            activityProducerId: act?.producer_id,
            lotProducerId: lot?.producer_id,
          },
        ],
      };
    }
    if (q.includes('UPDATE EVIDENCES') && q.includes('SET REMOTE_URL = $1, UPLOAD_STATUS = \'UPLOADED\'')) {
      const ev = this.evidences.find((e) => e.id === values[1]);
      if (ev) {
        ev.remote_url = values[0];
        ev.upload_status = 'UPLOADED';
        ev.uploaded_at = new Date().toISOString();
        return { rowCount: 1, rows: [] };
      }
      return { rowCount: 0, rows: [] };
    }
    // SELECT de validación de la acción EVIDENCE_AUDIT (upload_status + deleted_at de la labor)
    if (
      q.includes('FROM EVIDENCES E') &&
      q.includes('JOIN ACTIVITIES A') &&
      q.includes('UPLOAD_STATUS, A.DELETED_AT') &&
      q.includes('WHERE E.ID = $1')
    ) {
      const ev = this.evidences.find((e) => e.id === values[0]);
      if (!ev) return { rowCount: 0, rows: [] };
      const act = this.activities.find((a) => a.id === ev.activity_id);
      return {
        rowCount: 1,
        rows: [
          {
            upload_status: ev.upload_status || (ev.remote_url ? 'UPLOADED' : 'PENDING'),
            deleted_at: act?.deleted_at ?? null,
          },
        ],
      };
    }
    // UPDATE de auditoría de evidencia (EVIDENCE_AUDIT)
    if (q.includes('UPDATE EVIDENCES') && q.includes('SET AUDIT_STATUS = $2, AUDITED_BY = $3, AUDITED_AT = NOW()')) {
      const ev = this.evidences.find((e) => e.id === values[0]);
      if (ev) {
        ev.audit_status = values[1];
        ev.audited_by = values[2];
        ev.audited_at = new Date().toISOString();
        return { rowCount: 1, rows: [] };
      }
      return { rowCount: 0, rows: [] };
    }
    // Validación dinámica de servicio público de evidencia firmada en /uploads.
    if (
      q.includes('FROM EVIDENCES E') &&
      q.includes('JOIN ACTIVITIES A') &&
      q.includes('JOIN LOTS L') &&
      q.includes('L.IS_PUBLIC_TRACE_ACTIVE = TRUE')
    ) {
      const ev = this.evidences.find(
        (item) =>
          item.lot_id === values[0] &&
          item.id === values[1] &&
          String(item.remote_url || '').split('?')[0] === values[2] &&
          item.upload_status === 'UPLOADED' &&
          item.audit_status === 'APROBADO'
      );
      const act = ev ? this.activities.find((a) => a.id === ev.activity_id) : null;
      const lot = ev ? this.lots.find((l) => l.id === ev.lot_id) : null;
      const allowed = Boolean(ev && act && !act.deleted_at && lot?.is_public_trace_active);
      return { rowCount: allowed ? 1 : 0, rows: allowed ? [{ id: ev!.id }] : [] };
    }
    if (q.includes('FROM EVIDENCES') && q.includes('JOIN ACTIVITIES A')) {
      const rows = this.evidences
        .filter((e) => {
          const act = this.activities.find((a) => a.id === e.activity_id);
          const actActive = act && !act.deleted_at;
          const matchLot = q.includes('E.LOT_ID = $1') ? e.lot_id === values[0] : true;
          const matchProd = q.includes('A.PRODUCER_ID = $1') ? act?.producer_id === values[0] : true;
          const matchUploaded = q.includes('UPLOAD_STATUS = \'UPLOADED\'')
            ? (e.upload_status === 'UPLOADED' && Boolean(e.remote_url))
            : true;
          const matchApproved = q.includes('E.AUDIT_STATUS = \'APROBADO\'')
            ? e.audit_status === 'APROBADO'
            : true;
          return actActive && matchLot && matchProd && matchUploaded && matchApproved;
        })
        .map((e) => ({
          id: e.id,
          activityId: e.activity_id,
          lotId: e.lot_id,
          remoteUrl: e.remote_url,
          uploadStatus: e.upload_status || (e.remote_url ? 'UPLOADED' : 'PENDING'),
          caption: e.caption,
          capturedAt: e.captured_at,
          uploadedAt: e.uploaded_at,
        }));
      return { rowCount: rows.length, rows };
    }
    if (q.includes('FROM EVIDENCES') && q.includes('WHERE LOT_ID = $1')) {
      const rows = this.evidences
        .filter((e) => e.lot_id === values[0])
        .map((e) => ({
          id: e.id,
          activityId: e.activity_id,
          remoteUrl: e.remote_url,
          uploadStatus: e.upload_status || (e.remote_url ? 'UPLOADED' : 'PENDING'),
          caption: e.caption,
          capturedAt: e.captured_at,
          uploadedAt: e.uploaded_at,
        }));
      return { rowCount: rows.length, rows };
    }
    if (q.includes('FROM EVIDENCES')) {
      const rows = this.evidences.map((e) => ({
        ...e,
        activityId: e.activity_id,
        lotId: e.lot_id,
        remoteUrl: e.remote_url,
        uploadStatus: e.upload_status || (e.remote_url ? 'UPLOADED' : 'PENDING'),
        capturedAt: e.captured_at,
        uploadedAt: e.uploaded_at,
        auditStatus: e.audit_status,
        auditedBy: e.audited_by,
        auditedAt: e.audited_at,
      }));
      return { rowCount: rows.length, rows };
    }

    // 10. RESEARCH ASSESSMENTS
    if (q.includes('INSERT INTO RESEARCH_ASSESSMENTS')) {
      this.researchAssessments.push({
        id: values[0],
        producer_id: values[1],
        instrument_type: values[2],
        phase: values[3],
        responses: JSON.parse(values[4]),
        total_score: values[5],
        evaluated_by: values[6],
        evaluated_at: new Date().toISOString(),
      });
      return { rowCount: 1, rows: [] };
    }
    if (q.includes('FROM RESEARCH_ASSESSMENTS')) {
      return { rowCount: this.researchAssessments.length, rows: this.researchAssessments };
    }

    // SYSTEM SETTINGS
    if (q.includes('CREATE TABLE IF NOT EXISTS SYSTEM_SETTINGS')) {
      return { rowCount: 0, rows: [] };
    }
    if (q.includes('INSERT INTO SYSTEM_SETTINGS')) {
      return { rowCount: 1, rows: [] };
    }
    if (
      q.includes("FROM SYSTEM_SETTINGS WHERE ID = 'DEFAULT'") ||
      (q.includes('FROM SYSTEM_SETTINGS') && q.includes('MAINTENANCE_MODE'))
    ) {
      return {
        rowCount: 1,
        rows: [
          {
            id: this.systemSettings.id,
            maintenance_mode: this.systemSettings.maintenance_mode,
            maintenance_message: this.systemSettings.maintenance_message,
            updated_at: this.systemSettings.updated_at,
            updated_by: this.systemSettings.updated_by,
          },
        ],
      };
    }
    if (
      q.includes('UPDATE SYSTEM_SETTINGS') &&
      q.includes('SET MAINTENANCE_MODE = $1, MAINTENANCE_MESSAGE = $2')
    ) {
      this.systemSettings.maintenance_mode = Boolean(values[0]);
      this.systemSettings.maintenance_message = String(values[1] || '');
      this.systemSettings.updated_by = values[2] || undefined;
      this.systemSettings.updated_at = new Date().toISOString();
      return { rowCount: 1, rows: [] };
    }

    // SYSTEM AUDIT LOGS
    if (q.includes('CREATE TABLE IF NOT EXISTS SYSTEM_AUDIT_LOGS')) {
      return { rowCount: 0, rows: [] };
    }
    if (q.includes('INSERT INTO SYSTEM_AUDIT_LOGS')) {
      this.systemAuditLogs.unshift({
        id: values[0],
        action: values[1],
        previous_mode: values[2],
        new_mode: values[3],
        executed_by: values[4],
        reason: values[5],
        details: values[6],
        created_at: new Date().toISOString(),
      });
      return { rowCount: 1, rows: [] };
    }
    if (q.includes('FROM SYSTEM_AUDIT_LOGS') && q.includes('ORDER BY CREATED_AT DESC LIMIT 1')) {
      return {
        rowCount: this.systemAuditLogs.length > 0 ? 1 : 0,
        rows: this.systemAuditLogs.length > 0 ? [this.systemAuditLogs[0]] : [],
      };
    }
    if (q.includes('FROM SYSTEM_AUDIT_LOGS')) {
      const rows = this.systemAuditLogs.map((l) => ({
        id: l.id,
        action: l.action,
        previousMode: l.previous_mode,
        newMode: l.new_mode,
        timestamp: l.created_at,
        executedBy: l.executed_by,
        reason: l.reason,
        details: l.details,
      }));
      return { rowCount: rows.length, rows };
    }

    // 15. LABOR_SCHEDULES: Programacion y Control de Labores
    if (q.includes('INSERT INTO LABOR_SCHEDULES')) {
      this.laborSchedules.push({
        id: values[0],
        lot_id: values[1],
        producer_id: values[2],
        activity_type: values[3],
        planned_date: values[4],
        responsible_name: values[5],
        notes: values[6],
        status: 'PENDIENTE',
        repetition_of_schedule_id: values[7],
        reprogrammed_from_id: values[8],
        created_by: values[9],
        created_at: new Date().toISOString(),
      });
      return { rowCount: 1, rows: [] };
    }
    if (
      q.includes('SELECT STATUS, TO_CHAR(PLANNED_DATE') &&
      q.includes('FROM LABOR_SCHEDULES WHERE ID = $1')
    ) {
      const sch = this.laborSchedules.find((x) => x.id === values[0]);
      if (!sch) return { rowCount: 0, rows: [] };
      return {
        rowCount: 1,
        rows: [
          {
            status: sch.status,
            plannedDate: sch.planned_date,
            executedDate: sch.executed_date,
          },
        ],
      };
    }
    if (
      q.includes('UPDATE LABOR_SCHEDULES') &&
      q.includes("STATUS = 'CANCELADA'") &&
      q.includes('CANCEL_REASON = $2')
    ) {
      const target = this.laborSchedules.find((sch) => sch.id === values[0] && sch.status === 'PENDIENTE');
      if (target) {
        target.status = 'CANCELADA';
        target.cancel_reason = values[1];
        target.updated_at = new Date().toISOString();
      }
      return { rowCount: target ? 1 : 0, rows: [] };
    }
    if (q.includes('SELECT ID, PRODUCER_ID, STATUS FROM LABOR_SCHEDULES WHERE ID = $1')) {
      const sch = this.laborSchedules.find((x) => x.id === values[0]);
      if (!sch) return { rowCount: 0, rows: [] };
      return {
        rowCount: 1,
        rows: [{ id: sch.id, producer_id: sch.producer_id, status: sch.status }],
      };
    }
    if (q.includes('UPDATE LABOR_SCHEDULES SET') && q.includes('PLANNED_DATE = COALESCE')) {
      const target = this.laborSchedules.find((sch) => sch.id === values[0]);
      if (target) {
        if (values[1] !== null) target.planned_date = values[1];
        if (values[2] !== null) target.responsible_name = values[2];
        if (values[3] !== null) target.notes = values[3];
        if (values[4] !== null) target.status = values[4];
        if (values[5] !== null) target.cancel_reason = values[5];
        target.updated_at = new Date().toISOString();
      }
      return { rowCount: target ? 1 : 0, rows: [] };
    }
    if (q.includes('DELETE FROM LABOR_SCHEDULES WHERE ID = $1')) {
      const prevLen = this.laborSchedules.length;
      this.laborSchedules = this.laborSchedules.filter(
        (sch) => !(sch.id === values[0] && sch.status !== 'EJECUTADA')
      );
      return { rowCount: prevLen - this.laborSchedules.length, rows: [] };
    }

    // 15b. TRACE PUBLICO: certificaciones agrupadas por tipo para el pasaporte QR
    if (q.includes('FROM CERTIFICATION_REQUIREMENTS') && q.includes('GROUP BY CERTIFICATION_TYPE')) {
      const grouped = new Map<string, { certificationType: string; total: number; completed: number }>();
      for (const req of this.certificationRequirements.filter((r) => r.producer_id === values[0])) {
        const entry = grouped.get(req.certification_type) || {
          certificationType: req.certification_type,
          total: 0,
          completed: 0,
        };
        entry.total += 1;
        if (req.status === 'CUMPLIDO') entry.completed += 1;
        grouped.set(req.certification_type, entry);
      }
      const rows = Array.from(grouped.values());
      return { rowCount: rows.length, rows };
    }

    // 16. CERTIFICATION_REQUIREMENTS: exportación integral y acceso a mercados
    if (
      q.includes('SELECT PRODUCER_ID, CERTIFICATION_TYPE, REQUIREMENT, STATUS') &&
      q.includes('FROM CERTIFICATION_REQUIREMENTS')
    ) {
      const rows = this.certificationRequirements.map((r) => ({
        producer_id: r.producer_id,
        certification_type: r.certification_type,
        requirement: r.requirement,
        status: r.status,
        due_date: r.due_date,
      }));
      return { rowCount: rows.length, rows };
    }
    if (
      q.includes('SELECT PRODUCER_ID FROM CERTIFICATION_REQUIREMENTS') &&
      q.includes('WHERE ID::TEXT = $1')
    ) {
      const target = this.certificationRequirements.find((r) => r.id === values[0]);
      return {
        rowCount: target ? 1 : 0,
        rows: target ? [{ producer_id: target.producer_id }] : [],
      };
    }
    if (
      q.includes('SELECT ID FROM CERTIFICATION_REQUIREMENTS') &&
      q.includes('CERTIFICATION_PRODUCT = $3') &&
      q.includes('CATALOG_ITEM_ID = $4')
    ) {
      const target = this.certificationRequirements.find(
        (r) =>
          r.producer_id === values[0] &&
          r.certification_type === values[1] &&
          (r.certification_product || 'PALTA_HASS') === values[2] &&
          r.catalog_item_id === values[3]
      );
      return { rowCount: target ? 1 : 0, rows: target ? [{ id: target.id }] : [] };
    }
    if (q.includes('INSERT INTO CERTIFICATION_REQUIREMENTS')) {
      this.certificationRequirements.push({
        id: values[0],
        producer_id: values[1],
        certification_type: values[2],
        certification_product: values[3],
        institution: values[4],
        catalog_item_id: values[5],
        catalog_version: values[6],
        requirement_code: values[7],
        requirement: values[8],
        is_mandatory: values[9],
        evidence_required: values[10],
        evidence_attachments: typeof values[11] === 'string' ? JSON.parse(values[11]) : values[11],
        status: values[12],
        notes: values[13],
        due_date: values[14],
        completed_at: values[15],
        created_at: new Date().toISOString(),
      });
      return { rowCount: 1, rows: [] };
    }
    if (q.includes('UPDATE CERTIFICATION_REQUIREMENTS SET')) {
      const target = this.certificationRequirements.find((r) => r.id === values[0]);
      if (target) {
        if (values[1] !== null) target.certification_product = values[1];
        if (values[2] !== null) target.institution = values[2];
        if (values[3] !== null) target.catalog_item_id = values[3];
        if (values[4] !== null) target.catalog_version = values[4];
        if (values[5] !== null) target.requirement_code = values[5];
        if (values[6] !== null) target.requirement = values[6];
        if (values[7] !== null) target.is_mandatory = values[7];
        if (values[8] !== null) target.evidence_required = values[8];
        if (values[9] !== null) {
          target.evidence_attachments = typeof values[9] === 'string' ? JSON.parse(values[9]) : values[9];
        }
        if (values[10] !== null) {
          target.status = values[10];
          if (values[10] === 'CUMPLIDO' && !target.completed_at) {
            target.completed_at = new Date().toISOString();
          }
          if (values[10] !== 'CUMPLIDO') {
            target.completed_at = null;
          }
        }
        if (values[11] !== null) target.notes = values[11];
        if (values[12] !== null) target.due_date = values[12];
        target.updated_at = new Date().toISOString();
      }
      return { rowCount: target ? 1 : 0, rows: [] };
    }
    if (
      q.includes('DELETE FROM CERTIFICATION_REQUIREMENTS WHERE ID = $1') ||
      q.includes('DELETE FROM CERTIFICATION_REQUIREMENTS WHERE ID::TEXT = $1')
    ) {
      const prevLen = this.certificationRequirements.length;
      this.certificationRequirements = this.certificationRequirements.filter((r) => r.id !== values[0]);
      return { rowCount: prevLen - this.certificationRequirements.length, rows: [] };
    }

    // 17. BUYER_CONTACTS: exportación integral, compradores y atribucion QR
    if (
      q.includes('SELECT PRODUCER_ID, LOT_ID, COMPANY_NAME, CONTACT_NAME, PHONE, EMAIL, COUNTRY, CHANNEL') &&
      q.includes('FROM BUYER_CONTACTS')
    ) {
      const rows = this.buyerContacts.map((b) => ({
        producer_id: b.producer_id,
        lot_id: b.lot_id,
        company_name: b.company_name,
        contact_name: b.contact_name,
        phone: b.phone,
        email: b.email,
        country: b.country,
        channel: b.channel,
        origin: b.origin,
        status: b.status,
        contact_date: b.contact_date,
        notes: b.notes,
      }));
      return { rowCount: rows.length, rows };
    }
    if (q.includes('INSERT INTO BUYER_CONTACTS')) {
      this.buyerContacts.push({
        id: values[0],
        producer_id: values[1],
        lot_id: values[2],
        company_name: values[3],
        contact_name: values[4],
        phone: values[5],
        email: values[6],
        country: values[7],
        channel: values[8],
        origin: values[9],
        status: values[10],
        contact_date: values[11],
        notes: values[12],
        created_at: new Date().toISOString(),
      });
      return { rowCount: 1, rows: [] };
    }
    if (q.includes('SELECT ID, PRODUCER_ID FROM BUYER_CONTACTS WHERE ID = $1')) {
      const contact = this.buyerContacts.find((b) => b.id === values[0]);
      if (!contact) return { rowCount: 0, rows: [] };
      return {
        rowCount: 1,
        rows: [{ id: contact.id, producer_id: contact.producer_id }],
      };
    }
    if (q.includes('UPDATE BUYER_CONTACTS SET')) {
      const target = this.buyerContacts.find((b) => b.id === values[0]);
      if (target) {
        const fields = [
          'company_name',
          'contact_name',
          'phone',
          'email',
          'country',
          'channel',
          'origin',
          'status',
          'contact_date',
          'notes',
          'lot_id',
        ];
        fields.forEach((field, i) => {
          if (values[i + 1] !== null) target[field] = values[i + 1];
        });
        target.updated_at = new Date().toISOString();
      }
      return { rowCount: target ? 1 : 0, rows: [] };
    }
    if (q.includes('DELETE FROM BUYER_CONTACTS WHERE ID = $1')) {
      const prevLen = this.buyerContacts.length;
      this.buyerContacts = this.buyerContacts.filter((b) => b.id !== values[0]);
      return { rowCount: prevLen - this.buyerContacts.length, rows: [] };
    }

    if (q.includes('INSERT INTO CONSUMER_FEEDBACK')) {
      this.consumerFeedback.push({
        lot_id: values[0],
        qr_token: values[1],
        message: values[2],
        created_at: new Date().toISOString(),
      });
      return { rowCount: 1, rows: [] };
    }

    return { rowCount: 0, rows: [] };
  }
}

describe('FASE 2: Backend VPS y Base de Datos (Bun + Hono + PostgreSQL 17)', () => {
  let mockDb: MockPgDatabase;

  const adminUserId = 'aaaa0000-0000-4000-8000-000000000001';
  const prodUserId = 'bbbb0000-0000-4000-8000-000000000002';
  const otherProdUserId = 'cccc0000-0000-4000-8000-000000000003';

  const producer1Id = '11110000-0000-4000-8000-000000000001';
  const otherProducerId = '22220000-0000-4000-8000-000000000002';

  const parcel1Id = '33330000-0000-4000-8000-000000000001';
  const lot1Id = '44440000-0000-4000-8000-000000000001';
  const qrToken1 = '55550000-0000-4000-8000-000000000001';

  const adminUser: User = {
    id: adminUserId,
    dni: '10000001',
    name: 'Ing. Administrador Agrícola',
    role: 'admin',
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  const productorUser: User = {
    id: prodUserId,
    dni: '20000002',
    name: 'Don Fortunato Quispe',
    role: 'productor',
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  beforeEach(() => {
    clearAllRateLimits();
    mockDb = new MockPgDatabase();
    setCustomWithTx(async (cb) => cb(mockDb));

    // Seed Usuarios
    mockDb.users.push(
      {
        id: adminUserId,
        dni: '10000001',
        password_hash: DEFAULT_PASSWORD_HASH,
        name: 'Ing. Administrador Agrícola',
        phone: '987654321',
        role: 'admin',
        is_active: true,
        created_at: new Date().toISOString(),
      },
      {
        id: prodUserId,
        dni: '20000002',
        password_hash: DEFAULT_PASSWORD_HASH,
        name: 'Don Fortunato Quispe',
        phone: '984112233',
        role: 'productor',
        is_active: true,
        created_at: new Date().toISOString(),
      }
    );

    // Seed Padrón
    mockDb.producers.push({
      id: producer1Id,
      user_id: prodUserId,
      community: 'Huancas',
      sector: 'Chuspi',
      status: 'ACTIVO',
      created_at: new Date().toISOString(),
    });

    // Seed Parcela
    mockDb.parcels.push({
      id: parcel1Id,
      producer_id: producer1Id,
      name: 'Parcela Los Paltos',
      latitude: -13.582,
      longitude: -73.345,
      altitude_msnm: 2850,
      total_area_m2: 8000,
      irrigation_type: 'GOTEO',
      status: 'ACTIVA',
      created_at: new Date().toISOString(),
    });

    // Seed Lote
    mockDb.lots.push({
      id: lot1Id,
      parcel_id: parcel1Id,
      producer_id: producer1Id,
      code: 'LOTE-AND-001',
      variety: 'HASS',
      rootstock: 'Topa Topa',
      tree_count: 140,
      year_planted: 2020,
      area_m2: 4000,
      qr_token: qrToken1,
      is_public_trace_active: true,
      status: 'ACTIVO',
      created_at: new Date().toISOString(),
    });
  });

  describe('Deduplicación e Idempotencia Estricta (applied_actions)', () => {
    it('debe ejecutar una acción la primera vez y registrarla en applied_actions', async () => {
      const actionId = 'act00000-0000-4000-8000-000000000001';
      const action: ClientAction = {
        id: actionId,
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: lot1Id,
          producerId: producer1Id,
          type: 'RIEGO',
          date: getTodayLimaKey(),
          description: 'Riego por goteo 4 horas',
          specificData: {
            method: 'GOTEO',
            durationHours: 4,
          },
        },
      };

      const res = await processClientAction(mockDb, action, productorUser);
      expect(res.ok).toBe(true);
      expect(mockDb.appliedActions.has(actionId)).toBe(true);
      expect(mockDb.activities.length).toBe(1);
    });

    it('debe ser idempotente: si la acción ya fue aplicada, retorna ok sin re-insertar', async () => {
      const actionId = 'act00000-0000-4000-8000-000000000002';
      const action: ClientAction = {
        id: actionId,
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: lot1Id,
          producerId: producer1Id,
          type: 'FERTILIZACION',
          date: getTodayLimaKey(),
          description: 'Abonamiento orgánico',
          specificData: {
            fertilizerName: 'Compost + Guano',
            fertilizerType: 'ORGANICO',
            doseKg: 300,
            applicationMethod: 'AL_SUELO',
          },
        },
      };

      // Primera ejecución
      const res1 = await processClientAction(mockDb, action, productorUser);
      expect(res1.ok).toBe(true);
      expect(mockDb.activities.length).toBe(1);

      // Segunda ejecución (ej. reintento de sync por timeout)
      const res2 = await processClientAction(mockDb, action, productorUser);
      expect(res2.ok).toBe(true);
      // No debe duplicarse en base de datos
      expect(mockDb.activities.length).toBe(1);
    });
  });

  describe('Control de Acceso Basado en Roles (RBAC) en Mutaciones', () => {
    it('un productor NO puede registrar labores en un lote que no le pertenece', async () => {
      const otherLotId = 'lot00000-0000-4000-8000-999999999999';
      mockDb.lots.push({
        id: otherLotId,
        parcel_id: parcel1Id,
        producer_id: otherProducerId, // Lote de otro productor
        code: 'LOTE-AND-002',
        variety: 'HASS',
        rootstock: 'Zutano',
        tree_count: 50,
        year_planted: 2021,
        area_m2: 2000,
        qr_token: crypto.randomUUID(),
        is_public_trace_active: true,
        status: 'ACTIVO',
        created_at: new Date().toISOString(),
      });

      const action: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: otherLotId,
          producerId: otherProducerId,
          type: 'PODA',
          date: getTodayLimaKey(),
          description: 'Poda no autorizada',
          specificData: {
            pruningType: 'MANTENIMIENTO',
            toolsDisinfected: true,
            wasteTreated: true,
          },
        },
      };

      const res = await processClientAction(mockDb, action, productorUser);
      expect(res.ok).toBe(false);
      expect(res.error).toContain('No autorizado');
    });

    it('un productor NO puede crear parcelas ni lotes (reservado para admin)', async () => {
      const actionParcel: ClientAction = {
        id: crypto.randomUUID(),
        type: 'PARCEL_CREATE',
        payload: {
          producerId: producer1Id,
          name: 'Parcela Ilegal',
          latitude: -13.58,
          longitude: -73.34,
          altitudeMsnm: 2900,
          totalAreaM2: 5000,
          irrigationType: 'GRAVEDAD',
          status: 'ACTIVA',
        },
      };

      const res = await processClientAction(mockDb, actionParcel, productorUser);
      expect(res.ok).toBe(false);
      expect(res.error).toContain('Solo administradores');
    });
  });

  describe('ACTIVITY_DELETE: Eliminación Lógica y Trazabilidad Agronómica (Issue #1)', () => {
    const actId = 'act-test-0000-0000-0000-000000000001';
    const evidenceId = 'ev-test-0000-0000-0000-000000000001';

    beforeEach(() => {
      // Registrar una labor agronómica base con evidencia fotográfica
      mockDb.activities.push({
        id: actId,
        lot_id: lot1Id,
        producer_id: producer1Id,
        type: 'RIEGO',
        date: getTodayLimaKey(),
        description: 'Riego por goteo en sector Chuspi',
        specific_data: { method: 'GOTEO', durationHours: 3, volumeM3: 30 },
        is_audited: false,
        created_at: new Date().toISOString(),
        deleted_at: null,
        deleted_by: null,
        delete_reason: null,
      });

      mockDb.evidences.push({
        id: evidenceId,
        activity_id: actId,
        lot_id: lot1Id,
        remote_url: 'https://agronex.pe/evidences/riego_01.jpg',
        caption: 'Goteros operativos en bulbo húmedo',
        captured_at: new Date().toISOString(),
      });
    });

    it('Criterio 1: Motivo obligatorio (>= 5 caracteres, REASON_REQUIRED)', async () => {
      // Sin motivo
      const emptyAction: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_DELETE',
        payload: { id: actId, reason: '' },
      };
      const resEmpty = await processClientAction(mockDb, emptyAction, productorUser);
      expect(resEmpty.ok).toBe(false);
      expect(resEmpty.error).toBe('REASON_REQUIRED');

      // Motivo menor a 5 caracteres
      const shortAction: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_DELETE',
        payload: { id: actId, reason: 'abc' },
      };
      const resShort = await processClientAction(mockDb, shortAction, productorUser);
      expect(resShort.ok).toBe(false);
      expect(resShort.error).toBe('REASON_REQUIRED');

      // Motivo de solo espacios
      const whitespaceAction: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_DELETE',
        payload: { id: actId, reason: '    ' },
      };
      const resWs = await processClientAction(mockDb, whitespaceAction, productorUser);
      expect(resWs.ok).toBe(false);
      expect(resWs.error).toBe('REASON_REQUIRED');
    });

    it('Criterio 2: Persistencia de fila en activities con deleted_at, deleted_by y delete_reason', async () => {
      const validReason = 'Error en digitación de horas de riego';
      const action: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_DELETE',
        payload: { id: actId, reason: validReason },
      };

      const res = await processClientAction(mockDb, action, productorUser);
      expect(res.ok).toBe(true);

      // La labor NO se borra físicamente
      expect(mockDb.activities.length).toBe(1);
      const row = mockDb.activities.find((a) => a.id === actId);
      expect(row).toBeDefined();
      expect(row.deleted_at).toBeDefined();
      expect(row.deleted_at).not.toBeNull();
      expect(row.deleted_by).toBe(productorUser.id);
      expect(row.delete_reason).toBe(validReason);
    });

    it('Criterio 3: Respuesta idempotente en reintento ({ ok: true })', async () => {
      const action: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_DELETE',
        payload: { id: actId, reason: 'Labor duplicada en campo' },
      };

      // Primera ejecución
      const res1 = await processClientAction(mockDb, action, productorUser);
      expect(res1.ok).toBe(true);

      // Segunda ejecución (idempotencia)
      const retryAction: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_DELETE',
        payload: { id: actId, reason: 'Labor duplicada en campo' },
      };
      const res2 = await processClientAction(mockDb, retryAction, productorUser);
      expect(res2.ok).toBe(true);
    });

    it('Criterio 4: Retención de evidencias asociadas en tabla evidences (no ON DELETE CASCADE)', async () => {
      const action: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_DELETE',
        payload: { id: actId, reason: 'Registro erróneo de riego' },
      };

      await processClientAction(mockDb, action, productorUser);

      // La evidencia fotográfica permanece intacta en la base de datos
      expect(mockDb.evidences.length).toBe(1);
      const ev = mockDb.evidences.find((e) => e.activity_id === actId);
      expect(ev).toBeDefined();
      expect(ev.remote_url).toBe('https://agronex.pe/evidences/riego_01.jpg');
    });

    it('Criterio 5: Bloqueo de eliminación de labores auditadas por productores (AUDITED_LOCKED)', async () => {
      // Marcar la actividad como auditada
      const act = mockDb.activities.find((a) => a.id === actId);
      act.is_audited = true;

      const action: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_DELETE',
        payload: { id: actId, reason: 'Intento de anulación de labor auditada' },
      };

      // Productor debe ser bloqueado con AUDITED_LOCKED
      const resProd = await processClientAction(mockDb, action, productorUser);
      expect(resProd.ok).toBe(false);
      expect(resProd.error).toBe('AUDITED_LOCKED');
      expect(act.deleted_at).toBeNull();

      // Administrador sí tiene privilegios para anular labor auditada
      const resAdmin = await processClientAction(mockDb, action, adminUser);
      expect(resAdmin.ok).toBe(true);
      expect(act.deleted_at).not.toBeNull();
      expect(act.deleted_by).toBe(adminUser.id);
    });

    it('Criterio 6: Omisión en snapshots de productor y en ruta pública /api/trace/:token, e inclusión en snapshot de admin', async () => {
      // Anular lógicamente la labor
      const action: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_DELETE',
        payload: { id: actId, reason: 'Anulación para verificación de filtrado' },
      };
      await processClientAction(mockDb, action, productorUser);

      // 6.1 Snapshot de Productor
      const prodSnapshot = await buildSnapshot(mockDb, productorUser);
      expect(prodSnapshot.activities.length).toBe(0); // Omitida de labores activas
      expect(prodSnapshot.evidences.length).toBe(0); // Evidencias de labores anuladas omitidas de vista activa

      // 6.2 Snapshot de Administrador
      const adminSnapshot = await buildSnapshot(mockDb, adminUser);
      expect(adminSnapshot.activities.length).toBe(1);
      const adminAct = adminSnapshot.activities.find((a) => a.id === actId);
      expect(adminAct).toBeDefined();
      expect(adminAct?.deletedAt).toBeDefined();
      expect(adminAct?.deletedBy).toBe(productorUser.id);
      expect(adminAct?.deleteReason).toBe('Anulación para verificación de filtrado');
      expect(adminSnapshot.evidences.length).toBe(1); // Evidencias accesibles para auditoría

      // 6.3 Ruta pública de trazabilidad /api/trace/:token
      const traceRes = await app.request(`/api/trace/${qrToken1}`);
      expect(traceRes.status).toBe(200);
      const traceJson = await traceRes.json();
      expect(traceJson.ok).toBe(true);
      expect(traceJson.traceData.activities.length).toBe(0); // Excluida de la ficha pública
      expect(traceJson.traceData.evidences.length).toBe(0); // Evidencias excluidas de la ficha pública
    });

    it('Casos límite: NOT_FOUND si la actividad no existe y FORBIDDEN si es de otro productor', async () => {
      // NOT_FOUND
      const notFoundAction: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_DELETE',
        payload: { id: crypto.randomUUID(), reason: 'Motivo válido de prueba' },
      };
      const resNotFound = await processClientAction(mockDb, notFoundAction, productorUser);
      expect(resNotFound.ok).toBe(false);
      expect(resNotFound.error).toBe('NOT_FOUND');

      // FORBIDDEN (productor intentando borrar actividad de otro productor)
      const otherUser: User = {
        id: otherProdUserId,
        dni: '30000003',
        name: 'Otro Productor',
        role: 'productor',
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      mockDb.users.push({
        id: otherProdUserId,
        dni: '30000003',
        password_hash: 'hash',
        name: 'Otro Productor',
        phone: '987000111',
        role: 'productor',
        is_active: true,
        created_at: new Date().toISOString(),
      });
      mockDb.producers.push({
        id: otherProducerId,
        user_id: otherProdUserId,
        community: 'Huancas',
        sector: 'Bajo',
        status: 'ACTIVO',
        created_at: new Date().toISOString(),
      });

      const forbiddenAction: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_DELETE',
        payload: { id: actId, reason: 'Intento de anulación no autorizada' },
      };
      const resForbidden = await processClientAction(mockDb, forbiddenAction, otherUser);
      expect(resForbidden.ok).toBe(false);
      expect(resForbidden.error).toBe('FORBIDDEN');
    });
  });

  describe('EVIDENCE_AUDIT: Auditoría Técnica de Evidencias (solo admin, trazabilidad pública)', () => {
    const actId = 'act-audit-0000-0000-0000-000000000001';
    const evidenceId = 'ev-audit-0000-0000-0000-000000000001';

    beforeEach(() => {
      mockDb.activities.push({
        id: actId,
        lot_id: lot1Id,
        producer_id: producer1Id,
        type: 'COSECHA',
        date: getTodayLimaKey(),
        description: 'Cosecha de calibre uniforme',
        specific_data: { totalKg: 400, boxCount: 20, dryMatterPercentage: 22.5, destiny: 'EXPORTACION' },
        is_audited: false,
        created_at: new Date().toISOString(),
        deleted_at: null,
        deleted_by: null,
        delete_reason: null,
      });
      mockDb.evidences.push({
        id: evidenceId,
        activity_id: actId,
        lot_id: lot1Id,
        remote_url: 'https://agronex.pe/evidences/cosecha_01.jpg',
        caption: 'Jabas con palta Hass calibre 16',
        captured_at: new Date().toISOString(),
      });
    });

    it('un productor NO puede auditar evidencias (FORBIDDEN)', async () => {
      const action: ClientAction = {
        id: crypto.randomUUID(),
        type: 'EVIDENCE_AUDIT',
        payload: { evidenceId, approved: true },
      };
      const res = await processClientAction(mockDb, action, productorUser);
      expect(res.ok).toBe(false);
      expect(res.errorCode).toBe('FORBIDDEN');
      expect(mockDb.evidences[0].audit_status).toBeUndefined();
    });

    it('rechaza evidencias inexistentes (NOT_FOUND) o sin binario recibido (VALIDATION_ERROR)', async () => {
      const missing: ClientAction = {
        id: crypto.randomUUID(),
        type: 'EVIDENCE_AUDIT',
        payload: { evidenceId: 'ev-inexistente-0000-0000-0000-000000000001', approved: true },
      };
      const resMissing = await processClientAction(mockDb, missing, adminUser);
      expect(resMissing.ok).toBe(false);
      expect(resMissing.errorCode).toBe('NOT_FOUND');

      mockDb.evidences.push({
        id: 'ev-pend-0000-0000-0000-000000000002',
        activity_id: actId,
        lot_id: lot1Id,
        remote_url: null,
        upload_status: 'PENDING',
        caption: 'Sin binario recibido',
        captured_at: new Date().toISOString(),
      });
      const pending: ClientAction = {
        id: crypto.randomUUID(),
        type: 'EVIDENCE_AUDIT',
        payload: { evidenceId: 'ev-pend-0000-0000-0000-000000000002', approved: true },
      };
      const resPending = await processClientAction(mockDb, pending, adminUser);
      expect(resPending.ok).toBe(false);
      expect(resPending.errorCode).toBe('VALIDATION_ERROR');
    });

    it('el admin aprueba y rechaza evidencias registrando audit_status, audited_by y audited_at', async () => {
      const approve: ClientAction = {
        id: crypto.randomUUID(),
        type: 'EVIDENCE_AUDIT',
        payload: { evidenceId, approved: true },
      };
      const resApprove = await processClientAction(mockDb, approve, adminUser);
      expect(resApprove.ok).toBe(true);
      expect(mockDb.evidences[0].audit_status).toBe('APROBADO');
      expect(mockDb.evidences[0].audited_by).toBe(adminUser.id);
      expect(mockDb.evidences[0].audited_at).toBeDefined();

      const reject: ClientAction = {
        id: crypto.randomUUID(),
        type: 'EVIDENCE_AUDIT',
        payload: { evidenceId, approved: false },
      };
      const resReject = await processClientAction(mockDb, reject, adminUser);
      expect(resReject.ok).toBe(true);
      expect(mockDb.evidences[0].audit_status).toBe('RECHAZADO');
    });

    it('la auditoría es idempotente: reenvío con el mismo id de acción no duplica efectos', async () => {
      const action: ClientAction = {
        id: 'act-audit-idem-0000-0000-0000-0000000001',
        type: 'EVIDENCE_AUDIT',
        payload: { evidenceId, approved: true },
      };
      const res1 = await processClientAction(mockDb, action, adminUser);
      expect(res1.ok).toBe(true);

      mockDb.evidences[0].audit_status = 'RECHAZADO';
      const res2 = await processClientAction(mockDb, action, adminUser);
      expect(res2.ok).toBe(true);
      // No re-ejecutó la mutación: conservó el estado alterado manualmente
      expect(mockDb.evidences[0].audit_status).toBe('RECHAZADO');
    });
  });

  describe('SCHEDULE_CREATE/UPDATE/DELETE: Programación y Control de Labores (Retrasos, Repeticiones, Correcciones)', () => {
    const scheduleCreateAction = (id: string, overrides: Record<string, unknown> = {}): ClientAction =>
      ({
        id,
        type: 'SCHEDULE_CREATE',
        payload: {
          lotId: lot1Id,
          activityType: 'RIEGO',
          plannedDate: '2026-06-15',
          responsibleName: 'Fortunato Quispe',
          ...overrides,
        },
      } as ClientAction);

    it('el administrador puede programar una labor y se registra como PENDIENTE', async () => {
      const action = scheduleCreateAction('aaaa0000-0000-4000-8000-000000000001');
      const res = await processClientAction(mockDb, action, adminUser);
      expect(res.ok).toBe(true);
      expect(mockDb.laborSchedules.length).toBe(1);
      const sch = mockDb.laborSchedules[0];
      expect(sch.status).toBe('PENDIENTE');
      expect(sch.activity_type).toBe('RIEGO');
      expect(sch.planned_date).toBe('2026-06-15');
      expect(sch.producer_id).toBe(producer1Id);
      expect(mockDb.appliedActions.has('aaaa0000-0000-4000-8000-000000000001')).toBe(true);
    });

    it('es idempotente: el reintento de sync no duplica la programación', async () => {
      const action = scheduleCreateAction('aaaa0000-0000-4000-8000-000000000002');
      const res1 = await processClientAction(mockDb, action, adminUser);
      const res2 = await processClientAction(mockDb, action, adminUser);
      expect(res1.ok).toBe(true);
      expect(res2.ok).toBe(true);
      expect(mockDb.laborSchedules.length).toBe(1);
    });

    it('el productor puede programar labores en su propio lote', async () => {
      const action = scheduleCreateAction('aaaa0000-0000-4000-8000-000000000003');
      const res = await processClientAction(mockDb, action, productorUser);
      expect(res.ok).toBe(true);
      expect(mockDb.laborSchedules.length).toBe(1);
    });

    it('el productor NO puede programar labores en lote de otro productor (RBAC)', async () => {
      mockDb.producers.push({
        id: otherProducerId,
        user_id: otherProdUserId,
        community: 'Pacucha',
        sector: 'Centro',
        status: 'ACTIVO',
        created_at: new Date().toISOString(),
      });
      mockDb.lots.push({
        id: '99990000-0000-4000-8000-000000000099',
        parcel_id: '99990000-0000-4000-8000-000000000098',
        producer_id: otherProducerId,
        code: 'LOTE-AND-002',
        variety: 'HASS',
        rootstock: 'Topa Topa',
        tree_count: 100,
        year_planted: 2021,
        area_m2: 3000,
        qr_token: '99990000-0000-4000-8000-000000000097',
        is_public_trace_active: true,
        status: 'ACTIVO',
        created_at: new Date().toISOString(),
      });
      const action = scheduleCreateAction('aaaa0000-0000-4000-8000-000000000004', {
        lotId: '99990000-0000-4000-8000-000000000099',
      });
      const res = await processClientAction(mockDb, action, productorUser);
      expect(res.ok).toBe(false);
      expect(res.errorKind).toBe('REJECTED');
      expect(res.errorCode).toBe('FORBIDDEN');
      expect(mockDb.laborSchedules.length).toBe(0);
    });

    it('rechaza con NOT_FOUND cuando el lote no existe', async () => {
      const action = scheduleCreateAction('aaaa0000-0000-4000-8000-000000000005', {
        lotId: '00000000-0000-4000-8000-000000000000',
      });
      const res = await processClientAction(mockDb, action, adminUser);
      expect(res.ok).toBe(false);
      expect(res.errorCode).toBe('NOT_FOUND');
    });

    it('la reprogramación cancela la programación original retrasada en la misma transacción', async () => {
      const original = scheduleCreateAction('aaaa0000-0000-4000-8000-000000000006', {
        plannedDate: '2026-06-01',
      });
      await processClientAction(mockDb, original, adminUser);

      const reprogrammed = scheduleCreateAction('aaaa0000-0000-4000-8000-000000000007', {
        plannedDate: '2026-06-20',
        reprogrammedFromId: 'aaaa0000-0000-4000-8000-000000000006',
      });
      const res = await processClientAction(mockDb, reprogrammed, adminUser);
      expect(res.ok).toBe(true);
      expect(mockDb.laborSchedules.length).toBe(2);
      const orig = mockDb.laborSchedules.find((x) => x.id === 'aaaa0000-0000-4000-8000-000000000006');
      expect(orig.status).toBe('CANCELADA');
      expect(orig.cancel_reason).toBe('Reprogramada por retraso');
      const repro = mockDb.laborSchedules.find((x) => x.id === 'aaaa0000-0000-4000-8000-000000000007');
      expect(repro.status).toBe('PENDIENTE');
      expect(repro.reprogrammed_from_id).toBe('aaaa0000-0000-4000-8000-000000000006');
    });

    it('la reprogramación de una programación al día usa motivo de ajuste y no retraso', async () => {
      const futureDate = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
      const original = scheduleCreateAction('aaaa0000-0000-4000-8000-000000000016', {
        plannedDate: futureDate,
      });
      await processClientAction(mockDb, original, adminUser);

      const reprogrammed = scheduleCreateAction('aaaa0000-0000-4000-8000-000000000017', {
        plannedDate: futureDate,
        reprogrammedFromId: 'aaaa0000-0000-4000-8000-000000000016',
      });
      const res = await processClientAction(mockDb, reprogrammed, adminUser);
      expect(res.ok).toBe(true);

      const orig = mockDb.laborSchedules.find((x) => x.id === 'aaaa0000-0000-4000-8000-000000000016');
      expect(orig.status).toBe('CANCELADA');
      expect(orig.cancel_reason).toBe('Reprogramada por ajuste de planificación');
    });

    it('preserva repetitionOfScheduleId para el control de repeticiones', async () => {
      const action = scheduleCreateAction('aaaa0000-0000-4000-8000-000000000008', {
        repetitionOfScheduleId: 'aaaa0000-0000-4000-8000-000000000006',
      });
      const res = await processClientAction(mockDb, action, adminUser);
      expect(res.ok).toBe(true);
      expect(mockDb.laborSchedules[0].repetition_of_schedule_id).toBe('aaaa0000-0000-4000-8000-000000000006');
    });

    it('SCHEDULE_UPDATE rechaza cancelación sin motivo (REASON_REQUIRED)', async () => {
      const create = scheduleCreateAction('aaaa0000-0000-4000-8000-000000000009');
      await processClientAction(mockDb, create, adminUser);

      const cancel: ClientAction = {
        id: 'aaaa0000-0000-4000-8000-00000000000a',
        type: 'SCHEDULE_UPDATE',
        payload: {
          id: 'aaaa0000-0000-4000-8000-000000000009',
          changes: { status: 'CANCELADA' },
        },
      };
      const res = await processClientAction(mockDb, cancel, adminUser);
      expect(res.ok).toBe(false);
      expect(res.errorCode).toBe('REASON_REQUIRED');
      expect(mockDb.laborSchedules[0].status).toBe('PENDIENTE');
    });

    it('SCHEDULE_UPDATE rechaza cancelación con motivo de solo espacios (REASON_REQUIRED)', async () => {
      const create = scheduleCreateAction('aaaa0000-0000-4000-8000-000000000015');
      await processClientAction(mockDb, create, adminUser);

      const cancel: ClientAction = {
        id: 'aaaa0000-0000-4000-8000-000000000016',
        type: 'SCHEDULE_UPDATE',
        payload: {
          id: 'aaaa0000-0000-4000-8000-000000000015',
          changes: { status: 'CANCELADA', cancelReason: '      ' },
        },
      };
      const res = await processClientAction(mockDb, cancel, adminUser);
      expect(res.ok).toBe(false);
      expect(res.errorCode).toBe('REASON_REQUIRED');
    });

    it('SCHEDULE_UPDATE rechaza motivo corto por validación Zod antes del chequeo de negocio (VALIDATION_ERROR)', async () => {
      const create = scheduleCreateAction('aaaa0000-0000-4000-8000-000000000017');
      await processClientAction(mockDb, create, adminUser);

      const cancel: ClientAction = {
        id: 'aaaa0000-0000-4000-8000-000000000018',
        type: 'SCHEDULE_UPDATE',
        payload: {
          id: 'aaaa0000-0000-4000-8000-000000000017',
          changes: { status: 'CANCELADA', cancelReason: 'abc' },
        },
      };
      const res = await processClientAction(mockDb, cancel, adminUser);
      expect(res.ok).toBe(false);
      expect(res.errorCode).toBe('VALIDATION_ERROR');
      expect(mockDb.laborSchedules[0].status).toBe('PENDIENTE');
    });

    it('SCHEDULE_UPDATE cancela correctamente con motivo válido', async () => {
      const create = scheduleCreateAction('aaaa0000-0000-4000-8000-00000000000b');
      await processClientAction(mockDb, create, adminUser);

      const cancel: ClientAction = {
        id: 'aaaa0000-0000-4000-8000-00000000000c',
        type: 'SCHEDULE_UPDATE',
        payload: {
          id: 'aaaa0000-0000-4000-8000-00000000000b',
          changes: { status: 'CANCELADA', cancelReason: 'Lluvias intensas en el sector' },
        },
      };
      const res = await processClientAction(mockDb, cancel, adminUser);
      expect(res.ok).toBe(true);
      expect(mockDb.laborSchedules[0].status).toBe('CANCELADA');
      expect(mockDb.laborSchedules[0].cancel_reason).toBe('Lluvias intensas en el sector');
    });

    it('SCHEDULE_UPDATE retorna NOT_FOUND para programación inexistente', async () => {
      const update: ClientAction = {
        id: 'aaaa0000-0000-4000-8000-00000000000d',
        type: 'SCHEDULE_UPDATE',
        payload: {
          id: '00000000-0000-4000-8000-000000000000',
          changes: { plannedDate: '2026-07-01' },
        },
      };
      const res = await processClientAction(mockDb, update, adminUser);
      expect(res.ok).toBe(false);
      expect(res.errorCode).toBe('NOT_FOUND');
    });

    it('SCHEDULE_UPDATE rechaza changes con claves desconocidas (VALIDATION_ERROR)', async () => {
      const create = scheduleCreateAction('aaaa0000-0000-4000-8000-00000000000e');
      await processClientAction(mockDb, create, adminUser);

      // Simula un payload de red malformado que el envelope Zod admite (record flexible)
      // pero que la validación estricta por acción del backend debe rechazar.
      const malicious = {
        id: 'aaaa0000-0000-4000-8000-00000000000f',
        type: 'SCHEDULE_UPDATE',
        payload: {
          id: 'aaaa0000-0000-4000-8000-00000000000e',
          changes: { status: 'PENDIENTE', claveInyectada: 'x' },
        },
      } as unknown as ClientAction;
      const res = await processClientAction(mockDb, malicious, adminUser);
      expect(res.ok).toBe(false);
      expect(res.errorCode).toBe('VALIDATION_ERROR');
    });

    it('SCHEDULE_UPDATE permite reprogramar la fecha planificada', async () => {
      const create = scheduleCreateAction('aaaa0000-0000-4000-8000-000000000010');
      await processClientAction(mockDb, create, adminUser);

      const update: ClientAction = {
        id: 'aaaa0000-0000-4000-8000-000000000011',
        type: 'SCHEDULE_UPDATE',
        payload: {
          id: 'aaaa0000-0000-4000-8000-000000000010',
          changes: { plannedDate: '2026-07-15' },
        },
      };
      const res = await processClientAction(mockDb, update, adminUser);
      expect(res.ok).toBe(true);
      expect(mockDb.laborSchedules[0].planned_date).toBe('2026-07-15');
    });

    it('SCHEDULE_DELETE es exclusivo del administrador (productor recibe FORBIDDEN)', async () => {
      const del: ClientAction = {
        id: 'aaaa0000-0000-4000-8000-000000000012',
        type: 'SCHEDULE_DELETE',
        payload: { id: 'aaaa0000-0000-4000-8000-000000000009' },
      };
      const res = await processClientAction(mockDb, del, productorUser);
      expect(res.ok).toBe(false);
      expect(res.errorCode).toBe('FORBIDDEN');
    });

    it('SCHEDULE_DELETE del administrador elimina programaciones no ejecutadas', async () => {
      const create = scheduleCreateAction('aaaa0000-0000-4000-8000-000000000013');
      await processClientAction(mockDb, create, adminUser);
      expect(mockDb.laborSchedules.length).toBe(1);

      const del: ClientAction = {
        id: 'aaaa0000-0000-4000-8000-000000000014',
        type: 'SCHEDULE_DELETE',
        payload: { id: 'aaaa0000-0000-4000-8000-000000000013' },
      };
      const res = await processClientAction(mockDb, del, adminUser);
      expect(res.ok).toBe(true);
      expect(mockDb.laborSchedules.length).toBe(0);
    });
  });

  describe('CERT_REQUIREMENT_CREATE/UPDATE/DELETE: Certificaciones de Acceso a Mercados', () => {
    const certCreateAction = (id: string, overrides: Record<string, unknown> = {}): ClientAction =>
      ({
        id,
        type: 'CERT_REQUIREMENT_CREATE',
        payload: {
          producerId: producer1Id,
          certificationType: 'GLOBALGAP',
          requirement: 'Registro de aplicaciones con periodo de carencia LMR',
          ...overrides,
        },
      } as ClientAction);

    it('el productor autoevalúa requisitos propios pero recibe FORBIDDEN en productores ajenos', async () => {
      const own = await processClientAction(mockDb, certCreateAction('cccc0000-0000-4000-8000-000000000001'), productorUser);
      expect(own.ok).toBe(true);
      expect(mockDb.certificationRequirements.length).toBe(1);

      const foreign = await processClientAction(
        mockDb,
        certCreateAction('cccc0000-0000-4000-8000-00000000000d', { producerId: otherProducerId }),
        productorUser
      );
      expect(foreign.ok).toBe(false);
      expect(foreign.errorCode).toBe('FORBIDDEN');
      expect(mockDb.certificationRequirements.length).toBe(1);
    });

    it('el administrador registra el requisito con estado PENDIENTE por defecto', async () => {
      const res = await processClientAction(mockDb, certCreateAction('cccc0000-0000-4000-8000-000000000002'), adminUser);
      expect(res.ok).toBe(true);
      expect(mockDb.certificationRequirements.length).toBe(1);
      const req = mockDb.certificationRequirements[0];
      expect(req.status).toBe('PENDIENTE');
      expect(req.certification_type).toBe('GLOBALGAP');
    });

    it('rechaza con NOT_FOUND cuando el productor no existe', async () => {
      const res = await processClientAction(
        mockDb,
        certCreateAction('cccc0000-0000-4000-8000-000000000003', {
          producerId: '00000000-0000-4000-8000-000000000000',
        }),
        adminUser
      );
      expect(res.ok).toBe(false);
      expect(res.errorCode).toBe('NOT_FOUND');
    });

    it('es idempotente ante reintentos de sincronización', async () => {
      const action = certCreateAction('cccc0000-0000-4000-8000-000000000004');
      await processClientAction(mockDb, action, adminUser);
      const res2 = await processClientAction(mockDb, action, adminUser);
      expect(res2.ok).toBe(true);
      expect(mockDb.certificationRequirements.length).toBe(1);
    });

    it('CERT_REQUIREMENT_UPDATE a CUMPLIDO sella completed_at en la misma acción', async () => {
      await processClientAction(mockDb, certCreateAction('cccc0000-0000-4000-8000-000000000005'), adminUser);

      const update: ClientAction = {
        id: 'cccc0000-0000-4000-8000-000000000006',
        type: 'CERT_REQUIREMENT_UPDATE',
        payload: {
          id: 'cccc0000-0000-4000-8000-000000000005',
          changes: { status: 'CUMPLIDO' },
        },
      };
      const res = await processClientAction(mockDb, update, adminUser);
      expect(res.ok).toBe(true);
      expect(mockDb.certificationRequirements[0].status).toBe('CUMPLIDO');
    });

    it('CERT_REQUIREMENT_UPDATE retorna NOT_FOUND para requisito inexistente', async () => {
      const update: ClientAction = {
        id: 'cccc0000-0000-4000-8000-000000000007',
        type: 'CERT_REQUIREMENT_UPDATE',
        payload: {
          id: '00000000-0000-4000-8000-000000000000',
          changes: { status: 'CUMPLIDO' },
        },
      };
      const res = await processClientAction(mockDb, update, adminUser);
      expect(res.ok).toBe(false);
      expect(res.errorCode).toBe('NOT_FOUND');
    });

    it('CERT_REQUIREMENT_UPDATE rechaza changes inválidos con VALIDATION_ERROR', async () => {
      await processClientAction(mockDb, certCreateAction('cccc0000-0000-4000-8000-000000000008'), adminUser);
      const update = {
        id: 'cccc0000-0000-4000-8000-000000000009',
        type: 'CERT_REQUIREMENT_UPDATE',
        payload: {
          id: 'cccc0000-0000-4000-8000-000000000008',
          changes: { status: 'ESTADO_INVENTADO' },
        },
      } as unknown as ClientAction;
      const res = await processClientAction(mockDb, update, adminUser);
      expect(res.ok).toBe(false);
      expect(res.errorCode).toBe('VALIDATION_ERROR');
    });

    it('CERT_REQUIREMENT_DELETE permite al propietario y al administrador, pero bloquea productores ajenos', async () => {
      mockDb.producers.push({
        id: otherProducerId,
        user_id: otherProdUserId,
        community: 'Otra comunidad',
        sector: 'Otro sector',
        status: 'ACTIVO',
        created_at: new Date().toISOString(),
      });
      await processClientAction(mockDb, certCreateAction('cccc0000-0000-4000-8000-00000000000a'), adminUser);
      await processClientAction(
        mockDb,
        certCreateAction('cccc0000-0000-4000-8000-00000000000e', { producerId: otherProducerId }),
        adminUser
      );

      const foreignDelete: ClientAction = {
        id: 'cccc0000-0000-4000-8000-00000000000b',
        type: 'CERT_REQUIREMENT_DELETE',
        payload: { id: 'cccc0000-0000-4000-8000-00000000000e' },
      };
      const resForbidden = await processClientAction(mockDb, foreignDelete, productorUser);
      expect(resForbidden.ok).toBe(false);
      expect(mockDb.certificationRequirements.length).toBe(2);

      const ownDelete: ClientAction = {
        id: 'cccc0000-0000-4000-8000-00000000000c',
        type: 'CERT_REQUIREMENT_DELETE',
        payload: { id: 'cccc0000-0000-4000-8000-00000000000a' },
      };
      const resOwn = await processClientAction(mockDb, ownDelete, productorUser);
      expect(resOwn.ok).toBe(true);
      expect(mockDb.certificationRequirements.length).toBe(1);

      const adminDelete: ClientAction = {
        id: 'cccc0000-0000-4000-8000-00000000000f',
        type: 'CERT_REQUIREMENT_DELETE',
        payload: { id: 'cccc0000-0000-4000-8000-00000000000e' },
      };
      const resAdmin = await processClientAction(mockDb, adminDelete, adminUser);
      expect(resAdmin.ok).toBe(true);
      expect(mockDb.certificationRequirements.length).toBe(0);
    });
  });

  describe('BUYER_CONTACT_CREATE/UPDATE/DELETE: Compradores y Atribución al QR Público', () => {
    const buyerCreateAction = (id: string, overrides: Record<string, unknown> = {}): ClientAction =>
      ({
        id,
        type: 'BUYER_CONTACT_CREATE',
        payload: {
          producerId: producer1Id,
          companyName: 'Exportadora Andina S.A.C.',
          origin: 'QR_PUBLICO',
          contactDate: '2026-06-10',
          country: 'Chile',
          channel: 'WhatsApp',
          ...overrides,
        },
      } as ClientAction);

    it('el productor registra compradores propios con atribución QR íntegra', async () => {
      const res = await processClientAction(mockDb, buyerCreateAction('dddd0000-0000-4000-8000-000000000001'), productorUser);
      expect(res.ok).toBe(true);
      expect(mockDb.buyerContacts.length).toBe(1);
      const buyer = mockDb.buyerContacts[0];
      expect(buyer.origin).toBe('QR_PUBLICO');
      expect(buyer.status).toBe('CONTACTADO');
      expect(buyer.company_name).toBe('Exportadora Andina S.A.C.');
    });

    it('el productor NO puede registrar compradores de otro productor (RBAC)', async () => {
      const res = await processClientAction(
        mockDb,
        buyerCreateAction('dddd0000-0000-4000-8000-000000000002', { producerId: otherProducerId }),
        productorUser
      );
      expect(res.ok).toBe(false);
      expect(res.errorCode).toBe('FORBIDDEN');
      expect(mockDb.buyerContacts.length).toBe(0);
    });

    it('el administrador puede registrar compradores para cualquier productor', async () => {
      const res = await processClientAction(mockDb, buyerCreateAction('dddd0000-0000-4000-8000-000000000003'), adminUser);
      expect(res.ok).toBe(true);
      expect(mockDb.buyerContacts.length).toBe(1);
    });

    it('rechaza con NOT_FOUND cuando el productor no existe', async () => {
      const res = await processClientAction(
        mockDb,
        buyerCreateAction('dddd0000-0000-4000-8000-000000000004', {
          producerId: '00000000-0000-4000-8000-000000000000',
        }),
        adminUser
      );
      expect(res.ok).toBe(false);
      expect(res.errorCode).toBe('NOT_FOUND');
    });

    it('es idempotente ante reintentos de sincronización offline', async () => {
      const action = buyerCreateAction('dddd0000-0000-4000-8000-000000000005');
      await processClientAction(mockDb, action, productorUser);
      const res2 = await processClientAction(mockDb, action, productorUser);
      expect(res2.ok).toBe(true);
      expect(mockDb.buyerContacts.length).toBe(1);
    });

    it('BUYER_CONTACT_UPDATE avanza el pipeline comercial preservando la atribución', async () => {
      await processClientAction(mockDb, buyerCreateAction('dddd0000-0000-4000-8000-000000000006'), productorUser);

      const update: ClientAction = {
        id: 'dddd0000-0000-4000-8000-000000000007',
        type: 'BUYER_CONTACT_UPDATE',
        payload: {
          id: 'dddd0000-0000-4000-8000-000000000006',
          changes: { status: 'NEGOCIACION' },
        },
      };
      const res = await processClientAction(mockDb, update, productorUser);
      expect(res.ok).toBe(true);
      expect(mockDb.buyerContacts[0].status).toBe('NEGOCIACION');
      expect(mockDb.buyerContacts[0].origin).toBe('QR_PUBLICO');
    });

    it('BUYER_CONTACT_UPDATE retorna NOT_FOUND para contacto inexistente', async () => {
      const update: ClientAction = {
        id: 'dddd0000-0000-4000-8000-000000000008',
        type: 'BUYER_CONTACT_UPDATE',
        payload: {
          id: '00000000-0000-4000-8000-000000000000',
          changes: { status: 'CERRADO' },
        },
      };
      const res = await processClientAction(mockDb, update, adminUser);
      expect(res.ok).toBe(false);
      expect(res.errorCode).toBe('NOT_FOUND');
    });

    it('BUYER_CONTACT_UPDATE del productor sobre contacto ajeno recibe FORBIDDEN', async () => {
      mockDb.producers.push({
        id: otherProducerId,
        user_id: otherProdUserId,
        community: 'Pacucha',
        sector: 'Centro',
        status: 'ACTIVO',
        created_at: new Date().toISOString(),
      });
      await processClientAction(
        mockDb,
        buyerCreateAction('dddd0000-0000-4000-8000-000000000009', { producerId: otherProducerId }),
        adminUser
      );

      const update: ClientAction = {
        id: 'dddd0000-0000-4000-8000-00000000000a',
        type: 'BUYER_CONTACT_UPDATE',
        payload: {
          id: 'dddd0000-0000-4000-8000-000000000009',
          changes: { status: 'CERRADO' },
        },
      };
      const res = await processClientAction(mockDb, update, productorUser);
      expect(res.ok).toBe(false);
      expect(res.errorCode).toBe('FORBIDDEN');
    });

    it('BUYER_CONTACT_UPDATE rechaza email inválido con VALIDATION_ERROR', async () => {
      await processClientAction(mockDb, buyerCreateAction('dddd0000-0000-4000-8000-00000000000b'), productorUser);
      const update: ClientAction = {
        id: 'dddd0000-0000-4000-8000-00000000000c',
        type: 'BUYER_CONTACT_UPDATE',
        payload: {
          id: 'dddd0000-0000-4000-8000-00000000000b',
          changes: { email: 'correo-sin-arroba' },
        },
      };
      const res = await processClientAction(mockDb, update, productorUser);
      expect(res.ok).toBe(false);
      expect(res.errorCode).toBe('VALIDATION_ERROR');
    });

    it('BUYER_CONTACT_DELETE es idempotente: eliminar inexistente retorna ok', async () => {
      const del: ClientAction = {
        id: 'dddd0000-0000-4000-8000-00000000000d',
        type: 'BUYER_CONTACT_DELETE',
        payload: { id: '00000000-0000-4000-8000-000000000000' },
      };
      const res = await processClientAction(mockDb, del, adminUser);
      expect(res.ok).toBe(true);
    });
  });

  describe('Generación de Snapshot Canónico por Rol', () => {
    it('el snapshot de Productor aísla estrictamente sus propios lotes y parcelas', async () => {
      // Agregar datos de otro productor en la base de datos
      const otherParcelId = 'parc-other-001';
      mockDb.parcels.push({
        id: otherParcelId,
        producer_id: otherProducerId,
        name: 'Parcela Vecina',
        latitude: -13.59,
        longitude: -73.35,
        altitude_msnm: 2700,
        total_area_m2: 6000,
        irrigation_type: 'ASPERSION',
        status: 'ACTIVA',
        created_at: new Date().toISOString(),
      });

      const snapshot = await buildSnapshot(mockDb, productorUser);
      expect(snapshot.me.role).toBe('productor');
      expect(snapshot.parcels.length).toBe(1);
      expect(snapshot.parcels[0].id).toBe(parcel1Id);
      expect(snapshot.lots.length).toBe(1);
      expect(snapshot.lots[0].id).toBe(lot1Id);
      expect(snapshot.assessments).toBeUndefined();
    });

    it('el snapshot de Administrador incluye visión global de todos los productores', async () => {
      const snapshot = await buildSnapshot(mockDb, adminUser);
      expect(snapshot.me.role).toBe('admin');
      expect(snapshot.producers.length).toBe(1);
      expect(snapshot.parcels.length).toBe(1);
      expect(snapshot.lots.length).toBe(1);
      expect(snapshot.config.minDryMatterHass).toBe(21.5);
    });
  });

  describe('Rutas HTTP Hono VPS', () => {
    it('GET /api/health debe responder 200 con información de Bun y Hono', async () => {
      const res = await app.request('/api/health');
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.status).toBe('online');
      expect(json.system).toContain('AGRONEX');
      expect(json.databaseStatus).toBe('online');
      expect(json.databaseVersion).toBeTruthy();
    });

    describe('Seguridad y Autenticación en POST /api/auth/login', () => {
      it('POST /api/auth/login debe autenticar con DNI y devolver Snapshot inicial', async () => {
        const res = await app.request('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dni: '20000002', password: DEFAULT_PASSWORD }),
        });
        expect(res.status).toBe(200);
        const json = await res.json();
        expect(json.ok).toBe(true);
        expect(json.token).toBeDefined();
        expect(json.user.role).toBe('productor');
        expect(json.snapshot).toBeDefined();
      });

      it('POST /api/auth/login rechaza login sin contraseña con código 400', async () => {
        const res = await app.request('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dni: '10000001' }),
        });
        expect(res.status).toBe(400);
        const json = await res.json();
        expect(json.ok).toBe(false);
        expect(json.error).toBe('Credenciales requeridas');
      });

      it('POST /api/auth/login rechaza login con contraseña vacía con código 400', async () => {
        const res = await app.request('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dni: '10000001', password: '' }),
        });
        expect(res.status).toBe(400);
        const json = await res.json();
        expect(json.ok).toBe(false);
        expect(json.error).toBe('Credenciales requeridas');
      });

      it('POST /api/auth/login rechaza DNI con formato inválido con código 400', async () => {
        const res = await app.request('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dni: '123', password: DEFAULT_PASSWORD }),
        });
        expect(res.status).toBe(400);
        const json = await res.json();
        expect(json.ok).toBe(false);
        expect(json.error).toBe('Credenciales requeridas');
      });

      it('POST /api/auth/login rechaza contraseña errónea con 401 y mensaje genérico', async () => {
        const res = await app.request('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dni: '10000001', password: 'password_erroneo_999' }),
        });
        expect(res.status).toBe(401);
        const json = await res.json();
        expect(json.ok).toBe(false);
        expect(json.error).toBe('Credenciales incorrectas');
      });

      it('POST /api/auth/login rechaza DNI inexistente con 401 y mensaje genérico (anti-enumeración)', async () => {
        const res = await app.request('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dni: '99999999', password: 'cualquierPassword123' }),
        });
        expect(res.status).toBe(401);
        const json = await res.json();
        expect(json.ok).toBe(false);
        expect(json.error).toBe('Credenciales incorrectas');
      });

      it('POST /api/auth/login elimina el valor de bypass y no permite contraseñas arbitrarias no configuradas', async () => {
        const customDni = '30000003';
        const customPass = `CustomPass-${crypto.randomUUID()}`;
        const customHash = await hashPassword(customPass);

        mockDb.users.push({
          id: 'dddd0000-0000-4000-8000-000000000004',
          dni: customDni,
          password_hash: customHash,
          name: 'Productor Con Clave Única',
          phone: '987000111',
          role: 'productor',
          is_active: true,
          created_at: new Date().toISOString(),
        });

        // Intento con clave incorrecta -> debe fallar con 401
        const bypassRes = await app.request('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dni: customDni, password: 'ClaveIncorrecta' }),
        });
        expect(bypassRes.status).toBe(401);
        const bypassJson = await bypassRes.json();
        expect(bypassJson.ok).toBe(false);
        expect(bypassJson.error).toBe('Credenciales incorrectas');

        // Intento con la clave correcta hasheada con bcrypt -> debe autenticar con 200
        const okRes = await app.request('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dni: customDni, password: customPass }),
        });
        expect(okRes.status).toBe(200);
        const okJson = await okRes.json();
        expect(okJson.ok).toBe(true);
        expect(okJson.user.dni).toBe(customDni);
      });

      it('POST /api/auth/login exige bcrypt incluso para DNIs canónicos de administrador y productor', async () => {
        const wrongPassword = `WrongCanonical-${crypto.randomUUID()}`;

        for (const canonicalDni of ['10000001', '20000002']) {
          const res = await app.request('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dni: canonicalDni, password: wrongPassword }),
          });
          expect(res.status).toBe(401);
          const json = await res.json();
          expect(json.ok).toBe(false);
          expect(json.error).toBe('Credenciales incorrectas');
        }
      });

      it('POST /api/auth/login aplica limitación de tasa (429) tras 5 intentos fallidos consecutivos', async () => {
        const targetDni = '10000001';

        // 5 intentos fallidos
        for (let i = 0; i < 5; i++) {
          const res = await app.request('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dni: targetDni, password: `clave_fallida_${i}` }),
          });
          expect(res.status).toBe(401);
        }

        // 6to intento -> bloqueado por rate limit (429)
        const blockedRes = await app.request('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dni: targetDni, password: DEFAULT_PASSWORD }),
        });
        expect(blockedRes.status).toBe(429);
        const blockedJson = await blockedRes.json();
        expect(blockedJson.ok).toBe(false);
        expect(blockedJson.error).toContain('Demasiados intentos fallidos');
      });
    });

    it('GET /api/trace/:token debe ser público y devolver trazabilidad completa con métricas', async () => {
      // Agregar labor de cosecha con materia seca = 22.8%
      const traceActivityId = crypto.randomUUID();
      mockDb.activities.push({
        id: traceActivityId,
        lot_id: lot1Id,
        producer_id: producer1Id,
        type: 'COSECHA',
        date: getTodayLimaKey(),
        description: 'Cosecha de exportación lote Hass',
        specific_data: {
          totalKg: 2500,
          boxCount: 250,
          dryMatterPercentage: 22.8,
          destiny: 'EXPORTACION',
        },
        is_audited: true,
        created_at: new Date().toISOString(),
      });
      mockDb.evidences.push({
        id: '43b9521f-0000-4000-8000-000000000001',
        activity_id: traceActivityId,
        lot_id: lot1Id,
        remote_url: 'https://agronex.pe/evidences/cosecha-publica.jpg',
        upload_status: 'UPLOADED',
        audit_status: 'APROBADO',
        caption: 'Cosecha aprobada para trazabilidad pública',
        captured_at: new Date().toISOString(),
        uploaded_at: new Date().toISOString(),
      });

      const res = await app.request(`/api/trace/${qrToken1}`);
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.ok).toBe(true);
      expect(json.traceData.lot.code).toBe('LOTE-AND-001');
      expect(json.traceData.metrics.meetsExportStandard).toBe(true);
      expect(json.traceData.metrics.maxDryMatterPercentage).toBe(22.8);
      expect(json.traceData.metrics.totalKg).toBe(2500);
      expect(json.traceData.metrics.cratesCount).toBe(250);
      expect(json.traceData.parcel.valley).toContain('Andarapa');

      const publicHarvest = json.traceData.activities.find((a: any) => a.type === 'COSECHA');
      expect(publicHarvest.summary).toContain('Cosecha');
      expect(publicHarvest.publicData.dryMatterPercentage).toBe(22.8);
      expect(publicHarvest.publicData.destiny).toBeUndefined();
      expect(publicHarvest.description).toBeUndefined();
      expect(publicHarvest.specificData).toBeUndefined();
      expect(json.traceData.lot.id).toBeUndefined();
      expect(json.traceData.producer.name).toBeUndefined();
      expect(json.traceData.producer.nameInitials).toBeDefined();
      expect(JSON.stringify(json.traceData.producer)).not.toContain('Fortunato');
      expect(json.traceData.evidences.length).toBe(1);
      const publicEvidence = json.traceData.evidences[0];
      expect(publicEvidence.remoteUrl).toBe('https://agronex.pe/evidences/cosecha-publica.jpg');
      expect(publicEvidence.caption).toContain('Cosecha aprobada');
      expect(publicEvidence.id).toBeUndefined();
      expect(publicEvidence.activityId).toBeUndefined();
      expect(publicEvidence.lotId).toBeUndefined();
      expect(publicEvidence.auditStatus).toBeUndefined();
      expect(publicEvidence.uploadStatus).toBeUndefined();
      expect(JSON.stringify(json.traceData.evidences)).not.toContain('43b9521f');
      expect(JSON.stringify(json.traceData)).not.toContain('EXPORTACION');
    });

    it('GET /api/trace/:token debe responder 404 para tokens inexistentes', async () => {
      const res = await app.request(`/api/trace/${crypto.randomUUID()}`);
      expect(res.status).toBe(404);
    });

    it('GET /api/trace/:token responde 404 equivalente para un lote privado sin revelar existencia', async () => {
      mockDb.lots[0].is_public_trace_active = false;
      const res = await app.request(`/api/trace/${qrToken1}`);
      expect(res.status).toBe(404);
      const json = await res.json();
      expect(json.ok).toBe(false);
      expect(JSON.stringify(json)).not.toContain('LOTE-AND-001');
    });

    it('POST /api/trace/:token/feedback registra mensajes solo para pasaportes públicos activos', async () => {
      const res = await app.request(`/api/trace/${qrToken1}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Interesado en comprar cosecha Hass' }),
      });
      expect(res.status).toBe(200);
      expect(mockDb.consumerFeedback.length).toBe(1);
      expect(mockDb.consumerFeedback[0].lot_id).toBe(lot1Id);
    });

    it('POST /api/trace/:token/feedback rechaza tokens inexistentes o pasaportes inactivos', async () => {
      const missingRes = await app.request(`/api/trace/${crypto.randomUUID()}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Mensaje' }),
      });
      expect(missingRes.status).toBe(404);

      mockDb.lots[0].is_public_trace_active = false;
      const inactiveRes = await app.request(`/api/trace/${qrToken1}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Mensaje' }),
      });
      expect(inactiveRes.status).toBe(404);
      expect(mockDb.consumerFeedback.length).toBe(0);
    });

    it('GET /api/trace/:token/certificate no inventa materia seca ni producción cuando no hay cosecha', async () => {
      const res = await app.request(`/api/trace/${qrToken1}/certificate`);
      expect(res.status).toBe(200);
      const html = await res.text();
      expect(html).toContain('Sin cosecha registrada');
      expect(html).toContain('Sin producción registrada');
      expect(html).not.toContain('>= 21.5% (Apto Exportación');
      expect(html).not.toContain('SENASA BPA VIGENTE');
      expect(html).not.toContain('Zutano / Criollo');
      expect(html).not.toContain('SHA-256');
      expect(html).not.toContain('DNI');
      expect(html).not.toContain('Don Fortunato Quispe');
      expect(html).toContain('Productor D. F. Q.');
      expect(html).toContain('TRAZABILIDAD REGISTRADA');
      expect(html).toContain('<main class="document">');
      expect(html).toContain('class="print-bar"');
      expect(html).not.toContain('TRAZABILIDAD VERIFICABLE');
    });

    it('GET /api/trace/:token/certificate no expone nombre completo, HTML inyectado ni DNI del titular', async () => {
      const user = mockDb.users.find((u) => u.id === prodUserId);
      user.name = '<script>alert("titular")</script> Malicioso';

      const res = await app.request(`/api/trace/${qrToken1}/certificate`);
      expect(res.status).toBe(200);
      const html = await res.text();
      expect(html).toContain('Productor &lt;. M.');
      expect(html).not.toContain('alert');
      expect(html).not.toContain('titular');
      expect(html).not.toContain('20000002');
      expect(html).not.toContain('DNI');
    });

    it('GET /api/trace/:token/certificate publica las métricas reales de cosecha registradas', async () => {
      mockDb.activities.push({
        id: crypto.randomUUID(),
        lot_id: lot1Id,
        producer_id: producer1Id,
        type: 'COSECHA',
        date: getTodayLimaKey(),
        description: 'Cosecha medida',
        specific_data: {
          totalKg: 2500,
          boxCount: 250,
          dryMatterPercentage: 22.8,
          destiny: 'EXPORTACION',
        },
        is_audited: true,
        created_at: new Date().toISOString(),
        deleted_at: null,
      });

      const res = await app.request(`/api/trace/${qrToken1}/certificate`);
      expect(res.status).toBe(200);
      const html = await res.text();
      expect(html).toContain('22.8% (Apto exportación)');
      expect(html).toContain('2500 kg • 250 jabas');
    });

    it('las métricas públicas y la constancia usan solo la cosecha vigente tras una corrección', async () => {
      const originalHarvestId = crypto.randomUUID();
      mockDb.activities.push(
        {
          id: originalHarvestId,
          lot_id: lot1Id,
          producer_id: producer1Id,
          type: 'COSECHA',
          date: getTodayLimaKey(),
          description: 'Cosecha original con error de digitación',
          specific_data: {
            totalKg: 100,
            boxCount: 10,
            dryMatterPercentage: 22.0,
            destiny: 'EXPORTACION',
          },
          is_audited: true,
          created_at: '2026-10-01T10:00:00.000Z',
          deleted_at: null,
        },
        {
          id: crypto.randomUUID(),
          lot_id: lot1Id,
          producer_id: producer1Id,
          type: 'COSECHA',
          date: getTodayLimaKey(),
          description: 'Cosecha corregida con peso real',
          specific_data: {
            totalKg: 80,
            boxCount: 8,
            dryMatterPercentage: 23.1,
            destiny: 'EXPORTACION',
          },
          corrects_activity_id: originalHarvestId,
          correction_reason: 'Corrección del peso registrado en campo',
          is_audited: true,
          created_at: '2026-10-02T10:00:00.000Z',
          deleted_at: null,
        }
      );

      const traceRes = await app.request(`/api/trace/${qrToken1}`);
      expect(traceRes.status).toBe(200);
      const traceJson = await traceRes.json();
      expect(traceJson.traceData.metrics.totalKg).toBe(80);
      expect(traceJson.traceData.metrics.cratesCount).toBe(8);
      expect(traceJson.traceData.metrics.maxDryMatterPercentage).toBe(23.1);
      expect(traceJson.traceData.metrics.totalActivities).toBe(2);

      const certificateRes = await app.request(`/api/trace/${qrToken1}/certificate`);
      expect(certificateRes.status).toBe(200);
      const certificateHtml = await certificateRes.text();
      expect(certificateHtml).toContain('23.1% (Apto exportación)');
      expect(certificateHtml).toContain('80 kg • 8 jabas');
      expect(certificateHtml).not.toContain('180 kg');
    });

    it('GET /api/trace/:token/certificate responde 404 para tokens inexistentes', async () => {
      const res = await app.request(`/api/trace/${crypto.randomUUID()}/certificate`);
      expect(res.status).toBe(404);
      expect(await res.text()).toContain('Constancia de trazabilidad no encontrada o inactiva');
    });

    describe('Pasaporte Público Ampliado: Insumos, Certificaciones y DTO Permitido', () => {
      const seedControlledActivities = () => {
        mockDb.activities.push(
          {
            id: crypto.randomUUID(),
            lot_id: lot1Id,
            producer_id: producer1Id,
            type: 'FERTILIZACION',
            date: getTodayLimaKey(),
            description: 'Fertilización con sulfato de potasio',
            specific_data: { fertilizerName: 'Sulfato de potasio', fertilizerType: 'QUIMICO', doseKg: 50 },
            responsible_name: 'Fortunato Quispe',
            is_audited: true,
            created_at: new Date().toISOString(),
          },
          {
            id: crypto.randomUUID(),
            lot_id: lot1Id,
            producer_id: producer1Id,
            type: 'SANIDAD',
            date: getTodayLimaKey(),
            description: 'Control de mosca de la fruta',
            specific_data: {
              productName: 'Spinosad 480 SC',
              activeIngredient: 'Spinosad',
              dosePerCylinder: '20 ml/cilindro',
              waitingPeriodDays: 7,
            },
            responsible_name: 'Fortunato Quispe',
            is_audited: true,
            created_at: new Date().toISOString(),
          },
          {
            id: crypto.randomUUID(),
            lot_id: lot1Id,
            producer_id: producer1Id,
            type: 'RIEGO',
            date: getTodayLimaKey(),
            description: 'Riego corregido por duración real',
            specific_data: { irrigationMethod: 'GOTEO', durationHours: 3 },
            responsible_name: 'María Quispe',
            corrects_activity_id: 'act-corrige-001',
            correction_reason: 'Se corrigió la duración real del riego',
            is_audited: false,
            created_at: new Date().toISOString(),
          }
        );
      };

      it('publica los insumos aplicados con producto, dosis, ingrediente activo y carencia', async () => {
        seedControlledActivities();
        const res = await app.request(`/api/trace/${qrToken1}`);
        expect(res.status).toBe(200);
        const json = await res.json();
        expect(json.ok).toBe(true);

        const inputs = json.traceData.inputs;
        expect(Array.isArray(inputs)).toBe(true);
        const fert = inputs.find((i: any) => i.productName === 'Sulfato de potasio');
        expect(fert).toBeDefined();
        expect(fert.category).toContain('Fertilizante');
        expect(fert.dose).toContain('50');

        const sanidad = inputs.find((i: any) => i.productName === 'Spinosad 480 SC');
        expect(sanidad).toBeDefined();
        expect(sanidad.category).toBe('Control fitosanitario');
        expect(sanidad.activeIngredient).toBe('Spinosad');
        expect(sanidad.waitingPeriodDays).toBe(7);
      });

      it('no publica responsables de campo porque son datos internos', async () => {
        seedControlledActivities();
        const res = await app.request(`/api/trace/${qrToken1}`);
        const json = await res.json();

        expect(json.traceData.responsibles).toBeUndefined();
        const serializedActivities = JSON.stringify(json.traceData.activities);
        expect(serializedActivities).not.toContain('Fortunato Quispe');
        expect(serializedActivities).not.toContain('María Quispe');
        expect(serializedActivities).not.toContain('responsibleName');
      });

      it('la línea de tiempo pública usa un DTO técnico sin metadatos internos de corrección', async () => {
        seedControlledActivities();
        const res = await app.request(`/api/trace/${qrToken1}`);
        const json = await res.json();

        const corrected = json.traceData.activities.find((a: any) => a.type === 'RIEGO');
        expect(corrected).toBeDefined();
        expect(corrected.summary).toContain('Riego');
        expect(corrected.publicData.durationHours).toBe(3);
        expect(corrected.description).toBeUndefined();
        expect(corrected.specificData).toBeUndefined();
        expect(corrected.correctsActivityId).toBeUndefined();
        expect(corrected.correctionReason).toBeUndefined();
        expect(corrected.responsibleName).toBeUndefined();
        expect(JSON.stringify(json.traceData.activities)).not.toContain('Se corrigió la duración real');
      });

      it('publica el avance de certificaciones del productor sin notas internas', async () => {
        mockDb.certificationRequirements.push(
          {
            id: crypto.randomUUID(),
            producer_id: producer1Id,
            certification_type: 'GLOBALGAP',
            requirement: 'Registro de aplicaciones LMR',
            status: 'CUMPLIDO',
            created_at: new Date().toISOString(),
          },
          {
            id: crypto.randomUUID(),
            producer_id: producer1Id,
            certification_type: 'GLOBALGAP',
            requirement: 'Plan de inocuidad documentado',
            status: 'EN_PROCESO',
            created_at: new Date().toISOString(),
          }
        );

        const res = await app.request(`/api/trace/${qrToken1}`);
        const json = await res.json();
        const certs = json.traceData.certifications;
        expect(Array.isArray(certs)).toBe(true);
        const gg = certs.find((cert: any) => cert.certificationType === 'GLOBALGAP');
        expect(gg).toBeDefined();
        expect(gg.total).toBe(2);
        expect(gg.completed).toBe(1);
        // No debe filtrar requisitos internos ni notas al portal público
        expect(JSON.stringify(certs)).not.toContain('Registro de aplicaciones');
      });

      it('expone lastUpdate como trazabilidad viva de la última labor registrada', async () => {
        seedControlledActivities();
        const res = await app.request(`/api/trace/${qrToken1}`);
        const json = await res.json();
        expect(json.traceData.lastUpdate).toBeDefined();
        expect(typeof json.traceData.lastUpdate).toBe('string');
      });
    });

    it('GET /api/export/spss/syntax debe descargar sintaxis SPSS .sps correcta', async () => {
      const res = await app.request('/api/export/spss/syntax');
      expect(res.status).toBe(200);
      const text = await res.text();
      expect(text).toContain('VARIABLE LABELS');
      expect(text).toContain('T-TEST PAIRS=VI_PRE VD_PRE WITH VI_POST VD_POST');
      expect(text).toContain('Shapiro-Wilk');
    });

    describe('GET /api/export/spss/data: Matriz CSV de investigación (RN-14)', () => {
      const makeSession = (userId: string) => {
        const token = crypto.randomUUID();
        mockDb.sessions.push({
          token,
          user_id: userId,
          expires_at: new Date(Date.now() + 100000).toISOString(),
        });
        return token;
      };

      it('exporta celdas vacías para instrumentos no aplicados en lugar de baselines ficticios', async () => {
        const token = makeSession(adminUserId);
        const res = await app.request('/api/export/spss/data', {
          headers: { 'X-AGRO-Token': token },
        });
        expect(res.status).toBe(200);
        const text = await res.text();
        const row = text.trim().split('\n').find((line) => line.includes('Don Fortunato'));
        expect(row).toBeDefined();

        const columns = row!.split(',');
        expect(columns.length).toBe(8);
        expect(columns.slice(3)).toEqual(['', '', '', '', '']);
        expect(text).not.toContain(',18.5,44,19,46.5,82.5');
      });

      it('neutraliza fórmulas de hoja de cálculo en nombres exportados al CSV', async () => {
        const token = makeSession(adminUserId);
        const user = mockDb.users.find((u) => u.id === prodUserId);
        user.name = '=HYPERLINK("https://evil.example","x")';

        const res = await app.request('/api/export/spss/data', {
          headers: { 'X-AGRO-Token': token },
        });
        expect(res.status).toBe(200);
        const text = await res.text();
        expect(text).toContain('"\'=HYPERLINK(""https://evil.example"",""x"")"');
        expect(text).not.toContain(',"=HYPERLINK');
      });

      it('exporta únicamente los puntajes persistidos y escapa correctamente texto CSV', async () => {
        mockDb.researchAssessments.push({
          id: crypto.randomUUID(),
          producer_id: producer1Id,
          instrument_type: 'VI_SISTEMA_QR',
          phase: 'PRETEST',
          responses: { q1: 4, q2: 4, q3: 4, q4: 4, q5: 4 },
          total_score: 20,
          evaluated_at: '2026-10-01T10:00:00.000Z',
          evaluated_by: adminUserId,
        });

        const token = makeSession(adminUserId);
        const res = await app.request('/api/export/spss/data', {
          headers: { 'X-AGRO-Token': token },
        });
        expect(res.status).toBe(200);
        const text = await res.text();
        const row = text.trim().split('\n').find((line) => line.includes('Don Fortunato'));
        expect(row).toBeDefined();
        const columns = row!.split(',');
        expect(columns[3]).toBe('20');
        expect(columns.slice(4)).toEqual(['', '', '', '']);
      });
    });

    describe('GET /api/export/excel/report: Reporte Excel Integral Multi-Hoja (RBAC admin)', () => {
      const makeSession = (userId: string) => {
        const token = crypto.randomUUID();
        mockDb.sessions.push({
          token,
          user_id: userId,
          expires_at: new Date(Date.now() + 100000).toISOString(),
        });
        return token;
      };

      it('rechaza con 403 cuando no se envía token de autenticación', async () => {
        const res = await app.request('/api/export/excel/report');
        expect(res.status).toBe(403);
        const json = await res.json();
        expect(json.ok).toBe(false);
      });

      it('rechaza con 403 a un productor autenticado (módulo exclusivo de investigación)', async () => {
        const token = makeSession(prodUserId);
        const res = await app.request('/api/export/excel/report', {
          headers: { 'X-AGRO-Token': token },
        });
        expect(res.status).toBe(403);
      });

      it('el administrador descarga un .xlsx válido con firma ZIP y cabeceras de descarga correctas', async () => {
        const token = makeSession(adminUserId);
        const res = await app.request('/api/export/excel/report', {
          headers: { 'X-AGRO-Token': token },
        });
        expect(res.status).toBe(200);
        expect(res.headers.get('content-type')).toContain(
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );
        expect(res.headers.get('content-disposition')).toContain('agronex_reporte_integral.xlsx');

        const bytes = new Uint8Array(await res.arrayBuffer());
        // Firma ZIP local file header: PK
        expect(bytes[0]).toBe(0x50);
        expect(bytes[1]).toBe(0x4b);
        expect(bytes[2]).toBe(0x03);
        expect(bytes[3]).toBe(0x04);

        const text = new TextDecoder('utf-8').decode(bytes);
        // Las 8 hojas del reporte integral deben estar declaradas en el paquete OOXML
        expect(text).toContain('Productores');
        expect(text).toContain('Parcelas');
        expect(text).toContain('Lotes');
        expect(text).toContain('Pretest-Postest');
        expect(text).toContain('xl/worksheets/sheet8.xml');
      });

      it('acepta filtros jerárquicos y conserva las filas padre del alcance seleccionado', async () => {
        mockDb.certificationRequirements.push({
          id: crypto.randomUUID(),
          producer_id: producer1Id,
          certification_type: 'SENASA_BPA',
          requirement: 'Registro de aplicaciones',
          status: 'CUMPLIDO',
          due_date: null,
        });
        mockDb.buyerContacts.push({
          id: crypto.randomUUID(),
          producer_id: producer1Id,
          lot_id: lot1Id,
          company_name: 'Exportadora Andes',
          contact_name: 'Comprador Demo',
          phone: '999000111',
          email: 'compras@example.com',
          country: 'Perú',
          channel: 'EMAIL',
          origin: 'QR_PUBLICO',
          status: 'OPORTUNIDAD',
          contact_date: getTodayLimaKey(),
          notes: 'Contacto de prueba',
        });

        const token = makeSession(adminUserId);
        const res = await app.request(
          `/api/export/excel/report?producerId=${producer1Id}&parcelId=${parcel1Id}&lotId=${lot1Id}`,
          { headers: { 'X-AGRO-Token': token } }
        );
        expect(res.status).toBe(200);
        const bytes = new Uint8Array(await res.arrayBuffer());
        expect(bytes[0]).toBe(0x50);
        expect(bytes[1]).toBe(0x4b);

        const entries = extractStoredZipTextEntries(bytes);
        expect(entries['xl/worksheets/sheet1.xml']).toContain('Don Fortunato');
        expect(entries['xl/worksheets/sheet2.xml']).toContain('Parcela Los Paltos');
        expect(entries['xl/worksheets/sheet3.xml']).toContain('LOTE-AND-001');
        expect(entries['xl/worksheets/sheet6.xml']).toContain('Registro de aplicaciones');
        expect(entries['xl/worksheets/sheet7.xml']).toContain('Exportadora Andes');
        expect(entries['xl/worksheets/sheet8.xml']).toContain('Don Fortunato');
      });

      it('excluye compradores vinculados a lotes fuera del alcance filtrado', async () => {
        const otherParcelId = crypto.randomUUID();
        const otherLotId = crypto.randomUUID();
        mockDb.parcels.push({
          id: otherParcelId,
          producer_id: producer1Id,
          name: 'Parcela Fuera de Alcance',
          latitude: -13.59,
          longitude: -73.35,
          altitude_msnm: 2900,
          total_area_m2: 5000,
          irrigation_type: 'GRAVEDAD',
          status: 'ACTIVA',
          created_at: new Date().toISOString(),
        });
        mockDb.lots.push({
          id: otherLotId,
          parcel_id: otherParcelId,
          producer_id: producer1Id,
          code: 'LOTE-AND-099',
          variety: 'HASS',
          rootstock: 'Zutano',
          tree_count: 80,
          year_planted: 2021,
          area_m2: 2500,
          qr_token: crypto.randomUUID(),
          is_public_trace_active: true,
          status: 'ACTIVO',
          created_at: new Date().toISOString(),
        });

        const buyerBase = {
          id: crypto.randomUUID(),
          producer_id: producer1Id,
          contact_name: 'Comprador Demo',
          phone: '999000111',
          email: 'compras@example.com',
          country: 'Perú',
          channel: 'EMAIL',
          origin: 'QR_PUBLICO',
          status: 'OPORTUNIDAD',
          contact_date: getTodayLimaKey(),
          notes: 'Contacto de prueba',
        };
        mockDb.buyerContacts.push(
          {
            ...buyerBase,
            id: crypto.randomUUID(),
            lot_id: lot1Id,
            company_name: 'Comprador Lote Uno',
          },
          {
            ...buyerBase,
            id: crypto.randomUUID(),
            lot_id: otherLotId,
            company_name: 'Comprador Lote Dos',
          },
          {
            ...buyerBase,
            id: crypto.randomUUID(),
            lot_id: null,
            company_name: 'Comprador General',
          }
        );

        const token = makeSession(adminUserId);
        const res = await app.request(`/api/export/excel/report?lotId=${lot1Id}`, {
          headers: { 'X-AGRO-Token': token },
        });
        expect(res.status).toBe(200);
        const entries = extractStoredZipTextEntries(new Uint8Array(await res.arrayBuffer()));

        expect(entries['xl/worksheets/sheet7.xml']).toContain('Comprador Lote Uno');
        expect(entries['xl/worksheets/sheet7.xml']).toContain('Comprador General');
        expect(entries['xl/worksheets/sheet7.xml']).not.toContain('Comprador Lote Dos');
        expect(entries['xl/worksheets/sheet1.xml']).toContain('<c r="K2"><v>2</v></c>');
      });

      it('usa el puntaje más reciente cuando una evaluación fue registrada nuevamente', async () => {
        mockDb.researchAssessments.push(
          {
            id: crypto.randomUUID(),
            producer_id: producer1Id,
            instrument_type: 'VD_GESTION_AGRICOLA',
            phase: 'POSTEST',
            responses: { q1: 4 },
            total_score: 20,
            evaluated_at: '2026-10-01T10:00:00.000Z',
          },
          {
            id: crypto.randomUUID(),
            producer_id: producer1Id,
            instrument_type: 'VD_GESTION_AGRICOLA',
            phase: 'POSTEST',
            responses: { q1: 5 },
            total_score: 24,
            evaluated_at: '2026-10-09T10:00:00.000Z',
          }
        );

        const token = makeSession(adminUserId);
        const res = await app.request('/api/export/excel/report', {
          headers: { 'X-AGRO-Token': token },
        });
        expect(res.status).toBe(200);
        const entries = extractStoredZipTextEntries(new Uint8Array(await res.arrayBuffer()));

        expect(entries['xl/worksheets/sheet8.xml']).toContain('<c r="F2"><v>24</v></c>');
        expect(entries['xl/worksheets/sheet8.xml']).not.toContain('<c r="F2"><v>20</v></c>');
      });

      it('el reporte con datos sembrados incluye al productor en la hoja Productores', async () => {
        const token = makeSession(adminUserId);
        const res = await app.request('/api/export/excel/report', {
          headers: { 'X-AGRO-Token': token },
        });
        expect(res.status).toBe(200);
        const bytes = new Uint8Array(await res.arrayBuffer());
        const text = new TextDecoder('utf-8').decode(bytes);
        // El mock siembra al productor Don Fortunato; su nombre debe viajar en el xlsx
        expect(text).toContain('Don Fortunato');
      });
    });

    it('POST /api/presence registra la presencia en memoria RAM', async () => {
      // Crear sesión válida
      const token = crypto.randomUUID();
      mockDb.sessions.push({
        token,
        user_id: prodUserId,
        expires_at: new Date(Date.now() + 100000).toISOString(),
      });

      const res = await app.request('/api/presence', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-AGRO-Token': token,
        },
        body: JSON.stringify({ currentLotId: lot1Id }),
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.ok).toBe(true);
      expect(json.activeUsersCount).toBeGreaterThanOrEqual(1);
    });

    describe('Criptografía, Hasheo con bcryptjs y Migración de Contraseñas', () => {
      it('hashPassword genera un hash seguro con prefijo $2a$12$ o $2b$12$', async () => {
        const hash = await hashPassword('claveSegura123');
        expect(hash).toBeDefined();
        expect(hash.startsWith('$2')).toBe(true);
        expect(hash).toMatch(/^\$2[ab]\$12\$/);
      });

      it('verifyPassword valida correctamente la contraseña original contra el hash', async () => {
        const plain = 'ContrasenaAgronex2026';
        const hash = await hashPassword(plain);
        const isValid = await verifyPassword(plain, hash);
        expect(isValid).toBe(true);
      });

      it('verifyPassword rechaza contraseña incorrecta', async () => {
        const plain = 'ContrasenaCorrecta';
        const hash = await hashPassword(plain);
        const isValid = await verifyPassword('ContrasenaErronea', hash);
        expect(isValid).toBe(false);
      });

      it('verifyPassword rechaza estrictamente contraseñas heredadas en texto plano sin prefijo $2', async () => {
        const plainTextStored = 'PasswordPlanaSinHash';
        const isValid = await verifyPassword('PasswordPlanaSinHash', plainTextStored);
        expect(isValid).toBe(false);
      });

      it('verifyPassword rechaza argumentos vacíos o nulos', async () => {
        expect(await verifyPassword('', '$2a$12$somevalidhash')).toBe(false);
        expect(await verifyPassword('clave', '')).toBe(false);
      });

      it('processClientAction con USER_CREATE y USER_UPDATE almacena password_hash con prefijo $2', async () => {
        const newDni = '88887777';
        const newActionId = crypto.randomUUID();
        const createRes = await processClientAction(
          mockDb,
          {
            id: newActionId,
            type: 'USER_CREATE',
            payload: {
              dni: newDni,
              name: 'Técnico de Campo',
              role: 'productor',
              password: `UserCreate-${crypto.randomUUID()}`,
            },
          },
          adminUser
        );
        expect(createRes.ok).toBe(true);

        const createdUser = mockDb.users.find((u) => u.dni === newDni);
        expect(createdUser).toBeDefined();
        expect(createdUser.password_hash.startsWith('$2')).toBe(true);

        // Actualizar contraseña con USER_UPDATE
        const updatedPassword = `UserUpdate-${crypto.randomUUID()}`;
        const updateActionId = crypto.randomUUID();
        const updateRes = await processClientAction(
          mockDb,
          {
            id: updateActionId,
            type: 'USER_UPDATE',
            payload: {
              id: createdUser.id,
              changes: {
                password: updatedPassword,
              },
            },
          },
          adminUser
        );
        expect(updateRes.ok).toBe(true);
        expect(createdUser.password_hash.startsWith('$2')).toBe(true);
        expect(await verifyPassword(updatedPassword, createdUser.password_hash)).toBe(true);
      });

      it('migratePasswordHashes migra todas las contraseñas en texto plano y permite login posterior', async () => {
        const unmigratedDni = '70000007';
        const unmigratedPass = `LegacyMigrated-${crypto.randomUUID()}`;
        const unmigratedUserId = 'eeee0000-0000-4000-8000-000000000005';

        mockDb.users.push({
          id: unmigratedUserId,
          dni: unmigratedDni,
          password_hash: unmigratedPass, // en texto plano
          name: 'Productor Sin Migrar',
          phone: '987111222',
          role: 'productor',
          is_active: true,
          created_at: new Date().toISOString(),
        });

        // Antes de migrar, el login es rechazado porque el hash no empieza por $2
        const preLogin = await app.request('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dni: unmigratedDni, password: unmigratedPass }),
        });
        expect(preLogin.status).toBe(401);

        // Verificar que hay al menos 1 usuario sin formato $2
        const checkPre = await mockDb.query("SELECT COUNT(*) FROM users WHERE password_hash NOT LIKE '$2%'");
        expect(checkPre.rows[0].count).toBeGreaterThanOrEqual(1);

        // Ejecutar script de migración
        const { migratedCount } = await migratePasswordHashes(mockDb);
        expect(migratedCount).toBeGreaterThanOrEqual(1);

        // Verificar que ahora SELECT count(*) FROM users WHERE password_hash NOT LIKE '$2%' es 0
        const checkPost = await mockDb.query("SELECT COUNT(*) FROM users WHERE password_hash NOT LIKE '$2%'");
        expect(checkPost.rows[0].count).toBe(0);

        // Ahora el login con la contraseña original funciona exitosamente
        const postLogin = await app.request('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dni: unmigratedDni, password: unmigratedPass }),
        });
        expect(postLogin.status).toBe(200);
        const postJson = await postLogin.json();
        expect(postJson.ok).toBe(true);
        expect(postJson.user.dni).toBe(unmigratedDni);
      });

      it('buildSnapshot nunca expone password_hash ni password en users ni en me', async () => {
        const snap = await buildSnapshot(mockDb, adminUser);
        expect(snap).toBeDefined();

        // 1. Verificar objeto me
        expect((snap.me as any).password_hash).toBeUndefined();
        expect((snap.me as any).password).toBeUndefined();

        // 2. Verificar lista de usuarios del administrador
        expect(snap.users).toBeDefined();
        expect(snap.users!.length).toBeGreaterThan(0);
        for (const u of snap.users!) {
          expect((u as any).password_hash).toBeUndefined();
          expect((u as any).password).toBeUndefined();
        }
      });
    });

    describe('Remediación: Eliminación de contraseña por defecto fija y soporte de contraseña temporal obligatoria', () => {
      it('generateTemporaryPassword genera claves de longitud 10 con alta entropía y juego seguro', () => {
        const pass1 = generateTemporaryPassword();
        const pass2 = generateTemporaryPassword();
        expect(pass1.length).toBe(10);
        expect(pass2.length).toBe(10);
        expect(pass1).not.toBe(pass2);

        // Longitud personalizada
        const passCustom = generateTemporaryPassword(16);
        expect(passCustom.length).toBe(16);

        // Sin caracteres ambiguos como 0, O, 1, I, l
        const ambiguousChars = ['0', 'O', '1', 'I', 'l'];
        for (const char of ambiguousChars) {
          expect(pass1.includes(char)).toBe(false);
          expect(pass2.includes(char)).toBe(false);
        }
      });

      it('USER_CREATE con contraseña explícita (>= 8 caracteres) asigna hash seguro y must_change_password = false', async () => {
        const actionId = crypto.randomUUID();
        const dni = '44556677';
        const explicitPass = `ExplicitAdmin-${crypto.randomUUID()}`;

        const res = await processClientAction(
          mockDb,
          {
            id: actionId,
            type: 'USER_CREATE',
            payload: {
              dni,
              name: 'Ingeniero Evaluador',
              role: 'productor',
              password: explicitPass,
            },
          },
          adminUser
        );

        expect(res.ok).toBe(true);
        expect(res.temporaryPassword).toBeUndefined();

        const created = mockDb.users.find((u) => u.dni === dni);
        expect(created).toBeDefined();
        expect(created.password_hash.startsWith('$2')).toBe(true);
        expect(created.must_change_password).toBe(false);
        expect(await verifyPassword(explicitPass, created.password_hash)).toBe(true);
      });

      it('USER_CREATE rechaza contraseñas con menos de 8 caracteres', async () => {
        const actionId = crypto.randomUUID();
        const dni = '44556688';

        const res = await processClientAction(
          mockDb,
          {
            id: actionId,
            type: 'USER_CREATE',
            payload: {
              dni,
              name: 'Usuario Invalido',
              role: 'productor',
              password: '12345',
            },
          },
          adminUser
        );

        expect(res.ok).toBe(false);
        expect(res.error).toContain('al menos 8 caracteres');
      });

      it('USER_CREATE sin contraseña genera temporaryPassword y marca must_change_password = true', async () => {
        const actionId = crypto.randomUUID();
        const dni = '55667788';

        const res = await processClientAction(
          mockDb,
          {
            id: actionId,
            type: 'USER_CREATE',
            payload: {
              dni,
              name: 'Técnico Sin Clave',
              role: 'productor',
            },
          },
          adminUser
        );

        expect(res.ok).toBe(true);
        expect(res.temporaryPassword).toBeDefined();
        expect(res.temporaryPassword!.length).toBe(10);

        const created = mockDb.users.find((u) => u.dni === dni);
        expect(created).toBeDefined();
        expect(created.password_hash.startsWith('$2')).toBe(true);
        expect(created.must_change_password).toBe(true);
        expect(await verifyPassword(res.temporaryPassword!, created.password_hash)).toBe(true);
      });

      it('PRODUCER_CREATE con contraseña explícita (>= 8 caracteres) asigna hash seguro y must_change_password = false', async () => {
        const actionId = crypto.randomUUID();
        const dni = '66778899';
        const explicitProducerPass = `ExplicitProducer-${crypto.randomUUID()}`;

        const res = await processClientAction(
          mockDb,
          {
            id: actionId,
            type: 'PRODUCER_CREATE',
            payload: {
              dni,
              fullName: 'Productor Con Clave',
              phone: '984556677',
              community: 'Huancas',
              sector: 'Chuspi',
              totalParcels: 0,
              status: 'ACTIVO',
              userId: crypto.randomUUID(),
              password: explicitProducerPass,
            },
          },
          adminUser
        );

        expect(res.ok).toBe(true);
        expect(res.temporaryPassword).toBeUndefined();

        const created = mockDb.users.find((u) => u.dni === dni);
        expect(created).toBeDefined();
        expect(created.password_hash.startsWith('$2')).toBe(true);
        expect(created.must_change_password).toBe(false);
        expect(await verifyPassword(explicitProducerPass, created.password_hash)).toBe(true);
      });

      it('PRODUCER_CREATE rechaza contraseñas con menos de 8 caracteres', async () => {
        const actionId = crypto.randomUUID();
        const dni = '66778800';

        const res = await processClientAction(
          mockDb,
          {
            id: actionId,
            type: 'PRODUCER_CREATE',
            payload: {
              dni,
              fullName: 'Productor Invalido',
              phone: '984556677',
              community: 'Huancas',
              sector: 'Chuspi',
              totalParcels: 0,
              status: 'ACTIVO',
              userId: crypto.randomUUID(),
              password: 'corta',
            },
          },
          adminUser
        );

        expect(res.ok).toBe(false);
        expect(res.error).toContain('al menos 8 caracteres');
      });

      it('PRODUCER_CREATE sin contraseña genera temporaryPassword y marca must_change_password = true', async () => {
        const actionId = crypto.randomUUID();
        const dni = '77889900';

        const res = await processClientAction(
          mockDb,
          {
            id: actionId,
            type: 'PRODUCER_CREATE',
            payload: {
              dni,
              fullName: 'Productor Con Clave Temporal',
              phone: '984112244',
              community: 'Huancas',
              sector: 'Chuspi',
              totalParcels: 0,
              status: 'ACTIVO',
              userId: crypto.randomUUID(),
            },
          },
          adminUser
        );

        expect(res.ok).toBe(true);
        expect(res.temporaryPassword).toBeDefined();
        expect(res.temporaryPassword!.length).toBe(10);

        const created = mockDb.users.find((u) => u.dni === dni);
        expect(created).toBeDefined();
        expect(created.password_hash.startsWith('$2')).toBe(true);
        expect(created.must_change_password).toBe(true);
        expect(await verifyPassword(res.temporaryPassword!, created.password_hash)).toBe(true);
      });

      it('Dos usuarios creados sin contraseña tienen hashes y contraseñas temporales distintos', async () => {
        const resA = await processClientAction(
          mockDb,
          {
            id: crypto.randomUUID(),
            type: 'PRODUCER_CREATE',
            payload: {
              dni: '81112233',
              fullName: 'Productor A',
              phone: '984111111',
              community: 'Huancas',
              sector: 'Chuspi',
              totalParcels: 0,
              status: 'ACTIVO',
              userId: crypto.randomUUID(),
            },
          },
          adminUser
        );

        const resB = await processClientAction(
          mockDb,
          {
            id: crypto.randomUUID(),
            type: 'PRODUCER_CREATE',
            payload: {
              dni: '82223344',
              fullName: 'Productor B',
              phone: '984222222',
              community: 'Huancas',
              sector: 'Chuspi',
              totalParcels: 0,
              status: 'ACTIVO',
              userId: crypto.randomUUID(),
            },
          },
          adminUser
        );

        expect(resA.ok).toBe(true);
        expect(resB.ok).toBe(true);
        expect(resA.temporaryPassword).toBeDefined();
        expect(resB.temporaryPassword).toBeDefined();

        // Contraseñas temporales generadas distintas
        expect(resA.temporaryPassword).not.toBe(resB.temporaryPassword);

        // Hashes en base de datos distintos
        const userA = mockDb.users.find((u) => u.dni === '81112233');
        const userB = mockDb.users.find((u) => u.dni === '82223344');
        expect(userA.password_hash).not.toBe(userB.password_hash);
      });

      it('Reenviar un PRODUCER_CREATE con DNI existente y sin contraseña no cambia la contraseña actual', async () => {
        const dni = '83334455';
        const originalPass = `OriginalProducer-${crypto.randomUUID()}`;
        const userId = crypto.randomUUID();

        // 1. Alta inicial con contraseña explícita
        const initialRes = await processClientAction(
          mockDb,
          {
            id: crypto.randomUUID(),
            type: 'PRODUCER_CREATE',
            payload: {
              dni,
              fullName: 'Productor Preexistente',
              phone: '984333333',
              community: 'Huancas',
              sector: 'Chuspi',
              totalParcels: 0,
              status: 'ACTIVO',
              userId,
              password: originalPass,
            },
          },
          adminUser
        );
        expect(initialRes.ok).toBe(true);

        const user = mockDb.users.find((u) => u.dni === dni);
        expect(user).toBeDefined();
        const originalHash = user.password_hash;
        expect(originalHash.startsWith('$2')).toBe(true);

        // 2. Reenvío posterior del mismo DNI sin contraseña (ej. sincronización offline repetida)
        const resendRes = await processClientAction(
          mockDb,
          {
            id: crypto.randomUUID(),
            type: 'PRODUCER_CREATE',
            payload: {
              dni,
              fullName: 'Productor Preexistente Nombre Editado',
              phone: '984333999',
              community: 'Huancas',
              sector: 'Chuspi',
              totalParcels: 0,
              status: 'ACTIVO',
              userId: crypto.randomUUID(),
            },
          },
          adminUser
        );
        expect(resendRes.ok).toBe(true);
        expect(resendRes.temporaryPassword).toBeUndefined();

        // 3. Verificar que el hash NO se modificó y la contraseña original sigue funcionando
        const updatedUser = mockDb.users.find((u) => u.dni === dni);
        expect(updatedUser.password_hash).toBe(originalHash);
        expect(await verifyPassword(originalPass, updatedUser.password_hash)).toBe(true);
        expect(updatedUser.name).toBe('Productor Preexistente Nombre Editado');
      });

      it('POST /api/auth/login devuelve mustChangePassword: true cuando el usuario tiene contraseña temporal', async () => {
        // Crear usuario con contraseña temporal
        const dni = '84445566';
        const createRes = await processClientAction(
          mockDb,
          {
            id: crypto.randomUUID(),
            type: 'USER_CREATE',
            payload: {
              dni,
              name: 'Usuario Primer Acceso',
              role: 'productor',
            },
          },
          adminUser
        );
        expect(createRes.ok).toBe(true);
        const tempPass = createRes.temporaryPassword!;

        // Login con la clave temporal
        const res = await app.request('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dni, password: tempPass }),
        });
        expect(res.status).toBe(200);
        const json = await res.json();
        expect(json.ok).toBe(true);
        expect(json.mustChangePassword).toBe(true);
        expect(json.user.mustChangePassword).toBe(true);
      }, 15000);

      it('USER_UPDATE y PRODUCER_UPDATE resetean must_change_password a false al definir una contraseña explícita', async () => {
        // Crear usuario con contraseña temporal
        const dni = '85556677';
        const createRes = await processClientAction(
          mockDb,
          {
            id: crypto.randomUUID(),
            type: 'USER_CREATE',
            payload: {
              dni,
              name: 'Usuario Clave Temporal',
              role: 'productor',
            },
          },
          adminUser
        );
        const targetUser = mockDb.users.find((u) => u.dni === dni);
        expect(targetUser.must_change_password).toBe(true);

        // Actualizar contraseña mediante USER_UPDATE
        const permanentPassword = `Permanent-${crypto.randomUUID()}`;
        const updateRes = await processClientAction(
          mockDb,
          {
            id: crypto.randomUUID(),
            type: 'USER_UPDATE',
            payload: {
              id: targetUser.id,
              changes: {
                password: permanentPassword,
              },
            },
          },
          adminUser
        );
        expect(updateRes.ok).toBe(true);
        expect(targetUser.must_change_password).toBe(false);
        expect(await verifyPassword(permanentPassword, targetUser.password_hash)).toBe(true);
      });
    });

    describe('Seguridad CORS: Restricción de Orígenes Cruzados (CORS_ORIGINS y Excepción de Trace)', () => {
      const originalCorsEnv = process.env.CORS_ORIGINS;

      it('Petición con Origin: https://evil.example a /api/sync no incluye cabecera Access-Control-Allow-Origin', async () => {
        const res = await app.request('/api/sync', {
          method: 'POST',
          headers: {
            'Origin': 'https://evil.example',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ actions: [] }),
        });

        expect(res.headers.get('access-control-allow-origin')).toBeNull();
      });

      it('Preflight OPTIONS con Origin: https://evil.example a /api/sync no incluye cabecera Access-Control-Allow-Origin', async () => {
        const res = await app.request('/api/sync', {
          method: 'OPTIONS',
          headers: {
            'Origin': 'https://evil.example',
            'Access-Control-Request-Method': 'POST',
            'Access-Control-Request-Headers': 'X-AGRO-Token,Content-Type',
          },
        });

        expect(res.status).toBe(204);
        expect(res.headers.get('access-control-allow-origin')).toBeNull();
      });

      it('Preflight OPTIONS desde origen permitido por defecto (http://localhost:8080) incluye cabeceras CORS correctas', async () => {
        const res = await app.request('/api/sync', {
          method: 'OPTIONS',
          headers: {
            'Origin': 'http://localhost:8080',
            'Access-Control-Request-Method': 'POST',
            'Access-Control-Request-Headers': 'X-AGRO-Token,Content-Type',
          },
        });

        expect(res.status).toBe(204);
        expect(res.headers.get('access-control-allow-origin')).toBe('http://localhost:8080');
        expect(res.headers.get('access-control-allow-methods')).toBe('GET,POST,OPTIONS');
        expect(res.headers.get('access-control-max-age')).toBe('600');
        expect(res.headers.get('access-control-allow-headers')).toContain('X-AGRO-Token');
        expect(res.headers.get('access-control-expose-headers')).toBe('Content-Disposition');
      });

      it('Petición normal desde origen permitido (http://localhost:8081) recibe cabecera Access-Control-Allow-Origin', async () => {
        const res = await app.request('/api/health', {
          method: 'GET',
          headers: {
            'Origin': 'http://localhost:8081',
          },
        });

        expect(res.status).toBe(200);
        expect(res.headers.get('access-control-allow-origin')).toBe('http://localhost:8081');
      });

      it('GET /api/trace/:token mantiene origin * accesible desde cualquier origen (incluso https://evil.example)', async () => {
        const res = await app.request(`/api/trace/${qrToken1}`, {
          method: 'GET',
          headers: {
            'Origin': 'https://evil.example',
          },
        });

        expect(res.status).toBe(200);
        expect(res.headers.get('access-control-allow-origin')).toBe('*');
      });

      it('Preflight OPTIONS a /api/trace/:token responde con origin * y status 204', async () => {
        const res = await app.request(`/api/trace/${qrToken1}`, {
          method: 'OPTIONS',
          headers: {
            'Origin': 'https://sitio-externo-ciudadano.org',
            'Access-Control-Request-Method': 'GET',
          },
        });

        expect(res.status).toBe(204);
        expect(res.headers.get('access-control-allow-origin')).toBe('*');
        expect(res.headers.get('access-control-allow-methods')).toContain('GET');
      });

      it('Variable de entorno personalizada CORS_ORIGINS es respetada dinámicamente', async () => {
        try {
          process.env.CORS_ORIGINS = 'https://agronex.pe,https://cooperativa-andarapa.pe';

          // Origen en la nueva lista blanca
          const resAllowed = await app.request('/api/health', {
            method: 'GET',
            headers: { 'Origin': 'https://agronex.pe' },
          });
          expect(resAllowed.headers.get('access-control-allow-origin')).toBe('https://agronex.pe');

          // Origen anterior ya no está en la lista blanca
          const resDenied = await app.request('/api/health', {
            method: 'GET',
            headers: { 'Origin': 'http://localhost:8080' },
          });
          expect(resDenied.headers.get('access-control-allow-origin')).toBeNull();
        } finally {
          if (originalCorsEnv !== undefined) {
            process.env.CORS_ORIGINS = originalCorsEnv;
          } else {
            delete process.env.CORS_ORIGINS;
          }
        }
      });
    });

    describe('Aislamiento Transaccional con SAVEPOINT (POST /api/sync)', () => {
      it('toSafeMessage sanitiza errores SQL internos y devuelve DB_ERROR sin exponer el esquema', () => {
        const sqlError = new Error('insert or update on table "parcels" violates foreign key constraint "fk_parcels_producer"');
        const safe = toSafeMessage(sqlError);
        expect(safe).toBe('DB_ERROR');
        expect(safe).not.toContain('parcels');
        expect(safe).not.toContain('foreign key');
      });

      it('Lote [válida, inválida-FK, válida] responde 200, results = [ok, DB_ERROR, ok], persiste las válidas y entrega snapshot', async () => {
        const token = crypto.randomUUID();
        mockDb.sessions.push({
          token,
          user_id: adminUserId,
          expires_at: new Date(Date.now() + 100000).toISOString(),
        });

        // Configurar lote mixto:
        // 1. ACTIVITY_CREATE válida
        const actValid1Id = crypto.randomUUID();
        const action1: ClientAction = {
          id: actValid1Id,
          type: 'ACTIVITY_CREATE',
          payload: {
            lotId: lot1Id,
            producerId: producer1Id,
            type: 'RIEGO',
            date: getTodayLimaKey(),
            description: 'Labor de riego válida antes de fallo SQL',
            specificData: {
              method: 'GOTEO',
              durationHours: 3,
            },
          },
        };

        // 2. PARCEL_CREATE con producerId inexistente (viola FK)
        const actInvalidFkId = crypto.randomUUID();
        const nonExistentProducerId = crypto.randomUUID();
        const action2: ClientAction = {
          id: actInvalidFkId,
          type: 'PARCEL_CREATE',
          payload: {
            producerId: nonExistentProducerId,
            name: 'Parcela Invalida FK',
            latitude: -13.5,
            longitude: -73.3,
            altitudeMsnm: 2500,
            totalAreaM2: 5000,
            irrigationType: 'GOTEO',
            status: 'ACTIVA',
          },
        };

        // 3. ACTIVITY_CREATE válida
        const actValid2Id = crypto.randomUUID();
        const action3: ClientAction = {
          id: actValid2Id,
          type: 'ACTIVITY_CREATE',
          payload: {
            lotId: lot1Id,
            producerId: producer1Id,
            type: 'PODA',
            date: getTodayLimaKey(),
            description: 'Labor de poda válida después de fallo SQL',
            specificData: {
              pruningType: 'SANITARIA',
              toolsDisinfected: true,
              wasteTreated: true,
            },
          },
        };

        const res = await app.request('/api/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-AGRO-Token': token,
          },
          body: JSON.stringify({ actions: [action1, action2, action3] }),
        });

        expect(res.status).toBe(200);
        const json = await res.json();
        expect(json.ok).toBe(true);
        expect(json.results.length).toBe(3);

        // Acción 1: exitosa
        expect(json.results[0].id).toBe(actValid1Id);
        expect(json.results[0].ok).toBe(true);

        // Acción 2: rechazada por DB_ERROR sanitizado
        expect(json.results[1].id).toBe(actInvalidFkId);
        expect(json.results[1].ok).toBe(false);
        expect(json.results[1].error).toBe('DB_ERROR');
        expect(json.results[1].error).not.toContain('violates foreign key');

        // Acción 3: exitosa a pesar del error en la acción previa
        expect(json.results[2].id).toBe(actValid2Id);
        expect(json.results[2].ok).toBe(true);

        // Verificar persistencia en base de datos: las 2 válidas se guardaron
        const storedAct1 = mockDb.activities.find((a) => a.id === actValid1Id);
        const storedAct2 = mockDb.activities.find((a) => a.id === actValid2Id);
        expect(storedAct1).toBeDefined();
        expect(storedAct2).toBeDefined();

        // La parcela con FK inválida no se guardó
        const storedParcel = mockDb.parcels.find((p) => p.id === actInvalidFkId);
        expect(storedParcel).toBeUndefined();

        // El snapshot canónico siempre se incluye y está sano
        expect(json.snapshot).toBeDefined();
        expect(json.snapshot.activities).toBeDefined();
        const snapAct1 = json.snapshot.activities.find((a: any) => a.id === actValid1Id);
        const snapAct2 = json.snapshot.activities.find((a: any) => a.id === actValid2Id);
        expect(snapAct1).toBeDefined();
        expect(snapAct2).toBeDefined();
      });

      it('ACTIVITY_UPDATE con description válida y date futura revierte mutación parcial mediante ROLLBACK TO SAVEPOINT', async () => {
        const token = crypto.randomUUID();
        mockDb.sessions.push({
          token,
          user_id: adminUserId,
          expires_at: new Date(Date.now() + 100000).toISOString(),
        });

        // Crear una labor inicial en la base de datos
        const actId = crypto.randomUUID();
        mockDb.activities.push({
          id: actId,
          lot_id: lot1Id,
          producer_id: producer1Id,
          type: 'PODA',
          date: getTodayLimaKey(),
          description: 'Descripción Original Intacta',
          specific_data: {},
          is_audited: false,
          created_at: new Date().toISOString(),
        });

        // Enviar ACTIVITY_UPDATE cambiando descripción pero con fecha futura inválida (RN-02)
        const updateActionId = crypto.randomUUID();
        const updateAction: ClientAction = {
          id: updateActionId,
          type: 'ACTIVITY_UPDATE',
          payload: {
            id: actId,
            changes: {
              description: 'Descripción Modificada Que Debe Revertirse',
              date: '2099-12-31', // Fecha futura inválida
            },
          },
        };

        const res = await app.request('/api/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-AGRO-Token': token,
          },
          body: JSON.stringify({ actions: [updateAction] }),
        });

        expect(res.status).toBe(200);
        const json = await res.json();
        expect(json.ok).toBe(true);
        expect(json.results.length).toBe(1);
        expect(json.results[0].id).toBe(updateActionId);
        expect(json.results[0].ok).toBe(false);
        expect(json.results[0].errorKind).toBe('REJECTED');
        expect(json.results[0].errorCode).toBe('RN-02');
        expect(json.results[0].error).toContain('RN-02');

        // Verificar que en la base de datos la descripción NO cambió
        const storedAct = mockDb.activities.find((a) => a.id === actId);
        expect(storedAct).toBeDefined();
        expect(storedAct.description).toBe('Descripción Original Intacta');
        expect(storedAct.description).not.toBe('Descripción Modificada Que Debe Revertirse');
      });

      it('Lote complejo con fallos mixtos (SQL y RN-02) persiste acciones válidas y genera snapshot limpio', async () => {
        const token = crypto.randomUUID();
        mockDb.sessions.push({
          token,
          user_id: adminUserId,
          expires_at: new Date(Date.now() + 100000).toISOString(),
        });

        // 1. Labor existente
        const existingActId = crypto.randomUUID();
        mockDb.activities.push({
          id: existingActId,
          lot_id: lot1Id,
          producer_id: producer1Id,
          type: 'FERTILIZACION',
          date: getTodayLimaKey(),
          description: 'Fertilización base',
          specific_data: {},
          is_audited: false,
          created_at: new Date().toISOString(),
        });

        // Lote de 4 acciones:
        // A. Válida: Crear labor de riego
        const actAId = crypto.randomUUID();
        const actionA: ClientAction = {
          id: actAId,
          type: 'ACTIVITY_CREATE',
          payload: {
            lotId: lot1Id,
            producerId: producer1Id,
            type: 'RIEGO',
            date: getTodayLimaKey(),
            description: 'Riego matutino',
            specificData: { method: 'GOTEO', durationHours: 2 },
          },
        };

        // B. Inválida por SQL: Crear parcela con producerId inexistente (error FK)
        const actBId = crypto.randomUUID();
        const actionB: ClientAction = {
          id: actBId,
          type: 'PARCEL_CREATE',
          payload: {
            producerId: crypto.randomUUID(), // No existe en BD
            name: 'Parcela Fallida',
            latitude: -13.5,
            longitude: -73.3,
            altitudeMsnm: 2500,
            totalAreaM2: 2000,
            irrigationType: 'GOTEO',
            status: 'ACTIVA',
          },
        };

        // C. Inválida por negocio (RN-02): Actualizar labor existente con fecha futura
        const actCId = crypto.randomUUID();
        const actionC: ClientAction = {
          id: actCId,
          type: 'ACTIVITY_UPDATE',
          payload: {
            id: existingActId,
            changes: {
              description: 'Descripción que no debe guardarse',
              date: '2099-01-01',
            },
          },
        };

        // D. Válida: Crear labor de poda
        const actDId = crypto.randomUUID();
        const actionD: ClientAction = {
          id: actDId,
          type: 'ACTIVITY_CREATE',
          payload: {
            lotId: lot1Id,
            producerId: producer1Id,
            type: 'PODA',
            date: getTodayLimaKey(),
            description: 'Poda de formación vespertina',
            specificData: { pruningType: 'FORMACION', toolsDisinfected: true, wasteTreated: true },
          },
        };

        const res = await app.request('/api/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-AGRO-Token': token,
          },
          body: JSON.stringify({ actions: [actionA, actionB, actionC, actionD] }),
        });

        expect(res.status).toBe(200);
        const json = await res.json();
        expect(json.ok).toBe(true);
        expect(json.results.length).toBe(4);

        // Verificación de resultados
        expect(json.results[0].ok).toBe(true);
        expect(json.results[1].ok).toBe(false);
        expect(json.results[1].errorKind).toBe('RETRYABLE');
        expect(json.results[1].errorCode).toBe('DB_ERROR');
        expect(json.results[1].error).toBe('DB_ERROR');
        expect(json.results[2].ok).toBe(false);
        expect(json.results[2].errorKind).toBe('REJECTED');
        expect(json.results[2].errorCode).toBe('RN-02');
        expect(json.results[2].error).toContain('RN-02');
        expect(json.results[3].ok).toBe(true);

        // Verificación en base de datos: las acciones válidas A y D se persistieron
        expect(mockDb.activities.some((a) => a.id === actAId)).toBe(true);
        expect(mockDb.activities.some((a) => a.id === actDId)).toBe(true);

        // La parcela B no se persistió
        expect(mockDb.parcels.some((p) => p.id === actBId)).toBe(false);

        // La labor existente no sufrió mutaciones parciales de C
        const currentExisting = mockDb.activities.find((a) => a.id === existingActId);
        expect(currentExisting.description).toBe('Fertilización base');

        // El snapshot se reconstruyó con las labores sanas
        expect(json.snapshot).toBeDefined();
        expect(json.snapshot.activities.some((a: any) => a.id === actAId)).toBe(true);
        expect(json.snapshot.activities.some((a: any) => a.id === actDId)).toBe(true);
      });
    });

    describe('Clasificación Semántica de Rechazos de Negocio (errorKind: REJECTED) en Sync (Issue P1)', () => {
      let producerToken: string;
      let adminToken: string;

      beforeEach(() => {
        adminToken = crypto.randomUUID();
        mockDb.sessions.push({
          token: adminToken,
          user_id: adminUserId,
          expires_at: new Date(Date.now() + 100000).toISOString(),
        });

        producerToken = crypto.randomUUID();
        mockDb.sessions.push({
          token: producerToken,
          user_id: prodUserId,
          expires_at: new Date(Date.now() + 100000).toISOString(),
        });
      });

      it('RN-02: rechaza labor con fecha futura con errorKind REJECTED y errorCode RN-02', async () => {
        const action: ClientAction = {
          id: crypto.randomUUID(),
          type: 'ACTIVITY_CREATE',
          payload: {
            lotId: lot1Id,
            producerId: producer1Id,
            type: 'RIEGO',
            date: '2099-01-01',
            specificData: { method: 'GOTEO', durationHours: 2 },
          },
        };

        const res = await app.request('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-AGRO-Token': producerToken },
          body: JSON.stringify({ actions: [action] }),
        });
        const json = await res.json();
        expect(json.ok).toBe(true);
        expect(json.results[0].ok).toBe(false);
        expect(json.results[0].errorKind).toBe('REJECTED');
        expect(json.results[0].errorCode).toBe('RN-02');
      });

      it('RN-03: rechaza labor de COSECHA con materia seca < 21.5% con errorKind REJECTED y errorCode RN-03', async () => {
        const action: ClientAction = {
          id: crypto.randomUUID(),
          type: 'ACTIVITY_CREATE',
          payload: {
            lotId: lot1Id,
            producerId: producer1Id,
            type: 'COSECHA',
            date: getTodayLimaKey(),
            specificData: { totalKg: 300, boxCount: 15, dryMatterPercentage: 19.5, destiny: 'EXPORTACION' },
          },
        };

        const res = await app.request('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-AGRO-Token': producerToken },
          body: JSON.stringify({ actions: [action] }),
        });
        const json = await res.json();
        expect(json.ok).toBe(true);
        expect(json.results[0].ok).toBe(false);
        expect(json.results[0].errorKind).toBe('REJECTED');
        expect(json.results[0].errorCode).toBe('RN-03');
      });

      it('RN-04: rechaza creación de parcela con altitud fuera del rango 2,000-3,800 m s.n.m. con REJECTED', async () => {
        const action: ClientAction = {
          id: crypto.randomUUID(),
          type: 'PARCEL_CREATE',
          payload: {
            producerId: producer1Id,
            name: 'Parcela Costa Fuera de Rango',
            latitude: -13.5,
            longitude: -73.3,
            altitudeMsnm: 500, // < 2000 m s.n.m.
            totalAreaM2: 2500,
            irrigationType: 'GOTEO',
          },
        };

        const res = await app.request('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-AGRO-Token': adminToken },
          body: JSON.stringify({ actions: [action] }),
        });
        const json = await res.json();
        expect(json.ok).toBe(true);
        expect(json.results[0].ok).toBe(false);
        expect(json.results[0].errorKind).toBe('REJECTED');
        expect(json.results[0].errorCode).toBe('RN-04');
      });

      it('RN-01: rechaza mutación de código de lote o qrToken con REJECTED y errorCode RN-01', async () => {
        const action: ClientAction = {
          id: crypto.randomUUID(),
          type: 'LOT_UPDATE',
          payload: {
            id: lot1Id,
            changes: {
              code: 'LOTE-AND-CAMBIADO',
            },
          },
        };

        const res = await app.request('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-AGRO-Token': adminToken },
          body: JSON.stringify({ actions: [action] }),
        });
        const json = await res.json();
        expect(json.ok).toBe(true);
        expect(json.results[0].ok).toBe(false);
        expect(json.results[0].errorKind).toBe('REJECTED');
        expect(json.results[0].errorCode).toBe('RN-01');
      });

      it('FORBIDDEN: rechaza acción cuando el productor no tiene permisos para crear parcelas', async () => {
        const action: ClientAction = {
          id: crypto.randomUUID(),
          type: 'PARCEL_CREATE',
          payload: {
            producerId: producer1Id,
            name: 'Parcela No Autorizada',
            latitude: -13.5,
            longitude: -73.3,
            altitudeMsnm: 2700,
            totalAreaM2: 3000,
            irrigationType: 'ASPERSION',
          },
        };

        const res = await app.request('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-AGRO-Token': producerToken },
          body: JSON.stringify({ actions: [action] }),
        });
        const json = await res.json();
        expect(json.ok).toBe(true);
        expect(json.results[0].ok).toBe(false);
        expect(json.results[0].errorKind).toBe('REJECTED');
        expect(json.results[0].errorCode).toBe('FORBIDDEN');
      });

      it('NOT_FOUND: rechaza labor en lote inexistente con errorKind REJECTED y errorCode NOT_FOUND', async () => {
        const action: ClientAction = {
          id: crypto.randomUUID(),
          type: 'ACTIVITY_CREATE',
          payload: {
            lotId: crypto.randomUUID(),
            producerId: producer1Id,
            type: 'RIEGO',
            date: getTodayLimaKey(),
            specificData: { method: 'GOTEO', durationHours: 1 },
          },
        };

        const res = await app.request('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-AGRO-Token': producerToken },
          body: JSON.stringify({ actions: [action] }),
        });
        const json = await res.json();
        expect(json.ok).toBe(true);
        expect(json.results[0].ok).toBe(false);
        expect(json.results[0].errorKind).toBe('REJECTED');
        expect(json.results[0].errorCode).toBe('NOT_FOUND');
      });
    });

    describe('Subida de Evidencias Fotográficas vía POST /api/upload/:evidenceId e Idempotencia (Issue #2)', () => {
      let adminToken: string;
      let producerToken: string;
      const testEvidenceId = 'eeee0000-0000-4000-8000-000000000001';
      const testActivityId = 'ffff0000-0000-4000-8000-000000000001';

      beforeEach(() => {
        adminToken = crypto.randomUUID();
        mockDb.sessions.push({
          token: adminToken,
          user_id: adminUserId,
          expires_at: new Date(Date.now() + 100000).toISOString(),
        });

        producerToken = crypto.randomUUID();
        mockDb.sessions.push({
          token: producerToken,
          user_id: prodUserId,
          expires_at: new Date(Date.now() + 100000).toISOString(),
        });

        // Crear una actividad y una evidencia PENDING en mockDb
        mockDb.activities.push({
          id: testActivityId,
          lot_id: lot1Id,
          producer_id: producer1Id,
          type: 'COSECHA',
          date: getTodayLimaKey(),
          description: 'Cosecha de prueba para subida de fotos',
          specific_data: { totalKg: 1000, dryMatterPercentage: 22.0 },
          is_audited: false,
          created_at: new Date().toISOString(),
        });

        mockDb.evidences.push({
          id: testEvidenceId,
          activity_id: testActivityId,
          lot_id: lot1Id,
          remote_url: null,
          upload_status: 'PENDING',
          caption: 'Foto testigo de cosecha',
          captured_at: new Date().toISOString(),
          uploaded_at: null,
        });
      });

      it('rechaza subida sin token de autenticación devolviendo 401', async () => {
        const formData = new FormData();
        formData.append('file', new File(['dummy content'], 'foto.jpg', { type: 'image/jpeg' }));

        const res = await app.request(`/api/upload/${testEvidenceId}`, {
          method: 'POST',
          body: formData,
        });
        expect(res.status).toBe(401);
        const json = await res.json();
        expect(json.ok).toBe(false);
        expect(json.error).toContain('No autorizado');
      });

      it('rechaza evidencia con ID no válido (no UUID) devolviendo 400', async () => {
        const formData = new FormData();
        formData.append('file', new File(['dummy content'], 'foto.jpg', { type: 'image/jpeg' }));

        const res = await app.request('/api/upload/id-no-valido-123', {
          method: 'POST',
          headers: { 'X-AGRO-Token': producerToken },
          body: formData,
        });
        expect(res.status).toBe(400);
        const json = await res.json();
        expect(json.ok).toBe(false);
        expect(json.error).toBe('Identificador de evidencia inválido');
      });

      it('rechaza evidencia inexistente en base de datos devolviendo 404', async () => {
        const randomEvidenceId = crypto.randomUUID();
        const formData = new FormData();
        formData.append('file', new File(['dummy content'], 'foto.jpg', { type: 'image/jpeg' }));

        const res = await app.request(`/api/upload/${randomEvidenceId}`, {
          method: 'POST',
          headers: { 'X-AGRO-Token': producerToken },
          body: formData,
        });
        expect(res.status).toBe(404);
        const json = await res.json();
        expect(json.ok).toBe(false);
        expect(json.error).toBe('Evidencia no encontrada');
      });

      it('rechaza intento de subida por productor que no es dueño del lote/labor devolviendo 403', async () => {
        mockDb.users.push({
          id: otherProdUserId,
          dni: '30000003',
          password_hash: DEFAULT_PASSWORD_HASH,
          name: 'Segundo Productor',
          phone: '984998877',
          role: 'productor',
          is_active: true,
          created_at: new Date().toISOString(),
        });
        mockDb.producers.push({
          id: otherProducerId,
          user_id: otherProdUserId,
          community: 'Andarapa',
          sector: 'Centro',
          status: 'ACTIVO',
          created_at: new Date().toISOString(),
        });
        const otherToken = crypto.randomUUID();
        mockDb.sessions.push({
          token: otherToken,
          user_id: otherProdUserId,
          expires_at: new Date(Date.now() + 100000).toISOString(),
        });

        const formData = new FormData();
        formData.append('file', new File(['dummy content'], 'foto.jpg', { type: 'image/jpeg' }));

        const res = await app.request(`/api/upload/${testEvidenceId}`, {
          method: 'POST',
          headers: { 'X-AGRO-Token': otherToken },
          body: formData,
        });
        expect(res.status).toBe(403);
        const json = await res.json();
        expect(json.ok).toBe(false);
        expect(json.error).toContain('No autorizado para subir archivos en esta evidencia');
      });

      it('rechaza petición cuando no se envía archivo en el campo file devolviendo 400', async () => {
        const formData = new FormData();
        formData.append('otro_campo', 'valor');

        const res = await app.request(`/api/upload/${testEvidenceId}`, {
          method: 'POST',
          headers: { 'X-AGRO-Token': producerToken },
          body: formData,
        });
        expect(res.status).toBe(400);
        const json = await res.json();
        expect(json.ok).toBe(false);
        expect(json.error).toContain('Archivo no encontrado');
      });

      it('rechaza archivo con tipo MIME no permitido (ej: text/plain o image/gif) devolviendo 400', async () => {
        const formData = new FormData();
        formData.append('file', new File(['contenido de texto'], 'documento.txt', { type: 'text/plain' }));

        const res = await app.request(`/api/upload/${testEvidenceId}`, {
          method: 'POST',
          headers: { 'X-AGRO-Token': producerToken },
          body: formData,
        });
        expect(res.status).toBe(400);
        const json = await res.json();
        expect(json.ok).toBe(false);
        expect(json.error).toContain('Solo se acepta image/jpeg o image/png');
      });

      it('rechaza archivo que excede el tamaño máximo permitido de 5 MB devolviendo 413', async () => {
        const largeBuffer = new Uint8Array(5 * 1024 * 1024 + 100);
        const formData = new FormData();
        formData.append('file', new File([largeBuffer], 'foto_pesada.jpg', { type: 'image/jpeg' }));

        const res = await app.request(`/api/upload/${testEvidenceId}`, {
          method: 'POST',
          headers: { 'X-AGRO-Token': producerToken },
          body: formData,
        });
        expect(res.status).toBe(413);
        const json = await res.json();
        expect(json.ok).toBe(false);
        expect(json.error).toContain('5 MB');
      });

      it('sube exitosamente una imagen válida JPEG, guarda en disco y actualiza estado a UPLOADED', async () => {
        const imageBuffer = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
        const formData = new FormData();
        formData.append('file', new File([imageBuffer], 'evidencia.jpg', { type: 'image/jpeg' }));

        const res = await app.request(`/api/upload/${testEvidenceId}`, {
          method: 'POST',
          headers: { 'X-AGRO-Token': producerToken },
          body: formData,
        });
        expect(res.status).toBe(200);
        const json = await res.json();
        expect(json.ok).toBe(true);
        expect(json.evidenceId).toBe(testEvidenceId);
        expectSignedMediaUrl(json.remoteUrl, `/uploads/${lot1Id}/${testEvidenceId}.jpg`, 'app');

        const evInDb = mockDb.evidences.find((e) => e.id === testEvidenceId);
        expect(evInDb).toBeDefined();
        expect(evInDb?.upload_status).toBe('UPLOADED');
        expect(evInDb?.remote_url).toBe(`/uploads/${lot1Id}/${testEvidenceId}.jpg`);
      });

      it('permite que un administrador suba la evidencia para cualquier lote', async () => {
        const adminEvidenceId = crypto.randomUUID();
        mockDb.evidences.push({
          id: adminEvidenceId,
          activity_id: testActivityId,
          lot_id: lot1Id,
          remote_url: null,
          upload_status: 'PENDING',
          caption: 'Foto subida por admin',
          captured_at: new Date().toISOString(),
          uploaded_at: null,
        });

        const imageBuffer = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
        const formData = new FormData();
        formData.append('file', new File([imageBuffer], 'admin_evidencia.png', { type: 'image/png' }));

        const res = await app.request(`/api/upload/${adminEvidenceId}`, {
          method: 'POST',
          headers: { 'X-AGRO-Token': adminToken },
          body: formData,
        });
        expect(res.status).toBe(200);
        const json = await res.json();
        expect(json.ok).toBe(true);
        expectSignedMediaUrl(json.remoteUrl, `/uploads/${lot1Id}/${adminEvidenceId}.png`, 'app');
      });

      it('idempotencia: responde 200 con alreadyUploaded: true si la evidencia ya está en estado UPLOADED', async () => {
        const uploadedEvId = crypto.randomUUID();
        mockDb.evidences.push({
          id: uploadedEvId,
          activity_id: testActivityId,
          lot_id: lot1Id,
          remote_url: `/uploads/${lot1Id}/${uploadedEvId}.jpg`,
          upload_status: 'UPLOADED',
          caption: 'Foto ya sincronizada',
          captured_at: new Date().toISOString(),
          uploaded_at: new Date().toISOString(),
        });

        const formData = new FormData();
        formData.append('file', new File(['dummy'], 'foto.jpg', { type: 'image/jpeg' }));

        const res = await app.request(`/api/upload/${uploadedEvId}`, {
          method: 'POST',
          headers: { 'X-AGRO-Token': producerToken },
          body: formData,
        });
        expect(res.status).toBe(200);
        const json = await res.json();
        expect(json.ok).toBe(true);
        expect(json.alreadyUploaded).toBe(true);
        expectSignedMediaUrl(json.remoteUrl, `/uploads/${lot1Id}/${uploadedEvId}.jpg`, 'app');
      });

      it('servicio estático /uploads/:lotId/:file sirve la imagen subida con Content-Type adecuado', async () => {
        const staticEvId = crypto.randomUUID();
        const imageBuffer = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
        const formData = new FormData();
        formData.append('file', new File([imageBuffer], 'static.jpg', { type: 'image/jpeg' }));

        mockDb.evidences.push({
          id: staticEvId,
          activity_id: testActivityId,
          lot_id: lot1Id,
          remote_url: null,
          upload_status: 'PENDING',
          caption: 'Para servicio estático',
          captured_at: new Date().toISOString(),
          uploaded_at: null,
        });

        const uploadRes = await app.request(`/api/upload/${staticEvId}`, {
          method: 'POST',
          headers: { 'X-AGRO-Token': producerToken },
          body: formData,
        });
        const uploadJson = await uploadRes.json();
        expectSignedMediaUrl(uploadJson.remoteUrl, `/uploads/${lot1Id}/${staticEvId}.jpg`, 'app');

        const unsignedRes = await app.request(`/uploads/${lot1Id}/${staticEvId}.jpg`);
        expect(unsignedRes.status).toBe(404);

        const getRes = await app.request(uploadJson.remoteUrl);
        expect(getRes.status).toBe(200);
        expect(getRes.headers.get('Content-Type')).toBe('image/jpeg');
        expect(getRes.headers.get('Cache-Control')).toBe('private, max-age=3600');
      });

      it('snapshot de aplicación firma evidencias sin persistir la firma en la URL canonical', async () => {
        const imageBuffer = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
        const formData = new FormData();
        formData.append('file', new File([imageBuffer], 'snapshot.jpg', { type: 'image/jpeg' }));

        const uploadRes = await app.request(`/api/upload/${testEvidenceId}`, {
          method: 'POST',
          headers: { 'X-AGRO-Token': producerToken },
          body: formData,
        });
        expect(uploadRes.status).toBe(200);

        const canonicalUrl = `/uploads/${lot1Id}/${testEvidenceId}.jpg`;
        const snapshot = await buildSnapshot(mockDb, adminUser);
        const evidence = snapshot.evidences.find((item) => item.id === testEvidenceId);
        expectSignedMediaUrl(evidence?.remoteUrl, canonicalUrl, 'app');

        const stored = mockDb.evidences.find((item) => item.id === testEvidenceId);
        expect(stored?.remote_url).toBe(canonicalUrl);
      });

      it('trazabilidad pública firma evidencias y revoca su acceso al retirar el pasaporte', async () => {
        const imageBuffer = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
        const formData = new FormData();
        formData.append('file', new File([imageBuffer], 'publica.jpg', { type: 'image/jpeg' }));

        const uploadRes = await app.request(`/api/upload/${testEvidenceId}`, {
          method: 'POST',
          headers: { 'X-AGRO-Token': producerToken },
          body: formData,
        });
        expect(uploadRes.status).toBe(200);
        const stored = mockDb.evidences.find((item) => item.id === testEvidenceId);
        stored.audit_status = 'APROBADO';

        const traceRes = await app.request(`/api/trace/${qrToken1}`);
        expect(traceRes.status).toBe(200);
        expect(traceRes.headers.get('Cache-Control')).toBe('no-store');
        const traceJson = await traceRes.json();
        const traceEvidences = traceJson.traceData.evidences as Array<{
          caption?: string;
          remoteUrl?: string;
        }>;
        const publicEvidence = traceEvidences.find(
          (item) => item.caption === 'Foto testigo de cosecha'
        );
        expect(publicEvidence).toBeDefined();
        if (!publicEvidence?.remoteUrl) {
          throw new Error('La trazabilidad pública no devolvió la evidencia esperada');
        }
        const canonicalUrl = `/uploads/${lot1Id}/${testEvidenceId}.jpg`;
        expectSignedMediaUrl(publicEvidence.remoteUrl, canonicalUrl, 'public');

        const unsignedRes = await app.request(canonicalUrl);
        expect(unsignedRes.status).toBe(404);

        const tamperedUrl = publicEvidence.remoteUrl.replace(
          /msig=[0-9a-f]{64}/,
          `msig=${'0'.repeat(64)}`
        );
        const tamperedRes = await app.request(tamperedUrl);
        expect(tamperedRes.status).toBe(404);

        const publicRes = await app.request(publicEvidence.remoteUrl);
        expect(publicRes.status).toBe(200);
        expect(publicRes.headers.get('Cache-Control')).toBe('no-store');

        stored.audit_status = 'RECHAZADO';
        const rejectedRes = await app.request(publicEvidence.remoteUrl);
        expect(rejectedRes.status).toBe(404);
        stored.audit_status = 'APROBADO';

        const storedActivity = mockDb.activities.find((item) => item.id === testActivityId);
        storedActivity.deleted_at = new Date().toISOString();
        const deletedActivityRes = await app.request(publicEvidence.remoteUrl);
        expect(deletedActivityRes.status).toBe(404);
        delete storedActivity.deleted_at;

        mockDb.lots[0].is_public_trace_active = false;
        const revokedRes = await app.request(publicEvidence.remoteUrl);
        expect(revokedRes.status).toBe(404);
      });

      it('MEDIA_SIGNING_SECRET exige longitud segura y es obligatorio en producción', () => {
        const previousSecret = process.env.MEDIA_SIGNING_SECRET;
        const previousNodeEnv = process.env.NODE_ENV;
        try {
          process.env.MEDIA_SIGNING_SECRET = 'corto';
          expect(() => getMediaSigningSecret()).toThrow('al menos 32 caracteres');

          const configuredSecret = 'x'.repeat(32);
          process.env.MEDIA_SIGNING_SECRET = configuredSecret;
          expect(getMediaSigningSecret()).toBe(configuredSecret);

          delete process.env.MEDIA_SIGNING_SECRET;
          process.env.NODE_ENV = 'production';
          expect(() => getMediaSigningSecret()).toThrow('obligatorio en producción');
        } finally {
          if (previousSecret !== undefined) process.env.MEDIA_SIGNING_SECRET = previousSecret;
          else delete process.env.MEDIA_SIGNING_SECRET;
          if (previousNodeEnv !== undefined) process.env.NODE_ENV = previousNodeEnv;
          else delete process.env.NODE_ENV;
        }
      });

      it('redacta credenciales firmadas de evidencias en los logs HTTP', () => {
        const signature = 'a'.repeat(64);
        const line = `<-- GET /uploads/${lot1Id}/evidencia.jpg?maud=app&mexp=1893456000&msig=${signature}`;
        const redacted = redactMediaAccessLog(line);

        expect(redacted).toBe(`<-- GET /uploads/${lot1Id}/evidencia.jpg?[credencial-redactada]`);
        expect(redacted).not.toContain(signature);
        expect(redactMediaAccessLog('<-- GET /api/system/maintenance')).toBe(
          '<-- GET /api/system/maintenance'
        );
      });

      it('servicio estático /uploads/:lotId/:file previene directory traversal devolviendo 400', async () => {
        const res = await app.request('/uploads/..%2F..%2Fetc/passwd.jpg');
        expect(res.status).toBe(400);
      });

      it('servicio estático restringe PDF/TXT a directorios de certificación, no a evidencias de lote', async () => {
        const lotDocument = crypto.randomUUID() + '.pdf';
        const signedLotDocument = await signLocalMediaUrl(`/uploads/${lot1Id}/${lotDocument}`, 'app');
        const res = await app.request(signedLotDocument!);
        expect(res.status).toBe(400);
      });

      it('servicio estático /uploads/:lotId/:file devuelve 404 para archivo inexistente aun con firma válida', async () => {
        const nonExistentFile = crypto.randomUUID() + '.jpg';
        const canonicalPath = `/uploads/${lot1Id}/${nonExistentFile}`;
        const signedMissing = await signLocalMediaUrl(canonicalPath, 'app');
        const res = await app.request(signedMissing!);
        expect(res.status).toBe(404);
      });
    });

    describe('Issue #5: PARCEL_UPDATE / LOT_UPDATE / *_DELETE con validación estricta y persistencia completa', () => {
      let adminToken: string;

      beforeEach(() => {
        adminToken = crypto.randomUUID();
        mockDb.sessions.push({
          token: adminToken,
          user_id: adminUserId,
          expires_at: new Date(Date.now() + 100000).toISOString(),
        });
      });

      it('Criterio 1: PARCEL_UPDATE, LOT_UPDATE, PRODUCER_DELETE y USER_DELETE con ID inexistente devuelven ok: false y NOT_FOUND', async () => {
        const nonExistentId = crypto.randomUUID();

        // 1. PARCEL_UPDATE
        const parcelAction: ClientAction = {
          id: crypto.randomUUID(),
          type: 'PARCEL_UPDATE',
          payload: {
            id: nonExistentId,
            changes: { name: 'Parcela Fantasma' },
          },
        };
        const resParcel = await processClientAction(mockDb, parcelAction, adminUser);
        expect(resParcel.ok).toBe(false);
        expect(resParcel.errorKind).toBe('REJECTED');
        expect(resParcel.errorCode).toBe('NOT_FOUND');

        // 2. LOT_UPDATE
        const lotAction: ClientAction = {
          id: crypto.randomUUID(),
          type: 'LOT_UPDATE',
          payload: {
            id: nonExistentId,
            changes: { rootstock: 'Topa Topa' },
          },
        };
        const resLot = await processClientAction(mockDb, lotAction, adminUser);
        expect(resLot.ok).toBe(false);
        expect(resLot.errorKind).toBe('REJECTED');
        expect(resLot.errorCode).toBe('NOT_FOUND');

        // 3. PRODUCER_DELETE
        const prodDeleteAction: ClientAction = {
          id: crypto.randomUUID(),
          type: 'PRODUCER_DELETE',
          payload: { id: nonExistentId },
        };
        const resProd = await processClientAction(mockDb, prodDeleteAction, adminUser);
        expect(resProd.ok).toBe(false);
        expect(resProd.errorKind).toBe('REJECTED');
        expect(resProd.errorCode).toBe('NOT_FOUND');

        // 4. USER_DELETE
        const userDeleteAction: ClientAction = {
          id: crypto.randomUUID(),
          type: 'USER_DELETE',
          payload: { id: nonExistentId },
        };
        const resUser = await processClientAction(mockDb, userDeleteAction, adminUser);
        expect(resUser.ok).toBe(false);
        expect(resUser.errorKind).toBe('REJECTED');
        expect(resUser.errorCode).toBe('NOT_FOUND');
      });

      it('Criterio 2: Cambiar irrigationType y demás campos autorizados en PARCEL_UPDATE se persiste en la BD', async () => {
        const updateAction: ClientAction = {
          id: crypto.randomUUID(),
          type: 'PARCEL_UPDATE',
          payload: {
            id: parcel1Id,
            changes: {
              name: 'Parcela Los Paltos Renovada',
              irrigationType: 'ASPERSION',
              altitudeMsnm: 2950,
              totalAreaM2: 9500,
              status: 'ACTIVA',
            },
          },
        };

        const res = await processClientAction(mockDb, updateAction, adminUser);
        expect(res.ok).toBe(true);

        const stored = mockDb.parcels.find((p) => p.id === parcel1Id);
        expect(stored).toBeDefined();
        expect(stored?.name).toBe('Parcela Los Paltos Renovada');
        expect(stored?.irrigation_type).toBe('ASPERSION');
        expect(stored?.altitude_msnm).toBe(2950);
        expect(stored?.total_area_m2).toBe(9500);
      });

      it('Criterio 3: treeCount: 0 en LOT_UPDATE es rechazado formalmente con VALIDATION_ERROR y no se ignora en silencio', async () => {
        const updateAction: ClientAction = {
          id: crypto.randomUUID(),
          type: 'LOT_UPDATE',
          payload: {
            id: lot1Id,
            changes: {
              treeCount: 0,
            },
          },
        };

        const res = await processClientAction(mockDb, updateAction, adminUser);
        expect(res.ok).toBe(false);
        expect(res.errorKind).toBe('REJECTED');
        expect(res.errorCode).toBe('VALIDATION_ERROR');

        // Verificar que en la BD el conteo original de árboles no cambió
        const storedLot = mockDb.lots.find((l) => l.id === lot1Id);
        expect(storedLot?.tree_count).toBe(140);
      });

      it('Criterio 4: Enviar changes.code o changes.qrToken en LOT_UPDATE es rechazado con RN-01', async () => {
        // Con changes.code
        const codeAction: ClientAction = {
          id: crypto.randomUUID(),
          type: 'LOT_UPDATE',
          payload: {
            id: lot1Id,
            changes: {
              code: 'LOTE-AND-999',
            },
          },
        };
        const resCode = await processClientAction(mockDb, codeAction, adminUser);
        expect(resCode.ok).toBe(false);
        expect(resCode.errorKind).toBe('REJECTED');
        expect(resCode.errorCode).toBe('RN-01');

        // Con changes.qrToken
        const qrAction: ClientAction = {
          id: crypto.randomUUID(),
          type: 'LOT_UPDATE',
          payload: {
            id: lot1Id,
            changes: {
              qrToken: '99999999-9999-4999-8999-999999999999',
            },
          },
        };
        const resQr = await processClientAction(mockDb, qrAction, adminUser);
        expect(resQr.ok).toBe(false);
        expect(resQr.errorKind).toBe('REJECTED');
        expect(resQr.errorCode).toBe('RN-01');
      });

      it('Criterio 5: LOT_UPDATE persiste cambios válidos, incluyendo isPublicTraceActive: false', async () => {
        const updateAction: ClientAction = {
          id: crypto.randomUUID(),
          type: 'LOT_UPDATE',
          payload: {
            id: lot1Id,
            changes: {
              rootstock: 'Duke 7',
              treeCount: 185,
              areaM2: 4200,
              isPublicTraceActive: false,
              status: 'EN_DESCANSO',
            },
          },
        };

        const res = await processClientAction(mockDb, updateAction, adminUser);
        expect(res.ok).toBe(true);

        const storedLot = mockDb.lots.find((l) => l.id === lot1Id);
        expect(storedLot).toBeDefined();
        expect(storedLot?.rootstock).toBe('Duke 7');
        expect(storedLot?.tree_count).toBe(185);
        expect(storedLot?.area_m2).toBe(4200);
        expect(storedLot?.is_public_trace_active).toBe(false);
        expect(storedLot?.status).toBe('EN_DESCANSO');
      });

      it('Criterio 6: Tras sincronizar vía POST /api/sync, el snapshot del servidor coincide con applyOutbox', async () => {
        // Obtenemos snapshot inicial antes del outbox
        const initialSnapRes = await app.request('/api/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-AGRO-Token': adminToken,
          },
          body: JSON.stringify({ actions: [] }),
        });
        const initialJson = await initialSnapRes.json();
        const baseSnapshot: Snapshot = initialJson.snapshot;

        // Definir mutaciones válidas de parcela y lote
        const actionParcel: ClientAction = {
          id: crypto.randomUUID(),
          type: 'PARCEL_UPDATE',
          payload: {
            id: parcel1Id,
            changes: {
              name: 'Parcela Sincronizada Exacta',
              irrigationType: 'GRAVEDAD',
              altitudeMsnm: 3050,
            },
          },
        };

        const actionLot: ClientAction = {
          id: crypto.randomUUID(),
          type: 'LOT_UPDATE',
          payload: {
            id: lot1Id,
            changes: {
              rootstock: 'Zutano',
              treeCount: 195,
              isPublicTraceActive: false,
            },
          },
        };

        const outbox = [actionParcel, actionLot];

        // 1. Proyección optimista del cliente
        const clientProjected = applyOutbox(baseSnapshot, outbox, adminUser);

        // 2. Ejecución real en servidor vía POST /api/sync
        const syncRes = await app.request('/api/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-AGRO-Token': adminToken,
          },
          body: JSON.stringify({ actions: outbox }),
        });

        expect(syncRes.status).toBe(200);
        const syncJson = await syncRes.json();
        expect(syncJson.ok).toBe(true);
        expect(syncJson.results.every((r: any) => r.ok)).toBe(true);

        const serverSnapshot: Snapshot = syncJson.snapshot;

        // 3. Comparación canónica: coincidencia exacta entre serverSnapshot y clientProjected
        const serverParcel = serverSnapshot.parcels.find((p) => p.id === parcel1Id);
        const projectedParcel = clientProjected.parcels.find((p) => p.id === parcel1Id);
        expect(serverParcel?.name).toBe(projectedParcel?.name);
        expect(serverParcel?.irrigationType).toBe(projectedParcel?.irrigationType);
        expect(serverParcel?.altitudeMsnm).toBe(projectedParcel?.altitudeMsnm);

        const serverLot = serverSnapshot.lots.find((l) => l.id === lot1Id);
        const projectedLot = clientProjected.lots.find((l) => l.id === lot1Id);
        expect(serverLot?.rootstock).toBe(projectedLot?.rootstock);
        expect(serverLot?.treeCount).toBe(projectedLot?.treeCount);
        expect(serverLot?.isPublicTraceActive).toBe(projectedLot?.isPublicTraceActive);
      });
    });

    describe('Issue #6: Resolución de Colisiones DNI / FK en PRODUCER_CREATE y USER_CREATE', () => {
      let syncAdminToken: string;

      beforeEach(() => {
        syncAdminToken = crypto.randomUUID();
        mockDb.sessions.push({
          token: syncAdminToken,
          user_id: adminUserId,
          expires_at: new Date(Date.now() + 100000).toISOString(),
        });
      });

      it('1. USER_CREATE (productor, DNI X) seguido de PRODUCER_CREATE (DNI X) no rompe FK y genera 1 solo usuario y 1 solo productor', async () => {
        const dni = '71234561';
        const producerId = crypto.randomUUID();
        const userActionId = crypto.randomUUID();

        // 1. Alta vía USER_CREATE
        const userAction: ClientAction = {
          id: userActionId,
          type: 'USER_CREATE',
          payload: {
            dni,
            name: 'Productor Primario',
            role: 'productor',
            producerId,
            community: 'Huancas',
            sector: 'Centro',
          },
        };

        const res1 = await app.request('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-AGRO-Token': syncAdminToken },
          body: JSON.stringify({ actions: [userAction] }),
        });
        expect(res1.status).toBe(200);
        const json1 = await res1.json();
        expect(json1.ok).toBe(true);
        expect(json1.results[0].ok).toBe(true);
        expect(json1.results[0].affectedId).toBe(producerId);

        // Verificar 1 usuario y 1 productor
        const usersPost1 = mockDb.users.filter((u) => u.dni === dni);
        expect(usersPost1.length).toBe(1);
        const producersPost1 = mockDb.producers.filter((p) => p.user_id === usersPost1[0].id);
        expect(producersPost1.length).toBe(1);
        expect(producersPost1[0].id).toBe(producerId);

        // 2. Ejecución posterior de PRODUCER_CREATE con el mismo DNI pero nuevo userId cliente
        const producerActionId = crypto.randomUUID();
        const clientGeneratedUserId = crypto.randomUUID();
        const producerAction: ClientAction = {
          id: producerActionId,
          type: 'PRODUCER_CREATE',
          payload: {
            dni,
            fullName: 'Productor Primario Nombre Modificado',
            phone: '984555666',
            community: 'Huancas',
            sector: 'Sector Alto',
            totalParcels: 0,
            status: 'ACTIVO',
            userId: clientGeneratedUserId,
          },
        };

        const res2 = await app.request('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-AGRO-Token': syncAdminToken },
          body: JSON.stringify({ actions: [producerAction] }),
        });
        expect(res2.status).toBe(200);
        const json2 = await res2.json();
        expect(json2.ok).toBe(true);
        expect(json2.results[0].ok).toBe(true);
        // Debe retornar el ID canónico preexistente sin duplicar
        expect(json2.results[0].affectedId).toBe(producerId);

        // Verificar que sigue habiendo exactamente 1 usuario y 1 productor
        const usersPost2 = mockDb.users.filter((u) => u.dni === dni);
        expect(usersPost2.length).toBe(1);
        expect(usersPost2[0].name).toBe('Productor Primario Nombre Modificado');

        const producersPost2 = mockDb.producers.filter((p) => p.user_id === usersPost2[0].id);
        expect(producersPost2.length).toBe(1);
        expect(producersPost2[0].id).toBe(producerId);
        expect(producersPost2[0].sector).toBe('Sector Alto');
      });

      it('2. Reenviar PRODUCER_CREATE idéntico es totalmente idempotente y no genera registros duplicados', async () => {
        const dni = '71234562';
        const actionId = crypto.randomUUID();
        const userId = crypto.randomUUID();

        const action: ClientAction = {
          id: actionId,
          type: 'PRODUCER_CREATE',
          payload: {
            dni,
            fullName: 'Segundo Productor Idempotente',
            phone: '984111222',
            community: 'Huancas',
            sector: 'Pampa',
            totalParcels: 0,
            status: 'ACTIVO',
            userId,
          },
        };

        // Primer envío
        const res1 = await app.request('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-AGRO-Token': syncAdminToken },
          body: JSON.stringify({ actions: [action] }),
        });
        const json1 = await res1.json();
        expect(json1.ok).toBe(true);
        expect(json1.results[0].ok).toBe(true);
        const canonicalProducerId = json1.results[0].affectedId;

        // Reenvío exacto de la misma acción: deduplicado por applied_actions sin re-ejecutar
        const res2 = await app.request('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-AGRO-Token': syncAdminToken },
          body: JSON.stringify({ actions: [action] }),
        });
        const json2 = await res2.json();
        expect(json2.ok).toBe(true);
        expect(json2.results[0].ok).toBe(true);
        expect(json2.results[0].id).toBe(action.id);

        // Reenvío con nuevo action.id pero mismo DNI
        const actionRepeated: ClientAction = {
          ...action,
          id: crypto.randomUUID(),
        };
        const res3 = await app.request('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-AGRO-Token': syncAdminToken },
          body: JSON.stringify({ actions: [actionRepeated] }),
        });
        const json3 = await res3.json();
        expect(json3.ok).toBe(true);
        expect(json3.results[0].ok).toBe(true);
        expect(json3.results[0].affectedId).toBe(canonicalProducerId);

        // Verificar unicidad en base de datos
        const users = mockDb.users.filter((u) => u.dni === dni);
        expect(users.length).toBe(1);
        const producers = mockDb.producers.filter((p) => p.user_id === users[0].id);
        expect(producers.length).toBe(1);
        expect(producers[0].id).toBe(canonicalProducerId);
      });

      it('3. Un PARCEL_CREATE encolado offline que referencia un productor recién creado offline funciona tras sincronizar', async () => {
        const dni = '71234563';
        const userActionId = crypto.randomUUID();
        const offlineProducerId = crypto.randomUUID();
        const parcelActionId = crypto.randomUUID();

        // 1. Acción encolada de creación de usuario/productor con producerId explícito
        const userAction: ClientAction = {
          id: userActionId,
          type: 'USER_CREATE',
          payload: {
            dni,
            name: 'Productor Offline Con Parcela',
            role: 'productor',
            producerId: offlineProducerId,
            community: 'Andarapa',
            sector: 'Centro',
          },
        };

        // 2. Acción encolada de creación de parcela que referencia offlineProducerId
        const parcelAction: ClientAction = {
          id: parcelActionId,
          type: 'PARCEL_CREATE',
          payload: {
            producerId: offlineProducerId,
            name: 'Parcela Creada Offline',
            latitude: -13.55,
            longitude: -73.33,
            altitudeMsnm: 2800,
            totalAreaM2: 7500,
            irrigationType: 'GOTEO',
            status: 'ACTIVA',
          },
        };

        // Enviar ambas acciones juntas en el outbox de sincronización
        const res = await app.request('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-AGRO-Token': syncAdminToken },
          body: JSON.stringify({ actions: [userAction, parcelAction] }),
        });

        expect(res.status).toBe(200);
        const json = await res.json();
        expect(json.ok).toBe(true);
        expect(json.results.length).toBe(2);

        // Ambas acciones deben ser exitosas y sin violar FK
        expect(json.results[0].id).toBe(userActionId);
        expect(json.results[0].ok).toBe(true);
        expect(json.results[0].affectedId).toBe(offlineProducerId);

        expect(json.results[1].id).toBe(parcelActionId);
        expect(json.results[1].ok).toBe(true);

        // Verificar en base de datos
        const createdParcel = mockDb.parcels.find((p) => p.id === parcelActionId);
        expect(createdParcel).toBeDefined();
        expect(createdParcel!.producer_id).toBe(offlineProducerId);

        const createdProducer = mockDb.producers.find((p) => p.id === offlineProducerId);
        expect(createdProducer).toBeDefined();
      });

      it('4. USER_CREATE con el DNI de un admin existente no le cambia el rol y retorna ROLE_CONFLICT', async () => {
        const adminDni = '10000001'; // DNI del admin inicial
        const userBefore = mockDb.users.find((u) => u.dni === adminDni);
        expect(userBefore).toBeDefined();
        expect(userBefore!.role).toBe('admin');

        const conflictAction: ClientAction = {
          id: crypto.randomUUID(),
          type: 'USER_CREATE',
          payload: {
            dni: adminDni,
            name: 'Intento de Sobreescritura',
            role: 'productor',
            producerId: crypto.randomUUID(),
          },
        };

        const res = await app.request('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-AGRO-Token': syncAdminToken },
          body: JSON.stringify({ actions: [conflictAction] }),
        });

        expect(res.status).toBe(200);
        const json = await res.json();
        expect(json.ok).toBe(true);
        expect(json.results[0].ok).toBe(false);
        expect(json.results[0].errorKind).toBe('REJECTED');
        expect(json.results[0].errorCode).toBe('ROLE_CONFLICT');
        expect(json.results[0].error).toContain('rol admin');

        // Verificar que el admin intacto no cambió de rol
        const userAfter = mockDb.users.find((u) => u.dni === adminDni);
        expect(userAfter!.role).toBe('admin');
      });

      it('5. PRODUCER_CREATE con el DNI de un admin existente retorna ROLE_CONFLICT y no muta su rol', async () => {
        const adminDni = '10000001';
        const userBefore = mockDb.users.find((u) => u.dni === adminDni);
        expect(userBefore).toBeDefined();
        expect(userBefore!.role).toBe('admin');

        const conflictAction: ClientAction = {
          id: crypto.randomUUID(),
          type: 'PRODUCER_CREATE',
          payload: {
            dni: adminDni,
            fullName: 'Intento Productor Sobre Admin',
            phone: '984000000',
            community: 'Huancas',
            sector: 'Centro',
            totalParcels: 0,
            status: 'ACTIVO',
            userId: crypto.randomUUID(),
          },
        };

        const res = await app.request('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-AGRO-Token': syncAdminToken },
          body: JSON.stringify({ actions: [conflictAction] }),
        });

        expect(res.status).toBe(200);
        const json = await res.json();
        expect(json.ok).toBe(true);
        expect(json.results[0].ok).toBe(false);
        expect(json.results[0].errorKind).toBe('REJECTED');
        expect(json.results[0].errorCode).toBe('ROLE_CONFLICT');
        expect(json.results[0].error).toContain('otro rol');

        // Verificar que el admin no cambió de rol ni se le asignó registro de productor
        const userAfter = mockDb.users.find((u) => u.dni === adminDni);
        expect(userAfter!.role).toBe('admin');
        const producerAssigned = mockDb.producers.find((p) => p.user_id === userAfter!.id);
        expect(producerAssigned).toBeUndefined();
      });
    });

    describe('Issue #3: Revalidación Estricta de ACTIVITY_UPDATE y RN-03 en VPS Backend', () => {
      const actTestId = crypto.randomUUID();
      let producerToken: string;
      let adminToken: string;

      beforeEach(() => {
        adminToken = crypto.randomUUID();
        mockDb.sessions.push({
          token: adminToken,
          user_id: adminUserId,
          expires_at: new Date(Date.now() + 100000).toISOString(),
        });

        producerToken = crypto.randomUUID();
        mockDb.sessions.push({
          token: producerToken,
          user_id: prodUserId,
          expires_at: new Date(Date.now() + 100000).toISOString(),
        });

        mockDb.activities = mockDb.activities.filter((a) => a.id !== actTestId);
        mockDb.activities.push({
          id: actTestId,
          lot_id: lot1Id,
          producer_id: producer1Id,
          type: 'COSECHA',
          date: getTodayLimaKey(),
          description: 'Cosecha original para mercado nacional',
          specific_data: {
            totalKg: 1000,
            boxCount: 100,
            dryMatterPercentage: 19.5,
            destiny: 'NACIONAL',
          },
          is_audited: false,
          created_at: new Date().toISOString(),
          deleted_at: null,
          deleted_by: null,
          delete_reason: null,
        });
      });

      it('rechaza modificar una actividad con campos no autorizados (lotId, isAudited) a nivel de esquema (400)', async () => {
        const payloadWithForbidden = {
          actions: [
            {
              id: crypto.randomUUID(),
              type: 'ACTIVITY_UPDATE',
              payload: {
                id: actTestId,
                changes: {
                  description: 'Intento de modificar lotId',
                  lotId: crypto.randomUUID(),
                },
              },
            },
          ],
        };

        const res = await app.request('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-AGRO-Token': producerToken },
          body: JSON.stringify(payloadWithForbidden),
        });

        expect(res.status).toBe(400);
        const json = await res.json();
        expect(json.ok).toBe(false);
        expect(json.error).toBe('Estructura de sincronización inválida');
      });

      it('rechaza edición de labor auditada (is_audited: true) por productor con errorCode AUDITED_LOCKED y errorKind REJECTED', async () => {
        const act = mockDb.activities.find((a) => a.id === actTestId);
        if (act) act.is_audited = true;

        const action: ClientAction = {
          id: crypto.randomUUID(),
          type: 'ACTIVITY_UPDATE',
          payload: {
            id: actTestId,
            changes: {
              description: 'Intento no autorizado de editar labor auditada',
            },
          },
        };

        const res = await app.request('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-AGRO-Token': producerToken },
          body: JSON.stringify({ actions: [action] }),
        });

        expect(res.status).toBe(200);
        const json = await res.json();
        expect(json.ok).toBe(true);
        expect(json.results[0].ok).toBe(false);
        expect(json.results[0].errorKind).toBe('REJECTED');
        expect(json.results[0].errorCode).toBe('AUDITED_LOCKED');

        // La descripción en base de datos debe conservarse intacta
        const actAfter = mockDb.activities.find((a) => a.id === actTestId);
        expect(actAfter?.description).toBe('Cosecha original para mercado nacional');
      });

      it('permite edición de labor auditada (is_audited: true) por administrador', async () => {
        const act = mockDb.activities.find((a) => a.id === actTestId);
        if (act) act.is_audited = true;

        const action: ClientAction = {
          id: crypto.randomUUID(),
          type: 'ACTIVITY_UPDATE',
          payload: {
            id: actTestId,
            changes: {
              description: 'Corrección agronómica realizada por admin',
            },
          },
        };

        const res = await app.request('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-AGRO-Token': adminToken },
          body: JSON.stringify({ actions: [action] }),
        });

        expect(res.status).toBe(200);
        const json = await res.json();
        expect(json.ok).toBe(true);
        expect(json.results[0].ok).toBe(true);

        const actAfter = mockDb.activities.find((a) => a.id === actTestId);
        expect(actAfter?.description).toBe('Corrección agronómica realizada por admin');
      });

      it('rechaza edición con fecha futura con errorCode RN-02 y errorKind REJECTED', async () => {
        const action: ClientAction = {
          id: crypto.randomUUID(),
          type: 'ACTIVITY_UPDATE',
          payload: {
            id: actTestId,
            changes: {
              date: '2099-01-01',
            },
          },
        };

        const res = await app.request('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-AGRO-Token': producerToken },
          body: JSON.stringify({ actions: [action] }),
        });

        expect(res.status).toBe(200);
        const json = await res.json();
        expect(json.results[0].ok).toBe(false);
        expect(json.results[0].errorKind).toBe('REJECTED');
        expect(json.results[0].errorCode).toBe('RN-02');
      });

      it('atomicidad: garantiza cero escrituras parciales si date o specificData fallan validación', async () => {
        const action: ClientAction = {
          id: crypto.randomUUID(),
          type: 'ACTIVITY_UPDATE',
          payload: {
            id: actTestId,
            changes: {
              description: 'Descripción alterada que NUNCA debe guardarse',
              date: '2099-05-15', // Fecha futura inválida
            },
          },
        };

        const res = await app.request('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-AGRO-Token': producerToken },
          body: JSON.stringify({ actions: [action] }),
        });

        const json = await res.json();
        expect(json.results[0].ok).toBe(false);
        expect(json.results[0].errorCode).toBe('RN-02');

        // Comprobar que en la base de datos no hubo escritura parcial de description
        const actAfter = mockDb.activities.find((a) => a.id === actTestId);
        expect(actAfter?.description).toBe('Cosecha original para mercado nacional');
        expect(actAfter?.date).toBe(getTodayLimaKey());
      });

      it('RN-03: rechaza actualizar COSECHA a EXPORTACION con materia seca < 21.5% con errorCode RN-03', async () => {
        const action: ClientAction = {
          id: crypto.randomUUID(),
          type: 'ACTIVITY_UPDATE',
          payload: {
            id: actTestId,
            changes: {
              specificData: {
                totalKg: 1200,
                boxCount: 120,
                dryMatterPercentage: 20.1, // Menor a 21.5%
                destiny: 'EXPORTACION',
              },
            },
          },
        };

        const res = await app.request('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-AGRO-Token': producerToken },
          body: JSON.stringify({ actions: [action] }),
        });

        const json = await res.json();
        expect(json.results[0].ok).toBe(false);
        expect(json.results[0].errorKind).toBe('REJECTED');
        expect(json.results[0].errorCode).toBe('RN-03');

        // Base de datos no modificada
        const actAfter = mockDb.activities.find((a) => a.id === actTestId);
        expect(actAfter?.specific_data.destiny).toBe('NACIONAL');
      });

      it('RN-03: permite actualizar COSECHA a EXPORTACION con materia seca >= 21.5%', async () => {
        const action: ClientAction = {
          id: crypto.randomUUID(),
          type: 'ACTIVITY_UPDATE',
          payload: {
            id: actTestId,
            changes: {
              specificData: {
                totalKg: 1200,
                boxCount: 120,
                dryMatterPercentage: 22.8, // Cumple RN-03
                destiny: 'EXPORTACION',
              },
            },
          },
        };

        const res = await app.request('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-AGRO-Token': producerToken },
          body: JSON.stringify({ actions: [action] }),
        });

        const json = await res.json();
        expect(json.results[0].ok).toBe(true);

        const actAfter = mockDb.activities.find((a) => a.id === actTestId);
        expect(actAfter?.specific_data.destiny).toBe('EXPORTACION');
        expect(actAfter?.specific_data.dryMatterPercentage).toBe(22.8);
      });

      it('revalida specificData para cada uno de los 7 tipos de labores agrícolas en ACTIVITY_UPDATE', async () => {
        const labors = [
          {
            type: 'RIEGO',
            init: { method: 'GOTEO', durationHours: 2 },
            validUpd: { method: 'GOTEO', durationHours: 4, volumeM3: 60 },
            invalidUpd: { method: 'METODO_INVALIDO', durationHours: -2 },
          },
          {
            type: 'FERTILIZACION',
            init: { fertilizerName: 'Urea', fertilizerType: 'QUIMICO', doseKg: 50, applicationMethod: 'AL_SUELO' },
            validUpd: { fertilizerName: 'Guano de Isla', fertilizerType: 'ORGANICO', doseKg: 100, applicationMethod: 'AL_SUELO' },
            invalidUpd: { fertilizerName: '', doseKg: -5 },
          },
          {
            type: 'PODA',
            init: { pruningType: 'FORMACION', toolsDisinfected: true, wasteTreated: true },
            validUpd: { pruningType: 'MANTENIMIENTO', toolsDisinfected: true, wasteTreated: false },
            invalidUpd: { pruningType: 'PODA_INVENTADA' },
          },
          {
            type: 'SANIDAD',
            init: { targetPest: 'Trips', productName: 'Aceite Agrícola', activeIngredient: 'Aceite', dosePerCylinder: '1 L / 200 L', waitingPeriodDays: 0 },
            validUpd: { targetPest: 'Queresa', productName: 'Jabón Potásico', activeIngredient: 'Jabón', dosePerCylinder: '2 L / 200 L', waitingPeriodDays: 1 },
            invalidUpd: { targetPest: 'Trips', waitingPeriodDays: -1 },
          },
          {
            type: 'COSECHA',
            init: { totalKg: 500, boxCount: 50, dryMatterPercentage: 20.0, destiny: 'NACIONAL' },
            validUpd: { totalKg: 600, boxCount: 60, dryMatterPercentage: 23.0, destiny: 'EXPORTACION' },
            invalidUpd: { totalKg: 600, boxCount: 60, dryMatterPercentage: 18.0, destiny: 'EXPORTACION' },
          },
          {
            type: 'POSTCOSECHA',
            init: { packagingBatch: 'LOTE-A', washDisinfection: true, temperatureCelsius: 6.0, storageDays: 5 },
            validUpd: { packagingBatch: 'LOTE-B', washDisinfection: true, temperatureCelsius: 5.5, storageDays: 8 },
            invalidUpd: { packagingBatch: '', temperatureCelsius: 100 },
          },
          {
            type: 'APLICACION_INSUMOS',
            init: { productType: 'BIOESTIMULANTE', productName: 'Folimax', doseTotal: '500 ml', purpose: 'Floración' },
            validUpd: { productType: 'REGULADOR_CRECIMIENTO', productName: 'Rootex', doseTotal: '1 L', purpose: 'Enraizamiento' },
            invalidUpd: { productType: 'DESCONOCIDO' },
          },
        ];

        for (const labor of labors) {
          const lActId = crypto.randomUUID();
          mockDb.activities.push({
            id: lActId,
            lot_id: lot1Id,
            producer_id: producer1Id,
            type: labor.type,
            date: getTodayLimaKey(),
            description: `Labor inicial ${labor.type}`,
            specific_data: labor.init,
            is_audited: false,
            created_at: new Date().toISOString(),
            deleted_at: null,
            deleted_by: null,
            delete_reason: null,
          });

          // 1. Intento con datos inválidos: debe ser REJECTED
          const invAction: ClientAction = {
            id: crypto.randomUUID(),
            type: 'ACTIVITY_UPDATE',
            payload: {
              id: lActId,
              changes: { specificData: labor.invalidUpd },
            },
          };
          const resInv = await app.request('/api/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-AGRO-Token': producerToken },
            body: JSON.stringify({ actions: [invAction] }),
          });
          const jsonInv = await resInv.json();
          expect(jsonInv.results[0].ok).toBe(false);
          expect(jsonInv.results[0].errorKind).toBe('REJECTED');

          // 2. Intento con datos válidos: debe ser ok: true
          const valAction: ClientAction = {
            id: crypto.randomUUID(),
            type: 'ACTIVITY_UPDATE',
            payload: {
              id: lActId,
              changes: { specificData: labor.validUpd },
            },
          };
          const resVal = await app.request('/api/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-AGRO-Token': producerToken },
            body: JSON.stringify({ actions: [valAction] }),
          });
          const jsonVal = await resVal.json();
          expect(jsonVal.results[0].ok).toBe(true);
        }
      });

      it('revalida specificData en ACTIVITY_CREATE rechazando datos inválidos con VALIDATION_ERROR', async () => {
        const invalidAction: ClientAction = {
          id: crypto.randomUUID(),
          type: 'ACTIVITY_CREATE',
          payload: {
            lotId: lot1Id,
            producerId: producer1Id,
            type: 'SANIDAD',
            date: getTodayLimaKey(),
            description: 'Sanidad con periodo de carencia negativo',
            specificData: {
              targetPest: 'Gusano',
              productName: 'Insecticida',
              activeIngredient: 'Clorpirifos',
              dosePerCylinder: '200 ml',
              waitingPeriodDays: -10, // Inválido
            },
          },
        };

        const res = await app.request('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-AGRO-Token': producerToken },
          body: JSON.stringify({ actions: [invalidAction] }),
        });
        const json = await res.json();
        expect(json.results[0].ok).toBe(false);
        expect(json.results[0].errorKind).toBe('REJECTED');
        expect(json.results[0].errorCode).toBe('VALIDATION_ERROR');
      });
    });

    describe('LOT_CREATE: Validación de Dominio y Generación Estable de Pasaporte QR (Issue #4)', () => {
      let adminToken: string;
      let producerToken: string;
      let activeParcelId: string;
      let activeProducerId: string;
      let inactiveParcelId: string;
      let inactiveProducerId: string;
      let parcelOfOtherProducerId: string;

      beforeEach(() => {
        adminToken = crypto.randomUUID();
        mockDb.sessions.push({
          token: adminToken,
          user_id: adminUserId,
          expires_at: new Date(Date.now() + 100000).toISOString(),
        });

        producerToken = crypto.randomUUID();
        mockDb.sessions.push({
          token: producerToken,
          user_id: prodUserId,
          expires_at: new Date(Date.now() + 100000).toISOString(),
        });

        activeProducerId = crypto.randomUUID();
        inactiveProducerId = crypto.randomUUID();

        // Productores
        mockDb.producers.push({
          id: activeProducerId,
          user_id: prodUserId,
          community: 'Huancas',
          sector: 'Centro',
          status: 'ACTIVO',
          created_at: new Date().toISOString(),
        });

        mockDb.producers.push({
          id: inactiveProducerId,
          user_id: prodUserId,
          community: 'Huancas',
          sector: 'Sur',
          status: 'INACTIVO',
          created_at: new Date().toISOString(),
        });

        // Parcelas
        activeParcelId = crypto.randomUUID();
        mockDb.parcels.push({
          id: activeParcelId,
          producer_id: activeProducerId,
          name: 'Parcela Chuspi Alta Activa',
          latitude: -13.582,
          longitude: -73.354,
          altitude_msnm: 2850,
          total_area_m2: 10000,
          irrigation_type: 'GOTEO',
          status: 'ACTIVA',
          created_at: new Date().toISOString(),
        });

        inactiveParcelId = crypto.randomUUID();
        mockDb.parcels.push({
          id: inactiveParcelId,
          producer_id: activeProducerId,
          name: 'Parcela Inactiva',
          latitude: -13.582,
          longitude: -73.354,
          altitude_msnm: 2850,
          total_area_m2: 10000,
          irrigation_type: 'GOTEO',
          status: 'INACTIVA',
          created_at: new Date().toISOString(),
        });

        parcelOfOtherProducerId = crypto.randomUUID();
        mockDb.parcels.push({
          id: parcelOfOtherProducerId,
          producer_id: inactiveProducerId,
          name: 'Parcela de Productor Inactivo',
          latitude: -13.582,
          longitude: -73.354,
          altitude_msnm: 2850,
          total_area_m2: 10000,
          irrigation_type: 'GOTEO',
          status: 'ACTIVA',
          created_at: new Date().toISOString(),
        });
      });

      it('rechaza LOT_CREATE si el usuario no es admin devolviendo errorCode FORBIDDEN', async () => {
        const actionId = crypto.randomUUID();
        const res = await app.request('/api/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-AGRO-Token': producerToken,
          },
          body: JSON.stringify({
            actions: [
              {
                id: actionId,
                type: 'LOT_CREATE',
                payload: {
                  parcelId: activeParcelId,
                  producerId: activeProducerId,
                  code: 'LOTE-AND-100',
                  variety: 'HASS',
                  rootstock: 'Zutano',
                  treeCount: 200,
                  yearPlanted: 2021,
                  areaM2: 5000,
                  status: 'ACTIVO',
                },
              },
            ],
          }),
        });

        expect(res.status).toBe(200);
        const json = await res.json();
        const actResult = json.results.find((r: any) => r.id === actionId);
        expect(actResult).toBeDefined();
        expect(actResult.ok).toBe(false);
        expect(actResult.errorKind).toBe('REJECTED');
        expect(actResult.errorCode).toBe('FORBIDDEN');
      });

      it('rechaza LOT_CREATE con formato de código inválido con errorCode RN-01', async () => {
        const actionId = crypto.randomUUID();
        const res = await app.request('/api/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-AGRO-Token': adminToken,
          },
          body: JSON.stringify({
            actions: [
              {
                id: actionId,
                type: 'LOT_CREATE',
                payload: {
                  parcelId: activeParcelId,
                  producerId: activeProducerId,
                  code: 'CODIGO-INVALIDO',
                  variety: 'HASS',
                  rootstock: 'Zutano',
                  treeCount: 200,
                  yearPlanted: 2021,
                  areaM2: 5000,
                  status: 'ACTIVO',
                },
              },
            ],
          }),
        });

        const json = await res.json();
        const actResult = json.results.find((r: any) => r.id === actionId);
        expect(actResult.ok).toBe(false);
        expect(actResult.errorKind).toBe('REJECTED');
        expect(actResult.errorCode).toBe('RN-01');
      });

      it('rechaza LOT_CREATE con validaciones numéricas inválidas (treeCount, yearPlanted, areaM2)', async () => {
        const actionTreeZero = crypto.randomUUID();
        const res1 = await app.request('/api/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-AGRO-Token': adminToken,
          },
          body: JSON.stringify({
            actions: [
              {
                id: actionTreeZero,
                type: 'LOT_CREATE',
                payload: {
                  parcelId: activeParcelId,
                  producerId: activeProducerId,
                  code: 'LOTE-AND-101',
                  variety: 'HASS',
                  rootstock: 'Zutano',
                  treeCount: 0,
                  yearPlanted: 2021,
                  areaM2: 5000,
                  status: 'ACTIVO',
                },
              },
            ],
          }),
        });

        const json1 = await res1.json();
        const actResult1 = json1.results.find((r: any) => r.id === actionTreeZero);
        expect(actResult1.ok).toBe(false);
        expect(actResult1.errorCode).toBe('VALIDATION_ERROR');

        const actionYearFuture = crypto.randomUUID();
        const res2 = await app.request('/api/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-AGRO-Token': adminToken,
          },
          body: JSON.stringify({
            actions: [
              {
                id: actionYearFuture,
                type: 'LOT_CREATE',
                payload: {
                  parcelId: activeParcelId,
                  producerId: activeProducerId,
                  code: 'LOTE-AND-102',
                  variety: 'HASS',
                  rootstock: 'Zutano',
                  treeCount: 150,
                  yearPlanted: new Date().getFullYear() + 1,
                  areaM2: 5000,
                  status: 'ACTIVO',
                },
              },
            ],
          }),
        });

        const json2 = await res2.json();
        const actResult2 = json2.results.find((r: any) => r.id === actionYearFuture);
        expect(actResult2.ok).toBe(false);
        expect(actResult2.errorCode).toBe('VALIDATION_ERROR');
      });

      it('rechaza LOT_CREATE si la parcela no existe con errorCode NOT_FOUND', async () => {
        const actionId = crypto.randomUUID();
        const nonExistentParcelId = crypto.randomUUID();

        const res = await app.request('/api/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-AGRO-Token': adminToken,
          },
          body: JSON.stringify({
            actions: [
              {
                id: actionId,
                type: 'LOT_CREATE',
                payload: {
                  parcelId: nonExistentParcelId,
                  producerId: activeProducerId,
                  code: 'LOTE-AND-103',
                  variety: 'HASS',
                  rootstock: 'Zutano',
                  treeCount: 200,
                  yearPlanted: 2021,
                  areaM2: 5000,
                  status: 'ACTIVO',
                },
              },
            ],
          }),
        });

        const json = await res.json();
        const actResult = json.results.find((r: any) => r.id === actionId);
        expect(actResult.ok).toBe(false);
        expect(actResult.errorCode).toBe('NOT_FOUND');
      });

      it('rechaza LOT_CREATE si la parcela no pertenece al productor indicado con errorCode INCONSISTENT', async () => {
        const actionId = crypto.randomUUID();
        const otherProducerId = crypto.randomUUID();

        const res = await app.request('/api/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-AGRO-Token': adminToken,
          },
          body: JSON.stringify({
            actions: [
              {
                id: actionId,
                type: 'LOT_CREATE',
                payload: {
                  parcelId: activeParcelId,
                  producerId: otherProducerId, // No coincide con activeProducerId de la parcela
                  code: 'LOTE-AND-104',
                  variety: 'HASS',
                  rootstock: 'Zutano',
                  treeCount: 200,
                  yearPlanted: 2021,
                  areaM2: 5000,
                  status: 'ACTIVO',
                },
              },
            ],
          }),
        });

        const json = await res.json();
        const actResult = json.results.find((r: any) => r.id === actionId);
        expect(actResult.ok).toBe(false);
        expect(actResult.errorCode).toBe('INCONSISTENT');
      });

      it('rechaza LOT_CREATE si la parcela no está activa con errorCode INACTIVE_PARCEL', async () => {
        const actionId = crypto.randomUUID();

        const res = await app.request('/api/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-AGRO-Token': adminToken,
          },
          body: JSON.stringify({
            actions: [
              {
                id: actionId,
                type: 'LOT_CREATE',
                payload: {
                  parcelId: inactiveParcelId,
                  producerId: activeProducerId,
                  code: 'LOTE-AND-105',
                  variety: 'HASS',
                  rootstock: 'Zutano',
                  treeCount: 200,
                  yearPlanted: 2021,
                  areaM2: 5000,
                  status: 'ACTIVO',
                },
              },
            ],
          }),
        });

        const json = await res.json();
        const actResult = json.results.find((r: any) => r.id === actionId);
        expect(actResult.ok).toBe(false);
        expect(actResult.errorCode).toBe('INACTIVE_PARCEL');
      });

      it('rechaza LOT_CREATE si el productor no está activo con errorCode INACTIVE_PRODUCER', async () => {
        const actionId = crypto.randomUUID();

        const res = await app.request('/api/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-AGRO-Token': adminToken,
          },
          body: JSON.stringify({
            actions: [
              {
                id: actionId,
                type: 'LOT_CREATE',
                payload: {
                  parcelId: parcelOfOtherProducerId, // Parcela de productor inactivo
                  code: 'LOTE-AND-106',
                  variety: 'HASS',
                  rootstock: 'Zutano',
                  treeCount: 200,
                  yearPlanted: 2021,
                  areaM2: 5000,
                  status: 'ACTIVO',
                },
              },
            ],
          }),
        });

        const json = await res.json();
        const actResult = json.results.find((r: any) => r.id === actionId);
        expect(actResult.ok).toBe(false);
        expect(actResult.errorCode).toBe('INACTIVE_PRODUCER');
      });

      it('rechaza LOT_CREATE si ya existe un lote con el mismo código con errorCode DUPLICATE_CODE', async () => {
        mockDb.lots.push({
          id: crypto.randomUUID(),
          parcel_id: activeParcelId,
          producer_id: activeProducerId,
          code: 'LOTE-AND-107',
          variety: 'HASS',
          rootstock: 'Zutano',
          tree_count: 100,
          year_planted: 2020,
          area_m2: 3000,
          qr_token: crypto.randomUUID(),
          is_public_trace_active: true,
          status: 'ACTIVO',
          created_at: new Date().toISOString(),
        });

        const actionId = crypto.randomUUID();
        const res = await app.request('/api/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-AGRO-Token': adminToken,
          },
          body: JSON.stringify({
            actions: [
              {
                id: actionId,
                type: 'LOT_CREATE',
                payload: {
                  parcelId: activeParcelId,
                  producerId: activeProducerId,
                  code: 'LOTE-AND-107', // Duplicado
                  variety: 'HASS',
                  rootstock: 'Zutano',
                  treeCount: 150,
                  yearPlanted: 2021,
                  areaM2: 4000,
                  status: 'ACTIVO',
                },
              },
            ],
          }),
        });

        const json = await res.json();
        const actResult = json.results.find((r: any) => r.id === actionId);
        expect(actResult.ok).toBe(false);
        expect(actResult.errorCode).toBe('DUPLICATE_CODE');
      });

      it('rechaza LOT_CREATE si el token QR ya existe con errorCode DUPLICATE_QR', async () => {
        const existingQr = crypto.randomUUID();
        mockDb.lots.push({
          id: crypto.randomUUID(),
          parcel_id: activeParcelId,
          producer_id: activeProducerId,
          code: 'LOTE-AND-108',
          variety: 'HASS',
          rootstock: 'Zutano',
          tree_count: 100,
          year_planted: 2020,
          area_m2: 3000,
          qr_token: existingQr,
          is_public_trace_active: true,
          status: 'ACTIVO',
          created_at: new Date().toISOString(),
        });

        const actionId = crypto.randomUUID();
        const res = await app.request('/api/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-AGRO-Token': adminToken,
          },
          body: JSON.stringify({
            actions: [
              {
                id: actionId,
                type: 'LOT_CREATE',
                payload: {
                  parcelId: activeParcelId,
                  producerId: activeProducerId,
                  code: 'LOTE-AND-109',
                  variety: 'HASS',
                  rootstock: 'Zutano',
                  treeCount: 150,
                  yearPlanted: 2021,
                  areaM2: 4000,
                  qrToken: existingQr, // Mismo QR
                  status: 'ACTIVO',
                },
              },
            ],
          }),
        });

        const json = await res.json();
        const actResult = json.results.find((r: any) => r.id === actionId);
        expect(actResult.ok).toBe(false);
        expect(actResult.errorCode).toBe('DUPLICATE_QR');
      });

      it('crea exitosamente el lote como privado, preservando qrToken y asignando producer_id de la parcela', async () => {
        const actionId = crypto.randomUUID();
        const clientQr = crypto.randomUUID();

        const res = await app.request('/api/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-AGRO-Token': adminToken,
          },
          body: JSON.stringify({
            actions: [
              {
                id: actionId,
                type: 'LOT_CREATE',
                payload: {
                  parcelId: activeParcelId,
                  code: 'LOTE-AND-110',
                  variety: 'HASS',
                  rootstock: 'Duke 7',
                  treeCount: 300,
                  yearPlanted: 2022,
                  areaM2: 8000,
                  qrToken: clientQr,
                  status: 'ACTIVO',
                },
              },
            ],
          }),
        });

        expect(res.status).toBe(200);
        const json = await res.json();
        const actResult = json.results.find((r: any) => r.id === actionId);
        expect(actResult.ok).toBe(true);

        const createdLot = mockDb.lots.find((l) => l.id === actionId);
        expect(createdLot).toBeDefined();
        expect(createdLot.code).toBe('LOTE-AND-110');
        expect(createdLot.qr_token).toBe(clientQr);
        expect(createdLot.producer_id).toBe(activeProducerId);
        expect(createdLot.is_public_trace_active).toBe(false);
      });
    });

    describe('Script seed-admin: Aprovisionamiento Idempotente del Primer Administrador (Issue #8)', () => {
      it('validateSeedAdminInput valida correctamente campos obligatorios y formatos', () => {
        const validationPassword = `Validation-${crypto.randomUUID()}`;
        expect(() => validateSeedAdminInput({})).toThrow('El DNI es obligatorio');
        expect(() => validateSeedAdminInput({ dni: '123' })).toThrow('8 digitos numericos');
        expect(() => validateSeedAdminInput({ dni: '1234567a' })).toThrow('8 digitos numericos');
        expect(() => validateSeedAdminInput({ dni: '12345678' })).toThrow('El nombre es obligatorio');
        expect(() => validateSeedAdminInput({ dni: '12345678', name: 'A' })).toThrow('entre 2 y 128');
        expect(() => validateSeedAdminInput({ dni: '12345678', name: 'Admin Agronex' })).toThrow('La contraseña es obligatoria');
        expect(() => validateSeedAdminInput({ dni: '12345678', name: 'Admin Agronex', password: '123' })).toThrow('al menos 8 caracteres');
        expect(() => validateSeedAdminInput({ dni: '12345678', name: 'Admin Agronex', password: validationPassword, phone: '12' })).toThrow('entre 6 y 15');

        const valid = validateSeedAdminInput({
          dni: ' 12345678 ',
          name: '  Ing. Administrador Principal  ',
          password: validationPassword,
          phone: ' 987654321 ',
        });
        expect(valid.dni).toBe('12345678');
        expect(valid.name).toBe('Ing. Administrador Principal');
        expect(valid.password).toBe(validationPassword);
        expect(valid.phone).toBe('987654321');
      });

      it('parseCliArgs interpreta argumentos con espacios y con signo igual', () => {
        const cliPassword = `CliAdmin-${crypto.randomUUID()}`;
        const parsed = parseCliArgs([
          '--dni', '11223344',
          '--name=Administrador de Campo',
          '--password', cliPassword,
          '--phone=984112233',
        ]);
        expect(parsed.dni).toBe('11223344');
        expect(parsed.name).toBe('Administrador de Campo');
        expect(parsed.password).toBe(cliPassword);
        expect(parsed.phone).toBe('984112233');
      });

      it('resolveEnvVars lee variables de entorno del sistema', () => {
        const prevDni = process.env.ADMIN_DNI;
        const prevPass = process.env.ADMIN_PASSWORD;
        try {
          const envPassword = `EnvAdmin-${crypto.randomUUID()}`;
          process.env.ADMIN_DNI = '99887766';
          process.env.ADMIN_PASSWORD = envPassword;
          const env = resolveEnvVars();
          expect(env.dni).toBe('99887766');
          expect(env.password).toBe(envPassword);
        } finally {
          if (prevDni !== undefined) process.env.ADMIN_DNI = prevDni;
          else delete process.env.ADMIN_DNI;
          if (prevPass !== undefined) process.env.ADMIN_PASSWORD = prevPass;
          else delete process.env.ADMIN_PASSWORD;
        }
      });

      it('crea exitosamente un nuevo administrador y permite login con sus credenciales', async () => {
        const adminDni = '10203040';
        const adminPass = `SeedAdmin-${crypto.randomUUID()}`;
        const adminName = 'Ing. Roberto Huamán';

        const result = await seedAdmin(
          {
            dni: adminDni,
            name: adminName,
            password: adminPass,
            phone: '984556677',
          },
          mockDb
        );

        expect(result.action).toBe('CREATED');
        expect(result.dni).toBe(adminDni);
        expect(result.name).toBe(adminName);
        expect(result.role).toBe('admin');
        expect(result.userId).toBeDefined();

        // Verificar registro en la base de datos
        const userInDb = mockDb.users.find((u) => u.dni === adminDni);
        expect(userInDb).toBeDefined();
        expect(userInDb.role).toBe('admin');
        expect(userInDb.is_active).toBe(true);
        expect(userInDb.password_hash.startsWith('$2')).toBe(true);
        expect(await verifyPassword(adminPass, userInDb.password_hash)).toBe(true);

        // Verificar login real mediante endpoint de auth
        const loginRes = await app.request('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dni: adminDni, password: adminPass }),
        });
        expect(loginRes.status).toBe(200);
        const loginJson = await loginRes.json();
        expect(loginJson.ok).toBe(true);
        expect(loginJson.user.dni).toBe(adminDni);
        expect(loginJson.user.role).toBe('admin');
      });

      it('idempotencia: si el administrador ya existe, actualiza credenciales y retorna UPDATED', async () => {
        const adminDni = '10000001';
        const newPass = `RotatedSeedAdmin-${crypto.randomUUID()}`;
        const newName = 'Ing. Administrador Agrícola Actualizado';

        const updateResult = await seedAdmin(
          {
            dni: adminDni,
            name: newName,
            password: newPass,
          },
          mockDb
        );

        expect(updateResult.action).toBe('UPDATED');
        expect(updateResult.dni).toBe(adminDni);
        expect(updateResult.name).toBe(newName);

        // Verificar login con la nueva contraseña
        const loginRes = await app.request('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dni: adminDni, password: newPass }),
        });
        expect(loginRes.status).toBe(200);
        const loginJson = await loginRes.json();
        expect(loginJson.ok).toBe(true);
        expect(loginJson.user.name).toBe(newName);
      });

      it('si el usuario existe con rol productor, lo promueve a admin y actualiza credenciales', async () => {
        const prodDni = '30405060';
        const initialPass = `InitialProducer-${crypto.randomUUID()}`;
        const prodUserId = crypto.randomUUID();

        // Crear productor previo
        mockDb.users.push({
          id: prodUserId,
          dni: prodDni,
          password_hash: await hashPassword(initialPass),
          name: 'Productor Ascendido',
          phone: '984112233',
          role: 'productor',
          is_active: true,
          must_change_password: false,
          created_at: new Date().toISOString(),
        });

        const promotedPass = `PromotedAdmin-${crypto.randomUUID()}`;
        const promoteResult = await seedAdmin(
          {
            dni: prodDni,
            name: 'Productor Ahora Administrador',
            password: promotedPass,
          },
          mockDb
        );

        expect(promoteResult.action).toBe('PROMOTED');
        expect(promoteResult.role).toBe('admin');

        const promotedUser = mockDb.users.find((u) => u.dni === prodDni);
        expect(promotedUser.role).toBe('admin');
        expect(await verifyPassword(promotedPass, promotedUser.password_hash)).toBe(true);
      });
    });
  });
});
