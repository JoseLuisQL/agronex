// server/src/sync/actions.ts
// Despachador de Mutaciones Idempotente con Deduplicación y RBAC

import type { IDbClient } from '../db';
import type {
  ClientAction,
  ActionResult,
  User,
  CosechaData,
  CertificationEvidenceAttachment,
} from '../../../packages/contracts/src';
import {
  validateNonFutureDate,
  getTodayLimaKey,
  CosechaDataSchema,
  ParcelUpdateChangesSchema,
  LotUpdateChangesSchema,
  LaborScheduleUpdateChangesSchema,
  CertificationRequirementUpdateChangesSchema,
  BuyerContactUpdateChangesSchema,
  getSpecificDataSchema,
  cosechaRn03Signal,
  getScheduleReprogramCancelReason,
  canonicalUploadsPath,
  isLocalUploadsPath,
} from '../../../packages/contracts/src';
import { hashPassword, generateTemporaryPassword } from '../security/password';

/**
 * Sanitiza excepciones internas y errores SQL de PostgreSQL para no filtrar detalles
 * del esquema interno al cliente (mitigación CWE-209 / OWASP Information Exposure).
 */
export function toSafeMessage(err: unknown): string {
  const errMsg = err instanceof Error ? err.message : String(err);
  console.error(`[SYNC_ACTION_ERROR] Error transaccional en acción: ${errMsg}`);
  return 'DB_ERROR';
}

/**
 * Verifica la existencia de una fila en la tabla indicada utilizando comparación de texto
 * (id::text = $1) para soportar identificadores que no sean UUIDs válidos sin arrojar excepciones SQL.
 */
export async function requireRow(
  client: IDbClient,
  table: 'parcels' | 'lots' | 'producers' | 'users',
  id: string
): Promise<boolean> {
  const r = await client.query(`SELECT 1 FROM ${table} WHERE id::text = $1`, [id]);
  return Boolean(r.rowCount && r.rowCount > 0);
}

function sanitizeCertificationEvidenceAttachments(
  attachments: CertificationEvidenceAttachment[] | undefined
): CertificationEvidenceAttachment[] {
  return (attachments || []).map((attachment) => {
    const { localUri, ...canonical } = attachment;
    const hasBinary = Boolean(localUri);
    const canonicalRemoteUrl = canonical.remoteUrl
      ? isLocalUploadsPath(canonical.remoteUrl)
        ? canonicalUploadsPath(canonical.remoteUrl)
        : canonical.remoteUrl
      : undefined;
    return {
      ...canonical,
      remoteUrl: canonicalRemoteUrl,
      uploadStatus: canonicalRemoteUrl
        ? 'UPLOADED'
        : hasBinary || canonical.uploadStatus === 'PENDING'
        ? 'PENDING'
        : canonical.uploadStatus === 'FAILED'
        ? 'FAILED'
        : undefined,
    };
  });
}

async function canManageCertificationForProducer(
  client: IDbClient,
  user: User,
  producerId: string
): Promise<boolean> {
  if (user.role === 'admin') return true;
  if (user.role !== 'productor') return false;
  const ownProducer = await client.query(
    'SELECT id FROM producers WHERE user_id::text = $1 LIMIT 1',
    [user.id]
  );
  return Boolean(
    ownProducer.rowCount &&
      ownProducer.rowCount > 0 &&
      String(ownProducer.rows[0].id) === producerId
  );
}

interface UpsertProducerParams {
  id: string;
  userId: string;
  community: string;
  sector: string;
  status: 'ACTIVO' | 'INACTIVO';
}

async function upsertProducerRecord(
  client: IDbClient,
  params: UpsertProducerParams
): Promise<string> {
  const res = await client.query<{ id: string }>(
    `INSERT INTO producers (id, user_id, community, sector, status, created_at)
     VALUES ($1, $2, $3, $4, $5, NOW())
     ON CONFLICT (user_id) DO UPDATE SET
       community = EXCLUDED.community,
       sector = EXCLUDED.sector,
       status = EXCLUDED.status
     RETURNING id`,
    [params.id, params.userId, params.community, params.sector, params.status]
  );
  return res.rows[0].id;
}

