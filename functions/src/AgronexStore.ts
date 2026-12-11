// functions/src/AgronexStore.ts
// Durable Object Actor: AgronexStore (Persistencia Transaccional y Serialización en Cloudflare Edge)

import bcrypt from 'bcryptjs';
import type {
  ClientAction,
  ActionResult,
  Snapshot,
  User,
  Producer,
  Parcel,
  Lot,
  Activity,
  ActivitySpecificData,
  Evidence,
  ResearchAssessment,
  LaborSchedule,
  CertificationRequirement,
  CertificationEvidenceAttachment,
  BuyerContact,
  PublicTraceActivityDto,
  PublicTraceEvidenceDto,
  PublicTraceLotDto,
  PublicTraceParcelDto,
  PublicTraceProducerDto,
} from '../../packages/contracts/src';
import {
  getTodayLimaKey,
  validateNonFutureDate,
  CosechaDataSchema,
  ParcelUpdateChangesSchema,
  LotUpdateChangesSchema,
  LaborScheduleUpdateChangesSchema,
  CertificationRequirementUpdateChangesSchema,
  BuyerContactUpdateChangesSchema,
  getSpecificDataSchema,
  cosechaRn03Signal,
  asCosechaDataLike,
  binaryMatchesEvidenceMimeType,
  getScheduleReprogramCancelReason,
  buildPublicTraceActivity,
  buildPublicTraceEvidence,
  withoutSupersededActivities,
  signMediaUrl,
  APP_MEDIA_URL_TTL_SECONDS,
  PUBLIC_MEDIA_URL_TTL_SECONDS,
  MIN_MEDIA_SIGNING_SECRET_LENGTH,
  canonicalUploadsPath,
  isLocalUploadsPath,
} from '../../packages/contracts/src';

export interface IDurableStorage {
  get<T = any>(key: string): Promise<T | undefined>;
  put<T = any>(key: string, value: T): Promise<void>;
  delete(key: string): Promise<boolean>;
  list<T = any>(options?: { prefix?: string }): Promise<Map<string, T>>;
}

export interface UserRecord extends User {
  passwordHash?: string;
}

export interface SessionRecord {
  token: string;
  userId: string;
  expiresAt: string;
}

export type LoginResult =
  | {
      ok: true;
      token: string;
      user: User;
      mustChangePassword: boolean;
      snapshot: Snapshot;
    }
  | {
      ok: false;
      error: string;
      status?: number;
    };

const BCRYPT_ROUNDS = 12;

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

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

export async function verifyPassword(plain: string, hash: string | undefined): Promise<boolean> {
  if (!hash || !hash.startsWith('$2')) return false;
  return bcrypt.compare(plain, hash);
}

export function generateTemporaryPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*';
  const randomBytes = new Uint8Array(12);
  crypto.getRandomValues(randomBytes);
  let pwd = '';
  for (let i = 0; i < 12; i++) {
    pwd += chars[randomBytes[i] % chars.length];
  }
  return pwd;
}

// Limitador de tasa de login en Edge (paridad con server/src/auth/rateLimit.ts):
// 5 intentos fallidos por DNI en ventana de 15 minutos => bloqueo de 15 minutos.
// El patron Actor serializa las llamadas, por lo que el mapa en memoria es seguro.
interface EdgeLoginAttemptRecord {
  count: number;
  firstAttemptAt: number;
  blockedUntil?: number;
}

const EDGE_MAX_FAILED_ATTEMPTS = 5;
const EDGE_ATTEMPT_WINDOW_MS = 15 * 60 * 1000;
const EDGE_BLOCK_DURATION_MS = 15 * 60 * 1000;

const edgeLoginAttempts = new Map<string, EdgeLoginAttemptRecord>();

function checkEdgeLoginRateLimit(key: string): { allowed: boolean; retryAfterSeconds?: number } {
  const now = Date.now();
  const record = edgeLoginAttempts.get(key);
  if (!record) return { allowed: true };

  if (record.blockedUntil && record.blockedUntil > now) {
    return { allowed: false, retryAfterSeconds: Math.ceil((record.blockedUntil - now) / 1000) };
  }

  if (now - record.firstAttemptAt > EDGE_ATTEMPT_WINDOW_MS) {
    edgeLoginAttempts.delete(key);
  }
  return { allowed: true };
}

function recordEdgeFailedLogin(key: string): void {
  const now = Date.now();
  const record = edgeLoginAttempts.get(key);
  if (!record || now - record.firstAttemptAt > EDGE_ATTEMPT_WINDOW_MS) {
    edgeLoginAttempts.set(key, { count: 1, firstAttemptAt: now });
    return;
  }
  record.count += 1;
  if (record.count >= EDGE_MAX_FAILED_ATTEMPTS) {
    record.blockedUntil = now + EDGE_BLOCK_DURATION_MS;
  }
}

function resetEdgeLoginAttempts(key: string): void {
  edgeLoginAttempts.delete(key);
}

/** Limpia todos los registros de rate limit (utilizado en pruebas automatizadas). */
export function clearEdgeRateLimits(): void {
  edgeLoginAttempts.clear();
}

/** Ficha de trazabilidad publica servida por el Edge (paridad con el VPS). */
export interface PublicTraceResponse {
  lot: PublicTraceLotDto;
  parcel?: PublicTraceParcelDto;
  producer: PublicTraceProducerDto;
  metrics: {
    maxDryMatterPercentage: number | null;
    meetsExportStandard: boolean;
    totalActivities: number;
    totalEvidences: number;
    totalKg: number;
    cratesCount: number;
  };
  inputs?: Array<{
    date: string;
    activityType: string;
    productName: string;
    category: string;
    dose: string;
    activeIngredient?: string;
    waitingPeriodDays?: number;
  }>;
  certifications?: Array<{ certificationType: string; total: number; completed: number }>;
  lastUpdate?: string | null;
  activities: PublicTraceActivityDto[];
  evidences: PublicTraceEvidenceDto[];
}

/** Interfaz mínima de Cloudflare R2 usada por el actor sin acoplar pruebas al runtime. */
export interface R2BucketLike {
  put(
    key: string,
    value: ArrayBuffer,
    options?: { httpMetadata?: { contentType?: string } }
  ): Promise<unknown>;
  get(key: string): Promise<{ arrayBuffer(): Promise<ArrayBuffer> } | null>;
}

interface StoredFileMetadata {
  key: string;
  mimeType: string;
  sizeBytes: number;
  chunkCount: number;
  backend: 'R2' | 'DURABLE_OBJECT';
  updatedAt: string;
}

export interface StoredFileDownload {
  body: ArrayBuffer;
  mimeType: string;
  sizeBytes: number;
}

const EDGE_FILE_CHUNK_SIZE = 64 * 1024;

function randomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Bindings del Worker que el DO consume directamente (resto ignorado). */
export interface AgronexEnv {
  CORS_ORIGINS?: string;
  ENABLE_DEMO_SEED?: string;
  DEMO_SEED_PASSWORD?: string;
  MEDIA_SIGNING_SECRET?: string;
  EVIDENCE_BUCKET?: R2BucketLike;
}

export class AgronexStore {
  storage: IDurableStorage;
  env?: AgronexEnv;
  private demoSeedInitialized = false;
  private mediaSigningSecretPromise?: Promise<string>;

  constructor(ctx: { storage: IDurableStorage }, env?: AgronexEnv) {
    this.storage = ctx.storage;
    this.env = env;
  }

  /**
   * Secreto HMAC persistente del Durable Object. Se recomienda inyectar
   * MEDIA_SIGNING_SECRET como secreto operativo estable; si se omite, se genera
   * uno aleatorio y se conserva en storage para no romper firmas ya emitidas.
   */
  async getMediaSigningSecret(): Promise<string> {
    const configured = this.env?.MEDIA_SIGNING_SECRET?.trim();
    if (configured) {
      if (configured.length < MIN_MEDIA_SIGNING_SECRET_LENGTH) {
        throw new Error('MEDIA_SIGNING_SECRET debe tener al menos 32 caracteres.');
      }
      return configured;
    }

    if (!this.mediaSigningSecretPromise) {
      this.mediaSigningSecretPromise = (async () => {
        const key = 'system_media_signing_secret_v1';
        let secret = await this.storage.get<string>(key);
        if (!secret) {
          secret = randomHex(32);
          await this.storage.put(key, secret);
        }
        return secret;
      })();
    }

    try {
      return await this.mediaSigningSecretPromise;
    } catch (error) {
      this.mediaSigningSecretPromise = undefined;
      throw error;
    }
  }

  async signLocalMediaUrl(
    url: string | undefined,
    audience: 'app' | 'public'
  ): Promise<string | undefined> {
    return signMediaUrl(url, audience, await this.getMediaSigningSecret(), {
      ttlSeconds:
        audience === 'public' ? PUBLIC_MEDIA_URL_TTL_SECONDS : APP_MEDIA_URL_TTL_SECONDS,
    });
  }

  /**
   * Una evidencia de lote solo puede servirse con audiencia pública mientras el
   * lote siga publicado, la labor no esté anulada y la evidencia aprobada siga canonical.
   */
  async canServePublicLotEvidence(
    lotId: string,
    evidenceId: string,
    canonicalPath: string
  ): Promise<boolean> {
    const evidence = await this.storage.get<Evidence>(`evidence_${evidenceId}`);
    const storedCanonicalUrl = evidence?.remoteUrl
      ? isLocalUploadsPath(evidence.remoteUrl)
        ? canonicalUploadsPath(evidence.remoteUrl)
        : evidence.remoteUrl
      : undefined;
    if (!evidence || evidence.lotId !== lotId || storedCanonicalUrl !== canonicalPath) {
      return false;
    }
    if (evidence.uploadStatus !== 'UPLOADED' || evidence.auditStatus !== 'APROBADO') {
      return false;
    }
    const lot = await this.storage.get<Lot>(`lot_${lotId}`);
    if (!lot?.isPublicTraceActive) {
      return false;
    }
    const activity = await this.storage.get<Activity>(`activity_${evidence.activityId}`);
    return Boolean(activity && !activity.deletedAt);
  }

