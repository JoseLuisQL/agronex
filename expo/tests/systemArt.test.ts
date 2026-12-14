// expo/tests/systemArt.test.ts
// Validación estructural del registro central de arte generado AGRONEX.
// Garantiza disponibilidad estática, simetría claro/oscuro y presupuesto de peso para campo.

import { describe, expect, it } from 'bun:test';
import { existsSync, statSync } from 'fs';
import { join } from 'path';
import {
  SYSTEM_ILLUSTRATIONS,
  SYSTEM_PICTOGRAMS,
} from '../src/assets/systemArt';

const pictogramNames = [
  'arbol_palto',
  'cosecha',
  'fertilizacion',
  'insumos',
  'investigacion',
  'lote_qr',
  'offline_sync',
  'palta_fruto',
  'parcela',
  'poda',
  'postcosecha',
  'productor',
  'riego',
  'sanidad',
] as const;

const illustrationNames = [
  'adminAudit',
  'registrationSuccess',
  'loginAndeanLandscape',
  'offlineSync',
  'emptyFieldNotebook',
  'emptyPublicEvidence',
  'publicTracePassport',
  'gpsParcel',
] as const;

const illustrationFileNames = {
  adminAudit: 'admin-audit',
  registrationSuccess: 'registration-success',
  loginAndeanLandscape: 'login-andean-landscape',
  offlineSync: 'offline-sync',
  emptyFieldNotebook: 'empty-field-notebook',
  emptyPublicEvidence: 'empty-public-evidence',
  publicTracePassport: 'public-trace-passport',
  gpsParcel: 'gps-parcel',
} as const;

describe('Registro de Arte Visual del Sistema AGRONEX', () => {
  it('registra exactamente los 14 pictogramas operativos requeridos', () => {
    expect(Object.keys(SYSTEM_PICTOGRAMS).sort()).toEqual([...pictogramNames].sort());
    for (const name of pictogramNames) {
      expect(SYSTEM_PICTOGRAMS[name]).toBeDefined();
    }
  });

  it('mantiene los pictogramas PNG presentes y dentro del presupuesto móvil', () => {
    for (const name of pictogramNames) {
      const filePath = join(process.cwd(), 'expo/assets/icons', `${name}.png`);
      expect(existsSync(filePath)).toBe(true);
      const bytes = statSync(filePath).size;
      expect(bytes).toBeGreaterThan(1000);
      expect(bytes).toBeLessThan(80_000);
    }
  });

  it('registra las 8 ilustraciones editoriales con variante clara y oscura', () => {
    expect(Object.keys(SYSTEM_ILLUSTRATIONS).sort()).toEqual([...illustrationNames].sort());
    for (const name of illustrationNames) {
      expect(SYSTEM_ILLUSTRATIONS[name].light).toBeDefined();
      expect(SYSTEM_ILLUSTRATIONS[name].dark).toBeDefined();
    }
  });

  it('mantiene simetría de archivos y presupuesto de peso en ilustraciones', () => {
    for (const name of illustrationNames) {
      const baseName = illustrationFileNames[name];
      for (const variant of ['light', 'dark'] as const) {
        const filePath = join(
          process.cwd(),
          'expo/assets/illustrations',
          variant,
          `${baseName}.webp`
        );
        expect(existsSync(filePath)).toBe(true);
        const bytes = statSync(filePath).size;
        expect(bytes).toBeGreaterThan(10_000);
        expect(bytes).toBeLessThan(250_000);
      }
    }
  });
});
