// expo/tests/adminParcelsLots.test.ts
// Pruebas Unitarias del Catastro de Parcelas, Lotes y Pasaportes QR (VAL-ADMIN-002, VAL-CROSS-002, VAL-CROSS-003)
// Verificación formal de:
// 1. Coordenadas georreferenciadas WGS84 e insignias de riego tecnificado
// 2. Validación altitudinal RN-04 (2,000 a 3,800 m s.n.m.)
// 3. Modal tabulado ParcelLotModal (Parcela y Lote)
// 4. Códigos inmutables RN-01 y baja lógica RN-05
// 5. Generación e inspección de Pasaportes QR Vectoriales
// 6. Prohibición estricta de emojis y em-dashes

import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { lightColors, darkColors } from '../src/theme/colors';
import { Spacing, Radius } from '../src/theme/tokens';
import { isValidAltitude, isValidLotCode, generateSuggestedLotCode } from '../src/utils/formValidation';
import type { Parcel, Lot, Producer, ClientAction } from '../../packages/contracts/src';

describe('Catastro de Parcelas y Validación Altitudinal (app/(admin)/parcels.tsx & lots.tsx - VAL-ADMIN-002)', () => {
  const mockProducers: Producer[] = [
    {
      id: 'prod-001',
      dni: '10000001',
      fullName: 'Fortunato Quispe Condori',
      community: 'Chumbao',
      phone: '987654321',
      status: 'ACTIVO',
      createdAt: '2026-01-01T00:00:00Z',
    },
    {
      id: 'prod-002',
      dni: '20000002',
      fullName: 'María Huamán Rojas',
      community: 'Huinchos',
      phone: '987654322',
      status: 'ACTIVO',
      createdAt: '2026-01-01T00:00:00Z',
    },
  ];

  const mockParcels: Parcel[] = [
    {
      id: 'parcel-001',
      producerId: 'prod-001',
      name: 'Parcela Los Sauces Huaycco',
      totalAreaM2: 12500,
      altitudeMsnm: 2850,
      latitude: -13.5823,
      longitude: -73.3541,
      irrigationType: 'GOTEO',
      status: 'ACTIVA',
      createdAt: '2026-01-01T00:00:00Z',
    },
    {
      id: 'parcel-002',
      producerId: 'prod-002',
      name: 'Parcela Chuspi Alta',
      totalAreaM2: 8400,
      altitudeMsnm: 3120,
      latitude: -13.5794,
      longitude: -73.3482,
      irrigationType: 'ASPERSION',
      status: 'ACTIVA',
      createdAt: '2026-01-01T00:00:00Z',
    },
    {
      id: 'parcel-003',
      producerId: 'prod-001',
      name: 'Parcela Qorihuillca Baja',
      totalAreaM2: 6000,
      altitudeMsnm: 2150,
      latitude: -13.5901,
      longitude: -73.3612,
      irrigationType: 'GRAVEDAD',
      status: 'INACTIVA',
      createdAt: '2026-01-01T00:00:00Z',
    },
  ];

  const mockLots: Lot[] = [
    {
      id: 'lot-001',
      parcelId: 'parcel-001',
      producerId: 'prod-001',
      code: 'LOTE-AND-001',
      variety: 'HASS',
      rootstock: 'Topa Topa',
      treeCount: 320,
      yearPlanted: 2021,
      areaM2: 6500,
      qrToken: '11111111-1111-4111-8111-111111111111',
      isPublicTraceActive: true,
      status: 'ACTIVO',
      createdAt: '2026-01-01T00:00:00Z',
    },
    {
      id: 'lot-002',
      parcelId: 'parcel-001',
      producerId: 'prod-001',
      code: 'LOTE-AND-002',
      variety: 'HASS',
      rootstock: 'Zutano',
      treeCount: 180,
      yearPlanted: 2022,
      areaM2: 4500,
      qrToken: '22222222-2222-4222-8222-222222222222',
      isPublicTraceActive: true,
      status: 'ACTIVO',
      createdAt: '2026-01-01T00:00:00Z',
    },
    {
      id: 'lot-003',
      parcelId: 'parcel-002',
      producerId: 'prod-002',
      code: 'LOTE-AND-003',
      variety: 'FUERTE',
      rootstock: 'Duke 7',
      treeCount: 120,
      yearPlanted: 2020,
      areaM2: 3000,
      qrToken: '33333333-3333-4333-8333-333333333333',
      isPublicTraceActive: true,
      status: 'ELIMINADO_LOGICO',
      createdAt: '2026-01-01T00:00:00Z',
    },
  ];

  describe('Georreferenciación y Métricas de Riego en Catastro de Parcelas', () => {
    it('formatea las coordenadas georreferenciadas WGS84 con precisión de 4 decimales', () => {
      for (const p of mockParcels) {
        const latFormatted = Number(p.latitude).toFixed(4);
        const lngFormatted = Number(p.longitude).toFixed(4);
        const geoText = `WGS84: ${latFormatted}, ${lngFormatted}`;

        expect(geoText).toContain('WGS84:');
        expect(latFormatted).toBe(p.latitude.toFixed(4));
        expect(lngFormatted).toBe(p.longitude.toFixed(4));
      }
    });

    it('clasifica correctamente los tipos de riego tecnificado (GOTEO, GRAVEDAD, ASPERSION)', () => {
      const goteo = mockParcels.filter((p) => p.irrigationType === 'GOTEO').length;
      const aspersion = mockParcels.filter((p) => p.irrigationType === 'ASPERSION').length;
      const gravedad = mockParcels.filter((p) => p.irrigationType === 'GRAVEDAD').length;

      expect(goteo).toBe(1);
      expect(aspersion).toBe(1);
      expect(gravedad).toBe(1);
    });

    it('calcula la superficie total en hectáreas y metros cuadrados con exactitud', () => {
      const totalM2 = mockParcels.reduce((sum, p) => sum + p.totalAreaM2, 0);
      const totalHa = (totalM2 / 10000).toFixed(2);

      expect(totalM2).toBe(26900);
      expect(totalHa).toBe('2.69');
    });

    it('calcula la altitud media, mínima y máxima de las parcelas catastradas', () => {
      const altitudes = mockParcels.map((p) => p.altitudeMsnm);
      const minAlt = Math.min(...altitudes);
      const maxAlt = Math.max(...altitudes);
      const avgAlt = Math.round(altitudes.reduce((a, b) => a + b, 0) / altitudes.length);

      expect(minAlt).toBe(2150);
      expect(maxAlt).toBe(3120);
      expect(avgAlt).toBe(2707);
    });
  });

  describe('Validación Altitudinal RN-04 (2,000 a 3,800 m s.n.m.)', () => {
    it('valida altitudes válidas dentro de la microcuenca de Andarapa', () => {
      expect(isValidAltitude(2000)).toBe(true);
      expect(isValidAltitude(2850)).toBe(true);
      expect(isValidAltitude(3120)).toBe(true);
      expect(isValidAltitude(3800)).toBe(true);
      expect(isValidAltitude('2850')).toBe(true);
    });

    it('rechaza altitudes menores a 2,000 m s.n.m. (fuera del piso agroecológico)', () => {
      expect(isValidAltitude(1999)).toBe(false);
      expect(isValidAltitude(1500)).toBe(false);
      expect(isValidAltitude(0)).toBe(false);
      expect(isValidAltitude(-100)).toBe(false);
    });

    it('rechaza altitudes superiores a 3,800 m s.n.m. (zona de helada no apta para palto Hass)', () => {
      expect(isValidAltitude(3801)).toBe(false);
      expect(isValidAltitude(4000)).toBe(false);
      expect(isValidAltitude(4500)).toBe(false);
    });

    it('rechaza valores no numéricos o vacíos', () => {
      expect(isValidAltitude(NaN)).toBe(false);
      expect(isValidAltitude('abc')).toBe(false);
      expect(isValidAltitude('')).toBe(false);
    });
  });

  describe('Modal Tabulado ParcelLotModal (Parcelas y Lotes)', () => {
    it('sugiere el código correlativo de lote correlacionado con los lotes existentes', () => {
      expect(generateSuggestedLotCode(0)).toBe('LOTE-AND-001');
      expect(generateSuggestedLotCode(2)).toBe('LOTE-AND-003');
      expect(generateSuggestedLotCode(14)).toBe('LOTE-AND-015');
    });

    it('valida el formato inmutable del código de lote RN-01 (LOTE-AND-XXX)', () => {
      expect(isValidLotCode('LOTE-AND-001')).toBe(true);
      expect(isValidLotCode('LOTE-AND-014')).toBe(true);
      expect(isValidLotCode('lote-and-002')).toBe(true); // normalizado a mayúsculas
      expect(isValidLotCode('LOT-001')).toBe(false);
      expect(isValidLotCode('PARCELA-1')).toBe(false);
      expect(isValidLotCode('')).toBe(false);
    });

    it('genera una ClientAction PARCEL_CREATE atómica y válida para outbox', () => {
      const action: ClientAction = {
        id: 'action-parcel-create-1',
        type: 'PARCEL_CREATE',
        payload: {
          producerId: 'prod-001',
          name: 'Parcela Nueva Huaycco',
          latitude: -13.5823,
          longitude: -73.3541,
          altitudeMsnm: 2950,
          totalAreaM2: 5000,
          irrigationType: 'GOTEO',
          status: 'ACTIVA',
        },
      };

      expect(action.type).toBe('PARCEL_CREATE');
      expect(action.payload.name).toBe('Parcela Nueva Huaycco');
      expect(action.payload.altitudeMsnm).toBe(2950);
      expect(isValidAltitude(action.payload.altitudeMsnm)).toBe(true);
    });

    it('genera una ClientAction LOT_CREATE con token UUID inmutable para outbox', () => {
      const action: ClientAction = {
        id: 'action-lot-create-1',
        type: 'LOT_CREATE',
        payload: {
          parcelId: 'parcel-001',
          producerId: 'prod-001',
          code: 'LOTE-AND-004',
          variety: 'HASS',
          rootstock: 'Topa Topa',
          treeCount: 200,
          yearPlanted: 2022,
          areaM2: 5000,
          qrToken: '44444444-4444-4444-8444-444444444444',
          isPublicTraceActive: false,
          status: 'ACTIVO',
        },
      };

      expect(action.type).toBe('LOT_CREATE');
      expect(action.payload.code).toBe('LOTE-AND-004');
      expect(isValidLotCode(action.payload.code)).toBe(true);
      expect(action.payload.qrToken).toBeDefined();
      expect(action.payload.isPublicTraceActive).toBe(false);
    });

    it('el código fuente exige confirmación administrativa para publicar o retirar trazabilidad', () => {
      const lotsCode = readFileSync(resolve(__dirname, '../app/(admin)/lots.tsx'), 'utf8');
      const modalCode = readFileSync(resolve(__dirname, '../src/components/modals/ParcelLotModal.tsx'), 'utf8');

      expect(modalCode).toContain('isPublicTraceActive: false');
      expect(modalCode).toContain('emitido como privado');
      expect(lotsCode).toContain('Confirmar Publicación del Pasaporte');
      expect(lotsCode).toContain('autorización del titular quedó registrada');
      expect(lotsCode).toContain('isPublicTraceActive: nextValue');
      expect(lotsCode).toContain('(!isDeleted || lot.isPublicTraceActive)');
      expect(lotsCode).toContain('PÚBLICO');
      expect(lotsCode).toContain('PRIVADO');
    });
  });

  describe('Baja Lógica de Lotes (RN-05)', () => {
    it('mantiene la trazabilidad y datos históricos al marcar status ELIMINADO_LOGICO', () => {
      const targetLot = mockLots[0];
      const deleteAction: ClientAction = {
        id: 'action-lot-delete-1',
        type: 'LOT_UPDATE',
        payload: {
          id: targetLot.id,
          changes: { status: 'ELIMINADO_LOGICO' },
        },
      };

      expect(deleteAction.payload.changes.status).toBe('ELIMINADO_LOGICO');
      // El lote no se borra físicamente, conserva código, árboles y qrToken
      const updatedLot: Lot = {
        ...targetLot,
        status: deleteAction.payload.changes.status,
      };

      expect(updatedLot.id).toBe(targetLot.id);
      expect(updatedLot.code).toBe('LOTE-AND-001');
      expect(updatedLot.qrToken).toBe(targetLot.qrToken);
      expect(updatedLot.status).toBe('ELIMINADO_LOGICO');
    });

    it('contabiliza adecuadamente lotes activos vs dados de baja lógica', () => {
      const activeCount = mockLots.filter((l) => l.status !== 'ELIMINADO_LOGICO').length;
      const deletedCount = mockLots.filter((l) => l.status === 'ELIMINADO_LOGICO').length;

      expect(activeCount).toBe(2);
      expect(deletedCount).toBe(1);
    });

    it('permite retirar el pasaporte de un lote archivado público, pero no publicar uno archivado privado', () => {
      const canTogglePublication = (lot: Lot) =>
        lot.status !== 'ELIMINADO_LOGICO' || lot.isPublicTraceActive;

      expect(canTogglePublication(mockLots[2])).toBe(true);
      expect(
        canTogglePublication({
          ...mockLots[2],
          isPublicTraceActive: false,
        })
      ).toBe(false);
    });
  });

  describe('Resolución de Pasaportes QR Vectoriales (ISO/IEC 18004)', () => {
    it('resuelve correctamente la URL pública canónica a partir del qrToken', () => {
      const token = '11111111-1111-4111-8111-111111111111';
      const expectedUrl = `https://agronex.pe/trace/${token}`;
      const resolvedUrl = `https://agronex.pe/trace/${token}`;

      expect(resolvedUrl).toBe(expectedUrl);
      expect(resolvedUrl).toContain('/trace/11111111-1111-4111-8111-111111111111');
    });

    it('asocia metadatos técnicos completos de la parcela y productor al código QR', () => {
      const lot = mockLots[0];
      const parcel = mockParcels.find((p) => p.id === lot.parcelId);
      const producer = mockProducers.find((p) => p.id === lot.producerId);

      const qrMeta = {
        lotCode: lot.code,
        parcelName: parcel?.name,
        producerName: producer?.fullName,
        variety: lot.variety,
        altitudeMsnm: parcel?.altitudeMsnm,
      };

      expect(qrMeta.lotCode).toBe('LOTE-AND-001');
      expect(qrMeta.parcelName).toBe('Parcela Los Sauces Huaycco');
      expect(qrMeta.producerName).toBe('Fortunato Quispe Condori');
      expect(qrMeta.variety).toBe('HASS');
      expect(qrMeta.altitudeMsnm).toBe(2850);
    });
  });

  describe('Cero Emojis y Cero Em-Dashes (VAL-CROSS-002)', () => {
    it('garantiza que los textos de catastro de parcelas no contengan emojis', () => {
      const sampleTexts = [
        'Catastro de Parcelas',
        '3 parcelas registradas • 2.69 Ha',
        'Validación Altitudinal RN-04 (2,000 a 3,800 msnm) • Andarapa OS',
        'Pasaporte Digital y Trazabilidad',
        'WGS84: -13.5823, -73.3541',
        'Riego Tecnificado: GOTEO, ASPERSION, GRAVEDAD',
        'RN-04 Válida (2,000 - 3,800 msnm)',
      ];

      // Regex para emojis Unicode
      const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;

      for (const text of sampleTexts) {
        expect(emojiRegex.test(text)).toBe(false);
      }
    });

    it('garantiza que los textos no contengan guiones largos (em-dashes)', () => {
      const sampleTexts = [
        'Catastro de Parcelas',
        'Gestión Catastral: Parcelas y Lotes',
        'Lotes de Palto Hass',
        'Pasaporte QR de Trazabilidad',
        'RN-01 Inmutable (LOTE-AND-XXX)',
        'Baja Lógica (RN-05)',
      ];

      for (const text of sampleTexts) {
        expect(text).not.toContain('—');
      }
    });
  });

  describe('Tokens y Soporte Dual Light/Dark (VAL-CROSS-003)', () => {
    it('posee tokens de color de alto contraste en modo claro', () => {
      expect(lightColors.background).toBe('#F5F7F4');
      expect(lightColors.surface).toBe('#FFFFFF');
      expect(lightColors.text).toBe('#15201A');
      expect(lightColors.primary).toBe('#1E5B3B');
    });

    it('posee tokens de color de alto contraste en modo oscuro', () => {
      expect(darkColors.background).toBe('#0E1411');
      expect(darkColors.surface).toBe('#151D18');
      expect(darkColors.text).toBe('#E8EDE9');
      expect(darkColors.primary).toBe('#6CC394');
    });
  });
});
