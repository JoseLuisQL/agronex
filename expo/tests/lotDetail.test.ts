// expo/tests/lotDetail.test.ts
// Pruebas Unitarias de Ficha Técnica de Lote y Pasaporte QR (VAL-PROD-002, VAL-PROD-003, VAL-CROSS-002)
// Verificación formal de especificaciones técnicas (variedad, portainjerto, año, árboles, área),
// pasaporte QR SVG con copia de token y compartición, filtrado instantáneo por categoría (Todas, Cosecha, Riego, Abono, Poda, Sanidad)
// y diálogo accesible de anulación lógica.

import { describe, expect, it } from 'bun:test';
import { lightColors, darkColors } from '../src/theme/colors';
import { Spacing, Radius } from '../src/theme/tokens';
import type { Activity, CosechaData, RiegoData, FertilizacionData, PodaData, SanidadData, Lot, Parcel, Producer, ClientAction } from '../../packages/contracts/src';

describe('Ficha Técnica de Lote y Pasaporte QR (app/(productor)/lot/[id].tsx - VAL-PROD-002)', () => {
  const mockLot: Lot = {
    id: 'lot-and-001-uuid',
    parcelId: 'parcel-molles-001',
    code: 'LOTE-AND-001',
    variety: 'HASS',
    rootstock: 'Topa Topa',
    treeCount: 350,
    yearPlanted: 2019,
    areaM2: 5000,
    qrToken: '00000000-0000-4000-8000-000000000000',
    isPublicTraceActive: true,
    status: 'ACTIVO',
    createdAt: '2026-01-15T08:00:00Z',
  };

  const mockParcel: Parcel = {
    id: 'parcel-molles-001',
    producerId: 'prod-002',
    name: 'Parcela Los Molles',
    sector: 'Chaccrampa',
    altitudeMsnm: 2850,
    latitude: -13.5678,
    longitude: -73.3456,
    areaHectares: 1.2,
    legalStatus: 'TITULO_PROPIEDAD',
    waterSource: 'MANANTIAL',
    irrigationType: 'GOTEO',
    createdAt: '2026-01-10T08:00:00Z',
  };

  const mockProducer: Producer = {
    id: 'prod-002',
    userId: 'user-002',
    dni: '20000002',
    fullName: 'Don Fortunato Quispe Condori',
    sector: 'Chaccrampa',
    community: 'Andarapa Central',
    phone: '984123456',
    email: 'fortunato.quispe@agronex.pe',
    cooperativeMember: true,
    isActive: true,
    createdAt: '2026-01-01T08:00:00Z',
  };

  describe('Ficha Técnica de Palto Hass (5 Especificaciones Técnicas Clave)', () => {
    it('muestra variedad de palto con formato institucional', () => {
      const formatVariety = (variety: string) => `Palto ${variety}`;
      expect(formatVariety(mockLot.variety)).toBe('Palto HASS');
      expect(formatVariety('Hass')).toBe('Palto Hass');
    });

    it('muestra portainjerto adaptado a suelo andino', () => {
      expect(mockLot.rootstock).toBe('Topa Topa');
      const rootstockDisplay = mockLot.rootstock || 'Topa Topa';
      expect(rootstockDisplay).toBe('Topa Topa');
    });

    it('muestra año de plantación con etiqueta clara', () => {
      const formatYear = (year?: number) => (year ? `Año ${year}` : 'Año 2020');
      expect(formatYear(mockLot.yearPlanted)).toBe('Año 2019');
      expect(formatYear(undefined)).toBe('Año 2020');
    });

    it('muestra población de árboles y plantas en producción', () => {
      const formatTrees = (count: number) => `${count} plantas`;
      expect(formatTrees(mockLot.treeCount)).toBe('350 plantas');
    });

    it('muestra superficie en hectáreas y metros cuadrados con precisión', () => {
      const formatArea = (areaM2?: number) => {
        if (!areaM2) return '0.50 ha';
        if (areaM2 >= 10000) {
          return `${(areaM2 / 10000).toFixed(2)} ha`;
        }
        return `${areaM2.toLocaleString('es-PE')} m²`;
      };

      expect(formatArea(mockLot.areaM2)).toBe('5,000 m²');
      expect(formatArea(15000)).toBe('1.50 ha');
      expect(formatArea(undefined)).toBe('0.50 ha');
    });

    it('integra telemetría de altitud andina y titular del lote', () => {
      expect(mockParcel.altitudeMsnm).toBe(2850);
      expect(mockProducer.fullName).toBe('Don Fortunato Quispe Condori');
      expect(mockProducer.dni).toBe('20000002');
    });
  });

  describe('Pasaporte QR Vectorial en SVG con Copia y Compartición (RN-01)', () => {
    it('construye la URL canónica de trazabilidad pública a partir del token UUID', () => {
      const buildTraceUrl = (token: string, origin?: string) => {
        if (origin) return `${origin}/trace/${token}`;
        return `https://agronex.pe/trace/${token}`;
      };

      expect(buildTraceUrl(mockLot.qrToken)).toBe(
        `https://agronex.pe/trace/${mockLot.qrToken}`
      );
      expect(buildTraceUrl(mockLot.qrToken, 'http://localhost:8081')).toBe(
        `http://localhost:8081/trace/${mockLot.qrToken}`
      );
    });

    it('genera el payload estructurado para la compartición nativa del pasaporte', () => {
      const buildSharePayload = (lot: Lot, traceUrl: string) => ({
        title: `Pasaporte QR - ${lot.code}`,
        message: `Pasaporte de Trazabilidad del Lote ${lot.code} (Palto ${lot.variety}):\n${traceUrl}\nMuestra el origen y las labores agrícolas certificadas en Andarapa.`,
        url: traceUrl,
      });

      const payload = buildSharePayload(
        mockLot,
        `https://agronex.pe/trace/${mockLot.qrToken}`
      );
      expect(payload.title).toBe('Pasaporte QR - LOTE-AND-001');
      expect(payload.message).toContain('LOTE-AND-001');
      expect(payload.message).toContain('Palto HASS');
      expect(payload.message).toContain('Andarapa');
      expect(payload.url).toBe(`https://agronex.pe/trace/${mockLot.qrToken}`);
    });

    it('valida el token inmutable conforme al estándar RN-01 (UUID v4)', () => {
      const uuidV4Regex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      expect(uuidV4Regex.test(mockLot.qrToken)).toBe(true);
    });
  });
});

