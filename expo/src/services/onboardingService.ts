// expo/src/services/onboardingService.ts
// Servicio de Guía Interactiva de Primer Uso (Onboarding Tour by Role)
// Andean Botanical Precision • Cero Emojis • Cero Em-Dashes
// Conforme a VAL-ONBOARD-001 y persistencia particionada en AsyncStorage

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SemanticIconName } from '../theme/icons';

export type OnboardingRole = 'productor' | 'admin';

export interface OnboardingStep {
  id: string;
  stepNumber: number;
  totalSteps: number;
  badge: string;
  title: string;
  subtitle: string;
  description: string;
  iconName: SemanticIconName;
  highlights: string[];
}

/**
 * Prefijo canónico para almacenamiento por rol (@agronex_onboarding_completed_{role})
 */
export const ONBOARDING_COMPLETED_KEY_PREFIX = '@agronex_onboarding_completed_';

/**
 * Clave canónica legacy/global (@agronex_onboarding_completed)
 */
export const ONBOARDING_COMPLETED_GLOBAL_KEY = '@agronex_onboarding_completed';

/**
 * Retorna la clave de AsyncStorage asociada al rol especificado
 */
export function getOnboardingKeyForRole(role: string): string {
  return `${ONBOARDING_COMPLETED_KEY_PREFIX}${role}`;
}

/**
 * Pasos del recorrido guiado para Productores (3 pasos visuales no técnicos):
 * 1. Cuaderno de Campo
 * 2. Captura de Fotos
 * 3. Sincronización Sin Conexión
 */
export const PRODUCER_ONBOARDING_STEPS: OnboardingStep[] = [
  {
    id: 'cuaderno-de-campo',
    stepNumber: 1,
    totalSteps: 3,
    badge: 'Paso 1 de 3',
    title: 'Cuaderno de Campo Digital',
    subtitle: 'Registro ágil de labores agronómicas',
    description:
      'Anota de manera sencilla tus labores diarias de cosecha, riego, abonado, poda y sanidad con controles táctiles optimizados para el trabajo en parcela.',
    iconName: 'harvest',
    highlights: [
      'Controles táctiles de alta visibilidad para conteo de cajas y kilos',
      'Validación automática para evitar fechas futuras erróneas',
      'Cálculo instantáneo de materia seca para el estándar de exportación',
    ],
  },
  {
    id: 'captura-de-fotos',
    stepNumber: 2,
    totalSteps: 3,
    badge: 'Paso 2 de 3',
    title: 'Captura de Fotos y Evidencias',
    subtitle: 'Respaldo fotográfico directo desde la parcela',
    description:
      'Toma fotos de tus árboles, frutos y labores directamente con la cámara de tu celular o elígelas desde la galería para certificar la calidad de tu producción.',
    iconName: 'camera',
    highlights: [
      'Respaldo visual georreferenciado por cada labor agrícola',
      'Certificación fitosanitaria transparente para compradores',
      'Optimización ligera de imágenes para no saturar la memoria del celular',
    ],
  },
  {
    id: 'sincronizacion-sin-conexion',
    stepNumber: 3,
    totalSteps: 3,
    badge: 'Paso 3 de 3',
    title: 'Sincronización Sin Conexión',
    subtitle: 'Trabaja sin interrupciones en zonas sin cobertura',
    description:
      'En el campo no siempre hay internet. AGRONEX guarda tus anotaciones de forma segura en el celular y las envía automáticamente al volver a tener señal.',
    iconName: 'shield_check',
    highlights: [
      'Cero demoras: los formularios se guardan inmediatamente a 0 ms',
      'Bandeja de sincronización para consultar labores pendientes de envío',
      'Tus registros nunca se pierden aunque se apague el dispositivo',
    ],
  },
];

/**
 * Pasos del recorrido guiado para Administradores (4 pasos visuales no técnicos):
 * 1. Panel de Control
 * 2. Padrón Agrícola
 * 3. Catastro y Códigos QR
 * 4. Configuración del Sistema
 */
