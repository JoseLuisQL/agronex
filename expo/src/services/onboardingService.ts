// expo/src/services/onboardingService.ts
// Servicio de Guía Interactiva Vista por Vista con Spotlight Coachmark (@edwardloopez/react-native-coachmark)
// Andean Botanical Precision - Cero Emojis - Cero Em-Dashes
// Conforme a VAL-ONBOARD-001 y persistencia particionada en AsyncStorage

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SemanticIconName } from '../theme/icons';

export type OnboardingRole = 'productor' | 'admin';

export interface OnboardingTargetFocus {
  id: string;
  targetId: string;
  fallbackTargetId?: string;
  label: string;
  viewTag?: string;
  title: string;
  detail: string;
  route: string;
  wizardStep?: 1 | 2 | 3 | 4;
}

export interface OnboardingStep {
  id: string;
  stepNumber: number;
  totalSteps: number;
  badge: string;
  shortLabel: string;
  viewLabel: string;
  title: string;
  subtitle: string;
  description: string;
  iconName: SemanticIconName;
  highlights: string[];
  route: string;
  actionLabel: string;
  targets: OnboardingTargetFocus[];
}

/**
 * Canal reactivo para sincronizar el paso interno del Cuaderno de Campo (register-activity)
 * mientras el tour Spotlight explica cada sección vista por vista en tiempo real.
 */
type WizardStepListener = (step: 1 | 2 | 3 | 4) => void;
const wizardStepListeners = new Set<WizardStepListener>();

export function subscribeTourWizardStep(listener: WizardStepListener): () => void {
  wizardStepListeners.add(listener);
  return () => {
    wizardStepListeners.delete(listener);
  };
}

export function emitTourWizardStep(step: 1 | 2 | 3 | 4): void {
  wizardStepListeners.forEach((fn) => fn(step));
}

/**
 * Estado global del tour para mantener la guía abierta al navegar entre vistas (router.push)
 */
export interface GlobalTourSessionState {
  active: boolean;
  role: OnboardingRole;
  stepIndex: number;
  focusIndex: number;
}

let globalTourSession: GlobalTourSessionState = {
  active: false,
  role: 'productor',
  stepIndex: 0,
  focusIndex: 0,
};

const globalTourListeners = new Set<(state: GlobalTourSessionState) => void>();

export function getGlobalTourSession(): GlobalTourSessionState {
  return globalTourSession;
}

export function updateGlobalTourSession(partial: Partial<GlobalTourSessionState>): void {
  globalTourSession = { ...globalTourSession, ...partial };
  globalTourListeners.forEach((fn) => fn(globalTourSession));
}

export function startGlobalTour(role: OnboardingRole = 'productor', stepIndex = 0, focusIndex = 0): void {
  updateGlobalTourSession({
    active: true,
    role,
    stepIndex,
    focusIndex,
  });
}

export function stopGlobalTour(): void {
  updateGlobalTourSession({
    active: false,
  });
}

