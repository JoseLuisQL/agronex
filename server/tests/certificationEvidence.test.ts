// server/tests/certificationEvidence.test.ts
// Pruebas de Backend VPS para el checklist inteligente de certificaciones (Issue #16):
// metadatos oficiales, deduplicacion por catalogo, sanitizacion de binarios locales y
// subida multipart idempotente de evidencias PDF/imagen/texto.

import { describe, expect, it, beforeEach, afterEach } from 'bun:test';
import fs from 'fs/promises';
import path from 'path';
import { app } from '../src/index';
import { setCustomWithTx, type IDbClient } from '../src/db';
import { processClientAction } from '../src/sync/actions';
import { UPLOADS_BASE_DIR } from '../src/routes/upload';
import type { ClientAction, User } from '../../packages/contracts/src';
import { expectSignedMediaUrl } from './helpers/mediaAssertions';
import { signLocalMediaUrl } from '../src/security/mediaAccess';

class CertificationMockDb implements IDbClient {
  appliedActions = new Set<string>();
  users: any[] = [];
  sessions: any[] = [];
  producers: any[] = [];
  certificationRequirements: any[] = [];

  async query(queryText: string, values: any[] = []): Promise<any> {
    const q = queryText.replace(/\s+/g, ' ').trim().toUpperCase();

    if (
      q === 'BEGIN' ||
      q === 'COMMIT' ||
      q === 'ROLLBACK' ||
      q.startsWith('SAVEPOINT ') ||
      q.startsWith('RELEASE SAVEPOINT ') ||
      q.startsWith('ROLLBACK TO SAVEPOINT ')
    ) {
      return { rowCount: 0, rows: [] };
    }

    if (q.includes('SELECT 1 FROM APPLIED_ACTIONS WHERE ID = $1')) {
      const exists = this.appliedActions.has(values[0]);
      return { rowCount: exists ? 1 : 0, rows: exists ? [{ '?column?': 1 }] : [] };
    }
    if (q.includes('INSERT INTO APPLIED_ACTIONS')) {
      this.appliedActions.add(values[0]);
      return { rowCount: 1, rows: [] };
    }

    if (q.includes('FROM SESSIONS S') && q.includes('JOIN USERS U')) {
      const session = this.sessions.find((item) => item.token === values[0]);
      if (!session) return { rowCount: 0, rows: [] };
      const user = this.users.find((item) => item.id === session.user_id && item.is_active);
      if (!user) return { rowCount: 0, rows: [] };
      return {
        rowCount: 1,
        rows: [
          {
            id: user.id,
            dni: user.dni,
            name: user.name,
            phone: user.phone,
            role: user.role,
            isActive: user.is_active,
            mustChangePassword: false,
            createdAt: user.created_at,
          },
        ],
      };
    }

    if (q.includes('SELECT 1 FROM PRODUCERS WHERE ID::TEXT = $1')) {
      const exists = this.producers.some((item) => item.id === values[0]);
      return { rowCount: exists ? 1 : 0, rows: exists ? [{ '?column?': 1 }] : [] };
    }

    if (q.includes('SELECT ID FROM PRODUCERS WHERE USER_ID')) {
      const producer = this.producers.find((item) => item.user_id === values[0]);
      return { rowCount: producer ? 1 : 0, rows: producer ? [{ id: producer.id }] : [] };
    }

    if (
      q.includes('SELECT ID FROM CERTIFICATION_REQUIREMENTS') &&
      q.includes('CERTIFICATION_PRODUCT = $3') &&
      q.includes('CATALOG_ITEM_ID = $4')
    ) {
      const existing = this.certificationRequirements.find(
        (item) =>
          item.producer_id === values[0] &&
          item.certification_type === values[1] &&
          item.certification_product === values[2] &&
          item.catalog_item_id === values[3]
      );
      return { rowCount: existing ? 1 : 0, rows: existing ? [{ id: existing.id }] : [] };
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
        evidence_attachments: JSON.parse(values[11]),
        status: values[12],
        notes: values[13],
        due_date: values[14],
        completed_at: values[15],
        created_at: new Date().toISOString(),
      });
      return { rowCount: 1, rows: [] };
    }

    if (
      q.includes('SELECT PRODUCER_ID FROM CERTIFICATION_REQUIREMENTS') &&
      !q.includes('EVIDENCE_ATTACHMENTS')
    ) {
      const requirement = this.certificationRequirements.find((item) => item.id === values[0]);
      return {
        rowCount: requirement ? 1 : 0,
        rows: requirement ? [{ producer_id: requirement.producer_id }] : [],
      };
    }

    if (
      q.includes('SELECT EVIDENCE_ATTACHMENTS') &&
      q.includes('FROM CERTIFICATION_REQUIREMENTS') &&
      q.includes('FOR UPDATE')
    ) {
      const requirement = this.certificationRequirements.find((item) => item.id === values[0]);
      return {
        rowCount: requirement ? 1 : 0,
        rows: requirement
          ? [{ evidence_attachments: requirement.evidence_attachments }]
          : [],
      };
    }

    if (
      q.includes('SELECT ID, PRODUCER_ID, EVIDENCE_ATTACHMENTS') &&
      q.includes('FROM CERTIFICATION_REQUIREMENTS')
    ) {
      const requirement = this.certificationRequirements.find((item) => item.id === values[0]);
      return {
        rowCount: requirement ? 1 : 0,
        rows: requirement
          ? [
              {
                id: requirement.id,
                producer_id: requirement.producer_id,
                evidence_attachments: requirement.evidence_attachments,
              },
            ]
          : [],
      };
    }

    if (q.includes('UPDATE CERTIFICATION_REQUIREMENTS SET')) {
      const requirement = this.certificationRequirements.find((item) => item.id === values[0]);
      if (!requirement) return { rowCount: 0, rows: [] };

      if (q.includes('EVIDENCE_ATTACHMENTS = $2::JSONB') && values.length === 2) {
        requirement.evidence_attachments = JSON.parse(values[1]);
        requirement.updated_at = new Date().toISOString();
        return { rowCount: 1, rows: [] };
      }

      if (values[1] !== null) requirement.certification_product = values[1];
      if (values[2] !== null) requirement.institution = values[2];
      if (values[3] !== null) requirement.catalog_item_id = values[3];
      if (values[4] !== null) requirement.catalog_version = values[4];
      if (values[5] !== null) requirement.requirement_code = values[5];
      if (values[6] !== null) requirement.requirement = values[6];
      if (values[7] !== null) requirement.is_mandatory = values[7];
      if (values[8] !== null) requirement.evidence_required = values[8];
      if (values[9] !== null) requirement.evidence_attachments = JSON.parse(values[9]);
      if (values[10] !== null) {
        requirement.status = values[10];
        requirement.completed_at = values[10] === 'CUMPLIDO' ? new Date().toISOString() : null;
      }
      if (values[11] !== null) requirement.notes = values[11];
      if (values[12] !== null) requirement.due_date = values[12];
      requirement.updated_at = new Date().toISOString();
      return { rowCount: 1, rows: [] };
    }

    if (q.includes('DELETE FROM CERTIFICATION_REQUIREMENTS WHERE ID')) {
      const before = this.certificationRequirements.length;
      this.certificationRequirements = this.certificationRequirements.filter(
        (item) => item.id !== values[0]
      );
      return { rowCount: before - this.certificationRequirements.length, rows: [] };
    }

    return { rowCount: 0, rows: [] };
  }
}

