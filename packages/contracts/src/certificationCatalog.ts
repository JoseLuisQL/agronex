// packages/contracts/src/certificationCatalog.ts
// Catálogo inteligente, versionado y trazable de requisitos de certificación.
// El catálogo orienta la evaluación interna de preparación; no emite ni sustituye
// una certificación oficial de la entidad certificadora.

import type { CertificationProduct, CertificationRequirement, CertificationType } from './domain';

export interface CertificationCatalogItemDefinition {
  itemId: string;
  code: string;
  requirement: string;
  description?: string;
  mandatory: boolean;
  evidenceRequired: boolean;
  evidenceHints: string[];
}

export interface CertificationCatalogDefinition {
  certificationType: CertificationType;
  product: CertificationProduct;
  institution: string;
  version: string;
  effectiveFrom: string; // YYYY-MM-DD
  lastReviewedAt: string; // YYYY-MM-DD
  sourceName: string;
  sourceReference: string;
  items: CertificationCatalogItemDefinition[];
}

export const CERTIFICATION_PRODUCT_OPTIONS: Array<{
  value: CertificationProduct;
  label: string;
}> = [
  { value: 'PALTA_HASS', label: 'Palta Hass' },
  { value: 'PALTA', label: 'Palta' },
  { value: 'OTRO', label: 'Otro producto' },
];

const sharedAgriculturalEvidence = [
  'Registro de campo',
  'Documento o procedimiento firmado',
  'Fotografía georreferenciada',
  'Enlace documental oficial o interno',
];

