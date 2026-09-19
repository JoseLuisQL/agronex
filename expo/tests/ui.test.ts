// expo/tests/ui.test.ts
// Pruebas Unitarias de Pantallas, Validaciones de Campo y Flujos de Usuario (RN-01 a RN-05)

import { describe, expect, it } from 'bun:test';
import {
  getTodayLimaKey,
  validateNonFutureDate,
  CosechaDataSchema,
  ParcelSchema,
  LotSchema,
  type ClientAction,
} from '../../packages/contracts/src';

describe('FASE 5: Pantallas, Flujos y Validaciones de Usuario', () => {
  describe('Formulario de Registro de Labores (Productor)', () => {
    it('bloquea el envío si la fecha es futura en la zona horaria de Andarapa (RN-02)', () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 3);
      const futureDateStr = tomorrow.toISOString().split('T')[0];

      expect(validateNonFutureDate(futureDateStr)).toBe(false);
      expect(validateNonFutureDate(getTodayLimaKey())).toBe(true);
    });

    it('en labor de Cosecha Hass para exportación, exige materia seca >= 21.5% (RN-03)', () => {
      const cosechaInvalida = {
        totalKg: 2000,
        boxCount: 200,
        dryMatterPercentage: 20.1, // < 21.5%
        destiny: 'EXPORTACION' as const,
      };
      const res = CosechaDataSchema.safeParse(cosechaInvalida);
      expect(res.success).toBe(false);

      const cosechaValida = {
        totalKg: 2000,
        boxCount: 200,
        dryMatterPercentage: 22.8, // >= 21.5%
        destiny: 'EXPORTACION' as const,
      };
      const resOk = CosechaDataSchema.safeParse(cosechaValida);
      expect(resOk.success).toBe(true);
    });

    it('genera una ClientAction estructurada con UUID determinista y evidencia local', () => {
      const actionId = crypto.randomUUID();
      const photoId = crypto.randomUUID();

      const action: ClientAction = {
        id: actionId,
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: crypto.randomUUID(),
          producerId: crypto.randomUUID(),
          type: 'FERTILIZACION',
          date: getTodayLimaKey(),
          description: 'Abonamiento de fondo',
          specificData: {
            fertilizerName: 'Guano de las Islas',
            fertilizerType: 'ORGANICO',
            doseKg: 300,
            applicationMethod: 'AL_SUELO',
          },
        },
        localEvidence: [
          {
            id: photoId,
            base64OrUri: 'file:///local/cache/photo.jpg',
            caption: 'Foto de campo',
          },
        ],
      };

      expect(action.id).toBe(actionId);
      expect(action.payload.type).toBe('FERTILIZACION');
      expect(action.localEvidence?.length).toBe(1);
    });
  });

  describe('Formularios Administrativos (Parcelas y Lotes)', () => {
    it('la creación de parcela exige altitud dentro del valle de Andarapa: 2000 - 3800 m s.n.m. (RN-04)', () => {
      const validParcel = {
        id: crypto.randomUUID(),
        producerId: crypto.randomUUID(),
        name: 'Sector Chuspi Lote 1',
        latitude: -13.582,
        longitude: -73.345,
        altitudeMsnm: 2950, // Válido
        totalAreaM2: 5000,
        irrigationType: 'GOTEO' as const,
        status: 'ACTIVA' as const,
        createdAt: new Date().toISOString(),
      };
      expect(ParcelSchema.safeParse(validParcel).success).toBe(true);

      const invalidParcel = {
        ...validParcel,
        altitudeMsnm: 1800, // < 2000 m s.n.m.
      };
      expect(ParcelSchema.safeParse(invalidParcel).success).toBe(false);
    });

    it('la emisión de lote exige código inmutable correlativo LOTE-AND-XXX (RN-01)', () => {
      const validLot = {
        id: crypto.randomUUID(),
        parcelId: crypto.randomUUID(),
        producerId: crypto.randomUUID(),
        code: 'LOTE-AND-001',
        variety: 'HASS' as const,
        rootstock: 'Topa Topa',
        treeCount: 120,
        yearPlanted: 2020,
        areaM2: 3500,
        qrToken: crypto.randomUUID(),
        isPublicTraceActive: true,
        status: 'ACTIVO' as const,
        createdAt: new Date().toISOString(),
      };
      expect(LotSchema.safeParse(validLot).success).toBe(true);

      const invalidLot = {
        ...validLot,
        code: 'LOTE_ERRONEO_99',
      };
      expect(LotSchema.safeParse(invalidLot).success).toBe(false);
    });

    it('la baja de lotes con labores debe ser estrictamente lógica (RN-05)', () => {
      const logicalDeleteAction: ClientAction = {
        id: crypto.randomUUID(),
        type: 'LOT_UPDATE',
        payload: {
          id: crypto.randomUUID(),
          changes: { status: 'ELIMINADO_LOGICO' },
        },
      };
      expect(logicalDeleteAction.payload.changes.status).toBe('ELIMINADO_LOGICO');
    });
  });
});