export async function processClientAction(
  client: IDbClient,
  action: ClientAction,
  user: User
): Promise<ActionResult> {
  // 1. Verificación de Idempotencia estricta en applied_actions
  const existing = await client.query(
    'SELECT 1 FROM applied_actions WHERE id = $1',
    [action.id]
  );
  if (existing.rowCount && existing.rowCount > 0) {
    return { id: action.id, ok: true };
  }

  let actionTemporaryPassword: string | undefined = undefined;
  let affectedProducerId: string | undefined = undefined;

  // 2. Control de Permisos (RBAC) y Ejecución Transaccional según tipo de acción
  switch (action.type) {
      case 'ACTIVITY_CREATE': {
        const p = action.payload;

        // Validar RN-02: No fechas futuras
        if (!validateNonFutureDate(p.date)) {
          return {
            id: action.id,
            ok: false,
            error: 'No se permiten labores con fechas futuras (RN-02)',
            errorKind: 'REJECTED',
            errorCode: 'RN-02',
          };
        }

        // Validar specificData según el tipo de labor agronómica (RN-03 y esquemas por labor)
        const specificSchema = getSpecificDataSchema(p.type);
        const specificCheck = specificSchema.safeParse(p.specificData);
        if (!specificCheck.success) {
          const isRn03 =
            cosechaRn03Signal(p.type, p.specificData) ||
            specificCheck.error.issues.some((i) => i.message.includes('RN-03'));
          return {
            id: action.id,
            ok: false,
            error: specificCheck.error.issues[0]?.message || 'Datos específicos de la labor inválidos',
            errorKind: 'REJECTED',
            errorCode: isRn03 ? 'RN-03' : 'VALIDATION_ERROR',
          };
        }

        // Obtener el lote y validar pertenencia
        const lotRes = await client.query(
          'SELECT producer_id FROM lots WHERE id = $1',
          [p.lotId]
        );
        if (!lotRes.rowCount || lotRes.rowCount === 0) {
          return {
            id: action.id,
            ok: false,
            error: 'Lote no encontrado',
            errorKind: 'REJECTED',
            errorCode: 'NOT_FOUND',
          };
        }
        const lotProducerId = lotRes.rows[0].producer_id;

        // Si es rol productor, validar que el lote corresponda a su usuario
        if (user.role === 'productor') {
          const prodCheck = await client.query(
            'SELECT id FROM producers WHERE user_id = $1',
            [user.id]
          );
          if (
            !prodCheck.rowCount ||
            prodCheck.rowCount === 0 ||
            prodCheck.rows[0].id !== lotProducerId
          ) {
            return {
              id: action.id,
              ok: false,
              error: 'No autorizado para registrar labores en este lote',
              errorKind: 'REJECTED',
              errorCode: 'FORBIDDEN',
            };
          }
        }

        // Si la labor cumple una programación, resolver fecha programada original
        let resolvedScheduledDate: string | null = p.scheduledDate || null;
        let validScheduleId: string | null = null;
        if (p.scheduleId) {
          const schRes = await client.query(
            `SELECT id, lot_id, status, TO_CHAR(planned_date, 'YYYY-MM-DD') as planned_date
             FROM labor_schedules WHERE id = $1`,
            [p.scheduleId]
          );
          if (schRes.rowCount && schRes.rowCount > 0) {
            const sch = schRes.rows[0];
            if (sch.lot_id !== p.lotId) {
              return {
                id: action.id,
                ok: false,
                error: 'La programación no corresponde al lote de la labor',
                errorKind: 'REJECTED',
                errorCode: 'VALIDATION_ERROR',
              };
            }
            validScheduleId = sch.id;
            if (!resolvedScheduledDate) {
              resolvedScheduledDate = sch.planned_date;
            }
          }
        }

        // Insertar la labor en PostgreSQL con trazabilidad de programación y control
        await client.query(
          `INSERT INTO activities (id, lot_id, producer_id, type, date, description, specific_data,
             scheduled_date, responsible_name, schedule_id, repetition_of_activity_id,
             corrects_activity_id, correction_reason, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW())`,
          [
            action.id,
            p.lotId,
            lotProducerId,
            p.type,
            p.date,
            p.description || null,
            JSON.stringify(p.specificData),
            resolvedScheduledDate,
            p.responsibleName || null,
            validScheduleId,
            p.repetitionOfActivityId || null,
            p.correctsActivityId || null,
            p.correctionReason || null,
          ]
        );

        // Marcar la programación vinculada como ejecutada (control de cumplimiento)
        if (validScheduleId) {
          await client.query(
            `UPDATE labor_schedules
             SET status = 'EJECUTADA', executed_activity_id = $2, executed_date = $3, updated_at = NOW()
             WHERE id = $1 AND status = 'PENDIENTE'`,
            [validScheduleId, action.id, p.date]
          );
        }

        // Si incluye evidencias fotográficas locales capturadas offline
        if (action.localEvidence && action.localEvidence.length > 0) {
          for (const ev of action.localEvidence) {
            let capturedAtISO = new Date().toISOString();
            if (ev.capturedAt) {
              const parsedDate = new Date(ev.capturedAt);
              const isValidDate = !isNaN(parsedDate.getTime());
              if (isValidDate) {
                capturedAtISO = parsedDate.toISOString();
              }
              // Normalizar fecha de captura a America/Lima para validar RN-02 (elimina rechazos falsos positivos nocturnos)
              const capturedDateKey = /^\d{4}-\d{2}-\d{2}$/.test(ev.capturedAt)
                ? ev.capturedAt
                : isValidDate
                ? getTodayLimaKey(parsedDate)
                : ev.capturedAt.slice(0, 10);

              if (!validateNonFutureDate(capturedDateKey)) {
                return {
                  id: action.id,
                  ok: false,
                  error: 'Fecha de captura de evidencia futura no permitida en Andarapa (RN-02)',
                  errorKind: 'REJECTED',
                  errorCode: 'RN-02',
                };
              }
            }

            // Fase A: La evidencia se persiste desacoplada del binario pesado,
            // con remote_url = NULL y upload_status = 'PENDING'.
            await client.query(
              `INSERT INTO evidences (id, activity_id, lot_id, remote_url, upload_status, caption, captured_at)
               VALUES ($1, $2, $3, NULL, 'PENDING', $4, $5)`,
              [
                ev.id,
                action.id,
                p.lotId,
                ev.caption || null,
                capturedAtISO,
              ]
            );
          }
        }
        break;
      }

      case 'ACTIVITY_UPDATE': {
        const p = action.payload;
        const actRes = await client.query(
          'SELECT id, producer_id, type, is_audited, deleted_at FROM activities WHERE id = $1',
          [p.id]
        );
        if (!actRes.rowCount || actRes.rowCount === 0) {
          return {
            id: action.id,
            ok: false,
            error: 'Actividad no encontrada',
            errorKind: 'REJECTED',
            errorCode: 'NOT_FOUND',
          };
        }

        const act = actRes.rows[0];

        if (act.deleted_at) {
          return {
            id: action.id,
            ok: false,
            error: 'Actividad no encontrada o eliminada',
            errorKind: 'REJECTED',
            errorCode: 'NOT_FOUND',
          };
        }

        if (user.role === 'productor') {
          const prodCheck = await client.query(
            'SELECT id FROM producers WHERE user_id = $1',
            [user.id]
          );
          if (
            !prodCheck.rowCount ||
            prodCheck.rows[0].id !== act.producer_id
          ) {
            return {
              id: action.id,
              ok: false,
              error: 'No autorizado para modificar esta actividad',
              errorKind: 'REJECTED',
              errorCode: 'FORBIDDEN',
            };
          }

          // Protección de labores auditadas por administradores o auditores técnicos
          if (act.is_audited) {
            return {
              id: action.id,
              ok: false,
              error: 'No se pueden modificar labores auditadas (AUDITED_LOCKED)',
              errorKind: 'REJECTED',
              errorCode: 'AUDITED_LOCKED',
            };
          }
        }

        // Validar fecha (RN-02) antes de escribir
        if (p.changes.date !== undefined && !validateNonFutureDate(p.changes.date)) {
          return {
            id: action.id,
            ok: false,
            error: 'Fecha futura inválida (RN-02)',
            errorKind: 'REJECTED',
            errorCode: 'RN-02',
          };
        }

        // Validar specificData según el tipo agronómico de la actividad (RN-03 y esquemas)
        if (p.changes.specificData !== undefined) {
          const specificSchema = getSpecificDataSchema(act.type);
          const specificCheck = specificSchema.safeParse(p.changes.specificData);
          if (!specificCheck.success) {
            const isRn03 =
              cosechaRn03Signal(act.type, p.changes.specificData) ||
              specificCheck.error.issues.some((i) => i.message.includes('RN-03'));
            return {
              id: action.id,
              ok: false,
              error: specificCheck.error.issues[0]?.message || 'Datos específicos de la labor inválidos',
              errorKind: 'REJECTED',
              errorCode: isRn03 ? 'RN-03' : 'VALIDATION_ERROR',
            };
          }
        }

        // Escritura atómica única: todas las validaciones pasaron satisfactoriamente
        const descriptionParam = p.changes.description !== undefined ? p.changes.description : null;
        const dateParam = p.changes.date !== undefined ? p.changes.date : null;
        const specificDataParam =
          p.changes.specificData !== undefined
            ? JSON.stringify(p.changes.specificData)
            : null;
        const responsibleParam =
          p.changes.responsibleName !== undefined ? p.changes.responsibleName : null;

        await client.query(
          `UPDATE activities SET
            description = COALESCE($2, description),
            date = COALESCE($3, date),
            specific_data = COALESCE($4, specific_data),
            responsible_name = COALESCE($5, responsible_name)
          WHERE id = $1`,
          [p.id, descriptionParam, dateParam, specificDataParam, responsibleParam]
        );
        break;
      }

      case 'ACTIVITY_DELETE': {
        const p = action.payload;
        if (!p.reason || p.reason.trim().length < 5) {
          return {
            id: action.id,
            ok: false,
            error: 'REASON_REQUIRED',
            errorKind: 'REJECTED',
            errorCode: 'REASON_REQUIRED',
          };
        }

        const actRes = await client.query(
          'SELECT id, producer_id, is_audited, deleted_at FROM activities WHERE id = $1',
          [p.id]
        );
        if (!actRes.rowCount || actRes.rowCount === 0) {
          return {
            id: action.id,
            ok: false,
            error: 'NOT_FOUND',
            errorKind: 'REJECTED',
            errorCode: 'NOT_FOUND',
          };
        }

        const act = actRes.rows[0];

        // Idempotencia: si la actividad ya fue eliminada lógicamente, retornar ok: true
        if (act.deleted_at) {
          return { id: action.id, ok: true };
        }

        if (user.role === 'productor') {
          const prodCheck = await client.query(
            'SELECT id FROM producers WHERE user_id = $1',
            [user.id]
          );
          if (
            !prodCheck.rowCount ||
            prodCheck.rows[0].id !== act.producer_id
          ) {
            return {
              id: action.id,
              ok: false,
              error: 'FORBIDDEN',
              errorKind: 'REJECTED',
              errorCode: 'FORBIDDEN',
            };
          }

          // Protección de labores auditadas por administradores o auditores técnicos
          if (act.is_audited) {
            return {
              id: action.id,
              ok: false,
              error: 'AUDITED_LOCKED',
              errorKind: 'REJECTED',
              errorCode: 'AUDITED_LOCKED',
            };
          }
        }

        // Eliminación lógica agronómica con trazabilidad y auditoría
        await client.query(
          'UPDATE activities SET deleted_at = NOW(), deleted_by = $2, delete_reason = $3 WHERE id = $1',
          [p.id, user.id, p.reason.trim()]
        );
        break;
      }

      case 'PRODUCER_CREATE': {
        if (user.role !== 'admin') {
          return {
            id: action.id,
            ok: false,
            error: 'Solo administradores pueden registrar productores en el padrón',
            errorKind: 'REJECTED',
            errorCode: 'FORBIDDEN',
          };
        }
        const p = action.payload;
        const isActive = p.status === 'ACTIVO';

        if (p.password && p.password.length < 8) {
          return {
            id: action.id,
            ok: false,
            error: 'La contraseña debe tener al menos 8 caracteres',
            errorKind: 'REJECTED',
            errorCode: 'VALIDATION_ERROR',
          };
        }

        const existingUserRes = await client.query<{ id: string; role: string; password_hash: string }>(
          'SELECT id, role, password_hash FROM users WHERE dni = $1',
          [p.dni]
        );
        const userExists = Boolean(existingUserRes.rowCount && existingUserRes.rowCount > 0);
        if (userExists && existingUserRes.rows[0].role !== 'productor') {
          return {
            id: action.id,
            ok: false,
            error: 'El DNI pertenece a un usuario con otro rol',
            errorKind: 'REJECTED',
            errorCode: 'ROLE_CONFLICT',
          };
        }
        const effectiveUserId = userExists ? existingUserRes.rows[0].id : p.userId;

        let passwordHashToInsert: string;
        let mustChangeToInsert: boolean;
        let explicitHashToUpdate: string | null = null;

        if (p.password) {
          const hashed = await hashPassword(p.password);
          passwordHashToInsert = hashed;
          mustChangeToInsert = false;
          explicitHashToUpdate = hashed;
        } else if (userExists) {
          passwordHashToInsert = existingUserRes.rows[0].password_hash;
          mustChangeToInsert = false;
          explicitHashToUpdate = null;
        } else {
          const tempPass = generateTemporaryPassword(10);
          const hashed = await hashPassword(tempPass);
          passwordHashToInsert = hashed;
          mustChangeToInsert = true;
          actionTemporaryPassword = tempPass;
          explicitHashToUpdate = null;
        }

        await client.query(
          `INSERT INTO users (id, dni, password_hash, name, phone, role, is_active, must_change_password, created_at)
           VALUES ($1, $2, $3, $4, $5, 'productor', $6, $7, NOW())
           ON CONFLICT (dni) DO UPDATE SET
             name = EXCLUDED.name,
             phone = EXCLUDED.phone,
             is_active = EXCLUDED.is_active,
             password_hash = COALESCE($8, users.password_hash),
             must_change_password = CASE WHEN $8 IS NOT NULL THEN EXCLUDED.must_change_password ELSE users.must_change_password END`,
          [
            effectiveUserId,
            p.dni,
            passwordHashToInsert,
            p.fullName,
            p.phone,
            isActive,
            mustChangeToInsert,
            explicitHashToUpdate,
          ]
        );

        const realProducerId = await upsertProducerRecord(client, {
          id: action.id,
          userId: effectiveUserId,
          community: p.community,
          sector: p.sector,
          status: p.status || 'ACTIVO',
        });
        affectedProducerId = realProducerId;
        break;
      }

      case 'PRODUCER_UPDATE': {
        if (user.role !== 'admin') {
          return {
            id: action.id,
            ok: false,
            error: 'Solo administradores pueden modificar productores',
            errorKind: 'REJECTED',
            errorCode: 'FORBIDDEN',
          };
        }
        const { id, changes } = action.payload;
        const prodRes = await client.query(
          `SELECT p.id, p.user_id
           FROM producers p
           JOIN users u ON u.id = p.user_id
           WHERE p.id::text = $1 OR p.user_id::text = $1 OR u.dni = $1`,
          [id]
        );
        if (!prodRes.rowCount || prodRes.rowCount === 0) {
          return {
            id: action.id,
            ok: false,
            error: 'Productor no encontrado',
            errorKind: 'REJECTED',
            errorCode: 'NOT_FOUND',
          };
        }
        const realProdId = prodRes.rows[0].id;
        const prodUserId = prodRes.rows[0].user_id;

        if (changes.community) {
          await client.query('UPDATE producers SET community = $1 WHERE id = $2', [
            changes.community,
            realProdId,
          ]);
        }
        if (changes.sector) {
          await client.query('UPDATE producers SET sector = $1 WHERE id = $2', [
            changes.sector,
            realProdId,
          ]);
        }
        if (changes.status) {
          await client.query('UPDATE producers SET status = $1 WHERE id = $2', [
            changes.status,
            realProdId,
          ]);
          const isUserActive = changes.status === 'ACTIVO';
          await client.query('UPDATE users SET is_active = $1 WHERE id = $2', [
            isUserActive,
            prodUserId,
          ]);
        }
        if (changes.fullName) {
          await client.query('UPDATE users SET name = $1 WHERE id = $2', [
            changes.fullName,
            prodUserId,
          ]);
        }
        if (changes.phone) {
          await client.query('UPDATE users SET phone = $1 WHERE id = $2', [
            changes.phone,
            prodUserId,
          ]);
        }
        if (changes.password) {
          if (changes.password.length < 8) {
            return {
              id: action.id,
              ok: false,
              error: 'La contraseña debe tener al menos 8 caracteres',
              errorKind: 'REJECTED',
              errorCode: 'VALIDATION_ERROR',
            };
          }
          const passwordHash = await hashPassword(changes.password);
          await client.query('UPDATE users SET password_hash = $1, must_change_password = FALSE WHERE id = $2', [
            passwordHash,
            prodUserId,
          ]);
        }
        break;
      }

      case 'PRODUCER_DELETE': {
        if (user.role !== 'admin') {
          return {
            id: action.id,
            ok: false,
            error: 'Solo administradores pueden dar de baja a productores',
            errorKind: 'REJECTED',
            errorCode: 'FORBIDDEN',
          };
        }
        const prodId = action.payload.id;
        const prodRes = await client.query(
          `SELECT p.id, p.user_id
           FROM producers p
           JOIN users u ON u.id = p.user_id
           WHERE p.id::text = $1 OR p.user_id::text = $1 OR u.dni = $1`,
          [prodId]
        );
        if (!prodRes.rowCount || prodRes.rowCount === 0) {
          return {
            id: action.id,
            ok: false,
            error: 'Productor no encontrado',
            errorKind: 'REJECTED',
            errorCode: 'NOT_FOUND',
          };
        }
        const realProdId = prodRes.rows[0].id;
        const prodUserId = prodRes.rows[0].user_id;
        await client.query('UPDATE producers SET status = $1 WHERE id = $2', [
          'INACTIVO',
          realProdId,
        ]);
        await client.query('UPDATE users SET is_active = FALSE WHERE id = $1', [
          prodUserId,
        ]);
        break;
      }

      case 'USER_CREATE': {
        if (user.role !== 'admin') {
          return {
            id: action.id,
            ok: false,
            error: 'Solo administradores pueden crear usuarios y credenciales',
            errorKind: 'REJECTED',
            errorCode: 'FORBIDDEN',
          };
        }
        const p = action.payload;
        const isActive = p.isActive !== false;

        if (p.password && p.password.length < 8) {
          return {
            id: action.id,
            ok: false,
            error: 'La contraseña debe tener al menos 8 caracteres',
            errorKind: 'REJECTED',
            errorCode: 'VALIDATION_ERROR',
          };
        }

        const existingUserRes = await client.query<{ id: string; role: string; password_hash: string }>(
          'SELECT id, role, password_hash FROM users WHERE dni = $1',
          [p.dni]
        );
        const userExists = Boolean(existingUserRes.rowCount && existingUserRes.rowCount > 0);
        if (userExists && existingUserRes.rows[0].role !== p.role) {
          return {
            id: action.id,
            ok: false,
            error: `El DNI ya pertenece a un usuario con rol ${existingUserRes.rows[0].role}`,
            errorKind: 'REJECTED',
            errorCode: 'ROLE_CONFLICT',
          };
        }

        let passwordHashToInsert: string;
        let mustChangeToInsert: boolean;
        let explicitHashToUpdate: string | null = null;

        if (p.password) {
          const hashed = await hashPassword(p.password);
          passwordHashToInsert = hashed;
          mustChangeToInsert = false;
          explicitHashToUpdate = hashed;
        } else if (userExists) {
          passwordHashToInsert = existingUserRes.rows[0].password_hash;
          mustChangeToInsert = false;
          explicitHashToUpdate = null;
        } else {
          const tempPass = generateTemporaryPassword(10);
          const hashed = await hashPassword(tempPass);
          passwordHashToInsert = hashed;
          mustChangeToInsert = true;
          actionTemporaryPassword = tempPass;
          explicitHashToUpdate = null;
        }

        const effectiveUserId = userExists ? existingUserRes.rows[0].id : action.id;

        await client.query(
          `INSERT INTO users (id, dni, password_hash, name, phone, role, is_active, must_change_password, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
           ON CONFLICT (dni) DO UPDATE SET
             name = EXCLUDED.name,
             phone = EXCLUDED.phone,
             is_active = EXCLUDED.is_active,
             password_hash = COALESCE($9, users.password_hash),
             must_change_password = CASE WHEN $9 IS NOT NULL THEN EXCLUDED.must_change_password ELSE users.must_change_password END`,
          [
            effectiveUserId,
            p.dni,
            passwordHashToInsert,
            p.name,
            p.phone || null,
            p.role,
            isActive,
            mustChangeToInsert,
            explicitHashToUpdate,
          ]
        );

        if (p.role === 'productor') {
          const candidateProducerId = p.producerId || action.id;
          const realProducerId = await upsertProducerRecord(client, {
            id: candidateProducerId,
            userId: effectiveUserId,
            community: p.community || 'Andarapa Centro',
            sector: p.sector || 'Sector Principal',
            status: isActive ? 'ACTIVO' : 'INACTIVO',
          });
          affectedProducerId = realProducerId;
        }
        break;
      }

      case 'USER_UPDATE': {
        if (user.role !== 'admin') {
          return {
            id: action.id,
            ok: false,
            error: 'Solo administradores pueden modificar usuarios',
            errorKind: 'REJECTED',
            errorCode: 'FORBIDDEN',
          };
        }
        const { id, changes } = action.payload;
        const userRes = await client.query(
          'SELECT id, dni FROM users WHERE id::text = $1 OR dni = $1',
          [id]
        );
        if (!userRes.rowCount || userRes.rowCount === 0) {
          return {
            id: action.id,
            ok: false,
            error: 'Usuario no encontrado',
            errorKind: 'REJECTED',
            errorCode: 'NOT_FOUND',
          };
        }
        const realUserId = userRes.rows[0].id;

        if (changes.name) {
          await client.query('UPDATE users SET name = $1 WHERE id = $2', [changes.name, realUserId]);
        }
        if (changes.phone !== undefined) {
          await client.query('UPDATE users SET phone = $1 WHERE id = $2', [changes.phone, realUserId]);
        }
        if (changes.role) {
          await client.query('UPDATE users SET role = $1 WHERE id = $2', [changes.role, realUserId]);
        }
        if (changes.password) {
          if (changes.password.length < 8) {
            return {
              id: action.id,
              ok: false,
              error: 'La contraseña debe tener al menos 8 caracteres',
              errorKind: 'REJECTED',
              errorCode: 'VALIDATION_ERROR',
            };
          }
          const passwordHash = await hashPassword(changes.password);
          await client.query('UPDATE users SET password_hash = $1, must_change_password = FALSE WHERE id = $2', [passwordHash, realUserId]);
        }
        if (changes.isActive !== undefined) {
          await client.query('UPDATE users SET is_active = $1 WHERE id = $2', [changes.isActive, realUserId]);
          await client.query('UPDATE producers SET status = $1 WHERE user_id = $2', [
            changes.isActive ? 'ACTIVO' : 'INACTIVO',
            realUserId,
          ]);
        }
        break;
      }

      case 'USER_DELETE': {
        if (user.role !== 'admin') {
          return {
            id: action.id,
            ok: false,
            error: 'Solo administradores pueden dar de baja a usuarios',
            errorKind: 'REJECTED',
            errorCode: 'FORBIDDEN',
          };
        }
        const targetId = action.payload.id;
        const userRes = await client.query(
          'SELECT id FROM users WHERE id::text = $1 OR dni = $1',
          [targetId]
        );
        if (!userRes.rowCount || userRes.rowCount === 0) {
          return {
            id: action.id,
            ok: false,
            error: 'Usuario no encontrado',
            errorKind: 'REJECTED',
            errorCode: 'NOT_FOUND',
          };
        }
        const realUserId = userRes.rows[0].id;
        await client.query('UPDATE users SET is_active = FALSE WHERE id = $1', [realUserId]);
        await client.query('UPDATE producers SET status = $1 WHERE user_id = $2', ['INACTIVO', realUserId]);
        break;
      }

      case 'PARCEL_CREATE': {
        if (user.role !== 'admin') {
          return {
            id: action.id,
            ok: false,
            error: 'Solo administradores pueden registrar parcelas',
            errorKind: 'REJECTED',
            errorCode: 'FORBIDDEN',
          };
        }
        const p = action.payload;
        if (p.altitudeMsnm < 2000 || p.altitudeMsnm > 3800) {
          return {
            id: action.id,
            ok: false,
            error: 'Altitud fuera de rango para Andarapa (RN-04)',
            errorKind: 'REJECTED',
            errorCode: 'RN-04',
          };
        }

        await client.query(
          `INSERT INTO parcels (id, producer_id, name, latitude, longitude, altitude_msnm, total_area_m2, irrigation_type, status, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())`,
          [
            action.id,
            p.producerId,
            p.name,
            p.latitude,
            p.longitude,
            p.altitudeMsnm,
            p.totalAreaM2,
            p.irrigationType,
            p.status || 'ACTIVA',
          ]
        );
        break;
      }

      case 'PARCEL_UPDATE': {
        if (user.role !== 'admin') {
          return {
            id: action.id,
            ok: false,
            error: 'Solo administradores pueden actualizar parcelas',
            errorKind: 'REJECTED',
            errorCode: 'FORBIDDEN',
          };
        }
        const { id, changes } = action.payload;

        const exists = await requireRow(client, 'parcels', id);
        if (!exists) {
          return {
            id: action.id,
            ok: false,
            error: 'Parcela no encontrada',
            errorKind: 'REJECTED',
            errorCode: 'NOT_FOUND',
          };
        }

        // RN-04: Rango altitudinal estricto en Andarapa: 2,000 a 3,800 m s.n.m.
        if (
          changes.altitudeMsnm !== undefined &&
          (changes.altitudeMsnm < 2000 || changes.altitudeMsnm > 3800)
        ) {
          return {
            id: action.id,
            ok: false,
            error: 'Altitud fuera de rango para Andarapa (RN-04)',
            errorKind: 'REJECTED',
            errorCode: 'RN-04',
          };
        }

        const parsed = ParcelUpdateChangesSchema.safeParse(changes);
        if (!parsed.success) {
          return {
            id: action.id,
            ok: false,
            error: parsed.error.issues[0]?.message || 'Datos de parcela inválidos',
            errorKind: 'REJECTED',
            errorCode: 'VALIDATION_ERROR',
          };
        }

        const updateRes = await client.query(
          `UPDATE parcels
           SET name = COALESCE($1, name),
               latitude = COALESCE($2, latitude),
               longitude = COALESCE($3, longitude),
               altitude_msnm = COALESCE($4, altitude_msnm),
               total_area_m2 = COALESCE($5, total_area_m2),
               irrigation_type = COALESCE($6, irrigation_type),
               status = COALESCE($7, status)
           WHERE id::text = $8`,
          [
            changes.name !== undefined ? changes.name : null,
            changes.latitude !== undefined ? changes.latitude : null,
            changes.longitude !== undefined ? changes.longitude : null,
            changes.altitudeMsnm !== undefined ? changes.altitudeMsnm : null,
            changes.totalAreaM2 !== undefined ? changes.totalAreaM2 : null,
            changes.irrigationType !== undefined ? changes.irrigationType : null,
            changes.status !== undefined ? changes.status : null,
            id,
          ]
        );

        if (!updateRes.rowCount || updateRes.rowCount === 0) {
          return {
            id: action.id,
            ok: false,
            error: 'Parcela no encontrada',
            errorKind: 'REJECTED',
            errorCode: 'NOT_FOUND',
          };
        }
        break;
      }

      case 'LOT_CREATE': {
        if (user.role !== 'admin') {
          return {
            id: action.id,
            ok: false,
            error: 'Solo administradores pueden crear lotes',
            errorKind: 'REJECTED',
            errorCode: 'FORBIDDEN',
          };
        }
        const p = action.payload;
        if (!/^LOTE-[A-Z]{3,4}-\d{3,4}$/.test(p.code)) {
          return {
            id: action.id,
            ok: false,
            error: 'Formato de código de lote inválido (RN-01)',
            errorKind: 'REJECTED',
            errorCode: 'RN-01',
          };
        }

        if (typeof p.treeCount !== 'number' || !Number.isInteger(p.treeCount) || p.treeCount <= 0) {
          return {
            id: action.id,
            ok: false,
            error: 'El conteo de árboles debe ser un número entero mayor a 0',
            errorKind: 'REJECTED',
            errorCode: 'VALIDATION_ERROR',
          };
        }

        const currentYear = new Date().getFullYear();
        if (typeof p.yearPlanted !== 'number' || !Number.isInteger(p.yearPlanted) || p.yearPlanted < 1950 || p.yearPlanted > currentYear) {
          return {
            id: action.id,
            ok: false,
            error: `El año de plantación debe estar entre 1950 y ${currentYear}`,
            errorKind: 'REJECTED',
            errorCode: 'VALIDATION_ERROR',
          };
        }

        if (typeof p.areaM2 !== 'number' || p.areaM2 <= 0) {
          return {
            id: action.id,
            ok: false,
            error: 'El área del lote debe ser mayor a 0 m²',
            errorKind: 'REJECTED',
            errorCode: 'VALIDATION_ERROR',
          };
        }

        // Validar existencia y estado de la parcela, coherencia con productor y estado del productor
        const parcelRes = await client.query(
          `SELECT pa.producer_id, pa.status AS parcel_status, pr.status AS producer_status
             FROM parcels pa
             LEFT JOIN producers pr ON pr.id = pa.producer_id
            WHERE pa.id = $1`,
          [p.parcelId]
        );
        if (!parcelRes.rowCount || parcelRes.rowCount === 0) {
          return {
            id: action.id,
            ok: false,
            error: 'Parcela no encontrada',
            errorKind: 'REJECTED',
            errorCode: 'NOT_FOUND',
          };
        }

        const parcelRow = parcelRes.rows[0];
        if (p.producerId && parcelRow.producer_id !== p.producerId) {
          return {
            id: action.id,
            ok: false,
            error: 'La parcela no pertenece al productor indicado',
            errorKind: 'REJECTED',
            errorCode: 'INCONSISTENT',
          };
        }

        if (parcelRow.parcel_status !== 'ACTIVA') {
          return {
            id: action.id,
            ok: false,
            error: 'La parcela no se encuentra activa',
            errorKind: 'REJECTED',
            errorCode: 'INACTIVE_PARCEL',
          };
        }

        if (parcelRow.producer_status !== 'ACTIVO') {
          return {
            id: action.id,
            ok: false,
            error: 'El productor no se encuentra activo',
            errorKind: 'REJECTED',
            errorCode: 'INACTIVE_PRODUCER',
          };
        }

        // Comprobar unicidad del código de lote antes de INSERT
        const existingCodeRes = await client.query(
          'SELECT 1 FROM lots WHERE code = $1',
          [p.code]
        );
        if (existingCodeRes.rowCount && existingCodeRes.rowCount > 0) {
          return {
            id: action.id,
            ok: false,
            error: `Ya existe un lote registrado con el código ${p.code}`,
            errorKind: 'REJECTED',
            errorCode: 'DUPLICATE_CODE',
          };
        }

        // Validar o generar qr_token inmutable
        let effectiveQrToken: string;
        const isUuid = p.qrToken && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(p.qrToken);
        if (isUuid) {
          const existingQrRes = await client.query(
            'SELECT 1 FROM lots WHERE qr_token = $1',
            [p.qrToken]
          );
          if (existingQrRes.rowCount && existingQrRes.rowCount > 0) {
            return {
              id: action.id,
              ok: false,
              error: 'El token QR ya se encuentra asignado a otro lote',
              errorKind: 'REJECTED',
              errorCode: 'DUPLICATE_QR',
            };
          }
          effectiveQrToken = p.qrToken!;
        } else {
          effectiveQrToken = crypto.randomUUID();
        }

        // Inserción atómica en PostgreSQL con producer_id derivado de la parcela
        await client.query(
          `INSERT INTO lots (id, parcel_id, producer_id, code, variety, rootstock, tree_count, year_planted, area_m2, qr_token, is_public_trace_active, status, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW())`,
          [
            action.id,
            p.parcelId,
            parcelRow.producer_id,
            p.code,
            p.variety || 'HASS',
            p.rootstock,
            p.treeCount,
            p.yearPlanted,
            p.areaM2,
            effectiveQrToken,
            p.isPublicTraceActive ?? false,
            p.status || 'ACTIVO',
          ]
        );
        break;
      }

      case 'LOT_UPDATE': {
        if (user.role !== 'admin') {
          return {
            id: action.id,
            ok: false,
            error: 'Solo administradores pueden modificar lotes',
            errorKind: 'REJECTED',
            errorCode: 'FORBIDDEN',
          };
        }
        const { id, changes } = action.payload;

        const exists = await requireRow(client, 'lots', id);
        if (!exists) {
          return {
            id: action.id,
            ok: false,
            error: 'Lote no encontrado',
            errorKind: 'REJECTED',
            errorCode: 'NOT_FOUND',
          };
        }

        // RN-01: Código y qrToken son inmutables
        if ('code' in changes || 'qrToken' in changes) {
          return {
            id: action.id,
            ok: false,
            error: 'El código de lote y el token QR son inmutables (RN-01)',
            errorKind: 'REJECTED',
            errorCode: 'RN-01',
          };
        }

        const parsed = LotUpdateChangesSchema.safeParse(changes);
        if (!parsed.success) {
          return {
            id: action.id,
            ok: false,
            error: parsed.error.issues[0]?.message || 'Datos de lote inválidos',
            errorKind: 'REJECTED',
            errorCode: 'VALIDATION_ERROR',
          };
        }

        const updateRes = await client.query(
          `UPDATE lots
           SET rootstock = COALESCE($1, rootstock),
               tree_count = COALESCE($2, tree_count),
               area_m2 = COALESCE($3, area_m2),
               is_public_trace_active = COALESCE($4, is_public_trace_active),
               status = COALESCE($5, status)
           WHERE id::text = $6`,
          [
            changes.rootstock !== undefined ? changes.rootstock : null,
            changes.treeCount !== undefined ? changes.treeCount : null,
            changes.areaM2 !== undefined ? changes.areaM2 : null,
            changes.isPublicTraceActive !== undefined ? changes.isPublicTraceActive : null,
            changes.status !== undefined ? changes.status : null,
            id,
          ]
        );

        if (!updateRes.rowCount || updateRes.rowCount === 0) {
          return {
            id: action.id,
            ok: false,
            error: 'Lote no encontrado',
            errorKind: 'REJECTED',
            errorCode: 'NOT_FOUND',
          };
        }
        break;
      }

      case 'ASSESSMENT_RECORD': {
        if (user.role !== 'admin') {
          return {
            id: action.id,
            ok: false,
            error: 'Solo administradores pueden registrar evaluaciones de investigación',
            errorKind: 'REJECTED',
            errorCode: 'FORBIDDEN',
          };
        }
        const p = action.payload;
        // Resolve evaluator UUID (must reference users.id)
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(p.evaluatedBy);
        const evaluatorId = isUuid ? p.evaluatedBy : user.id;

        // Resolve producer UUID
        const prodCheck = await client.query(
          `SELECT p.id FROM producers p JOIN users u ON u.id = p.user_id WHERE p.id::text = $1 OR p.user_id::text = $1 OR u.dni = $1`,
          [p.producerId]
        );
        const realProdId = prodCheck.rowCount ? prodCheck.rows[0].id : p.producerId;

        await client.query(
          `INSERT INTO research_assessments (id, producer_id, instrument_type, phase, responses, total_score, evaluated_at, evaluated_by)
           VALUES ($1, $2, $3, $4, $5, $6, NOW(), $7)
           ON CONFLICT (id) DO UPDATE SET responses = EXCLUDED.responses, total_score = EXCLUDED.total_score, evaluated_at = NOW()`,
          [
            action.id,
            realProdId,
            p.instrumentType,
            p.phase,
            JSON.stringify(p.responses),
            p.totalScore,
            evaluatorId,
          ]
        );
        break;
      }

      case 'EVIDENCE_AUDIT': {
        // Auditoria tecnica de evidencias: exclusiva de administradores.
        // Solo evidencias APROBADO se publican en el portal publico de trazabilidad.
        if (user.role !== 'admin') {
          return {
            id: action.id,
            ok: false,
            error: 'Solo administradores pueden auditar evidencias',
            errorKind: 'REJECTED',
            errorCode: 'FORBIDDEN',
          };
        }

        const { evidenceId, approved } = action.payload;
        const evCheck = await client.query(
          `SELECT e.upload_status, a.deleted_at
             FROM evidences e
             JOIN activities a ON a.id = e.activity_id
            WHERE e.id = $1`,
          [evidenceId]
        );

        if (evCheck.rowCount === 0) {
          return {
            id: action.id,
            ok: false,
            error: 'Evidencia no encontrada',
            errorKind: 'REJECTED',
            errorCode: 'NOT_FOUND',
          };
        }

        if (evCheck.rows[0].upload_status !== 'UPLOADED') {
          return {
            id: action.id,
            ok: false,
            error: 'Solo se auditan evidencias con binario recibido (UPLOADED)',
            errorKind: 'REJECTED',
            errorCode: 'VALIDATION_ERROR',
          };
        }

        if (evCheck.rows[0].deleted_at) {
          return {
            id: action.id,
            ok: false,
            error: 'La labor asociada fue anulada logicamente',
            errorKind: 'REJECTED',
            errorCode: 'NOT_FOUND',
          };
        }

        await client.query(
          `UPDATE evidences
              SET audit_status = $2, audited_by = $3, audited_at = NOW()
            WHERE id = $1`,
          [evidenceId, approved ? 'APROBADO' : 'RECHAZADO', user.id]
        );
        break;
      }

      case 'SCHEDULE_CREATE': {
        const p = action.payload;

        // Validar existencia del lote y pertenencia RBAC
        const lotRes = await client.query(
          'SELECT producer_id FROM lots WHERE id = $1',
          [p.lotId]
        );
        if (!lotRes.rowCount || lotRes.rowCount === 0) {
          return {
            id: action.id,
            ok: false,
            error: 'Lote no encontrado',
            errorKind: 'REJECTED',
            errorCode: 'NOT_FOUND',
          };
        }
        const lotProducerId = lotRes.rows[0].producer_id;

        if (user.role === 'productor') {
          const prodCheck = await client.query(
            'SELECT id FROM producers WHERE user_id = $1',
            [user.id]
          );
          if (
            !prodCheck.rowCount ||
            prodCheck.rowCount === 0 ||
            prodCheck.rows[0].id !== lotProducerId
          ) {
            return {
              id: action.id,
              ok: false,
              error: 'No autorizado para programar labores en este lote',
              errorKind: 'REJECTED',
              errorCode: 'FORBIDDEN',
            };
          }
        }

        // Si reprograma una programación anterior, cancelarla con un motivo factual
        if (p.reprogrammedFromId) {
          const originalRes = await client.query(
            `SELECT status, TO_CHAR(planned_date, 'YYYY-MM-DD') as "plannedDate",
                    TO_CHAR(executed_date, 'YYYY-MM-DD') as "executedDate"
             FROM labor_schedules
             WHERE id = $1`,
            [p.reprogrammedFromId]
          );
          const cancelReason = originalRes.rowCount
            ? getScheduleReprogramCancelReason(originalRes.rows[0], getTodayLimaKey())
            : 'Reprogramada por ajuste de planificación';

          await client.query(
            `UPDATE labor_schedules
             SET status = 'CANCELADA', cancel_reason = $2, updated_at = NOW()
             WHERE id = $1 AND status = 'PENDIENTE'`,
            [p.reprogrammedFromId, cancelReason]
          );
        }

        await client.query(
          `INSERT INTO labor_schedules (id, lot_id, producer_id, activity_type, planned_date,
             responsible_name, notes, status, repetition_of_schedule_id, reprogrammed_from_id, created_by, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, 'PENDIENTE', $8, $9, $10, NOW())`,
          [
            action.id,
            p.lotId,
            lotProducerId,
            p.activityType,
            p.plannedDate,
            p.responsibleName || null,
            p.notes || null,
            p.repetitionOfScheduleId || null,
            p.reprogrammedFromId || null,
            user.id,
          ]
        );
        break;
      }

      case 'SCHEDULE_UPDATE': {
        const { id, changes } = action.payload;

        const schRes = await client.query(
          'SELECT id, producer_id, status FROM labor_schedules WHERE id = $1',
          [id]
        );
        if (!schRes.rowCount || schRes.rowCount === 0) {
          return {
            id: action.id,
            ok: false,
            error: 'Programación no encontrada',
            errorKind: 'REJECTED',
            errorCode: 'NOT_FOUND',
          };
        }

        if (user.role === 'productor') {
          const prodCheck = await client.query(
            'SELECT id FROM producers WHERE user_id = $1',
            [user.id]
          );
          if (
            !prodCheck.rowCount ||
            prodCheck.rows[0].id !== schRes.rows[0].producer_id
          ) {
            return {
              id: action.id,
              ok: false,
              error: 'No autorizado para modificar esta programación',
              errorKind: 'REJECTED',
              errorCode: 'FORBIDDEN',
            };
          }
        }

        const parsed = LaborScheduleUpdateChangesSchema.safeParse(changes);
        if (!parsed.success) {
          return {
            id: action.id,
            ok: false,
            error: parsed.error.issues[0]?.message || 'Datos de programación inválidos',
            errorKind: 'REJECTED',
            errorCode: 'VALIDATION_ERROR',
          };
        }

        if (changes.status === 'CANCELADA' && (!changes.cancelReason || changes.cancelReason.trim().length < 5)) {
          return {
            id: action.id,
            ok: false,
            error: 'La cancelación requiere un motivo de al menos 5 caracteres',
            errorKind: 'REJECTED',
            errorCode: 'REASON_REQUIRED',
          };
        }

        await client.query(
          `UPDATE labor_schedules SET
             planned_date = COALESCE($2, planned_date),
             responsible_name = COALESCE($3, responsible_name),
             notes = COALESCE($4, notes),
             status = COALESCE($5, status),
             cancel_reason = COALESCE($6, cancel_reason),
             updated_at = NOW()
           WHERE id = $1`,
          [
            id,
            changes.plannedDate !== undefined ? changes.plannedDate : null,
            changes.responsibleName !== undefined ? changes.responsibleName : null,
            changes.notes !== undefined ? changes.notes : null,
            changes.status !== undefined ? changes.status : null,
            changes.cancelReason !== undefined ? changes.cancelReason : null,
          ]
        );
        break;
      }

      case 'SCHEDULE_DELETE': {
        if (user.role !== 'admin') {
          return {
            id: action.id,
            ok: false,
            error: 'Solo administradores pueden eliminar programaciones',
            errorKind: 'REJECTED',
            errorCode: 'FORBIDDEN',
          };
        }
        // Eliminación física segura: solo programaciones no ejecutadas
        await client.query(
          `DELETE FROM labor_schedules WHERE id = $1 AND status != 'EJECUTADA'`,
          [action.payload.id]
        );
        break;
      }

      case 'CERT_REQUIREMENT_CREATE': {
        const p = action.payload;

        if (!(await canManageCertificationForProducer(client, user, p.producerId))) {
          return {
            id: action.id,
            ok: false,
            error: 'No autorizado para evaluar certificaciones de otro productor',
            errorKind: 'REJECTED',
            errorCode: 'FORBIDDEN',
          };
        }

        const prodExists = await requireRow(client, 'producers', p.producerId);
        if (!prodExists) {
          return {
            id: action.id,
            ok: false,
            error: 'Productor no encontrado',
            errorKind: 'REJECTED',
            errorCode: 'NOT_FOUND',
          };
        }

        if (p.catalogItemId) {
          const existingCatalogReq = await client.query(
            `SELECT id FROM certification_requirements
             WHERE producer_id = $1 AND certification_type = $2
               AND certification_product = $3 AND catalog_item_id = $4
             LIMIT 1`,
            [
              p.producerId,
              p.certificationType,
              p.certificationProduct || 'PALTA_HASS',
              p.catalogItemId,
            ]
          );
          if (existingCatalogReq.rowCount && existingCatalogReq.rowCount > 0) {
            return {
              id: action.id,
              ok: true,
              affectedId: existingCatalogReq.rows[0].id,
            };
          }
        }

        await client.query(
          `INSERT INTO certification_requirements (
             id, producer_id, certification_type, certification_product, institution,
             catalog_item_id, catalog_version, requirement_code, requirement,
             is_mandatory, evidence_required, evidence_attachments,
             status, notes, due_date, completed_at, created_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::jsonb, $13, $14, $15, $16, NOW())`,
          [
            action.id,
            p.producerId,
            p.certificationType,
            p.certificationProduct || 'PALTA_HASS',
            p.institution || null,
            p.catalogItemId || null,
            p.catalogVersion || null,
            p.requirementCode || null,
            p.requirement,
            p.isMandatory ?? true,
            p.evidenceRequired ?? false,
            JSON.stringify(sanitizeCertificationEvidenceAttachments(p.evidenceAttachments)),
            p.status || 'PENDIENTE',
            p.notes || null,
            p.dueDate || null,
            p.status === 'CUMPLIDO' ? new Date().toISOString() : null,
          ]
        );
        break;
      }

      case 'CERT_REQUIREMENT_UPDATE': {
        const { id, changes } = action.payload;

        const requirementOwner = await client.query(
          'SELECT producer_id FROM certification_requirements WHERE id::text = $1 LIMIT 1',
          [id]
        );
        if (!requirementOwner.rowCount || requirementOwner.rowCount === 0) {
          return {
            id: action.id,
            ok: false,
            error: 'Requisito de certificación no encontrado',
            errorKind: 'REJECTED',
            errorCode: 'NOT_FOUND',
          };
        }
        if (
          !(await canManageCertificationForProducer(
            client,
            user,
            String(requirementOwner.rows[0].producer_id)
          ))
        ) {
          return {
            id: action.id,
            ok: false,
            error: 'No autorizado para actualizar certificaciones de otro productor',
            errorKind: 'REJECTED',
            errorCode: 'FORBIDDEN',
          };
        }

        const parsed = CertificationRequirementUpdateChangesSchema.safeParse(changes);
        if (!parsed.success) {
          return {
            id: action.id,
            ok: false,
            error: parsed.error.issues[0]?.message || 'Datos de requisito inválidos',
            errorKind: 'REJECTED',
            errorCode: 'VALIDATION_ERROR',
          };
        }

        const updateRes = await client.query(
          `UPDATE certification_requirements SET
             certification_product = COALESCE($2, certification_product),
             institution = COALESCE($3, institution),
             catalog_item_id = COALESCE($4, catalog_item_id),
             catalog_version = COALESCE($5, catalog_version),
             requirement_code = COALESCE($6, requirement_code),
             requirement = COALESCE($7, requirement),
             is_mandatory = COALESCE($8, is_mandatory),
             evidence_required = COALESCE($9, evidence_required),
             evidence_attachments = COALESCE($10::jsonb, evidence_attachments),
             status = COALESCE($11, status),
             notes = COALESCE($12, notes),
             due_date = COALESCE($13, due_date),
             completed_at = CASE
               WHEN $11 = 'CUMPLIDO' AND completed_at IS NULL THEN NOW()
               WHEN $11 IS NOT NULL AND $11 != 'CUMPLIDO' THEN NULL
               ELSE completed_at
             END,
             updated_at = NOW()
           WHERE id = $1`,
          [
            id,
            changes.certificationProduct !== undefined ? changes.certificationProduct : null,
            changes.institution !== undefined ? changes.institution : null,
            changes.catalogItemId !== undefined ? changes.catalogItemId : null,
            changes.catalogVersion !== undefined ? changes.catalogVersion : null,
            changes.requirementCode !== undefined ? changes.requirementCode : null,
            changes.requirement !== undefined ? changes.requirement : null,
            changes.isMandatory !== undefined ? changes.isMandatory : null,
            changes.evidenceRequired !== undefined ? changes.evidenceRequired : null,
            changes.evidenceAttachments !== undefined
              ? JSON.stringify(sanitizeCertificationEvidenceAttachments(changes.evidenceAttachments))
              : null,
            changes.status !== undefined ? changes.status : null,
            changes.notes !== undefined ? changes.notes : null,
            changes.dueDate !== undefined ? changes.dueDate : null,
          ]
        );

        if (!updateRes.rowCount || updateRes.rowCount === 0) {
          return {
            id: action.id,
            ok: false,
            error: 'Requisito de certificación no encontrado',
            errorKind: 'REJECTED',
            errorCode: 'NOT_FOUND',
          };
        }
        break;
      }

      case 'CERT_REQUIREMENT_DELETE': {
        const requirementOwner = await client.query(
          'SELECT producer_id FROM certification_requirements WHERE id::text = $1 LIMIT 1',
          [action.payload.id]
        );
        if (!requirementOwner.rowCount || requirementOwner.rowCount === 0) {
          return {
            id: action.id,
            ok: false,
            error: 'Requisito de certificación no encontrado',
            errorKind: 'REJECTED',
            errorCode: 'NOT_FOUND',
          };
        }
        if (
          !(await canManageCertificationForProducer(
            client,
            user,
            String(requirementOwner.rows[0].producer_id)
          ))
        ) {
          return {
            id: action.id,
            ok: false,
            error: 'No autorizado para eliminar certificaciones de otro productor',
            errorKind: 'REJECTED',
            errorCode: 'FORBIDDEN',
          };
        }
        await client.query(
          'DELETE FROM certification_requirements WHERE id::text = $1',
          [action.payload.id]
        );
        break;
      }

      case 'BUYER_CONTACT_CREATE': {
        const p = action.payload;

        // RBAC: productor solo registra compradores propios; admin para cualquier productor
        if (user.role === 'productor') {
          const prodCheck = await client.query(
            'SELECT id FROM producers WHERE user_id = $1',
            [user.id]
          );
          if (
            !prodCheck.rowCount ||
            prodCheck.rowCount === 0 ||
            prodCheck.rows[0].id !== p.producerId
          ) {
            return {
              id: action.id,
              ok: false,
              error: 'No autorizado para registrar compradores de otro productor',
              errorKind: 'REJECTED',
              errorCode: 'FORBIDDEN',
            };
          }
        }

        const prodExists = await requireRow(client, 'producers', p.producerId);
        if (!prodExists) {
          return {
            id: action.id,
            ok: false,
            error: 'Productor no encontrado',
            errorKind: 'REJECTED',
            errorCode: 'NOT_FOUND',
          };
        }

        await client.query(
          `INSERT INTO buyer_contacts (id, producer_id, lot_id, company_name, contact_name, phone,
             email, country, channel, origin, status, contact_date, notes, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW())`,
          [
            action.id,
            p.producerId,
            p.lotId || null,
            p.companyName,
            p.contactName || null,
            p.phone || null,
            p.email || null,
            p.country || null,
            p.channel || null,
            p.origin,
            p.status || 'CONTACTADO',
            p.contactDate,
            p.notes || null,
          ]
        );
        break;
      }

      case 'BUYER_CONTACT_UPDATE': {
        const { id, changes } = action.payload;

        const contactRes = await client.query(
          'SELECT id, producer_id FROM buyer_contacts WHERE id = $1',
          [id]
        );
        if (!contactRes.rowCount || contactRes.rowCount === 0) {
          return {
            id: action.id,
            ok: false,
            error: 'Contacto comprador no encontrado',
            errorKind: 'REJECTED',
            errorCode: 'NOT_FOUND',
          };
        }

        if (user.role === 'productor') {
          const prodCheck = await client.query(
            'SELECT id FROM producers WHERE user_id = $1',
            [user.id]
          );
          if (
            !prodCheck.rowCount ||
            prodCheck.rows[0].id !== contactRes.rows[0].producer_id
          ) {
            return {
              id: action.id,
              ok: false,
              error: 'No autorizado para modificar este contacto',
              errorKind: 'REJECTED',
              errorCode: 'FORBIDDEN',
            };
          }
        }

        const parsed = BuyerContactUpdateChangesSchema.safeParse(changes);
        if (!parsed.success) {
          return {
            id: action.id,
            ok: false,
            error: parsed.error.issues[0]?.message || 'Datos de contacto inválidos',
            errorKind: 'REJECTED',
            errorCode: 'VALIDATION_ERROR',
          };
        }

        await client.query(
          `UPDATE buyer_contacts SET
             company_name = COALESCE($2, company_name),
             contact_name = COALESCE($3, contact_name),
             phone = COALESCE($4, phone),
             email = COALESCE($5, email),
             country = COALESCE($6, country),
             channel = COALESCE($7, channel),
             origin = COALESCE($8, origin),
             status = COALESCE($9, status),
             contact_date = COALESCE($10, contact_date),
             notes = COALESCE($11, notes),
             lot_id = COALESCE($12, lot_id),
             updated_at = NOW()
           WHERE id = $1`,
          [
            id,
            changes.companyName !== undefined ? changes.companyName : null,
            changes.contactName !== undefined ? changes.contactName : null,
            changes.phone !== undefined ? changes.phone : null,
            changes.email !== undefined ? changes.email : null,
            changes.country !== undefined ? changes.country : null,
            changes.channel !== undefined ? changes.channel : null,
            changes.origin !== undefined ? changes.origin : null,
            changes.status !== undefined ? changes.status : null,
            changes.contactDate !== undefined ? changes.contactDate : null,
            changes.notes !== undefined ? changes.notes : null,
            changes.lotId !== undefined ? changes.lotId : null,
          ]
        );
        break;
      }

      case 'BUYER_CONTACT_DELETE': {
        const contactRes = await client.query(
          'SELECT id, producer_id FROM buyer_contacts WHERE id = $1',
          [action.payload.id]
        );
        if (!contactRes.rowCount || contactRes.rowCount === 0) {
          return { id: action.id, ok: true };
        }

        if (user.role === 'productor') {
          const prodCheck = await client.query(
            'SELECT id FROM producers WHERE user_id = $1',
            [user.id]
          );
          if (
            !prodCheck.rowCount ||
            prodCheck.rows[0].id !== contactRes.rows[0].producer_id
          ) {
            return {
              id: action.id,
              ok: false,
              error: 'No autorizado para eliminar este contacto',
              errorKind: 'REJECTED',
              errorCode: 'FORBIDDEN',
            };
          }
        }

        await client.query('DELETE FROM buyer_contacts WHERE id = $1', [action.payload.id]);
        break;
      }

      default: {
        // Todos los tipos de la union estan cubiertos: defensa tipada
        const unknownAct = action as { id: string };
        return {
          id: unknownAct.id,
          ok: false,
          error: 'Acción no soportada',
          errorKind: 'REJECTED',
          errorCode: 'UNSUPPORTED_ACTION',
        };
      }
    }

    // 3. Registrar acción en applied_actions para deduplicación idempotente
    await client.query(
      'INSERT INTO applied_actions (id, user_id, action_type, applied_at) VALUES ($1, $2, $3, NOW())',
      [action.id, user.id, action.type]
    );

    return {
      id: action.id,
      ok: true,
      ...(affectedProducerId ? { affectedId: affectedProducerId } : {}),
      ...(actionTemporaryPassword ? { temporaryPassword: actionTemporaryPassword } : {}),
    };
  }
