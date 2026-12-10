// server/src/routes/export.ts
// Generador de Matrices de Investigación Científica y Sintaxis SPSS (.sps)

import { Hono } from 'hono';
import { withTx } from '../db';
import { authenticateToken } from './auth';
import { buildXlsxFile, type XlsxSheet, computeScheduleDelayDays, getTodayLimaKey } from '../../../packages/contracts/src';

export const exportRouter = new Hono();

export const SPSS_SYNTAX_CONTENT = `* ====================================================================
* SINTAXIS SPSS: PRUEBA T DE STUDENT PARA MUESTRAS EMPAREJADAS
* PROYECTO AGRONEX - ANDARAPA (N SEGUN MATRIZ EXPORTADA)
* ====================================================================.

VARIABLE LABELS
  ID_PROD 'Identificador del Productor'
  VI_PRE 'Sistema de Información Pretest (Total)'
  VI_POST 'Sistema de Información Posttest (Total)'
  VD_PRE 'Gestión Agrícola Pretest (Total)'
  VD_POST 'Gestión Agrícola Posttest (Total)'
  SUS_SCORE 'Escala de Usabilidad del Sistema (SUS)'.

VALUE LABELS
  VI_PRE VI_POST VD_PRE VD_POST
    1 'Muy Deficiente / Muy Bajo'
    2 'Deficiente / Bajo'
    3 'Regular / Medio'
    4 'Bueno / Alto'
    5 'Excelente / Muy Alto'.

EXECUTE.

* 1. Prueba de Normalidad Shapiro-Wilk para muestras pequeñas.
EXAMINE VARIABLES=VI_PRE VI_POST VD_PRE VD_POST
  /PLOT NPPLOT
  /STATISTICS DESCRIPTIVES.

* 2. Prueba T de Student para Muestras Relacionadas (Paramétrica).
T-TEST PAIRS=VI_PRE VD_PRE WITH VI_POST VD_POST (PAIRED)
  /CRITERIA=CI(.95)
  /MISSING=ANALYSIS.

* 3. Prueba de Rangos con Signos de Wilcoxon (No Paramétrica de Control).
NPAR TESTS
  /WILCOXON=VI_PRE VD_PRE WITH VI_POST VD_POST (PAIRED)
  /MISSING ANALYSIS.
`;

// 1. Descarga del archivo de sintaxis SPSS (.sps)
exportRouter.get('/spss/syntax', async (c) => {
  return c.text(SPSS_SYNTAX_CONTENT, 200, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Disposition': 'attachment; filename="agronex_analisis_spss.sps"',
  });
});

// 2. Descarga de la matriz de datos de investigación en CSV
exportRouter.get('/spss/data', async (c) => {
  const token =
    c.req.header('X-AGRO-Token') ||
    c.req.header('Authorization')?.replace('Bearer ', '') ||
    c.req.query('token');
  const user = await authenticateToken(token);
  if (!user || user.role !== 'admin') {
    return c.json({ ok: false, error: 'Acceso exclusivo para administradores' }, 403);
  }

  return await withTx(async (client) => {
    // Obtener evaluaciones reales persistidas. RN-14: no se imputan respuestas faltantes.
    const assRes = await client.query(`
      SELECT p.id as producer_id, u.dni, u.name,
             ra.instrument_type, ra.phase, ra.total_score, ra.evaluated_at
      FROM producers p
      JOIN users u ON u.id = p.user_id
      LEFT JOIN research_assessments ra ON ra.producer_id = p.id
      ORDER BY p.created_at ASC, ra.evaluated_at ASC NULLS FIRST
    `);

    // Armar matriz pivoteada con celdas vacías cuando el instrumento no fue aplicado
    const matrix: Record<string, { dni: string; name: string; viPre: number | null; viPost: number | null; vdPre: number | null; vdPost: number | null; sus: number | null }> = {};

    for (const row of assRes.rows) {
      if (!matrix[row.producer_id]) {
        matrix[row.producer_id] = {
          dni: row.dni,
          name: row.name,
          viPre: null,
          viPost: null,
          vdPre: null,
          vdPost: null,
          sus: null,
        };
      }
      if (row.instrument_type === 'VI_SISTEMA_QR') {
        if (row.phase === 'PRETEST') matrix[row.producer_id].viPre = Number(row.total_score);
        if (row.phase === 'POSTEST') matrix[row.producer_id].viPost = Number(row.total_score);
      } else if (row.instrument_type === 'VD_GESTION_AGRICOLA') {
        if (row.phase === 'PRETEST') matrix[row.producer_id].vdPre = Number(row.total_score);
        if (row.phase === 'POSTEST') matrix[row.producer_id].vdPost = Number(row.total_score);
      } else if (row.instrument_type === 'SUS_USABILIDAD') {
        matrix[row.producer_id].sus = Number(row.total_score);
      }
    }

    const csvEscape = (value: string) => {
      const safeValue = /^[=+\-@]/.test(value) ? `'${value}` : value;
      return `"${safeValue.replace(/"/g, '""')}"`;
    };
    const csvNumber = (value: number | null) => (value === null ? '' : String(value));

    let csv = 'ID_PROD,DNI,NOMBRE,VI_PRE,VI_POST,VD_PRE,VD_POST,SUS_SCORE\n';
    let idx = 1;
    for (const [, data] of Object.entries(matrix)) {
      csv += `${idx++},${csvEscape(data.dni)},${csvEscape(data.name)},${csvNumber(data.viPre)},${csvNumber(data.viPost)},${csvNumber(data.vdPre)},${csvNumber(data.vdPost)},${csvNumber(data.sus)}\n`;
    }

    return c.text(csv, 200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="agronex_matriz_datos.csv"',
    });
  });
});

