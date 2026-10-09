// packages/contracts/src/sync.ts
// Contratos del Motor de Sincronización Offline-First Radical (Snapshot + Outbox)

import type {
  User,
  Producer,
  Parcel,
  Lot,
  Activity,
  ActivitySpecificData,
  Evidence,
  ResearchAssessment,
} from './domain';
import {
  type ParcelUpdateChanges,
  type LotUpdateChanges,
  type ActivityUpdateChanges,
  getSpecificDataSchema,
  validateNonFutureDate,
} from './validation';
import type { SystemMode } from './system';

export type { ParcelUpdateChanges, LotUpdateChanges } from './validation';

export interface LocalEvidenceInput {
  id: string;
  localUri?: string;
  caption?: string;
  capturedAt?: string;
  mimeType?: 'image/jpeg' | 'image/png';
  sizeBytes?: number;
  base64OrUri?: string; // Retrocompatibilidad
}

export type LotCreatePayload = Omit<
  Lot,
  'id' | 'createdAt' | 'qrToken' | 'producerId' | 'isPublicTraceActive' | 'status'
> & {
  producerId?: string;
  qrToken?: string;
  isPublicTraceActive?: boolean;
  status?: Lot['status'];
};

export type ClientAction =
  | {
      id: string;
      type: 'PRODUCER_CREATE';
      payload: Omit<Producer, 'id' | 'createdAt'> & { password?: string };
    }
  | {
      id: string;
      type: 'PRODUCER_UPDATE';
      payload: { id: string; changes: Partial<Producer> & { password?: string } };
    }
  | {
      id: string;
      type: 'PRODUCER_DELETE';
      payload: { id: string };
    }
  | {
      id: string;
      type: 'USER_CREATE';
      payload: {
        dni: string;
        name: string;
        phone?: string;
        role: 'admin' | 'productor';
        password?: string;
        isActive?: boolean;
        community?: string;
        sector?: string;
        producerId?: string;
      };
    }
  | {
      id: string;
      type: 'USER_UPDATE';
      payload: {
        id: string;
        changes: {
          name?: string;
          phone?: string;
          role?: 'admin' | 'productor';
          password?: string;
          isActive?: boolean;
        };
      };
    }
  | {
      id: string;
      type: 'USER_DELETE';
      payload: { id: string };
    }
  | {
      id: string;
      type: 'PARCEL_CREATE';
      payload: Omit<Parcel, 'id' | 'createdAt' | 'status'> & {
        status?: 'ACTIVA' | 'INACTIVA';
      };
    }
  | {
      id: string;
      type: 'PARCEL_UPDATE';
      payload: { id: string; changes: ParcelUpdateChanges | Partial<Parcel> };
    }
  | {
      id: string;
      type: 'LOT_CREATE';
      payload: LotCreatePayload;
    }
  | {
      id: string;
      type: 'LOT_UPDATE';
      payload: {
        id: string;
        changes:
          | LotUpdateChanges
          | (Partial<Lot> & { code?: string; qrToken?: string });
      };
    }
  | {
      id: string;
      type: 'ACTIVITY_CREATE';
      payload: Omit<
        Activity,
        | 'id'
        | 'createdAt'
        | 'evidenceCount'
        | 'isAudited'
        | 'deletedAt'
        | 'deletedBy'
        | 'deleteReason'
      >;
      localEvidence?: LocalEvidenceInput[];
    }
  | {
      id: string;
      type: 'ACTIVITY_UPDATE';
      payload: { id: string; changes: ActivityUpdateChanges };
    }
  | {
      id: string;
      type: 'ACTIVITY_DELETE';
      payload: { id: string; reason: string };
    }
  | {
      id: string;
      type: 'EVIDENCE_AUDIT';
      payload: { evidenceId: string; approved: boolean; note?: string };
    }
  | {
      id: string;
      type: 'ASSESSMENT_RECORD';
      payload: Omit<ResearchAssessment, 'id' | 'evaluatedAt'>;
    };

