// packages/contracts/src/sync.ts
// Contratos del Motor de Sincronización Offline-First Radical (Snapshot + Outbox)

import type {
  User,
  Producer,
  Parcel,
  Lot,
  Activity,
  Evidence,
  ResearchAssessment,
} from './domain';

export type ClientAction =
  | {
      id: string;
      type: 'PARCEL_CREATE';
      payload: Omit<Parcel, 'id' | 'createdAt'>;
    }
  | {
      id: string;
      type: 'PARCEL_UPDATE';
      payload: { id: string; changes: Partial<Parcel> };
    }
  | {
      id: string;
      type: 'LOT_CREATE';
      payload: Omit<Lot, 'id' | 'createdAt' | 'qrToken'>;
    }
  | {
      id: string;
      type: 'LOT_UPDATE';
      payload: { id: string; changes: Partial<Lot> };
    }
  | {
      id: string;
      type: 'ACTIVITY_CREATE';
      payload: Omit<Activity, 'id' | 'createdAt' | 'evidenceCount' | 'isAudited'>;
      localEvidence?: { id: string; base64OrUri: string; caption?: string }[];
    }
  | {
      id: string;
      type: 'ACTIVITY_UPDATE';
      payload: { id: string; changes: Partial<Activity> };
    }
  | {
      id: string;
      type: 'ACTIVITY_DELETE';
      payload: { id: string; reason: string };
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
  affectedId?: string;
}

export interface SnapshotConfig {
  minDryMatterHass: number;    // 21.5%
  publicTraceUrlBase: string; // https://agronex.pe/trace/
  spssExportVersion: string;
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

  let activities = [...snapshot.activities];
  let parcels = [...snapshot.parcels];
  let lots = [...snapshot.lots];
  let evidences = [...snapshot.evidences];
  let assessments = snapshot.assessments ? [...snapshot.assessments] : [];

  for (const act of outbox) {
    switch (act.type) {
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
            localUri: ev.base64OrUri,
            caption: ev.caption,
            capturedAt: new Date().toISOString(),
          }));
          evidences = [...tempEvidences, ...evidences];
        }
        break;
      }

      case 'ACTIVITY_UPDATE': {
        activities = activities.map((a) =>
          a.id === act.payload.id ? { ...a, ...act.payload.changes } : a
        );
        break;
      }

      case 'ACTIVITY_DELETE': {
        // En UI optimista se filtra de inmediato
        activities = activities.filter((a) => a.id !== act.payload.id);
        evidences = evidences.filter((e) => e.activityId !== act.payload.id);
        break;
      }

      case 'PARCEL_CREATE': {
        const tempParcel: Parcel = {
          ...act.payload,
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
        const tempLot: Lot = {
          ...act.payload,
          id: act.id,
          qrToken: 'temp-qr-' + act.id,
          isPublicTraceActive: true,
          status: 'ACTIVO',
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
    activities,
    parcels,
    lots,
    evidences,
    assessments: snapshot.assessments ? assessments : undefined,
  };
}