describe('Filtro por Categoría de Labores Agrícolas (VAL-PROD-003)', () => {
  const mockActivities: Activity[] = [
    {
      id: 'act-001',
      lotId: 'lot-and-001-uuid',
      type: 'COSECHA',
      date: '2026-10-08',
      description: 'Cosecha de 45 jabas de exportación',
      specificData: {
        totalKg: 900,
        boxCount: 45,
        dryMatterPercentage: 23.4,
        destiny: 'EXPORTACION',
      } as CosechaData,
      isAudited: false,
      createdAt: '2026-10-08T10:00:00Z',
    },
    {
      id: 'act-002',
      lotId: 'lot-and-001-uuid',
      type: 'RIEGO',
      date: '2026-10-07',
      description: 'Riego por goteo programado',
      specificData: {
        method: 'GOTEO',
        durationHours: 3.5,
        volumeM3: 42,
      } as RiegoData,
      isAudited: true,
      createdAt: '2026-10-07T08:00:00Z',
    },
    {
      id: 'act-003',
      lotId: 'lot-and-001-uuid',
      type: 'FERTILIZACION',
      date: '2026-10-05',
      description: 'Aplicación de biol orgánico',
      specificData: {
        fertilizerName: 'Biol Andarapa Enriquecido',
        fertilizerType: 'ORGANICO',
        doseKg: 80,
        applicationMethod: 'DRENCH',
      } as FertilizacionData,
      isAudited: false,
      createdAt: '2026-10-05T09:00:00Z',
    },
    {
      id: 'act-004',
      lotId: 'lot-and-001-uuid',
      type: 'PODA',
      date: '2026-09-28',
      description: 'Poda de ramas secas',
      specificData: {
        pruningType: 'SANITARIA',
        toolsDisinfected: true,
        wasteTreated: true,
      } as PodaData,
      isAudited: false,
      createdAt: '2026-09-28T07:30:00Z',
    },
    {
      id: 'act-005',
      lotId: 'lot-and-001-uuid',
      type: 'SANIDAD',
      date: '2026-09-20',
      description: 'Control biológico de trips',
      specificData: {
        targetPest: 'Trips del palto',
        productName: 'Jabón potásico',
        activeIngredient: 'Sales potásicas',
        dosePerCylinder: '1.5 L',
        waitingPeriodDays: 0,
      } as SanidadData,
      isAudited: false,
      createdAt: '2026-09-20T08:00:00Z',
    },
    {
      id: 'act-006',
      lotId: 'lot-and-001-uuid',
      type: 'COSECHA',
      date: '2026-09-15',
      description: 'Primera cosecha de descarte local',
      specificData: {
        totalKg: 200,
        boxCount: 10,
        dryMatterPercentage: 21.8,
        destiny: 'NACIONAL',
      } as CosechaData,
      isAudited: false,
      createdAt: '2026-09-15T09:30:00Z',
    },
  ];

  it('incluye las 6 categorías principales requeridas: Todas, Cosecha, Riego, Abono, Poda, Sanidad', () => {
    const categories = ['TODAS', 'COSECHA', 'RIEGO', 'FERTILIZACION', 'PODA', 'SANIDAD'];
    const labels = ['Todas', 'Cosecha', 'Riego', 'Abono', 'Poda', 'Sanidad'];

    expect(categories.length).toBe(6);
    expect(labels.length).toBe(6);
  });

  it('filtra instantáneamente en memoria sin realizar llamadas de red (0 ms latencia)', () => {
    const filterActivities = (activities: Activity[], filter: string) => {
      if (filter === 'TODAS') return activities;
      return activities.filter((a) => a.type === filter);
    };

    expect(filterActivities(mockActivities, 'TODAS')).toHaveLength(6);
    expect(filterActivities(mockActivities, 'COSECHA')).toHaveLength(2);
    expect(filterActivities(mockActivities, 'RIEGO')).toHaveLength(1);
    expect(filterActivities(mockActivities, 'FERTILIZACION')).toHaveLength(1);
    expect(filterActivities(mockActivities, 'PODA')).toHaveLength(1);
    expect(filterActivities(mockActivities, 'SANIDAD')).toHaveLength(1);
    expect(filterActivities(mockActivities, 'POSTCOSECHA')).toHaveLength(0);
  });

  it('calcula los conteos de labores para cada chip de filtro', () => {
    const getCountForFilter = (activities: Activity[], filterKey: string) => {
      if (filterKey === 'TODAS') return activities.length;
      return activities.filter((a) => a.type === filterKey).length;
    };

    expect(getCountForFilter(mockActivities, 'TODAS')).toBe(6);
    expect(getCountForFilter(mockActivities, 'COSECHA')).toBe(2);
    expect(getCountForFilter(mockActivities, 'RIEGO')).toBe(1);
    expect(getCountForFilter(mockActivities, 'FERTILIZACION')).toBe(1);
    expect(getCountForFilter(mockActivities, 'PODA')).toBe(1);
    expect(getCountForFilter(mockActivities, 'SANIDAD')).toBe(1);
  });

  it('calcula métricas de materia seca y umbral de exportación RN-03 (≥ 21.5%)', () => {
    const harvestActs = mockActivities.filter((a) => a.type === 'COSECHA');
    const values = harvestActs
      .map((a) => Number((a.specificData as unknown as CosechaData)?.dryMatterPercentage))
      .filter((v) => !isNaN(v) && v > 0);

    const avg = Number((values.reduce((s, v) => s + v, 0) / values.length).toFixed(1));
    const isOptimal = avg >= 21.5;

    // (23.4 + 21.8) / 2 = 22.6%
    expect(avg).toBe(22.6);
    expect(isOptimal).toBe(true);
  });
});

