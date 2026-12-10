// expo/tests/laborControlMarketAccess.test.ts
// Pruebas Unitarias Completas: Programación y Control de Labores (Retrasos, Repeticiones,
// Correcciones), Acceso a Mercados (Certificaciones, Compradores, Atribución QR) y
// Escritor XLSX de Reportes - Cobertura de contratos, reducer optimista y validación Zod

import { describe, expect, it } from 'bun:test';
import {
  applyOutbox,
  computeScheduleDelayDays,
  getScheduleControlState,
  getTodayLimaKey,
  LaborScheduleCreatePayloadSchema,
  LaborScheduleUpdateChangesSchema,
  CertificationRequirementCreatePayloadSchema,
  CertificationRequirementUpdateChangesSchema,
  BuyerContactCreatePayloadSchema,
  BuyerContactUpdateChangesSchema,
  ClientActionSchema,
  buildXlsxFile,
  computeCertificationCompliance,
  getCertificationCatalog,
  type CertificationRequirement,
  type ClientAction,
  type LaborSchedule,
  type Snapshot,
  type User,
} from '../../packages/contracts/src';

// -------------------------------------------------------------
// Fixtures compartidos
// -------------------------------------------------------------
const producerUserId = 'bbbb0000-0000-4000-8000-000000000002';
const producer1Id = '11110000-0000-4000-8000-000000000001';
const lot1Id = '44440000-0000-4000-8000-000000000001';

const mockUser: User = {
  id: producerUserId,
  dni: '20000002',
  name: 'Don Fortunato Quispe',
  role: 'productor',
  isActive: true,
  createdAt: new Date().toISOString(),
};

function buildSnapshot(): Snapshot {
  return {
    serverTimeISO: new Date().toISOString(),
    todayKey: getTodayLimaKey(),
    me: mockUser,
    producers: [],
    parcels: [],
    lots: [
      {
        id: lot1Id,
        parcelId: '33330000-0000-4000-8000-000000000001',
        producerId: producer1Id,
        code: 'LOTE-AND-001',
        variety: 'HASS',
        rootstock: 'Topa Topa',
        treeCount: 150,
        yearPlanted: 2020,
        areaM2: 5000,
        qrToken: '55550000-0000-4000-8000-000000000001',
        isPublicTraceActive: true,
        status: 'ACTIVO',
        createdAt: new Date().toISOString(),
      },
    ],
    activities: [],
    evidences: [],
    schedules: [],
    certificationRequirements: [],
    buyerContacts: [],
    config: {
      minDryMatterHass: 21.5,
      publicTraceUrlBase: 'https://agronex.pe/trace/',
      spssExportVersion: '28.0',
    },
  };
}

function scheduleAction(id: string, overrides: Record<string, unknown> = {}): ClientAction {
  return {
    id,
    type: 'SCHEDULE_CREATE',
    payload: {
      lotId: lot1Id,
      activityType: 'RIEGO',
      plannedDate: '2026-06-15',
      responsibleName: 'Fortunato Quispe',
      ...overrides,
    },
  } as ClientAction;
}

