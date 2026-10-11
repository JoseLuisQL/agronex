// expo/tests/onboardingGuide.test.ts
// Pruebas Unitarias y de Integración: Guía Interactiva de Primer Uso (Onboarding Tour Adaptado al Rol)
// Cumple formalmente con VAL-ONBOARD-001 y las directivas de AGENTS.md
// Andean Botanical Precision • Persistencia en AsyncStorage (@agronex_onboarding_completed_{role})

import { describe, expect, it, beforeEach } from 'bun:test';

// Shim defensivo para window.localStorage en Bun test runner headless
const memoryStore = new Map<string, string>();
if (typeof (globalThis as any).window === 'undefined') {
  (globalThis as any).window = {
    localStorage: {
      getItem: (key: string) => memoryStore.get(key) ?? null,
      setItem: (key: string, val: string) => memoryStore.set(key, String(val)),
      removeItem: (key: string) => memoryStore.delete(key),
      clear: () => memoryStore.clear(),
    },
  };
}

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ONBOARDING_COMPLETED_KEY_PREFIX,
  ONBOARDING_COMPLETED_GLOBAL_KEY,
  getOnboardingKeyForRole,
  PRODUCER_ONBOARDING_STEPS,
  ADMIN_ONBOARDING_STEPS,
  getOnboardingStepsForRole,
  hasCompletedOnboarding,
  setOnboardingCompleted,
  resetOnboarding,
  resetAllOnboarding,
  subscribeTourWizardStep,
  emitTourWizardStep,
  startGlobalTour,
  stopGlobalTour,
  getGlobalTourSession,
  updateGlobalTourSession,
  subscribeGlobalTourSession,
} from '../src/services/onboardingService';

// Patrón Regex estricto para detección de emojis según AGENTS.md
const EMOJI_REGEX = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}]/u;