export interface ActionResult {
  id: string; // Mismo UUID de la acción
  ok: boolean;
  error?: string;
  /** 'REJECTED' = error de negocio/permiso/validación, no reintentar. 'RETRYABLE' = error transitorio de infraestructura. */
  errorKind?: 'REJECTED' | 'RETRYABLE';
  errorCode?: string; // ej: 'RN-01' | 'RN-02' | 'RN-03' | 'RN-04' | 'FORBIDDEN' | 'NOT_FOUND' | 'DB_ERROR' | 'EDGE_ERROR' | 'VALIDATION_ERROR' | 'DUPLICATE_DNI' | 'UNSUPPORTED_ACTION'
  affectedId?: string;
  temporaryPassword?: string;
}

export interface RejectedAction {
  action: ClientAction;
  error?: string;
  code?: string;
  at: string;
}

export interface SnapshotConfig {
  minAltitudeAndarapa?: number;
  maxAltitudeAndarapa?: number;
  minDryMatterHass: number;    // 21.5%
  publicTraceUrlBase: string; // https://agronex.pe/trace/
  spssExportVersion: string;
  isMaintenanceMode?: boolean;
  maintenanceMessage?: string;
  systemMode?: SystemMode;
}

export interface PresenceInfo {
  userId: string;
  currentLotId?: string;
  lastSeenISO: string;
}

export interface Snapshot {
  serverTimeISO: string;
  todayKey: string; // YYYY-MM-DD en hora de Andarapa (America/Lima)
  me: User;
  users?: User[];
  producers: Producer[];
  parcels: Parcel[];
  lots: Lot[];
  activities: Activity[];
  evidences: Evidence[];
  assessments?: ResearchAssessment[];
  presence?: Record<string, PresenceInfo>;
  config: SnapshotConfig;
}

export interface SyncRequest {
  actions: ClientAction[];
  presence?: {
    currentLotId?: string;
  };
}

export interface SyncResponse {
  ok: boolean;
  serverTimeISO: string;
  results: ActionResult[];
  snapshot: Snapshot;
}

/**
 * Reductor funcional optimista puro: Proyecta la cola 'outbox' sobre el snapshot en memoria (0 ms de latencia).
 * Inmutable: No muta el snapshot original ni el arreglo de outbox.
 */
