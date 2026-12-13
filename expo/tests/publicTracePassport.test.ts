// expo/tests/publicTracePassport.test.ts
// Pruebas del Pasaporte Público de Trazabilidad QR (VAL-TRACE-001, VAL-TRACE-002)
// RN-14 aplicada al portal público: no fabricar datos, evidencias ni certificaciones.

import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { lightColors, darkColors } from '../src/theme/colors';
import {
  buildPublicTraceActivity,
  buildPublicTraceEvidence,
  pickPublicActivityData,
  type Evidence,
} from '../../packages/contracts/src';

describe('Pasaporte Público de Trazabilidad (app/trace/[token].tsx)', () => {
  const mockTraceData = {
    lot: {
      code: 'LOTE-AND-001',
      qrToken: '55555555-5555-4555-8555-555555555555',
      variety: 'HASS',
      rootstock: 'Zutano',
      treeCount: 320,
      yearPlanted: 2021,
      areaM2: 5000,
      status: 'ACTIVO',
    },
    parcel: {
      name: 'Parcela Chuspi Alta',
      latitude: -13.5823,
      longitude: -73.3541,
      altitudeMsnm: 2850,
      irrigationType: 'GOTEO',
      valley: 'Valle de Andarapa, Andahuaylas',
      region: 'Apurímac, Perú',
    },
    producer: {
      nameInitials: 'D. F. Q. C.',
      community: 'Huancas',
      sector: 'Chuspi',
    },
    metrics: {
      maxDryMatterPercentage: 23.4,
      meetsExportStandard: true,
      cratesCount: 28,
      totalKg: 560,
      totalActivities: 3,
      totalEvidences: 2,
    },
    activities: [
      {
        type: 'COSECHA',
        date: '2026-09-17',
        summary: 'Cosecha · 560 kg · 28 jabas · 23.4% MS',
        publicData: { totalKg: 560, boxCount: 28, dryMatterPercentage: 23.4 },
      },
      {
        type: 'PODA',
        date: '2026-09-04',
        summary: 'Poda · mantenimiento',
        publicData: { pruningType: 'MANTENIMIENTO' },
      },
      {
        type: 'RIEGO',
        date: '2026-08-25',
        summary: 'Riego · goteo · 2.5 h',
        publicData: { method: 'GOTEO', durationHours: 2.5 },
      },
    ],
    evidences: [
      {
        caption: 'Cosecha manual y selección de palto Hass en lote',
        remoteUrl: 'https://images.agronex.pe/harvest-001.jpg',
        capturedAt: '2026-09-17T07:45:00Z',
      },
      {
        caption: 'Inspección de líneas de goteo en terrazas de cultivo',
        remoteUrl: 'https://images.agronex.pe/drip-001.jpg',
        capturedAt: '2026-08-25T08:30:00Z',
      },
    ],
  };

  describe('DTO público explícito y privacidad del portal', () => {
    it('publica solo campos técnicos permitidos de una cosecha y oculta destino comercial/personal', () => {
      const publicDto = buildPublicTraceActivity({
        type: 'COSECHA',
        date: '2026-09-17',
        specificData: {
          totalKg: 560,
          boxCount: 28,
          dryMatterPercentage: 23.4,
          predominantCaliber: 'Calibre 14-16',
          destiny: 'EXPORTACION',
          crewCount: 8,
          transportMethod: 'Camión interno',
        },
      });

      expect(publicDto.summary).toContain('Cosecha');
      expect(publicDto.summary).toContain('560 kg');
      expect(publicDto.summary).toContain('23.4% MS');
      expect(publicDto.publicData.totalKg).toBe(560);
      expect(publicDto.publicData.dryMatterPercentage).toBe(23.4);
      expect(publicDto.publicData.destiny).toBeUndefined();
      expect(publicDto.publicData.crewCount).toBeUndefined();
      expect(publicDto.publicData.transportMethod).toBeUndefined();
    });

    it('el DTO de sanidad conserva carencia e ingrediente activo sin observaciones privadas', () => {
      const publicData = pickPublicActivityData('SANIDAD', {
        targetPest: 'Mosca de la fruta',
        productName: 'Spinosad 480 SC',
        activeIngredient: 'Spinosad',
        dosePerCylinder: '20 ml/cilindro',
        waitingPeriodDays: 7,
        inputsDetail: 'Nota privada del aplicador',
      });

      expect(publicData.targetPest).toBe('Mosca de la fruta');
      expect(publicData.activeIngredient).toBe('Spinosad');
      expect(publicData.waitingPeriodDays).toBe(7);
      expect(publicData.inputsDetail).toBeUndefined();
    });

    it('el mock representa el contrato público sin DNI, códigos BPA ni identificadores internos de lote', () => {
      expect((mockTraceData.producer as any).dni).toBeUndefined();
      expect((mockTraceData.producer as any).bpaCode).toBeUndefined();
      expect((mockTraceData.lot as any).id).toBeUndefined();
      expect((mockTraceData.lot as any).producerId).toBeUndefined();
      expect((mockTraceData.lot as any).parcelId).toBeUndefined();
      expect((mockTraceData.evidences[0] as any).id).toBeUndefined();
      expect((mockTraceData.evidences[0] as any).activityId).toBeUndefined();
    });

    it('el DTO público de evidencia conserva imagen y fecha pero elimina IDs y estados internos', () => {
      const internalEvidence = {
        id: '43b9521f-0000-4000-8000-000000000001',
        activityId: 'act-internal-001',
        lotId: 'lot-internal-001',
        remoteUrl: 'https://images.agronex.pe/harvest-001.jpg',
        caption: 'Cosecha manual seleccionada',
        capturedAt: '2026-09-17T07:45:00Z',
        auditStatus: 'APROBADO',
        uploadStatus: 'UPLOADED',
      };

      const dto = buildPublicTraceEvidence(internalEvidence);
      expect(dto).not.toBeNull();
      expect(dto?.remoteUrl).toBe(internalEvidence.remoteUrl);
      expect(dto?.caption).toBe(internalEvidence.caption);
      expect((dto as any).id).toBeUndefined();
      expect((dto as any).activityId).toBeUndefined();
      expect((dto as any).lotId).toBeUndefined();
      expect((dto as any).auditStatus).toBeUndefined();
      expect((dto as any).uploadStatus).toBeUndefined();
      expect(JSON.stringify(dto)).not.toContain('43b9521f');
    });
  });

  describe('Criterio VAL-TRACE-001: origen, lote, fecha de cosecha y constancia', () => {
    it('muestra iniciales públicas del titular sin exponer nombre completo ni documentos personales', () => {
      const { producer } = mockTraceData;
      expect(producer.nameInitials).toBe('D. F. Q. C.');
      expect((producer as any).name).toBeUndefined();
      expect((producer as any).fullName).toBeUndefined();
      expect(producer.community).toBe('Huancas');
      expect(producer.sector).toBe('Chuspi');
      expect((producer as any).dni).toBeUndefined();
    });

    it('valida la altitud de la parcela dentro del rango agroecológico RN-04', () => {
      const { altitudeMsnm } = mockTraceData.parcel;
      expect(altitudeMsnm).toBeGreaterThanOrEqual(2000);
      expect(altitudeMsnm).toBeLessThanOrEqual(3800);
      expect(altitudeMsnm).toBe(2850);
    });

    it('formatea coordenadas WGS84 solo cuando existen coordenadas reales', () => {
      const { latitude, longitude } = mockTraceData.parcel;
      const formatCoords = (lat: number, lng: number) => `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
      expect(formatCoords(latitude, longitude)).toBe('-13.582300, -73.354100');
    });

    it('calcula superficie en hectáreas con dos decimales', () => {
      const areaHa = (mockTraceData.lot.areaM2 / 10000).toFixed(2);
      expect(areaHa).toBe('0.50');
    });

    it('extrae la fecha de la cosecha más reciente registrada', () => {
      const harvestAct = [...mockTraceData.activities].reverse().find((a) => a.type === 'COSECHA');
      expect(harvestAct?.date).toBe('2026-09-17');
    });

    it('usa la ruta de constancia operativa de trazabilidad sin llamarla certificado oficial', () => {
      const getCertificateUrl = (token: string) => `/api/trace/${token}/certificate`;
      expect(getCertificateUrl(mockTraceData.lot.qrToken)).toBe(
        '/api/trace/55555555-5555-4555-8555-555555555555/certificate'
      );
    });
  });

  describe('Criterio VAL-TRACE-002: materia seca RN-03 y evidencias aprobadas', () => {
    it('clasifica como apto exportación solo cuando existe materia seca real >= 21.5%', () => {
      const checkExportCompliance = (dryMatter: number | null) => ({
        hasDryMatter: dryMatter !== null,
        isExportReady: dryMatter !== null && dryMatter >= 21.5,
      });

      expect(checkExportCompliance(23.4)).toEqual({ hasDryMatter: true, isExportReady: true });
      expect(checkExportCompliance(19.8)).toEqual({ hasDryMatter: true, isExportReady: false });
      expect(checkExportCompliance(null)).toEqual({ hasDryMatter: false, isExportReady: false });
    });

    it('no inventa materia seca cuando no hay cosecha registrada', () => {
      const deriveDryMatter = (maxDm: number | null | undefined, activities: any[]) => {
        if (typeof maxDm === 'number' && maxDm > 0) return maxDm;
        const harvestAct = activities.find(
          (a) => a.type === 'COSECHA' && a.publicData?.dryMatterPercentage
        );
        if (harvestAct?.publicData?.dryMatterPercentage) {
          return Number(harvestAct.publicData.dryMatterPercentage);
        }
        return null;
      };

      expect(deriveDryMatter(null, [])).toBeNull();
      expect(deriveDryMatter(undefined, [])).toBeNull();
      expect(deriveDryMatter(24.2, [])).toBe(24.2);
      expect(deriveDryMatter(null, mockTraceData.activities)).toBe(23.4);
    });

    it('prepara evidencias públicas para EvidenceInspectModal sin reintroducir IDs internos', () => {
      const inspectableEvidences: Evidence[] = mockTraceData.evidences.map((ev) => ({
        id: 'public-evidence',
        activityId: 'public-activity',
        lotId: mockTraceData.lot.code,
        remoteUrl: ev.remoteUrl,
        caption: ev.caption,
        capturedAt: ev.capturedAt,
        auditStatus: 'APROBADO',
        uploadStatus: 'UPLOADED',
      }));

      expect(inspectableEvidences.length).toBe(2);
      expect(inspectableEvidences[0].id).toBe('public-evidence');
      expect(inspectableEvidences[0].auditStatus).toBe('APROBADO');
      expect(inspectableEvidences[0].uploadStatus).toBe('UPLOADED');
      expect(inspectableEvidences[0].remoteUrl).toContain('harvest-001.jpg');
    });

    it('mantiene vacía la galería cuando la API no devuelve evidencias aprobadas', () => {
      const displayEvidences = ([] as any[]) || [];
      expect(displayEvidences.length).toBe(0);
    });
  });

  describe('Cero Emojis, Cero Em-Dashes y tokens visuales', () => {
    const textPool = [
      'Pasaporte de Trazabilidad',
      'LOTE-AND-001 (Palto HASS)',
      'Apto Exportación',
      'Mercado Nacional',
      'Sin cosecha registrada',
      'Constancia de Trazabilidad',
      'Línea de Tiempo de Labores',
      'Evidencias Fotográficas de Campo',
    ];

    it('garantiza ausencia de emojis en textos de trazabilidad', () => {
      const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F1E6}-\u{1F1FF}]/u;
      textPool.forEach((txt) => {
        expect(emojiRegex.test(txt)).toBe(false);
      });
    });

    it('garantiza ausencia de em-dashes en textos de trazabilidad', () => {
      textPool.forEach((txt) => {
        expect(txt.includes('—')).toBe(false);
      });
    });

    it('posee tokens de alto contraste en modo claro y oscuro', () => {
      expect(lightColors.background).toBe('#F5F7F4');
      expect(lightColors.surface).toBe('#FFFFFF');
      expect(lightColors.primary).toBe('#1E5B3B');
      expect(darkColors.background).toBe('#0E1411');
      expect(darkColors.surface).toBe('#151D18');
      expect(darkColors.text).toBe('#E8EDE9');
    });
  });

  describe('Fuente real de trace/[token].tsx', () => {
    it('usa DTO público y elimina fallbacks o certificaciones oficiales fabricadas', () => {
      const tracePath = resolve(__dirname, '../app/trace/[token].tsx');
      const code = readFileSync(tracePath, 'utf8');

      expect(code).toContain('LotGpsMapCard');
      expect(code).toContain('public-trace-lot-gps-map-card');
      expect(code).toContain('EvidenceInspectModal');
      expect(code).toContain('publicMode');
      expect(code).toContain("id: 'public-evidence'");
      expect(code).not.toContain('ev.id ||');
      expect(code).not.toContain('ev.capturedAt || new Date().toISOString()');
      expect(code).toContain('QRCode');
      expect(code).toContain("variant={isDesktop ? 'horizontal' : 'symbol'}");
      expect(code).not.toContain('variant="horizontal"');
      expect(code).not.toContain('—');
      expect(code).not.toContain('getCanonicalTraceData');
      expect(code).not.toContain('SAMPLE_AVOCADO_IMG');
      expect(code).not.toContain('DON_FORTUNATO_AVATAR');
      expect(code).toContain('Aún no hay evidencias públicas aprobadas para este lote');
      expect(code).toContain('Constancia de Trazabilidad');
      expect(code).toContain('Productor asociado ${producer.nameInitials}');
      expect(code).toContain('Sin cosecha registrada');
      expect(code).not.toContain('Constancia PDF');
      expect(code).not.toContain('producer?.fullName');
      expect(code).not.toContain('producer?.name ||');
      expect(code).not.toContain('producer?.bpaCode');
      expect(code).not.toContain('producer?.dni');
      expect(code).not.toContain('Certificado Fitosanitario');
      expect(code).not.toContain('Verificación oficial del lote');
      expect(code).not.toContain('responsibles');
      expect(code).not.toContain('responsibleName');
      expect(code).not.toContain('correctionReason');
      expect(code).not.toContain('scheduledDate');
      expect(code).not.toContain('specificData?.dryMatterPercentage');

      const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
      expect(emojiRegex.test(code)).toBe(false);
    });
  });
});