describe('VAL-ONBOARD-001: Guía Interactiva de Primer Uso Adaptada al Rol', () => {
  describe('1. Estructura y Contenido del Recorrido para Productores', () => {
    it('define exactamente 3 pasos visuales no técnicos para el rol productor', () => {
      expect(PRODUCER_ONBOARDING_STEPS).toHaveLength(3);
      expect(getOnboardingStepsForRole('productor')).toHaveLength(3);
    });

    it('paso 1 destaca el Cuaderno de Campo Digital con lenguaje accesible', () => {
      const step = PRODUCER_ONBOARDING_STEPS[0];
      expect(step.id).toBe('cuaderno-de-campo');
      expect(step.stepNumber).toBe(1);
      expect(step.totalSteps).toBe(3);
      expect(step.badge).toBe('Paso 1 de 3');
      expect(step.title).toContain('Cuaderno de Campo');
      expect(step.iconName).toBe('harvest');
      expect(step.highlights.length).toBeGreaterThanOrEqual(3);
      expect(step.highlights.some((h) => h.includes('conteo de cajas y kilos'))).toBe(true);
    });

    it('paso 2 destaca la Captura de Fotos y Evidencias fotográficas', () => {
      const step = PRODUCER_ONBOARDING_STEPS[1];
      expect(step.id).toBe('captura-de-fotos');
      expect(step.stepNumber).toBe(2);
      expect(step.totalSteps).toBe(3);
      expect(step.badge).toBe('Paso 2 de 3');
      expect(step.title).toContain('Captura de Fotos');
      expect(step.iconName).toBe('camera');
      expect(step.highlights.length).toBeGreaterThanOrEqual(3);
      expect(step.highlights.some((h) => h.includes('cámara de tu celular') || h.includes('Respaldo visual'))).toBe(true);
    });

    it('paso 3 destaca la Sincronización Sin Conexión (Modo Offline-First)', () => {
      const step = PRODUCER_ONBOARDING_STEPS[2];
      expect(step.id).toBe('sincronizacion-sin-conexion');
      expect(step.stepNumber).toBe(3);
      expect(step.totalSteps).toBe(3);
      expect(step.badge).toBe('Paso 3 de 3');
      expect(step.title).toContain('Sincronización Sin Conexión');
      expect(step.iconName).toBe('shield_check');
      expect(step.highlights.length).toBeGreaterThanOrEqual(3);
      expect(step.highlights.some((h) => h.includes('0 ms') || h.includes('sin conexión'))).toBe(true);
    });
  });

  describe('2. Estructura y Contenido del Recorrido para Administradores', () => {
    it('define exactamente 4 pasos visuales no técnicos para el rol admin', () => {
      expect(ADMIN_ONBOARDING_STEPS).toHaveLength(4);
      expect(getOnboardingStepsForRole('admin')).toHaveLength(4);
    });

    it('paso 1 destaca el Panel de Control Territorial', () => {
      const step = ADMIN_ONBOARDING_STEPS[0];
      expect(step.id).toBe('panel-de-control');
      expect(step.stepNumber).toBe(1);
      expect(step.totalSteps).toBe(4);
      expect(step.badge).toBe('Paso 1 de 4');
      expect(step.title).toContain('Panel de Control');
      expect(step.iconName).toBe('dashboard');
      expect(step.highlights.length).toBeGreaterThanOrEqual(3);
      expect(step.highlights.some((h) => h.includes('materia seca') || h.includes('RN-03'))).toBe(true);
    });

    it('paso 2 destaca el Padrón Agrícola de Productores', () => {
      const step = ADMIN_ONBOARDING_STEPS[1];
      expect(step.id).toBe('padron-agricola');
      expect(step.stepNumber).toBe(2);
      expect(step.totalSteps).toBe(4);
      expect(step.badge).toBe('Paso 2 de 4');
      expect(step.title).toContain('Padrón Agrícola');
      expect(step.iconName).toBe('users');
      expect(step.highlights.length).toBeGreaterThanOrEqual(3);
      expect(step.highlights.some((h) => h.includes('DNI') || h.includes('comunidad'))).toBe(true);
    });

    it('paso 3 destaca el Catastro y Códigos QR de trazabilidad', () => {
      const step = ADMIN_ONBOARDING_STEPS[2];
      expect(step.id).toBe('catastro-y-codigos-qr');
      expect(step.stepNumber).toBe(3);
      expect(step.totalSteps).toBe(4);
      expect(step.badge).toBe('Paso 3 de 4');
      expect(step.title).toContain('Catastro y Códigos QR');
      expect(step.iconName).toBe('lote_qr');
      expect(step.highlights.length).toBeGreaterThanOrEqual(3);
      expect(step.highlights.some((h) => h.includes('GPS') || h.includes('pasaportes'))).toBe(true);
    });

    it('paso 4 destaca la Configuración del Sistema (Entorno, Mantenimiento, Temas)', () => {
      const step = ADMIN_ONBOARDING_STEPS[3];
      expect(step.id).toBe('configuracion-del-sistema');
      expect(step.stepNumber).toBe(4);
      expect(step.totalSteps).toBe(4);
      expect(step.badge).toBe('Paso 4 de 4');
      expect(step.title).toContain('Configuración del Sistema');
      expect(step.iconName).toBe('settings');
      expect(step.highlights.length).toBeGreaterThanOrEqual(3);
      expect(step.highlights.some((h) => h.includes('pruebas') || h.includes('mantenimiento'))).toBe(true);
    });
  });

  describe('3. Persistencia en AsyncStorage (@agronex_onboarding_completed_{role})', () => {
    beforeEach(async () => {
      memoryStore.clear();
      await AsyncStorage.clear();
    });

    it('genera la clave canónica adecuada para cada rol', () => {
      expect(getOnboardingKeyForRole('productor')).toBe('@agronex_onboarding_completed_productor');
      expect(getOnboardingKeyForRole('admin')).toBe('@agronex_onboarding_completed_admin');
      expect(ONBOARDING_COMPLETED_KEY_PREFIX).toBe('@agronex_onboarding_completed_');
      expect(ONBOARDING_COMPLETED_GLOBAL_KEY).toBe('@agronex_onboarding_completed');
    });

    it('retorna false cuando el usuario no ha completado el onboarding', async () => {
      const isCompletedProductor = await hasCompletedOnboarding('productor');
      const isCompletedAdmin = await hasCompletedOnboarding('admin');
      expect(isCompletedProductor).toBe(false);
      expect(isCompletedAdmin).toBe(false);
    });

    it('persiste la completitud del rol y en la clave global al completar u omitir', async () => {
      await setOnboardingCompleted('productor');

      const isCompleted = await hasCompletedOnboarding('productor');
      expect(isCompleted).toBe(true);

      const rawRoleValue = await AsyncStorage.getItem('@agronex_onboarding_completed_productor');
      expect(rawRoleValue).toBe('true');

      const rawGlobalValue = await AsyncStorage.getItem('@agronex_onboarding_completed');
      expect(rawGlobalValue).toBe('true');

      // El rol admin no debe verse afectado
      const isAdminCompleted = await hasCompletedOnboarding('admin');
      expect(isAdminCompleted).toBe(false);
    });

    it('permite reiniciar el onboarding para un rol específico', async () => {
      await setOnboardingCompleted('admin');
      expect(await hasCompletedOnboarding('admin')).toBe(true);

      await resetOnboarding('admin');
      expect(await hasCompletedOnboarding('admin')).toBe(false);
    });

    it('permite reiniciar el onboarding para todos los roles simultáneamente', async () => {
      await setOnboardingCompleted('productor');
      await setOnboardingCompleted('admin');
      expect(await hasCompletedOnboarding('productor')).toBe(true);
      expect(await hasCompletedOnboarding('admin')).toBe(true);

      await resetAllOnboarding();
      expect(await hasCompletedOnboarding('productor')).toBe(false);
      expect(await hasCompletedOnboarding('admin')).toBe(false);

      const rawGlobal = await AsyncStorage.getItem('@agronex_onboarding_completed');
      expect(rawGlobal).toBeNull();
    });
  });

  describe('4. Reglas Inmutables de Diseño: Prohibición Estricta de Emojis y Em-Dashes (VAL-CROSS-002)', () => {
    it('garantiza la ausencia absoluta de caracteres emoji en todos los pasos del tour de productor', () => {
      PRODUCER_ONBOARDING_STEPS.forEach((step) => {
        expect(EMOJI_REGEX.test(step.title)).toBe(false);
        expect(EMOJI_REGEX.test(step.subtitle)).toBe(false);
        expect(EMOJI_REGEX.test(step.description)).toBe(false);
        expect(EMOJI_REGEX.test(step.badge)).toBe(false);
        step.highlights.forEach((h) => {
          expect(EMOJI_REGEX.test(h)).toBe(false);
        });
      });
    });

    it('garantiza la ausencia absoluta de caracteres emoji en todos los pasos del tour de administrador', () => {
      ADMIN_ONBOARDING_STEPS.forEach((step) => {
        expect(EMOJI_REGEX.test(step.title)).toBe(false);
        expect(EMOJI_REGEX.test(step.subtitle)).toBe(false);
        expect(EMOJI_REGEX.test(step.description)).toBe(false);
        expect(EMOJI_REGEX.test(step.badge)).toBe(false);
        step.highlights.forEach((h) => {
          expect(EMOJI_REGEX.test(h)).toBe(false);
        });
      });
    });

    it('garantiza la ausencia de guiones largos (em-dashes) en todos los textos de la guía', () => {
      const allSteps = [...PRODUCER_ONBOARDING_STEPS, ...ADMIN_ONBOARDING_STEPS];
      allSteps.forEach((step) => {
        expect(step.title.includes('—')).toBe(false);
        expect(step.subtitle.includes('—')).toBe(false);
        expect(step.description.includes('—')).toBe(false);
        expect(step.badge.includes('—')).toBe(false);
        step.highlights.forEach((h) => {
          expect(h.includes('—')).toBe(false);
        });
        step.targets.forEach((t) => {
          expect(t.title.includes('—')).toBe(false);
          expect(t.detail.includes('—')).toBe(false);
          expect(EMOJI_REGEX.test(t.title)).toBe(false);
          expect(EMOJI_REGEX.test(t.detail)).toBe(false);
        });
      });
    });

    it('sincroniza los focos Spotlight vista por vista y el canal reactivo del asistente de 4 pasos', () => {
      PRODUCER_ONBOARDING_STEPS.forEach((step) => {
        expect(step.targets.length).toBeGreaterThanOrEqual(2);
        expect(step.route.startsWith('/(productor)')).toBe(true);
      });

      ADMIN_ONBOARDING_STEPS.forEach((step) => {
        expect(step.targets.length).toBeGreaterThanOrEqual(1);
        expect(step.route.startsWith('/(admin)')).toBe(true);
      });

      let receivedStep: number | null = null;
      const unsubscribe = subscribeTourWizardStep((s) => {
        receivedStep = s;
      });
      emitTourWizardStep(3);
      expect(receivedStep as unknown as number).toBe(3);
      unsubscribe();
    });

    it('mantiene la sesión global del tour entre módulos y garantiza explicaciones concisas', () => {
      const allSteps = [...PRODUCER_ONBOARDING_STEPS, ...ADMIN_ONBOARDING_STEPS];
      allSteps.forEach((step) => {
        step.targets.forEach((t) => {
          expect(Boolean(t.route)).toBe(true);
          expect(t.detail.length).toBeLessThanOrEqual(95);
        });
      });

      // Verifica que el tour de Productor inicia estrictamente en Inicio y avanza en orden
      const producerRoutes = PRODUCER_ONBOARDING_STEPS.flatMap((s) =>
        s.targets.map((t) => t.route)
      );
      expect(producerRoutes[0]).toBe('/(productor)');
      expect(producerRoutes).toEqual([
        '/(productor)',
        '/(productor)',
        '/(productor)/lot/1',
        '/(productor)/register-activity',
        '/(productor)/register-activity',
        '/(productor)/register-activity',
        '/(productor)/register-activity',
        '/(productor)/offline-queue',
        '/(productor)',
      ]);

      // Verifica que el tour de Administrador inicia en Inicio y avanza en orden
      const adminRoutes = ADMIN_ONBOARDING_STEPS.flatMap((s) =>
        s.targets.map((t) => t.route)
      );
      expect(adminRoutes[0]).toBe('/(admin)');
      expect(adminRoutes).toEqual([
        '/(admin)',
        '/(admin)',
        '/(admin)/producers',
        '/(admin)/producers',
        '/(admin)/lots',
        '/(admin)/lots',
        '/(admin)/settings',
        '/(admin)/settings',
      ]);

      // Verifica que el modal Coachmark móvil sea minimalista (sin barras de pestañas redundantes)
      const fs = require('fs');
      const path = require('path');
      const modalSource = fs.readFileSync(
        path.resolve(__dirname, '../src/components/modals/OnboardingGuideModal.tsx'),
        'utf-8'
      );
      expect(modalSource).toContain('clampSpotlightHole');
      expect(modalSource).not.toContain('moduleTabsRow');
      expect(modalSource).not.toContain('focusPillsRow');
      expect(modalSource).not.toContain('spotlightTagPill');

      const events: Array<{ active: boolean; stepIndex: number; focusIndex: number }> = [];
      const unsub = subscribeGlobalTourSession((sess) => {
        events.push({
          active: sess.active,
          stepIndex: sess.stepIndex,
          focusIndex: sess.focusIndex,
        });
      });

      startGlobalTour('productor', 0, 0);
      expect(getGlobalTourSession().active).toBe(true);
      expect(getGlobalTourSession().role).toBe('productor');

      updateGlobalTourSession({ stepIndex: 2, focusIndex: 1 });
      expect(getGlobalTourSession().stepIndex).toBe(2);
      expect(getGlobalTourSession().focusIndex).toBe(1);

      stopGlobalTour();
      expect(getGlobalTourSession().active).toBe(false);
      expect(events.length).toBe(3);
      unsub();
    });
  });
});
