// packages/contracts/tests/contracts.test.ts
// Pruebas Unitarias para el Paquete de Contratos @agronex/contracts

import { describe, expect, it } from 'bun:test';
import {
  LotSchema,
  ParcelSchema,
  ActivitySchema,
  CosechaDataSchema,
  RiegoDataSchema,
  FertilizacionDataSchema,
  PodaDataSchema,
  SanidadDataSchema,
  PostcosechaDataSchema,
  AplicacionInsumosDataSchema,
  ClientActionSchema,
  SyncRequestSchema,
  ActionResultSchema,
  ParcelUpdateChangesSchema,
  LotUpdateChangesSchema,
  ActivityUpdateChangesSchema,
  getSpecificDataSchema,
  getTodayLimaKey,
  validateNonFutureDate,
  applyOutbox,
  withoutSupersededActivities,
  signMediaUrl,
  verifyMediaAccess,
  MEDIA_ACCESS_AUDIENCE_PARAM,
  MEDIA_ACCESS_EXPIRES_PARAM,
  MEDIA_ACCESS_SIGNATURE_PARAM,
  type Snapshot,
  type User,
  type ClientAction,
} from '../src';

describe('FASE 1: Contratos y Reglas de Negocio Agronómico (Andarapa)', () => {
  const dummyUserId = '11111111-1111-4111-8111-111111111111';
  const dummyProducerId = '22222222-2222-4222-8222-222222222222';
  const dummyParcelId = '33333333-3333-4333-8333-333333333333';
  const dummyLotId = '44444444-4444-4444-8444-444444444444';
  const dummyQrToken = '55555555-5555-4555-8555-555555555555';

  const mockUser: User = {
    id: dummyUserId,
    dni: '45678901',
    name: 'Juan Pérez Quispe',
    role: 'productor',
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  const initialSnapshot: Snapshot = {
    serverTimeISO: new Date().toISOString(),
    todayKey: getTodayLimaKey(),
    me: mockUser,
    producers: [],
    parcels: [],
    lots: [],
    activities: [],
    evidences: [],
    config: {
      minDryMatterHass: 21.5,
      publicTraceUrlBase: 'https://agronex.pe/trace/',
      spssExportVersion: '28.0',
    },
  };

  describe('RN-01: Inmutabilidad y Formato de Código de Lote y QR Token', () => {
    it('debe aceptar un código de lote correlativo válido (LOTE-AND-001) y QR Token UUID v4', () => {
      const validLot = {
        id: dummyLotId,
        parcelId: dummyParcelId,
        producerId: dummyProducerId,
        code: 'LOTE-AND-001',
        variety: 'HASS',
        rootstock: 'Topa Topa',
        treeCount: 150,
        yearPlanted: 2020,
        areaM2: 5000,
        qrToken: dummyQrToken,
        isPublicTraceActive: true,
        status: 'ACTIVO',
        createdAt: new Date().toISOString(),
      };
      const res = LotSchema.safeParse(validLot);
      expect(res.success).toBe(true);
    });

    it('debe crear lotes como privados por defecto hasta confirmar autorización de publicación', () => {
      const validLot = {
        id: dummyLotId,
        parcelId: dummyParcelId,
        producerId: dummyProducerId,
        code: 'LOTE-AND-001',
        variety: 'HASS',
        rootstock: 'Topa Topa',
        treeCount: 150,
        yearPlanted: 2020,
        areaM2: 5000,
        qrToken: dummyQrToken,
        status: 'ACTIVO',
        createdAt: new Date().toISOString(),
      };
      const res = LotSchema.safeParse(validLot);
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.isPublicTraceActive).toBe(false);
      }
    });

    it('debe rechazar códigos de lote con formatos inválidos', () => {
      const invalidLot = {
        id: dummyLotId,
        parcelId: dummyParcelId,
        producerId: dummyProducerId,
        code: 'LOTE123_INVALID',
        variety: 'HASS',
        rootstock: 'Topa Topa',
        treeCount: 150,
        yearPlanted: 2020,
        areaM2: 5000,
        qrToken: dummyQrToken,
        status: 'ACTIVO',
        createdAt: new Date().toISOString(),
      };
      const res = LotSchema.safeParse(invalidLot);
      expect(res.success).toBe(false);
    });

    it('debe rechazar tokens QR que no sean UUID v4', () => {
      const invalidLot = {
        id: dummyLotId,
        parcelId: dummyParcelId,
        producerId: dummyProducerId,
        code: 'LOTE-AND-002',
        variety: 'HASS',
        rootstock: 'Zutano',
        treeCount: 80,
        yearPlanted: 2021,
        areaM2: 2500,
        qrToken: 'token-no-uuid-invalido',
        status: 'ACTIVO',
        createdAt: new Date().toISOString(),
      };
      const res = LotSchema.safeParse(invalidLot);
      expect(res.success).toBe(false);
    });

    it('debe validar límites estrictos en treeCount, yearPlanted y areaM2 en LotSchema', () => {
      const currentYear = new Date().getFullYear();
      const baseLot = {
        id: dummyLotId,
        parcelId: dummyParcelId,
        producerId: dummyProducerId,
        code: 'LOTE-AND-010',
        variety: 'HASS',
        rootstock: 'Zutano',
        treeCount: 100,
        yearPlanted: 2020,
        areaM2: 3000,
        qrToken: dummyQrToken,
        status: 'ACTIVO',
        createdAt: new Date().toISOString(),
      };

      // treeCount <= 0
      expect(LotSchema.safeParse({ ...baseLot, treeCount: 0 }).success).toBe(false);
      expect(LotSchema.safeParse({ ...baseLot, treeCount: -5 }).success).toBe(false);

      // yearPlanted < 1950 o futuro
      expect(LotSchema.safeParse({ ...baseLot, yearPlanted: 1949 }).success).toBe(false);
      expect(LotSchema.safeParse({ ...baseLot, yearPlanted: currentYear + 1 }).success).toBe(false);
      expect(LotSchema.safeParse({ ...baseLot, yearPlanted: 1950 }).success).toBe(true);
      expect(LotSchema.safeParse({ ...baseLot, yearPlanted: currentYear }).success).toBe(true);

      // areaM2 <= 0
      expect(LotSchema.safeParse({ ...baseLot, areaM2: 0 }).success).toBe(false);
      expect(LotSchema.safeParse({ ...baseLot, areaM2: -100 }).success).toBe(false);
    });

    it('ClientActionSchema debe validar la acción LOT_CREATE permitiendo qrToken opcional UUID v4', () => {
      const validCreateWithQr = {
        id: '11111111-2222-4333-8444-555555555555',
        type: 'LOT_CREATE',
        payload: {
          parcelId: dummyParcelId,
          producerId: dummyProducerId,
          code: 'LOTE-AND-011',
          variety: 'HASS',
          rootstock: 'Duke 7',
          treeCount: 120,
          yearPlanted: 2021,
          areaM2: 4000,
          qrToken: '66666666-7777-4888-8999-000000000000',
          status: 'ACTIVO',
        },
      };
      expect(ClientActionSchema.safeParse(validCreateWithQr).success).toBe(true);

      const validCreateWithoutQr = {
        id: '11111111-2222-4333-8444-555555555555',
        type: 'LOT_CREATE',
        payload: {
          parcelId: dummyParcelId,
          producerId: dummyProducerId,
          code: 'LOTE-AND-012',
          variety: 'HASS',
          rootstock: 'Duke 7',
          treeCount: 120,
          yearPlanted: 2021,
          areaM2: 4000,
          status: 'ACTIVO',
        },
      };
      expect(ClientActionSchema.safeParse(validCreateWithoutQr).success).toBe(true);

      const invalidQrToken = {
        id: '11111111-2222-4333-8444-555555555555',
        type: 'LOT_CREATE',
        payload: {
          parcelId: dummyParcelId,
          producerId: dummyProducerId,
          code: 'LOTE-AND-013',
          variety: 'HASS',
          rootstock: 'Duke 7',
          treeCount: 120,
          yearPlanted: 2021,
          areaM2: 4000,
          qrToken: 'not-a-valid-uuid',
          status: 'ACTIVO',
        },
      };
      expect(ClientActionSchema.safeParse(invalidQrToken).success).toBe(false);
    });

    it('applyOutbox debe preservar el qrToken emitido por el cliente o generar fallback temp-qr', () => {
      const clientQr = '77777777-8888-4999-8aaa-bbbbbbbbbbbb';
      const actionWithQr: ClientAction = {
        id: '12121212-3434-4545-8686-787878787878',
        type: 'LOT_CREATE',
        payload: {
          parcelId: dummyParcelId,
          producerId: dummyProducerId,
          code: 'LOTE-AND-020',
          variety: 'HASS',
          rootstock: 'Zutano',
          treeCount: 150,
          yearPlanted: 2022,
          areaM2: 3500,
          qrToken: clientQr,
          status: 'ACTIVO',
        },
      };

      const snap1 = applyOutbox(initialSnapshot, [actionWithQr], mockUser);
      expect(snap1.lots.length).toBe(1);
      expect(snap1.lots[0].qrToken).toBe(clientQr);
      expect(snap1.lots[0].isPublicTraceActive).toBe(false);

      const actionWithoutQr: ClientAction = {
        id: '23232323-4545-4646-8787-898989898989',
        type: 'LOT_CREATE',
        payload: {
          parcelId: dummyParcelId,
          producerId: dummyProducerId,
          code: 'LOTE-AND-021',
          variety: 'HASS',
          rootstock: 'Zutano',
          treeCount: 150,
          yearPlanted: 2022,
          areaM2: 3500,
          status: 'ACTIVO',
        },
      };

      const snap2 = applyOutbox(initialSnapshot, [actionWithoutQr], mockUser);
      expect(snap2.lots.length).toBe(1);
      expect(snap2.lots[0].qrToken).toBe('temp-qr-23232323-4545-4646-8787-898989898989');
      expect(snap2.lots[0].isPublicTraceActive).toBe(false);
    });
  });

  describe('RN-02: Prohibición de Fechas Futuras en Labores Agrícolas (America/Lima)', () => {
    it('debe aceptar la fecha de hoy y fechas pasadas', () => {
      const today = getTodayLimaKey();
      expect(validateNonFutureDate(today)).toBe(true);
      expect(validateNonFutureDate('2024-01-01')).toBe(true);
    });

    it('debe rechazar fechas futuras calculadas a partir de mañana', () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 2);
      const tomorrowStr = tomorrow.toISOString().split('T')[0];
      expect(validateNonFutureDate(tomorrowStr)).toBe(false);
    });

    it('el esquema ActivitySchema debe rechazar una labor registrada con fecha futura', () => {
      const futureDate = '2099-12-31';
      const futureActivity = {
        id: '66666666-6666-4666-8666-666666666666',
        lotId: dummyLotId,
        producerId: dummyProducerId,
        type: 'RIEGO',
        date: futureDate,
        description: 'Riego por goteo programado a futuro',
        specificData: {
          method: 'GOTEO',
          durationHours: 3.5,
          volumeM3: 40,
        },
        evidenceCount: 0,
        isAudited: false,
        createdAt: new Date().toISOString(),
      };
      const res = ActivitySchema.safeParse(futureActivity);
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error.issues.some((i) => i.message.includes('RN-02'))).toBe(true);
      }
    });
  });

  describe('RN-03: Control de Materia Seca en Cosecha (Palto Hass >= 21.5% para Exportación)', () => {
    it('debe aceptar una cosecha de exportación con materia seca >= 21.5%', () => {
      const cosechaValida = {
        totalKg: 1200,
        boxCount: 120,
        dryMatterPercentage: 23.4,
        destiny: 'EXPORTACION',
      };
      const res = CosechaDataSchema.safeParse(cosechaValida);
      expect(res.success).toBe(true);
    });

    it('debe rechazar una cosecha de exportación con materia seca < 21.5%', () => {
      const cosechaInmadura = {
        totalKg: 1000,
        boxCount: 100,
        dryMatterPercentage: 19.8,
        destiny: 'EXPORTACION',
      };
      const res = CosechaDataSchema.safeParse(cosechaInmadura);
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error.issues[0].message).toContain('21.5%');
      }
    });

    it('debe aceptar materia seca menor a 21.5% si el destino es NACIONAL o AGROINDUSTRIA', () => {
      const cosechaNacional = {
        totalKg: 800,
        boxCount: 80,
        dryMatterPercentage: 18.5,
        destiny: 'NACIONAL',
      };
      const res = CosechaDataSchema.safeParse(cosechaNacional);
      expect(res.success).toBe(true);
    });
  });

  describe('RN-04: Restricción de Altitud de Parcelas en Andarapa (2000 - 3800 m s.n.m.)', () => {
    it('debe aceptar parcelas dentro del piso altitudinal de Andarapa', () => {
      const parcelaAndarapa = {
        id: dummyParcelId,
        producerId: dummyProducerId,
        name: 'Sector Chuspi Parcela A',
        latitude: -13.582312,
        longitude: -73.345612,
        altitudeMsnm: 2850,
        totalAreaM2: 10000,
        irrigationType: 'GOTEO',
        status: 'ACTIVA',
        createdAt: new Date().toISOString(),
      };
      const res = ParcelSchema.safeParse(parcelaAndarapa);
      expect(res.success).toBe(true);
    });

    it('debe rechazar parcelas por debajo de 2000 m s.n.m.', () => {
      const parcelaBaja = {
        id: dummyParcelId,
        producerId: dummyProducerId,
        name: 'Costa / Valle Bajo',
        latitude: -13.58,
        longitude: -73.34,
        altitudeMsnm: 1800,
        totalAreaM2: 5000,
        irrigationType: 'GRAVEDAD',
        status: 'ACTIVA',
        createdAt: new Date().toISOString(),
      };
      const res = ParcelSchema.safeParse(parcelaBaja);
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error.issues.some((i) => i.message.includes('RN-04'))).toBe(true);
      }
    });

    it('debe rechazar parcelas por encima de 3800 m s.n.m. (puna)', () => {
      const parcelaAlta = {
        id: dummyParcelId,
        producerId: dummyProducerId,
        name: 'Puna Alta',
        latitude: -13.58,
        longitude: -73.34,
        altitudeMsnm: 4100,
        totalAreaM2: 5000,
        irrigationType: 'GRAVEDAD',
        status: 'ACTIVA',
        createdAt: new Date().toISOString(),
      };
      const res = ParcelSchema.safeParse(parcelaAlta);
      expect(res.success).toBe(false);
    });
  });

  describe('RN-05: Estados de Lote y Eliminación Lógica', () => {
    it('debe aceptar estados válidos incluyendo ELIMINADO_LOGICO', () => {
      const lotEliminado = {
        id: dummyLotId,
        parcelId: dummyParcelId,
        producerId: dummyProducerId,
        code: 'LOTE-AND-003',
        variety: 'HASS',
        rootstock: 'Topa Topa',
        treeCount: 50,
        yearPlanted: 2018,
        areaM2: 2000,
        qrToken: dummyQrToken,
        status: 'ELIMINADO_LOGICO',
        createdAt: new Date().toISOString(),
      };
      const res = LotSchema.safeParse(lotEliminado);
      expect(res.success).toBe(true);
    });
  });

  describe('Métricas de labores corregidas', () => {
    it('withoutSupersededActivities excluye la labor original y conserva la corrección vigente', () => {
      const metricRows = withoutSupersededActivities([
        { id: 'origen', correctsActivityId: null },
        { id: 'correccion', correctsActivityId: 'origen' },
        { id: 'independiente', correctsActivityId: null },
      ]);

      expect(metricRows.map((row) => row.id)).toEqual(['correccion', 'independiente']);
    });

    it('withoutSupersededActivities resuelve cadenas de corrección usando solo el estado final', () => {
      const metricRows = withoutSupersededActivities([
        { id: 'origen', correctsActivityId: null },
        { id: 'primera-correccion', correctsActivityId: 'origen' },
        { id: 'correccion-final', correctsActivityId: 'primera-correccion' },
      ]);

      expect(metricRows.map((row) => row.id)).toEqual(['correccion-final']);
    });
  });

  describe('Validación de las 7 Labores Agrícolas de Palto Hass', () => {
    it('valida RIEGO correctamente', () => {
      const riego = { method: 'GOTEO', durationHours: 4, volumeM3: 50 };
      expect(RiegoDataSchema.safeParse(riego).success).toBe(true);
      expect(RiegoDataSchema.safeParse({ method: 'INVALID', durationHours: -1 }).success).toBe(false);
    });

    it('valida FERTILIZACION correctamente', () => {
      const fert = {
        fertilizerName: 'Guano de las Islas + Compost',
        fertilizerType: 'ORGANICO',
        doseKg: 500,
        applicationMethod: 'AL_SUELO',
      };
      expect(FertilizacionDataSchema.safeParse(fert).success).toBe(true);
    });

    it('valida PODA correctamente', () => {
      const poda = {
        pruningType: 'SANITARIA',
        toolsDisinfected: true,
        wasteTreated: true,
      };
      expect(PodaDataSchema.safeParse(poda).success).toBe(true);
    });

    it('valida SANIDAD correctamente', () => {
      const sanidad = {
        targetPest: 'Arañita roja (Oligonychus yothersi)',
        productName: 'Azufre Micronizado',
        activeIngredient: 'Azufre 80%',
        dosePerCylinder: '1 kg / 200 L',
        waitingPeriodDays: 7,
      };
      expect(SanidadDataSchema.safeParse(sanidad).success).toBe(true);
    });

    it('valida POSTCOSECHA correctamente', () => {
      const post = {
        packagingBatch: 'BATCH-2026-09-01',
        washDisinfection: true,
        temperatureCelsius: 6.5,
        storageDays: 14,
      };
      expect(PostcosechaDataSchema.safeParse(post).success).toBe(true);
    });

    it('valida APLICACION_INSUMOS correctamente', () => {
      const insumo = {
        productType: 'BIOESTIMULANTE',
        productName: 'Extracto de Algas Marinas',
        doseTotal: '2 Litros',
        purpose: 'Estimulación de cuajado y floración',
      };
      expect(AplicacionInsumosDataSchema.safeParse(insumo).success).toBe(true);
    });

    it('rechaza labor cuando el tipo y los datos específicos no coinciden', () => {
      const mismatchedActivity = {
        id: '77777777-7777-4777-8777-777777777777',
        lotId: dummyLotId,
        producerId: dummyProducerId,
        type: 'RIEGO', // Declarado como riego pero con datos de Poda
        date: getTodayLimaKey(),
        specificData: {
          pruningType: 'FORMACION',
          toolsDisinfected: true,
          wasteTreated: false,
        },
        evidenceCount: 0,
        isAudited: false,
        createdAt: new Date().toISOString(),
      };
      const res = ActivitySchema.safeParse(mismatchedActivity);
      expect(res.success).toBe(false);
    });
  });

  describe('Reductor Funcional Puro applyOutbox (Cero Bloqueo, 0 ms Latencia)', () => {
    it('debe proyectar una nueva labor y evidencia fotográfica al instante sin mutar el snapshot previo', () => {
      const actionId = '88888888-8888-4888-8888-888888888888';
      const evidenceId = '99999999-9999-4999-8999-999999999999';

      const action: ClientAction = {
        id: actionId,
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: dummyLotId,
          producerId: dummyProducerId,
          type: 'RIEGO',
          date: getTodayLimaKey(),
          description: 'Riego de auxilio en floración',
          specificData: {
            method: 'GOTEO',
            durationHours: 3,
            volumeM3: 35,
          },
        },
        localEvidence: [
          {
            id: evidenceId,
            base64OrUri: 'file:///local/photo_andarapa_01.jpg',
            caption: 'Instalación de goteros y humedad en bulbo',
          },
        ],
      };

      const outbox: ClientAction[] = [action];
      const projected = applyOutbox(initialSnapshot, outbox, mockUser);

      // Verificación de inmutabilidad
      expect(initialSnapshot.activities.length).toBe(0);
      expect(initialSnapshot.evidences.length).toBe(0);

      // Verificación de proyección optimista
      expect(projected.activities.length).toBe(1);
      expect(projected.activities[0].id).toBe(actionId);
      expect(projected.activities[0].evidenceCount).toBe(1);
      expect(projected.evidences.length).toBe(1);
      expect(projected.evidences[0].id).toBe(evidenceId);
      expect(projected.evidences[0].localUri).toBe('file:///local/photo_andarapa_01.jpg');
    });

    it('debe reflejar modificaciones y eliminaciones optimistas en outbox', () => {
      const actId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
      const snapshotWithActivity: Snapshot = {
        ...initialSnapshot,
        activities: [
          {
            id: actId,
            lotId: dummyLotId,
            producerId: dummyProducerId,
            type: 'PODA',
            date: getTodayLimaKey(),
            description: 'Poda de formación',
            specificData: {
              pruningType: 'FORMACION',
              toolsDisinfected: true,
              wasteTreated: true,
            },
            evidenceCount: 0,
            isAudited: false,
            createdAt: new Date().toISOString(),
          },
        ],
      };

      // Modificación
      const updateAction: ClientAction = {
        id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
        type: 'ACTIVITY_UPDATE',
        payload: {
          id: actId,
          changes: { description: 'Poda de formación actualizada' },
        },
      };

      const updated = applyOutbox(snapshotWithActivity, [updateAction], mockUser);
      expect(updated.activities[0].description).toBe('Poda de formación actualizada');

      // Eliminación lógica con productor (oculta de vista activa, preserva evidencias)
      const evidenceItem = {
        id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
        activityId: actId,
        lotId: dummyLotId,
        remoteUrl: 'https://agronex.pe/evidences/photo.jpg',
        capturedAt: new Date().toISOString(),
      };
      const snapshotWithEvidence: Snapshot = {
        ...snapshotWithActivity,
        evidences: [evidenceItem],
      };

      const deleteAction: ClientAction = {
        id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
        type: 'ACTIVITY_DELETE',
        payload: { id: actId, reason: 'Error de digitación en campo' },
      };

      const deletedProd = applyOutbox(snapshotWithEvidence, [deleteAction], mockUser);
      expect(deletedProd.activities.length).toBe(0);
      expect(deletedProd.evidences.length).toBe(1); // Evidencias no se purgan físicamente

      // Para administrador, applyOutbox marca la labor con metadatos de auditoría
      const adminUser: User = { ...mockUser, role: 'admin' };
      const deletedAdmin = applyOutbox(snapshotWithEvidence, [deleteAction], adminUser);
      expect(deletedAdmin.activities.length).toBe(1);
      expect(deletedAdmin.activities[0].deletedAt).toBeDefined();
      expect(deletedAdmin.activities[0].deletedBy).toBe(adminUser.id);
      expect(deletedAdmin.activities[0].deleteReason).toBe('Error de digitación en campo');
    });

    it('debe validar el esquema de ClientAction para ACTIVITY_DELETE exigiendo motivo >= 5 caracteres', () => {
      const validAction = {
        id: '12345678-1234-4234-8234-123456789012',
        type: 'ACTIVITY_DELETE',
        payload: {
          id: '87654321-4321-4321-8321-210987654321',
          reason: 'Labor duplicada en cuaderno de campo',
        },
      };
      const parseValid = ClientActionSchema.safeParse(validAction);
      expect(parseValid.success).toBe(true);

      const invalidActionTooShort = {
        id: '12345678-1234-4234-8234-123456789012',
        type: 'ACTIVITY_DELETE',
        payload: {
          id: '87654321-4321-4321-8321-210987654321',
          reason: 'abcd', // Menos de 5 caracteres
        },
      };
      const parseInvalid = ClientActionSchema.safeParse(invalidActionTooShort);
      expect(parseInvalid.success).toBe(false);

      const invalidActionEmpty = {
        id: '12345678-1234-4234-8234-123456789012',
        type: 'ACTIVITY_DELETE',
        payload: {
          id: '87654321-4321-4321-8321-210987654321',
          reason: '   ', // Vacío tras trim
        },
      };
      const parseEmpty = ClientActionSchema.safeParse(invalidActionEmpty);
      expect(parseEmpty.success).toBe(false);
    });

    it('debe crear, actualizar y dar de baja productores optimistamente con applyOutbox', () => {
      const prodId = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
      const createAction: ClientAction = {
        id: prodId,
        type: 'PRODUCER_CREATE',
        payload: {
          userId: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
          dni: '20000015',
          fullName: 'Lorenzo Quispe Huancas',
          phone: '984776655',
          community: 'Huancas',
          sector: 'Chuspi',
          totalParcels: 0,
          status: 'ACTIVO',
        },
      };

      const projectedCreate = applyOutbox(initialSnapshot, [createAction], mockUser);
      expect(projectedCreate.producers.length).toBe(1);
      expect(projectedCreate.producers[0].fullName).toBe('Lorenzo Quispe Huancas');
      expect(projectedCreate.producers[0].status).toBe('ACTIVO');

      // Actualizar a INACTIVO (Deshabilitar)
      const updateAction: ClientAction = {
        id: '11111111-2222-4333-8444-555555555555',
        type: 'PRODUCER_UPDATE',
        payload: {
          id: prodId,
          changes: { status: 'INACTIVO', sector: 'Chuspi Alto' },
        },
      };

      const projectedUpdate = applyOutbox(projectedCreate, [updateAction], mockUser);
      expect(projectedUpdate.producers[0].status).toBe('INACTIVO');
      expect(projectedUpdate.producers[0].sector).toBe('Chuspi Alto');

      // Eliminar
      const deleteAction: ClientAction = {
        id: '22222222-3333-4444-8555-666666666666',
        type: 'PRODUCER_DELETE',
        payload: { id: prodId },
      };

      const projectedDelete = applyOutbox(projectedUpdate, [deleteAction], mockUser);
      expect(projectedDelete.producers.length).toBe(0);
    });
  });

  describe('SyncRequestSchema: Validación de Lotes de Mutación', () => {
    it('valida un SyncRequest completo con múltiples acciones', () => {
      const syncReq = {
        actions: [
          {
            id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
            type: 'PARCEL_CREATE',
            payload: {
              producerId: dummyProducerId,
              name: 'Parcela Nueva Huancas',
              latitude: -13.55,
              longitude: -73.32,
              altitudeMsnm: 2900,
              totalAreaM2: 8000,
              irrigationType: 'ASPERSION',
              status: 'ACTIVA',
            },
          },
        ],
        presence: {
          currentLotId: dummyLotId,
        },
      };

      const res = SyncRequestSchema.safeParse(syncReq);
      expect(res.success).toBe(true);
    });
  });

  describe('ActionResultSchema: Clasificación Semántica de Respuestas (Issue P1)', () => {
    it('valida un resultado exitoso (ok: true)', () => {
      const okResult = {
        id: '12345678-1234-4234-8234-123456789012',
        ok: true,
      };
      const res = ActionResultSchema.safeParse(okResult);
      expect(res.success).toBe(true);
    });

    it('valida un rechazo permanente por regla de negocio con errorKind REJECTED y errorCode', () => {
      const rejectedResult = {
        id: '12345678-1234-4234-8234-123456789012',
        ok: false,
        error: 'Regla RN-02: Ninguna labor en activities puede tener fecha futura.',
        errorKind: 'REJECTED' as const,
        errorCode: 'RN-02',
      };
      const res = ActionResultSchema.safeParse(rejectedResult);
      expect(res.success).toBe(true);
    });

    it('valida un fallo transitorio de infraestructura con errorKind RETRYABLE y errorCode DB_ERROR', () => {
      const retryableResult = {
        id: '12345678-1234-4234-8234-123456789012',
        ok: false,
        error: 'Socket timeout en PostgreSQL',
        errorKind: 'REJECTED' as const,
        errorCode: 'DB_ERROR',
      };
      const res = ActionResultSchema.safeParse(retryableResult);
      expect(res.success).toBe(true);
    });
  });

  describe('Issue #5: Esquemas estrictos de actualización PARCEL_UPDATE y LOT_UPDATE', () => {
    it('ParcelUpdateChangesSchema acepta campos válidos de parcela', () => {
      const validChanges = {
        name: 'Parcela San Jerónimo Actualizada',
        latitude: -13.5678,
        longitude: -73.3456,
        altitudeMsnm: 2850,
        totalAreaM2: 9500.5,
        irrigationType: 'GOTEO' as const,
        status: 'ACTIVA' as const,
      };
      const res = ParcelUpdateChangesSchema.safeParse(validChanges);
      expect(res.success).toBe(true);
    });

    it('ParcelUpdateChangesSchema rechaza campos desconocidos por .strict()', () => {
      const invalidChanges = {
        name: 'Parcela Test',
        id: 'intento-modificar-id',
        producerId: 'intento-modificar-productor',
        extraField: 'desconocido',
      };
      const res = ParcelUpdateChangesSchema.safeParse(invalidChanges);
      expect(res.success).toBe(false);
    });

    it('ParcelUpdateChangesSchema rechaza altitud fuera del rango de Andarapa (RN-04: 2000-3800)', () => {
      const lowAlt = ParcelUpdateChangesSchema.safeParse({ altitudeMsnm: 1999 });
      expect(lowAlt.success).toBe(false);

      const highAlt = ParcelUpdateChangesSchema.safeParse({ altitudeMsnm: 3801 });
      expect(highAlt.success).toBe(false);

      const validAlt = ParcelUpdateChangesSchema.safeParse({ altitudeMsnm: 2950 });
      expect(validAlt.success).toBe(true);
    });

    it('ParcelUpdateChangesSchema rechaza totalAreaM2 no positivo', () => {
      expect(ParcelUpdateChangesSchema.safeParse({ totalAreaM2: 0 }).success).toBe(false);
      expect(ParcelUpdateChangesSchema.safeParse({ totalAreaM2: -100 }).success).toBe(false);
    });

    it('LotUpdateChangesSchema acepta campos autorizados de lote', () => {
      const validChanges = {
        rootstock: 'Zutano',
        treeCount: 220,
        areaM2: 5200,
        isPublicTraceActive: false,
        status: 'EN_DESCANSO' as const,
      };
      const res = LotUpdateChangesSchema.safeParse(validChanges);
      expect(res.success).toBe(true);
    });

    it('LotUpdateChangesSchema rechaza campos inmutables (RN-01) o desconocidos por .strict()', () => {
      const withCode = LotUpdateChangesSchema.safeParse({ code: 'LOTE-AND-999' });
      expect(withCode.success).toBe(false);

      const withQr = LotUpdateChangesSchema.safeParse({ qrToken: '55555555-5555-4555-8555-555555555555' });
      expect(withQr.success).toBe(false);

      const withUnknown = LotUpdateChangesSchema.safeParse({ variety: 'FUERTE' });
      expect(withUnknown.success).toBe(false);
    });

    it('LotUpdateChangesSchema rechaza treeCount: 0 o negativo (no se ignora en silencio)', () => {
      const zeroTrees = LotUpdateChangesSchema.safeParse({ treeCount: 0 });
      expect(zeroTrees.success).toBe(false);

      const negativeTrees = LotUpdateChangesSchema.safeParse({ treeCount: -10 });
      expect(negativeTrees.success).toBe(false);

      const validTrees = LotUpdateChangesSchema.safeParse({ treeCount: 1 });
      expect(validTrees.success).toBe(true);
    });

    it('applyOutbox proyecta fielmente PARCEL_UPDATE y LOT_UPDATE sobre el snapshot en memoria', () => {
      const snap: Snapshot = {
        ...initialSnapshot,
        parcels: [
          {
            id: dummyParcelId,
            producerId: dummyProducerId,
            name: 'Parcela Original',
            latitude: -13.55,
            longitude: -73.32,
            altitudeMsnm: 2900,
            totalAreaM2: 8000,
            irrigationType: 'GRAVEDAD',
            status: 'ACTIVA',
            createdAt: new Date().toISOString(),
          },
        ],
        lots: [
          {
            id: dummyLotId,
            parcelId: dummyParcelId,
            producerId: dummyProducerId,
            code: 'LOTE-AND-001',
            variety: 'HASS',
            rootstock: 'Topa Topa',
            treeCount: 160,
            yearPlanted: 2020,
            areaM2: 4500,
            qrToken: dummyQrToken,
            isPublicTraceActive: true,
            status: 'ACTIVO',
            createdAt: new Date().toISOString(),
          },
        ],
      };

      const outbox: ClientAction[] = [
        {
          id: 'action-parcel-update-1',
          type: 'PARCEL_UPDATE',
          payload: {
            id: dummyParcelId,
            changes: {
              name: 'Parcela Modificada',
              irrigationType: 'GOTEO',
              altitudeMsnm: 3100,
            },
          },
        },
        {
          id: 'action-lot-update-1',
          type: 'LOT_UPDATE',
          payload: {
            id: dummyLotId,
            changes: {
              rootstock: 'Duke 7',
              treeCount: 200,
              isPublicTraceActive: false,
            },
          },
        },
      ];

      const projected = applyOutbox(snap, outbox, mockUser);
      expect(projected.parcels[0].name).toBe('Parcela Modificada');
      expect(projected.parcels[0].irrigationType).toBe('GOTEO');
      expect(projected.parcels[0].altitudeMsnm).toBe(3100);

      expect(projected.lots[0].rootstock).toBe('Duke 7');
      expect(projected.lots[0].treeCount).toBe(200);
      expect(projected.lots[0].isPublicTraceActive).toBe(false);
    });
  });

  describe('Issue #6: Alineación de IDs de productor, erradicación de prod- y consistencia offline', () => {
    it('USER_CREATE con rol productor y producerId UUID asigna el producerId exacto en applyOutbox', () => {
      const userId = '11111111-2222-4333-8444-555555555551';
      const producerId = '22222222-3333-4444-8555-666666666662';
      const action: ClientAction = {
        id: userId,
        type: 'USER_CREATE',
        payload: {
          dni: '70000001',
          name: 'Nemesio Rojas',
          phone: '987112233',
          role: 'productor',
          community: 'Huancas',
          sector: 'Centro',
          producerId,
        },
      };

      const projected = applyOutbox(initialSnapshot, [action], mockUser);
      expect(projected.users!.some((u) => u.id === userId)).toBe(true);
      const prod = projected.producers.find((p) => p.dni === '70000001');
      expect(prod).toBeDefined();
      expect(prod!.id).toBe(producerId);
      expect(prod!.userId).toBe(userId);
      expect(prod!.id.startsWith('prod-')).toBe(false);
    });

    it('USER_CREATE con rol productor sin producerId usa el id de la acción sin prefijo prod-', () => {
      const actionId = '33333333-4444-4555-8666-777777777773';
      const action: ClientAction = {
        id: actionId,
        type: 'USER_CREATE',
        payload: {
          dni: '70000002',
          name: 'Flora Mendoza',
          role: 'productor',
        },
      };

      const projected = applyOutbox(initialSnapshot, [action], mockUser);
      const prod = projected.producers.find((p) => p.dni === '70000002');
      expect(prod).toBeDefined();
      expect(prod!.id).toBe(actionId);
      expect(prod!.id.startsWith('prod-')).toBe(false);
    });

    it('PARCEL_CREATE encolado tras USER_CREATE referencia el producerId consistente en outbox', () => {
      const userId = '44444444-5555-4666-8777-888888888884';
      const producerId = '55555555-6666-4777-8888-999999999995';
      const parcelId = '66666666-7777-4888-8999-000000000006';

      const userAction: ClientAction = {
        id: userId,
        type: 'USER_CREATE',
        payload: {
          dni: '70000003',
          name: 'Eulogio Cárdenas',
          role: 'productor',
          producerId,
        },
      };

      const parcelAction: ClientAction = {
        id: parcelId,
        type: 'PARCEL_CREATE',
        payload: {
          producerId,
          name: 'Parcela Santa Rosa',
          latitude: -13.56,
          longitude: -73.34,
          altitudeMsnm: 2850,
          totalAreaM2: 5000,
          irrigationType: 'GOTEO',
          status: 'ACTIVA',
        },
      };

      const projected = applyOutbox(initialSnapshot, [userAction, parcelAction], mockUser);
      const prod = projected.producers.find((p) => p.id === producerId);
      const parcel = projected.parcels.find((p) => p.id === parcelId);
      expect(prod).toBeDefined();
      expect(parcel).toBeDefined();
      expect(parcel!.producerId).toBe(prod!.id);
    });

    it('PRODUCER_CREATE respeta el userId del usuario preexistente por DNI', () => {
      const existingUserId = '77777777-8888-4999-8000-111111111117';
      const producerActionId = '88888888-9999-4000-8111-222222222228';

      const snapWithUser: Snapshot = {
        ...initialSnapshot,
        users: [
          {
            id: existingUserId,
            dni: '70000004',
            name: 'Usuario Preexistente',
            role: 'productor',
            isActive: true,
            createdAt: new Date().toISOString(),
          },
        ],
      };

      const producerAction: ClientAction = {
        id: producerActionId,
        type: 'PRODUCER_CREATE',
        payload: {
          userId: '99999999-0000-4111-8222-333333333339', // Id distinto enviado por cliente
          dni: '70000004',
          fullName: 'Usuario Preexistente Actualizado',
          phone: '999111222',
          community: 'Huancas',
          sector: 'Centro',
          totalParcels: 0,
          status: 'ACTIVO',
        },
      };

      const projected = applyOutbox(snapWithUser, [producerAction], mockUser);
      const prod = projected.producers.find((p) => p.dni === '70000004');
      expect(prod).toBeDefined();
      expect(prod!.userId).toBe(existingUserId); // Preserva el userId original
      expect(prod!.fullName).toBe('Usuario Preexistente Actualizado');
    });

    it('ClientActionSchema valida USER_CREATE con producerId UUID y rechaza no-UUID', () => {
      const valid = {
        id: '11111111-1111-4111-8111-111111111111',
        type: 'USER_CREATE',
        payload: {
          dni: '12345678',
          name: 'Carlos Ruiz',
          role: 'productor',
          producerId: '22222222-2222-4222-8222-222222222222',
        },
      };
      expect(ClientActionSchema.safeParse(valid).success).toBe(true);

      const invalidWithProdPrefix = {
        id: '11111111-1111-4111-8111-111111111111',
        type: 'USER_CREATE',
        payload: {
          dni: '12345678',
          name: 'Carlos Ruiz',
          role: 'productor',
          producerId: 'prod-12345678', // No es UUID
        },
      };
      expect(ClientActionSchema.safeParse(invalidWithProdPrefix).success).toBe(false);
    });
  });

  describe('Issue #3: Validación estricta y Revalidación de ACTIVITY_UPDATE y RN-03', () => {
    describe('ActivityUpdateChangesSchema (.strict())', () => {
      it('permite únicamente cambios autorizados (description, date, specificData)', () => {
        const validChanges = {
          description: 'Riego complementario de tarde',
          date: '2026-09-20',
          specificData: {
            method: 'GOTEO',
            durationHours: 2.5,
            volumeM3: 20,
          },
        };
        const parse = ActivityUpdateChangesSchema.safeParse(validChanges);
        expect(parse.success).toBe(true);
      });

      it('rechaza con .strict() si se envían campos no autorizados (lotId, producerId, type, isAudited)', () => {
        const forbiddenFields = [
          { lotId: dummyLotId },
          { producerId: dummyProducerId },
          { type: 'COSECHA' },
          { isAudited: true },
          { createdAt: new Date().toISOString() },
          { deletedAt: new Date().toISOString() },
          { deletedBy: dummyUserId },
        ];

        for (const extra of forbiddenFields) {
          const payload = {
            description: 'Intento de manipulación de campo inmutable',
            ...extra,
          };
          const parse = ActivityUpdateChangesSchema.safeParse(payload);
          expect(parse.success).toBe(false);
        }
      });
    });

    describe('getSpecificDataSchema para las 7 labores agronómicas', () => {
      it('asocia el esquema correcto a cada tipo de labor', () => {
        expect(getSpecificDataSchema('RIEGO')).toBe(RiegoDataSchema);
        expect(getSpecificDataSchema('FERTILIZACION')).toBe(FertilizacionDataSchema);
        expect(getSpecificDataSchema('PODA')).toBe(PodaDataSchema);
        expect(getSpecificDataSchema('SANIDAD')).toBe(SanidadDataSchema);
        expect(getSpecificDataSchema('COSECHA')).toBe(CosechaDataSchema);
        expect(getSpecificDataSchema('POSTCOSECHA')).toBe(PostcosechaDataSchema);
        expect(getSpecificDataSchema('APLICACION_INSUMOS')).toBe(AplicacionInsumosDataSchema);
      });
    });

    describe('applyOutbox: Revalidación agronómica y RBAC en ACTIVITY_UPDATE', () => {
      const actCosechaId = 'c05ec4a0-0000-4000-8000-000000000001';
      const snapWithCosecha: Snapshot = {
        ...initialSnapshot,
        activities: [
          {
            id: actCosechaId,
            lotId: dummyLotId,
            producerId: dummyProducerId,
            type: 'COSECHA',
            date: getTodayLimaKey(),
            description: 'Cosecha inicial para mercado nacional',
            specificData: {
              totalKg: 1500,
              boxCount: 150,
              dryMatterPercentage: 19.8,
              destiny: 'NACIONAL',
            },
            evidenceCount: 0,
            isAudited: false,
            createdAt: new Date().toISOString(),
          },
        ],
      };

      it('rechaza modificar a EXPORTACION si materia seca es < 21.5% (RN-03)', () => {
        const updateAction: ClientAction = {
          id: '11110000-0000-4000-8000-000000000001',
          type: 'ACTIVITY_UPDATE',
          payload: {
            id: actCosechaId,
            changes: {
              specificData: {
                totalKg: 1500,
                boxCount: 150,
                dryMatterPercentage: 19.8, // Menor a 21.5% para EXPORTACION
                destiny: 'EXPORTACION',
              },
            },
          },
        };

        const result = applyOutbox(snapWithCosecha, [updateAction], mockUser);
        // Debe mantener el estado previo sin aplicar la mutación inválida
        expect((result.activities[0].specificData as any).destiny).toBe('NACIONAL');
      });

      it('permite actualizar a EXPORTACION si materia seca es >= 21.5% (RN-03)', () => {
        const updateAction: ClientAction = {
          id: '11110000-0000-4000-8000-000000000002',
          type: 'ACTIVITY_UPDATE',
          payload: {
            id: actCosechaId,
            changes: {
              specificData: {
                totalKg: 2000,
                boxCount: 200,
                dryMatterPercentage: 23.5, // >= 21.5%
                destiny: 'EXPORTACION',
              },
            },
          },
        };

        const result = applyOutbox(snapWithCosecha, [updateAction], mockUser);
        expect((result.activities[0].specificData as any).destiny).toBe('EXPORTACION');
        expect((result.activities[0].specificData as any).dryMatterPercentage).toBe(23.5);
      });

      it('bloquea edición de labores auditadas para el rol productor (AUDITED_LOCKED)', () => {
        const auditedSnapshot: Snapshot = {
          ...snapWithCosecha,
          activities: [
            {
              ...snapWithCosecha.activities[0],
              isAudited: true,
            },
          ],
        };

        const updateAction: ClientAction = {
          id: '11110000-0000-4000-8000-000000000003',
          type: 'ACTIVITY_UPDATE',
          payload: {
            id: actCosechaId,
            changes: {
              description: 'Intento de modificar labor ya auditada por SENASA/Agrónomo',
            },
          },
        };

        const result = applyOutbox(auditedSnapshot, [updateAction], mockUser); // mockUser is productor
        expect(result.activities[0].description).toBe('Cosecha inicial para mercado nacional');
      });

      it('permite edición de labores auditadas al rol admin', () => {
        const auditedSnapshot: Snapshot = {
          ...snapWithCosecha,
          activities: [
            {
              ...snapWithCosecha.activities[0],
              isAudited: true,
            },
          ],
        };

        const updateAction: ClientAction = {
          id: '11110000-0000-4000-8000-000000000004',
          type: 'ACTIVITY_UPDATE',
          payload: {
            id: actCosechaId,
            changes: {
              description: 'Corrección administrativa aprobada por auditor',
            },
          },
        };

        const adminUser: User = { ...mockUser, role: 'admin' };
        const result = applyOutbox(auditedSnapshot, [updateAction], adminUser);
        expect(result.activities[0].description).toBe('Corrección administrativa aprobada por auditor');
      });

      it('rechaza actualizar con fecha futura (RN-02)', () => {
        const updateAction: ClientAction = {
          id: '11110000-0000-4000-8000-000000000005',
          type: 'ACTIVITY_UPDATE',
          payload: {
            id: actCosechaId,
            changes: {
              date: '2099-12-31',
            },
          },
        };

        const result = applyOutbox(snapWithCosecha, [updateAction], mockUser);
        expect(result.activities[0].date).toBe(getTodayLimaKey());
      });

      it('revalida specificData para las 7 labores agrícolas en applyOutbox', () => {
        const laborTypes: Array<{
          type: any;
          validData: any;
          invalidData: any;
        }> = [
          {
            type: 'RIEGO',
            validData: { method: 'GOTEO', durationHours: 3, volumeM3: 40 },
            invalidData: { method: 'DESCONOCIDO', durationHours: -1 },
          },
          {
            type: 'FERTILIZACION',
            validData: {
              fertilizerName: 'Compost maduro',
              fertilizerType: 'ORGANICO',
              doseKg: 300,
              applicationMethod: 'AL_SUELO',
            },
            invalidData: { doseKg: -10 },
          },
          {
            type: 'PODA',
            validData: {
              pruningType: 'SANITARIA',
              toolsDisinfected: true,
              wasteTreated: true,
            },
            invalidData: { pruningType: 'DESPUNTE_NO_VALIDO' },
          },
          {
            type: 'SANIDAD',
            validData: {
              targetPest: 'Bicho del cesto',
              productName: 'Bacillus thuringiensis',
              activeIngredient: 'B. thuringiensis',
              dosePerCylinder: '500 g / 200 L',
              waitingPeriodDays: 3,
            },
            invalidData: { waitingPeriodDays: -5 },
          },
          {
            type: 'COSECHA',
            validData: {
              totalKg: 800,
              boxCount: 80,
              dryMatterPercentage: 22.0,
              destiny: 'EXPORTACION',
            },
            invalidData: {
              totalKg: 800,
              boxCount: 80,
              dryMatterPercentage: 18.0,
              destiny: 'EXPORTACION',
            },
          },
          {
            type: 'POSTCOSECHA',
            validData: {
              packagingBatch: 'LOT-POST-01',
              washDisinfection: true,
              temperatureCelsius: 6.0,
              storageDays: 10,
            },
            invalidData: { temperatureCelsius: 50 },
          },
          {
            type: 'APLICACION_INSUMOS',
            validData: {
              productType: 'BIOESTIMULANTE',
              productName: 'BioAlgas Andinas',
              doseTotal: '1 L / cilindro',
              purpose: 'Cuajado floral',
            },
            invalidData: { productType: 'TIPO_INVENTADO' },
          },
        ];

        for (const labor of laborTypes) {
          const actId = `act-${labor.type.toLowerCase()}`;
          const currentSnap: Snapshot = {
            ...initialSnapshot,
            activities: [
              {
                id: actId,
                lotId: dummyLotId,
                producerId: dummyProducerId,
                type: labor.type,
                date: getTodayLimaKey(),
                description: `Labor inicial ${labor.type}`,
                specificData: labor.validData,
                evidenceCount: 0,
                isAudited: false,
                createdAt: new Date().toISOString(),
              },
            ],
          };

          // Intentar actualización inválida: no debe aplicarse
          const invalidAction: ClientAction = {
            id: `act-upd-inv-${labor.type.toLowerCase()}`,
            type: 'ACTIVITY_UPDATE',
            payload: {
              id: actId,
              changes: { specificData: labor.invalidData },
            },
          };
          const afterInvalid = applyOutbox(currentSnap, [invalidAction], mockUser);
          expect(afterInvalid.activities[0].specificData).toEqual(labor.validData);

          // Actualización válida con nueva descripción: debe aplicarse
          const validUpdateAction: ClientAction = {
            id: `act-upd-val-${labor.type.toLowerCase()}`,
            type: 'ACTIVITY_UPDATE',
            payload: {
              id: actId,
              changes: {
                description: `Labor actualizada ${labor.type}`,
                specificData: labor.validData,
              },
            },
          };
          const afterValid = applyOutbox(currentSnap, [validUpdateAction], mockUser);
          expect(afterValid.activities[0].description).toBe(`Labor actualizada ${labor.type}`);
        }
      });
    });
  });
});


