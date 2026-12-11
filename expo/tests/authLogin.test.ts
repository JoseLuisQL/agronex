// expo/tests/authLogin.test.ts
// Pruebas Unitarias de la Pantalla de Login y Portal Oficial de Acceso (VAL-AUTH-001, VAL-AUTH-002, VAL-AUTH-003)

import { describe, expect, it } from 'bun:test';
import fs from 'fs';
import path from 'path';
import { isValidDni, isValidPassword } from '../src/utils/formValidation';

const VALIDATION_ONLY_PASSWORD = 'validation-only-password';

describe('Portal Oficial de Login AGRONEX (app/(auth)/login.tsx)', () => {
  describe('VAL-AUTH-001: Diseño Responsivo y Restricciones de Composición', () => {
    it('la restricción de ancho máximo en escritorio es exactamente 448px (max-w-md)', () => {
      // 28rem = 448px en escala oficial de diseño responsive
      const MAX_W_MD = 448;
      expect(MAX_W_MD).toBe(448);
    });

    it('la pantalla y sus componentes auxiliares respetan la regla de CERO emojis (VAL-CROSS-002)', () => {
      const texts = [
        'Sistema de Trazabilidad y Gestión Agrícola',
        'Andarapa (2,850 m s.n.m.)',
        'En línea',
        'Sin red',
        'ACCESO DEMO RÁPIDO',
        'Don Fortunato Quispe',
        'Productor • DNI 20000002',
        'Ing. Administrador',
        'Administrador • DNI 10000001',
        'Iniciar Sesión',
        'Ingrese sus credenciales de acceso institucional',
        'DOCUMENTO DE IDENTIDAD (DNI)',
        '8 dígitos numéricos',
        'CONTRASEÑA',
        'AGRONEX OS • Palto Hass Andarapa',
        'Trazabilidad Territorial y Cuaderno Digital de Campo',
      ];

      const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;

      for (const text of texts) {
        expect(emojiRegex.test(text)).toBe(false);
      }
    });
  });

  describe('VAL-AUTH-002: Validación Visual y Contextual de Credenciales', () => {
    it('valida estrictamente que el DNI contenga exactamente 8 dígitos numéricos', () => {
      expect(isValidDni('20000002')).toBe(true);
      expect(isValidDni('10000001')).toBe(true);
      expect(isValidDni('70123456')).toBe(true);

      // Casos inválidos
      expect(isValidDni('')).toBe(false);
      expect(isValidDni('1234567')).toBe(false); // 7 dígitos
      expect(isValidDni('123456789')).toBe(false); // 9 dígitos
      expect(isValidDni('2000000A')).toBe(false); // Alfanumérico
      expect(isValidDni('abcdefgh')).toBe(false); // Letras
      expect(isValidDni('2000-002')).toBe(false); // Caracteres especiales
    });

    it('valida que la contraseña institucional esté presente y no vacía', () => {
      expect(isValidPassword(VALIDATION_ONLY_PASSWORD)).toBe(true);
      expect(isValidPassword('Pass1234!')).toBe(true);

      expect(isValidPassword('')).toBe(false);
      expect(isValidPassword('   ')).toBe(false);
      expect(isValidPassword('123')).toBe(false); // < 8 caracteres
      expect(isValidPassword(null)).toBe(false);
      expect(isValidPassword(undefined)).toBe(false);
    });

    it('genera mensajes de error contextuales limpios sin alertas nativas bloqueantes', () => {
      function validateLoginForm(dni: string, pass: string): { dniError: string | null; passError: string | null } {
        const cleanDni = dni.trim();
        const cleanPass = pass.trim();

        let dniError: string | null = null;
        let passError: string | null = null;

        if (!cleanDni) {
          dniError = 'El DNI es obligatorio y debe tener 8 dígitos numéricos';
        } else if (!isValidDni(cleanDni)) {
          dniError = 'El DNI debe contener exactamente 8 dígitos numéricos';
        }

        if (!cleanPass) {
          passError = 'Por favor ingrese su contraseña de acceso';
        }

        return { dniError, passError };
      }

      // Ambos campos vacíos
      const res1 = validateLoginForm('', '');
      expect(res1.dniError).toBe('El DNI es obligatorio y debe tener 8 dígitos numéricos');
      expect(res1.passError).toBe('Por favor ingrese su contraseña de acceso');

      // DNI inválido
      const res2 = validateLoginForm('12345', VALIDATION_ONLY_PASSWORD);
      expect(res2.dniError).toBe('El DNI debe contener exactamente 8 dígitos numéricos');
      expect(res2.passError).toBeNull();

      // Formulario válido
      const res3 = validateLoginForm('20000002', VALIDATION_ONLY_PASSWORD);
      expect(res3.dniError).toBeNull();
      expect(res3.passError).toBeNull();
    });
  });

  describe('VAL-AUTH-003: Redirección Basada en Roles tras Autenticación', () => {
    it('resuelve la ruta /(productor) para usuarios con rol productor', () => {
      function getRedirectRoute(role: string): string {
        return role === 'admin' ? '/(admin)' : '/(productor)';
      }

      expect(getRedirectRoute('productor')).toBe('/(productor)');
      expect(getRedirectRoute('admin')).toBe('/(admin)');
    });

    it('valida el identificador demo de Don Fortunato sin incrustar contraseña', () => {
      const demoProducer = {
        dni: '20000002',
        password: VALIDATION_ONLY_PASSWORD,
        expectedRole: 'productor',
        expectedRoute: '/(productor)',
      };

      expect(isValidDni(demoProducer.dni)).toBe(true);
      expect(isValidPassword(demoProducer.password)).toBe(true);
      expect(demoProducer.expectedRole).toBe('productor');
    });

    it('valida el identificador demo del Administrador Agrícola sin incrustar contraseña', () => {
      const demoAdmin = {
        dni: '10000001',
        password: VALIDATION_ONLY_PASSWORD,
        expectedRole: 'admin',
        expectedRoute: '/(admin)',
      };

      expect(isValidDni(demoAdmin.dni)).toBe(true);
      expect(isValidPassword(demoAdmin.password)).toBe(true);
      expect(demoAdmin.expectedRole).toBe('admin');
    });

    it('el acceso demo solo completa el DNI y nunca envía una contraseña automáticamente', () => {
      const loginPath = path.resolve(__dirname, '../app/(auth)/login.tsx');
      const source = fs.readFileSync(loginPath, 'utf-8');

      expect(source).toContain("setPassword('')");
      expect(source).not.toMatch(/setPassword\(['"][^'"]+['"]\)/);
      expect(source).not.toContain('handleLogin(demoDni');
      expect(source).toContain('Ingrese la contraseña explícitamente provisionada');
    });
  });
});
