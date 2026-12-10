// packages/contracts/src/validation.ts
// Esquemas de Validación Zod para el Sistema AGRONEX

import { z } from 'zod';
import type { ActivityType } from './domain';

/**
 * Retorna la fecha actual en formato YYYY-MM-DD para la zona horaria de Andarapa (America/Lima).
 */
export function getTodayLimaKey(referenceDate: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(referenceDate);
}

// -------------------------------------------------------------
// Validaciones de Usuario y Seguridad
// -------------------------------------------------------------
export const UserRoleSchema = z.enum(['admin', 'productor']);

export const UserSchema = z.object({
  id: z.string().uuid(),
  dni: z.string().regex(/^\d{8}$/, 'El DNI debe tener exactamente 8 dígitos numéricos'),
  name: z.string().min(2, 'El nombre debe tener al menos 2 caracteres'),
  phone: z.string().regex(/^9\d{8}$/, 'Número de teléfono celular peruano inválido').optional(),
  role: UserRoleSchema,
  isActive: z.boolean().default(true),
  mustChangePassword: z.boolean().optional(),
  createdAt: z.string().datetime(),
});

export const LoginRequestSchema = z.object({
  dni: z.string().regex(/^\d{8}$/, 'DNI inválido (debe tener exactamente 8 dígitos)'),
  password: z.string().min(1, 'Contraseña requerida'),
});

export type LoginRequest = z.infer<typeof LoginRequestSchema>;

// -------------------------------------------------------------
// Padrón Oficial de Productores
// -------------------------------------------------------------
export const ProducerSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  dni: z.string().regex(/^\d{8}$/, 'El DNI debe tener exactamente 8 dígitos'),
  fullName: z.string().min(3, 'El nombre completo debe tener al menos 3 caracteres'),
  phone: z.string().min(6, 'Teléfono de contacto requerido'),
  community: z.string().min(2, 'Comunidad requerida (ej. Huancas, Chuspi, Andarapa Centro)'),
  sector: z.string().min(2, 'Sector requerido'),
  totalParcels: z.number().int().min(0),
  status: z.enum(['ACTIVO', 'INACTIVO']).default('ACTIVO'),
  createdAt: z.string().datetime(),
});

// -------------------------------------------------------------
// Parcelas Georreferenciadas (RN-04)
// -------------------------------------------------------------
export const ParcelSchema = z.object({
  id: z.string().uuid(),
  producerId: z.string().uuid(),
  name: z.string().min(2, 'Nombre de parcela requerido'),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  // RN-04: Rango altitudinal estricto en Andarapa: 2,000 a 3,800 m s.n.m.
  altitudeMsnm: z
    .number()
    .int()
    .min(2000, 'La altitud mínima permitida para parcelas en Andarapa es 2,000 m s.n.m. (RN-04)')
    .max(3800, 'La altitud máxima permitida para parcelas en Andarapa es 3,800 m s.n.m. (RN-04)'),
  totalAreaM2: z.number().positive('El área de la parcela debe ser mayor a 0 m²'),
  irrigationType: z.enum(['GRAVEDAD', 'GOTEO', 'ASPERSION']),
  status: z.enum(['ACTIVA', 'INACTIVA']).default('ACTIVA'),
  createdAt: z.string().datetime(),
});