// -------------------------------------------------------------
// 1. Reducer Optimista applyOutbox: Programación de Labores
// -------------------------------------------------------------
describe('Reducer Optimista applyOutbox: Programación y Control de Labores', () => {
  it('SCHEDULE_CREATE proyecta la programación con estado PENDIENTE de forma instantánea', () => {
    const snapshot = buildSnapshot();
    const action = scheduleAction('aaaa0000-0000-4000-8000-0000000000aa');
    const view = applyOutbox(snapshot, [action], mockUser);

    expect(view.schedules?.length).toBe(1);
    const sch = view.schedules![0];
    expect(sch.status).toBe('PENDIENTE');
    expect(sch.id).toBe('aaaa0000-0000-4000-8000-0000000000aa');
    expect(sch.plannedDate).toBe('2026-06-15');
    expect(sch.activityType).toBe('RIEGO');
    expect(sch.responsibleName).toBe('Fortunato Quispe');
  });

  it('SCHEDULE_CREATE resuelve el producerId desde el lote cuando no viene en el payload', () => {
    const snapshot = buildSnapshot();
    const action = scheduleAction('aaaa0000-0000-4000-8000-0000000000ab');
    const view = applyOutbox(snapshot, [action], mockUser);
    expect(view.schedules![0].producerId).toBe(producer1Id);
  });

  it('SCHEDULE_CREATE con reprogrammedFromId cancela la programación original retrasada en la vista', () => {
    const snapshot = buildSnapshot();
    const original: ClientAction = scheduleAction('aaaa0000-0000-4000-8000-0000000000ac');
    const reprogrammed: ClientAction = scheduleAction('aaaa0000-0000-4000-8000-0000000000ad', {
      plannedDate: '2026-06-22',
      reprogrammedFromId: 'aaaa0000-0000-4000-8000-0000000000ac',
    });
    const view = applyOutbox(snapshot, [original, reprogrammed], mockUser);

    expect(view.schedules?.length).toBe(2);
    const orig = view.schedules!.find((s) => s.id === 'aaaa0000-0000-4000-8000-0000000000ac');
    const repro = view.schedules!.find((s) => s.id === 'aaaa0000-0000-4000-8000-0000000000ad');
    expect(orig?.status).toBe('CANCELADA');
    expect(orig?.cancelReason).toBe('Reprogramada por retraso');
    expect(repro?.status).toBe('PENDIENTE');
    expect(repro?.reprogrammedFromId).toBe('aaaa0000-0000-4000-8000-0000000000ac');
  });

  it('SCHEDULE_CREATE con reprogramación al día registra ajuste de planificación y no retraso', () => {
    const futureDate = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    const snapshot = buildSnapshot();
    const original: ClientAction = scheduleAction('aaaa0000-0000-4000-8000-0000000000ac', {
      plannedDate: futureDate,
    });
    const reprogrammed: ClientAction = scheduleAction('aaaa0000-0000-4000-8000-0000000000ad', {
      plannedDate: futureDate,
      reprogrammedFromId: 'aaaa0000-0000-4000-8000-0000000000ac',
    });
    const view = applyOutbox(snapshot, [original, reprogrammed], mockUser);

    const orig = view.schedules!.find((s) => s.id === 'aaaa0000-0000-4000-8000-0000000000ac');
    expect(orig?.status).toBe('CANCELADA');
    expect(orig?.cancelReason).toBe('Reprogramada por ajuste de planificación');
  });

  it('SCHEDULE_UPDATE fusiona cambios y actualiza updatedAt', () => {
    const snapshot = buildSnapshot();
    const create = scheduleAction('aaaa0000-0000-4000-8000-0000000000ae');
    const update: ClientAction = {
      id: 'aaaa0000-0000-4000-8000-0000000000af',
      type: 'SCHEDULE_UPDATE',
      payload: {
        id: 'aaaa0000-0000-4000-8000-0000000000ae',
        changes: { status: 'CANCELADA', cancelReason: 'Lluvias intensas en el sector' },
      },
    };
    const view = applyOutbox(snapshot, [create, update], mockUser);
    const sch = view.schedules!.find((s) => s.id === 'aaaa0000-0000-4000-8000-0000000000ae');
    expect(sch?.status).toBe('CANCELADA');
    expect(sch?.cancelReason).toBe('Lluvias intensas en el sector');
    expect(sch?.updatedAt).toBeDefined();
  });

  it('SCHEDULE_UPDATE con solo plannedDate mantiene el estado PENDIENTE', () => {
    const snapshot = buildSnapshot();
    const create = scheduleAction('aaaa0000-0000-4000-8000-0000000000b0');
    const cancel: ClientAction = {
      id: 'aaaa0000-0000-4000-8000-0000000000b1',
      type: 'SCHEDULE_UPDATE',
      payload: {
        id: 'aaaa0000-0000-4000-8000-0000000000b0',
        changes: { status: 'CANCELADA', cancelReason: 'Motivo válido de cancelación' },
      },
    };
    const reschedule: ClientAction = {
      id: 'aaaa0000-0000-4000-8000-0000000000b2',
      type: 'SCHEDULE_UPDATE',
      payload: {
        id: 'aaaa0000-0000-4000-8000-0000000000b0',
        changes: { plannedDate: '2026-07-01' },
      },
    };
    const view = applyOutbox(snapshot, [create, cancel, reschedule], mockUser);
    const sch = view.schedules!.find((s) => s.id === 'aaaa0000-0000-4000-8000-0000000000b0');
    expect(sch?.status).toBe('PENDIENTE');
    expect(sch?.plannedDate).toBe('2026-07-01');
  });

  it('SCHEDULE_DELETE retira la programación de la vista optimista', () => {
    const snapshot = buildSnapshot();
    const create = scheduleAction('aaaa0000-0000-4000-8000-0000000000b3');
    const del: ClientAction = {
      id: 'aaaa0000-0000-4000-8000-0000000000b4',
      type: 'SCHEDULE_DELETE',
      payload: { id: 'aaaa0000-0000-4000-8000-0000000000b3' },
    };
    const view = applyOutbox(snapshot, [create, del], mockUser);
    expect(view.schedules?.length).toBe(0);
  });

  it('la proyección no muta el snapshot original (inmutabilidad estricta)', () => {
    const snapshot = buildSnapshot();
    const action = scheduleAction('aaaa0000-0000-4000-8000-0000000000b5');
    applyOutbox(snapshot, [action], mockUser);
    expect(snapshot.schedules?.length).toBe(0);
  });

  it('repetitionOfScheduleId se preserva para control de repeticiones', () => {
    const snapshot = buildSnapshot();
    const action = scheduleAction('aaaa0000-0000-4000-8000-0000000000b6', {
      repetitionOfScheduleId: 'aaaa0000-0000-4000-8000-000000000099',
    });
    const view = applyOutbox(snapshot, [action], mockUser);
    expect(view.schedules![0].repetitionOfScheduleId).toBe('aaaa0000-0000-4000-8000-000000000099');
  });
});

// -------------------------------------------------------------
// 2. Reducer Optimista: Certificaciones de Acceso a Mercados
// -------------------------------------------------------------
describe('Reducer Optimista applyOutbox: Requisitos de Certificación', () => {
  const certCreate = (id: string, overrides: Record<string, unknown> = {}): ClientAction =>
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

  it('CERT_REQUIREMENT_CREATE proyecta el requisito con estado PENDIENTE por defecto', () => {
    const snapshot = buildSnapshot();
    const view = applyOutbox(snapshot, [certCreate('cccc0000-0000-4000-8000-0000000000a1')], mockUser);
    expect(view.certificationRequirements?.length).toBe(1);
    const req = view.certificationRequirements![0];
    expect(req.status).toBe('PENDIENTE');
    expect(req.certificationType).toBe('GLOBALGAP');
    expect(req.producerId).toBe(producer1Id);
  });

  it('CERT_REQUIREMENT_UPDATE a CUMPLIDO sella completedAt automáticamente', () => {
    const snapshot = buildSnapshot();
    const update: ClientAction = {
      id: 'cccc0000-0000-4000-8000-0000000000a3',
      type: 'CERT_REQUIREMENT_UPDATE',
      payload: {
        id: 'cccc0000-0000-4000-8000-0000000000a2',
        changes: { status: 'CUMPLIDO' },
      },
    };
    const view = applyOutbox(
      snapshot,
      [certCreate('cccc0000-0000-4000-8000-0000000000a2'), update],
      mockUser
    );
    const req = view.certificationRequirements!.find((r) => r.id === 'cccc0000-0000-4000-8000-0000000000a2');
    expect(req?.status).toBe('CUMPLIDO');
    expect(req?.completedAt).toBeDefined();
  });

  it('CERT_REQUIREMENT_UPDATE fuera de CUMPLIDO limpia completedAt', () => {
    const snapshot = buildSnapshot();
    const toCumplido: ClientAction = {
      id: 'cccc0000-0000-4000-8000-0000000000a5',
      type: 'CERT_REQUIREMENT_UPDATE',
      payload: { id: 'cccc0000-0000-4000-8000-0000000000a4', changes: { status: 'CUMPLIDO' } },
    };
    const reopen: ClientAction = {
      id: 'cccc0000-0000-4000-8000-0000000000a6',
      type: 'CERT_REQUIREMENT_UPDATE',
      payload: { id: 'cccc0000-0000-4000-8000-0000000000a4', changes: { status: 'EN_PROCESO' } },
    };
    const view = applyOutbox(
      snapshot,
      [certCreate('cccc0000-0000-4000-8000-0000000000a4'), toCumplido, reopen],
      mockUser
    );
    const req = view.certificationRequirements!.find((r) => r.id === 'cccc0000-0000-4000-8000-0000000000a4');
    expect(req?.status).toBe('EN_PROCESO');
    expect(req?.completedAt).toBeUndefined();
  });

  it('CERT_REQUIREMENT_DELETE retira el requisito de la vista', () => {
    const snapshot = buildSnapshot();
    const del: ClientAction = {
      id: 'cccc0000-0000-4000-8000-0000000000a8',
      type: 'CERT_REQUIREMENT_DELETE',
      payload: { id: 'cccc0000-0000-4000-8000-0000000000a7' },
    };
    const view = applyOutbox(
      snapshot,
      [certCreate('cccc0000-0000-4000-8000-0000000000a7'), del],
      mockUser
    );
    expect(view.certificationRequirements?.length).toBe(0);
  });

  it('proyecta metadatos de catálogo, institución y evidencias documentales', () => {
    const snapshot = buildSnapshot();
    const evidenceId = 'eeee0000-0000-4000-8000-0000000000aa';
    const view = applyOutbox(
      snapshot,
      [
        certCreate('cccc0000-0000-4000-8000-0000000000a9', {
          certificationType: 'SENASA_BPA',
          certificationProduct: 'PALTA_HASS',
          institution: 'SENASA',
          catalogItemId: 'senasa-bpa-palta-001',
          catalogVersion: '2025.11-senasa-bpa-pro-siag-22',
          requirementCode: 'BPA-01',
          isMandatory: true,
          evidenceRequired: true,
          evidenceAttachments: [
            {
              id: evidenceId,
              kind: 'DOCUMENTO',
              fileName: 'croquis-predio.pdf',
              mimeType: 'application/pdf',
              uploadStatus: 'PENDING',
              createdAt: new Date().toISOString(),
            },
          ],
        }),
      ],
      mockUser
    );
    const req = view.certificationRequirements![0];
    expect(req.catalogItemId).toBe('senasa-bpa-palta-001');
    expect(req.institution).toBe('SENASA');
    expect(req.evidenceAttachments?.[0].id).toBe(evidenceId);
  });

  it('deduplica por producto y permite evaluaciones paralelas de palta Hass y palta genérica', () => {
    const snapshot = buildSnapshot();
    const base = {
      certificationType: 'SENASA_BPA' as const,
      catalogItemId: 'senasa-bpa-palta-producto-001',
      requirement: 'Plan de implementación de BPA documentado',
    };
    const view = applyOutbox(
      snapshot,
      [
        certCreate('cccc0000-0000-4000-8000-0000000000b1', {
          ...base,
          certificationProduct: 'PALTA_HASS',
        }),
        certCreate('cccc0000-0000-4000-8000-0000000000b2', {
          ...base,
          certificationProduct: 'PALTA_HASS',
        }),
        certCreate('cccc0000-0000-4000-8000-0000000000b3', {
          ...base,
          certificationProduct: 'PALTA',
        }),
      ],
      mockUser
    );

    expect(view.certificationRequirements?.length).toBe(2);
    expect(
      view.certificationRequirements?.map((req) => req.certificationProduct).sort()
    ).toEqual(['PALTA', 'PALTA_HASS']);
  });
});

