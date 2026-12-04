// packages/contracts/src/domain.ts
// Entidades de Dominio del Sistema AGRONEX

export type UserRole = 'admin' | 'productor';

export interface User {
  id: string;
  dni: string;
  name: string;
  phone?: string;
  role: UserRole;
  isActive: boolean;
  mustChangePassword?: boolean;
  createdAt: string;
}

// Productor Agrícola (Padrón Oficial)
export interface Producer {
  id: string;
  userId: string;
  dni: string;
  fullName: string;
  phone: string;
  community: string; // Huancas, Chuspi, Andarapa Centro, etc.
  sector: string;
  totalParcels: number;
  status: 'ACTIVO' | 'INACTIVO';
  createdAt: string;
}

// Parcela Georreferenciada (RN-04: 2000 - 3800 m s.n.m.)
export interface Parcel {
  id: string;
  producerId: string;
  name: string;
  latitude: number;
  longitude: number;
  altitudeMsnm: number;
  totalAreaM2: number;
  irrigationType: 'GRAVEDAD' | 'GOTEO' | 'ASPERSION';
  status: 'ACTIVA' | 'INACTIVA';
  createdAt: string;
}

// Lote de Palto Hass (RN-01: Inmutable, RN-05: Eliminación lógica)
export interface Lot {
  id: string;
  parcelId: string;
  producerId: string;
  code: string;       // Formato: LOTE-AND-001
  variety: 'HASS' | 'FUERTE';
  rootstock: string;  // Topa Topa, Zutano, Antillano, etc.
  treeCount: number;
  yearPlanted: number;
  areaM2: number;
  qrToken: string;    // UUID v4 inmutable de trazabilidad pública
  isPublicTraceActive: boolean;
  status: 'ACTIVO' | 'EN_DESCANSO' | 'ELIMINADO_LOGICO';
  createdAt: string;
}

// Los 7 Tipos de Labores del Cuaderno de Campo de Palto Hass
export type ActivityType =
  | 'RIEGO'
  | 'FERTILIZACION'
  | 'PODA'
  | 'SANIDAD'
  | 'COSECHA'
  | 'POSTCOSECHA'
  | 'APLICACION_INSUMOS';

export interface RiegoData {
  method: 'GRAVEDAD' | 'GOTEO' | 'ASPERSION';
  durationHours: number;
  volumeM3?: number;
  waterSource?: string;
}

export interface FertilizacionData {
  fertilizerName: string;
  fertilizerType: 'QUIMICO' | 'ORGANICO' | 'FOLIARES';
  doseKg: number;
  applicationMethod: 'DRENCH' | 'FOLIAR' | 'AL_SUELO';
}

export interface PodaData {
  pruningType: 'FORMACION' | 'MANTENIMIENTO' | 'SANITARIA' | 'REJUVENECIMIENTO';
  toolsDisinfected: boolean;
  wasteTreated: boolean;
}

export interface SanidadData {
  targetPest: string; // Arañita roja, Trips, Antracnosis, Phytophthora, etc.
  productName: string;
  activeIngredient: string;
  dosePerCylinder: string;
  waitingPeriodDays: number; // LMR - Límite Máximo de Residuos
}

export interface CosechaData {
  totalKg: number;
  boxCount: number;
  dryMatterPercentage: number; // RN-03: Mínimo 21.5% para Hass de exportación
  caliberDistribution?: Record<string, number>; // Calibres: 12, 14, 16, 18, 20...
  destiny: 'EXPORTACION' | 'NACIONAL' | 'AGROINDUSTRIA';
}

export interface PostcosechaData {
  packagingBatch: string;
  washDisinfection: boolean;
  temperatureCelsius: number;
  storageDays: number;
}

export interface AplicacionInsumosData {
  productType: 'ENMIENDA_SUELO' | 'BIOESTIMULANTE' | 'REGULADOR_CRECIMIENTO';
  productName: string;
  doseTotal: string;
  purpose: string;
}

export type ActivitySpecificData =
  | RiegoData
  | FertilizacionData
  | PodaData
  | SanidadData
  | CosechaData
  | PostcosechaData
  | AplicacionInsumosData;

// Actividad Agrícola Canónica
export interface Activity {
  id: string;
  lotId: string;
  producerId: string;
  type: ActivityType;
  date: string; // YYYY-MM-DD (RN-02: No fechas futuras en America/Lima)
  description?: string;
  specificData: ActivitySpecificData;
  evidenceCount: number;
  isAudited: boolean;
  auditedBy?: string;
  createdAt: string;
  deletedAt?: string;
  deletedBy?: string;
  deleteReason?: string;
  // Programación y control de labores (retrasos, repeticiones y correcciones):
  scheduledDate?: string;        // Fecha programada original de la labor (YYYY-MM-DD)
  responsibleName?: string;      // Responsable que ejecutó la labor en campo
  scheduleId?: string;           // Programación de labor que originó esta ejecución
  repetitionOfActivityId?: string; // Si la labor repite a una labor anterior
  correctsActivityId?: string;   // Si la labor corrige a una labor anterior
  correctionReason?: string;     // Motivo de la corrección aplicada
}

