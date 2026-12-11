// packages/contracts/src/utils.ts
// Utilidades tipadas compartidas por los tres workspaces (contracts, server,
// functions, expo) para eliminar el uso de `any` en limites dinamicos.

/** Extrae el mensaje de un valor capturado en un catch de tipo desconocido. */
export function errorMessage(err: unknown): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'string' && err) return err;
  return 'Error desconocido';
}

/** Vista parcial y segura de datos especificos de COSECHA recibidos del cliente. */
export interface CosechaDataLike {
  destiny?: unknown;
  dryMatterPercentage?: unknown;
  totalKg?: unknown;
  boxCount?: unknown;
  cratesCount?: unknown;
}

export function asCosechaDataLike(value: unknown): CosechaDataLike | null {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    return value as CosechaDataLike;
  }
  return null;
}

/**
 * Senal de infraccion RN-03 a partir del specificData crudo del cliente:
 * true si declara destino EXPORTACION o reporta materia seca por debajo
 * del umbral de exportacion (21.5%). Complementa el refine del esquema Zod
 * para clasificar el errorCode de rechazos por accion.
 */
export function cosechaRn03Signal(
  type: string,
  specificData: unknown,
  minDryMatter = 21.5
): boolean {
  if (type !== 'COSECHA') return false;
  const sd = asCosechaDataLike(specificData);
  if (!sd) return false;
  if (sd.destiny === 'EXPORTACION') return true;
  return (
    sd.dryMatterPercentage !== undefined &&
    Number(sd.dryMatterPercentage) < minDryMatter
  );
}

/**
 * Excluye labores reemplazadas por una corrección posterior al calcular métricas.
 * La línea de tiempo puede conservar ambas para auditoría, pero una métrica de
 * producción no debe sumar el valor original y su corrección como si fueran dos cosechas.
 */
export function withoutSupersededActivities<T extends { id: string; correctsActivityId?: string | null }>(
  activities: T[]
): T[] {
  const supersededIds = new Set(
    activities
      .map((activity) => activity.correctsActivityId)
      .filter((id): id is string => Boolean(id))
  );
  return activities.filter((activity) => !supersededIds.has(activity.id));
}

// DTOs públicos explícitos para /trace/:token. No exponen identificadores internos,
// responsables, motivos de corrección, observaciones privadas ni destino comercial detallado.
export interface PublicTraceLotDto {
  code: string;
  qrToken: string;
  variety?: string;
  rootstock?: string;
  treeCount?: number;
  yearPlanted?: number;
  areaM2?: number;
  status?: string;
}

export interface PublicTraceParcelDto {
  name?: string;
  latitude?: number;
  longitude?: number;
  altitudeMsnm?: number;
  irrigationType?: string;
  valley?: string;
  region?: string;
}

export interface PublicTraceProducerDto {
  community?: string;
  sector?: string;
  nameInitials?: string;
}

export interface PublicTraceActivityDto {
  type: string;
  date: string;
  summary: string;
  publicData: Record<string, unknown>;
}

export interface PublicTraceEvidenceDto {
  remoteUrl: string;
  caption?: string;
  capturedAt?: string;
}

const PUBLIC_ACTIVITY_DATA_KEYS: Record<string, string[]> = {
  PREPARACION_TERRENO: ['workType', 'method', 'depthCm', 'areaWorkedM2'],
  SIEMBRA: ['plantingMethod', 'variety', 'rootstock', 'plantsCount', 'holesCount', 'plantingDensity'],
  RIEGO: ['method', 'durationHours', 'volumeM3'],
  FERTILIZACION: ['fertilizerName', 'fertilizerType', 'doseKg', 'applicationMethod', 'nutrientComposition', 'phenologicalStage'],
  SANIDAD: ['targetPest', 'productName', 'activeIngredient', 'dosePerCylinder', 'waitingPeriodDays', 'applicationMethod', 'incidenceLevel'],
  PODA: ['pruningType', 'toolsDisinfected', 'wasteTreated', 'affectedTrees'],
  DESHIERBO: ['method', 'herbicideName', 'dose', 'areaWorkedM2', 'weedSpecies'],
  MANTENIMIENTO_CULTIVO: ['maintenanceType', 'materialsUsed', 'affectedTrees'],
  COSECHA: ['totalKg', 'boxCount', 'dryMatterPercentage', 'predominantCaliber', 'harvestMethod', 'selectionInField'],
  SELECCION: ['totalKg', 'selectedKg', 'rejectedKg', 'selectionCriteria'],
  CLASIFICACION: ['totalKg', 'caliberDistribution', 'classificationMethod', 'packagingType'],
  POSTCOSECHA: ['washDisinfection', 'temperatureCelsius', 'storageDays', 'processType', 'packagingType', 'selectionMethod'],
  APLICACION_INSUMOS: ['productType', 'productName', 'doseTotal', 'purpose', 'applicationMethod'],
};