// -------------------------------------------------------------
// Catálogo Inteligente y Cumplimiento de Certificaciones (Issue #16)
// -------------------------------------------------------------
describe('Catálogo inteligente de certificaciones y cálculo de cumplimiento', () => {
  it('devuelve automáticamente requisitos SENASA al seleccionar palta Hass', () => {
    const catalog = getCertificationCatalog('SENASA_BPA', 'PALTA_HASS');
    expect(catalog).toBeDefined();
    expect(catalog?.institution).toBe('SENASA');
    expect(catalog?.items.length).toBeGreaterThanOrEqual(10);
    expect(catalog?.sourceReference).toContain('PRO-SIAG-22');
    expect(catalog?.items.every((item) => item.code.startsWith('BPA-'))).toBe(true);
  });

  it('aplica catálogo base de palta cuando el usuario selecciona otro producto sin catálogo específico', () => {
    const catalog = getCertificationCatalog('GLOBALGAP', 'OTRO');
    expect(catalog).toBeDefined();
    expect(catalog?.product).toBe('PALTA_HASS');
  });

  it('mantiene catálogos diferenciados por institución certificadora', () => {
    const types = ['SENASA_BPA', 'GLOBALGAP', 'ORGANICO', 'FAIRTRADE'] as const;
    for (const type of types) {
      const catalog = getCertificationCatalog(type, 'PALTA_HASS');
      expect(catalog).toBeDefined();
      expect(catalog?.certificationType).toBe(type);
      expect(catalog?.items.length).toBeGreaterThanOrEqual(8);
      expect(catalog?.items.every((item) => item.requirement.length >= 10)).toBe(true);
    }
  });

  it('calcula porcentaje, pendientes y evidencias faltantes sin emitir certificación automática', () => {
    const base: CertificationRequirement = {
      id: 'f0000000-0000-4000-8000-000000000001',
      producerId: producer1Id,
      certificationType: 'SENASA_BPA',
      requirement: 'Requisito documental de prueba',
      status: 'PENDIENTE',
      isMandatory: true,
      evidenceRequired: true,
      createdAt: new Date().toISOString(),
    };
    const requirements: CertificationRequirement[] = [
      {
        ...base,
        status: 'CUMPLIDO',
        completedAt: new Date().toISOString(),
        evidenceAttachments: [
          {
            id: 'f0000000-0000-4000-8000-000000000002',
            kind: 'DOCUMENTO',
            fileName: 'registro.pdf',
            mimeType: 'application/pdf',
            uploadStatus: 'UPLOADED',
            createdAt: new Date().toISOString(),
          },
        ],
      },
      { ...base, id: 'f0000000-0000-4000-8000-000000000003', status: 'EN_PROCESO' },
      { ...base, id: 'f0000000-0000-4000-8000-000000000004', status: 'PENDIENTE' },
      { ...base, id: 'f0000000-0000-4000-8000-000000000005', status: 'NO_APLICA' },
    ];

    const compliance = computeCertificationCompliance(requirements);
    expect(compliance.totalRequirements).toBe(4);
    expect(compliance.applicableRequirements).toBe(3);
    expect(compliance.completedRequirements).toBe(1);
    expect(compliance.compliancePercent).toBe(33);
    expect(compliance.missingRequirementIds).toEqual([
      'f0000000-0000-4000-8000-000000000004',
      'f0000000-0000-4000-8000-000000000003',
    ]);
    expect(compliance.isReadyForOfficialEvaluation).toBe(false);
  });

  it('bloquea preparación oficial si un requisito cumplido carece de evidencia exigida', () => {
    const requirement: CertificationRequirement = {
      id: 'f0000000-0000-4000-8000-000000000006',
      producerId: producer1Id,
      certificationType: 'GLOBALGAP',
      requirement: 'Registro de aplicaciones fitosanitarias',
      status: 'CUMPLIDO',
      isMandatory: true,
      evidenceRequired: true,
      completedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };
    const compliance = computeCertificationCompliance([requirement]);
    expect(compliance.compliancePercent).toBe(100);
    expect(compliance.evidencePendingRequirements).toBe(1);
    expect(compliance.isReadyForOfficialEvaluation).toBe(false);
  });

  it('no cuenta como evidencia una referencia sin archivo ni enlace verificable', () => {
    const requirement: CertificationRequirement = {
      id: 'f0000000-0000-4000-8000-000000000006',
      producerId: producer1Id,
      certificationType: 'GLOBALGAP',
      requirement: 'Registro de aplicaciones fitosanitarias',
      status: 'CUMPLIDO',
      isMandatory: true,
      evidenceRequired: true,
      completedAt: new Date().toISOString(),
      evidenceAttachments: [
        {
          id: 'f0000000-0000-4000-8000-000000000008',
          kind: 'DOCUMENTO',
          fileName: 'referencia sin respaldo',
          createdAt: new Date().toISOString(),
        },
      ],
      createdAt: new Date().toISOString(),
    };
    const compliance = computeCertificationCompliance([requirement]);
    expect(compliance.evidencePendingRequirements).toBe(1);
    expect(compliance.isReadyForOfficialEvaluation).toBe(false);
  });

  it('marca preparación oficial solo cuando todo lo aplicable está cumplido y evidenciado', () => {
    const requirement: CertificationRequirement = {
      id: 'f0000000-0000-4000-8000-000000000007',
      producerId: producer1Id,
      certificationType: 'ORGANICO',
      requirement: 'Registro de insumos orgánicos permitidos',
      status: 'CUMPLIDO',
      isMandatory: true,
      evidenceRequired: true,
      completedAt: new Date().toISOString(),
      evidenceAttachments: [
        {
          id: 'f0000000-0000-4000-8000-000000000008',
          kind: 'REGISTRO',
          fileName: 'registro-insumos.txt',
          mimeType: 'text/plain',
          uploadStatus: 'UPLOADED',
          createdAt: new Date().toISOString(),
        },
      ],
      createdAt: new Date().toISOString(),
    };
    const compliance = computeCertificationCompliance([requirement]);
    expect(compliance.compliancePercent).toBe(100);
    expect(compliance.evidencePendingRequirements).toBe(0);
    expect(compliance.isReadyForOfficialEvaluation).toBe(true);
  });

  it('expone la autoevaluación al productor y al panel administrativo con navegación visible', async () => {
    const producerRoute = await Bun.file('expo/app/(productor)/certifications.tsx').text();
    const producerDashboard = await Bun.file('expo/app/(productor)/index.tsx').text();
    const adminMarket = await Bun.file('expo/app/(admin)/market.tsx').text();
    const sidebar = await Bun.file('expo/src/components/ui/DesktopSidebar.tsx').text();

    expect(producerRoute).toContain('CertificationEvaluationModule');
    expect(producerDashboard).toContain('/(productor)/certifications');
    expect(adminMarket).toContain('CertificationEvaluationModule');
    expect(sidebar).toContain('Certificaciones');
    expect(sidebar).toContain('/(productor)/certifications');
  });

  it('muestra documentos de certificación en la cola offline y limpia adjuntos retirados', async () => {
    const offlineQueue = await Bun.file('expo/app/(productor)/offline-queue.tsx').text();
    const provider = await Bun.file('expo/src/context/AppProvider.tsx').text();

    expect(offlineQueue).toContain('loadCertificationUploadQueue');
    expect(offlineQueue).toContain('Subida de Evidencias y Documentos');
    expect(offlineQueue).toContain('resetCertificationUploadAttempt');
    expect(provider).toContain('dequeueCertificationUpload');
    expect(provider).toContain('activeAttachmentIds');
    expect(provider).toContain("action.type === 'CERT_REQUIREMENT_DELETE'");
    expect(provider).toContain('enqueueAction(user.dni, prepareActionForTransport(action))');
    expect(provider).toContain('reassignCertificationUploadRequirement');
    expect(provider).toContain('initialOutboxIds');
    expect(provider).toContain('hasLateActions');
    expect(provider).toContain('addSnapshotListener');
    expect(provider).toContain('setCachedSnapshot(nextSnapshot)');
  });

  it('usa selector documental nativo y permite adjuntar evidencia antes de marcar cumplimiento', async () => {
    const moduleSource = await Bun.file('expo/src/components/CertificationEvaluationModule.tsx').text();
    const packageJson = JSON.parse(await Bun.file('expo/package.json').text());

    expect(packageJson.dependencies['expo-document-picker']).toBeDefined();
    expect(packageJson.dependencies['expo-file-system']).toBeDefined();
    expect(moduleSource).toContain('expo-document-picker');
    expect(moduleSource).toContain('expo-file-system/legacy');
    expect(moduleSource).toContain('persistNativeEvidenceCopy');
    expect(moduleSource).toContain('certification-evidence/');
    expect(moduleSource).toContain("type: 'CERT_REQUIREMENT_CREATE'");
    expect(moduleSource).toContain('evidenceAttachments: [attachment]');
    expect(moduleSource).toContain('Evidencia sin respaldo');
    expect(moduleSource).toContain('inferEvidenceMimeType');
    expect(moduleSource).not.toContain('Primero marque el requisito');
  });

  it('detecta y aplica actualizaciones normativas versionadas sin perder evidencias', async () => {
    const moduleSource = await Bun.file('expo/src/components/CertificationEvaluationModule.tsx').text();

    expect(moduleSource).toContain('outdatedCatalogRequirements');
    expect(moduleSource).toContain('handleApplyNormativeUpdate');
    expect(moduleSource).toContain('Actualizacion normativa disponible');
    expect(moduleSource).toContain('catalogVersion: catalog.version');
    expect(moduleSource).toContain('requirementCode: item.code');
    expect(moduleSource).toContain('sin perder estados ni evidencias');
    expect(moduleSource).toContain('Catalogo base de palta Hass aplicado como referencia');
    expect(moduleSource).toContain('Faltan por cumplir:');
  });
});