describe('Backend VPS: checklist inteligente y evidencias de certificacion (Issue #16)', () => {
  let db: CertificationMockDb;

  it('el esquema PostgreSQL migra metadatos oficiales, evidencias JSONB e indices de catálogo', async () => {
    const schema = await fs.readFile(new URL('../src/schema.sql', import.meta.url), 'utf-8');
    expect(schema).toContain('certification_product VARCHAR(24)');
    expect(schema).toContain('institution VARCHAR(120)');
    expect(schema).toContain('catalog_item_id VARCHAR(120)');
    expect(schema).toContain('catalog_version VARCHAR(80)');
    expect(schema).toContain('requirement_code VARCHAR(80)');
    expect(schema).toContain('evidence_attachments JSONB');
    expect(schema).toContain('idx_cert_requirements_catalog');
    expect(schema).toContain('idx_cert_requirements_catalog_product_unique');
    expect(schema).toContain('certification_type, certification_product, catalog_item_id');
  });

  const adminId = 'a1000000-0000-4000-8000-000000000001';
  const producerUserId = 'a1000000-0000-4000-8000-000000000002';
  const producerId = 'a1000000-0000-4000-8000-000000000003';
  const token = 'cert-test-token';

  const adminUser: User = {
    id: adminId,
    dni: '10000001',
    name: 'Administradora Agronex',
    role: 'admin',
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  beforeEach(() => {
    db = new CertificationMockDb();
    setCustomWithTx(async (callback) => callback(db));
    db.users.push(
      {
        id: adminId,
        dni: '10000001',
        name: adminUser.name,
        role: 'admin',
        is_active: true,
        created_at: new Date().toISOString(),
      },
      {
        id: producerUserId,
        dni: '20000002',
        name: 'Fortunato Quispe',
        role: 'productor',
        is_active: true,
        created_at: new Date().toISOString(),
      }
    );
    db.sessions.push({ token, user_id: adminId, expires_at: new Date(Date.now() + 100000).toISOString() });
    db.producers.push({
      id: producerId,
      user_id: producerUserId,
      community: 'Huancas',
      sector: 'Andarapa',
      status: 'ACTIVO',
    });
  });

  afterEach(async () => {
    await fs.rm(path.join(UPLOADS_BASE_DIR, 'cert-a1000000-0000-4000-8000-000000000010'), {
      recursive: true,
      force: true,
    });
  });

  it('persiste metadatos oficiales del catalogo y sanea localUri antes de canonizar', async () => {
    const actionId = 'a1000000-0000-4000-8000-000000000004';
    const attachmentId = 'a1000000-0000-4000-8000-000000000005';
    const action: ClientAction = {
      id: actionId,
      type: 'CERT_REQUIREMENT_CREATE',
      payload: {
        producerId,
        certificationType: 'SENASA_BPA',
        certificationProduct: 'PALTA_HASS',
        institution: 'SENASA',
        catalogItemId: 'senasa-bpa-palta-001',
        catalogVersion: '2025.11-senasa-bpa-pro-siag-22',
        requirementCode: 'BPA-01',
        requirement: 'Identificación del predio, titularidad y croquis de unidades productivas',
        isMandatory: true,
        evidenceRequired: true,
        evidenceAttachments: [
          {
            id: attachmentId,
            kind: 'DOCUMENTO',
            fileName: 'croquis.pdf',
            mimeType: 'application/pdf',
            localUri: 'data:application/pdf;base64,JVBERi0xLjQ=',
            uploadStatus: 'PENDING',
            createdAt: new Date().toISOString(),
          },
          {
            id: 'a1000000-0000-4000-8000-000000000029',
            kind: 'DOCUMENTO',
            fileName: 'referencia-inconsistente.pdf',
            mimeType: 'application/pdf',
            uploadStatus: 'UPLOADED',
            createdAt: new Date().toISOString(),
          },
          {
            id: 'a1000000-0000-4000-8000-000000000030',
            kind: 'DOCUMENTO',
            fileName: 'evidencia-firmada.pdf',
            mimeType: 'application/pdf',
            remoteUrl:
              '/uploads/cert-a1000000-0000-4000-8000-000000000004/a1000000-0000-4000-8000-000000000030.pdf?maud=app&mexp=1999999999&msig=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
            uploadStatus: 'UPLOADED',
            createdAt: new Date().toISOString(),
          },
        ],
      },
    };

    const result = await processClientAction(db, action, adminUser);
    expect(result.ok).toBe(true);
    expect(db.certificationRequirements.length).toBe(1);
    const stored = db.certificationRequirements[0];
    expect(stored.catalog_item_id).toBe('senasa-bpa-palta-001');
    expect(stored.institution).toBe('SENASA');
    expect(stored.evidence_attachments[0].localUri).toBeUndefined();
    expect(stored.evidence_attachments[0].uploadStatus).toBe('PENDING');
    expect(stored.evidence_attachments[1].uploadStatus).toBeUndefined();
    expect(stored.evidence_attachments[2].remoteUrl).toBe(
      '/uploads/cert-a1000000-0000-4000-8000-000000000004/a1000000-0000-4000-8000-000000000030.pdf'
    );
    expect(stored.evidence_attachments[2].remoteUrl).not.toContain('msig=');
    expect(stored.evidence_attachments[2].uploadStatus).toBe('UPLOADED');
  });

  it('deduplica por productor, certificacion e item de catalogo sin duplicar requisitos', async () => {
    const firstId = 'a1000000-0000-4000-8000-000000000006';
    const secondId = 'a1000000-0000-4000-8000-000000000007';
    const payload = {
      producerId,
      certificationType: 'SENASA_BPA' as const,
      catalogItemId: 'senasa-bpa-palta-002',
      requirement: 'Plan de implementación de BPA documentado y aprobado',
    };
    const first = await processClientAction(
      db,
      { id: firstId, type: 'CERT_REQUIREMENT_CREATE', payload },
      adminUser
    );
    const second = await processClientAction(
      db,
      { id: secondId, type: 'CERT_REQUIREMENT_CREATE', payload },
      adminUser
    );

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(second.affectedId).toBe(firstId);
    expect(db.certificationRequirements.length).toBe(1);
  });

  it('permite el mismo item de catálogo en evaluaciones de productos diferentes', async () => {
    const basePayload = {
      producerId,
      certificationType: 'SENASA_BPA' as const,
      catalogItemId: 'senasa-bpa-palta-producto-001',
      requirement: 'Plan de implementación de BPA documentado y aprobado',
    };
    const first = await processClientAction(
      db,
      {
        id: 'a1000000-0000-4000-8000-000000000030',
        type: 'CERT_REQUIREMENT_CREATE',
        payload: { ...basePayload, certificationProduct: 'PALTA_HASS' as const },
      },
      adminUser
    );
    const second = await processClientAction(
      db,
      {
        id: 'a1000000-0000-4000-8000-000000000031',
        type: 'CERT_REQUIREMENT_CREATE',
        payload: { ...basePayload, certificationProduct: 'PALTA' as const },
      },
      adminUser
    );

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(db.certificationRequirements.length).toBe(2);
    expect(
      db.certificationRequirements.map((item) => item.certification_product).sort()
    ).toEqual(['PALTA', 'PALTA_HASS']);
  });

  it('CERT_REQUIREMENT_UPDATE sanea localUri y sella completedAt al marcar CUMPLIDO', async () => {
    const requirementId = 'a1000000-0000-4000-8000-000000000008';
    db.certificationRequirements.push({
      id: requirementId,
      producer_id: producerId,
      certification_type: 'GLOBALGAP',
      certification_product: 'PALTA_HASS',
      requirement: 'Registro de aplicaciones fitosanitarias',
      evidence_required: true,
      evidence_attachments: [],
      status: 'PENDIENTE',
      created_at: new Date().toISOString(),
    });

    const attachmentId = 'a1000000-0000-4000-8000-000000000009';
    const result = await processClientAction(
      db,
      {
        id: 'a1000000-0000-4000-8000-00000000000a',
        type: 'CERT_REQUIREMENT_UPDATE',
        payload: {
          id: requirementId,
          changes: {
            status: 'CUMPLIDO',
            evidenceAttachments: [
              {
                id: attachmentId,
                kind: 'REGISTRO',
                fileName: 'aplicaciones.txt',
                mimeType: 'text/plain',
                localUri: 'data:text/plain;base64,cmVnaXN0cm8=',
                uploadStatus: 'PENDING',
                createdAt: new Date().toISOString(),
              },
            ],
          },
        },
      },
      adminUser
    );

    expect(result.ok).toBe(true);
    const stored = db.certificationRequirements.find((item) => item.id === requirementId);
    expect(stored.status).toBe('CUMPLIDO');
    expect(stored.completed_at).toBeTruthy();
    expect(stored.evidence_attachments[0].localUri).toBeUndefined();
  });

  it('permite autoevaluacion del productor propietario pero bloquea requisitos ajenos', async () => {
    const productor: User = {
      id: producerUserId,
      dni: '20000002',
      name: 'Fortunato Quispe',
      role: 'productor',
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    const ownResult = await processClientAction(
      db,
      {
        id: 'a1000000-0000-4000-8000-00000000000b',
        type: 'CERT_REQUIREMENT_CREATE',
        payload: {
          producerId,
          certificationType: 'GLOBALGAP',
          requirement: 'Registro de capacitación del personal',
        },
      },
      productor
    );
    expect(ownResult.ok).toBe(true);

    const foreignResult = await processClientAction(
      db,
      {
        id: 'a1000000-0000-4000-8000-00000000000c',
        type: 'CERT_REQUIREMENT_CREATE',
        payload: {
          producerId: 'a1000000-0000-4000-8000-000000000099',
          certificationType: 'GLOBALGAP',
          requirement: 'Registro ajeno indebido',
        },
      },
      productor
    );
    expect(foreignResult.ok).toBe(false);
    expect(foreignResult.errorCode).toBe('FORBIDDEN');
  });

  it('el productor puede actualizar su requisito pero no eliminar uno de otro productor', async () => {
    const productor: User = {
      id: producerUserId,
      dni: '20000002',
      name: 'Fortunato Quispe',
      role: 'productor',
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    const requirementId = 'a1000000-0000-4000-8000-00000000000d';
    db.certificationRequirements.push({
      id: requirementId,
      producer_id: producerId,
      certification_type: 'GLOBALGAP',
      certification_product: 'PALTA_HASS',
      requirement: 'Registro propio',
      evidence_attachments: [],
      status: 'PENDIENTE',
      created_at: new Date().toISOString(),
    });
    const updateResult = await processClientAction(
      db,
      {
        id: 'a1000000-0000-4000-8000-00000000000e',
        type: 'CERT_REQUIREMENT_UPDATE',
        payload: { id: requirementId, changes: { status: 'EN_PROCESO' } },
      },
      productor
    );
    expect(updateResult.ok).toBe(true);
    expect(db.certificationRequirements.find((item) => item.id === requirementId).status).toBe('EN_PROCESO');

    const foreignRequirementId = 'a1000000-0000-4000-8000-00000000000f';
    db.certificationRequirements.push({
      id: foreignRequirementId,
      producer_id: 'a1000000-0000-4000-8000-000000000099',
      certification_type: 'GLOBALGAP',
      certification_product: 'PALTA_HASS',
      requirement: 'Registro ajeno',
      evidence_attachments: [],
      status: 'PENDIENTE',
      created_at: new Date().toISOString(),
    });
    const deleteResult = await processClientAction(
      db,
      {
        id: 'a1000000-0000-4000-8000-000000000010',
        type: 'CERT_REQUIREMENT_DELETE',
        payload: { id: foreignRequirementId },
      },
      productor
    );
    expect(deleteResult.ok).toBe(false);
    expect(deleteResult.errorCode).toBe('FORBIDDEN');
  });

  it('sube un PDF multipart al endpoint dedicado y materializa remoteUrl en JSONB', async () => {
    const requirementId = 'a1000000-0000-4000-8000-000000000010';
    const attachmentId = 'a1000000-0000-4000-8000-000000000011';
    db.certificationRequirements.push({
      id: requirementId,
      producer_id: producerId,
      certification_type: 'SENASA_BPA',
      certification_product: 'PALTA_HASS',
      requirement: 'Croquis del predio',
      evidence_required: true,
      evidence_attachments: [
        {
          id: attachmentId,
          kind: 'DOCUMENTO',
          fileName: 'croquis.pdf',
          mimeType: 'application/pdf',
          uploadStatus: 'PENDING',
          createdAt: new Date().toISOString(),
        },
      ],
      status: 'PENDIENTE',
      created_at: new Date().toISOString(),
    });

    const formData = new FormData();
    formData.append(
      'file',
      new Blob([new Uint8Array([37, 80, 68, 70, 45, 49, 46, 52])], { type: 'application/pdf' }),
      'croquis.pdf'
    );

    const response = await app.request(`/api/upload/certification/${requirementId}/${attachmentId}`, {
      method: 'POST',
      headers: { 'X-AGRO-Token': token },
      body: formData,
    });

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.ok).toBe(true);
    const canonicalUrl = `/uploads/cert-${requirementId}/${attachmentId}.pdf`;
    expectSignedMediaUrl(body.remoteUrl, canonicalUrl, 'app');

    const stored = db.certificationRequirements.find((item) => item.id === requirementId);
    expect(stored.evidence_attachments[0].remoteUrl).toBe(canonicalUrl);
    expect(stored.evidence_attachments[0].uploadStatus).toBe('UPLOADED');

    const written = await fs.readFile(
      path.join(UPLOADS_BASE_DIR, `cert-${requirementId}`, `${attachmentId}.pdf`)
    );
    expect(written.subarray(0, 4).toString()).toBe('%PDF');

    const unsignedRes = await app.request(canonicalUrl);
    expect(unsignedRes.status).toBe(404);

    const publicSignedUrl = await signLocalMediaUrl(canonicalUrl, 'public');
    const publicAudienceRes = await app.request(publicSignedUrl!);
    expect(publicAudienceRes.status).toBe(404);

    const appRes = await app.request(body.remoteUrl);
    expect(appRes.status).toBe(200);
    expect(appRes.headers.get('Content-Type')).toBe('application/pdf');
    expect(appRes.headers.get('Cache-Control')).toBe('private, max-age=3600');
  });

  it('la subida repetida del mismo adjunto responde idempotentemente con la URL existente', async () => {
    const requirementId = 'a1000000-0000-4000-8000-000000000010';
    const attachmentId = 'a1000000-0000-4000-8000-000000000012';
    const existingUrl = `/uploads/cert-${requirementId}/${attachmentId}.pdf`;
    db.certificationRequirements.push({
      id: requirementId,
      producer_id: producerId,
      certification_type: 'SENASA_BPA',
      evidence_attachments: [
        {
          id: attachmentId,
          kind: 'DOCUMENTO',
          fileName: 'croquis.pdf',
          mimeType: 'application/pdf',
          uploadStatus: 'UPLOADED',
          remoteUrl: existingUrl,
          createdAt: new Date().toISOString(),
        },
      ],
      status: 'PENDIENTE',
    });

    const formData = new FormData();
    formData.append('file', new Blob(['duplicate'], { type: 'application/pdf' }), 'croquis.pdf');
    const response = await app.request(`/api/upload/certification/${requirementId}/${attachmentId}`, {
      method: 'POST',
      headers: { 'X-AGRO-Token': token },
      body: formData,
    });
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.alreadyUploaded).toBe(true);
    expectSignedMediaUrl(body.remoteUrl, existingUrl, 'app');
  });

  it('rechaza MIME peligroso o no soportado para evidencias de certificación', async () => {
    const requirementId = 'a1000000-0000-4000-8000-000000000010';
    const attachmentId = 'a1000000-0000-4000-8000-000000000013';
    db.certificationRequirements.push({
      id: requirementId,
      producer_id: producerId,
      certification_type: 'SENASA_BPA',
      evidence_attachments: [
        {
          id: attachmentId,
          kind: 'DOCUMENTO',
          fileName: 'script.exe',
          mimeType: 'application/x-msdownload',
          uploadStatus: 'PENDING',
          createdAt: new Date().toISOString(),
        },
      ],
      status: 'PENDIENTE',
    });

    const formData = new FormData();
    formData.append('file', new Blob(['MZ'], { type: 'application/x-msdownload' }), 'script.exe');
    const response = await app.request(`/api/upload/certification/${requirementId}/${attachmentId}`, {
      method: 'POST',
      headers: { 'X-AGRO-Token': token },
      body: formData,
    });
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toContain('Tipo de archivo no permitido');
  });

  it('rechaza un ejecutable renombrado como PDF por firma binaria inválida', async () => {
    const requirementId = 'a1000000-0000-4000-8000-000000000010';
    const attachmentId = 'a1000000-0000-4000-8000-000000000014';
    db.certificationRequirements.push({
      id: requirementId,
      producer_id: producerId,
      certification_type: 'SENASA_BPA',
      evidence_attachments: [
        {
          id: attachmentId,
          kind: 'DOCUMENTO',
          fileName: 'documento.pdf',
          mimeType: 'application/pdf',
          uploadStatus: 'PENDING',
          createdAt: new Date().toISOString(),
        },
      ],
      status: 'PENDIENTE',
    });

    const formData = new FormData();
    formData.append('file', new Blob(['MZexecutable'], { type: 'application/pdf' }), 'documento.pdf');
    const response = await app.request(`/api/upload/certification/${requirementId}/${attachmentId}`, {
      method: 'POST',
      headers: { 'X-AGRO-Token': token },
      body: formData,
    });
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toContain('no coincide con el tipo');

    const stored = db.certificationRequirements.find((item) => item.id === requirementId);
    expect(stored.evidence_attachments[0].uploadStatus).toBe('PENDING');
  });
});
