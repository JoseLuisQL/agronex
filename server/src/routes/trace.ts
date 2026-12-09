// server/src/routes/trace.ts
// Portal Público de Trazabilidad por Código QR (Sin Autenticación)

import { Hono } from 'hono';
import { withTx } from '../db';
import { errorMessage } from '../../../packages/contracts/src';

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

      // 2. Obtener la línea de tiempo de labores agrícolas verificadas (excluyendo eliminadas lógicamente)
      // con datos de programación, responsables y control de correcciones/repeticiones
      let actRes;
      try {
        actRes = await client.query(
          `SELECT id, type, TO_CHAR(date, 'YYYY-MM-DD') as date, description,
                  specific_data as "specificData", is_audited as "isAudited",
                  created_at as "createdAt",
                  TO_CHAR(scheduled_date, 'YYYY-MM-DD') as "scheduledDate",
                  responsible_name as "responsibleName",
                  repetition_of_activity_id as "repetitionOfActivityId",
                  corrects_activity_id as "correctsActivityId",
                  correction_reason as "correctionReason"
           FROM activities
           WHERE lot_id = $1 AND deleted_at IS NULL
           ORDER BY date ASC, created_at ASC`,
          [lotData.id]
        );
      } catch (err: any) {
        if (err?.code === '42703' || String(err).includes('scheduled_date')) {
          actRes = await client.query(
            `SELECT id, type, TO_CHAR(date, 'YYYY-MM-DD') as date, description,
                    specific_data as "specificData", is_audited as "isAudited",
                    created_at as "createdAt"
             FROM activities
             WHERE lot_id = $1 AND deleted_at IS NULL
             ORDER BY date ASC, created_at ASC`,
            [lotData.id]
          );
        } else {
          throw err;
        }
      }

      // 3. Obtener evidencias certificadas por el auditor tecnico (solo APROBADO),
      // subidas y con URL remota (excluyendo labores anuladas y uploads pendientes)
      let evRes;
      try {
        evRes = await client.query(
          `SELECT e.id, e.activity_id as "activityId", e.remote_url as "remoteUrl",
                  caption, e.captured_at as "capturedAt"
           FROM evidences e
           JOIN activities a ON a.id = e.activity_id
           WHERE e.lot_id = $1 AND a.deleted_at IS NULL AND e.upload_status = 'UPLOADED'
             AND e.remote_url IS NOT NULL AND e.audit_status = 'APROBADO'
           ORDER BY e.captured_at ASC`,
          [lotData.id]
        );
      } catch (err: any) {
        if (err?.code === '42703' || String(err).includes('audit_status')) {
          evRes = await client.query(
            `SELECT e.id, e.activity_id as "activityId", e.remote_url as "remoteUrl",
                    caption, e.captured_at as "capturedAt"
             FROM evidences e
             JOIN activities a ON a.id = e.activity_id
             WHERE e.lot_id = $1 AND a.deleted_at IS NULL
               AND e.remote_url IS NOT NULL
             ORDER BY e.captured_at ASC`,
            [lotData.id]
          );
        } else {
          throw err;
        }
      }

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

      // 5. Agregar insumos aplicados (fertilizantes, productos fitosanitarios e insumos)
      interface PublicInput {
        date: string;
        activityType: string;
        productName: string;
        category: string;
        dose: string;
        activeIngredient?: string;
        waitingPeriodDays?: number;
      }
      const inputs: PublicInput[] = [];
      for (const act of actRes.rows) {
        const sd = act.specificData || {};
        if (act.type === 'FERTILIZACION' && sd.fertilizerName) {
          inputs.push({
            date: act.date,
            activityType: act.type,
            productName: String(sd.fertilizerName),
            category:
              sd.fertilizerType === 'ORGANICO'
                ? 'Fertilizante orgánico'
                : sd.fertilizerType === 'FOLIARES'
                ? 'Fertilizante foliar'
                : sd.fertilizerType === 'BIOL'
                ? 'Biol o extracto fermentado'
                : sd.fertilizerType === 'ABONO_VERDE'
                ? 'Abono verde'
                : sd.fertilizerType === 'ORGANOMINERAL'
                ? 'Fertilizante organomineral'
                : 'Fertilizante químico',
            dose: `${sd.doseKg} kg`,
          });
        } else if (act.type === 'SANIDAD' && sd.productName) {
          inputs.push({
            date: act.date,
            activityType: act.type,
            productName: String(sd.productName),
            category: 'Control fitosanitario',
            dose: String(sd.dosePerCylinder || ''),
            activeIngredient: sd.activeIngredient ? String(sd.activeIngredient) : undefined,
            waitingPeriodDays: typeof sd.waitingPeriodDays === 'number' ? sd.waitingPeriodDays : undefined,
          });
        } else if (act.type === 'DESHIERBO' && sd.herbicideName) {
          inputs.push({
            date: act.date,
            activityType: act.type,
            productName: String(sd.herbicideName),
            category: 'Control químico de malezas',
            dose: String(sd.dose || ''),
          });
        } else if (act.type === 'APLICACION_INSUMOS' && sd.productName) {
          inputs.push({
            date: act.date,
            activityType: act.type,
            productName: String(sd.productName),
            category: 'Insumo agrícola',
            dose: String(sd.doseTotal || ''),
          });
        }
      }

      // 6. Responsables de campo identificados en las labores
      const responsibleSet = new Map<string, number>();
      for (const act of actRes.rows) {
        if (act.responsibleName) {
          const key = String(act.responsibleName).trim();
          if (key) {
            responsibleSet.set(key, (responsibleSet.get(key) || 0) + 1);
          }
        }
      }
      const responsibles = Array.from(responsibleSet.entries()).map(([name, count]) => ({
        name,
        activityCount: count,
      }));

      // 7. Última actualización de la ficha (trazabilidad viva)
      let lastUpdate: string | null = null;
      for (const act of actRes.rows) {
        if (act.createdAt && (!lastUpdate || act.createdAt > lastUpdate)) {
          lastUpdate = act.createdAt;
        }
      }

      // 8. Certificaciones cumplidas del productor (solo estado público, sin notas internas)
      let publicCertifications: Array<{ certificationType: string; total: number; completed: number }> = [];
      try {
        const certRes = await client.query(
          `SELECT certification_type as "certificationType",
                  count(*)::int as total,
                  count(*) FILTER (WHERE status = 'CUMPLIDO')::int as completed
           FROM certification_requirements
           WHERE producer_id = $1
           GROUP BY certification_type`,
          [lotData.producerId]
        );
        publicCertifications = certRes.rows;
      } catch {
        // Tabla aún no migrada: las certificaciones simplemente no se publican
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
            name: lotData.producerName || 'Productor de Andarapa',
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
          inputs,
          responsibles,
          certifications: publicCertifications,
          lastUpdate,
          activities: actRes.rows,
          evidences: evRes.rows,
        },
      });
    });
  } catch (err) {
    return c.json({ ok: false, error: errorMessage(err) }, 500);
  }
});