// -------------------------------------------------------------
// 3. Reducer Optimista: Compradores y Atribución QR
// -------------------------------------------------------------
describe('Reducer Optimista applyOutbox: Compradores Contactados y Atribución QR', () => {
  const buyerCreate = (id: string, overrides: Record<string, unknown> = {}): ClientAction =>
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

  it('BUYER_CONTACT_CREATE proyecta el contacto con estado CONTACTADO por defecto', () => {
    const snapshot = buildSnapshot();
    const view = applyOutbox(snapshot, [buyerCreate('dddd0000-0000-4000-8000-0000000000a1')], mockUser);
    expect(view.buyerContacts?.length).toBe(1);
    const buyer = view.buyerContacts![0];
    expect(buyer.status).toBe('CONTACTADO');
    expect(buyer.origin).toBe('QR_PUBLICO');
    expect(buyer.companyName).toBe('Exportadora Andina S.A.C.');
  });

  it('la atribución QR_PUBLICO se preserva íntegra en la proyección optimista', () => {
    const snapshot = buildSnapshot();
    const qrBuyer = buyerCreate('dddd0000-0000-4000-8000-0000000000a2');
    const feriaBuyer = buyerCreate('dddd0000-0000-4000-8000-0000000000a3', { origin: 'FERIA' });
    const view = applyOutbox(snapshot, [qrBuyer, feriaBuyer], mockUser);
    const qrCount = view.buyerContacts!.filter((b) => b.origin === 'QR_PUBLICO').length;
    expect(qrCount).toBe(1);
  });

  it('BUYER_CONTACT_UPDATE avanza el estado del pipeline comercial', () => {
    const snapshot = buildSnapshot();
    const advance: ClientAction = {
      id: 'dddd0000-0000-4000-8000-0000000000a5',
      type: 'BUYER_CONTACT_UPDATE',
      payload: {
        id: 'dddd0000-0000-4000-8000-0000000000a4',
        changes: { status: 'NEGOCIACION' },
      },
    };
    const view = applyOutbox(
      snapshot,
      [buyerCreate('dddd0000-0000-4000-8000-0000000000a4'), advance],
      mockUser
    );
    const buyer = view.buyerContacts!.find((b) => b.id === 'dddd0000-0000-4000-8000-0000000000a4');
    expect(buyer?.status).toBe('NEGOCIACION');
    expect(buyer?.updatedAt).toBeDefined();
  });

  it('BUYER_CONTACT_DELETE retira el contacto de la vista', () => {
    const snapshot = buildSnapshot();
    const del: ClientAction = {
      id: 'dddd0000-0000-4000-8000-0000000000a7',
      type: 'BUYER_CONTACT_DELETE',
      payload: { id: 'dddd0000-0000-4000-8000-0000000000a6' },
    };
    const view = applyOutbox(
      snapshot,
      [buyerCreate('dddd0000-0000-4000-8000-0000000000a6'), del],
      mockUser
    );
    expect(view.buyerContacts?.length).toBe(0);
  });
});