export const CERTIFICATION_CATALOGS: CertificationCatalogDefinition[] = [
  {
    certificationType: 'SENASA_BPA',
    product: 'PALTA_HASS',
    institution: 'SENASA',
    version: '2025.11-senasa-bpa-pro-siag-22',
    effectiveFrom: '2025-11-11',
    lastReviewedAt: '2026-12-09',
    sourceName: 'SENASA - Buenas Prácticas Agrícolas',
    sourceReference:
      'PRO-SIAG-22 Certificación voluntaria de predios en Buenas Prácticas Agrícolas y RD N° D000042-2025-MIDAGRI-SENASA-DIAIA',
    items: [
      {
        itemId: 'senasa-bpa-palta-001',
        code: 'BPA-01',
        requirement: 'Identificación del predio, productor responsable y alcance de producción de palta',
        description: 'El predio debe estar identificado con datos del productor, ubicación, parcelas, lotes y superficie destinada al cultivo.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Ficha del predio', 'Croquis o georreferencia', 'Padrón de lotes'],
      },
      {
        itemId: 'senasa-bpa-palta-002',
        code: 'BPA-02',
        requirement: 'Registro actualizado de labores agrícolas y trazabilidad de lotes',
        description: 'Las actividades de preparación, siembra, riego, fertilización, sanidad, cosecha y poscosecha deben quedar documentadas por lote.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Cuaderno de campo digital', 'Historial de actividades'],
      },
      {
        itemId: 'senasa-bpa-palta-003',
        code: 'BPA-03',
        requirement: 'Evaluación y control del riesgo de contaminación del agua usada en riego y aplicaciones',
        description: 'Debe conocerse la fuente de agua y adoptar medidas preventivas frente a contaminación microbiológica o química.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Análisis de agua', 'Descripción de fuente de riego', 'Medidas de protección'],
      },
      {
        itemId: 'senasa-bpa-palta-004',
        code: 'BPA-04',
        requirement: 'Registro completo de aplicaciones de plaguicidas y productos fitosanitarios',
        description: 'Cada aplicación debe indicar producto, ingrediente activo, dosis, fecha, responsable, lote tratado y plaga objetivo.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Registro de aplicaciones', 'Órdenes de aplicación'],
      },
      {
        itemId: 'senasa-bpa-palta-005',
        code: 'BPA-05',
        requirement: 'Uso de productos fitosanitarios autorizados y respeto del periodo de carencia',
        description: 'Debe verificarse la autorización del producto y cumplir el intervalo entre aplicación y cosecha.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Etiqueta o ficha técnica', 'Control de carencia', 'Registro de aplicaciones'],
      },
      {
        itemId: 'senasa-bpa-palta-006',
        code: 'BPA-06',
        requirement: 'Aplicadores capacitados y uso de equipo de protección personal',
        description: 'Las personas que manipulan productos fitosanitarios deben conocer riesgos y usar protección adecuada.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Constancia de capacitación', 'Registro fotográfico de EPP'],
      },
      {
        itemId: 'senasa-bpa-palta-007',
        code: 'BPA-07',
        requirement: 'Almacenamiento seguro, ventilado, rotulado y segregado de plaguicidas e insumos',
        description: 'Los productos deben permanecer en envases originales, alejados de alimentos, personas, animales y fuentes de agua.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Fotografía del almacén', 'Inventario de insumos'],
      },
      {
        itemId: 'senasa-bpa-palta-008',
        code: 'BPA-08',
        requirement: 'Gestión controlada de envases vacíos y residuos agroquímicos',
        description: 'Los envases deben triple lavarse cuando aplique, perforarse o inutilizarse y entregarse a un sistema de recolección autorizado.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Registro de envases', 'Constancia de entrega', 'Procedimiento de triple lavado'],
      },
      {
        itemId: 'senasa-bpa-palta-009',
        code: 'BPA-09',
        requirement: 'Monitoreo y control integrado de plagas y enfermedades',
        description: 'Las decisiones de control deben basarse en monitoreo, umbrales y priorización de medidas culturales o biológicas.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Registro de monitoreo', 'Evaluación de incidencia'],
      },
      {
        itemId: 'senasa-bpa-palta-010',
        code: 'BPA-10',
        requirement: 'Higiene del personal durante cosecha, selección y manipulación del fruto',
        description: 'Debe evitarse contaminación del producto por higiene deficiente, heridas, enfermedades transmisibles o materiales ajenos.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Procedimiento de higiene', 'Registro de capacitación'],
      },
      {
        itemId: 'senasa-bpa-palta-011',
        code: 'BPA-11',
        requirement: 'Limpieza y mantenimiento de herramientas, equipos, cajas e instalaciones',
        description: 'Los utensilios que contactan el fruto deben mantenerse limpios, en buen estado y con registros de mantenimiento.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Plan de limpieza', 'Registro de mantenimiento'],
      },
      {
        itemId: 'senasa-bpa-palta-012',
        code: 'BPA-12',
        requirement: 'Trazabilidad de cosecha, selección, clasificación, empaque y almacenamiento',
        description: 'Debe poder relacionarse el fruto cosechado con el lote de origen y los procesos posteriores.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Guías de cosecha', 'Lotes de empaque', 'Historial de poscosecha'],
      },
      {
        itemId: 'senasa-bpa-palta-013',
        code: 'BPA-13',
        requirement: 'Control de contaminantes físicos, químicos y biológicos en el producto cosechado',
        description: 'Deben existir medidas para evitar materiales extraños, residuos de agroquímicos y contaminación microbiológica.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Procedimiento de control', 'Análisis de residuos cuando aplique'],
      },
      {
        itemId: 'senasa-bpa-palta-014',
        code: 'BPA-14',
        requirement: 'Procedimiento para identificar, segregar y retirar producto no conforme',
        description: 'Debe existir un mecanismo documentado para aislar producto sospechoso y evitar que llegue al mercado.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Procedimiento de retiro', 'Registro de producto no conforme'],
      },
    ],
  },
  {
    certificationType: 'GLOBALGAP',
    product: 'PALTA_HASS',
    institution: 'GLOBALG.A.P.',
    version: '2024.01-globalgap-ifa-v6-fv-smart',
    effectiveFrom: '2024-01-01',
    lastReviewedAt: '2026-12-09',
    sourceName: 'GLOBALG.A.P. Integrated Farm Assurance',
    sourceReference:
      'GLOBALG.A.P. Integrated Farm Assurance v6 Smart para frutas y hortalizas, P&C v6.0_SEP22 y guía v6.0-1_APR26. IFA v6.1 Smart fue publicada el 2026-09-01, pero su vigencia y reemplazo formal permanecen TBD según GLOBALG.A.P.',
    items: [
      {
        itemId: 'globalgap-palta-001',
        code: 'GG-01',
        requirement: 'Sistema de trazabilidad y segregación completo desde parcela hasta expedición',
        description: 'Debe existir identificación unívoca del producto y de los lotes productivos que lo originan.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: sharedAgriculturalEvidence,
      },
      {
        itemId: 'globalgap-palta-002',
        code: 'GG-02',
        requirement: 'Registro de todas las actividades relevantes de producción',
        description: 'Los registros deben ser actuales, verificables y conservarse según el sistema documental definido.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: sharedAgriculturalEvidence,
      },
      {
        itemId: 'globalgap-palta-003',
        code: 'GG-03',
        requirement: 'Evaluación de riesgos de inocuidad alimentaria del sitio de producción',
        description: 'La evaluación debe considerar historia del suelo, agua, entorno, maquinaria, personal y riesgos de contaminación.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Matriz de riesgos', 'Plan de acción correctiva'],
      },
      {
        itemId: 'globalgap-palta-004',
        code: 'GG-04',
        requirement: 'Registro y justificación técnica de aplicaciones de productos fitosanitarios',
        description: 'Las aplicaciones deben trazarse con motivo, producto, dosis, operario, equipo, lote y fecha.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Registro de aplicaciones', 'Recomendación técnica'],
      },
      {
        itemId: 'globalgap-palta-005',
        code: 'GG-05',
        requirement: 'Control de productos autorizados, límites máximos de residuos y periodos de carencia',
        description: 'Debe comprobarse el cumplimiento de los requisitos del país de producción y destino comercial.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Lista de productos permitidos', 'Análisis LMR', 'Control de carencia'],
      },
      {
        itemId: 'globalgap-palta-006',
        code: 'GG-06',
        requirement: 'Plan de manejo integrado de plagas basado en prevención y monitoreo',
        description: 'El control químico debe integrarse con métodos culturales, físicos, biológicos y evaluación periódica.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Plan MIP', 'Registros de monitoreo'],
      },
      {
        itemId: 'globalgap-palta-007',
        code: 'GG-07',
        requirement: 'Gestión documentada de calidad y riesgo del agua de riego y de uso agrícola',
        description: 'La evaluación debe determinar necesidad de análisis y acciones correctivas.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Análisis de agua', 'Evaluación de riesgo hídrico'],
      },
      {
        itemId: 'globalgap-palta-008',
        code: 'GG-08',
        requirement: 'Plan de manejo de fertilizantes, nutrientes y enmiendas',
        description: 'Las aplicaciones deben responder a necesidades del cultivo y evitar contaminación.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Plan de fertilización', 'Análisis de suelo', 'Registro de aplicaciones'],
      },
      {
        itemId: 'globalgap-palta-009',
        code: 'GG-09',
        requirement: 'Protección y mejora de la salud del suelo',
        description: 'Debe documentarse control de erosión, materia orgánica y prácticas de conservación.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Plan de manejo de suelo', 'Evidencia fotográfica'],
      },
      {
        itemId: 'globalgap-palta-010',
        code: 'GG-10',
        requirement: 'Higiene, salud y capacitación del personal que manipula el producto',
        description: 'El personal debe recibir instrucciones proporcionales a su tarea y contar con instalaciones higiénicas adecuadas.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Matriz de capacitación', 'Procedimiento de higiene'],
      },
      {
        itemId: 'globalgap-palta-011',
        code: 'GG-11',
        requirement: 'Almacenamiento controlado y seguro de insumos agrícolas',
        description: 'Los insumos deben mantenerse identificados, ventilados, protegidos y alejados del producto cosechado.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Inventario', 'Fotografía del almacén'],
      },
      {
        itemId: 'globalgap-palta-012',
        code: 'GG-12',
        requirement: 'Gestión de residuos, envases vacíos y materiales de riesgo',
        description: 'Los residuos deben clasificarse, almacenarse y eliminarse evitando contaminación.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Registro de residuos', 'Constancia de disposición'],
      },
      {
        itemId: 'globalgap-palta-013',
        code: 'GG-13',
        requirement: 'Mantenimiento, calibración y limpieza de equipos de aplicación y poscosecha',
        description: 'Los equipos deben mantener la precisión de dosis y evitar contaminación cruzada.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Registro de calibración', 'Plan de limpieza'],
      },
      {
        itemId: 'globalgap-palta-014',
        code: 'GG-14',
        requirement: 'Sistema de acciones correctivas y revisión de no conformidades',
        description: 'Debe documentarse la causa, acción correctiva, responsable y verificación de eficacia.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Registro de no conformidades', 'Plan correctivo'],
      },
    ],
  },
  {
    certificationType: 'ORGANICO',
    product: 'PALTA_HASS',
    institution: 'Entidad de certificación orgánica acreditada',
    version: '2023.03-organico-ds002-2020-ds003-2023',
    effectiveFrom: '2020-02-06',
    lastReviewedAt: '2026-12-09',
    sourceName: 'Producción orgánica certificada',
    sourceReference:
      'Ley N° 29196, DS N° 010-2012-AG, DS N° 002-2020-MINAGRI y modificatoria DS N° 003-2023-MIDAGRI: régimen de certificación y fiscalización de la producción orgánica',
    items: [
      {
        itemId: 'organico-palta-001',
        code: 'ORG-01',
        requirement: 'Identificación del alcance orgánico y periodo de conversión de la parcela',
        description: 'Debe documentarse desde cuándo la parcela se maneja conforme a producción orgánica.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Historial de manejo', 'Croquis de parcelas'],
      },
      {
        itemId: 'organico-palta-002',
        code: 'ORG-02',
        requirement: 'Ausencia de insumos prohibidos durante el periodo de conversión o producción orgánica',
        description: 'Debe verificarse que no se usan fertilizantes ni plaguicidas de síntesis no autorizados.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Registro de insumos', 'Declaración de manejo'],
      },
      {
        itemId: 'organico-palta-003',
        code: 'ORG-03',
        requirement: 'Registro de insumos orgánicos permitidos con origen y composición',
        description: 'Los abonos, bioles y productos aplicados deben documentarse con origen, dosis y fecha.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Ficha técnica de insumos', 'Registro de fertilización'],
      },
      {
        itemId: 'organico-palta-004',
        code: 'ORG-04',
        requirement: 'Trazabilidad del origen de plantillas, semillas o material vegetativo',
        description: 'Debe documentarse que el material de plantación no compromete el estado orgánico.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Comprobante de vivero', 'Registro de siembra'],
      },
      {
        itemId: 'organico-palta-005',
        code: 'ORG-05',
        requirement: 'Zonas de amortiguamiento y medidas contra contaminación de parcelas vecinas',
        description: 'Deben prevenirse deriva de agroquímicos, escorrentía contaminada y mezcla de producto convencional.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Mapa de vecinos', 'Barreras vivas', 'Evidencia fotográfica'],
      },
      {
        itemId: 'organico-palta-006',
        code: 'ORG-06',
        requirement: 'Manejo preventivo y permitido de plagas y enfermedades',
        description: 'Deben priorizarse prácticas culturales, biológicas, físicas y productos permitidos por el estándar orgánico.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Plan sanitario orgánico', 'Registro de monitoreo'],
      },
      {
        itemId: 'organico-palta-007',
        code: 'ORG-07',
        requirement: 'Plan de fertilidad y conservación del suelo con prácticas orgánicas',
        description: 'Debe incluir cobertura, compostaje, rotación, incorporación de residuos permitidos y control de erosión.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Plan de fertilidad', 'Registro de compostaje'],
      },
      {
        itemId: 'organico-palta-008',
        code: 'ORG-08',
        requirement: 'Separación física y documental durante cosecha, transporte, empaque y almacenamiento',
        description: 'El producto orgánico no debe mezclarse ni confundirse con producto convencional.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Procedimiento de segregación', 'Registro de empaque'],
      },
      {
        itemId: 'organico-palta-009',
        code: 'ORG-09',
        requirement: 'Limpieza documentada de herramientas, cajas, equipos y transporte',
        description: 'Debe evitarse contaminación por residuos de sustancias prohibidas.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Registro de limpieza', 'Procedimiento de lavado'],
      },
      {
        itemId: 'organico-palta-010',
        code: 'ORG-10',
        requirement: 'Sistema de reclamos, retiro de producto no conforme y mejora continua',
        description: 'Debe existir documentación de incidencias, causas y acciones correctivas.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Procedimiento de retiro', 'Registro de reclamos'],
      },
    ],
  },
  {
    certificationType: 'FAIRTRADE',
    product: 'PALTA_HASS',
    institution: 'Fairtrade International',
    version: '2019.07-fairtrade-spo-v2.10',
    effectiveFrom: '2019-07-01',
    lastReviewedAt: '2026-12-09',
    sourceName: 'Fairtrade International',
    sourceReference:
      'Fairtrade Standard for Small-scale Producer Organizations v2.10 y criterios públicos de cumplimiento FLOCERT',
    items: [
      {
        itemId: 'fairtrade-palta-001',
        code: 'FT-01',
        requirement: 'Constitución legal y gobernanza documentada de la organización de productores',
        description: 'La organización debe estar formalizada y mantener decisiones democráticas documentadas.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Acta constitutiva', 'Padron de socios', 'Actas de asamblea'],
      },
      {
        itemId: 'fairtrade-palta-002',
        code: 'FT-02',
        requirement: 'Uso transparente y democrático del precio y prima Fairtrade',
        description: 'Debe existir trazabilidad financiera y aprobación colectiva del uso de la prima.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Actas de decisión', 'Estados financieros'],
      },
      {
        itemId: 'fairtrade-palta-003',
        code: 'FT-03',
        requirement: 'Ausencia de trabajo infantil y trabajo forzoso',
        description: 'Deben implementarse medidas de prevención, remediación y verificación social.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Política social', 'Registro de trabajadores'],
      },
      {
        itemId: 'fairtrade-palta-004',
        code: 'FT-04',
        requirement: 'No discriminación y trato digno a trabajadores, socios y comunidades',
        description: 'Las decisiones y condiciones laborales deben respetar igualdad y derechos fundamentales.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Política de igualdad', 'Registro de capacitación'],
      },
      {
        itemId: 'fairtrade-palta-005',
        code: 'FT-05',
        requirement: 'Condiciones de salud y seguridad ocupacional con protección adecuada',
        description: 'Las tareas de riesgo deben contar con capacitación, equipo y controles preventivos.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Matriz de riesgos', 'Entrega de EPP', 'Registro de capacitación'],
      },
      {
        itemId: 'fairtrade-palta-006',
        code: 'FT-06',
        requirement: 'Cumplimiento de restricciones ambientales y manejo responsable de agroquímicos',
        description: 'Debe controlarse la lista de materiales prohibidos o restringidos y promover reducción de riesgos.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Registro de insumos', 'Plan de reducción'],
      },
      {
        itemId: 'fairtrade-palta-007',
        code: 'FT-07',
        requirement: 'Protección de agua, suelo, biodiversidad y manejo de residuos',
        description: 'Deben documentarse prácticas de conservación y disposición responsable.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Plan ambiental', 'Registro de residuos'],
      },
      {
        itemId: 'fairtrade-palta-008',
        code: 'FT-08',
        requirement: 'Trazabilidad comercial del volumen vendido bajo condiciones Fairtrade',
        description: 'Debe documentarse producción certificable, ventas, destino y segregación del producto.',
        mandatory: true,
        evidenceRequired: true,
        evidenceHints: ['Registro de ventas', 'Documentos comerciales'],
      },
    ],
  },
];

