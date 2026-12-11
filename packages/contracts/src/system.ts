// packages/contracts/src/system.ts
// Contratos de gestion de entorno, semillas y auditoria de sistema (AGRONEX)

import type { Snapshot } from './sync';

export type SystemMode = 'PRUEBAS' | 'PRODUCCION';

export type SystemActionType =
  | 'SWITCH_MODE'
  | 'RESET_DATA'
  | 'SEED_EXECUTED'
  | 'MAINTENANCE_TOGGLE';

export interface SystemAuditLog {
  id: string;
  action: SystemActionType;
  previousMode?: SystemMode;
  newMode: SystemMode;
  timestamp: string; // ISO-8601
  executedBy: string; // Nombre o DNI del administrador
  reason?: string;
  details?: string;
}

export interface SystemConfigState {
  mode: SystemMode;
  isMaintenanceMode?: boolean;
  maintenanceMessage?: string;
  lastResetAt?: string;
  lastResetBy?: string;
  auditHistory: SystemAuditLog[];
}

export interface SwitchModeRequest {
  mode: SystemMode;
  reason?: string;
  adminPassword?: string;
  /** Confirmacion explicita obligatoria al activar PRODUCCION: "PRODUCCION_CONFIRM". */
  confirmToken?: string;
}

export interface ResetDataRequest {
  confirmToken: string; // Confirmacion explicita: ej. "RESET_CONFIRM"
  reason?: string;
}

export interface MaintenanceModeRequest {
  enabled?: boolean;
  isMaintenanceMode?: boolean;
  message?: string;
  reason?: string;
}

export interface SystemMutationResponse {
  ok: boolean;
  mode?: SystemMode;
  snapshot?: Snapshot;
  /** Contraseña demo generada una sola vez al restaurar PRUEBAS; nunca persistida por el servidor. */
  generatedProducerPassword?: string;
  message?: string;
  error?: string;
}