// -------------------------------------------------------------
// 4. Lógica de Dominio: Retrasos y Estados de Control
// -------------------------------------------------------------
describe('Lógica de Dominio: computeScheduleDelayDays y getScheduleControlState', () => {
  const base: LaborSchedule = {
    id: 'eeee0000-0000-4000-8000-000000000001',
    lotId: lot1Id,
    producerId: producer1Id,
    activityType: 'RIEGO',
    plannedDate: '2026-06-10',
    status: 'PENDIENTE',
    createdAt: new Date().toISOString(),
  };

  it('una programación pendiente vencida acumula días de retraso exactos', () => {
    const days = computeScheduleDelayDays(base, '2026-06-13');
    expect(days).toBe(3);
  });

  it('una programación pendiente dentro de plazo no acumula retraso', () => {
    expect(computeScheduleDelayDays(base, '2026-06-10')).toBe(0);
    expect(computeScheduleDelayDays(base, '2026-06-09')).toBe(0);
  });

  it('una ejecución tardía mide el retraso contra la fecha real de ejecución', () => {
    const exec: LaborSchedule = {
      ...base,
      status: 'EJECUTADA',
      executedDate: '2026-06-12',
    };
    expect(computeScheduleDelayDays(exec, '2026-06-20')).toBe(2);
  });

  it('una ejecución a tiempo no registra retraso aunque hoy sea posterior', () => {
    const exec: LaborSchedule = {
      ...base,
      status: 'EJECUTADA',
      executedDate: '2026-06-10',
    };
    expect(computeScheduleDelayDays(exec, '2026-06-30')).toBe(0);
  });

  it('una cancelada nunca acumula retraso operativo', () => {
    const cancel: LaborSchedule = { ...base, status: 'CANCELADA' };
    expect(computeScheduleDelayDays(cancel, '2026-06-30')).toBe(0);
  });

  it('getScheduleControlState clasifica AL_DIA para pendientes dentro de plazo', () => {
    expect(getScheduleControlState(base, '2026-06-09')).toBe('AL_DIA');
  });

  it('getScheduleControlState clasifica RETRASADA para pendientes vencidas', () => {
    expect(getScheduleControlState(base, '2026-06-11')).toBe('RETRASADA');
  });

  it('getScheduleControlState distingue ejecución a tiempo vs con retraso', () => {
    const onTime: LaborSchedule = { ...base, status: 'EJECUTADA', executedDate: '2026-06-10' };
    const late: LaborSchedule = { ...base, status: 'EJECUTADA', executedDate: '2026-06-15' };
    expect(getScheduleControlState(onTime, '2026-06-20')).toBe('EJECUTADA_A_TIEMPO');
    expect(getScheduleControlState(late, '2026-06-20')).toBe('EJECUTADA_CON_RETRASO');
  });

  it('getScheduleControlState clasifica CANCELADA con prioridad sobre fechas', () => {
    const cancel: LaborSchedule = { ...base, status: 'CANCELADA' };
    expect(getScheduleControlState(cancel, '2026-06-30')).toBe('CANCELADA');
  });
});

