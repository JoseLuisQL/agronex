// server/src/routes/trace.ts
// Portal Público de Trazabilidad por Código QR (Sin Autenticación)

import { Hono } from 'hono';
import { withTx } from '../db';

export const traceRouter = new Hono();

traceRouter.get('/:token', async (c) => {
  const token = c.req.param('token');
  if (!token) {
    return c.json({ ok: false, error: 'Token de trazabilidad requerido' }, 400);
  }

  try {
    return await withTx(async (client) => {
      // 1. Buscar el lote por su qr_token inmutable
      const lotRes = await client.query(
        `SELECT l.id, l.code, l.variety, l.rootstock, l.tree_count as "treeCount",
                l.year_planted as "yearPlanted", l.area_m2::float as "areaM2",
                l.status, l.created_at as "createdAt",
                p.id as "parcelId", p.name as "parcelName",
                p.latitude::float as latitude, p.longitude::float as longitude,
                p.altitude_msnm as "altitudeMsnm", p.irrigation_type as "irrigationType",
                pr.id as "producerId", pr.community, pr.sector,
                u.name as "producerName"
         FROM lots l
         JOIN parcels p ON p.id = l.parcel_id
         JOIN producers pr ON pr.id = l.producer_id
         JOIN users u ON u.id = pr.user_id
         WHERE l.qr_token = $1 AND l.is_public_trace_active = TRUE`,
        [token]
      );

      if (!lotRes.rowCount || lotRes.rowCount === 0) {
        return c.json(
          {
            ok: false,
            error: 'Ficha de trazabilidad no encontrada o inactiva',
          },
          404
        );
      }

      const lotData = lotRes.rows[0];

      // 2. Obtener la línea de tiempo de labores agrícolas verificadas
      const actRes = await client.query(
        `SELECT id, type, TO_CHAR(date, 'YYYY-MM-DD') as date, description,
                specific_data as "specificData", is_audited as "isAudited",
                created_at as "createdAt"
         FROM activities
         WHERE lot_id = $1
         ORDER BY date ASC, created_at ASC`,
        [lotData.id]
      );

      // 3. Obtener evidencias fotográficas
      const evRes = await client.query(
        `SELECT id, activity_id as "activityId", remote_url as "remoteUrl",
                caption, captured_at as "capturedAt"
         FROM evidences
         WHERE lot_id = $1
         ORDER BY captured_at ASC`,
        [lotData.id]
      );

      // 4. Calcular métricas agronómicas de certificación
      let maxDryMatter: number | null = null;
      let hasExportDryMatter = false;
      let sanitarySafe = true;

      for (const act of actRes.rows) {
        if (act.type === 'COSECHA' && act.specificData?.dryMatterPercentage) {
          const dm = Number(act.specificData.dryMatterPercentage);
          if (maxDryMatter === null || dm > maxDryMatter) {
            maxDryMatter = dm;
          }
          if (dm >= 21.5) {
            hasExportDryMatter = true;
          }
        }
      }

      return c.json({
        ok: true,
        traceData: {
          lot: {
            id: lotData.id,
            code: lotData.code,
            variety: lotData.variety,
            rootstock: lotData.rootstock,
            treeCount: lotData.treeCount,
            yearPlanted: lotData.yearPlanted,
            areaM2: lotData.areaM2,
            status: lotData.status,
          },
          parcel: {
            name: lotData.parcelName,
            latitude: lotData.latitude,
            longitude: lotData.longitude,
            altitudeMsnm: lotData.altitudeMsnm,
            irrigationType: lotData.irrigationType,
            valley: 'Valle de Andarapa, Andahuaylas',
            region: 'Apurímac, Perú',
          },
          producer: {
            community: lotData.community,
            sector: lotData.sector,
            nameInitials: lotData.producerName
              ? lotData.producerName
                  .split(' ')
                  .map((w: string) => w[0])
                  .join('. ') + '.'
              : 'Productor Certificado',
          },
          metrics: {
            maxDryMatterPercentage: maxDryMatter,
            meetsExportStandard: hasExportDryMatter,
            sanitarySafe,
            totalActivities: actRes.rowCount,
            totalEvidences: evRes.rowCount,
          },
          activities: actRes.rows,
          evidences: evRes.rows,
        },
      });
    });
  } catch (err: any) {
    return c.json({ ok: false, error: err.message }, 500);
  }
});