// -------------------------------------------------------------
// Programación de Labores Agrícolas (Planificación y Control)
// -------------------------------------------------------------
export type LaborScheduleStatus = 'PENDIENTE' | 'EJECUTADA' | 'CANCELADA';

export interface LaborSchedule {
  id: string;
  lotId: string;
  producerId: string;
  activityType: ActivityType;
  plannedDate: string; // YYYY-MM-DD planificada (puede ser futura: es planificación)
  responsibleName?: string; // Responsable designado para ejecutar la labor
  notes?: string;
  status: LaborScheduleStatus;
  executedActivityId?: string; // Labor real que cumplió la programación
  executedDate?: string;       // Fecha real de ejecución (YYYY-MM-DD)
  repetitionOfScheduleId?: string; // Si esta programación repite a una anterior
  reprogrammedFromId?: string;   // Si esta programación reprograma a una anterior retrasada
  cancelReason?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt?: string;
}

// -------------------------------------------------------------
// Acceso a Mercados: Certificaciones y Compradores
// -------------------------------------------------------------
export type CertificationType =
  | 'GLOBALGAP'
  | 'SENASA_BPA'
  | 'ORGANICO'
  | 'FAIRTRADE'
  | 'OTRO';

export type CertificationRequirementStatus =
  | 'PENDIENTE'
  | 'EN_PROCESO'
  | 'CUMPLIDO'
  | 'NO_APLICA';

// Requisito de certificación de acceso a mercados por productor
export interface CertificationRequirement {
  id: string;
  producerId: string;
  certificationType: CertificationType;
  requirement: string; // Descripción del requisito (ej: "Registro de aplicaciones LMR")
  status: CertificationRequirementStatus;
  notes?: string;
  dueDate?: string;      // YYYY-MM-DD
  completedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export type BuyerContactOrigin =
  | 'QR_PUBLICO'   // Oportunidad atribuible al escaneo del QR público de trazabilidad
  | 'REFERENCIA'
  | 'FERIA'
  | 'PROSPECCION'
  | 'OTRO';

export type BuyerContactStatus =
  | 'CONTACTADO'
  | 'INTERESADO'
  | 'NEGOCIACION'
  | 'OPORTUNIDAD'   // Oportunidad comercial concreta (volumen/precio en discusión)
  | 'CERRADO'       // Venta cerrada
  | 'DESCARTADO';

// Comprador contactado / oportunidad comercial del productor
export interface BuyerContact {
  id: string;
  producerId: string;
  lotId?: string;
  companyName: string;   // Empresa compradora (exportadora, agroindustria, etc.)
  contactName?: string;
  phone?: string;
  email?: string;
  country?: string;
  channel?: string;      // Canal de contacto (WhatsApp, correo, visita, etc.)
  origin: BuyerContactOrigin; // Origen de la oportunidad (atribución al QR)
  status: BuyerContactStatus;
  contactDate: string;   // YYYY-MM-DD
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

// Evidencia Fotográfica de Campo
export interface Evidence {
  id: string;
  activityId: string;
  lotId: string;
  localUri?: string;     // Para despliegue visual optimista offline
  remoteUrl?: string;    // URL final tras sincronización / subida multipart
  uploadStatus?: 'PENDING' | 'UPLOADED' | 'FAILED';
  caption?: string;
  capturedAt: string;
  uploadedAt?: string;
  // Auditoria tecnica de evidencias (solo admin, via accion EVIDENCE_AUDIT):
  // solo las APROBADO se publican en el portal publico de trazabilidad.
  auditStatus?: 'APROBADO' | 'RECHAZADO';
  auditedBy?: string;
  auditedAt?: string;
}

// Instrumento Científico de Investigación (Tesis Andarapa N=14 muestra / N=60 total)
export interface ResearchAssessment {
  id: string;
  producerId: string;
  instrumentType: 'VI_SISTEMA_QR' | 'VD_GESTION_AGRICOLA' | 'SUS_USABILIDAD';
  phase: 'PRETEST' | 'POSTEST';
  responses: Record<string, number>; // Ítems 1 a 20: Escala Likert 1 a 5
  totalScore: number;
  evaluatedAt: string;
  evaluatedBy: string;
}