// 3. Reporte Excel integral por productor, parcela y lote (multi-hoja .xlsx)
// Hojas: Productores, Parcelas, Lotes, Labores, Programacion, Certificaciones, Compradores, Pretest-Postest
exportRouter.get('/excel/report', async (c) => {
  const token =
    c.req.header('X-AGRO-Token') ||
    c.req.header('Authorization')?.replace('Bearer ', '') ||
    c.req.query('token');
  const user = await authenticateToken(token);
  if (!user || user.role !== 'admin') {
    return c.json({ ok: false, error: 'Acceso exclusivo para administradores' }, 403);
  }

  const filterProducerId = c.req.query('producerId') || null;
  const filterParcelId = c.req.query('parcelId') || null;
  const filterLotId = c.req.query('lotId') || null;

  return await withTx(async (client) => {
    const todayKey = getTodayLimaKey();

    const prodRows = await client.query(`
      SELECT p.id, u.dni, u.name, COALESCE(u.phone, '') as phone, p.community, p.sector, p.status
      FROM producers p
      JOIN users u ON u.id = p.user_id
      ORDER BY u.name ASC
    `);

    const parcelRows = await client.query(`
      SELECT id, producer_id, name, altitude_msnm, total_area_m2::float as total_area_m2,
             irrigation_type, status
      FROM parcels
      ORDER BY name ASC
    `);

    const lotRows = await client.query(`
      SELECT id, parcel_id, producer_id, code, variety, rootstock, tree_count,
             year_planted, area_m2::float as area_m2, status, is_public_trace_active
      FROM lots
      ORDER BY code ASC
    `);

    const actRows = await client.query(`
      SELECT a.id, a.lot_id, a.producer_id, a.type, TO_CHAR(a.date, 'YYYY-MM-DD') as date,
             a.description, a.specific_data, a.is_audited,
             TO_CHAR(a.scheduled_date, 'YYYY-MM-DD') as scheduled_date,
             a.responsible_name, a.repetition_of_activity_id, a.corrects_activity_id, a.correction_reason
      FROM activities a
      WHERE a.deleted_at IS NULL
      ORDER BY a.date DESC
    `).catch(() => ({ rows: [], rowCount: 0 }));

    let scheduleRows: any = { rows: [] };
    try {
      scheduleRows = await client.query(`
        SELECT s.id, s.lot_id, s.producer_id, s.activity_type,
               TO_CHAR(s.planned_date, 'YYYY-MM-DD') as planned_date,
               s.responsible_name, s.status,
               TO_CHAR(s.executed_date, 'YYYY-MM-DD') as executed_date,
               s.cancel_reason
        FROM labor_schedules s
        ORDER BY s.planned_date DESC
      `);
    } catch {
      // Tabla aun no migrada
    }

    let certRows: any = { rows: [] };
    try {
      certRows = await client.query(`
        SELECT producer_id, certification_type, requirement, status,
               TO_CHAR(due_date, 'YYYY-MM-DD') as due_date
        FROM certification_requirements
        ORDER BY producer_id, certification_type
      `);
    } catch {
      // Tabla aun no migrada
    }

    let buyerRows: any = { rows: [] };
    try {
      buyerRows = await client.query(`
        SELECT producer_id, lot_id, company_name, contact_name, phone, email, country, channel,
               origin, status, TO_CHAR(contact_date, 'YYYY-MM-DD') as contact_date, notes
        FROM buyer_contacts
        ORDER BY contact_date DESC
      `);
    } catch {
      // Tabla aun no migrada
    }

    const assRows = await client.query(`
      SELECT p.id as producer_id, ra.instrument_type, ra.phase, ra.total_score, ra.evaluated_at
      FROM producers p
      LEFT JOIN research_assessments ra ON ra.producer_id = p.id
      ORDER BY ra.evaluated_at ASC
    `);

    // Indexadores auxiliares
    const producerById = new Map<string, any>(prodRows.rows.map((p: any) => [p.id, p]));
    const parcelById = new Map<string, any>(parcelRows.rows.map((p: any) => [p.id, p]));
    const lotById = new Map<string, any>(lotRows.rows.map((l: any) => [l.id, l]));

    const selectedLot = filterLotId ? lotById.get(filterLotId) : null;
    const selectedParcel = filterParcelId ? parcelById.get(filterParcelId) : null;
    const scopeValid =
      (!filterLotId || Boolean(selectedLot)) &&
      (!filterParcelId || Boolean(selectedParcel)) &&
      (!filterLotId || !filterParcelId || selectedLot?.parcel_id === filterParcelId) &&
      (!filterLotId || !filterProducerId || selectedLot?.producer_id === filterProducerId) &&
      (!filterParcelId || !filterProducerId || selectedParcel?.producer_id === filterProducerId);
    const scopeProducerId =
      selectedLot?.producer_id || selectedParcel?.producer_id || filterProducerId;
    const scopeParcelId = selectedLot?.parcel_id || filterParcelId;
    const scopeLotId = filterLotId;

    const matchProducerScope = (producerId: string) => {
      if (!scopeValid) return false;
      if (scopeProducerId && producerId !== scopeProducerId) return false;
      return true;
    };

    const matchParcelScope = (producerId: string, parcelId?: string | null) => {
      if (!matchProducerScope(producerId)) return false;
      if (scopeParcelId && parcelId !== scopeParcelId) return false;
      return true;
    };

    const matchLotScope = (producerId: string, parcelId?: string | null, lotId?: string | null) => {
      if (!matchParcelScope(producerId, parcelId)) return false;
      if (scopeLotId && lotId !== scopeLotId) return false;
      return true;
    };

    const matchBuyerScope = (buyer: any) => {
      if (!matchProducerScope(buyer.producer_id)) return false;
      if (!buyer.lot_id) return true;
      const buyerLot = lotById.get(buyer.lot_id);
      if (!buyerLot) return false;
      return matchLotScope(buyer.producer_id, buyerLot.parcel_id, buyerLot.id);
    };

    // Hoja 1: Productores con métricas operativas y de investigación
    const researchPivot = new Map<string, any>();
    for (const row of assRows.rows) {
      if (!researchPivot.has(row.producer_id)) {
        researchPivot.set(row.producer_id, { viPre: null, viPost: null, vdPre: null, vdPost: null, sus: null });
      }
      const entry = researchPivot.get(row.producer_id);
      if (row.instrument_type === 'VI_SISTEMA_QR') {
        if (row.phase === 'PRETEST') entry.viPre = Number(row.total_score);
        if (row.phase === 'POSTEST') entry.viPost = Number(row.total_score);
      } else if (row.instrument_type === 'VD_GESTION_AGRICOLA') {
        if (row.phase === 'PRETEST') entry.vdPre = Number(row.total_score);
        if (row.phase === 'POSTEST') entry.vdPost = Number(row.total_score);
      } else if (row.instrument_type === 'SUS_USABILIDAD') {
        entry.sus = Number(row.total_score);
      }
    }

    const producerSheet: XlsxSheet = {
      name: 'Productores',
      rows: [
        [
          'DNI', 'Productor', 'Comunidad', 'Sector', 'Parcelas', 'Lotes', 'Labores',
          'Kg Cosechados', 'Certif. Cumplidas', 'Certif. Totales', 'Compradores',
          'Oportunidades QR', 'VI Pretest', 'VI Postest', 'VD Pretest', 'VD Postest', 'SUS',
        ],
      ],
    };

    for (const prod of prodRows.rows) {
      if (!matchProducerScope(prod.id)) continue;
      const myParcels = parcelRows.rows.filter(
        (p: any) => p.producer_id === prod.id && matchParcelScope(p.producer_id, p.id)
      );
      const myLots = lotRows.rows.filter(
        (l: any) => l.producer_id === prod.id && matchLotScope(l.producer_id, l.parcel_id, l.id)
      );
      const myLotIds = new Set(myLots.map((l: any) => l.id));
      const myActs = actRows.rows.filter(
        (a: any) => a.producer_id === prod.id && myLotIds.has(a.lot_id)
      );
      const totalKg = myActs
        .filter((a: any) => a.type === 'COSECHA')
        .reduce((acc: number, a: any) => acc + (Number(a.specific_data?.totalKg) || 0), 0);
      const myCerts = certRows.rows.filter((r: any) => r.producer_id === prod.id);
      const certsCompleted = myCerts.filter((r: any) => r.status === 'CUMPLIDO').length;
      const myBuyers = buyerRows.rows.filter((b: any) => b.producer_id === prod.id && matchBuyerScope(b));
      const qrOpportunities = myBuyers.filter(
        (b: any) => b.origin === 'QR_PUBLICO' && ['OPORTUNIDAD', 'NEGOCIACION', 'CERRADO'].includes(b.status)
      ).length;
      const research = researchPivot.get(prod.id) || {};

      producerSheet.rows.push([
        prod.dni,
        prod.name,
        prod.community,
        prod.sector,
        myParcels.length,
        myLots.length,
        myActs.length,
        Math.round(totalKg * 100) / 100,
        certsCompleted,
        myCerts.length,
        myBuyers.length,
        qrOpportunities,
        research.viPre ?? null,
        research.viPost ?? null,
        research.vdPre ?? null,
        research.vdPost ?? null,
        research.sus ?? null,
      ]);
    }

    // Hoja 2: Parcelas
    const parcelSheet: XlsxSheet = {
      name: 'Parcelas',
      rows: [
        ['Parcela', 'Productor', 'Altitud msnm', 'Área m2', 'Riego', 'Lotes', 'Labores', 'Estado'],
      ],
    };
    for (const parcel of parcelRows.rows) {
      const prod = producerById.get(parcel.producer_id);
      if (!matchParcelScope(parcel.producer_id, parcel.id)) continue;
      const lotsInParcel = lotRows.rows.filter(
        (l: any) =>
          l.parcel_id === parcel.id && matchLotScope(l.producer_id, l.parcel_id, l.id)
      );
      const lotIds = new Set(lotsInParcel.map((l: any) => l.id));
      const actsCount = actRows.rows.filter((a: any) => lotIds.has(a.lot_id)).length;
      parcelSheet.rows.push([
        parcel.name,
        prod?.name || '',
        parcel.altitude_msnm,
        parcel.total_area_m2,
        parcel.irrigation_type,
        lotsInParcel.length,
        actsCount,
        parcel.status,
      ]);
    }

    // Hoja 3: Lotes
    const lotSheet: XlsxSheet = {
      name: 'Lotes',
      rows: [
        ['Código', 'Productor', 'Parcela', 'Variedad', 'Portainjerto', 'Árboles',
         'Año Plantación', 'Área m2', 'Labores', 'Materia Seca Máx %', 'QR Público', 'Estado'],
      ],
    };
    for (const lot of lotRows.rows) {
      const prod = producerById.get(lot.producer_id);
      const parcel = parcelById.get(lot.parcel_id);
      if (!matchLotScope(lot.producer_id, lot.parcel_id, lot.id)) continue;
      const lotActs = actRows.rows.filter((a: any) => a.lot_id === lot.id);
      let maxDm: number | null = null;
      for (const a of lotActs) {
        if (a.type === 'COSECHA' && a.specific_data?.dryMatterPercentage) {
          const dm = Number(a.specific_data.dryMatterPercentage);
          if (maxDm === null || dm > maxDm) maxDm = dm;
        }
      }
      lotSheet.rows.push([
        lot.code,
        prod?.name || '',
        parcel?.name || '',
        lot.variety,
        lot.rootstock,
        lot.tree_count,
        lot.year_planted,
        lot.area_m2,
        lotActs.length,
        maxDm,
        lot.is_public_trace_active ? 'ACTIVO' : 'INACTIVO',
        lot.status,
      ]);
    }

    // Hoja 4: Labores con control de programación (retrasos, repeticiones, correcciones)
    const laborSheet: XlsxSheet = {
      name: 'Labores',
      rows: [
        ['Fecha', 'Lote', 'Productor', 'Tipo Labor', 'Descripción', 'Responsable',
         'Fecha Programada', 'Días Retraso', 'Es Repetición', 'Es Corrección', 'Motivo Corrección', 'Auditada'],
      ],
    };
    for (const act of actRows.rows) {
      const lot = lotById.get(act.lot_id);
      const prod = producerById.get(act.producer_id);
      if (!matchLotScope(act.producer_id, lot?.parcel_id, act.lot_id)) continue;
      let delayDays: number | null = null;
      if (act.scheduled_date) {
        const diff = Date.parse(act.date) - Date.parse(act.scheduled_date);
        delayDays = Math.max(0, Math.round(diff / 86400000));
      }
      laborSheet.rows.push([
        act.date,
        lot?.code || '',
        prod?.name || '',
        act.type,
        act.description || '',
        act.responsible_name || '',
        act.scheduled_date || null,
        delayDays,
        act.repetition_of_activity_id ? 'SI' : 'NO',
        act.corrects_activity_id ? 'SI' : 'NO',
        act.correction_reason || '',
        act.is_audited ? 'SI' : 'NO',
      ]);
    }

    // Hoja 5: Programación de labores (control de retrasos)
    const scheduleSheet: XlsxSheet = {
      name: 'Programacion',
      rows: [
        ['Fecha Programada', 'Lote', 'Productor', 'Tipo Labor', 'Responsable',
         'Estado', 'Fecha Ejecución', 'Días Retraso', 'Motivo Cancelación'],
      ],
    };
    for (const sch of scheduleRows.rows) {
      const lot = lotById.get(sch.lot_id);
      const prod = producerById.get(sch.producer_id);
      if (!matchLotScope(sch.producer_id, lot?.parcel_id, sch.lot_id)) continue;
      const delayDays = computeScheduleDelayDays(
        {
          plannedDate: sch.planned_date,
          status: sch.status,
          executedDate: sch.executed_date || undefined,
        } as any,
        todayKey
      );
      scheduleSheet.rows.push([
        sch.planned_date,
        lot?.code || '',
        prod?.name || '',
        sch.activity_type,
        sch.responsible_name || '',
        sch.status,
        sch.executed_date || null,
        delayDays,
        sch.cancel_reason || '',
      ]);
    }

    // Hoja 6: Certificaciones de acceso a mercados
    const certSheet: XlsxSheet = {
      name: 'Certificaciones',
      rows: [
        ['Productor', 'Certificación', 'Requisito', 'Estado', 'Fecha Límite'],
      ],
    };
    for (const cert of certRows.rows) {
      const prod = producerById.get(cert.producer_id);
      if (!matchProducerScope(cert.producer_id)) continue;
      certSheet.rows.push([
        prod?.name || '',
        cert.certification_type,
        cert.requirement,
        cert.status,
        cert.due_date || null,
      ]);
    }

    // Hoja 7: Compradores contactados y oportunidades con atribución QR
    const buyerSheet: XlsxSheet = {
      name: 'Compradores',
      rows: [
        ['Fecha Contacto', 'Productor', 'Empresa', 'Contacto', 'País', 'Canal',
         'Origen', 'Atribuible al QR', 'Estado', 'Notas'],
      ],
    };
    for (const buyer of buyerRows.rows) {
      const prod = producerById.get(buyer.producer_id);
      if (!matchBuyerScope(buyer)) continue;
      buyerSheet.rows.push([
        buyer.contact_date,
        prod?.name || '',
        buyer.company_name,
        buyer.contact_name || '',
        buyer.country || '',
        buyer.channel || '',
        buyer.origin,
        buyer.origin === 'QR_PUBLICO' ? 'SI' : 'NO',
        buyer.status,
        buyer.notes || '',
      ]);
    }

    // Hoja 8: Matriz Pretest-Postest de investigación
    const researchSheet: XlsxSheet = {
      name: 'Pretest-Postest',
      rows: [
        ['DNI', 'Productor', 'VI_PRE', 'VI_POST', 'VD_PRE', 'VD_POST', 'SUS_SCORE'],
      ],
    };
    for (const prod of prodRows.rows) {
      if (!matchProducerScope(prod.id)) continue;
      const research = researchPivot.get(prod.id) || {};
      researchSheet.rows.push([
        prod.dni,
        prod.name,
        research.viPre ?? null,
        research.viPost ?? null,
        research.vdPre ?? null,
        research.vdPost ?? null,
        research.sus ?? null,
      ]);
    }

    const xlsxBytes = buildXlsxFile([
      producerSheet,
      parcelSheet,
      lotSheet,
      laborSheet,
      scheduleSheet,
      certSheet,
      buyerSheet,
      researchSheet,
    ]);

    return new Response(xlsxBytes.buffer as ArrayBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="agronex_reporte_integral.xlsx"',
      },
    });
  });
});