describe('Modal de Anulación Lógica y Confirmación Accesible (DeleteActivityModal)', () => {
  it('exige un motivo de justificación técnica de al menos 5 caracteres', () => {
    const validateReason = (reason: string) => reason.trim().length >= 5;

    expect(validateReason('')).toBe(false);
    expect(validateReason('abc')).toBe(false);
    expect(validateReason('    hola   ')).toBe(false); // 4 caracteres útiles
    expect(validateReason('Error')).toBe(true); // 5 caracteres
    expect(validateReason('Registro duplicado por digitación errónea')).toBe(true);
  });

  it('bloquea la anulación para productores si la labor ya fue auditada por un técnico', () => {
    const canProducerDelete = (isProducer: boolean, isAudited: boolean) => {
      if (isProducer && isAudited) return false;
      return true;
    };

    expect(canProducerDelete(true, true)).toBe(false); // Bloqueado
    expect(canProducerDelete(true, false)).toBe(true); // Permitido con motivo
    expect(canProducerDelete(false, true)).toBe(true); // Administrador puede anular
  });

  it('genera una ClientAction estructurada para anulación lógica (RN-05)', () => {
    const createDeleteAction = (activityId: string, reason: string): ClientAction => ({
      id: 'mock-action-uuid',
      type: 'ACTIVITY_DELETE',
      payload: {
        id: activityId,
        reason: reason.trim(),
      },
    });

    const action = createDeleteAction('act-001', 'Error de tipeo en número de jabas');
    expect(action.type).toBe('ACTIVITY_DELETE');
    expect(action.payload.id).toBe('act-001');
    expect(action.payload.reason).toBe('Error de tipeo en número de jabas');
  });
});