export const ADMIN_ONBOARDING_STEPS: OnboardingStep[] = [
  {
    id: 'panel-de-control',
    stepNumber: 1,
    totalSteps: 4,
    badge: 'Paso 1 de 4',
    title: 'Panel de Control Territorial',
    subtitle: 'Visión integral del valle de Andarapa',
    description:
      'Monitorea en tiempo real los indicadores consolidados de la cooperativa: cantidad de productores activos, superficie catastrada y cumplimiento de calidad.',
    iconName: 'dashboard',
    highlights: [
      'Supervisión en vivo de labores y evidencias enviadas desde campo',
      'Telemetría del porcentaje de materia seca (norma RN-03 >= 21.5%)',
      'Pronóstico meteorológico en tiempo real y alertas agronómicas',
    ],
  },
  {
    id: 'padron-agricola',
    stepNumber: 2,
    totalSteps: 4,
    badge: 'Paso 2 de 4',
    title: 'Padrón Agrícola de Productores',
    subtitle: 'Gestión organizada de la comunidad agrícola',
    description:
      'Administra el padrón oficial de productores de palto Hass, consulta sus datos por comunidad o sector y gestiona los permisos de usuario del sistema.',
    iconName: 'users',
    highlights: [
      'Búsqueda rápida por nombre completo, DNI o comunidad',
      'Ficha técnica individual con historial de parcelas y labores',
      'Control estricto de roles y credenciales de acceso',
    ],
  },
  {
    id: 'catastro-y-codigos-qr',
    stepNumber: 3,
    totalSteps: 4,
    badge: 'Paso 3 de 4',
    title: 'Catastro y Códigos QR',
    subtitle: 'Georreferenciación y pasaportes de exportación',
    description:
      'Catastra parcelas en el piso altitudinal de Andarapa (2,000 a 3,800 m s.n.m.) y emite códigos QR inmutables para la verificación pública internacional.',
    iconName: 'lote_qr',
    highlights: [
      'Captura satelital GPS con telemetría de precisión en metros',
      'Visor de mapa interactivo para fijar coordenadas de campo',
      'Códigos QR públicos y verificables para trazabilidad de exportación',
    ],
  },
  {
    id: 'configuracion-del-sistema',
    stepNumber: 4,
    totalSteps: 4,
    badge: 'Paso 4 de 4',
    title: 'Configuración del Sistema',
    subtitle: 'Control de entorno, mantenimiento y preferencias',
    description:
      'Administra el ciclo del sistema: alterna entre modo de pruebas científicas y producción limpia, gestiona el mantenimiento técnico y personaliza temas.',
    iconName: 'settings',
    highlights: [
      'Conmutación segura de entorno con registro de auditoría',
      'Modo de mantenimiento para proteger la cola de sincronización',
      'Alternancia accesible de tema claro u oscuro con alto contraste solar',
    ],
  },
];

/**
 * Obtiene los pasos adecuados según el rol
 */
export function getOnboardingStepsForRole(role?: string | null): OnboardingStep[] {
  if (role === 'admin') {
    return ADMIN_ONBOARDING_STEPS;
  }
  return PRODUCER_ONBOARDING_STEPS;
}

/**
 * Verifica si el usuario ha completado el onboarding para su rol
 */
export async function hasCompletedOnboarding(role: string): Promise<boolean> {
  try {
    const roleKey = getOnboardingKeyForRole(role);
    const completed = await AsyncStorage.getItem(roleKey);
    return completed === 'true';
  } catch (error) {
    console.warn('[Onboarding] Error al consultar estado en AsyncStorage:', error);
    return false;
  }
}

/**
 * Marca el onboarding como completado tanto para el rol como en la clave global
 */
export async function setOnboardingCompleted(role: string): Promise<void> {
  try {
    const roleKey = getOnboardingKeyForRole(role);
    await Promise.all([
      AsyncStorage.setItem(roleKey, 'true'),
      AsyncStorage.setItem(ONBOARDING_COMPLETED_GLOBAL_KEY, 'true'),
    ]);
  } catch (error) {
    console.warn('[Onboarding] Error al guardar completitud en AsyncStorage:', error);
  }
}

/**
 * Reinicia el estado de onboarding para un rol específico
 */
export async function resetOnboarding(role: string): Promise<void> {
  try {
    const roleKey = getOnboardingKeyForRole(role);
    await AsyncStorage.removeItem(roleKey);
  } catch (error) {
    console.warn('[Onboarding] Error al reiniciar estado en AsyncStorage:', error);
  }
}

/**
 * Reinicia el estado de onboarding para todos los roles y la clave global
 */
export async function resetAllOnboarding(): Promise<void> {
  try {
    await Promise.all([
      AsyncStorage.removeItem(getOnboardingKeyForRole('productor')),
      AsyncStorage.removeItem(getOnboardingKeyForRole('admin')),
      AsyncStorage.removeItem(ONBOARDING_COMPLETED_GLOBAL_KEY),
    ]);
  } catch (error) {
    console.warn('[Onboarding] Error al reiniciar todo en AsyncStorage:', error);
  }
}