export function getCertificationCatalog(
  certificationType: CertificationType,
  product: CertificationProduct = 'PALTA_HASS'
): CertificationCatalogDefinition | undefined {
  const exact = CERTIFICATION_CATALOGS.find(
    (catalog) => catalog.certificationType === certificationType && catalog.product === product
  );
  if (exact) return exact;

  if (product === 'PALTA' || product === 'OTRO') {
    return CERTIFICATION_CATALOGS.find(
      (catalog) => catalog.certificationType === certificationType && catalog.product === 'PALTA_HASS'
    );
  }

  return CERTIFICATION_CATALOGS.find((catalog) => catalog.certificationType === certificationType);
}

export function certificationAttachmentHasVerifiableFile(
  attachment: NonNullable<CertificationRequirement['evidenceAttachments']>[number]
): boolean {
  return Boolean(
    attachment.remoteUrl ||
      attachment.localUri ||
      attachment.uploadStatus === 'PENDING' ||
      attachment.uploadStatus === 'UPLOADED'
  );
}

export interface CertificationComplianceSummary {
  totalRequirements: number;
  applicableRequirements: number;
  completedRequirements: number;
  pendingRequirements: number;
  inProcessRequirements: number;
  notApplicableRequirements: number;
  mandatoryPendingRequirements: number;
  evidencePendingRequirements: number;
  compliancePercent: number;
  isReadyForOfficialEvaluation: boolean;
  missingRequirementIds: string[];
}

