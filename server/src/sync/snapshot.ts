// server/src/sync/snapshot.ts
// Generador del Snapshot Canónico con filtrado estricto por RBAC

import { getSystemSettings, type IDbClient } from '../db';
import type {
  User,
  Snapshot,
  Producer,
  Parcel,
  Lot,
  Activity,
  Evidence,
  ResearchAssessment,
  LaborSchedule,
  CertificationRequirement,
  BuyerContact,
  SystemMode,
} from '../../../packages/contracts/src';
import { getTodayLimaKey } from '../../../packages/contracts/src';
import { signLocalMediaUrl } from '../security/mediaAccess';

function parseEvidenceAttachmentsJson(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw;
  if (typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Consulta de programaciones de labores con resiliencia ante bases de datos
 * aún no migradas (error 42P01 tabla inexistente): retorna arreglo vacío
 * sin tumbar la sincronización.
 */
async function queryLaborSchedulesSafely(
  client: IDbClient,
  whereClause = '',
  values: any[] = []
): Promise<LaborSchedule[]> {
  try {
    const rows = await client.query(
      `SELECT id, lot_id as "lotId", producer_id as "producerId", activity_type as "activityType",
              TO_CHAR(planned_date, 'YYYY-MM-DD') as "plannedDate", responsible_name as "responsibleName",
              notes, status, executed_activity_id as "executedActivityId",
              TO_CHAR(executed_date, 'YYYY-MM-DD') as "executedDate",
              repetition_of_schedule_id as "repetitionOfScheduleId",
              reprogrammed_from_id as "reprogrammedFromId",
              cancel_reason as "cancelReason", created_by as "createdBy",
              created_at as "createdAt", updated_at as "updatedAt"
       FROM labor_schedules
       ${whereClause}
       ORDER BY planned_date DESC, created_at DESC`,
      values
    );
    return rows.rows as LaborSchedule[];
  } catch (err: any) {
    if (err?.code === '42P01' || String(err).includes('labor_schedules')) {
      return [];
    }
    throw err;
  }
}

async function queryCertificationRequirementsSafely(
  client: IDbClient,
  whereClause = '',
  values: any[] = []
): Promise<CertificationRequirement[]> {
  try {
    const rows = await client.query(
      `SELECT id, producer_id as "producerId", certification_type as "certificationType",
              certification_product as "certificationProduct", institution,
              catalog_item_id as "catalogItemId", catalog_version as "catalogVersion",
              requirement_code as "requirementCode", requirement,
              is_mandatory as "isMandatory", evidence_required as "evidenceRequired",
              evidence_attachments as "evidenceAttachments", status, notes,
              TO_CHAR(due_date, 'YYYY-MM-DD') as "dueDate",
              completed_at as "completedAt", created_at as "createdAt", updated_at as "updatedAt"
       FROM certification_requirements
       ${whereClause}
       ORDER BY created_at DESC`,
      values
    );
    return rows.rows.map((row: Record<string, unknown>) => ({
      ...row,
      evidenceAttachments: parseEvidenceAttachmentsJson(row.evidenceAttachments),
    })) as CertificationRequirement[];
  } catch (err: any) {
    if (err?.code === '42P01' || String(err).includes('certification_requirements')) {
      return [];
    }
    throw err;
  }
}

async function queryBuyerContactsSafely(
  client: IDbClient,
  whereClause = '',
  values: any[] = []
): Promise<BuyerContact[]> {
  try {
    const rows = await client.query(
      `SELECT id, producer_id as "producerId", lot_id as "lotId", company_name as "companyName",
              contact_name as "contactName", phone, email, country, channel, origin, status,
              TO_CHAR(contact_date, 'YYYY-MM-DD') as "contactDate", notes,
              created_at as "createdAt", updated_at as "updatedAt"
       FROM buyer_contacts
       ${whereClause}
       ORDER BY contact_date DESC, created_at DESC`,
      values
    );
    return rows.rows as BuyerContact[];
  } catch (err: any) {
    if (err?.code === '42P01' || String(err).includes('buyer_contacts')) {
      return [];
    }
    throw err;
  }
}

/**
 * Consulta de evidencias con resiliencia y auto-migración preventiva:
 * si la base de datos de PostgreSQL aún no tenía la columna audit_status (error 42703),
 * no tumba el inicio de sesión con error 500: migra o cae a null de forma segura.
 */
async function queryEvidencesSafely(
  client: IDbClient,
  joinActivitiesAndWhere = '',
  values: any[] = []
): Promise<Evidence[]> {
  try {
    const evRows = await client.query(
      `SELECT e.id, e.activity_id as "activityId", e.lot_id as "lotId",
              e.remote_url as "remoteUrl", e.upload_status as "uploadStatus", e.caption,
              e.captured_at as "capturedAt", e.uploaded_at as "uploadedAt",
              e.audit_status as "auditStatus", e.audited_by as "auditedBy", e.audited_at as "auditedAt"
       FROM evidences e
       ${joinActivitiesAndWhere}
       ORDER BY e.captured_at DESC`,
      values
    );
    return evRows.rows as Evidence[];
  } catch (err: any) {
    if (err?.code === '42703' || String(err).includes('audit_status')) {
      try {
        await client.query(`
          ALTER TABLE evidences ADD COLUMN IF NOT EXISTS audit_status VARCHAR(16)
            CHECK (audit_status IS NULL OR audit_status IN ('APROBADO', 'RECHAZADO'));
          ALTER TABLE evidences ADD COLUMN IF NOT EXISTS audited_by UUID REFERENCES users(id);
          ALTER TABLE evidences ADD COLUMN IF NOT EXISTS audited_at TIMESTAMP WITH TIME ZONE;
        `);
      } catch {
        // Ignorar si la transacción no permite DDL
      }

      const fallbackRows = await client.query(
        `SELECT e.id, e.activity_id as "activityId", e.lot_id as "lotId",
                e.remote_url as "remoteUrl", e.upload_status as "uploadStatus", e.caption,
                e.captured_at as "capturedAt", e.uploaded_at as "uploadedAt",
                NULL as "auditStatus", NULL as "auditedBy", NULL as "auditedAt"
         FROM evidences e
         ${joinActivitiesAndWhere}
         ORDER BY e.captured_at DESC`,
        values
      );
      return fallbackRows.rows as Evidence[];
    }
    throw err;
  }
}

async function signEvidencesForApp(evidences: Evidence[]): Promise<Evidence[]> {
  return Promise.all(
    evidences.map(async (evidence) => ({
      ...evidence,
      remoteUrl: await signLocalMediaUrl(evidence.remoteUrl, 'app'),
    }))
  );
}

async function signCertificationRequirementsForApp(
  requirements: CertificationRequirement[]
): Promise<CertificationRequirement[]> {
  return Promise.all(
    requirements.map(async (requirement) => ({
      ...requirement,
      evidenceAttachments: await Promise.all(
        (requirement.evidenceAttachments || []).map(async (attachment) => ({
          ...attachment,
          remoteUrl: await signLocalMediaUrl(attachment.remoteUrl, 'app'),
        }))
      ),
    }))
  );
}

export async function buildSnapshot(
  client: IDbClient,
  user: User
): Promise<Snapshot> {
  const isAdmin = user.role === 'admin';

  let producers: Producer[] = [];
  let parcels: Parcel[] = [];
  let lots: Lot[] = [];
  let activities: Activity[] = [];
  let evidences: Evidence[] = [];
  let assessments: ResearchAssessment[] | undefined = undefined;
  let schedules: LaborSchedule[] = [];
  let certificationRequirements: CertificationRequirement[] = [];
  let buyerContacts: BuyerContact[] = [];

  let users: User[] | undefined = undefined;

  if (isAdmin) {
    // 1. Administrador: Visión global de toda la cadena de valor
    const userRows = await client.query(`
      SELECT id, dni, name, COALESCE(phone, '') as phone, role, is_active as "isActive", must_change_password as "mustChangePassword", created_at as "createdAt"
      FROM users
      ORDER BY created_at DESC
    `);
    users = userRows.rows;

    const prodRows = await client.query(`
      SELECT p.id, p.user_id as "userId", u.dni, u.name as "fullName",
      COALESCE(u.phone, '') as phone, p.community, p.sector,
      (SELECT count(*)::int FROM parcels WHERE producer_id = p.id) as "totalParcels",
      p.status, p.created_at as "createdAt"
      FROM producers p
      JOIN users u ON u.id = p.user_id
      ORDER BY p.created_at DESC
    `);
    producers = prodRows.rows;

    const parcRows = await client.query(`
      SELECT id, producer_id as "producerId", name,
             latitude::float as latitude, longitude::float as longitude,
             altitude_msnm as "altitudeMsnm", total_area_m2::float as "totalAreaM2",
             irrigation_type as "irrigationType", status, created_at as "createdAt"
      FROM parcels
      ORDER BY created_at DESC
    `);
    parcels = parcRows.rows;

    const lotRows = await client.query(`
      SELECT id, parcel_id as "parcelId", producer_id as "producerId", code,
             variety, rootstock, tree_count as "treeCount", year_planted as "yearPlanted",
             area_m2::float as "areaM2", qr_token as "qrToken",
             is_public_trace_active as "isPublicTraceActive", status, created_at as "createdAt"
      FROM lots
      ORDER BY created_at DESC
    `);
    lots = lotRows.rows;

    const actRows = await client.query(`
      SELECT a.id, a.lot_id as "lotId", a.producer_id as "producerId", a.type,
             TO_CHAR(a.date, 'YYYY-MM-DD') as date, a.description,
             a.specific_data as "specificData",
             (SELECT count(*)::int FROM evidences WHERE activity_id = a.id) as "evidenceCount",
             a.is_audited as "isAudited", a.audited_by as "auditedBy",
             a.created_at as "createdAt",
             a.deleted_at as "deletedAt",
             a.deleted_by as "deletedBy",
             a.delete_reason as "deleteReason",
             TO_CHAR(a.scheduled_date, 'YYYY-MM-DD') as "scheduledDate",
             a.responsible_name as "responsibleName",
             a.schedule_id as "scheduleId",
             a.repetition_of_activity_id as "repetitionOfActivityId",
             a.corrects_activity_id as "correctsActivityId",
             a.correction_reason as "correctionReason"
      FROM activities a
      ORDER BY a.date DESC, a.created_at DESC
    `);
    activities = actRows.rows;

    evidences = await queryEvidencesSafely(client);

    const assRows = await client.query(`
      SELECT id, producer_id as "producerId", instrument_type as "instrumentType",
             phase, responses, total_score::float as "totalScore",
             evaluated_at as "evaluatedAt", evaluated_by as "evaluatedBy"
      FROM research_assessments
      ORDER BY evaluated_at DESC
    `);
    assessments = assRows.rows;

    schedules = await queryLaborSchedulesSafely(client);
    certificationRequirements = await queryCertificationRequirementsSafely(client);
    buyerContacts = await queryBuyerContactsSafely(client);
  } else {
    // 2. Productor: Aislamiento estricto de sus propios datos ('ownProducerId')
    const prodRes = await client.query(
      `SELECT p.id, p.user_id as "userId", u.dni, u.name as "fullName",
              COALESCE(u.phone, '') as phone, p.community, p.sector,
              (SELECT count(*)::int FROM parcels WHERE producer_id = p.id) as "totalParcels",
              p.status, p.created_at as "createdAt"
       FROM producers p
       JOIN users u ON u.id = p.user_id
       WHERE p.user_id = $1`,
      [user.id]
    );

    if (prodRes.rowCount && prodRes.rowCount > 0) {
      const myProducer = prodRes.rows[0];
      producers = [myProducer];

      const parcRows = await client.query(
        `SELECT id, producer_id as "producerId", name,
                latitude::float as latitude, longitude::float as longitude,
                altitude_msnm as "altitudeMsnm", total_area_m2::float as "totalAreaM2",
                irrigation_type as "irrigationType", status, created_at as "createdAt"
         FROM parcels
         WHERE producer_id = $1
         ORDER BY created_at DESC`,
        [myProducer.id]
      );
      parcels = parcRows.rows;

      const lotRows = await client.query(
        `SELECT id, parcel_id as "parcelId", producer_id as "producerId", code,
                variety, rootstock, tree_count as "treeCount", year_planted as "yearPlanted",
                area_m2::float as "areaM2", qr_token as "qrToken",
                is_public_trace_active as "isPublicTraceActive", status, created_at as "createdAt"
         FROM lots
         WHERE producer_id = $1
         ORDER BY created_at DESC`,
        [myProducer.id]
      );
      lots = lotRows.rows;

      const actRows = await client.query(
        `SELECT a.id, a.lot_id as "lotId", a.producer_id as "producerId", a.type,
                TO_CHAR(a.date, 'YYYY-MM-DD') as date, a.description,
                a.specific_data as "specificData",
                (SELECT count(*)::int FROM evidences WHERE activity_id = a.id) as "evidenceCount",
                a.is_audited as "isAudited", a.audited_by as "auditedBy",
                a.created_at as "createdAt",
                TO_CHAR(a.scheduled_date, 'YYYY-MM-DD') as "scheduledDate",
                a.responsible_name as "responsibleName",
                a.schedule_id as "scheduleId",
                a.repetition_of_activity_id as "repetitionOfActivityId",
                a.corrects_activity_id as "correctsActivityId",
                a.correction_reason as "correctionReason"
         FROM activities a
         WHERE a.producer_id = $1 AND a.deleted_at IS NULL
         ORDER BY a.date DESC, a.created_at DESC`,
        [myProducer.id]
      );
      activities = actRows.rows;

      evidences = await queryEvidencesSafely(
        client,
        `JOIN activities a ON a.id = e.activity_id WHERE a.producer_id = $1 AND a.deleted_at IS NULL`,
        [myProducer.id]
      );

      schedules = await queryLaborSchedulesSafely(
        client,
        'WHERE producer_id = $1',
        [myProducer.id]
      );
      certificationRequirements = await queryCertificationRequirementsSafely(
        client,
        'WHERE producer_id = $1',
        [myProducer.id]
      );
      buyerContacts = await queryBuyerContactsSafely(
        client,
        'WHERE producer_id = $1',
        [myProducer.id]
      );
    }
  }

  const settings = await getSystemSettings(client);

  let currentMode: SystemMode = 'PRUEBAS';
  try {
    const lastLogRes = await client.query(
      `SELECT new_mode FROM system_audit_logs ORDER BY created_at DESC LIMIT 1`
    );
    if (lastLogRes?.rows && lastLogRes.rows.length > 0) {
      currentMode = lastLogRes.rows[0].new_mode as SystemMode;
    }
  } catch {
    // Si la tabla no existe aún, se asume PRUEBAS
  }

  const signedEvidences = await signEvidencesForApp(evidences);
  const signedCertificationRequirements = await signCertificationRequirementsForApp(
    certificationRequirements
  );

  return {
    serverTimeISO: new Date().toISOString(),
    todayKey: getTodayLimaKey(),
    me: user,
    producers,
    parcels,
    lots,
    activities,
    evidences: signedEvidences,
    assessments,
    schedules,
    certificationRequirements: signedCertificationRequirements,
    buyerContacts,
    users,
    config: {
      minDryMatterHass: 21.5,
      publicTraceUrlBase:
        process.env.PUBLIC_TRACE_URL || 'https://agronex.pe/trace/',
      spssExportVersion: '28.0',
      isMaintenanceMode: settings.maintenance_mode,
      maintenanceMessage: settings.maintenance_message,
      systemMode: currentMode,
    },
  };
}