// -------------------------------------------------------------
// 5. Validación Zod: Payloads de Creación y Actualización
// -------------------------------------------------------------
describe('Validación Zod: Esquemas de Programación de Labores', () => {
  it('acepta un payload válido completo de SCHEDULE_CREATE', () => {
    const result = LaborScheduleCreatePayloadSchema.safeParse({
      lotId: lot1Id,
      activityType: 'FERTILIZACION',
      plannedDate: '2026-06-15',
      responsibleName: 'Fortunato Quispe',
      notes: 'Aplicar sulfato de potasio',
    });
    expect(result.success).toBe(true);
  });

  it('rechaza lotId que no sea UUID válido', () => {
    const result = LaborScheduleCreatePayloadSchema.safeParse({
      lotId: 'lote-no-uuid',
      activityType: 'RIEGO',
      plannedDate: '2026-06-15',
    });
    expect(result.success).toBe(false);
  });

  it('rechaza fecha programada con formato incorrecto', () => {
    const result = LaborScheduleCreatePayloadSchema.safeParse({
      lotId: lot1Id,
      activityType: 'RIEGO',
      plannedDate: '15/06/2026',
    });
    expect(result.success).toBe(false);
  });

  it('permite fecha programada futura porque es planificación (no RN-02)', () => {
    const result = LaborScheduleCreatePayloadSchema.safeParse({
      lotId: lot1Id,
      activityType: 'PODA',
      plannedDate: '2099-12-31',
    });
    expect(result.success).toBe(true);
  });

  it('rechaza motivo de cancelación menor a 5 caracteres en actualización', () => {
    const result = LaborScheduleUpdateChangesSchema.safeParse({
      status: 'CANCELADA',
      cancelReason: 'abc',
    });
    expect(result.success).toBe(false);
  });

  it('el esquema de actualización es estricto y rechaza claves desconocidas', () => {
    const result = LaborScheduleUpdateChangesSchema.safeParse({
      status: 'PENDIENTE',
      claveInyectada: 'maliciosa',
    });
    expect(result.success).toBe(false);
  });
});

describe('Validación Zod: Esquemas de Certificación y Compradores', () => {
  it('acepta requisito de certificación válido con tipo GLOBALGAP', () => {
    const result = CertificationRequirementCreatePayloadSchema.safeParse({
      producerId: producer1Id,
      certificationType: 'GLOBALGAP',
      requirement: 'Registro de aplicaciones LMR',
    });
    expect(result.success).toBe(true);
  });

  it('rechaza tipo de certificación fuera del catálogo oficial', () => {
    const result = CertificationRequirementCreatePayloadSchema.safeParse({
      producerId: producer1Id,
      certificationType: 'CERTIFICACION_INVENTADA',
      requirement: 'Requisito válido de prueba',
    });
    expect(result.success).toBe(false);
  });

  it('rechaza requisito con descripción menor a 3 caracteres', () => {
    const result = CertificationRequirementCreatePayloadSchema.safeParse({
      producerId: producer1Id,
      certificationType: 'ORGANICO',
      requirement: 'ab',
    });
    expect(result.success).toBe(false);
  });

  it('el esquema de actualización de certificación es estricto', () => {
    const result = CertificationRequirementUpdateChangesSchema.safeParse({
      status: 'CUMPLIDO',
      campoExtra: 123,
    });
    expect(result.success).toBe(false);
  });

  it('acepta comprador válido con atribución QR_PUBLICO', () => {
    const result = BuyerContactCreatePayloadSchema.safeParse({
      producerId: producer1Id,
      companyName: 'Exportadora Andina S.A.C.',
      origin: 'QR_PUBLICO',
      contactDate: '2026-06-10',
      email: 'compras@exportadora.pe',
    });
    expect(result.success).toBe(true);
  });

  it('rechaza correo electrónico malformado del comprador', () => {
    const result = BuyerContactCreatePayloadSchema.safeParse({
      producerId: producer1Id,
      companyName: 'Exportadora Andina',
      origin: 'FERIA',
      contactDate: '2026-06-10',
      email: 'correo-sin-arroba',
    });
    expect(result.success).toBe(false);
  });

  it('rechaza origen de oportunidad fuera del catálogo de atribución', () => {
    const result = BuyerContactCreatePayloadSchema.safeParse({
      producerId: producer1Id,
      companyName: 'Exportadora Andina',
      origin: 'ORIGEN_INVENTADO',
      contactDate: '2026-06-10',
    });
    expect(result.success).toBe(false);
  });

  it('el pipeline de estados del comprador cubre las 6 etapas oficiales', () => {
    for (const status of ['CONTACTADO', 'INTERESADO', 'NEGOCIACION', 'OPORTUNIDAD', 'CERRADO', 'DESCARTADO']) {
      const result = BuyerContactUpdateChangesSchema.safeParse({ status });
      expect(result.success).toBe(true);
    }
  });

  it('rechaza estado de pipeline inexistente', () => {
    const result = BuyerContactUpdateChangesSchema.safeParse({ status: 'EN_ESPERA' });
    expect(result.success).toBe(false);
  });
});

// -------------------------------------------------------------
// 6. Validación Zod: Envelope ClientAction para Sincronización
// -------------------------------------------------------------
describe('Validación Zod: ClientActionSchema para las Nuevas Acciones de Sync', () => {
  const uuid = 'aaaa0000-0000-4000-8000-0000000000aa';

  it('parsea SCHEDULE_CREATE como acción válida del canal único POST /api/sync', () => {
    const result = ClientActionSchema.safeParse({
      id: uuid,
      type: 'SCHEDULE_CREATE',
      payload: {
        lotId: lot1Id,
        activityType: 'SANIDAD',
        plannedDate: '2026-06-15',
      },
    });
    expect(result.success).toBe(true);
  });

  it('parsea SCHEDULE_UPDATE con changes de validación diferida al backend', () => {
    const result = ClientActionSchema.safeParse({
      id: uuid,
      type: 'SCHEDULE_UPDATE',
      payload: { id: uuid, changes: { status: 'CANCELADA', cancelReason: 'Motivo válido' } },
    });
    expect(result.success).toBe(true);
  });

  it('parsea SCHEDULE_DELETE, CERT_REQUIREMENT_DELETE y BUYER_CONTACT_DELETE', () => {
    for (const type of ['SCHEDULE_DELETE', 'CERT_REQUIREMENT_DELETE', 'BUYER_CONTACT_DELETE']) {
      const result = ClientActionSchema.safeParse({
        id: uuid,
        type,
        payload: { id: uuid },
      });
      expect(result.success).toBe(true);
    }
  });

  it('parsea CERT_REQUIREMENT_CREATE con payload estricto validado en envelope', () => {
    const result = ClientActionSchema.safeParse({
      id: uuid,
      type: 'CERT_REQUIREMENT_CREATE',
      payload: {
        producerId: producer1Id,
        certificationType: 'SENASA_BPA',
        requirement: 'Implementación de buenas prácticas agrícolas documentadas',
      },
    });
    expect(result.success).toBe(true);
  });

  it('rechaza CERT_REQUIREMENT_CREATE con requirement inválido en el envelope', () => {
    const result = ClientActionSchema.safeParse({
      id: uuid,
      type: 'CERT_REQUIREMENT_CREATE',
      payload: {
        producerId: producer1Id,
        certificationType: 'SENASA_BPA',
        requirement: 'ab',
      },
    });
    expect(result.success).toBe(false);
  });

  it('parsea BUYER_CONTACT_CREATE validando atribución QR en el envelope', () => {
    const result = ClientActionSchema.safeParse({
      id: uuid,
      type: 'BUYER_CONTACT_CREATE',
      payload: {
        producerId: producer1Id,
        companyName: 'Comercial Frutícola del Sur',
        origin: 'QR_PUBLICO',
        contactDate: '2026-06-10',
      },
    });
    expect(result.success).toBe(true);
  });

  it('parsea CERT_REQUIREMENT_UPDATE y BUYER_CONTACT_UPDATE con changes flexibles', () => {
    for (const type of ['CERT_REQUIREMENT_UPDATE', 'BUYER_CONTACT_UPDATE']) {
      const result = ClientActionSchema.safeParse({
        id: uuid,
        type,
        payload: { id: uuid, changes: { status: 'CUMPLIDO' } },
      });
      expect(result.success).toBe(true);
    }
  });

  it('rechaza acciones con id que no sea UUID para preservar idempotencia', () => {
    const result = ClientActionSchema.safeParse({
      id: 'no-es-uuid',
      type: 'SCHEDULE_DELETE',
      payload: { id: uuid },
    });
    expect(result.success).toBe(false);
  });
});