const PUBLIC_ACTIVITY_LABELS: Record<string, string> = {
  PREPARACION_TERRENO: 'Preparación de terreno',
  SIEMBRA: 'Siembra',
  RIEGO: 'Riego',
  FERTILIZACION: 'Fertilización',
  SANIDAD: 'Sanidad vegetal',
  PODA: 'Poda',
  DESHIERBO: 'Deshierbo',
  MANTENIMIENTO_CULTIVO: 'Mantenimiento del cultivo',
  COSECHA: 'Cosecha',
  SELECCION: 'Selección',
  CLASIFICACION: 'Clasificación',
  POSTCOSECHA: 'Postcosecha',
  APLICACION_INSUMOS: 'Aplicación de insumos',
};

function enumText(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  return value.trim().toLowerCase().replace(/_/g, ' ');
}

function numberText(value: unknown, suffix: string): string | null {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return null;
  return `${parsed}${suffix}`;
}

function joinSummary(parts: Array<string | null | undefined>): string {
  return parts.filter((part): part is string => Boolean(part)).join(' · ');
}

export function pickPublicActivityData(type: string, specificData: unknown): Record<string, unknown> {
  if (!specificData || typeof specificData !== 'object' || Array.isArray(specificData)) return {};
  const source = specificData as Record<string, unknown>;
  const allowedKeys = PUBLIC_ACTIVITY_DATA_KEYS[type] || [];
  const result: Record<string, unknown> = {};
  for (const key of allowedKeys) {
    if (source[key] !== undefined) result[key] = source[key];
  }
  return result;
}

export function buildPublicActivitySummary(type: string, publicData: Record<string, unknown>): string {
  const label = PUBLIC_ACTIVITY_LABELS[type] || 'Labor agrícola';
  let detail = '';

  switch (type) {
    case 'RIEGO':
      detail = joinSummary([
        enumText(publicData.method),
        numberText(publicData.durationHours, ' h'),
        numberText(publicData.volumeM3, ' m³'),
      ]);
      break;
    case 'FERTILIZACION':
      detail = joinSummary([
        enumText(publicData.fertilizerType),
        numberText(publicData.doseKg, ' kg'),
        enumText(publicData.applicationMethod),
      ]);
      break;
    case 'SANIDAD':
      detail = joinSummary([
        typeof publicData.targetPest === 'string' ? `Objetivo: ${publicData.targetPest}` : null,
        numberText(publicData.waitingPeriodDays, ' días de carencia'),
      ]);
      break;
    case 'PODA':
      detail = joinSummary([
        enumText(publicData.pruningType),
        numberText(publicData.affectedTrees, ' árboles'),
      ]);
      break;
    case 'COSECHA':
      detail = joinSummary([
        numberText(publicData.totalKg, ' kg'),
        numberText(publicData.boxCount, ' jabas'),
        numberText(publicData.dryMatterPercentage, '% MS'),
      ]);
      break;
    case 'SIEMBRA':
      detail = joinSummary([
        numberText(publicData.plantsCount, ' plantas'),
        enumText(publicData.plantingMethod),
      ]);
      break;
    case 'SELECCION':
      detail = joinSummary([
        numberText(publicData.selectedKg, ' kg seleccionados'),
        numberText(publicData.totalKg, ' kg evaluados'),
      ]);
      break;
    case 'CLASIFICACION':
      detail = joinSummary([
        numberText(publicData.totalKg, ' kg clasificados'),
        enumText(publicData.classificationMethod),
      ]);
      break;
    case 'POSTCOSECHA':
      detail = joinSummary([
        enumText(publicData.processType),
        numberText(publicData.storageDays, ' días de almacenamiento'),
      ]);
      break;
    case 'APLICACION_INSUMOS':
      detail = joinSummary([
        typeof publicData.productName === 'string' ? publicData.productName : null,
        typeof publicData.doseTotal === 'string' ? publicData.doseTotal : null,
      ]);
      break;
    case 'DESHIERBO':
    case 'PREPARACION_TERRENO':
    case 'MANTENIMIENTO_CULTIVO':
      detail = joinSummary([
        enumText(publicData.method),
        enumText(publicData.workType),
        enumText(publicData.maintenanceType),
      ]);
      break;
    default:
      detail = '';
  }

  return detail ? `${label} · ${detail}` : `${label} registrada`;
}

export function buildPublicTraceActivity(activity: {
  type: string;
  date: string;
  specificData?: unknown;
}): PublicTraceActivityDto {
  const publicData = pickPublicActivityData(activity.type, activity.specificData);
  return {
    type: activity.type,
    date: activity.date,
    summary: buildPublicActivitySummary(activity.type, publicData),
    publicData,
  };
}

export function buildPublicTraceEvidence(evidence: {
  remoteUrl?: string | null;
  caption?: string | null;
  capturedAt?: string;
}): PublicTraceEvidenceDto | null {
  if (!evidence.remoteUrl) return null;
  return {
    remoteUrl: evidence.remoteUrl,
    caption: evidence.caption ?? undefined,
    capturedAt: evidence.capturedAt,
  };
}