export const ParcelUpdateChangesSchema = z
  .object({
    name: z
      .string()
      .min(1, 'El nombre de la parcela debe tener al menos 1 caracter')
      .max(64, 'El nombre no puede exceder 64 caracteres')
      .optional(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
    altitudeMsnm: z
      .number()
      .int('La altitud debe ser un número entero')
      .min(2000, 'Altitud fuera de rango para Andarapa (RN-04)')
      .max(3800, 'Altitud fuera de rango para Andarapa (RN-04)')
      .optional(),
    totalAreaM2: z.number().positive('El área de la parcela debe ser mayor a 0 m²').optional(),
    irrigationType: z.enum(['GRAVEDAD', 'GOTEO', 'ASPERSION']).optional(),
    status: z.enum(['ACTIVA', 'INACTIVA']).optional(),
  })
  .strict();

export type ParcelUpdateChanges = z.infer<typeof ParcelUpdateChangesSchema>;

// -------------------------------------------------------------
// Lotes de Palto Hass (RN-01, RN-05)
// -------------------------------------------------------------
export const LotSchema = z.object({
  id: z.string().uuid(),
  parcelId: z.string().uuid(),
  producerId: z.string().uuid(),
  // RN-01: Formato inmutable de código correlativo (ej: LOTE-AND-001)
  code: z
    .string()
    .regex(/^LOTE-[A-Z]{3,4}-\d{3,4}$/, 'Formato de código de lote inválido. Debe ser ej: LOTE-AND-001 (RN-01)'),
  variety: z.enum(['HASS', 'FUERTE']).default('HASS'),
  rootstock: z.string().min(2, 'Portainjerto requerido (ej: Topa Topa, Zutano)'),
  treeCount: z.number().int().positive('El lote debe contar con al menos 1 árbol plantado'),
  yearPlanted: z
    .number()
    .int()
    .min(1950, 'El año de plantación debe ser mayor o igual a 1950')
    .max(new Date().getFullYear(), 'El año de plantación no puede ser futuro'),
  areaM2: z.number().positive('El área del lote debe ser positiva'),
  qrToken: z.string().uuid('El token QR de trazabilidad debe ser un UUID v4 (RN-01)'),
  isPublicTraceActive: z.boolean().default(false),
  // RN-05: Eliminación lógica obligatoria
  status: z.enum(['ACTIVO', 'EN_DESCANSO', 'ELIMINADO_LOGICO']).default('ACTIVO'),
  createdAt: z.string().datetime(),
});

export const LotCreatePayloadSchema = LotSchema.omit({
  id: true,
  createdAt: true,
  qrToken: true,
  producerId: true,
}).extend({
  code: z.string(),
  treeCount: z.number(),
  yearPlanted: z.number(),
  areaM2: z.number(),
  producerId: z
    .string()
    .uuid('El ID del productor debe ser un UUID válido')
    .optional(),
  qrToken: z
    .string()
    .uuid('El token QR de trazabilidad debe ser un UUID v4 (RN-01)')
    .optional(),
});

export const LotUpdateChangesSchema = z
  .object({
    rootstock: z.string().min(1, 'El portainjerto es requerido').optional(),
    treeCount: z
      .number()
      .int('El conteo de árboles debe ser un número entero')
      .positive('El lote debe contar con al menos 1 árbol plantado')
      .optional(),
    areaM2: z.number().positive('El área del lote debe ser positiva').optional(),
    isPublicTraceActive: z.boolean().optional(),
    status: z.enum(['ACTIVO', 'EN_DESCANSO', 'ELIMINADO_LOGICO']).optional(),
  })
  .strict();

export type LotUpdateChanges = z.infer<typeof LotUpdateChangesSchema>;

// -------------------------------------------------------------
// Labores del Palto Hass - Datos Específicos
// -------------------------------------------------------------
export const RiegoDataSchema = z.object({
  method: z.enum(['GRAVEDAD', 'GOTEO', 'ASPERSION', 'MICROASPERSION', 'SURCOS', 'OTRO']),
  durationHours: z.number().positive('La duración del riego debe ser mayor a 0 horas'),
  volumeM3: z.number().positive().optional(),
  waterSource: z.string().max(160).optional(),
  irrigationSector: z.string().max(160).optional(),
  systemPressure: z.string().max(80).optional(),
  observations: z.string().max(500).optional(),
});

export const FertilizacionDataSchema = z.object({
  fertilizerName: z.string().min(2, 'Nombre del fertilizante requerido'),
  fertilizerType: z.enum(['QUIMICO', 'ORGANICO', 'FOLIARES', 'ORGANOMINERAL', 'BIOL', 'ABONO_VERDE']),
  doseKg: z.number().positive('La dosis debe ser mayor a 0 kg'),
  applicationMethod: z.enum(['DRENCH', 'FOLIAR', 'AL_SUELO']),
  nutrientComposition: z.string().max(160).optional(),
  phenologicalStage: z.string().max(120).optional(),
  applicationEquipment: z.string().max(160).optional(),
  inputsDetail: z.string().max(500).optional(),
});

export const PodaDataSchema = z.object({
  pruningType: z.enum(['FORMACION', 'MANTENIMIENTO', 'SANITARIA', 'REJUVENECIMIENTO']),
  toolsDisinfected: z.boolean(),
  wasteTreated: z.boolean(),
  toolsUsed: z.string().max(160).optional(),
  affectedTrees: z.number().int().positive().optional(),
  residueManagement: z.string().max(300).optional(),
});

export const SanidadDataSchema = z.object({
  targetPest: z.string().min(2, 'Plaga o enfermedad objetivo requerida'),
  productName: z.string().min(2, 'Nombre comercial del producto requerido'),
  activeIngredient: z.string().min(2, 'Ingrediente activo requerido'),
  dosePerCylinder: z.string().min(1, 'Dosis por cilindro requerida'),
  waitingPeriodDays: z.number().int().min(0, 'El periodo de carencia (LMR) no puede ser negativo'),
  applicationMethod: z.enum(['MOCHILA', 'TRACTOR', 'DRON', 'MANUAL', 'OTRO']).optional(),
  applicationEquipment: z.string().max(160).optional(),
  incidenceLevel: z.enum(['BAJA', 'MEDIA', 'ALTA']).optional(),
  inputsDetail: z.string().max(500).optional(),
});

// RN-03: Cosecha y validación de Materia Seca >= 21.5% para Hass de exportación
export const CosechaDataSchema = z
  .object({
    totalKg: z.number().positive('El peso total cosechado debe ser mayor a 0 kg'),
    boxCount: z.number().int().min(0, 'El conteo de cajas no puede ser negativo'),
    dryMatterPercentage: z
      .number()
      .min(10, 'Porcentaje de materia seca fuera de rango biológico')
      .max(45, 'Porcentaje de materia seca fuera de rango biológico'),
    caliberDistribution: z.record(z.string(), z.number()).optional(),
    predominantCaliber: z.string().max(40).optional(),
    destiny: z.enum(['EXPORTACION', 'NACIONAL', 'AGROINDUSTRIA']),
    harvestMethod: z.enum(['MANUAL', 'COMBINADA', 'OTRO']).optional(),
    crewCount: z.number().int().positive().optional(),
    selectionInField: z.boolean().optional(),
    transportMethod: z.string().max(120).optional(),
  })
  .refine(
    (data) => {
      if (data.destiny === 'EXPORTACION') {
        return data.dryMatterPercentage >= 21.5;
      }
      return true;
    },
    {
      message:
        'Para destino de EXPORTACIÓN, la materia seca en palto Hass debe ser como mínimo 21.5% (RN-03)',
      path: ['dryMatterPercentage'],
    }
  );

export const PostcosechaDataSchema = z.object({
  packagingBatch: z.string().min(1, 'Lote de empaque requerido'),
  washDisinfection: z.boolean(),
  temperatureCelsius: z.number().min(-5).max(35),
  storageDays: z.number().int().min(0),
  processType: z.enum(['LAVADO', 'DESINFECCION', 'ENCERADO', 'SECADO', 'ALMACENAMIENTO', 'OTRO']).optional(),
  packagingType: z.string().max(120).optional(),
  selectionMethod: z.string().max(160).optional(),
  inputsUsed: z.string().max(300).optional(),
});

export const AplicacionInsumosDataSchema = z.object({
  productType: z.enum(['ENMIENDA_SUELO', 'BIOESTIMULANTE', 'REGULADOR_CRECIMIENTO']),
  productName: z.string().min(2, 'Nombre del producto requerido'),
  doseTotal: z.string().min(1, 'Dosis total requerida'),
  purpose: z.string().min(2, 'Propósito agronómico de la aplicación requerido'),
  applicationMethod: z.enum(['DRENCH', 'FOLIAR', 'AL_SUELO', 'OTRO']).optional(),
  applicationEquipment: z.string().max(160).optional(),
  inputsDetail: z.string().max(500).optional(),
});

export const PreparacionTerrenoDataSchema = z.object({
  workType: z.enum(['LIMPIEZA', 'ARADO', 'RASTRA', 'NIVELACION', 'APORQUE', 'OTRO']),
  method: z.enum(['MANUAL', 'MECANICO', 'MIXTO']),
  machineryUsed: z.string().max(160).optional(),
  depthCm: z.number().positive().max(200).optional(),
  areaWorkedM2: z.number().positive().optional(),
  inputsUsed: z.string().max(300).optional(),
  workDetail: z.string().max(500).optional(),
});

export const SiembraDataSchema = z.object({
  plantingMethod: z.enum(['PLANTILLA_INJERTADA', 'TRANSPLANTE', 'SIEMBRA_DIRECTA', 'REPLANTE']),
  variety: z.enum(['HASS', 'FUERTE', 'OTRO']),
  rootstock: z.string().max(120).optional(),
  plantsCount: z.number().int().positive('Debe registrar al menos una planta o plantilla'),
  holesCount: z.number().int().positive().optional(),
  plantingDensity: z.string().max(120).optional(),
  inputsUsed: z.string().max(300).optional(),
  workDetail: z.string().max(500).optional(),
});

export const DeshierboDataSchema = z
  .object({
    method: z.enum(['MANUAL', 'MECANICO', 'QUIMICO', 'MULCH', 'COBERTURA_VIVA']),
    toolsUsed: z.string().max(160).optional(),
    herbicideName: z.string().max(160).optional(),
    dose: z.string().max(120).optional(),
    areaWorkedM2: z.number().positive().optional(),
    weedSpecies: z.string().max(160).optional(),
    workDetail: z.string().max(500).optional(),
  })
  .refine((data) => data.method !== 'QUIMICO' || Boolean(data.herbicideName?.trim()), {
    message: 'Si el deshierbo es químico debe registrar el herbicida utilizado',
    path: ['herbicideName'],
  })
  .refine((data) => data.method !== 'QUIMICO' || Boolean(data.dose?.trim()), {
    message: 'Si el deshierbo es químico debe registrar la dosis aplicada',
    path: ['dose'],
  });

export const MantenimientoCultivoDataSchema = z.object({
  maintenanceType: z.enum([
    'TUTORADO',
    'ACLAREO_FRUTOS',
    'MANEJO_COBERTURA',
    'REPARACION_INFRAESTRUCTURA',
    'MULCH',
    'OTRO',
  ]),
  methodDetail: z.string().min(3, 'Describa el método de mantenimiento aplicado').max(300),
  materialsUsed: z.string().max(300).optional(),
  affectedTrees: z.number().int().positive().optional(),
  workDetail: z.string().max(500).optional(),
});

export const SeleccionDataSchema = z
  .object({
    totalKg: z.number().positive('El peso total evaluado debe ser mayor a 0 kg'),
    selectedKg: z.number().min(0, 'Los kilos seleccionados no pueden ser negativos'),
    rejectedKg: z.number().min(0, 'Los kilos rechazados no pueden ser negativos'),
    selectionCriteria: z.array(z.string().min(2).max(120)).min(1, 'Registre al menos un criterio de selección'),
    rejectionReason: z.string().max(300).optional(),
    destination: z.enum(['EXPORTACION', 'NACIONAL', 'AGROINDUSTRIA']).optional(),
    workDetail: z.string().max(500).optional(),
  })
  .refine((data) => data.selectedKg + data.rejectedKg <= data.totalKg, {
    message: 'La suma de fruta seleccionada y rechazada no puede superar el total evaluado',
    path: ['selectedKg'],
  });

export const ClasificacionDataSchema = z
  .object({
    totalKg: z.number().positive('El peso total clasificado debe ser mayor a 0 kg'),
    caliberDistribution: z.record(z.string(), z.number().min(0)),
    classificationMethod: z.enum(['MANUAL', 'MECANICA', 'OPTICA']),
    packagingType: z.string().max(120).optional(),
    caliberNotes: z.string().max(300).optional(),
    destination: z.enum(['EXPORTACION', 'NACIONAL', 'AGROINDUSTRIA']).optional(),
  })
  .refine((data) => Object.keys(data.caliberDistribution).length > 0, {
    message: 'Registre al menos un calibre o categoría de clasificación',
    path: ['caliberDistribution'],
  })
  .refine(
    (data) =>
      Object.values(data.caliberDistribution).reduce((sum, value) => sum + value, 0) <=
      data.totalKg + 0.0001,
    {
      message: 'La suma de kilos por calibre no puede superar el total clasificado',
      path: ['caliberDistribution'],
    }
  );

/**
 * Obtiene el esquema de validación Zod correspondiente al tipo de labor agronómica de Palto Hass en Andarapa.
 */
export function getSpecificDataSchema(type: ActivityType): z.ZodTypeAny {
  switch (type) {
    case 'RIEGO':
      return RiegoDataSchema;
    case 'FERTILIZACION':
      return FertilizacionDataSchema;
    case 'PODA':
      return PodaDataSchema;
    case 'SANIDAD':
      return SanidadDataSchema;
    case 'COSECHA':
      return CosechaDataSchema;
    case 'POSTCOSECHA':
      return PostcosechaDataSchema;
    case 'APLICACION_INSUMOS':
      return AplicacionInsumosDataSchema;
    case 'PREPARACION_TERRENO':
      return PreparacionTerrenoDataSchema;
    case 'SIEMBRA':
      return SiembraDataSchema;
    case 'DESHIERBO':
      return DeshierboDataSchema;
    case 'MANTENIMIENTO_CULTIVO':
      return MantenimientoCultivoDataSchema;
    case 'SELECCION':
      return SeleccionDataSchema;
    case 'CLASIFICACION':
      return ClasificacionDataSchema;
    default:
      return z.never();
  }
}

// -------------------------------------------------------------
// Validación de Actividades (RN-02)
// -------------------------------------------------------------
export const ActivityTypeSchema = z.enum([
  'PREPARACION_TERRENO',
  'SIEMBRA',
  'RIEGO',
  'FERTILIZACION',
  'SANIDAD',
  'PODA',
  'DESHIERBO',
  'MANTENIMIENTO_CULTIVO',
  'COSECHA',
  'SELECCION',
  'CLASIFICACION',
  'POSTCOSECHA',
  'APLICACION_INSUMOS',
]);

// Helper para validar fechas no futuras
export function validateNonFutureDate(dateStr: string, referenceDate: Date = new Date()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const todayKey = getTodayLimaKey(referenceDate);
  return dateStr <= todayKey;
}

/**
 * Verificación mínima de firma binaria para evidencias documentales.
 * El MIME multipart declarado por el cliente no es confiable por sí solo:
 * esta comprobación evita almacenar ejecutables u otro contenido activo
 * disfrazado como JPG, PNG, PDF o TXT.
 */
export function binaryMatchesEvidenceMimeType(mimeType: string, fileBuffer: ArrayBuffer): boolean {
  const bytes = new Uint8Array(fileBuffer);
  if (bytes.length === 0) return false;
  const normalized = mimeType.split(';')[0].trim().toLowerCase();

  if (normalized === 'image/jpeg' || normalized === 'image/jpg' || normalized === 'image/pjpeg') {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (normalized === 'image/png') {
    const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    return bytes.length >= signature.length && signature.every((value, index) => bytes[index] === value);
  }
  if (normalized === 'application/pdf') {
    return (
      bytes.length >= 5 &&
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46 &&
      bytes[4] === 0x2d
    );
  }
  if (normalized === 'text/plain') {
    const sampleLength = Math.min(bytes.length, 4096);
    for (let index = 0; index < sampleLength; index += 1) {
      const byte = bytes[index];
      const isControlAllowed = byte === 0x09 || byte === 0x0a || byte === 0x0d;
      if (byte === 0x00 || (byte < 0x20 && !isControlAllowed)) return false;
    }
    return true;
  }
  return false;
}

export const ActivitySchema = z
  .object({
    id: z.string().uuid(),
    lotId: z.string().uuid(),
    producerId: z.string().uuid(),
    type: ActivityTypeSchema,
    // RN-02: Prohibición estricta de fechas futuras en America/Lima
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener formato YYYY-MM-DD')
      .refine(
        (val) => validateNonFutureDate(val),
        'No se permiten labores agrícolas con fechas futuras en la zona horaria de Andarapa (RN-02)'
      ),
    description: z.string().max(500).optional(),
    specificData: z.union([
      RiegoDataSchema,
      FertilizacionDataSchema,
      PodaDataSchema,
      SanidadDataSchema,
      CosechaDataSchema,
      PostcosechaDataSchema,
      AplicacionInsumosDataSchema,
      PreparacionTerrenoDataSchema,
      SiembraDataSchema,
      DeshierboDataSchema,
      MantenimientoCultivoDataSchema,
      SeleccionDataSchema,
      ClasificacionDataSchema,
    ]),
    evidenceCount: z.number().int().min(0).default(0),
    isAudited: z.boolean().default(false),
    auditedBy: z.string().uuid().optional(),
    createdAt: z.string().datetime(),
    deletedAt: z.string().datetime().optional(),
    deletedBy: z.string().uuid().optional(),
    deleteReason: z.string().optional(),
  })
  .refine(
    (data) => {
      // Validar correspondencia estricta entre tipo y specificData
      return getSpecificDataSchema(data.type).safeParse(data.specificData).success;
    },
    {
      message: 'Los datos específicos no corresponden al tipo de labor seleccionado',
      path: ['specificData'],
    }
  );

// -------------------------------------------------------------
// Evidencias Fotográficas
// -------------------------------------------------------------
export const EvidenceUploadStatusSchema = z.enum(['PENDING', 'UPLOADED', 'FAILED']);

export const EvidenceSchema = z.object({
  id: z.string().uuid(),
  activityId: z.string().uuid(),
  lotId: z.string().uuid(),
  localUri: z.string().optional(),
  remoteUrl: z
    .string()
    .refine(
      (val) => !val.startsWith('data:') && !val.startsWith('file:'),
      'remoteUrl no debe contener URIs locales ni cadenas base64'
    )
    .optional(),
  uploadStatus: EvidenceUploadStatusSchema.default('PENDING'),
  caption: z.string().max(200).optional(),
  capturedAt: z.string().datetime(),
  uploadedAt: z.string().datetime().optional(),
  auditStatus: z.enum(['APROBADO', 'RECHAZADO']).optional(),
  auditedBy: z.string().uuid().optional(),
  auditedAt: z.string().datetime().optional(),
});

// -------------------------------------------------------------
// Evaluaciones Científicas de Tesis (Escala Likert 1-5)
// -------------------------------------------------------------
export const ResearchAssessmentSchema = z.object({
  id: z.string().uuid(),
  producerId: z.string().uuid(),
  instrumentType: z.enum(['VI_SISTEMA_QR', 'VD_GESTION_AGRICOLA', 'SUS_USABILIDAD']),
  phase: z.enum(['PRETEST', 'POSTEST']),
  responses: z.record(
    z.string(),
    z.number().int().min(1, 'El valor mínimo en escala Likert es 1').max(5, 'El valor máximo en escala Likert es 5')
  ),
  totalScore: z.number().min(0),
  evaluatedAt: z.string().datetime(),
  evaluatedBy: z.string().uuid(),
});

// -------------------------------------------------------------
// Programación de Labores Agrícolas (Planificación y Control)
// -------------------------------------------------------------
export const laborSchedulePlannedDateRefine = (val: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(val);

export const LaborScheduleSchema = z.object({
  id: z.string().uuid(),
  lotId: z.string().uuid(),
  producerId: z.string().uuid(),
  activityType: ActivityTypeSchema,
  plannedDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha programada debe tener formato YYYY-MM-DD'),
  responsibleName: z.string().max(120).optional(),
  notes: z.string().max(500).optional(),
  status: z.enum(['PENDIENTE', 'EJECUTADA', 'CANCELADA']).default('PENDIENTE'),
  executedActivityId: z.string().uuid().optional(),
  executedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  repetitionOfScheduleId: z.string().uuid().optional(),
  reprogrammedFromId: z.string().uuid().optional(),
  cancelReason: z.string().max(300).optional(),
  createdBy: z.string().uuid().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime().optional(),
});

export const LaborScheduleCreatePayloadSchema = z.object({
  lotId: z.string().uuid('El lote debe ser un UUID válido'),
  producerId: z.string().uuid().optional(),
  activityType: ActivityTypeSchema,
  plannedDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha programada debe tener formato YYYY-MM-DD'),
  responsibleName: z.string().min(2, 'El responsable debe tener al menos 2 caracteres').max(120).optional(),
  notes: z.string().max(500).optional(),
  repetitionOfScheduleId: z.string().uuid().optional(),
  reprogrammedFromId: z.string().uuid().optional(),
});

export type LaborScheduleCreatePayload = z.infer<typeof LaborScheduleCreatePayloadSchema>;

export const LaborScheduleUpdateChangesSchema = z
  .object({
    plannedDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha programada debe tener formato YYYY-MM-DD')
      .optional(),
    responsibleName: z.string().min(2).max(120).optional(),
    notes: z.string().max(500).optional(),
    status: z.enum(['PENDIENTE', 'EJECUTADA', 'CANCELADA']).optional(),
    cancelReason: z.string().min(5, 'El motivo de cancelación debe tener al menos 5 caracteres').max(300).optional(),
  })
  .strict();

export type LaborScheduleUpdateChanges = z.infer<typeof LaborScheduleUpdateChangesSchema>;

// -------------------------------------------------------------
// Acceso a Mercados: Certificaciones y Compradores
// -------------------------------------------------------------
export const CertificationTypeSchema = z.enum([
  'GLOBALGAP',
  'SENASA_BPA',
  'ORGANICO',
  'FAIRTRADE',
  'OTRO',
]);

export const CertificationProductSchema = z.enum(['PALTA_HASS', 'PALTA', 'OTRO']);

export const CertificationEvidenceKindSchema = z.enum([
  'DOCUMENTO',
  'FOTO',
  'REGISTRO',
  'ENLACE',
  'OTRO',
]);

export const CertificationEvidenceAttachmentSchema = z
  .object({
    id: z.string().uuid(),
    kind: CertificationEvidenceKindSchema,
    fileName: z.string().min(2, 'El nombre o referencia de la evidencia es requerido').max(240),
    mimeType: z.string().max(120).optional(),
    sizeBytes: z.number().int().positive().optional(),
    localUri: z.string().max(3_000_000).optional(),
    remoteUrl: z
      .string()
      .max(2048)
      .refine(
        (value) =>
          value.startsWith('/') ||
          value.startsWith('http://') ||
          value.startsWith('https://'),
        'La URL de evidencia debe ser una ruta interna o un enlace HTTP válido'
      )
      .optional(),
    uploadStatus: z.enum(['PENDING', 'UPLOADED', 'FAILED']).optional(),
    notes: z.string().max(500).optional(),
    createdAt: z.string().datetime(),
    uploadedAt: z.string().datetime().optional(),
  })
  .strict();

export const CertificationRequirementSchema = z.object({
  id: z.string().uuid(),
  producerId: z.string().uuid(),
  certificationType: CertificationTypeSchema,
  certificationProduct: CertificationProductSchema.optional(),
  institution: z.string().max(120).optional(),
  catalogItemId: z.string().max(120).optional(),
  catalogVersion: z.string().max(80).optional(),
  requirementCode: z.string().max(80).optional(),
  requirement: z.string().min(3, 'La descripción del requisito es requerida').max(300),
  isMandatory: z.boolean().optional(),
  evidenceRequired: z.boolean().optional(),
  evidenceAttachments: z.array(CertificationEvidenceAttachmentSchema).max(30).optional(),
  status: z.enum(['PENDIENTE', 'EN_PROCESO', 'CUMPLIDO', 'NO_APLICA']).default('PENDIENTE'),
  notes: z.string().max(500).optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  completedAt: z.string().datetime().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime().optional(),
});

export const CertificationRequirementCreatePayloadSchema = z.object({
  producerId: z.string().uuid('El productor debe ser un UUID válido'),
  certificationType: CertificationTypeSchema,
  certificationProduct: CertificationProductSchema.optional(),
  institution: z.string().max(120).optional(),
  catalogItemId: z.string().max(120).optional(),
  catalogVersion: z.string().max(80).optional(),
  requirementCode: z.string().max(80).optional(),
  requirement: z.string().min(3, 'La descripción del requisito es requerida').max(300),
  isMandatory: z.boolean().optional(),
  evidenceRequired: z.boolean().optional(),
  evidenceAttachments: z.array(CertificationEvidenceAttachmentSchema).max(30).optional(),
  status: z.enum(['PENDIENTE', 'EN_PROCESO', 'CUMPLIDO', 'NO_APLICA']).optional(),
  notes: z.string().max(500).optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato YYYY-MM-DD requerido').optional(),
});

export type CertificationRequirementCreatePayload = z.infer<
  typeof CertificationRequirementCreatePayloadSchema
>;

export const CertificationRequirementUpdateChangesSchema = z
  .object({
    certificationProduct: CertificationProductSchema.optional(),
    institution: z.string().max(120).optional(),
    catalogItemId: z.string().max(120).optional(),
    catalogVersion: z.string().max(80).optional(),
    requirementCode: z.string().max(80).optional(),
    requirement: z.string().min(3).max(300).optional(),
    isMandatory: z.boolean().optional(),
    evidenceRequired: z.boolean().optional(),
    evidenceAttachments: z.array(CertificationEvidenceAttachmentSchema).max(30).optional(),
    status: z.enum(['PENDIENTE', 'EN_PROCESO', 'CUMPLIDO', 'NO_APLICA']).optional(),
    notes: z.string().max(500).optional(),
    dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  })
  .strict();

export type CertificationRequirementUpdateChanges = z.infer<
  typeof CertificationRequirementUpdateChangesSchema
>;

export const BuyerContactOriginSchema = z.enum([
  'QR_PUBLICO',
  'REFERENCIA',
  'FERIA',
  'PROSPECCION',
  'OTRO',
]);

export const BuyerContactStatusSchema = z.enum([
  'CONTACTADO',
  'INTERESADO',
  'NEGOCIACION',
  'OPORTUNIDAD',
  'CERRADO',
  'DESCARTADO',
]);

export const BuyerContactSchema = z.object({
  id: z.string().uuid(),
  producerId: z.string().uuid(),
  lotId: z.string().uuid().optional(),
  companyName: z.string().min(2, 'El nombre de la empresa compradora es requerido').max(160),
  contactName: z.string().max(120).optional(),
  phone: z.string().max(24).optional(),
  email: z.string().email('Correo electrónico inválido').max(160).optional(),
  country: z.string().max(80).optional(),
  channel: z.string().max(80).optional(),
  origin: BuyerContactOriginSchema,
  status: BuyerContactStatusSchema.default('CONTACTADO'),
  contactDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato YYYY-MM-DD requerido'),
  notes: z.string().max(500).optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime().optional(),
});

export const BuyerContactCreatePayloadSchema = BuyerContactSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  status: BuyerContactStatusSchema.optional(),
});

export type BuyerContactCreatePayload = z.infer<typeof BuyerContactCreatePayloadSchema>;

export const BuyerContactUpdateChangesSchema = z
  .object({
    companyName: z.string().min(2).max(160).optional(),
    contactName: z.string().max(120).optional(),
    phone: z.string().max(24).optional(),
    email: z.string().email('Correo electrónico inválido').max(160).optional(),
    country: z.string().max(80).optional(),
    channel: z.string().max(80).optional(),
    origin: BuyerContactOriginSchema.optional(),
    status: BuyerContactStatusSchema.optional(),
    contactDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    notes: z.string().max(500).optional(),
    lotId: z.string().uuid().optional(),
  })
  .strict();

export type BuyerContactUpdateChanges = z.infer<typeof BuyerContactUpdateChangesSchema>;

// -------------------------------------------------------------
// Validación de ClientAction (Sincronización)
// -------------------------------------------------------------
export const ActivityUpdateChangesSchema = z
  .object({
    description: z.string().max(1000).optional(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato YYYY-MM-DD requerido').optional(),
    specificData: z.record(z.string(), z.unknown()).optional(),
    responsibleName: z.string().min(2).max(120).optional(),
  })
  .strict();

export type ActivityUpdateChanges = z.infer<typeof ActivityUpdateChangesSchema>;

export const ClientActionSchema = z.discriminatedUnion('type', [
  z.object({
    id: z.string().uuid(),
    type: z.literal('PRODUCER_CREATE'),
    payload: ProducerSchema.omit({ id: true, createdAt: true }).extend({
      password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres').optional(),
    }),
  }),
  z.object({
    id: z.string().uuid(),
    type: z.literal('PRODUCER_UPDATE'),
    payload: z.object({
      id: z.string().uuid(),
      changes: ProducerSchema.partial().extend({
        password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres').optional(),
      }),
    }),
  }),
  z.object({
    id: z.string().uuid(),
    type: z.literal('PRODUCER_DELETE'),
    payload: z.object({
      id: z.string().uuid(),
    }),
  }),
  z.object({
    id: z.string().uuid(),
    type: z.literal('USER_CREATE'),
    payload: z.object({
      dni: z.string().regex(/^\d{8}$/, 'El DNI debe tener exactamente 8 dígitos'),
      name: z.string().min(2, 'El nombre debe tener al menos 2 caracteres'),
      phone: z.string().optional(),
      role: UserRoleSchema,
      password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres').optional(),
      isActive: z.boolean().optional(),
      community: z.string().optional(),
      sector: z.string().optional(),
      producerId: z.string().uuid('El producerId debe ser un UUID v4 válido').optional(),
    }),
  }),
  z.object({
    id: z.string().uuid(),
    type: z.literal('USER_UPDATE'),
    payload: z.object({
      id: z.string().uuid(),
      changes: z.object({
        name: z.string().min(2).optional(),
        phone: z.string().optional(),
        role: UserRoleSchema.optional(),
        password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres').optional(),
        isActive: z.boolean().optional(),
      }),
    }),
  }),
  z.object({
    id: z.string().uuid(),
    type: z.literal('USER_DELETE'),
    payload: z.object({
      id: z.string().uuid(),
    }),
  }),
  z.object({
    id: z.string().uuid(),
    type: z.literal('PARCEL_CREATE'),
    payload: ParcelSchema.omit({ id: true, createdAt: true }).extend({
      altitudeMsnm: z.number(),
    }),
  }),
  z.object({
    id: z.string().uuid(),
    type: z.literal('PARCEL_UPDATE'),
    payload: z.object({
      id: z.string().uuid(),
      // z.unknown() + validacion de negocio por accion en el backend
      // (ParcelUpdateChangesSchema): endurecer aqui rechazaria el lote
      // completo con 400 y envenenaria el outbox, rompiendo la cola de
      // rechazados del patron offline-first
      changes: z.record(z.unknown()),
    }),
  }),
  z.object({
    id: z.string().uuid(),
    type: z.literal('LOT_CREATE'),
    payload: LotCreatePayloadSchema,
  }),
  z.object({
    id: z.string().uuid(),
    type: z.literal('LOT_UPDATE'),
    payload: z.object({
      id: z.string().uuid(),
      // z.unknown(): la validacion estricta (LotUpdateChangesSchema) y el
      // rechazo RN-01 de code/qrToken se aplican por accion en el backend
      changes: z.record(z.unknown()),
    }),
  }),
  z.object({
    id: z.string().uuid(),
    type: z.literal('ACTIVITY_CREATE'),
    payload: z.object({
      lotId: z.string().uuid(),
      producerId: z.string().uuid(),
      type: ActivityTypeSchema,
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato YYYY-MM-DD requerido'),
      description: z.string().max(500).optional(),
      // z.unknown(): el esquema por labor (getSpecificDataSchema) y RN-02/RN-03
      // se validan por accion en applyOutbox y en el backend para poder
      // rechazar acciones individuales sin invalidar el lote completo
      specificData: z.unknown(),
      // Programación y control de labores (opcionales)
      scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      responsibleName: z.string().max(120).optional(),
      scheduleId: z.string().uuid().optional(),
      repetitionOfActivityId: z.string().uuid().optional(),
      correctsActivityId: z.string().uuid().optional(),
      correctionReason: z.string().max(300).optional(),
    }),
    localEvidence: z
      .array(
        z
          .object({
            id: z.string().uuid(),
            localUri: z.string().optional(),
            base64OrUri: z.string().optional(),
            caption: z.string().max(200).optional(),
            capturedAt: z.string().optional(),
            mimeType: z.enum(['image/jpeg', 'image/png']).optional(),
            sizeBytes: z.number().int().positive().optional(),
          })
          .refine(
            (data) => Boolean(data.localUri || data.base64OrUri),
            'Se requiere localUri o base64OrUri'
          )
      )
      .optional(),
  }),
  z.object({
    id: z.string().uuid(),
    type: z.literal('ACTIVITY_UPDATE'),
    payload: z.object({
      id: z.string().uuid(),
      changes: ActivityUpdateChangesSchema,
    }),
  }),
  z.object({
    id: z.string().uuid(),
    type: z.literal('ACTIVITY_DELETE'),
    payload: z.object({
      id: z.string().uuid(),
      reason: z
        .string()
        .trim()
        .min(5, 'El motivo de anulación debe tener al menos 5 caracteres'),
    }),
  }),
  z.object({
    id: z.string().uuid(),
    type: z.literal('EVIDENCE_AUDIT'),
    payload: z.object({
      evidenceId: z.string().uuid(),
      approved: z.boolean(),
      note: z.string().max(300).optional(),
    }),
  }),
  z.object({
    id: z.string().uuid(),
    type: z.literal('ASSESSMENT_RECORD'),
    payload: ResearchAssessmentSchema.omit({ id: true, evaluatedAt: true }),
  }),
  z.object({
    id: z.string().uuid(),
    type: z.literal('SCHEDULE_CREATE'),
    payload: LaborScheduleCreatePayloadSchema,
  }),
  z.object({
    id: z.string().uuid(),
    type: z.literal('SCHEDULE_UPDATE'),
    payload: z.object({
      id: z.string().uuid(),
      // z.unknown(): validacion estricta por accion en el backend
      changes: z.record(z.unknown()),
    }),
  }),
  z.object({
    id: z.string().uuid(),
    type: z.literal('SCHEDULE_DELETE'),
    payload: z.object({
      id: z.string().uuid(),
    }),
  }),
  z.object({
    id: z.string().uuid(),
    type: z.literal('CERT_REQUIREMENT_CREATE'),
    payload: CertificationRequirementCreatePayloadSchema,
  }),
  z.object({
    id: z.string().uuid(),
    type: z.literal('CERT_REQUIREMENT_UPDATE'),
    payload: z.object({
      id: z.string().uuid(),
      changes: z.record(z.unknown()),
    }),
  }),
  z.object({
    id: z.string().uuid(),
    type: z.literal('CERT_REQUIREMENT_DELETE'),
    payload: z.object({
      id: z.string().uuid(),
    }),
  }),
  z.object({
    id: z.string().uuid(),
    type: z.literal('BUYER_CONTACT_CREATE'),
    payload: BuyerContactCreatePayloadSchema,
  }),
  z.object({
    id: z.string().uuid(),
    type: z.literal('BUYER_CONTACT_UPDATE'),
    payload: z.object({
      id: z.string().uuid(),
      changes: z.record(z.unknown()),
    }),
  }),
  z.object({
    id: z.string().uuid(),
    type: z.literal('BUYER_CONTACT_DELETE'),
    payload: z.object({
      id: z.string().uuid(),
    }),
  }),
]);

export const SyncRequestSchema = z.object({
  actions: z.array(ClientActionSchema),
  presence: z
    .object({
      currentLotId: z.string().uuid().optional(),
    })
    .optional(),
});

export const ActionResultSchema = z.object({
  id: z.string().uuid(),
  ok: z.boolean(),
  error: z.string().optional(),
  errorKind: z.enum(['REJECTED', 'RETRYABLE']).optional(),
  errorCode: z.string().optional(),
  affectedId: z.string().optional(),
  temporaryPassword: z.string().optional(),
});