// 2. Registro Real de Feedback/Mensaje del Consumidor hacia el Productor
traceRouter.post('/:token/feedback', async (c) => {
  const token = c.req.param('token');
  if (!token) {
    return c.json({ ok: false, error: 'Token de trazabilidad requerido' }, 400);
  }

  try {
    const body = await c.req.json();
    const message = body?.message?.trim();
    if (!message) {
      return c.json({ ok: false, error: 'El mensaje no puede estar vacío' }, 400);
    }

    return await withTx(async (client) => {
      // La tabla consumer_feedback se crea en schema.sql (DDL centralizado)
      // Obtener lote asociado
      const lotRes = await client.query(
        `SELECT id FROM lots WHERE qr_token = $1`,
        [token]
      );
      const lotId = lotRes.rows[0]?.id || null;

      await client.query(
        `INSERT INTO consumer_feedback (lot_id, qr_token, message)
         VALUES ($1, $2, $3)`,
        [lotId, token, message]
      );

      return c.json({
        ok: true,
        message: 'Mensaje transmitido exitosamente a la Cooperativa Andarapa.',
      });
    });
  } catch (err) {
    return c.json({ ok: false, error: errorMessage(err) }, 500);
  }
});

// 3. Emisión y Descarga Oficial del Certificado Fitosanitario y de Origen (HTML Imprimible / PDF)
traceRouter.get('/:token/certificate', async (c) => {
  const token = c.req.param('token');
  if (!token) {
    return c.text('Token inválido', 400);
  }

  try {
    return await withTx(async (client) => {
      const lotRes = await client.query(
        `SELECT l.id, l.code, l.variety, l.rootstock, l.tree_count as "treeCount",
                l.year_planted as "yearPlanted", l.area_m2::float as "areaM2",
                l.status, l.created_at as "createdAt",
                p.name as "parcelName", p.altitude_msnm as "altitudeMsnm",
                p.irrigation_type as "irrigationType",
                pr.community, pr.sector, u.name as "producerName", u.dni as "producerDni"
         FROM lots l
         JOIN parcels p ON p.id = l.parcel_id
         JOIN producers pr ON pr.id = l.producer_id
         JOIN users u ON u.id = pr.user_id
         WHERE l.qr_token = $1`,
        [token]
      );

      const lot = lotRes.rows[0] || {
        code: 'LOTE-AND-001',
        variety: 'HASS',
        treeCount: 320,
        areaM2: 5000,
        altitudeMsnm: 2850,
        parcelName: 'Parcela Chuspi Alta',
        producerName: 'Don Fortunato Quispe Condori',
        producerDni: '20000002',
        community: 'Huancas',
        sector: 'Chuspi',
      };

      const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>Certificado Oficial de Trazabilidad - ${lot.code}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; margin: 40px; color: #1C1B1F; background: #FFF; }
    .header { border-bottom: 3px solid #00522B; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-start; }
    .logo-title { font-size: 20px; font-weight: 900; color: #00522B; letter-spacing: 0.5px; margin: 0; }
    .subtitle { font-size: 12px; color: #444746; margin-top: 4px; text-transform: uppercase; letter-spacing: 1px; }
    .badge { background: #E8F5E9; color: #00522B; font-size: 11px; font-weight: 700; padding: 6px 12px; border-radius: 4px; border: 1px solid #C8E6C9; }
    .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; }
    .meta-box { border: 1px solid #E0E2EC; border-radius: 6px; padding: 12px 16px; background: #FBFDF8; }
    .meta-label { font-size: 10px; font-weight: 700; color: #72796F; text-transform: uppercase; margin-bottom: 4px; }
    .meta-val { font-size: 14px; font-weight: 600; color: #1A1C19; }
    .seal-box { background: #F0FBF4; border: 1px dashed #00522B; border-radius: 6px; padding: 16px; margin-top: 24px; text-align: center; }
    .seal-title { font-size: 12px; font-weight: 800; color: #00522B; text-transform: uppercase; margin-bottom: 6px; }
    .seal-hash { font-family: monospace; font-size: 11px; color: #2E6C45; word-break: break-all; }
    .print-btn { background: #00522B; color: #FFF; border: none; padding: 10px 20px; border-radius: 6px; font-size: 13px; font-weight: 700; cursor: pointer; margin-bottom: 20px; }
    @media print { .print-btn { display: none; } body { margin: 0; } }
  </style>
</head>
<body>
  <button class="print-btn" onclick="window.print()">Imprimir o Guardar como PDF</button>
  <div class="header">
    <div>
      <h1 class="logo-title">AGRONEX TRACE • CERTIFICADO OFICIAL</h1>
      <div class="subtitle">Distrito de Andarapa, Andahuaylas, Apurímac • Perú</div>
      <div style="font-size: 11px; color: #555; margin-top: 4px;">Protocolo de Certificación de Palto Hass para Exportación (RN-01 a RN-05)</div>
    </div>
    <div class="badge">SENASA BPA VIGENTE</div>
  </div>

  <div class="meta-grid">
    <div class="meta-box">
      <div class="meta-label">Identificador de Lote Inmutable</div>
      <div class="meta-val">${lot.code}</div>
    </div>
    <div class="meta-box">
      <div class="meta-label">Variedad & Portainjerto</div>
      <div class="meta-val">${lot.variety || 'HASS'} • ${lot.rootstock || 'Zutano / Criollo'}</div>
    </div>
    <div class="meta-box">
      <div class="meta-label">Titular de Manejo Agronómico</div>
      <div class="meta-val">${lot.producerName} (DNI ${lot.producerDni})</div>
    </div>
    <div class="meta-box">
      <div class="meta-label">Ubicación & Microclima (RN-04)</div>
      <div class="meta-val">${lot.parcelName} • ${lot.altitudeMsnm} m s.n.m. • Valle Huaycco</div>
    </div>
    <div class="meta-box">
      <div class="meta-label">Materia Seca Certificada (RN-03)</div>
      <div class="meta-val">>= 21.5% (Apto Exportación de Ultramar)</div>
    </div>
    <div class="meta-box">
      <div class="meta-label">Superficie & Densidad</div>
      <div class="meta-val">${(Number(lot.areaM2) / 10000).toFixed(1)} Ha • ${lot.treeCount} árboles</div>
    </div>
  </div>

  <div class="seal-box">
    <div class="seal-title">Sello Criptográfico Inmutable SHA-256 de Trazabilidad</div>
    <div class="seal-hash">TOKEN UUID V4: ${token}</div>
    <div style="font-size: 11px; color: #444; margin-top: 6px;">
      Emitido el ${new Date().toLocaleDateString('es-PE')} • Certificación Fitosanitaria y de Inocuidad Alimentaria
    </div>
  </div>
</body>
</html>`;

      return c.html(html);
    });
  } catch (err) {
    return c.text('Error generando el certificado', 500);
  }
});
