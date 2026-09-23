// functions/src/AgronexStore.ts
// Durable Object Actor: AgronexStore (Persistencia Transaccional y Serialización en Cloudflare Edge)

import type {
  ClientAction,
  ActionResult,
  Snapshot,
  User,
  Producer,
  Parcel,
  Lot,
  Activity,
  Evidence,
  ResearchAssessment,
} from '../../packages/contracts/src';
import {
  getTodayLimaKey,
  validateNonFutureDate,
  CosechaDataSchema,
} from '../../packages/contracts/src';

export interface IDurableStorage {
  get<T = any>(key: string): Promise<T | undefined>;
  put<T = any>(key: string, value: T): Promise<void>;
  delete(key: string): Promise<boolean>;
  list<T = any>(options?: { prefix?: string }): Promise<Map<string, T>>;
}

export class AgronexStore {
  storage: IDurableStorage;
  env: any;

  constructor(ctx: { storage: IDurableStorage }, env?: any) {
    this.storage = ctx.storage;
    this.env = env;
  }

  /**
   * Sincronización transaccional serializada en Edge (Patrón Actor).
   * Cero colisiones de concurrencia: cada llamada se procesa en el orden de llegada.
   */
  async sync(
    actions: ClientAction[],
    user: User
  ): Promise<{ results: ActionResult[]; snapshot: Snapshot }> {
    const results: ActionResult[] = [];

    for (const act of actions) {
      // 1. Verificación de Idempotencia estricta
      const alreadyApplied = await this.storage.get<boolean>(`applied_${act.id}`);
      if (alreadyApplied) {
        results.push({ id: act.id, ok: true });
        continue;
      }

      // 2. Control RBAC y validación según tipo de acción
      try {
        switch (act.type) {
          case 'ACTIVITY_CREATE': {
            const p = act.payload;
            if (!validateNonFutureDate(p.date)) {
              results.push({
                id: act.id,
                ok: false,
                error: 'Fecha futura no permitida en Andarapa (RN-02)',
              });
              continue;
            }

            if (p.type === 'COSECHA') {
              const chk = CosechaDataSchema.safeParse(p.specificData);
              if (!chk.success) {
                results.push({
                  id: act.id,
                  ok: false,
                  error: chk.error.issues[0]?.message || 'Datos de cosecha inválidos',
                });
                continue;
              }
            }

            const lot = await this.storage.get<Lot>(`lot_${p.lotId}`);
            if (!lot) {
              results.push({ id: act.id, ok: false, error: 'Lote no encontrado' });
              continue;
            }

            if (user.role === 'productor' && lot.producerId !== p.producerId) {
              results.push({
                id: act.id,
                ok: false,
                error: 'No autorizado para registrar labores en este lote',
              });
              continue;
            }

            const newActivity: Activity = {
              id: act.id,
              lotId: p.lotId,
              producerId: lot.producerId,
              type: p.type,
              date: p.date,
              description: p.description,
              specificData: p.specificData,
              evidenceCount: act.localEvidence ? act.localEvidence.length : 0,
              isAudited: false,
              createdAt: new Date().toISOString(),
            };

            await this.storage.put(`activity_${act.id}`, newActivity);

            if (act.localEvidence && act.localEvidence.length > 0) {
              for (const ev of act.localEvidence) {
                const newEv: Evidence = {
                  id: ev.id,
                  activityId: act.id,
                  lotId: p.lotId,
                  remoteUrl: ev.base64OrUri,
                  caption: ev.caption,
                  capturedAt: new Date().toISOString(),
                };
                await this.storage.put(`evidence_${ev.id}`, newEv);
              }
            }
            break;
          }

          case 'ACTIVITY_UPDATE': {
            const actRecord = await this.storage.get<Activity>(`activity_${act.payload.id}`);
            if (!actRecord) {
              results.push({ id: act.id, ok: false, error: 'Actividad no encontrada' });
              continue;
            }
            if (user.role === 'productor') {
              const myProds = await this.storage.list<Producer>({ prefix: 'producer_' });
              const myProd = Array.from(myProds.values()).find((p) => p.userId === user.id);
              if (!myProd || actRecord.producerId !== myProd.id) {
                results.push({ id: act.id, ok: false, error: 'No autorizado' });
                continue;
              }
            }

            const updated = { ...actRecord, ...act.payload.changes };
            await this.storage.put(`activity_${act.payload.id}`, updated);
            break;
          }

          case 'ACTIVITY_DELETE': {
            if (!act.payload.reason || act.payload.reason.trim().length < 5) {
              results.push({ id: act.id, ok: false, error: 'REASON_REQUIRED' });
              continue;
            }

            const actRecord = await this.storage.get<Activity>(`activity_${act.payload.id}`);
            if (!actRecord) {
              results.push({ id: act.id, ok: false, error: 'NOT_FOUND' });
              continue;
            }

            // Idempotencia: si ya está eliminada lógicamente, retornar ok: true
            if (actRecord.deletedAt) {
              results.push({ id: act.id, ok: true });
              continue;
            }

            if (user.role === 'productor') {
              const myProds = await this.storage.list<Producer>({ prefix: 'producer_' });
              const myProd = Array.from(myProds.values()).find((p) => p.userId === user.id);
              if (!myProd || actRecord.producerId !== myProd.id) {
                results.push({ id: act.id, ok: false, error: 'FORBIDDEN' });
                continue;
              }

              // Protección contra borrado de labores auditadas
              if (actRecord.isAudited) {
                results.push({ id: act.id, ok: false, error: 'AUDITED_LOCKED' });
                continue;
              }
            }

            // Eliminación lógica agronómica con trazabilidad
            await this.storage.put(`activity_${act.payload.id}`, {
              ...actRecord,
              deletedAt: new Date().toISOString(),
              deletedBy: user.id,
              deleteReason: act.payload.reason.trim(),
            });
            break;
          }

          case 'PRODUCER_CREATE': {
            if (user.role !== 'admin') {
              results.push({ id: act.id, ok: false, error: 'Solo administradores pueden registrar productores' });
              continue;
            }
            const p = act.payload;
            const newProducer: Producer = {
              ...p,
              id: act.id,
              createdAt: new Date().toISOString(),
            };
            await this.storage.put(`producer_${act.id}`, newProducer);
            break;
          }

          case 'PRODUCER_UPDATE': {
            if (user.role !== 'admin') {
              results.push({ id: act.id, ok: false, error: 'Solo administradores pueden modificar productores' });
              continue;
            }
            const existingProd = await this.storage.get<Producer>(`producer_${act.payload.id}`);
            if (!existingProd) {
              results.push({ id: act.id, ok: false, error: 'Productor no encontrado' });
              continue;
            }
            const updated = { ...existingProd, ...act.payload.changes };
            await this.storage.put(`producer_${act.payload.id}`, updated);
            break;
          }

          case 'PRODUCER_DELETE': {
            if (user.role !== 'admin') {
              results.push({ id: act.id, ok: false, error: 'Solo administradores pueden dar de baja a productores' });
              continue;
            }
            const existingProd = await this.storage.get<Producer>(`producer_${act.payload.id}`);
            if (existingProd) {
              await this.storage.put(`producer_${act.payload.id}`, {
                ...existingProd,
                status: 'INACTIVO',
              });
            }
            break;
          }

          case 'USER_CREATE': {
            if (user.role !== 'admin') {
              results.push({ id: act.id, ok: false, error: 'Solo administradores pueden crear usuarios' });
              continue;
            }
            const p = act.payload;
            const newUser: User = {
              id: act.id,
              dni: p.dni,
              name: p.name,
              phone: p.phone,
              role: p.role,
              isActive: p.isActive !== false,
              createdAt: new Date().toISOString(),
            };
            await this.storage.put(`user_${act.id}`, newUser);
            if (p.role === 'productor') {
              const newProd: Producer = {
                id: crypto.randomUUID(),
                userId: act.id,
                dni: p.dni,
                fullName: p.name,
                phone: p.phone || '',
                community: p.community || 'Andarapa Centro',
                sector: p.sector || 'Sector Principal',
                totalParcels: 0,
                status: newUser.isActive ? 'ACTIVO' : 'INACTIVO',
                createdAt: new Date().toISOString(),
              };
              await this.storage.put(`producer_${newProd.id}`, newProd);
            }
            break;
          }

          case 'USER_UPDATE': {
            if (user.role !== 'admin') {
              results.push({ id: act.id, ok: false, error: 'Solo administradores pueden modificar usuarios' });
              continue;
            }
            const existingUser = await this.storage.get<User>(`user_${act.payload.id}`);
            if (existingUser) {
              const updatedUser = { ...existingUser, ...act.payload.changes };
              await this.storage.put(`user_${act.payload.id}`, updatedUser);
            }
            break;
          }

          case 'USER_DELETE': {
            if (user.role !== 'admin') {
              results.push({ id: act.id, ok: false, error: 'Solo administradores pueden dar de baja a usuarios' });
              continue;
            }
            const existingUser = await this.storage.get<User>(`user_${act.payload.id}`);
            if (existingUser) {
              await this.storage.put(`user_${act.payload.id}`, {
                ...existingUser,
                isActive: false,
              });
            }
            break;
          }

          case 'PARCEL_CREATE': {
            if (user.role !== 'admin') {
              results.push({ id: act.id, ok: false, error: 'Solo administradores' });
              continue;
            }
            const p = act.payload;
            if (p.altitudeMsnm < 2000 || p.altitudeMsnm > 3800) {
              results.push({ id: act.id, ok: false, error: 'Altitud fuera de rango (RN-04)' });
              continue;
            }
            const newParcel: Parcel = {
              ...p,
              id: act.id,
              status: p.status || 'ACTIVA',
              createdAt: new Date().toISOString(),
            };
            await this.storage.put(`parcel_${act.id}`, newParcel);
            break;
          }

          case 'LOT_CREATE': {
            if (user.role !== 'admin') {
              results.push({ id: act.id, ok: false, error: 'Solo administradores' });
              continue;
            }
            const p = act.payload;
            const newLot: Lot = {
              ...p,
              id: act.id,
              qrToken: crypto.randomUUID(),
              isPublicTraceActive: true,
              status: p.status || 'ACTIVO',
              createdAt: new Date().toISOString(),
            };
            await this.storage.put(`lot_${act.id}`, newLot);
            break;
          }

          case 'LOT_UPDATE': {
            if (user.role !== 'admin') {
              results.push({ id: act.id, ok: false, error: 'Solo administradores' });
              continue;
            }
            if (act.payload.changes.code || act.payload.changes.qrToken) {
              results.push({ id: act.id, ok: false, error: 'Código y QR son inmutables (RN-01)' });
              continue;
            }
            const existingLot = await this.storage.get<Lot>(`lot_${act.payload.id}`);
            if (!existingLot) {
              results.push({ id: act.id, ok: false, error: 'Lote no encontrado' });
              continue;
            }
            await this.storage.put(`lot_${act.payload.id}`, {
              ...existingLot,
              ...act.payload.changes,
            });
            break;
          }

          case 'ASSESSMENT_RECORD': {
            if (user.role !== 'admin') {
              results.push({ id: act.id, ok: false, error: 'Solo administradores' });
              continue;
            }
            const p = act.payload;
            const newAss: ResearchAssessment = {
              ...p,
              id: act.id,
              evaluatedAt: new Date().toISOString(),
            };
            await this.storage.put(`assessment_${act.id}`, newAss);
            break;
          }

          default:
            results.push({ id: (act as any).id, ok: false, error: 'Acción no soportada' });
            continue;
        }

        // Marcar acción como aplicada
        await this.storage.put(`applied_${act.id}`, true);
        results.push({ id: act.id, ok: true });
      } catch (err: any) {
        results.push({ id: act.id, ok: false, error: err.message });
      }
    }

    const snapshot = await this.buildSnapshot(user);
    return { results, snapshot };
  }

