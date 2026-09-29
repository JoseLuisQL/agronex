// expo/tests/formValidation.test.ts
// Pruebas unitarias de las funciones de validación de formularios y modales (RN-01, RN-04, Seguridad)

import { describe, expect, it } from 'bun:test';
import {
  isValidDni,
  isValidPhone,
  isValidPassword,
  isValidAltitude,
  isValidLotCode,
  generateSuggestedLotCode,
  isValidDeleteReason,
} from '../src/utils/formValidation';

describe('Validaciones de Formularios y Modales (formValidation.ts)', () => {
  describe('DNI', () => {
    it('valida DNI de 8 dígitos numéricos', () => {
      expect(isValidDni('20000001')).toBe(true);
      expect(isValidDni(' 20000002 ')).toBe(true);
    });

    it('rechaza DNI con menos o más de 8 dígitos o caracteres alfabéticos', () => {
      expect(isValidDni('1234567')).toBe(false);
      expect(isValidDni('123456789')).toBe(false);
      expect(isValidDni('2000000A')).toBe(false);
      expect(isValidDni('')).toBe(false);
    });
  });

  describe('Teléfono', () => {
    it('acepta números móviles válidos de Perú (9 dígitos empezando en 9)', () => {
      expect(isValidPhone('984112233')).toBe(true);
      expect(isValidPhone('+51984112233')).toBe(true);
      expect(isValidPhone('984 112 233')).toBe(true);
    });

    it('rechaza teléfonos demasiado cortos o con caracteres no numéricos', () => {
      expect(isValidPhone('123')).toBe(false);
      expect(isValidPhone('abcde')).toBe(false);
      expect(isValidPhone('')).toBe(false);
    });
  });

  describe('Contraseña Institucional (Mínimo 8 caracteres)', () => {
    it('valida contraseñas de al menos 8 caracteres', () => {
      expect(isValidPassword('Andarapa2026!')).toBe(true);
      expect(isValidPassword('12345678')).toBe(true);
    });

    it('rechaza contraseñas con menos de 8 caracteres o vacías', () => {
      expect(isValidPassword('And123')).toBe(false);
      expect(isValidPassword('1234')).toBe(false);
      expect(isValidPassword('')).toBe(false);
      expect(isValidPassword(null)).toBe(false);
      expect(isValidPassword(undefined)).toBe(false);
    });
  });

  describe('Altitud RN-04 (2,000 a 3,800 m s.n.m.)', () => {
    it('acepta altitudes dentro del piso ecológico de Andarapa', () => {
      expect(isValidAltitude(2000)).toBe(true);
      expect(isValidAltitude('2850')).toBe(true);
      expect(isValidAltitude(3800)).toBe(true);
    });

    it('rechaza altitudes fuera de rango o inválidas', () => {
      expect(isValidAltitude(1999)).toBe(false);
      expect(isValidAltitude(3801)).toBe(false);
      expect(isValidAltitude('costa')).toBe(false);
    });
  });

  describe('Código de Lote RN-01', () => {
    it('acepta formato inmutable LOTE-AND-XXX', () => {
      expect(isValidLotCode('LOTE-AND-001')).toBe(true);
      expect(isValidLotCode('lote-and-015')).toBe(true);
      expect(isValidLotCode('LOTE-HASS-004')).toBe(true);
    });

    it('rechaza códigos con formato erróneo', () => {
      expect(isValidLotCode('LOTE-1')).toBe(false);
      expect(isValidLotCode('ANDARAPA-01')).toBe(false);
      expect(isValidLotCode('')).toBe(false);
    });

    it('genera siguiente código correlativo sugerido', () => {
      expect(generateSuggestedLotCode(0)).toBe('LOTE-AND-001');
      expect(generateSuggestedLotCode(1)).toBe('LOTE-AND-002');
      expect(generateSuggestedLotCode(14)).toBe('LOTE-AND-015');
    });
  });

  describe('Motivo de Anulación Lógica', () => {
    it('exige motivo de al menos 5 caracteres', () => {
      expect(isValidDeleteReason('Error en registro de kilos')).toBe(true);
      expect(isValidDeleteReason('12345')).toBe(true);
    });

    it('rechaza motivos menores a 5 caracteres', () => {
      expect(isValidDeleteReason('err')).toBe(false);
      expect(isValidDeleteReason('')).toBe(false);
    });
  });
});
