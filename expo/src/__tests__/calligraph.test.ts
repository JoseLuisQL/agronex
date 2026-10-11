// expo/src/__tests__/calligraph.test.ts
// Pruebas unitarias de integración del motor tipográfico Calligraph en AGRONEX OS

import { describe, it, expect } from 'bun:test';
import {
  Calligraph,
  CalligraphInline,
  CalligraphRNText,
  CalligraphText,
  CalligraphNumber,
  extractPlainText,
  isNumericLikeString,
  inferCalligraphVariant,
  shouldAutoAnimateText,
} from '../components/ui/CalligraphText';

describe('Calligraph System-Wide Typography & Number Transitions', () => {
  it('exporta Calligraph y los primitivos tipográficos multiplataforma', () => {
    expect(Calligraph).toBeDefined();
    expect(typeof CalligraphInline).toBe('function');
    expect(CalligraphRNText).toBeDefined();
    expect(CalligraphText).toBeDefined();
    expect(CalligraphNumber).toBeDefined();
  });

  it('extrae texto plano de strings, números y arreglos compuestos de React', () => {
    expect(extractPlainText('Guardar Parcela')).toBe('Guardar Parcela');
    expect(extractPlainText(2850)).toBe('2850');
    expect(extractPlainText(['Paso ', 2, ' de ', 4])).toBe('Paso 2 de 4');
    expect(extractPlainText(['±', '3.4', ' m'])).toBe('±3.4 m');
    expect(extractPlainText(null)).toBeNull();
    expect(extractPlainText(undefined)).toBeNull();
  });

  it('detecta métricas numéricas, porcentajes, altitudes, coordenadas y unidades agronómicas', () => {
    expect(isNumericLikeString('14')).toBe(true);
    expect(isNumericLikeString('23.8%')).toBe(true);
    expect(isNumericLikeString('2,850 m s.n.m.')).toBe(true);
    expect(isNumericLikeString('±4.2 m')).toBe(true);
    expect(isNumericLikeString('19°C')).toBe(true);
    expect(isNumericLikeString('450 kg')).toBe(true);
    expect(isNumericLikeString('-13.5245, -73.3612')).toBe(true);
    expect(isNumericLikeString('Guardar Parcela')).toBe(false);
    expect(isNumericLikeString('En línea')).toBe(false);
  });

  it('infiere automáticamente variant="number" para métricas y variant="text" para etiquetas', () => {
    expect(inferCalligraphVariant('23.5%')).toBe('number');
    expect(inferCalligraphVariant('2850 m')).toBe('number');
    expect(inferCalligraphVariant('100/100')).toBe('number');
    expect(inferCalligraphVariant('Emitir Lote QR')).toBe('text');
    expect(inferCalligraphVariant('23.5%', 'slots')).toBe('slots');
    expect(inferCalligraphVariant('Emitir Lote QR', 'number')).toBe('number');
  });

  it('activa Calligraph en KPIs, números, encabezados, badges y etiquetas cortas protegiendo párrafos largos', () => {
    // Números y métricas siempre animados
    expect(shouldAutoAnimateText('24.2%')).toBe(true);
    expect(shouldAutoAnimateText('2,850 m s.n.m.')).toBe(true);

    // Etiquetas cortas de UI (botones, badges, pestañas, títulos)
    expect(shouldAutoAnimateText('Nueva Parcela')).toBe(true);
    expect(shouldAutoAnimateText('Nuevo Lote QR')).toBe(true);
    expect(shouldAutoAnimateText('Sincronizado')).toBe(true);

    // Párrafos extensos multi-línea mantienen flujo nativo sin inline-flex
    const longParagraph =
      'Este certificado digital acredita el origen georreferenciado, las labores culturales registradas en campo y la calidad de materia seca de exportación del lote de palto Hass en Andarapa.';
    expect(shouldAutoAnimateText(longParagraph)).toBe(false);

    // Respeta desactivación explícita
    expect(shouldAutoAnimateText('24.2%', { explicitCalligraph: false })).toBe(false);
    // Respeta activación explícita
    expect(shouldAutoAnimateText(longParagraph, { explicitCalligraph: true })).toBe(true);
  });
});