  /**
   * Generación de Snapshot canónico en Edge con filtrado por rol RBAC.
   */
  async buildSnapshot(user: User): Promise<Snapshot> {
    const isAdmin = user.role === 'admin';

    const producersMap = await this.storage.list<Producer>({ prefix: 'producer_' });
    const parcelsMap = await this.storage.list<Parcel>({ prefix: 'parcel_' });
    const lotsMap = await this.storage.list<Lot>({ prefix: 'lot_' });
    const actsMap = await this.storage.list<Activity>({ prefix: 'activity_' });
    const evMap = await this.storage.list<Evidence>({ prefix: 'evidence_' });

    let producers = Array.from(producersMap.values());
    let parcels = Array.from(parcelsMap.values());
    let lots = Array.from(lotsMap.values());
    let activities = Array.from(actsMap.values()).sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    let evidences = Array.from(evMap.values());
    let assessments: ResearchAssessment[] | undefined = undefined;
    let users: User[] | undefined = undefined;

    if (isAdmin) {
      const assMap = await this.storage.list<ResearchAssessment>({ prefix: 'assessment_' });
      assessments = Array.from(assMap.values());
      const usersMap = await this.storage.list<User>({ prefix: 'user_' });
      users = Array.from(usersMap.values());
    } else {
      const myProducer = producers.find((p) => p.userId === user.id);
      if (myProducer) {
        producers = [myProducer];
        parcels = parcels.filter((p) => p.producerId === myProducer.id);
        lots = lots.filter((l) => l.producerId === myProducer.id);
        activities = activities.filter((a) => a.producerId === myProducer.id && !a.deletedAt);
        const myActIds = new Set(activities.map((a) => a.id));
        evidences = evidences.filter((e) => myActIds.has(e.activityId));
      } else {
        producers = [];
        parcels = [];
        lots = [];
        activities = [];
        evidences = [];
      }
    }

    return {
      serverTimeISO: new Date().toISOString(),
      todayKey: getTodayLimaKey(),
      me: user,
      producers,
      parcels,
      lots,
      activities,
      evidences,
      assessments,
      users,
      config: {
        minDryMatterHass: 21.5,
        publicTraceUrlBase: 'https://agronex.pe/trace/',
        spssExportVersion: '28.0',
      },
    };
  }

