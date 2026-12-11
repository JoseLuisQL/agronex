// server/src/security/evidenceAccess.ts
// Autorización dinámica de evidencias públicas servidas desde /uploads.

import { withTx } from '../db';

/**
 * Una evidencia de lote solo puede servirse con audiencia pública mientras el lote
 * siga publicado, la labor no esté anulada y la evidencia aprobada siga siendo la
 * canonical registrada en base de datos.
 */
export async function canServePublicLotEvidence(
  lotId: string,
  evidenceId: string,
  canonicalPath: string
): Promise<boolean> {
  try {
    return await withTx(async (client) => {
      const res = await client.query(
        `SELECT e.id
         FROM evidences e
         JOIN activities a ON a.id = e.activity_id
         JOIN lots l ON l.id = e.lot_id
         WHERE e.lot_id = $1::uuid
           AND e.id = $2::uuid
           AND split_part(e.remote_url, '?', 1) = $3
           AND e.upload_status = 'UPLOADED'
           AND e.audit_status = 'APROBADO'
           AND l.is_public_trace_active = TRUE
           AND a.deleted_at IS NULL
         LIMIT 1`,
        [lotId, evidenceId, canonicalPath]
      );
      return Boolean(res.rowCount && res.rowCount > 0);
    });
  } catch {
    // Fail-closed: una base incompleta o indisponible nunca habilita evidencia pública.
    return false;
  }
}