  /**
   * Inicialización idempotente de usuarios demo con contraseñas hasheadas (bcrypt 12 rondas).
   * Cero credenciales por defecto en el codigo (Norma de Seguridad 8.2): el sembrado
   * demo solo procede cuando el operador habilita explicitamente ENABLE_DEMO_SEED=1
   * y provisiona DEMO_SEED_PASSWORD como secreto del Worker. En produccion los usuarios se provisionan via
   * USER_CREATE/PRODUCER_CREATE desde el canal /api/sync.
   */
  async ensureInitialized(): Promise<void> {
    if (this.env?.ENABLE_DEMO_SEED !== '1' || this.demoSeedInitialized) {
      return;
    }
    const demoPassword = this.env?.DEMO_SEED_PASSWORD;
    if (!demoPassword) {
      throw new Error(
        'DEMO_SEED_PASSWORD es obligatorio cuando ENABLE_DEMO_SEED=1; no existen credenciales demo por defecto.'
      );
    }
    if (demoPassword.length < 8 || demoPassword.trim().length === 0) {
      throw new Error('DEMO_SEED_PASSWORD debe tener al menos 8 caracteres no vacíos.');
    }

    const adminUserId = 'aaaa0000-0000-4000-8000-000000000001';
    const producerUserId = 'bbbb0000-0000-4000-8000-000000000002';
    const existingAdmin = await this.storage.get<UserRecord>(`user_${adminUserId}`);
    const existingProducerUser = await this.storage.get<UserRecord>(`user_${producerUserId}`);

    // ENABLE_DEMO_SEED representa cuentas de evaluación administradas por el operador.
    // Si el secreto provisionado cambia o una instalación heredada conserva un hash antiguo,
    // la inicialización rota ambas cuentas demo al secreto explícito actual.
    if (
      existingAdmin?.role === 'admin' &&
      existingAdmin.isActive &&
      existingProducerUser?.role === 'productor' &&
      existingProducerUser.isActive &&
      (await verifyPassword(demoPassword, existingAdmin.passwordHash))
    ) {
      this.demoSeedInitialized = true;
      return;
    }

    const demoHash = await hashPassword(demoPassword);
    const createdAt = new Date().toISOString();
    const admin: UserRecord = {
      id: adminUserId,
      dni: '10000001',
      name: 'Ing. Administrador Agrícola',
      phone: '987654321',
      role: 'admin',
      isActive: true,
      mustChangePassword: false,
      passwordHash: demoHash,
      createdAt: existingAdmin?.createdAt || createdAt,
    };
    await this.storage.put(`user_${admin.id}`, admin);
    await this.storage.put(`user_by_dni_${admin.dni}`, admin.id);

    const prodUser: UserRecord = {
      id: producerUserId,
      dni: '20000002',
      name: 'Don Fortunato Quispe',
      phone: '984112233',
      role: 'productor',
      isActive: true,
      mustChangePassword: false,
      passwordHash: demoHash,
      createdAt: existingProducerUser?.createdAt || createdAt,
    };
    await this.storage.put(`user_${prodUser.id}`, prodUser);
    await this.storage.put(`user_by_dni_${prodUser.dni}`, prodUser.id);
    this.demoSeedInitialized = true;
  }

  /**
   * Autenticación con DNI y contraseña en Edge. Emite sesión duradera en storage.
   */
  async login(dni: string, password: string): Promise<LoginResult> {
    const rateCheck = checkEdgeLoginRateLimit(dni);
    if (!rateCheck.allowed) {
      const minutes = Math.max(1, Math.ceil((rateCheck.retryAfterSeconds ?? 0) / 60));
      return {
        ok: false,
        error: `Demasiados intentos fallidos de acceso. Reintente en ${minutes} minuto(s).`,
        status: 429,
      };
    }

    await this.ensureInitialized();

    let userId = await this.storage.get<string>(`user_by_dni_${dni}`);
    let userRecord: UserRecord | undefined;

    if (userId) {
      userRecord = await this.storage.get<UserRecord>(`user_${userId}`);
    } else {
      const usersMap = await this.storage.list<UserRecord>({ prefix: 'user_' });
      for (const u of usersMap.values()) {
        if (u && u.dni === dni) {
          userRecord = u;
          userId = u.id;
          await this.storage.put(`user_by_dni_${dni}`, u.id);
          break;
        }
      }
    }

    if (!userRecord || !userRecord.isActive) {
      recordEdgeFailedLogin(dni);
      return { ok: false, error: 'Credenciales incorrectas' };
    }

    const isValid = await verifyPassword(password, userRecord.passwordHash);
    if (!isValid) {
      recordEdgeFailedLogin(dni);
      return { ok: false, error: 'Credenciales incorrectas' };
    }

    resetEdgeLoginAttempts(dni);

    const token = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

    const session: SessionRecord = {
      token,
      userId: userRecord.id,
      expiresAt,
    };
    await this.storage.put(`session_${token}`, session);

    const sanitizedUser: User = {
      id: userRecord.id,
      dni: userRecord.dni,
      name: userRecord.name,
      phone: userRecord.phone,
      role: userRecord.role,
      isActive: userRecord.isActive,
      mustChangePassword: Boolean(userRecord.mustChangePassword),
      createdAt: userRecord.createdAt,
    };

    const snapshot = await this.buildSnapshot(sanitizedUser);

    return {
      ok: true,
      token,
      user: sanitizedUser,
      mustChangePassword: Boolean(userRecord.mustChangePassword),
      snapshot,
    };
  }

  /**
   * Validación del token de sesión contra el estado persistido en el Durable Object.
   */
  async authenticate(token: string | undefined): Promise<User | null> {
    if (!token) return null;
    await this.ensureInitialized();

    const session = await this.storage.get<SessionRecord>(`session_${token}`);
    if (!session) return null;

    if (new Date(session.expiresAt).getTime() <= Date.now()) {
      await this.storage.delete(`session_${token}`);
      return null;
    }

    const userRecord = await this.storage.get<UserRecord>(`user_${session.userId}`);
    if (!userRecord || !userRecord.isActive) {
      return null;
    }

    return {
      id: userRecord.id,
      dni: userRecord.dni,
      name: userRecord.name,
      phone: userRecord.phone,
      role: userRecord.role,
      isActive: userRecord.isActive,
      mustChangePassword: Boolean(userRecord.mustChangePassword),
      createdAt: userRecord.createdAt,
    };
  }

  async authenticateToken(token: string | undefined): Promise<User | null> {
    return this.authenticate(token);
  }

  /**
   * Cierre de sesión e invalidación del token.
   */
  async logout(token: string | undefined): Promise<boolean> {
    if (!token) return false;
    return this.storage.delete(`session_${token}`);
  }

