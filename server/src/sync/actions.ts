// server/src/sync/actions.ts
// Despachador de Mutaciones Idempotente con Deduplicación y RBAC

import type { IDbClient } from '../db';
import type {
  ClientAction,
  ActionResult,
  User,
  CosechaData,
} from '../../../packages/contracts/src';
import {
  validateNonFutureDate,
  CosechaDataSchema,
} from '../../../packages/contracts/src';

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

  // 2. Control de Permisos (RBAC) y Ejecución Transaccional según tipo de acción
  try {
    switch (action.type) {
      case 'ACTIVITY_CREATE': {
        const p = action.payload;

        // Validar RN-02: No fechas futuras
        if (!validateNonFutureDate(p.date)) {
          return {
            id: action.id,
            ok: false,
            error: 'No se permiten labores con fechas futuras (RN-02)',
          };
        }

        // Validar RN-03: Cosecha exportación >= 21.5% materia seca
        if (p.type === 'COSECHA') {
          const cosechaCheck = CosechaDataSchema.safeParse(p.specificData);
          if (!cosechaCheck.success) {
            return {
              id: action.id,
              ok: false,
              error: cosechaCheck.error.issues[0]?.message || 'Datos de cosecha inválidos',
            };
          }
        }

        // Obtener el lote y validar pertenencia
        const lotRes = await client.query(
          'SELECT producer_id FROM lots WHERE id = $1',
          [p.lotId]
        );
        if (!lotRes.rowCount || lotRes.rowCount === 0) {
          return { id: action.id, ok: false, error: 'Lote no encontrado' };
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
            };
          }
        }

        // Insertar la labor en PostgreSQL
        await client.query(
          `INSERT INTO activities (id, lot_id, producer_id, type, date, description, specific_data, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
          [
            action.id,
            p.lotId,
            lotProducerId,
            p.type,
            p.date,
            p.description || null,
            JSON.stringify(p.specificData),
          ]
        );

        // Si incluye evidencias fotográficas locales capturadas offline
        if (action.localEvidence && action.localEvidence.length > 0) {
          for (const ev of action.localEvidence) {
            await client.query(
              `INSERT INTO evidences (id, activity_id, lot_id, remote_url, caption, captured_at)
               VALUES ($1, $2, $3, $4, $5, NOW())`,
              [
                ev.id,
                action.id,
                p.lotId,
                ev.base64OrUri,
                ev.caption || null,
              ]
            );
          }
        }
        break;
      }

      case 'ACTIVITY_UPDATE': {
        const p = action.payload;
        const actRes = await client.query(
          'SELECT producer_id FROM activities WHERE id = $1',
          [p.id]
        );
        if (!actRes.rowCount || actRes.rowCount === 0) {
          return { id: action.id, ok: false, error: 'Actividad no encontrada' };
        }

        if (user.role === 'productor') {
          const prodCheck = await client.query(
            'SELECT id FROM producers WHERE user_id = $1',
            [user.id]
          );
          if (
            !prodCheck.rowCount ||
            prodCheck.rows[0].id !== actRes.rows[0].producer_id
          ) {
            return {
              id: action.id,
              ok: false,
              error: 'No autorizado para modificar esta actividad',
            };
          }
        }

        if (p.changes.description !== undefined) {
          await client.query(
            'UPDATE activities SET description = $1 WHERE id = $2',
            [p.changes.description, p.id]
          );
        }
        if (p.changes.date !== undefined) {
          if (!validateNonFutureDate(p.changes.date)) {
            return {
              id: action.id,
              ok: false,
              error: 'Fecha futura inválida (RN-02)',
            };
          }
          await client.query(
            'UPDATE activities SET date = $1 WHERE id = $2',
            [p.changes.date, p.id]
          );
        }
        if (p.changes.specificData !== undefined) {
          await client.query(
            'UPDATE activities SET specific_data = $1 WHERE id = $2',
            [JSON.stringify(p.changes.specificData), p.id]
          );
        }
        break;
      }

      case 'ACTIVITY_DELETE': {
        const actRes = await client.query(
          'SELECT producer_id FROM activities WHERE id = $1',
          [action.payload.id]
        );
        if (!actRes.rowCount || actRes.rowCount === 0) {
          return { id: action.id, ok: false, error: 'Actividad no encontrada' };
        }

        if (user.role === 'productor') {
          const prodCheck = await client.query(
            'SELECT id FROM producers WHERE user_id = $1',
            [user.id]
          );
          if (
            !prodCheck.rowCount ||
            prodCheck.rows[0].id !== actRes.rows[0].producer_id
          ) {
            return {
              id: action.id,
              ok: false,
              error: 'No autorizado para eliminar esta actividad',
            };
          }
        }

        await client.query('DELETE FROM activities WHERE id = $1', [
          action.payload.id,
        ]);
        break;
      }

      case 'PARCEL_CREATE': {
        if (user.role !== 'admin') {
          return {
            id: action.id,
            ok: false,
            error: 'Solo administradores pueden registrar parcelas',
          };
        }
        const p = action.payload;
        if (p.altitudeMsnm < 2000 || p.altitudeMsnm > 3800) {
          return {
            id: action.id,
            ok: false,
            error: 'Altitud fuera de rango para Andarapa (RN-04)',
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
          };
        }
        const { id, changes } = action.payload;
        if (changes.name) {
          await client.query('UPDATE parcels SET name = $1 WHERE id = $2', [
            changes.name,
            id,
          ]);
        }
        if (changes.altitudeMsnm) {
          if (changes.altitudeMsnm < 2000 || changes.altitudeMsnm > 3800) {
            return {
              id: action.id,
              ok: false,
              error: 'Altitud fuera de rango para Andarapa (RN-04)',
            };
          }
          await client.query(
            'UPDATE parcels SET altitude_msnm = $1 WHERE id = $2',
            [changes.altitudeMsnm, id]
          );
        }
        if (changes.status) {
          await client.query('UPDATE parcels SET status = $1 WHERE id = $2', [
            changes.status,
            id,
          ]);
        }
        break;
      }

      case 'LOT_CREATE': {
        if (user.role !== 'admin') {
          return {
            id: action.id,
            ok: false,
            error: 'Solo administradores pueden crear lotes',
          };
        }
        const p = action.payload;
        if (!/^LOTE-[A-Z]{3,4}-\d{3,4}$/.test(p.code)) {
          return {
            id: action.id,
            ok: false,
            error: 'Formato de código de lote inválido (RN-01)',
          };
        }

        // Generar qr_token inmutable si no viene en payload
        const qrToken = crypto.randomUUID();
        await client.query(
          `INSERT INTO lots (id, parcel_id, producer_id, code, variety, rootstock, tree_count, year_planted, area_m2, qr_token, is_public_trace_active, status, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW())`,
          [
            action.id,
            p.parcelId,
            p.producerId,
            p.code,
            p.variety || 'HASS',
            p.rootstock,
            p.treeCount,
            p.yearPlanted,
            p.areaM2,
            qrToken,
            p.isPublicTraceActive ?? true,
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
          };
        }
        const { id, changes } = action.payload;

        // RN-01: Código y qrToken son inmutables
        if (changes.code || changes.qrToken) {
          return {
            id: action.id,
            ok: false,
            error: 'El código de lote y el token QR son inmutables (RN-01)',
          };
        }

        if (changes.status) {
          await client.query('UPDATE lots SET status = $1 WHERE id = $2', [
            changes.status,
            id,
          ]);
        }
        if (changes.treeCount) {
          await client.query('UPDATE lots SET tree_count = $1 WHERE id = $2', [
            changes.treeCount,
            id,
          ]);
        }
        if (changes.isPublicTraceActive !== undefined) {
          await client.query(
            'UPDATE lots SET is_public_trace_active = $1 WHERE id = $2',
            [changes.isPublicTraceActive, id]
          );
        }
        break;
      }

      case 'ASSESSMENT_RECORD': {
        if (user.role !== 'admin') {
          return {
            id: action.id,
            ok: false,
            error: 'Solo administradores pueden registrar evaluaciones de investigación',
          };
        }
        const p = action.payload;
        await client.query(
          `INSERT INTO research_assessments (id, producer_id, instrument_type, phase, responses, total_score, evaluated_at, evaluated_by)
           VALUES ($1, $2, $3, $4, $5, $6, NOW(), $7)`,
          [
            action.id,
            p.producerId,
            p.instrumentType,
            p.phase,
            JSON.stringify(p.responses),
            p.totalScore,
            p.evaluatedBy,
          ]
        );
        break;
      }

      default:
        return {
          id: (action as any).id,
          ok: false,
          error: 'Acción no soportada',
        };
    }

    // 3. Registrar acción en applied_actions para deduplicación idempotente
    await client.query(
      'INSERT INTO applied_actions (id, user_id, action_type, applied_at) VALUES ($1, $2, $3, NOW())',
      [action.id, user.id, action.type]
    );

    return { id: action.id, ok: true };
  } catch (err: any) {
    return { id: action.id, ok: false, error: err.message };
  }
}
