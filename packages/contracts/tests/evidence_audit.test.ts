// packages/contracts/tests/evidence_audit.test.ts
// Validacion de la accion EVIDENCE_AUDIT: esquema Zod y proyeccion optimista

import { describe, expect, it } from 'bun:test';
import { ClientActionSchema } from '../src/validation';
import { applyOutbox } from '../src/sync';
import type { Snapshot } from '../src/sync';
import type { User, Evidence } from '../src/domain';
import { getTodayLimaKey } from '../src/validation';

const adminUser: User = {
  id: 'aaaa0000-0000-4000-8000-000000000001',
  dni: '10000001',
  name: 'Admin',
  role: 'admin',
  isActive: true,
  createdAt: new Date().toISOString(),
};

const productorUser: User = {
  id: 'bbbb0000-0000-4000-8000-000000000002',
  dni: '20000002',
  name: 'Productor',
  role: 'productor',
  isActive: true,
  createdAt: new Date().toISOString(),
};

const evidence: Evidence = {
  id: 'eeee0000-0000-4000-8000-000000000001',
  activityId: 'aaaa0000-0000-4000-8000-00000000abcd',
  lotId: 'eeee0000-0000-4000-8000-00000000abcd',
  remoteUrl: 'https://cdn.example.com/ev.jpg',
  uploadStatus: 'UPLOADED',
  capturedAt: new Date().toISOString(),
};

const baseSnapshot: Snapshot = {
  serverTimeISO: new Date().toISOString(),
  todayKey: getTodayLimaKey(),
  me: adminUser,
  producers: [],
  parcels: [],
  lots: [],
  activities: [],
  evidences: [evidence],
  config: { minDryMatterHass: 21.5, publicTraceUrlBase: 'https://x/trace/', spssExportVersion: '28.0' },
};

describe('EVIDENCE_AUDIT: contrato y proyeccion optimista', () => {
  it('ClientActionSchema acepta la accion con payload valido y rechaza sin evidenceId UUID', () => {
    const valid = ClientActionSchema.safeParse({
      id: crypto.randomUUID(),
      type: 'EVIDENCE_AUDIT',
      payload: { evidenceId: evidence.id, approved: true, note: 'Calibre consistente' },
    });
    expect(valid.success).toBe(true);

    const invalid = ClientActionSchema.safeParse({
      id: crypto.randomUUID(),
      type: 'EVIDENCE_AUDIT',
      payload: { evidenceId: 'no-uuid', approved: true },
    });
    expect(invalid.success).toBe(false);
  });

  it('applyOutbox proyecta auditStatus APROBADO/RECHAZADO con metadatos de auditoria para admin', () => {
    const approve = {
      id: crypto.randomUUID(),
      type: 'EVIDENCE_AUDIT' as const,
      payload: { evidenceId: evidence.id, approved: true },
    };
    const viewApproved = applyOutbox(baseSnapshot, [approve], adminUser);
    expect(viewApproved.evidences[0].auditStatus).toBe('APROBADO');
    expect(viewApproved.evidences[0].auditedBy).toBe(adminUser.id);
    expect(viewApproved.evidences[0].auditedAt).toBeDefined();

    const reject = {
      id: crypto.randomUUID(),
      type: 'EVIDENCE_AUDIT' as const,
      payload: { evidenceId: evidence.id, approved: false },
    };
    const viewRejected = applyOutbox(baseSnapshot, [reject], adminUser);
    expect(viewRejected.evidences[0].auditStatus).toBe('RECHAZADO');
  });

  it('applyOutbox ignora la accion si el usuario no es admin (sin cambios en evidencias)', () => {
    const approve = {
      id: crypto.randomUUID(),
      type: 'EVIDENCE_AUDIT' as const,
      payload: { evidenceId: evidence.id, approved: true },
    };
    const view = applyOutbox(baseSnapshot, [approve], productorUser);
    expect(view.evidences[0].auditStatus).toBeUndefined();
  });

  it('EvidenceSchema admite los nuevos campos de auditoria opcionales', () => {
    const { EvidenceSchema } = require('../src/validation');
    const parsed = EvidenceSchema.safeParse({
      ...evidence,
      auditStatus: 'APROBADO',
      auditedBy: adminUser.id,
      auditedAt: new Date().toISOString(),
    });
    expect(parsed.success).toBe(true);
  });
});