  /**
   * Resuelve el registro de productor asociado al usuario autenticado.
   * Fuente de verdad del RBAC en Edge: la autorizacion nunca debe basarse
   * en el producerId enviado por el cliente.
   */
  async resolveMyProducer(user: User): Promise<Producer | null> {
    const producers = await this.storage.list<Producer>({ prefix: 'producer_' });
    for (const p of producers.values()) {
      if (p && p.userId === user.id) return p;
    }
    return null;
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
      let affectedId: string | undefined = undefined;
      let temporaryPassword: string | undefined = undefined;
      try {
        switch (act.type) {
          case 'ACTIVITY_CREATE': {
            const p = act.payload;
            if (!validateNonFutureDate(p.date)) {
              results.push({
                id: act.id,
                ok: false,
                error: 'Fecha futura no permitida en Andarapa (RN-02)',
                errorKind: 'REJECTED',
                errorCode: 'RN-02',
              });
              continue;
            }

            // Validar specificData según el tipo de labor agronómica (RN-03 y esquemas por labor)
            const specificSchema = getSpecificDataSchema(p.type);
            const specificCheck = specificSchema.safeParse(p.specificData);
            if (!specificCheck.success) {
              const isRn03 =
                cosechaRn03Signal(p.type, p.specificData) ||
                specificCheck.error.issues.some((i) => i.message.includes('RN-03'));
              results.push({
                id: act.id,
                ok: false,
                error: specificCheck.error.issues[0]?.message || 'Datos específicos de la labor inválidos',
                errorKind: 'REJECTED',
                errorCode: isRn03 ? 'RN-03' : 'VALIDATION_ERROR',
              });
              continue;
            }

            const lot = await this.storage.get<Lot>(`lot_${p.lotId}`);
            if (!lot) {
              results.push({
                id: act.id,
                ok: false,
                error: 'Lote no encontrado',
                errorKind: 'REJECTED',
                errorCode: 'NOT_FOUND',
              });
              continue;
            }

            if (user.role === 'productor') {
              // RBAC contra el productor real del usuario autenticado,
              // nunca contra el producerId del payload del cliente
              const myProd = await this.resolveMyProducer(user);
              if (!myProd || lot.producerId !== myProd.id) {
                results.push({
                  id: act.id,
                  ok: false,
                  error: 'No autorizado para registrar labores en este lote',
                  errorKind: 'REJECTED',
                  errorCode: 'FORBIDDEN',
                });
                continue;
              }
            }

            // Resolver la programación vinculada y su fecha planificada original
            let validSchedule: LaborSchedule | undefined = undefined;
            if (p.scheduleId) {
              const sch = await this.storage.get<LaborSchedule>(`schedule_${p.scheduleId}`);
              if (sch) {
                if (sch.lotId !== p.lotId) {
                  results.push({
                    id: act.id,
                    ok: false,
                    error: 'La programación no corresponde al lote de la labor',
                    errorKind: 'REJECTED',
                    errorCode: 'VALIDATION_ERROR',
                  });
                  continue;
                }
                validSchedule = sch;
              }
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
              scheduledDate: p.scheduledDate || validSchedule?.plannedDate,
              responsibleName: p.responsibleName,
              scheduleId: validSchedule?.id,
              repetitionOfActivityId: p.repetitionOfActivityId,
              correctsActivityId: p.correctsActivityId,
              correctionReason: p.correctionReason,
            };

            await this.storage.put(`activity_${act.id}`, newActivity);

            // Marcar la programación vinculada como ejecutada (control de cumplimiento)
            if (validSchedule && validSchedule.status === 'PENDIENTE') {
              await this.storage.put(`schedule_${validSchedule.id}`, {
                ...validSchedule,
                status: 'EJECUTADA',
                executedActivityId: act.id,
                executedDate: p.date,
                updatedAt: new Date().toISOString(),
              });
            }

            if (act.localEvidence && act.localEvidence.length > 0) {
              for (const ev of act.localEvidence) {
                let capturedAtISO = new Date().toISOString();
                if (ev.capturedAt) {
                  const parsedDate = new Date(ev.capturedAt);
                  const isValidDate = !isNaN(parsedDate.getTime());
                  if (isValidDate) {
                    capturedAtISO = parsedDate.toISOString();
                  }
                  // Normalizar a America/Lima igual que el VPS para evitar falsos
                  // rechazos nocturnos cuando UTC ya avanzó al día siguiente.
                  const capturedDateKey = /^\d{4}-\d{2}-\d{2}$/.test(ev.capturedAt)
                    ? ev.capturedAt
                    : isValidDate
                    ? getTodayLimaKey(parsedDate)
                    : ev.capturedAt.slice(0, 10);

                  if (!validateNonFutureDate(capturedDateKey)) {
                    results.push({
                      id: act.id,
                      ok: false,
                      error: 'Fecha de captura de evidencia futura no permitida en Andarapa (RN-02)',
                      errorKind: 'REJECTED',
                      errorCode: 'RN-02',
                    });
                    continue;
                  }
                }

                // Fase A: La evidencia se persiste desacoplada del binario pesado
                const newEv: Evidence = {
                  id: ev.id,
                  activityId: act.id,
                  lotId: p.lotId,
                  remoteUrl: undefined,
                  uploadStatus: 'PENDING',
                  caption: ev.caption,
                  capturedAt: capturedAtISO,
                };
                await this.storage.put(`evidence_${ev.id}`, newEv);
              }
            }
            break;
          }

          case 'ACTIVITY_UPDATE': {
            const actRecord = await this.storage.get<Activity>(`activity_${act.payload.id}`);
            if (!actRecord || actRecord.deletedAt) {
              results.push({
                id: act.id,
                ok: false,
                error: 'Actividad no encontrada',
                errorKind: 'REJECTED',
                errorCode: 'NOT_FOUND',
              });
              continue;
            }
            if (user.role === 'productor') {
              const myProd = await this.resolveMyProducer(user);
              if (!myProd || actRecord.producerId !== myProd.id) {
                results.push({
                  id: act.id,
                  ok: false,
                  error: 'No autorizado',
                  errorKind: 'REJECTED',
                  errorCode: 'FORBIDDEN',
                });
                continue;
              }

              // Protección de labores auditadas por administradores o auditores técnicos
              if (actRecord.isAudited) {
                results.push({
                  id: act.id,
                  ok: false,
                  error: 'No se pueden modificar labores auditadas (AUDITED_LOCKED)',
                  errorKind: 'REJECTED',
                  errorCode: 'AUDITED_LOCKED',
                });
                continue;
              }
            }

            if (act.payload.changes.date !== undefined && !validateNonFutureDate(act.payload.changes.date)) {
              results.push({
                id: act.id,
                ok: false,
                error: 'Fecha futura inválida (RN-02)',
                errorKind: 'REJECTED',
                errorCode: 'RN-02',
              });
              continue;
            }

            if (act.payload.changes.specificData !== undefined) {
              const specificSchema = getSpecificDataSchema(actRecord.type);
              const specificCheck = specificSchema.safeParse(act.payload.changes.specificData);
              if (!specificCheck.success) {
                const isRn03 =
                  cosechaRn03Signal(actRecord.type, act.payload.changes.specificData) ||
                  specificCheck.error.issues.some((i) => i.message.includes('RN-03'));
                results.push({
                  id: act.id,
                  ok: false,
                  error: specificCheck.error.issues[0]?.message || 'Datos específicos de la labor inválidos',
                  errorKind: 'REJECTED',
                  errorCode: isRn03 ? 'RN-03' : 'VALIDATION_ERROR',
                });
                continue;
              }
            }

            const updated: Activity = {
              ...actRecord,
              description: act.payload.changes.description !== undefined ? act.payload.changes.description : actRecord.description,
              date: act.payload.changes.date !== undefined ? act.payload.changes.date : actRecord.date,
              specificData: act.payload.changes.specificData !== undefined ? (act.payload.changes.specificData as unknown as ActivitySpecificData) : actRecord.specificData,
              responsibleName: act.payload.changes.responsibleName !== undefined ? act.payload.changes.responsibleName : actRecord.responsibleName,
            };
            await this.storage.put(`activity_${act.payload.id}`, updated);
            break;
          }

          case 'ACTIVITY_DELETE': {
            if (!act.payload.reason || act.payload.reason.trim().length < 5) {
              results.push({
                id: act.id,
                ok: false,
                error: 'REASON_REQUIRED',
                errorKind: 'REJECTED',
                errorCode: 'REASON_REQUIRED',
              });
              continue;
            }

            const actRecord = await this.storage.get<Activity>(`activity_${act.payload.id}`);
            if (!actRecord) {
              results.push({
                id: act.id,
                ok: false,
                error: 'NOT_FOUND',
                errorKind: 'REJECTED',
                errorCode: 'NOT_FOUND',
              });
              continue;
            }

            // Idempotencia: si ya está eliminada lógicamente, retornar ok: true
            if (actRecord.deletedAt) {
              results.push({ id: act.id, ok: true });
              continue;
            }

            if (user.role === 'productor') {
              const myProd = await this.resolveMyProducer(user);
              if (!myProd || actRecord.producerId !== myProd.id) {
                results.push({
                  id: act.id,
                  ok: false,
                  error: 'FORBIDDEN',
                  errorKind: 'REJECTED',
                  errorCode: 'FORBIDDEN',
                });
                continue;
              }

              // Protección contra borrado de labores auditadas
              if (actRecord.isAudited) {
                results.push({
                  id: act.id,
                  ok: false,
                  error: 'AUDITED_LOCKED',
                  errorKind: 'REJECTED',
                  errorCode: 'AUDITED_LOCKED',
                });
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
              results.push({
                id: act.id,
                ok: false,
                error: 'Solo administradores pueden registrar productores',
                errorKind: 'REJECTED',
                errorCode: 'FORBIDDEN',
              });
              continue;
            }
            const p = act.payload;

            // Asegurar creación o actualización de usuario asociado
            const existingUserId = await this.storage.get<string>(`user_by_dni_${p.dni}`);
            if (existingUserId) {
              const existingUser = await this.storage.get<UserRecord>(`user_${existingUserId}`);
              if (existingUser && existingUser.role !== 'productor') {
                results.push({
                  id: act.id,
                  ok: false,
                  error: 'El DNI pertenece a un usuario con otro rol',
                  errorKind: 'REJECTED',
                  errorCode: 'ROLE_CONFLICT',
                });
                continue;
              }
            }

            const targetUserId = existingUserId || p.userId || crypto.randomUUID();
            const existingUser = await this.storage.get<UserRecord>(`user_${targetUserId}`);

            if (!existingUser) {
              const rawPass = p.password || generateTemporaryPassword();
              const mustChange = !p.password;
              if (!p.password) {
                temporaryPassword = rawPass;
              }
              const hashed = await hashPassword(rawPass);
              const newUserRecord: UserRecord = {
                id: targetUserId,
                dni: p.dni,
                name: p.fullName,
                phone: p.phone,
                role: 'productor',
                isActive: p.status !== 'INACTIVO',
                mustChangePassword: mustChange,
                passwordHash: hashed,
                createdAt: new Date().toISOString(),
              };
              await this.storage.put(`user_${targetUserId}`, newUserRecord);
              await this.storage.put(`user_by_dni_${p.dni}`, targetUserId);
            } else {
              existingUser.name = p.fullName;
              existingUser.phone = p.phone || existingUser.phone;
              existingUser.isActive = p.status !== 'INACTIVO';
              if (p.password) {
                existingUser.passwordHash = await hashPassword(p.password);
                existingUser.mustChangePassword = false;
              }
              await this.storage.put(`user_${targetUserId}`, existingUser);
            }

            const prodsMap = await this.storage.list<Producer>({ prefix: 'producer_' });
            const existingProd = Array.from(prodsMap.values()).find(
              (pr) => pr.userId === targetUserId || pr.dni === p.dni
            );

            if (existingProd) {
              const updatedProd: Producer = {
                ...existingProd,
                community: p.community,
                sector: p.sector,
                status: p.status || 'ACTIVO',
              };
              await this.storage.put(`producer_${existingProd.id}`, updatedProd);
              affectedId = existingProd.id;
            } else {
              const newProducer: Producer = {
                ...p,
                id: act.id,
                userId: targetUserId,
                createdAt: new Date().toISOString(),
              };
              await this.storage.put(`producer_${act.id}`, newProducer);
              affectedId = act.id;
            }
            break;
          }

          case 'PRODUCER_UPDATE': {
            if (user.role !== 'admin') {
              results.push({
                id: act.id,
                ok: false,
                error: 'Solo administradores pueden modificar productores',
                errorKind: 'REJECTED',
                errorCode: 'FORBIDDEN',
              });
              continue;
            }
            const existingProd = await this.storage.get<Producer>(`producer_${act.payload.id}`);
            if (!existingProd) {
              results.push({
                id: act.id,
                ok: false,
                error: 'Productor no encontrado',
                errorKind: 'REJECTED',
                errorCode: 'NOT_FOUND',
              });
              continue;
            }
            const updated = { ...existingProd, ...act.payload.changes };
            await this.storage.put(`producer_${act.payload.id}`, updated);

            if (act.payload.changes.password && existingProd.userId) {
              const u = await this.storage.get<UserRecord>(`user_${existingProd.userId}`);
              if (u) {
                u.passwordHash = await hashPassword(act.payload.changes.password);
                u.mustChangePassword = false;
                await this.storage.put(`user_${existingProd.userId}`, u);
              }
            }
            break;
          }

          case 'PRODUCER_DELETE': {
            if (user.role !== 'admin') {
              results.push({
                id: act.id,
                ok: false,
                error: 'Solo administradores pueden dar de baja a productores',
                errorKind: 'REJECTED',
                errorCode: 'FORBIDDEN',
              });
              continue;
            }
            const existingProd = await this.storage.get<Producer>(`producer_${act.payload.id}`);
            if (!existingProd) {
              results.push({
                id: act.id,
                ok: false,
                error: 'Productor no encontrado',
                errorKind: 'REJECTED',
                errorCode: 'NOT_FOUND',
              });
              continue;
            }
            await this.storage.put(`producer_${act.payload.id}`, {
              ...existingProd,
              status: 'INACTIVO',
            });
            break;
          }

          case 'USER_CREATE': {
            if (user.role !== 'admin') {
              results.push({
                id: act.id,
                ok: false,
                error: 'Solo administradores pueden crear usuarios',
                errorKind: 'REJECTED',
                errorCode: 'FORBIDDEN',
              });
              continue;
            }
            const p = act.payload;
            const existingUserId = await this.storage.get<string>(`user_by_dni_${p.dni}`);
            if (existingUserId) {
              const existingUser = await this.storage.get<UserRecord>(`user_${existingUserId}`);
              if (existingUser && existingUser.role !== p.role) {
                results.push({
                  id: act.id,
                  ok: false,
                  error: `El DNI ya pertenece a un usuario con rol ${existingUser.role}`,
                  errorKind: 'REJECTED',
                  errorCode: 'ROLE_CONFLICT',
                });
                continue;
              }
              // Usuario existe con el mismo rol: idempotencia
              if (p.role === 'productor') {
                const prodsMap = await this.storage.list<Producer>({ prefix: 'producer_' });
                const existingProd = Array.from(prodsMap.values()).find(
                  (pr) => pr.userId === existingUserId || pr.dni === p.dni
                );
                if (existingProd) {
                  affectedId = existingProd.id;
                }
              }
              break;
            }

            const rawPass = p.password || generateTemporaryPassword();
            const mustChange = !p.password;
            if (!p.password) {
              temporaryPassword = rawPass;
            }
            const hashed = await hashPassword(rawPass);

            const newUser: UserRecord = {
              id: act.id,
              dni: p.dni,
              name: p.name,
              phone: p.phone,
              role: p.role,
              isActive: p.isActive !== false,
              mustChangePassword: mustChange,
              passwordHash: hashed,
              createdAt: new Date().toISOString(),
            };
            await this.storage.put(`user_${act.id}`, newUser);
            await this.storage.put(`user_by_dni_${p.dni}`, act.id);

            if (p.role === 'productor') {
              const candidateProducerId = p.producerId || act.id;
              const prodsMap = await this.storage.list<Producer>({ prefix: 'producer_' });
              const existingProd = Array.from(prodsMap.values()).find(
                (pr) => pr.userId === act.id || pr.dni === p.dni
              );

              if (existingProd) {
                affectedId = existingProd.id;
              } else {
                const newProd: Producer = {
                  id: candidateProducerId,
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
                affectedId = candidateProducerId;
              }
            }
            break;
          }

          case 'USER_UPDATE': {
            if (user.role !== 'admin') {
              results.push({
                id: act.id,
                ok: false,
                error: 'Solo administradores pueden modificar usuarios',
                errorKind: 'REJECTED',
                errorCode: 'FORBIDDEN',
              });
              continue;
            }
            const existingUser = await this.storage.get<UserRecord>(`user_${act.payload.id}`);
            if (existingUser) {
              const { password, ...otherChanges } = act.payload.changes;
              const updatedUser: UserRecord = { ...existingUser, ...otherChanges };
              if (password) {
                updatedUser.passwordHash = await hashPassword(password);
                updatedUser.mustChangePassword = false;
              }
              await this.storage.put(`user_${act.payload.id}`, updatedUser);
            }
            break;
          }

          case 'USER_DELETE': {
            if (user.role !== 'admin') {
              results.push({
                id: act.id,
                ok: false,
                error: 'Solo administradores pueden dar de baja a usuarios',
                errorKind: 'REJECTED',
                errorCode: 'FORBIDDEN',
              });
              continue;
            }
            const existingUser = await this.storage.get<UserRecord>(`user_${act.payload.id}`);
            if (!existingUser) {
              results.push({
                id: act.id,
                ok: false,
                error: 'Usuario no encontrado',
                errorKind: 'REJECTED',
                errorCode: 'NOT_FOUND',
              });
              continue;
            }
            await this.storage.put(`user_${act.payload.id}`, {
              ...existingUser,
              isActive: false,
            });
            break;
          }

          case 'PARCEL_CREATE': {
            if (user.role !== 'admin') {
              results.push({
                id: act.id,
                ok: false,
                error: 'Solo administradores pueden crear parcelas',
                errorKind: 'REJECTED',
                errorCode: 'FORBIDDEN',
              });
              continue;
            }
            const p = act.payload;
            if (p.altitudeMsnm < 2000 || p.altitudeMsnm > 3800) {
              results.push({
                id: act.id,
                ok: false,
                error: 'Altitud fuera de rango para Andarapa (RN-04)',
                errorKind: 'REJECTED',
                errorCode: 'RN-04',
              });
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

          case 'PARCEL_UPDATE': {
            if (user.role !== 'admin') {
              results.push({
                id: act.id,
                ok: false,
                error: 'Solo administradores pueden modificar parcelas',
                errorKind: 'REJECTED',
                errorCode: 'FORBIDDEN',
              });
              continue;
            }
            const existingParcel = await this.storage.get<Parcel>(`parcel_${act.payload.id}`);
            if (!existingParcel) {
              results.push({
                id: act.id,
                ok: false,
                error: 'Parcela no encontrada',
                errorKind: 'REJECTED',
                errorCode: 'NOT_FOUND',
              });
              continue;
            }
            if (
              act.payload.changes.altitudeMsnm !== undefined &&
              (act.payload.changes.altitudeMsnm < 2000 || act.payload.changes.altitudeMsnm > 3800)
            ) {
              results.push({
                id: act.id,
                ok: false,
                error: 'Altitud fuera de rango para Andarapa (RN-04)',
                errorKind: 'REJECTED',
                errorCode: 'RN-04',
              });
              continue;
            }
            const parsed = ParcelUpdateChangesSchema.safeParse(act.payload.changes);
            if (!parsed.success) {
              results.push({
                id: act.id,
                ok: false,
                error: parsed.error.issues[0]?.message || 'Datos de parcela inválidos',
                errorKind: 'REJECTED',
                errorCode: 'VALIDATION_ERROR',
              });
              continue;
            }
            await this.storage.put(`parcel_${act.payload.id}`, {
              ...existingParcel,
              ...act.payload.changes,
            });
            break;
          }

          case 'LOT_CREATE': {
            if (user.role !== 'admin') {
              results.push({
                id: act.id,
                ok: false,
                error: 'Solo administradores pueden crear lotes',
                errorKind: 'REJECTED',
                errorCode: 'FORBIDDEN',
              });
              continue;
            }
            const p = act.payload;
            if (!/^LOTE-[A-Z]{3,4}-\d{3,4}$/.test(p.code)) {
              results.push({
                id: act.id,
                ok: false,
                error: 'Formato de código de lote inválido (RN-01)',
                errorKind: 'REJECTED',
                errorCode: 'RN-01',
              });
              continue;
            }

            if (typeof p.treeCount !== 'number' || !Number.isInteger(p.treeCount) || p.treeCount <= 0) {
              results.push({
                id: act.id,
                ok: false,
                error: 'El conteo de árboles debe ser un número entero mayor a 0',
                errorKind: 'REJECTED',
                errorCode: 'VALIDATION_ERROR',
              });
              continue;
            }

            const currentYear = new Date().getFullYear();
            if (typeof p.yearPlanted !== 'number' || !Number.isInteger(p.yearPlanted) || p.yearPlanted < 1950 || p.yearPlanted > currentYear) {
              results.push({
                id: act.id,
                ok: false,
                error: `El año de plantación debe estar entre 1950 y ${currentYear}`,
                errorKind: 'REJECTED',
                errorCode: 'VALIDATION_ERROR',
              });
              continue;
            }

            if (typeof p.areaM2 !== 'number' || p.areaM2 <= 0) {
              results.push({
                id: act.id,
                ok: false,
                error: 'El área del lote debe ser mayor a 0 m²',
                errorKind: 'REJECTED',
                errorCode: 'VALIDATION_ERROR',
              });
              continue;
            }

            // Validar existencia y estado de parcela
            const parcel = await this.storage.get<Parcel>(`parcel_${p.parcelId}`);
            if (!parcel) {
              results.push({
                id: act.id,
                ok: false,
                error: 'Parcela no encontrada',
                errorKind: 'REJECTED',
                errorCode: 'NOT_FOUND',
              });
              continue;
            }

            if (p.producerId && parcel.producerId !== p.producerId) {
              results.push({
                id: act.id,
                ok: false,
                error: 'La parcela no pertenece al productor indicado',
                errorKind: 'REJECTED',
                errorCode: 'INCONSISTENT',
              });
              continue;
            }

            if (parcel.status !== 'ACTIVA') {
              results.push({
                id: act.id,
                ok: false,
                error: 'La parcela no se encuentra activa',
                errorKind: 'REJECTED',
                errorCode: 'INACTIVE_PARCEL',
              });
              continue;
            }

            const producer = await this.storage.get<Producer>(`producer_${parcel.producerId}`);
            if (!producer || producer.status !== 'ACTIVO') {
              results.push({
                id: act.id,
                ok: false,
                error: 'El productor no se encuentra activo',
                errorKind: 'REJECTED',
                errorCode: 'INACTIVE_PRODUCER',
              });
              continue;
            }

            // Validar unicidad de código y QR
            const lotsMap = await this.storage.list<Lot>({ prefix: 'lot_' });
            const existingLots = Array.from(lotsMap.values());
            const duplicateCode = existingLots.some((l) => l.code === p.code);
            if (duplicateCode) {
              results.push({
                id: act.id,
                ok: false,
                error: `Ya existe un lote registrado con el código ${p.code}`,
                errorKind: 'REJECTED',
                errorCode: 'DUPLICATE_CODE',
              });
              continue;
            }

            let effectiveQrToken: string;
            const isUuid = p.qrToken && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(p.qrToken);
            if (isUuid) {
              const duplicateQr = existingLots.some((l) => l.qrToken === p.qrToken);
              if (duplicateQr) {
                results.push({
                  id: act.id,
                  ok: false,
                  error: 'El token QR ya se encuentra asignado a otro lote',
                  errorKind: 'REJECTED',
                  errorCode: 'DUPLICATE_QR',
                });
                continue;
              }
              effectiveQrToken = p.qrToken!;
            } else {
              effectiveQrToken = crypto.randomUUID();
            }

            const newLot: Lot = {
              ...p,
              variety: p.variety || 'HASS',
              id: act.id,
              producerId: parcel.producerId,
              qrToken: effectiveQrToken,
              isPublicTraceActive: p.isPublicTraceActive ?? false,
              status: p.status || 'ACTIVO',
              createdAt: new Date().toISOString(),
            };
            await this.storage.put(`lot_${act.id}`, newLot);
            break;
          }

          case 'LOT_UPDATE': {
            if (user.role !== 'admin') {
              results.push({
                id: act.id,
                ok: false,
                error: 'Solo administradores pueden modificar lotes',
                errorKind: 'REJECTED',
                errorCode: 'FORBIDDEN',
              });
              continue;
            }
            const existingLot = await this.storage.get<Lot>(`lot_${act.payload.id}`);
            if (!existingLot) {
              results.push({
                id: act.id,
                ok: false,
                error: 'Lote no encontrado',
                errorKind: 'REJECTED',
                errorCode: 'NOT_FOUND',
              });
              continue;
            }
            if (
              'code' in act.payload.changes ||
              'qrToken' in act.payload.changes
            ) {
              results.push({
                id: act.id,
                ok: false,
                error: 'El código de lote y el token QR son inmutables (RN-01)',
                errorKind: 'REJECTED',
                errorCode: 'RN-01',
              });
              continue;
            }
            const parsed = LotUpdateChangesSchema.safeParse(act.payload.changes);
            if (!parsed.success) {
              results.push({
                id: act.id,
                ok: false,
                error: parsed.error.issues[0]?.message || 'Datos de lote inválidos',
                errorKind: 'REJECTED',
                errorCode: 'VALIDATION_ERROR',
              });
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
              results.push({
                id: act.id,
                ok: false,
                error: 'Solo administradores pueden registrar evaluaciones',
                errorKind: 'REJECTED',
                errorCode: 'FORBIDDEN',
              });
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

          case 'EVIDENCE_AUDIT': {
            // Auditoria tecnica de evidencias: exclusiva de administradores.
            // Solo evidencias APROBADO se publican en el portal publico.
            if (user.role !== 'admin') {
              results.push({
                id: act.id,
                ok: false,
                error: 'Solo administradores pueden auditar evidencias',
                errorKind: 'REJECTED',
                errorCode: 'FORBIDDEN',
              });
              continue;
            }

            const evidence = await this.storage.get<Evidence>(
              `evidence_${act.payload.evidenceId}`
            );
            if (!evidence) {
              results.push({
                id: act.id,
                ok: false,
                error: 'Evidencia no encontrada',
                errorKind: 'REJECTED',
                errorCode: 'NOT_FOUND',
              });
              continue;
            }

            if (evidence.uploadStatus !== 'UPLOADED') {
              results.push({
                id: act.id,
                ok: false,
                error: 'Solo se auditan evidencias con binario recibido (UPLOADED)',
                errorKind: 'REJECTED',
                errorCode: 'VALIDATION_ERROR',
              });
              continue;
            }

            const evidenceActivity = await this.storage.get<Activity>(
              `activity_${evidence.activityId}`
            );
            if (!evidenceActivity || evidenceActivity.deletedAt) {
              results.push({
                id: act.id,
                ok: false,
                error: 'La labor asociada fue anulada logicamente',
                errorKind: 'REJECTED',
                errorCode: 'NOT_FOUND',
              });
              continue;
            }

            await this.storage.put(`evidence_${act.payload.evidenceId}`, {
              ...evidence,
              auditStatus: act.payload.approved ? 'APROBADO' : 'RECHAZADO',
              auditedBy: user.id,
              auditedAt: new Date().toISOString(),
            });
            break;
          }

          case 'SCHEDULE_CREATE': {
            const p = act.payload;
            const lot = await this.storage.get<Lot>(`lot_${p.lotId}`);
            if (!lot) {
              results.push({
                id: act.id,
                ok: false,
                error: 'Lote no encontrado',
                errorKind: 'REJECTED',
                errorCode: 'NOT_FOUND',
              });
              continue;
            }

            if (user.role === 'productor') {
              const myProd = await this.resolveMyProducer(user);
              if (!myProd || lot.producerId !== myProd.id) {
                results.push({
                  id: act.id,
                  ok: false,
                  error: 'No autorizado para programar labores en este lote',
                  errorKind: 'REJECTED',
                  errorCode: 'FORBIDDEN',
                });
                continue;
              }
            }

            // Si reprograma a una programación anterior retrasada, cancelarla
            if (p.reprogrammedFromId) {
              const original = await this.storage.get<LaborSchedule>(
                `schedule_${p.reprogrammedFromId}`
              );
              if (original && original.status === 'PENDIENTE') {
                await this.storage.put(`schedule_${original.id}`, {
                  ...original,
                  status: 'CANCELADA',
                  cancelReason: getScheduleReprogramCancelReason(original, getTodayLimaKey()),
                  updatedAt: new Date().toISOString(),
                });
              }
            }

            const newSchedule: LaborSchedule = {
              id: act.id,
              lotId: p.lotId,
              producerId: lot.producerId,
              activityType: p.activityType,
              plannedDate: p.plannedDate,
              responsibleName: p.responsibleName,
              notes: p.notes,
              status: 'PENDIENTE',
              repetitionOfScheduleId: p.repetitionOfScheduleId,
              reprogrammedFromId: p.reprogrammedFromId,
              createdBy: user.id,
              createdAt: new Date().toISOString(),
            };
            await this.storage.put(`schedule_${act.id}`, newSchedule);
            break;
          }

          case 'SCHEDULE_UPDATE': {
            const schedule = await this.storage.get<LaborSchedule>(
              `schedule_${act.payload.id}`
            );
            if (!schedule) {
              results.push({
                id: act.id,
                ok: false,
                error: 'Programación no encontrada',
                errorKind: 'REJECTED',
                errorCode: 'NOT_FOUND',
              });
              continue;
            }

            if (user.role === 'productor') {
              const myProd = await this.resolveMyProducer(user);
              if (!myProd || schedule.producerId !== myProd.id) {
                results.push({
                  id: act.id,
                  ok: false,
                  error: 'No autorizado para modificar esta programación',
                  errorKind: 'REJECTED',
                  errorCode: 'FORBIDDEN',
                });
                continue;
              }
            }

            const parsed = LaborScheduleUpdateChangesSchema.safeParse(act.payload.changes);
            if (!parsed.success) {
              results.push({
                id: act.id,
                ok: false,
                error: parsed.error.issues[0]?.message || 'Datos de programación inválidos',
                errorKind: 'REJECTED',
                errorCode: 'VALIDATION_ERROR',
              });
              continue;
            }

            const changes = act.payload.changes;
            if (
              changes.status === 'CANCELADA' &&
              (!changes.cancelReason || changes.cancelReason.trim().length < 5)
            ) {
              results.push({
                id: act.id,
                ok: false,
                error: 'La cancelación requiere un motivo de al menos 5 caracteres',
                errorKind: 'REJECTED',
                errorCode: 'REASON_REQUIRED',
              });
              continue;
            }

            const updatedSchedule: LaborSchedule = {
              ...schedule,
              plannedDate: changes.plannedDate !== undefined ? changes.plannedDate : schedule.plannedDate,
              responsibleName: changes.responsibleName !== undefined ? changes.responsibleName : schedule.responsibleName,
              notes: changes.notes !== undefined ? changes.notes : schedule.notes,
              status: changes.status !== undefined ? changes.status : schedule.status,
              cancelReason: changes.cancelReason !== undefined ? changes.cancelReason : schedule.cancelReason,
              updatedAt: new Date().toISOString(),
            };
            await this.storage.put(`schedule_${schedule.id}`, updatedSchedule);
            break;
          }

          case 'SCHEDULE_DELETE': {
            if (user.role !== 'admin') {
              results.push({
                id: act.id,
                ok: false,
                error: 'Solo administradores pueden eliminar programaciones',
                errorKind: 'REJECTED',
                errorCode: 'FORBIDDEN',
              });
              continue;
            }
            const schedule = await this.storage.get<LaborSchedule>(
              `schedule_${act.payload.id}`
            );
            // Solo programaciones no ejecutadas pueden eliminarse físicamente
            if (schedule && schedule.status !== 'EJECUTADA') {
              await this.storage.delete(`schedule_${act.payload.id}`);
            }
            break;
          }

          case 'CERT_REQUIREMENT_CREATE': {
            const p = act.payload;
            if (user.role === 'productor') {
              const myProd = await this.resolveMyProducer(user);
              if (!myProd || myProd.id !== p.producerId) {
                results.push({
                  id: act.id,
                  ok: false,
                  error: 'No autorizado para evaluar certificaciones de otro productor',
                  errorKind: 'REJECTED',
                  errorCode: 'FORBIDDEN',
                });
                continue;
              }
            } else if (user.role !== 'admin') {
              results.push({
                id: act.id,
                ok: false,
                error: 'Rol no autorizado para evaluar certificaciones',
                errorKind: 'REJECTED',
                errorCode: 'FORBIDDEN',
              });
              continue;
            }
            const producer = await this.storage.get<Producer>(`producer_${p.producerId}`);
            if (!producer) {
              results.push({
                id: act.id,
                ok: false,
                error: 'Productor no encontrado',
                errorKind: 'REJECTED',
                errorCode: 'NOT_FOUND',
              });
              continue;
            }

            if (p.catalogItemId) {
              const existingReqs = await this.storage.list<CertificationRequirement>({
                prefix: 'certreq_',
              });
              const duplicated = Array.from(existingReqs.values()).find(
                (req) =>
                  req.producerId === p.producerId &&
                  req.certificationType === p.certificationType &&
                  (req.certificationProduct || 'PALTA_HASS') === (p.certificationProduct || 'PALTA_HASS') &&
                  req.catalogItemId === p.catalogItemId
              );
              if (duplicated) {
                results.push({ id: act.id, ok: true, affectedId: duplicated.id });
                continue;
              }
            }

            const newReq: CertificationRequirement = {
              id: act.id,
              producerId: p.producerId,
              certificationType: p.certificationType,
              certificationProduct: p.certificationProduct || 'PALTA_HASS',
              institution: p.institution,
              catalogItemId: p.catalogItemId,
              catalogVersion: p.catalogVersion,
              requirementCode: p.requirementCode,
              requirement: p.requirement,
              isMandatory: p.isMandatory ?? true,
              evidenceRequired: p.evidenceRequired ?? false,
              evidenceAttachments: sanitizeCertificationEvidenceAttachments(p.evidenceAttachments),
              status: p.status || 'PENDIENTE',
              notes: p.notes,
              dueDate: p.dueDate,
              completedAt: p.status === 'CUMPLIDO' ? new Date().toISOString() : undefined,
              createdAt: new Date().toISOString(),
            };
            await this.storage.put(`certreq_${act.id}`, newReq);
            break;
          }

          case 'CERT_REQUIREMENT_UPDATE': {
            const req = await this.storage.get<CertificationRequirement>(
              `certreq_${act.payload.id}`
            );
            if (!req) {
              results.push({
                id: act.id,
                ok: false,
                error: 'Requisito de certificación no encontrado',
                errorKind: 'REJECTED',
                errorCode: 'NOT_FOUND',
              });
              continue;
            }
            if (user.role === 'productor') {
              const myProd = await this.resolveMyProducer(user);
              if (!myProd || req.producerId !== myProd.id) {
                results.push({
                  id: act.id,
                  ok: false,
                  error: 'No autorizado para actualizar certificaciones de otro productor',
                  errorKind: 'REJECTED',
                  errorCode: 'FORBIDDEN',
                });
                continue;
              }
            } else if (user.role !== 'admin') {
              results.push({
                id: act.id,
                ok: false,
                error: 'Rol no autorizado para actualizar certificaciones',
                errorKind: 'REJECTED',
                errorCode: 'FORBIDDEN',
              });
              continue;
            }

            const parsed = CertificationRequirementUpdateChangesSchema.safeParse(
              act.payload.changes
            );
            if (!parsed.success) {
              results.push({
                id: act.id,
                ok: false,
                error: parsed.error.issues[0]?.message || 'Datos de requisito inválidos',
                errorKind: 'REJECTED',
                errorCode: 'VALIDATION_ERROR',
              });
              continue;
            }

            const changes = act.payload.changes;
            const updatedReq: CertificationRequirement = {
              ...req,
              certificationProduct:
                changes.certificationProduct !== undefined
                  ? changes.certificationProduct
                  : req.certificationProduct,
              institution: changes.institution !== undefined ? changes.institution : req.institution,
              catalogItemId:
                changes.catalogItemId !== undefined ? changes.catalogItemId : req.catalogItemId,
              catalogVersion:
                changes.catalogVersion !== undefined ? changes.catalogVersion : req.catalogVersion,
              requirementCode:
                changes.requirementCode !== undefined ? changes.requirementCode : req.requirementCode,
              requirement: changes.requirement !== undefined ? changes.requirement : req.requirement,
              isMandatory: changes.isMandatory !== undefined ? changes.isMandatory : req.isMandatory,
              evidenceRequired:
                changes.evidenceRequired !== undefined
                  ? changes.evidenceRequired
                  : req.evidenceRequired,
              evidenceAttachments:
                changes.evidenceAttachments !== undefined
                  ? sanitizeCertificationEvidenceAttachments(changes.evidenceAttachments)
                  : req.evidenceAttachments,
              status: changes.status !== undefined ? changes.status : req.status,
              notes: changes.notes !== undefined ? changes.notes : req.notes,
              dueDate: changes.dueDate !== undefined ? changes.dueDate : req.dueDate,
              completedAt:
                changes.status === 'CUMPLIDO' && !req.completedAt
                  ? new Date().toISOString()
                  : changes.status && changes.status !== 'CUMPLIDO'
                  ? undefined
                  : req.completedAt,
              updatedAt: new Date().toISOString(),
            };
            await this.storage.put(`certreq_${req.id}`, updatedReq);
            break;
          }

          case 'CERT_REQUIREMENT_DELETE': {
            const req = await this.storage.get<CertificationRequirement>(
              `certreq_${act.payload.id}`
            );
            if (!req) {
              results.push({
                id: act.id,
                ok: false,
                error: 'Requisito de certificación no encontrado',
                errorKind: 'REJECTED',
                errorCode: 'NOT_FOUND',
              });
              continue;
            }
            if (user.role === 'productor') {
              const myProd = await this.resolveMyProducer(user);
              if (!myProd || req.producerId !== myProd.id) {
                results.push({
                  id: act.id,
                  ok: false,
                  error: 'No autorizado para eliminar certificaciones de otro productor',
                  errorKind: 'REJECTED',
                  errorCode: 'FORBIDDEN',
                });
                continue;
              }
            } else if (user.role !== 'admin') {
              results.push({
                id: act.id,
                ok: false,
                error: 'Rol no autorizado para eliminar certificaciones',
                errorKind: 'REJECTED',
                errorCode: 'FORBIDDEN',
              });
              continue;
            }
            await this.storage.delete(`certreq_${act.payload.id}`);
            break;
          }

          case 'BUYER_CONTACT_CREATE': {
            const p = act.payload;

            if (user.role === 'productor') {
              const myProd = await this.resolveMyProducer(user);
              if (!myProd || myProd.id !== p.producerId) {
                results.push({
                  id: act.id,
                  ok: false,
                  error: 'No autorizado para registrar compradores de otro productor',
                  errorKind: 'REJECTED',
                  errorCode: 'FORBIDDEN',
                });
                continue;
              }
            }

            const producer = await this.storage.get<Producer>(`producer_${p.producerId}`);
            if (!producer) {
              results.push({
                id: act.id,
                ok: false,
                error: 'Productor no encontrado',
                errorKind: 'REJECTED',
                errorCode: 'NOT_FOUND',
              });
              continue;
            }

            const newContact: BuyerContact = {
              id: act.id,
              producerId: p.producerId,
              lotId: p.lotId,
              companyName: p.companyName,
              contactName: p.contactName,
              phone: p.phone,
              email: p.email,
              country: p.country,
              channel: p.channel,
              origin: p.origin,
              status: p.status || 'CONTACTADO',
              contactDate: p.contactDate,
              notes: p.notes,
              createdAt: new Date().toISOString(),
            };
            await this.storage.put(`buyer_${act.id}`, newContact);
            break;
          }

          case 'BUYER_CONTACT_UPDATE': {
            const contact = await this.storage.get<BuyerContact>(`buyer_${act.payload.id}`);
            if (!contact) {
              results.push({
                id: act.id,
                ok: false,
                error: 'Contacto comprador no encontrado',
                errorKind: 'REJECTED',
                errorCode: 'NOT_FOUND',
              });
              continue;
            }

            if (user.role === 'productor') {
              const myProd = await this.resolveMyProducer(user);
              if (!myProd || contact.producerId !== myProd.id) {
                results.push({
                  id: act.id,
                  ok: false,
                  error: 'No autorizado para modificar este contacto',
                  errorKind: 'REJECTED',
                  errorCode: 'FORBIDDEN',
                });
                continue;
              }
            }

            const parsed = BuyerContactUpdateChangesSchema.safeParse(act.payload.changes);
            if (!parsed.success) {
              results.push({
                id: act.id,
                ok: false,
                error: parsed.error.issues[0]?.message || 'Datos de contacto inválidos',
                errorKind: 'REJECTED',
                errorCode: 'VALIDATION_ERROR',
              });
              continue;
            }

            const changes = act.payload.changes;
            const updatedContact: BuyerContact = {
              ...contact,
              companyName: changes.companyName !== undefined ? changes.companyName : contact.companyName,
              contactName: changes.contactName !== undefined ? changes.contactName : contact.contactName,
              phone: changes.phone !== undefined ? changes.phone : contact.phone,
              email: changes.email !== undefined ? changes.email : contact.email,
              country: changes.country !== undefined ? changes.country : contact.country,
              channel: changes.channel !== undefined ? changes.channel : contact.channel,
              origin: changes.origin !== undefined ? changes.origin : contact.origin,
              status: changes.status !== undefined ? changes.status : contact.status,
              contactDate: changes.contactDate !== undefined ? changes.contactDate : contact.contactDate,
              notes: changes.notes !== undefined ? changes.notes : contact.notes,
              lotId: changes.lotId !== undefined ? changes.lotId : contact.lotId,
              updatedAt: new Date().toISOString(),
            };
            await this.storage.put(`buyer_${contact.id}`, updatedContact);
            break;
          }

          case 'BUYER_CONTACT_DELETE': {
            const contact = await this.storage.get<BuyerContact>(`buyer_${act.payload.id}`);
            if (!contact) {
              break;
            }
            if (user.role === 'productor') {
              const myProd = await this.resolveMyProducer(user);
              if (!myProd || contact.producerId !== myProd.id) {
                results.push({
                  id: act.id,
                  ok: false,
                  error: 'No autorizado para eliminar este contacto',
                  errorKind: 'REJECTED',
                  errorCode: 'FORBIDDEN',
                });
                continue;
              }
            }
            await this.storage.delete(`buyer_${act.payload.id}`);
            break;
          }

          default: {
            // Todos los tipos de la union estan cubiertos: nunca deberia
            // alcanzarse, pero se mantiene como defensa tipada.
            const unknownAct = act as { id: string };
            results.push({
              id: unknownAct.id,
              ok: false,
              error: 'Acción no soportada',
              errorKind: 'REJECTED',
              errorCode: 'UNSUPPORTED_ACTION',
            });
            continue;
          }
        }

        // Marcar acción como aplicada
        await this.storage.put(`applied_${act.id}`, true);
        results.push({
          id: act.id,
          ok: true,
          ...(affectedId ? { affectedId } : {}),
          ...(temporaryPassword ? { temporaryPassword } : {}),
        });
      } catch (err) {
        void err;
        results.push({
          id: act.id,
          ok: false,
          // Sanitizacion de errores (paridad con toSafeMessage del VPS):
          // nunca se propaga el mensaje crudo del runtime al cliente.
          error: 'EDGE_ERROR',
          errorKind: 'RETRYABLE',
          errorCode: 'EDGE_ERROR',
        });
      }
    }

    const snapshot = await this.buildSnapshot(user);
    return { results, snapshot };
  }

  /**
   * Generación de Snapshot canónico en Edge con filtrado por rol RBAC.
   * Garantiza la total confidencialidad de passwordHash.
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

    const schedulesMap = await this.storage.list<LaborSchedule>({ prefix: 'schedule_' });
    const certReqMap = await this.storage.list<CertificationRequirement>({ prefix: 'certreq_' });
    const buyersMap = await this.storage.list<BuyerContact>({ prefix: 'buyer_' });

    let schedules = Array.from(schedulesMap.values()).sort((a, b) =>
      b.plannedDate.localeCompare(a.plannedDate)
    );
    let certificationRequirements = Array.from(certReqMap.values());
    let buyerContacts = Array.from(buyersMap.values()).sort((a, b) =>
      b.contactDate.localeCompare(a.contactDate)
    );

    if (isAdmin) {
      const assMap = await this.storage.list<ResearchAssessment>({ prefix: 'assessment_' });
      assessments = Array.from(assMap.values());
      const usersMap = await this.storage.list<UserRecord>({ prefix: 'user_' });
      users = Array.from(usersMap.values()).map((u) => ({
        id: u.id,
        dni: u.dni,
        name: u.name,
        phone: u.phone,
        role: u.role,
        isActive: u.isActive,
        mustChangePassword: u.mustChangePassword,
        createdAt: u.createdAt,
      }));
    } else {
      const myProducer = producers.find((p) => p.userId === user.id);
      if (myProducer) {
        producers = [myProducer];
        parcels = parcels.filter((p) => p.producerId === myProducer.id);
        lots = lots.filter((l) => l.producerId === myProducer.id);
        activities = activities.filter((a) => a.producerId === myProducer.id && !a.deletedAt);
        const myActIds = new Set(activities.map((a) => a.id));
        evidences = evidences.filter((e) => myActIds.has(e.activityId));
        schedules = schedules.filter((s) => s.producerId === myProducer.id);
        certificationRequirements = certificationRequirements.filter(
          (r) => r.producerId === myProducer.id
        );
        buyerContacts = buyerContacts.filter((b) => b.producerId === myProducer.id);
      } else {
        producers = [];
        parcels = [];
        lots = [];
        activities = [];
        evidences = [];
        schedules = [];
        certificationRequirements = [];
        buyerContacts = [];
      }
    }

    const signedEvidences = await Promise.all(
      evidences.map(async (evidence) => ({
        ...evidence,
        remoteUrl: await this.signLocalMediaUrl(evidence.remoteUrl, 'app'),
      }))
    );
    const signedCertificationRequirements = await Promise.all(
      certificationRequirements.map(async (requirement) => ({
        ...requirement,
        evidenceAttachments: await Promise.all(
          (requirement.evidenceAttachments || []).map(async (attachment) => ({
            ...attachment,
            remoteUrl: await this.signLocalMediaUrl(attachment.remoteUrl, 'app'),
          }))
        ),
      }))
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
        publicTraceUrlBase: 'https://agronex.pe/trace/',
        spssExportVersion: '28.0',
      },
    };
  }

  /**
   * Consulta pública de trazabilidad por QR Token.
   */
  async getTrace(qrToken: string): Promise<PublicTraceResponse | null> {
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
    // Solo exponer evidencias subidas y APROBADAS por auditoria tecnica en la ficha publica
    const evidences = Array.from(evMap.values()).filter(
      (e) =>
        e.lotId === lot.id &&
        activeActIds.has(e.activityId) &&
        e.uploadStatus === 'UPLOADED' &&
        Boolean(e.remoteUrl) &&
        e.auditStatus === 'APROBADO'
    );

    let maxDryMatter: number | null = null;
    let meetsExportStandard = false;
    let totalKg = 0;
    let cratesCount = 0;

    const metricActivities = withoutSupersededActivities(activities);
    for (const a of metricActivities) {
      const cosechaSd = a.type === 'COSECHA'
        ? asCosechaDataLike(a.specificData)
        : null;
      if (cosechaSd) {
        const kg = Number(cosechaSd.totalKg);
        if (Number.isFinite(kg) && kg > 0) totalKg += kg;
        const boxes = Number(cosechaSd.boxCount ?? cosechaSd.cratesCount);
        if (Number.isFinite(boxes) && boxes > 0) cratesCount += boxes;
        if (cosechaSd.dryMatterPercentage !== undefined) {
          const dm = Number(cosechaSd.dryMatterPercentage);
          if (maxDryMatter === null || dm > maxDryMatter) maxDryMatter = dm;
          if (dm >= 21.5) meetsExportStandard = true;
        }
      }
    }

    // Agregar insumos aplicados (paridad con el pasaporte público del VPS)
    const inputs: NonNullable<PublicTraceResponse['inputs']> = [];
    for (const act of activities) {
      const sd = (act.specificData || {}) as unknown as Record<string, unknown>;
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
          waitingPeriodDays:
            typeof sd.waitingPeriodDays === 'number' ? sd.waitingPeriodDays : undefined,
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

    // DTO público explícito: no se exponen responsables ni metadatos internos de corrección.
    const publicActivities = activities.map((act) => buildPublicTraceActivity(act));

    // Última actualización de la ficha
    let lastUpdate: string | null = null;
    for (const act of activities) {
      if (act.createdAt && (!lastUpdate || act.createdAt > lastUpdate)) {
        lastUpdate = act.createdAt;
      }
    }

    // Certificaciones cumplidas del productor (estado público agregado)
    const certReqMap = await this.storage.list<CertificationRequirement>({ prefix: 'certreq_' });
    const certAgg = new Map<string, { certificationType: string; total: number; completed: number }>();
    for (const req of certReqMap.values()) {
      if (req.producerId !== lot.producerId) continue;
      const entry = certAgg.get(req.certificationType) || {
        certificationType: req.certificationType,
        total: 0,
        completed: 0,
      };
      entry.total += 1;
      if (req.status === 'CUMPLIDO') entry.completed += 1;
      certAgg.set(req.certificationType, entry);
    }

    const signedEvidences = await Promise.all(
      evidences.map(async (evidence) => ({
        ...evidence,
        remoteUrl: await this.signLocalMediaUrl(evidence.remoteUrl, 'public'),
      }))
    );

    return {
      lot: {
        code: lot.code,
        qrToken: lot.qrToken,
        variety: lot.variety,
        rootstock: lot.rootstock,
        treeCount: lot.treeCount,
        yearPlanted: lot.yearPlanted,
        areaM2: lot.areaM2,
        status: lot.status,
      },
      parcel: parcel
        ? {
            name: parcel.name,
            latitude: parcel.latitude,
            longitude: parcel.longitude,
            altitudeMsnm: parcel.altitudeMsnm,
            irrigationType: parcel.irrigationType,
            valley: 'Valle de Andarapa, Andahuaylas',
            region: 'Apurímac, Perú',
          }
        : undefined,
      producer: {
        community: producer?.community,
        sector: producer?.sector,
        nameInitials: producer?.fullName
          ? producer.fullName.split(' ').map((w) => w[0]).join('. ') + '.'
          : 'PA',
      },
      metrics: {
        maxDryMatterPercentage: maxDryMatter,
        meetsExportStandard,
        totalActivities: activities.length,
        totalEvidences: evidences.length,
        totalKg: Math.round(totalKg * 100) / 100,
        cratesCount,
      },
      inputs,
      certifications: Array.from(certAgg.values()),
      lastUpdate,
      activities: publicActivities,
      evidences: signedEvidences
        .map((evidence) => buildPublicTraceEvidence(evidence))
        .filter((evidence): evidence is PublicTraceEvidenceDto => evidence !== null),
    };
  }

  /**
   * Persiste un binario en Cloudflare R2 cuando el binding esta disponible.
   * En pruebas o despliegues sin R2 usa fragmentos de 64 KiB en el almacenamiento
   * transaccional del Durable Object, manteniendo paridad funcional del contrato.
   */
  async storeBinaryFile(key: string, mimeType: string, fileBuffer: ArrayBuffer): Promise<void> {
    if (this.env?.EVIDENCE_BUCKET) {
      await this.env.EVIDENCE_BUCKET.put(key, fileBuffer, {
        httpMetadata: { contentType: mimeType },
      });
      await this.storage.put(`filemeta_${key}`, {
        key,
        mimeType,
        sizeBytes: fileBuffer.byteLength,
        chunkCount: 0,
        backend: 'R2',
        updatedAt: new Date().toISOString(),
      } satisfies StoredFileMetadata);
      return;
    }

    const existingChunks = await this.storage.list<ArrayBuffer>({ prefix: `filechunk_${key}_` });
    for (const chunkKey of existingChunks.keys()) {
      await this.storage.delete(chunkKey);
    }

    const chunkCount = Math.max(1, Math.ceil(fileBuffer.byteLength / EDGE_FILE_CHUNK_SIZE));
    for (let index = 0; index < chunkCount; index += 1) {
      const start = index * EDGE_FILE_CHUNK_SIZE;
      const end = Math.min(start + EDGE_FILE_CHUNK_SIZE, fileBuffer.byteLength);
      await this.storage.put(`filechunk_${key}_${index}`, fileBuffer.slice(start, end));
    }

    await this.storage.put(`filemeta_${key}`, {
      key,
      mimeType,
      sizeBytes: fileBuffer.byteLength,
      chunkCount,
      backend: 'DURABLE_OBJECT',
      updatedAt: new Date().toISOString(),
    } satisfies StoredFileMetadata);
  }

  /** Lee un binario previamente persistido en R2 o en fragmentos del actor. */
  async readBinaryFile(key: string): Promise<StoredFileDownload | null> {
    const meta = await this.storage.get<StoredFileMetadata>(`filemeta_${key}`);
    if (!meta) return null;

    if (meta.backend === 'R2') {
      const object = await this.env?.EVIDENCE_BUCKET?.get(key);
      if (!object) return null;
      return {
        body: await object.arrayBuffer(),
        mimeType: meta.mimeType,
        sizeBytes: meta.sizeBytes,
      };
    }

    const merged = new Uint8Array(meta.sizeBytes);
    let offset = 0;
    for (let index = 0; index < meta.chunkCount; index += 1) {
      const chunk = await this.storage.get<ArrayBuffer>(`filechunk_${key}_${index}`);
      if (!chunk) return null;
      merged.set(new Uint8Array(chunk), offset);
      offset += chunk.byteLength;
    }

    if (offset !== meta.sizeBytes) return null;
    return {
      body: merged.buffer,
      mimeType: meta.mimeType,
      sizeBytes: meta.sizeBytes,
    };
  }

  /**
   * Carga binaria idempotente de evidencias del checklist de certificaciones.
   * El objeto actor conserva el estado canonico y la URL remota compatible con VPS.
   */
  async uploadCertificationEvidence(
    requirementId: string,
    attachmentId: string,
    mimeType: string,
    fileBuffer: ArrayBuffer,
    user: User
  ): Promise<{ ok: boolean; remoteUrl?: string; error?: string; errorCode?: string }> {
    const req = await this.storage.get<CertificationRequirement>(`certreq_${requirementId}`);
    if (!req) {
      return { ok: false, error: 'Requisito de certificación no encontrado', errorCode: 'NOT_FOUND' };
    }

    if (user.role === 'productor') {
      const myProducer = await this.resolveMyProducer(user);
      if (!myProducer || req.producerId !== myProducer.id) {
        return {
          ok: false,
          error: 'No autorizado para subir evidencias de esta certificación',
          errorCode: 'FORBIDDEN',
        };
      }
    } else if (user.role !== 'admin') {
      return {
        ok: false,
        error: 'No autorizado para subir evidencias de certificación',
        errorCode: 'FORBIDDEN',
      };
    }

    const attachments = Array.isArray(req.evidenceAttachments) ? req.evidenceAttachments : [];
    const attachment = attachments.find((item) => item.id === attachmentId);
    if (!attachment) {
      return { ok: false, error: 'Adjunto de certificación no encontrado', errorCode: 'NOT_FOUND' };
    }

    if (attachment.uploadStatus === 'UPLOADED' && attachment.remoteUrl) {
      return { ok: true, remoteUrl: await this.signLocalMediaUrl(attachment.remoteUrl, 'app') };
    }

    const normalizedMime = (mimeType || '').split(';')[0].trim().toLowerCase();
    const allowedMimes = [
      'image/jpeg',
      'image/png',
      'image/jpg',
      'image/pjpeg',
      'application/pdf',
      'text/plain',
    ];
    if (!allowedMimes.includes(normalizedMime)) {
      return { ok: false, error: 'Tipo MIME no permitido', errorCode: 'INVALID_MIME' };
    }

    if (fileBuffer.byteLength > 5 * 1024 * 1024) {
      return { ok: false, error: 'Tamaño de archivo excede 5 MB', errorCode: 'FILE_TOO_LARGE' };
    }

    if (!binaryMatchesEvidenceMimeType(normalizedMime, fileBuffer)) {
      return {
        ok: false,
        error: 'El contenido del archivo no coincide con el tipo declarado',
        errorCode: 'INVALID_FILE_SIGNATURE',
      };
    }

    const ext =
      normalizedMime === 'image/png'
        ? '.png'
        : normalizedMime === 'application/pdf'
        ? '.pdf'
        : normalizedMime === 'text/plain'
        ? '.txt'
        : '.jpg';
    const objectKey = `certification/${requirementId}/${attachmentId}${ext}`;
    await this.storeBinaryFile(objectKey, normalizedMime, fileBuffer);

    const remoteUrl = `/uploads/cert-${requirementId}/${attachmentId}${ext}`;
    const updatedAttachments = attachments.map((item) => {
      if (item.id !== attachmentId) return item;
      const { localUri: _localUri, ...canonical } = item;
      return {
        ...canonical,
        remoteUrl,
        uploadStatus: 'UPLOADED' as const,
        uploadedAt: new Date().toISOString(),
      };
    });

    await this.storage.put(`certreq_${requirementId}`, {
      ...req,
      evidenceAttachments: updatedAttachments,
      updatedAt: new Date().toISOString(),
    });
    return { ok: true, remoteUrl: await this.signLocalMediaUrl(remoteUrl, 'app') };
  }

  /**
   * Carga de evidencia binaria en el Edge (Fase B).
   */
  async uploadEvidence(
    evidenceId: string,
    mimeType: string,
    fileBuffer: ArrayBuffer,
    user: User
  ): Promise<{ ok: boolean; remoteUrl?: string; error?: string; errorCode?: string }> {
    const ev = await this.storage.get<Evidence>(`evidence_${evidenceId}`);
    if (!ev) {
      return { ok: false, error: 'Evidencia no encontrada', errorCode: 'NOT_FOUND' };
    }

    if (user.role === 'productor') {
      const myProducer = await this.resolveMyProducer(user);
      const lot = await this.storage.get<Lot>(`lot_${ev.lotId}`);
      const activity = await this.storage.get<Activity>(`activity_${ev.activityId}`);
      const ownsEvidence =
        Boolean(myProducer && lot?.producerId === myProducer.id) ||
        Boolean(myProducer && activity?.producerId === myProducer.id);
      if (!ownsEvidence) {
        return {
          ok: false,
          error: 'No autorizado para subir evidencias en este lote',
          errorCode: 'FORBIDDEN',
        };
      }
    } else if (user.role !== 'admin') {
      return {
        ok: false,
        error: 'No autorizado para subir evidencias en este lote',
        errorCode: 'FORBIDDEN',
      };
    }

    // Idempotencia
    if (ev.uploadStatus === 'UPLOADED' && ev.remoteUrl) {
      return { ok: true, remoteUrl: await this.signLocalMediaUrl(ev.remoteUrl, 'app') };
    }

    const normalizedMime = (mimeType || '').split(';')[0].trim().toLowerCase();
    const allowedMimes = ['image/jpeg', 'image/png', 'image/jpg', 'image/pjpeg'];
    if (!allowedMimes.includes(normalizedMime)) {
      return { ok: false, error: 'Tipo MIME no permitido', errorCode: 'INVALID_MIME' };
    }

    if (fileBuffer.byteLength > 5 * 1024 * 1024) {
      return { ok: false, error: 'Tamaño de archivo excede 5 MB', errorCode: 'FILE_TOO_LARGE' };
    }

    if (!binaryMatchesEvidenceMimeType(normalizedMime, fileBuffer)) {
      return {
        ok: false,
        error: 'El contenido del archivo no coincide con una imagen JPEG o PNG válida',
        errorCode: 'INVALID_FILE_SIGNATURE',
      };
    }

    const ext = normalizedMime === 'image/png' ? '.png' : '.jpg';
    const objectKey = `activities/${ev.lotId}/${evidenceId}${ext}`;
    await this.storeBinaryFile(objectKey, normalizedMime, fileBuffer);

    const remoteUrl = `/uploads/${ev.lotId}/${evidenceId}${ext}`;
    const updatedEv: Evidence = {
      ...ev,
      remoteUrl,
      uploadStatus: 'UPLOADED',
      uploadedAt: new Date().toISOString(),
    };
    await this.storage.put(`evidence_${evidenceId}`, updatedEv);
    return { ok: true, remoteUrl: await this.signLocalMediaUrl(remoteUrl, 'app') };
  }
}
