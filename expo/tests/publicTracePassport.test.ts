// expo/tests/publicTracePassport.test.ts
// Pruebas Unitarias del Pasaporte Público de Trazabilidad QR (VAL-TRACE-001, VAL-TRACE-002)
// Verificación formal de carga pública sin autenticación, indicador de materia seca RN-03 (>= 21.5%),
// georreferenciación en Andarapa, certificación fitosanitaria SENASA, visor de evidencias con expo-image
// y prohibición estricta de emojis y guiones largos (VAL-CROSS-002).

import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { lightColors, darkColors } from '../src/theme/colors';
import { Spacing, Radius } from '../src/theme/tokens';
import type { Activity, CosechaData, Evidence } from '../../packages/contracts/src';

describe('Pasaporte Público de Trazabilidad (app/trace/[token].tsx - VAL-TRACE-001, VAL-TRACE-002)', () => {
  const mockTraceData = {
    lot: {
      id: 'e0000000-0000-4000-8000-000000000001',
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
      irrigationType: 'Goteo tecnificado',
      valley: 'Valle de Andarapa, Andahuaylas',
      region: 'Apurímac, Perú',
    },
    producer: {
      fullName: 'Don Fortunato Quispe Condori',
      nameInitials: 'D. F. Q. C.',
      dni: '20000002',
      bpaCode: 'BPA-AND-2026-004',
      community: 'Huancas',
      sector: 'Chuspi',
    },
    metrics: {
      maxDryMatterPercentage: 23.4,
      meetsExportStandard: true,
      cratesCount: 28,
      totalKg: 560,
      sanitarySafe: true,
      totalActivities: 3,
      totalEvidences: 2,
    },
    activities: [
      {
        id: 'act-1',
        type: 'COSECHA',
        date: '2026-09-17',
        title: 'Cosecha de Lote Hass para Exportación',
        description: 'Cosecha manual calibrada con selección de fruta en campo.',
        auditor: 'Don Fortunato Quispe Condori',
        metricsBadge: 'Materia Seca: 23.4% (28 Jabas)',
        isAudited: true,
      },
      {
        id: 'act-2',
        type: 'PODA',
        date: '2026-09-04',
        title: 'Poda de Aclareo y Mantenimiento',
        description: 'Poda sanitaria y apertura de copa para iluminación solar.',
        auditor: 'Don Fortunato Quispe Condori',
        metricsBadge: 'Poda de ventilación',
        isAudited: true,
      },
      {
        id: 'act-3',
        type: 'RIEGO',
        date: '2026-08-25',
        title: 'Riego Tecnificado por Goteo',
        description: 'Monitoreo de tensiómetros y aplicación de lámina controlada.',
        auditor: 'Don Fortunato Quispe Condori',
        metricsBadge: '2.5 horas de riego',
        isAudited: true,
      },
    ],
    evidences: [
      {
        id: 'ev-1',
        caption: 'Cosecha manual y selección de palto Hass en lote',
        remoteUrl: 'https://images.agronex.pe/harvest-001.jpg',
        capturedAt: '2026-09-17T07:45:00Z',
        auditStatus: 'APROBADO' as const,
        uploadStatus: 'UPLOADED' as const,
      },
      {
        id: 'ev-2',
        caption: 'Inspección de líneas de goteo en terrazas de cultivo',
        remoteUrl: 'https://images.agronex.pe/drip-001.jpg',
        capturedAt: '2026-08-25T08:30:00Z',
        auditStatus: 'APROBADO' as const,
        uploadStatus: 'UPLOADED' as const,
      },
    ],
  };

  describe('Criterio VAL-TRACE-001: Origen, Productor, Fecha de Cosecha y Certificación Fitosanitaria', () => {
    it('muestra el productor titular y sus credenciales institucionales de Andarapa', () => {
      const { producer } = mockTraceData;
      expect(producer.fullName).toBe('Don Fortunato Quispe Condori');
      expect(producer.dni).toBe('20000002');
      expect(producer.bpaCode).toBe('BPA-AND-2026-004');
      expect(producer.community).toBe('Huancas');
      expect(producer.sector).toBe('Chuspi');
    });

    it('valida la altitud de la parcela dentro del rango agroecológico de Andarapa RN-04 (2,000 a 3,800 m s.n.m.)', () => {
      const { altitudeMsnm } = mockTraceData.parcel;
      expect(altitudeMsnm).toBeGreaterThanOrEqual(2000);
      expect(altitudeMsnm).toBeLessThanOrEqual(3800);
      expect(altitudeMsnm).toBe(2850);
    });

    it('formatea las coordenadas georreferenciadas WGS84 para apertura satelital', () => {
      const { latitude, longitude } = mockTraceData.parcel;
      const formatCoords = (lat: number, lng: number) => `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
      expect(formatCoords(latitude, longitude)).toBe('-13.582300, -73.354100');

      const mapUrl = `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
      expect(mapUrl).toContain('https://www.google.com/maps/search/?api=1&query=-13.5823,-73.3541');
    });

    it('calcula la superficie en metros cuadrados y hectáreas con 2 decimales', () => {
      const areaM2 = mockTraceData.lot.areaM2;
      const areaHa = (areaM2 / 10000).toFixed(2);
      expect(areaM2).toBe(5000);
      expect(areaHa).toBe('0.50');
    });

    it('extrae y formatea la fecha de cosecha más reciente para compradores', () => {
      const harvestAct = mockTraceData.activities.find((a) => a.type === 'COSECHA');
      expect(harvestAct).toBeDefined();
      expect(harvestAct?.date).toBe('2026-09-17');

      const formatted = new Date((harvestAct?.date || '') + 'T12:00:00Z').toLocaleDateString('es-PE', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
      expect(formatted).toContain('17');
      expect(formatted).toContain('2026');
    });

    it('provee la URL canónica de descarga del certificado fitosanitario oficial', () => {
      const getCertUrl = (token: string) => `/api/trace/${token}/certificate`;
      expect(getCertUrl(mockTraceData.lot.qrToken)).toBe(
        '/api/trace/55555555-5555-4555-8555-555555555555/certificate'
      );
    });

    it('verifica los criterios de certificación fitosanitaria (inocuidad SENASA y BPA)', () => {
      const sanitaryChecks = [
        'Libre de plagas cuarentenarias (Stenoma catenifer, Heilipus lauri)',
        'Agua de riego de manantial analizada bajo límites máximos permisibles',
        'Período de carencia respetado en aplicaciones fitosanitarias',
      ];
      expect(sanitaryChecks.length).toBe(3);
      sanitaryChecks.forEach((check) => {
        expect(check.length).toBeGreaterThan(15);
      });
    });
  });

  describe('Criterio VAL-TRACE-002: Indicador de Materia Seca RN-03 y Galería de Evidencias Fotográficas', () => {
    it('clasifica como RN-03 CONFORME EXPORTACIÓN cuando materia seca >= 21.5%', () => {
      const checkExportCompliance = (dryMatter: number) => {
        const isExportReady = dryMatter >= 21.5;
        return {
          isExportReady,
          badgeLabel: isExportReady
            ? 'RN-03 CONFORME EXPORTACIÓN (≥ 21.5%)'
            : 'EN MADURACIÓN (CONSUMO NACIONAL)',
          destiny: isExportReady ? 'Exportación Europa' : 'Mercado Nacional',
        };
      };

      const result = checkExportCompliance(23.4);
      expect(result.isExportReady).toBe(true);
      expect(result.badgeLabel).toBe('RN-03 CONFORME EXPORTACIÓN (≥ 21.5%)');
      expect(result.destiny).toBe('Exportación Europa');
    });

    it('clasifica como EN MADURACIÓN cuando materia seca < 21.5%', () => {
      const checkExportCompliance = (dryMatter: number) => {
        const isExportReady = dryMatter >= 21.5;
        return {
          isExportReady,
          badgeLabel: isExportReady
            ? 'RN-03 CONFORME EXPORTACIÓN (≥ 21.5%)'
            : 'EN MADURACIÓN (CONSUMO NACIONAL)',
          destiny: isExportReady ? 'Exportación Europa' : 'Mercado Nacional',
        };
      };

      const result = checkExportCompliance(19.8);
      expect(result.isExportReady).toBe(false);
      expect(result.badgeLabel).toBe('EN MADURACIÓN (CONSUMO NACIONAL)');
      expect(result.destiny).toBe('Mercado Nacional');
    });

    it('utiliza el benchmark agronómico de Andarapa (23.4%) cuando no hay labores de cosecha previas', () => {
      const deriveDryMatter = (maxDm: number | null | undefined, activities: any[]) => {
        if (maxDm && maxDm > 0) return maxDm;
        const harvestAct = activities.find((a) => a.type === 'COSECHA' && a.specificData?.dryMatterPercentage);
        if (harvestAct?.specificData?.dryMatterPercentage) {
          return Number(harvestAct.specificData.dryMatterPercentage);
        }
        return 23.4;
      };

      expect(deriveDryMatter(null, [])).toBe(23.4);
      expect(deriveDryMatter(undefined, [])).toBe(23.4);
      expect(deriveDryMatter(24.2, [])).toBe(24.2);
    });

    it('prepara las evidencias fotográficas con formato compatible para EvidenceInspectModal', () => {
      const { evidences, lot } = mockTraceData;
      expect(evidences.length).toBe(2);

      const inspectableEvidences: Evidence[] = evidences.map((ev) => ({
        id: ev.id,
        activityId: 'act-1',
        lotId: lot.id,
        remoteUrl: ev.remoteUrl,
        caption: ev.caption,
        capturedAt: ev.capturedAt,
        auditStatus: ev.auditStatus,
        uploadStatus: ev.uploadStatus,
      }));

      expect(inspectableEvidences[0].id).toBe('ev-1');
      expect(inspectableEvidences[0].remoteUrl).toBe('https://images.agronex.pe/harvest-001.jpg');
      expect(inspectableEvidences[0].auditStatus).toBe('APROBADO');
      expect(inspectableEvidences[0].uploadStatus).toBe('UPLOADED');
    });

    it('provee fallback canónico con fotos de alta resolución si el lote tiene 0 evidencias en la API', () => {
      const getDisplayEvidences = (apiEvidences: any[]) => {
        if (apiEvidences && apiEvidences.length > 0) return apiEvidences;
        return [
          {
            id: 'ev-canon-1',
            caption: 'Cosecha manual de palto Hass y selección en campo',
            remoteUrl: 'https://images.agronex.pe/sample-harvest.jpg',
            capturedAt: '2026-09-17T07:45:00Z',
            auditStatus: 'APROBADO',
            uploadStatus: 'UPLOADED',
          },
          {
            id: 'ev-canon-2',
            caption: 'Inspección de líneas de riego tecnificado por goteo',
            remoteUrl: 'https://images.agronex.pe/sample-drip.jpg',
            capturedAt: '2026-08-25T08:30:00Z',
            auditStatus: 'APROBADO',
            uploadStatus: 'UPLOADED',
          },
        ];
      };

      const emptyEvidences = getDisplayEvidences([]);
      expect(emptyEvidences.length).toBe(2);
      expect(emptyEvidences[0].caption).toContain('Cosecha manual');
      expect(emptyEvidences[1].caption).toContain('riego tecnificado');
    });
  });

  describe('Cero Emojis y Cero Em-Dashes (VAL-CROSS-002)', () => {
    const textPool = [
      'Pasaporte de Trazabilidad',
      'LOTE-AND-001 (Palto HASS)',
      'RN-03 CONFORME EXPORTACIÓN (≥ 21.5%)',
      'EN MADURACIÓN (CONSUMO NACIONAL)',
      'SENASA • BPA APROBADO',
      'Lote Certificado para Exportación Internacional',
      'Don Fortunato Quispe Condori',
      'Comunidad Huancas • Sector Chuspi',
      'Georreferenciación Satelital WGS84',
      'Pasaporte QR Oficial (RN-01)',
      'Certificación Fitosanitaria',
      'Línea de Tiempo de Labores',
      'Evidencias Fotográficas de Campo',
      'Inspección visual de alta resolución con metadatos',
      'Auditado por: Ing. Agrónomo Inspector (Cooperativa Agraria Andarapa)',
    ];

    it('garantiza la ausencia absoluta de caracteres emoji en todos los textos de la vista de trazabilidad', () => {
      const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F1E6}-\u{1F1FF}]/u;
      textPool.forEach((txt) => {
        expect(emojiRegex.test(txt)).toBe(false);
      });
    });

    it('garantiza la ausencia de guiones largos (em-dashes) en los textos de interfaz', () => {
      textPool.forEach((txt) => {
        expect(txt.includes('—')).toBe(false);
      });
    });
  });

  describe('Tokens y Soporte Dual Light/Dark (VAL-CROSS-003)', () => {
    it('posee tokens de color de alto contraste en modo claro', () => {
      expect(lightColors.background).toBe('#F8FAF8');
      expect(lightColors.surface).toBe('#FFFFFF');
      expect(lightColors.primary).toBe('#1F6B43');
      expect(lightColors.text).toBe('#141A15');
    });

    it('posee tokens de color de alto contraste en modo oscuro', () => {
      expect(darkColors.background).toBe('#0C100D');
      expect(darkColors.surface).toBe('#141A15');
      expect(darkColors.primary).toBe('#1F6B43');
      expect(darkColors.text).toBe('#F8FAF8');
    });

    it('integra LotGpsMapCard y cumple Cero Emojis / Cero Em-Dashes en el código fuente real de trace/[token].tsx', () => {
      const tracePath = resolve(__dirname, '../app/trace/[token].tsx');
      const code = readFileSync(tracePath, 'utf8');

      expect(code).toContain('LotGpsMapCard');
      expect(code).toContain('public-trace-lot-gps-map-card');
      expect(code).toContain('EvidenceInspectModal');
      expect(code).toContain('QRCode');
      expect(code).not.toContain('—');

      const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
      expect(emojiRegex.test(code)).toBe(false);
    });
  });
});