  /**
   * Consulta pública de trazabilidad por QR Token.
   */
  async getTrace(qrToken: string): Promise<any | null> {
    const lotsMap = await this.storage.list<Lot>({ prefix: 'lot_' });
    const lot = Array.from(lotsMap.values()).find(
      (l) => l.qrToken === qrToken && l.isPublicTraceActive
    );
    if (!lot) return null;

    const parcel = await this.storage.get<Parcel>(`parcel_${lot.parcelId}`);
    const producer = await this.storage.get<Producer>(`producer_${lot.producerId}`);

    const actsMap = await this.storage.list<Activity>({ prefix: 'activity_' });
    const activities = Array.from(actsMap.values())
      .filter((a) => a.lotId === lot.id && !a.deletedAt)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const activeActIds = new Set(activities.map((a) => a.id));
    const evMap = await this.storage.list<Evidence>({ prefix: 'evidence_' });
    const evidences = Array.from(evMap.values()).filter(
      (e) => e.lotId === lot.id && activeActIds.has(e.activityId)
    );

    let maxDryMatter: number | null = null;
    let meetsExportStandard = false;

    for (const a of activities) {
      if (a.type === 'COSECHA' && (a.specificData as any)?.dryMatterPercentage) {
        const dm = Number((a.specificData as any).dryMatterPercentage);
        if (maxDryMatter === null || dm > maxDryMatter) maxDryMatter = dm;
        if (dm >= 21.5) meetsExportStandard = true;
      }
    }

    return {
      lot,
      parcel,
      producer: {
        community: producer?.community,
        sector: producer?.sector,
        nameInitials: producer?.fullName
          ? producer.fullName.split(' ').map((w) => w[0]).join('. ') + '.'
          : 'Productor Certificado',
      },
      metrics: {
        maxDryMatterPercentage: maxDryMatter,
        meetsExportStandard,
        sanitarySafe: true,
        totalActivities: activities.length,
        totalEvidences: evidences.length,
      },
      activities,
      evidences,
    };
  }
}