export function subscribeGlobalTourSession(
  listener: (state: GlobalTourSessionState) => void
): () => void {
  globalTourListeners.add(listener);
  return () => {
    globalTourListeners.delete(listener);
  };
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
 * Pasos del recorrido guiado para Productores.
 * El orden de vistas sigue estrictamente el menú desde el Inicio:
 * 1. Inicio (/(productor)) -> 2. Mi Lote (/(productor)/lot/1) -> 3. Cuaderno (/(productor)/register-activity) -> 4. Sincronizar (/(productor)/offline-queue)
 */
export const PRODUCER_ONBOARDING_STEPS: OnboardingStep[] = [
  {
    id: 'cuaderno-de-campo',
    stepNumber: 1,
    totalSteps: 3,
    badge: 'Paso 1 de 3',
    shortLabel: 'Inicio y Lote',
    viewLabel: 'Inicio y Mi Lote',
    title: 'Inicio y Cuaderno de Campo',
    subtitle: 'Tu parcela, código QR y acceso rápido',
    description:
      'Desde la pantalla de Inicio consultas tu lote activo, abres tu código QR y entras al Cuaderno de Campo.',
    iconName: 'harvest',
    highlights: [
      'Botones simples para el conteo de cajas y kilos cosechados',
      'Aviso automático para evitar fechas futuras por error',
      'Revisión al instante de materia seca para exportación',
    ],
    route: '/(productor)',
    actionLabel: 'Ir al Inicio',
    targets: [
      {
        id: 'focus-home-lot',
        targetId: 'prod-lot-card',
        fallbackTargetId: 'prod-cta-section',
        label: 'Tu Lote',
        viewTag: '1. Inicio',
        title: 'Tu Lote y Parcela Activa',
        detail:
          'Consulta el estado de tu parcela Hass y abre tu código QR con un toque.',
        route: '/(productor)',
      },
      {
        id: 'focus-home-cta',
        targetId: 'prod-cta-section',
        fallbackTargetId: 'prod-lot-card',
        label: 'Anotar',
        viewTag: '1. Inicio',
        title: 'Botón Anotar Trabajo',
        detail:
          'Toca este botón principal cada vez que quieras registrar una labor del día.',
        route: '/(productor)',
      },
      {
        id: 'focus-lot-qr',
        targetId: 'prod-lot-qr-card',
        fallbackTargetId: 'prod-lot-card',
        label: 'Mi Lote',
        viewTag: '2. Mi Lote',
        title: 'Ficha Técnica y Pasaporte QR',
        detail:
          'Revisa los datos técnicos de tu lote y comparte el certificado QR con compradores.',
        route: '/(productor)/lot/1',
      },
    ],
  },
  {
    id: 'captura-de-fotos',
    stepNumber: 2,
    totalSteps: 3,
    badge: 'Paso 2 de 3',
    shortLabel: 'Cuaderno',
    viewLabel: 'Cuaderno de Campo',
    title: 'Captura de Fotos y Registro Guiado',
    subtitle: 'Anota tu labor en 4 pasos simples',
    description:
      'Registra cosecha, riego, abono o poda paso a paso y adjunta fotos opcionales desde tu celular.',
    iconName: 'camera',
    highlights: [
      'Respaldo visual con la cámara de tu celular en cada trabajo',
      'Mayor confianza y respaldo para los compradores de tu fruta',
      'Fotos livianas que no llenan la memoria de tu teléfono',
    ],
    route: '/(productor)/register-activity',
    actionLabel: 'Abrir Cuaderno',
    targets: [
      {
        id: 'focus-wizard-step1',
        targetId: 'prod-step1-lot-date',
        fallbackTargetId: 'prod-wizard-steps',
        label: 'Paso 1',
        viewTag: '3. Cuaderno',
        title: 'Paso 1: Lugar y Fecha',
        detail:
          'Confirma tu parcela y elige con un toque si trabajaste hoy o ayer.',
        route: '/(productor)/register-activity',
        wizardStep: 1,
      },
      {
        id: 'focus-wizard-step2',
        targetId: 'prod-step2-labor-grid',
        fallbackTargetId: 'prod-active-step-card',
        label: 'Paso 2',
        viewTag: '3. Cuaderno',
        title: 'Paso 2: Elegir Trabajo',
        detail:
          'Toca la tarjeta de la labor realizada: Cosechar, Regar, Abonar, Podar o Sanidad.',
        route: '/(productor)/register-activity',
        wizardStep: 2,
      },
      {
        id: 'focus-wizard-step3',
        targetId: 'prod-step3-stepper',
        fallbackTargetId: 'prod-active-step-card',
        label: 'Paso 3',
        viewTag: '3. Cuaderno',
        title: 'Paso 3: Conteo con [-] y [+]',
        detail:
          'Usa los botones [-] y [+] para indicar tus jabas o tus horas de riego sin escribir.',
        route: '/(productor)/register-activity',
        wizardStep: 3,
      },
      {
        id: 'focus-wizard-step4',
        targetId: 'prod-step4-photos',
        fallbackTargetId: 'prod-wizard-footer',
        label: 'Paso 4',
        viewTag: '3. Cuaderno',
        title: 'Paso 4: Fotos y Guardar',
        detail:
          'Verifica el resumen, adjunta hasta 4 fotos opcionales y presiona Guardar.',
        route: '/(productor)/register-activity',
        wizardStep: 4,
      },
    ],
  },
  {
    id: 'sincronizacion-sin-conexion',
    stepNumber: 3,
    totalSteps: 3,
    badge: 'Paso 3 de 3',
    shortLabel: 'Sincronizar',
    viewLabel: 'Sincronización y Menú',
    title: 'Sincronización Sin Conexión',
    subtitle: 'Funciona en tu chacra aunque no tengas internet',
    description:
      'Tus registros se guardan al instante en el celular sin internet y se envían solos al volver la señal.',
    iconName: 'shield_check',
    highlights: [
      'Guardado inmediato a 0 ms sin esperar señal sin conexión',
      'Pantalla de estado para ver qué trabajos faltan enviar',
      'Tus anotaciones nunca se borran aunque apagues el celular',
    ],
    route: '/(productor)/offline-queue',
    actionLabel: 'Ver Sincronización',
    targets: [
      {
        id: 'focus-offline-status',
        targetId: 'prod-offline-status',
        fallbackTargetId: 'prod-nav-bar',
        label: 'Sin Señal',
        viewTag: '4. Sincronizar',
        title: 'Respaldo Sin Conexión',
        detail:
          'Aquí ves los trabajos guardados sin internet; al volver la señal se envían solos.',
        route: '/(productor)/offline-queue',
      },
      {
        id: 'focus-bottom-nav',
        targetId: 'prod-nav-bar',
        fallbackTargetId: 'prod-lot-card',
        label: 'Menú',
        viewTag: '5. Navegación',
        title: 'Menú Inferior de 5 Vistas',
        detail:
          'Cambia en cualquier momento entre Inicio, Mi Lote, Cuaderno, Sincronizar y Perfil.',
        route: '/(productor)',
      },
    ],
  },
];

/**
 * Pasos del recorrido guiado para Administradores en orden desde el Inicio:
 * 1. Panel de Control (/(admin)) -> 2. Padrón Agrícola (/(admin)/producers) -> 3. Catastro QR (/(admin)/lots) -> 4. Sistema (/(admin)/settings)
 */
export const ADMIN_ONBOARDING_STEPS: OnboardingStep[] = [
  {
    id: 'panel-de-control',
    stepNumber: 1,
    totalSteps: 4,
    badge: 'Paso 1 de 4',
    shortLabel: 'Inicio',
    viewLabel: 'Vista 1: Panel Territorial',
    title: 'Panel de Control Territorial',
    subtitle: 'Resumen en vivo del valle de Andarapa',
    description:
      'Supervisa productores activos, lotes registrados, clima local y calidad de cosecha en tiempo real.',
    iconName: 'dashboard',
    highlights: [
      'Actividad reciente y fotos enviadas desde las parcelas',
      'Control de materia seca para exportación (norma RN-03 >= 21.5%)',
      'Clima actual del valle y alertas rápidas por lote',
    ],
    route: '/(admin)',
    actionLabel: 'Ver Panel Principal',
    targets: [
      {
        id: 'focus-admin-kpis',
        targetId: 'admin-kpi-section',
        label: 'Indicadores',
        viewTag: '1. Inicio',
        title: 'Indicadores y Norma RN-03',
        detail:
          'Supervisa agricultores activos, hectáreas y materia seca (>= 21.5%) en vivo.',
        route: '/(admin)',
      },
      {
        id: 'focus-admin-audit',
        targetId: 'admin-audit-section',
        label: 'Auditoría',
        viewTag: '1. Inicio',
        title: 'Auditoría de Labores y Fotos',
        detail:
          'Revisa cada trabajo sincronizado e inspecciona las fotografías de las parcelas.',
        route: '/(admin)',
      },
    ],
  },
  {
    id: 'padron-agricola',
    stepNumber: 2,
    totalSteps: 4,
    badge: 'Paso 2 de 4',
    shortLabel: 'Productores',
    viewLabel: 'Vista 2: Padrón de Productores',
    title: 'Padrón Agrícola de Productores',
    subtitle: 'Directorio de agricultores y accesos',
    description:
      'Registra y busca productores de palto Hass por comunidad, DNI o nombre y administra sus cuentas.',
    iconName: 'users',
    highlights: [
      'Búsqueda instantánea por nombre, DNI o comunidad andina',
      'Resumen de terrenos y lotes asociados a cada agricultor',
      'Gestión de usuarios, roles y restablecimiento de claves',
    ],
    route: '/(admin)/producers',
    actionLabel: 'Abrir Padrón',
    targets: [
      {
        id: 'focus-admin-producers-summary',
        targetId: 'admin-producers-summary',
        fallbackTargetId: 'admin-kpi-section',
        label: 'Sectores',
        viewTag: '2. Productores',
        title: 'Resumen por Sectores Comunales',
        detail:
          'Consulta el total de agricultores activos y árboles por sector en Andarapa.',
        route: '/(admin)/producers',
      },
      {
        id: 'focus-admin-producers',
        targetId: 'admin-producers-section',
        fallbackTargetId: 'admin-kpi-section',
        label: 'Buscador',
        viewTag: '2. Productores',
        title: 'Buscador por DNI y Registro',
        detail:
          'Filtra por DNI, nombre o comunidad y usa Nuevo Productor para dar de alta.',
        route: '/(admin)/producers',
      },
    ],
  },
  {
    id: 'catastro-y-codigos-qr',
    stepNumber: 3,
    totalSteps: 4,
    badge: 'Paso 3 de 4',
    shortLabel: 'Lotes QR',
    viewLabel: 'Vista 3: Lotes y Códigos QR',
    title: 'Catastro y Códigos QR',
    subtitle: 'Terrenos, lotes y pasaporte público de trazabilidad',
    description:
      'Registra parcelas entre 2,000 y 3,800 m s.n.m. y genera códigos QR verificables para cada lote.',
    iconName: 'lote_qr',
    highlights: [
      'Ubicación GPS y validación automática de altitud (RN-04)',
      'Emisión de pasaportes QR públicos para compradores',
      'Historial inmutable de labores por lote de palto Hass',
    ],
    route: '/(admin)/lots',
    actionLabel: 'Ver Lotes QR',
    targets: [
      {
        id: 'focus-admin-lots-kpis',
        targetId: 'admin-lots-kpis',
        fallbackTargetId: 'admin-kpi-section',
        label: 'Métricas QR',
        viewTag: '3. Lotes QR',
        title: 'Superficie y Trazabilidad RN-01',
        detail:
          'Monitorea los lotes activos, hectáreas cultivadas y cobertura de códigos QR.',
        route: '/(admin)/lots',
      },
      {
        id: 'focus-admin-lots',
        targetId: 'admin-lots-section',
        fallbackTargetId: 'admin-audit-section',
        label: 'Catastro',
        viewTag: '3. Lotes QR',
        title: 'Catastro y Pasaporte QR Público',
        detail:
          'Busca por código de lote, verifica la altitud RN-04 y abre el certificado público.',
        route: '/(admin)/lots',
      },
    ],
  },
  {
    id: 'configuracion-del-sistema',
    stepNumber: 4,
    totalSteps: 4,
    badge: 'Paso 4 de 4',
    shortLabel: 'Sistema',
    viewLabel: 'Vista 4: Configuración',
    title: 'Configuración del Sistema',
    subtitle: 'Modo de operación, mantenimiento y apariencia',
    description:
      'Alterna entre datos de demostración y producción limpia, activa mantenimiento o cambia el tema visual.',
    iconName: 'settings',
    highlights: [
      'Cambio seguro entre entorno de pruebas y producción limpia',
      'Modo de mantenimiento para resguardar la sincronización',
      'Tema claro de alto contraste solar y tema oscuro adaptable',
    ],
    route: '/(admin)/settings',
    actionLabel: 'Abrir Configuración',
    targets: [
      {
        id: 'focus-admin-settings',
        targetId: 'admin-settings-section',
        fallbackTargetId: 'admin-kpi-section',
        label: 'Entorno',
        viewTag: '4. Sistema',
        title: 'Entorno de Pruebas vs. Producción',
        detail:
          'Alterna entre el padrón de demostración y el modo de producción limpia.',
        route: '/(admin)/settings',
      },
      {
        id: 'focus-admin-maintenance',
        targetId: 'admin-settings-maintenance',
        fallbackTargetId: 'admin-settings-section',
        label: 'Mantenimiento',
        viewTag: '4. Sistema',
        title: 'Mantenimiento y Reinicio del Tour',
        detail:
          'Pausa temporalmente la sincronización o vuelve a abrir esta guía cuando quieras.',
        route: '/(admin)/settings',
      },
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