// -------------------------------------------------------------
// 7. Escritor XLSX de Reportes (buildXlsxFile)
// -------------------------------------------------------------
describe('Escritor XLSX de Reportes: buildXlsxFile', () => {
  const decode = (bytes: Uint8Array) => new TextDecoder('utf-8').decode(bytes);

  it('genera un archivo ZIP válido con firma PK de cabecera local', () => {
    const bytes = buildXlsxFile([{ name: 'Productores', rows: [['DNI', 'Nombre'], ['20000002', 'Fortunato']] }]);
    // Firma ZIP local file header: 0x50 0x4B 0x03 0x04
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);
    expect(bytes[2]).toBe(0x03);
    expect(bytes[3]).toBe(0x04);
  });

  it('incluye las partes obligatorias del paquete OOXML', () => {
    const bytes = buildXlsxFile([{ name: 'Labores', rows: [['Fecha'], ['2026-06-10']] }]);
    const text = decode(bytes);
    expect(text).toContain('[Content_Types].xml');
    expect(text).toContain('xl/workbook.xml');
    expect(text).toContain('xl/worksheets/sheet1.xml');
  });

  it('genera una entrada de hoja por cada sheet declarada con su nombre visible', () => {
    const bytes = buildXlsxFile([
      { name: 'Productores', rows: [['A']] },
      { name: 'Parcelas', rows: [['B']] },
      { name: 'Pretest-Postest', rows: [['C']] },
    ]);
    const text = decode(bytes);
    expect(text).toContain('xl/worksheets/sheet1.xml');
    expect(text).toContain('xl/worksheets/sheet2.xml');
    expect(text).toContain('xl/worksheets/sheet3.xml');
    expect(text).toContain('Productores');
    expect(text).toContain('Parcelas');
    expect(text).toContain('Pretest-Postest');
  });

  it('escapa correctamente entidades XML en valores de celda (inocuidad OOXML)', () => {
    const bytes = buildXlsxFile([
      { name: 'Labores', rows: [['Nota'], ['Dosis < 2kg & "carencia" > 7d']] },
    ]);
    const text = decode(bytes);
    expect(text).toContain('&lt; 2kg &amp;');
    expect(text).not.toContain('Dosis < 2kg');
  });

  it('maneja valores nulos e indefinidos como celdas vacías sin romper el XML', () => {
    const bytes = buildXlsxFile([
      { name: 'Compradores', rows: [['Empresa', 'País'], ['Exportadora', null]] },
    ]);
    expect(bytes.length).toBeGreaterThan(0);
    const text = decode(bytes);
    expect(text).toContain('Exportadora');
  });

  it('preserva números como celdas numéricas para análisis en Excel y SPSS', () => {
    const bytes = buildXlsxFile([
      { name: 'Matriz', rows: [['VI Pretest', 'VI Postest'], [42.5, 58.3]] },
    ]);
    const text = decode(bytes);
    expect(text).toContain('42.5');
    expect(text).toContain('58.3');
  });

  it('soporta caracteres Unicode del español andino (tildes, eñes) en UTF-8', () => {
    const bytes = buildXlsxFile([
      { name: 'Padrón', rows: [['Comunidad'], ['Huancas - Andarapa, Apurímac']] },
    ]);
    const text = decode(bytes);
    expect(text).toContain('Apurímac');
  });

  it('lanza error controlado cuando no se declara ninguna hoja', () => {
    expect(() => buildXlsxFile([])).toThrow();
  });

  // -----------------------------------------------------------
  // Utilidades de validación profunda del paquete OOXML.
  // Estas pruebas existen porque el typo `standalone="yes?>` en
  // _rels/.rels corrompía el archivo para Excel aunque el ZIP
  // era válido y las cadenas estaban presentes (regresión real).
  // -----------------------------------------------------------
  const readZipEntries = (bytes: Uint8Array): Map<string, string> => {
    const entries = new Map<string, string>();
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let pos = 0;
    while (pos + 4 <= bytes.length) {
      const sig = view.getUint32(pos, true);
      if (sig !== 0x04034b50) break; // fin de entradas locales
      const compSize = view.getUint32(pos + 18, true);
      const nameLen = view.getUint16(pos + 26, true);
      const extraLen = view.getUint16(pos + 28, true);
      const name = new TextDecoder().decode(bytes.slice(pos + 30, pos + 30 + nameLen));
      const dataStart = pos + 30 + nameLen + extraLen;
      entries.set(name, new TextDecoder().decode(bytes.slice(dataStart, dataStart + compSize)));
      pos = dataStart + compSize;
    }
    return entries;
  };

  const validateWellFormedXml = (xml: string): string[] => {
    const problems: string[] = [];
    if (!xml.startsWith('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>')) {
      problems.push('declaración XML ausente o malformada');
    }
    const tagRe = /<(\/?)([A-Za-z_][A-Za-z0-9_.:\-]*)((?:\s+[A-Za-z_][A-Za-z0-9_.:\-]*(?:\s*=\s*"[^"]*")?)*)\s*(\/?)>/g;
    const stack: string[] = [];
    let cursor = xml.indexOf('?>') + 2;
    let match: RegExpExecArray | null;
    let lastIndex = cursor;
    tagRe.lastIndex = cursor;
    while ((match = tagRe.exec(xml)) !== null) {
      const between = xml.slice(lastIndex, match.index);
      if (between.includes('<')) {
        problems.push(`carácter < sin escapar cerca de la posición ${match.index}`);
      }
      const [, closing, tagName, , selfClose] = match;
      if (closing === '/') {
        const expected = stack.pop();
        if (expected !== tagName) {
          problems.push(`etiqueta de cierre </${tagName}> no balanceada (esperaba ${expected ?? 'ninguna'})`);
        }
      } else if (selfClose !== '/') {
        stack.push(tagName);
      }
      lastIndex = tagRe.lastIndex;
    }
    if (stack.length > 0) {
      problems.push(`etiquetas sin cerrar: ${stack.join(', ')}`);
    }
    return problems;
  };

  it('toda parte XML del paquete OOXML está bien formada según el estándar (regresión Excel)', () => {
    const bytes = buildXlsxFile([
      { name: 'Productores', rows: [['DNI', 'Nombre'], ['20000002', 'Fortunato Quispe']] },
      { name: 'Matriz', rows: [['VI', 'VD'], [11, 24]] },
    ]);
    const entries = readZipEntries(bytes);

    const requiredParts = [
      '[Content_Types].xml',
      '_rels/.rels',
      'xl/workbook.xml',
      'xl/_rels/workbook.xml.rels',
      'xl/worksheets/sheet1.xml',
      'xl/worksheets/sheet2.xml',
    ];
    for (const part of requiredParts) {
      expect(entries.has(part)).toBe(true);
    }

    for (const [partName, xml] of entries.entries()) {
      const problems = validateWellFormedXml(xml);
      expect(`parte ${partName}: ${problems.join('; ')}`).toBe(`parte ${partName}: `);
    }
  });

  it('la declaración XML raíz de relaciones está completa con comillas balanceadas', () => {
    const bytes = buildXlsxFile([{ name: 'Hoja', rows: [['A']] }]);
    const entries = readZipEntries(bytes);
    const rootRels = entries.get('_rels/.rels') || '';
    expect(rootRels.startsWith('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>')).toBe(true);
    expect(rootRels).toContain('<Relationship');
    expect(rootRels.trim().endsWith('</Relationships>')).toBe(true);
  });

  it('el workbook referencia cada hoja con rId consistente en workbook.xml.rels', () => {
    const bytes = buildXlsxFile([
      { name: 'Uno', rows: [['A']] },
      { name: 'Dos', rows: [['B']] },
      { name: 'Tres', rows: [['C']] },
    ]);
    const entries = readZipEntries(bytes);
    const workbook = entries.get('xl/workbook.xml') || '';
    const rels = entries.get('xl/_rels/workbook.xml.rels') || '';
    for (let i = 1; i <= 3; i++) {
      expect(workbook).toContain(`r:id="rId${i}"`);
      expect(rels).toContain(`Id="rId${i}"`);
      expect(rels).toContain(`Target="worksheets/sheet${i}.xml"`);
    }
  });

  it('el tamaño del archivo crece de forma razonable con reportes de 8 hojas', () => {
    const sheets = Array.from({ length: 8 }, (_, i) => ({
      name: `Hoja${i + 1}`,
      rows: [['Columna1', 'Columna2'], ...Array.from({ length: 20 }, (_, j) => [`valor${j}`, j])],
    }));
    const bytes = buildXlsxFile(sheets);
    // Un xlsx de 8 hojas x 21 filas debe ser compacto (ZIP stored sin compresión)
    expect(bytes.length).toBeGreaterThan(3000);
    expect(bytes.length).toBeLessThan(500000);
  });
});

// -------------------------------------------------------------
// 8. Control de Retrasos, Repeticiones y Correcciones en Labores
// -------------------------------------------------------------
describe('Control de Ejecución: Metadatos de Corrección y Repetición en Labores', () => {
  it('ACTIVITY_CREATE con correctsActivityId marca la labor como corrección en la vista', () => {
    const snapshot = buildSnapshot();
    const correction: ClientAction = {
      id: 'ffff0000-0000-4000-8000-000000000001',
      type: 'ACTIVITY_CREATE',
      payload: {
        lotId: lot1Id,
        type: 'RIEGO',
        date: '2026-06-10',
        time: '08:00',
        specificData: { irrigationMethod: 'GOTEO', durationHours: 2 },
        correctsActivityId: 'ffff0000-0000-4000-8000-000000000099',
        correctionReason: 'Se corrigió la duración real del riego',
      } as never,
    };
    const view = applyOutbox(snapshot, [correction], mockUser);
    const act = view.activities[0];
    expect(act.correctsActivityId).toBe('ffff0000-0000-4000-8000-000000000099');
    expect(act.correctionReason).toBe('Se corrigió la duración real del riego');
  });

  it('ACTIVITY_CREATE con responsibleName y scheduledDate preserva el control de programación', () => {
    const snapshot = buildSnapshot();
    const controlled: ClientAction = {
      id: 'ffff0000-0000-4000-8000-000000000002',
      type: 'ACTIVITY_CREATE',
      payload: {
        lotId: lot1Id,
        type: 'FERTILIZACION',
        date: '2026-06-12',
        time: '07:30',
        specificData: { fertilizerType: 'Sulfato de potasio', doseKgPerHa: 50 },
        scheduledDate: '2026-06-10',
        responsibleName: 'Fortunato Quispe',
      } as never,
    };
    const view = applyOutbox(snapshot, [controlled], mockUser);
    const act = view.activities[0];
    expect(act.scheduledDate).toBe('2026-06-10');
    expect(act.responsibleName).toBe('Fortunato Quispe');
  });

  it('ACTIVITY_CREATE con repetitionOfActivityId marca la repetición en la vista', () => {
    const snapshot = buildSnapshot();
    const repetition: ClientAction = {
      id: 'ffff0000-0000-4000-8000-000000000003',
      type: 'ACTIVITY_CREATE',
      payload: {
        lotId: lot1Id,
        type: 'SANIDAD',
        date: '2026-06-12',
        time: '06:00',
        specificData: { targetPest: 'Mosca de la fruta', controlMethod: 'CONTROL_BIOLOGICO' },
        repetitionOfActivityId: 'ffff0000-0000-4000-8000-000000000098',
      } as never,
    };
    const view = applyOutbox(snapshot, [repetition], mockUser);
    expect(view.activities[0].repetitionOfActivityId).toBe('ffff0000-0000-4000-8000-000000000098');
  });
});