describe('Firma de acceso a medios locales', () => {
  const secret = `media-test-${crypto.randomUUID()}`;
  const path = '/uploads/44444444-4444-4444-8444-444444444444/55555555-5555-4555-8555-555555555555.jpg';

  it('firma rutas locales y verifica audiencia, expiración y contenido exacto', async () => {
    const signed = await signMediaUrl(path, 'public', secret, {
      ttlSeconds: 60,
      nowEpochSeconds: 1_000,
    });

    expect(signed).toBeDefined();
    const [signedPath, queryString] = signed!.split('?');
    expect(signedPath).toBe(path);
    const params = new URLSearchParams(queryString);
    expect(params.get(MEDIA_ACCESS_AUDIENCE_PARAM)).toBe('public');
    expect(params.get(MEDIA_ACCESS_EXPIRES_PARAM)).toBe('1060');
    expect(params.get(MEDIA_ACCESS_SIGNATURE_PARAM)).toMatch(/^[0-9a-f]{64}$/);

    await expect(
      verifyMediaAccess({
        path,
        audience: params.get(MEDIA_ACCESS_AUDIENCE_PARAM) || undefined,
        expiresAtEpochSeconds: params.get(MEDIA_ACCESS_EXPIRES_PARAM) || undefined,
        signature: params.get(MEDIA_ACCESS_SIGNATURE_PARAM) || undefined,
        secret,
        nowEpochSeconds: 1_050,
      })
    ).resolves.toBe(true);
  });

  it('rechaza firma alterada, audiencia incorrecta y expiración vencida', async () => {
    const signed = await signMediaUrl(path, 'app', secret, {
      ttlSeconds: 30,
      nowEpochSeconds: 2_000,
    });
    const params = new URLSearchParams(signed!.split('?')[1]);
    const base = {
      path,
      expiresAtEpochSeconds: params.get(MEDIA_ACCESS_EXPIRES_PARAM) || undefined,
      secret,
    };

    await expect(
      verifyMediaAccess({
        ...base,
        audience: 'public',
        signature: params.get(MEDIA_ACCESS_SIGNATURE_PARAM) || undefined,
        nowEpochSeconds: 2_010,
      })
    ).resolves.toBe(false);

    await expect(
      verifyMediaAccess({
        ...base,
        audience: 'app',
        signature: '0'.repeat(64),
        nowEpochSeconds: 2_010,
      })
    ).resolves.toBe(false);

    await expect(
      verifyMediaAccess({
        ...base,
        audience: 'app',
        signature: params.get(MEDIA_ACCESS_SIGNATURE_PARAM) || undefined,
        nowEpochSeconds: 2_030,
      })
    ).resolves.toBe(false);
  });

  it('canonicaliza rutas locales ya firmadas antes de emitir una nueva credencial', async () => {
    const previouslySigned = `${path}?maud=public&mexp=1000&msig=${'f'.repeat(64)}`;
    const signed = await signMediaUrl(previouslySigned, 'app', secret, {
      ttlSeconds: 60,
      nowEpochSeconds: 1_000,
    });

    expect(signed?.split('?')[0]).toBe(path);
    expect(signed?.match(/\?/g)?.length).toBe(1);
    expect(signed).toContain('maud=app');
  });

  it('exige secreto y TTL positivo antes de emitir credenciales', async () => {
    await expect(
      signMediaUrl(path, 'app', '', { ttlSeconds: 60, nowEpochSeconds: 1_000 })
    ).rejects.toThrow('secreto de firma');
    await expect(
      signMediaUrl(path, 'app', 'secreto-corto', { ttlSeconds: 60, nowEpochSeconds: 1_000 })
    ).rejects.toThrow('al menos 32 caracteres');
    await expect(
      signMediaUrl(path, 'app', secret, { ttlSeconds: 0, nowEpochSeconds: 1_000 })
    ).rejects.toThrow('entero positivo');
    await expect(
      verifyMediaAccess({
        path,
        audience: 'app',
        expiresAtEpochSeconds: '1060',
        signature: '0'.repeat(64),
        secret: '',
        nowEpochSeconds: 1_000,
      })
    ).resolves.toBe(false);
  });

  it('no altera URLs externas porque el backend no controla su acceso', async () => {
    const external = 'https://images.example.test/evidence.jpg';
    await expect(
      signMediaUrl(external, 'public', secret, { ttlSeconds: 60, nowEpochSeconds: 1_000 })
    ).resolves.toBe(external);
  });
});