export function applyOutbox(
  snapshot: Snapshot,
  outbox: ClientAction[],
  user: User
): Snapshot {
  if (!outbox || outbox.length === 0) {
    return snapshot;
  }

  let users: User[] = snapshot.users
    ? [...snapshot.users]
    : [
        snapshot.me,
        ...snapshot.producers.map((p) => ({
          id: p.userId,
          dni: p.dni,
          name: p.fullName,
          phone: p.phone,
          role: 'productor' as const,
          isActive: p.status === 'ACTIVO',
          createdAt: p.createdAt,
        })),
      ];
  let producers = [...snapshot.producers];
  let activities = [...snapshot.activities];
  let parcels = [...snapshot.parcels];
  let lots = [...snapshot.lots];
  let evidences = [...snapshot.evidences];
  let assessments = snapshot.assessments ? [...snapshot.assessments] : [];

  for (const act of outbox) {
    switch (act.type) {
      case 'USER_CREATE': {
        const tempUser: User = {
          id: act.id,
          dni: act.payload.dni,
          name: act.payload.name,
          phone: act.payload.phone,
          role: act.payload.role,
          isActive: act.payload.isActive ?? true,
          createdAt: new Date().toISOString(),
        };
        users = [tempUser, ...users.filter((u) => u.dni !== tempUser.dni && u.id !== tempUser.id)];

        if (act.payload.role === 'productor') {
          const tempProdId = act.payload.producerId || act.id;
          const tempProd: Producer = {
            id: tempProdId,
            userId: act.id,
            dni: act.payload.dni,
            fullName: act.payload.name,
            phone: act.payload.phone || '',
            community: act.payload.community || 'Huancas',
            sector: act.payload.sector || 'Centro',
            totalParcels: 0,
            status: (act.payload.isActive ?? true) ? 'ACTIVO' : 'INACTIVO',
            createdAt: new Date().toISOString(),
          };
          producers = [tempProd, ...producers.filter((p) => p.dni !== tempProd.dni && p.id !== tempProd.id)];
        }
        break;
      }

      case 'USER_UPDATE': {
        const { id, changes } = act.payload;
        users = users.map((u) =>
          u.id === id || u.dni === id ? { ...u, ...changes } : u
        );

        if (snapshot.me && (snapshot.me.id === id || snapshot.me.dni === id)) {
          snapshot = {
            ...snapshot,
            me: { ...snapshot.me, ...changes },
          };
        }

        if (
          changes.name !== undefined ||
          changes.phone !== undefined ||
          changes.isActive !== undefined
        ) {
          producers = producers.map((p) => {
            if (p.userId === id || p.dni === id || p.id === id) {
              return {
                ...p,
                fullName: changes.name ?? p.fullName,
                phone: changes.phone ?? p.phone,
                status:
                  changes.isActive !== undefined
                    ? changes.isActive
                      ? 'ACTIVO'
                      : 'INACTIVO'
                    : p.status,
              };
            }
            return p;
          });
        }
        break;
      }

      case 'USER_DELETE': {
        users = users.filter((u) => u.id !== act.payload.id && u.dni !== act.payload.id);
        producers = producers.filter((p) => p.userId !== act.payload.id && p.dni !== act.payload.id && p.id !== act.payload.id);
        break;
      }

      case 'PRODUCER_CREATE': {
        const existingUser = users.find((u) => u.dni === act.payload.dni || u.id === act.payload.userId);
        const effectiveUserId = existingUser ? existingUser.id : act.payload.userId;

        const tempProducer: Producer = {
          ...act.payload,
          id: act.id,
          userId: effectiveUserId,
          createdAt: new Date().toISOString(),
        };
        producers = [tempProducer, ...producers.filter((p) => p.dni !== tempProducer.dni && p.id !== tempProducer.id)];

        if (!existingUser) {
          const newUser: User = {
            id: effectiveUserId,
            dni: act.payload.dni,
            name: act.payload.fullName,
            phone: act.payload.phone,
            role: 'productor',
            isActive: act.payload.status === 'ACTIVO',
            createdAt: new Date().toISOString(),
          };
          users = [newUser, ...users];
        } else {
          users = users.map((u) =>
            u.id === effectiveUserId || u.dni === act.payload.dni
              ? { ...u, name: act.payload.fullName, phone: act.payload.phone, isActive: act.payload.status === 'ACTIVO' }
              : u
          );
        }
        break;
      }

      case 'PRODUCER_UPDATE': {
        const { id, changes } = act.payload;
        producers = producers.map((p) =>
          p.id === id || p.userId === id || p.dni === id ? { ...p, ...changes } : p
        );

        if (changes.fullName || changes.phone || changes.status) {
          users = users.map((u) => {
            const matches =
              u.id === id ||
              u.dni === id ||
              producers.some(
                (p) =>
                  (p.id === id || p.userId === id || p.dni === id) &&
                  (u.id === p.userId || u.dni === p.dni)
              );
            if (matches) {
              return {
                ...u,
                name: changes.fullName ?? u.name,
                phone: changes.phone ?? u.phone,
                isActive:
                  changes.status !== undefined
                    ? changes.status === 'ACTIVO'
                    : u.isActive,
              };
            }
            return u;
          });
        }
        break;
      }

      case 'PRODUCER_DELETE': {
        const target = producers.find((p) => p.id === act.payload.id);
        producers = producers.filter((p) => p.id !== act.payload.id);
        if (target) {
          users = users.filter((u) => u.id !== target.userId && u.dni !== target.dni);
        }
        break;
      }

      case 'ACTIVITY_CREATE': {
        const tempActivity: Activity = {
          ...act.payload,
          id: act.id, // Se usa temporalmente el id determinista de la acción
          evidenceCount: act.localEvidence ? act.localEvidence.length : 0,
          isAudited: false,
          createdAt: new Date().toISOString(),
        };
        // Se coloca al inicio (orden cronológico descendente)
        activities = [tempActivity, ...activities];

        if (act.localEvidence && act.localEvidence.length > 0) {
          const tempEvidences: Evidence[] = act.localEvidence.map((ev) => ({
            id: ev.id,
            activityId: act.id,
            lotId: act.payload.lotId,
            localUri: ev.localUri || ev.base64OrUri,
            uploadStatus: 'PENDING',
            caption: ev.caption,
            capturedAt: ev.capturedAt || new Date().toISOString(),
          }));
          evidences = [...tempEvidences, ...evidences];
        }
        break;
      }

      case 'ACTIVITY_UPDATE': {
        const target = activities.find((a) => a.id === act.payload.id);
        if (!target || target.deletedAt) break;
        if (user?.role === 'productor' && target.isAudited) break;
        if (act.payload.changes.date !== undefined && !validateNonFutureDate(act.payload.changes.date)) break;
        if (act.payload.changes.specificData !== undefined) {
          const schema = getSpecificDataSchema(target.type);
          if (!schema.safeParse(act.payload.changes.specificData).success) break;
        }
        activities = activities.map((a) => {
          if (a.id !== act.payload.id) return a;
          return {
            ...a,
            description: act.payload.changes.description !== undefined ? act.payload.changes.description : a.description,
            date: act.payload.changes.date !== undefined ? act.payload.changes.date : a.date,
            specificData: act.payload.changes.specificData !== undefined ? (act.payload.changes.specificData as unknown as ActivitySpecificData) : a.specificData,
          };
        });
        break;
      }

      case 'ACTIVITY_DELETE': {
        if (user?.role === 'admin') {
          activities = activities.map((a) =>
            a.id === act.payload.id
              ? {
                  ...a,
                  deletedAt: a.deletedAt || new Date().toISOString(),
                  deletedBy: a.deletedBy || user?.id,
                  deleteReason: act.payload.reason,
                }
              : a
          );
        } else {
          // Para productor en UI optimista se oculta de la lista activa (0 ms latencia visual)
          // Las evidencias nunca se purgan para preservar la trazabilidad agronómica
          activities = activities.filter((a) => a.id !== act.payload.id);
        }
        break;
      }

      case 'PARCEL_CREATE': {
        const tempParcel: Parcel = {
          ...act.payload,
          status: act.payload.status ?? 'ACTIVA',
          id: act.id,
          createdAt: new Date().toISOString(),
        };
        parcels = [...parcels, tempParcel];
        break;
      }

      case 'PARCEL_UPDATE': {
        parcels = parcels.map((p) =>
          p.id === act.payload.id ? { ...p, ...act.payload.changes } : p
        );
        break;
      }

      case 'LOT_CREATE': {
        const targetParcel = parcels.find((p) => p.id === act.payload.parcelId);
        const resolvedProducerId =
          act.payload.producerId || targetParcel?.producerId || '';

        const tempLot: Lot = {
          ...act.payload,
          id: act.id,
          producerId: resolvedProducerId,
          qrToken: act.payload.qrToken || ('temp-qr-' + act.id),
          isPublicTraceActive: act.payload.isPublicTraceActive ?? true,
          status: act.payload.status || 'ACTIVO',
          createdAt: new Date().toISOString(),
        };
        lots = [...lots, tempLot];
        break;
      }

      case 'LOT_UPDATE': {
        lots = lots.map((l) =>
          l.id === act.payload.id ? { ...l, ...act.payload.changes } : l
        );
        break;
      }

      case 'EVIDENCE_AUDIT': {
        // Solo admin audita evidencias; el badge optimista refleja la decision
        // inmediatamente en la consola de auditoria (0 ms de latencia)
        if (user?.role === 'admin') {
          evidences = evidences.map((e) =>
            e.id === act.payload.evidenceId
              ? {
                  ...e,
                  auditStatus: act.payload.approved ? 'APROBADO' : 'RECHAZADO',
                  auditedBy: user?.id,
                  auditedAt: new Date().toISOString(),
                }
              : e
          );
        }
        break;
      }

      case 'ASSESSMENT_RECORD': {
        const tempAssessment: ResearchAssessment = {
          ...act.payload,
          id: act.id,
          evaluatedAt: new Date().toISOString(),
        };
        assessments = [
          ...assessments.filter((a) => a.id !== act.id),
          tempAssessment,
        ];
        break;
      }
    }
  }

  return {
    ...snapshot,
    users,
    producers,
    activities,
    parcels,
    lots,
    evidences,
    assessments: snapshot.assessments ? assessments : undefined,
  };
}