export function computeCertificationCompliance(
  requirements: CertificationRequirement[]
): CertificationComplianceSummary {
  const totalRequirements = requirements.length;
  const applicable = requirements.filter((req) => req.status !== 'NO_APLICA');
  const completed = applicable.filter((req) => req.status === 'CUMPLIDO');
  const pending = applicable.filter((req) => req.status === 'PENDIENTE');
  const inProcess = applicable.filter((req) => req.status === 'EN_PROCESO');
  const notApplicable = requirements.filter((req) => req.status === 'NO_APLICA');
  const mandatoryPending = applicable.filter(
    (req) => req.isMandatory !== false && req.status !== 'CUMPLIDO'
  );
  const evidencePending = applicable.filter(
    (req) =>
      req.status === 'CUMPLIDO' &&
      req.evidenceRequired === true &&
      !(req.evidenceAttachments || []).some(certificationAttachmentHasVerifiableFile)
  );
  const compliancePercent =
    applicable.length === 0 ? 0 : Math.round((completed.length / applicable.length) * 100);
  const missing = [...pending, ...inProcess];

  return {
    totalRequirements,
    applicableRequirements: applicable.length,
    completedRequirements: completed.length,
    pendingRequirements: pending.length,
    inProcessRequirements: inProcess.length,
    notApplicableRequirements: notApplicable.length,
    mandatoryPendingRequirements: mandatoryPending.length,
    evidencePendingRequirements: evidencePending.length,
    compliancePercent,
    isReadyForOfficialEvaluation:
      applicable.length > 0 &&
      pending.length === 0 &&
      inProcess.length === 0 &&
      mandatoryPending.length === 0 &&
      evidencePending.length === 0,
    missingRequirementIds: missing.map((req) => req.id),
  };
}