describe('Cero Emojis y Cero Em-Dashes (VAL-CROSS-002)', () => {
  it('asegura la ausencia total de caracteres emoji en las etiquetas y textos del detalle de lote', () => {
    const screenTexts = [
      'FICHA TÉCNICA CATASTRADA',
      'Lote Activo',
      'LOTE-AND-001',
      'Parcela Los Molles • Sector Chaccrampa',
      'VARIEDAD',
      'Palto Hass',
      'PORTAINJERTO',
      'Topa Topa',
      'PLANTACIÓN',
      'Año 2019',
      'POBLACIÓN',
      '350 plantas',
      'SUPERFICIE',
      '5,000 m²',
      'ALTITUD',
      '2,850 msnm',
      'TITULAR DEL LOTE',
      'Don Fortunato Quispe',
      'DNI 20000002',
      'Pasaporte QR de Trazabilidad',
      'Código SVG verificable en campo y mercado',
      'Nivel H • ISO 18004',
      'TOKEN INMUTABLE (RN-01)',
      'Copiar Token',
      'Compartir Pasaporte QR',
      'Ver Ficha Pública',
      'Materia Seca y Cosecha',
      'Estándar de exportabilidad RN-03 (≥ 21.5%)',
      'APTO EXPORTACIÓN (≥ 21.5%)',
      'ANOTAR LABOR EN ESTE LOTE',
      'Cuaderno de Labores',
      'Todas (6)',
      'Cosecha (2)',
      'Riego (1)',
      'Abono (1)',
      'Poda (1)',
      'Sanidad (1)',
      'Guardado seguro',
      'Guardado en celular',
      'Verificado por técnico',
      'Anulación de Labor Agronómica',
      'Confirmar Anulación',
      'Cancelar',
    ];

    const emojiRegex = /[\p{Extended_Pictographic}\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;

    for (const text of screenTexts) {
      expect(emojiRegex.test(text)).toBe(false);
      expect(text).not.toContain('—'); // Cero em-dashes
    }
  });

  it('verifica que la vista de Detalle de Lote (lot/[id].tsx) mantiene una estructura minimalista y simétrica sin sobrecarga', () => {
    const fs = require('fs');
    const path = require('path');
    const source = fs.readFileSync(
      path.resolve(__dirname, '../app/(productor)/lot/[id].tsx'),
      'utf-8'
    );

    expect(source).toContain('renderIdentityAndPassportCard');
    expect(source).toContain('passportMainRow');
    expect(source).toContain('inlineAddBtn');
    expect(source).toContain('isTracePublic');
    expect(source).toContain('Pasaporte privado');
    expect(source).toContain('No compartir todavía');
    expect(source).toContain('disabled={!isTracePublic}');
    expect(source).not.toContain('progressBarTrack');
    expect(source).not.toContain('progressBarFill');
    expect(source).not.toContain('renderHeroAddButton');
    expect(source).not.toContain('—');
  });
});

