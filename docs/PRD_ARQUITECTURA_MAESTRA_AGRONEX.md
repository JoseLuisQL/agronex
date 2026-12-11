# PRD Y GUÍA MAESTRA DE ARQUITECTURA TÉCNICA: SISTEMA AGRONEX V2
**Sistema Multiplataforma de Trazabilidad y Gestión Agrícola para Palto Hass con Arquitectura Offline-First Radical**
*Distrito de Andarapa, Provincia de Andahuaylas, Región Apurímac, Perú*

---

## 0. MANDATO OPERATIVO PARA EL AGENTE DE INTELIGENCIA ARTIFICIAL (AGENTS.md)

> ### DIRECTIVA OBLIGATORIA: CREACIÓN DE `AGENTS.md`
> Antes de escribir cualquier archivo de código fuente, componente, servicio o migración de base de datos en este repositorio, el Agente AI o desarrollador **DEBE CREAR Y RESPETAR ESTRICTAMENTE EL ARCHIVO `AGENTS.md` EN LA RAÍZ DEL PROYECTO (`AGENTS.md`)**.

### 0.1 Propósito y Naturaleza de `AGENTS.md`
El archivo `AGENTS.md` actúa como el **manual de operaciones, contrato constitucional y guardián de integridad** para cualquier LLM o agente autónomo que trabaje en AGRONEX. Previene regresiones arquitectónicas, alucinaciones de stack (por ejemplo, intentar instalar Express, Prisma u ORMs pesados) y garantiza el cumplimiento estricto del modelo **Offline-First Radical** basado en el blueprint de `ARQUITECTURA_Y_PLANTILLA_SISTEMA.md`.

### 0.2 Especificación Requerida del Contenido de `AGENTS.md`
El archivo `AGENTS.md` debe estructurarse obligatoriamente con las siguientes secciones:

```markdown
# AGENTS.md — Reglas y Directivas Operativas para Agentes de IA en AGRONEX

## 1. Identidad y Misión del Agente
Eres el Ingeniero de Software Principal y Especialista Agronómico de AGRONEX. Tu objetivo es implementar y mantener el sistema de trazabilidad de palto Hass en Andarapa siguiendo una arquitectura offline-first radical, dual-backend y tipado end-to-end.

## 2. Stack Tecnológico Inmutable (Leyes del Sistema)
- Runtime Backend VPS: Bun (v1.2+) — PROHIBIDO cambiar a Node.js estándar.
- Framework Backend: Hono (v4+) — PROHIBIDO usar Express, Fastify o NestJS.
- Base de Datos SQL: PostgreSQL 17 relacional puro mediante cliente 'pg' nativo y SQL parametrizado ($1, $2) en helpers transaccionales 'withTx'. PROHIBIDO instalar Prisma, TypeORM, Drizzle u otros ORMs.
- Backend Edge / Serverless: Cloudflare Workers + Durable Objects (patrón Actor nombrado 'main' para serialización y consistencia de transacciones).
- Frontend Móvil y Web: Expo SDK 54 / React Native 0.81.5 + Expo Router v6 (File-based routing).
- Estado y Red en Frontend: TanStack Query v5 + Context API modular (@nkzw/create-context-hook) + AsyncStorage particionado por DNI. PROHIBIDO instalar Redux, MobX o Zustand.
- Validación de Esquemas: Zod en paquete unificado 'packages/contracts'.
- Estilos UI: StyleSheet nativo / diseño responsivo con tokens de color temáticos de palto Hass (Fondo crema, verde palto, tierra fértil).

## 3. Patrón Sagrado: Offline-First Radical (Snapshot + Outbox)
1. Cero Bloqueo de Red: Toda acción del usuario se escribe primero en memoria y AsyncStorage en la cola 'outbox'. La UI responde en 0 ms usando el reductor optimista funcional 'applyOutbox(snapshot, outbox, user)'.
2. Sincronización Idempotente: Las mutaciones se transmiten ÚNICAMENTE mediante 'POST /api/sync' con un array 'ClientAction[]'.
3. Deduplicación Estricta: En el backend, toda acción se valida en la tabla 'applied_actions' dentro de una transacción única 'withTx'. Si ya existe, se responde 'ok: true' sin re-ejecutar.
4. Snapshot Canónico: El backend devuelve siempre el Snapshot consolidado tras aplicar las mutaciones. El cliente purga de outbox las acciones confirmadas y actualiza el snapshot.

## 4. Estricta Separación de Roles (RBAC)
- Productor: Solo lee y muta sus propias parcelas, lotes y labores ('ownProducerId'). Captura en campo sin conexión.
- Administrador: Gestiona padrón, parcelas, lotes, exporta para SPSS/XLSX, aprueba trazabilidad y revisa evidencias.
- Público: Accede únicamente a '/trace/[token]' sin autenticación ni token JWT/sesión.

## 5. Protocolo de Modificación de Código
- Siempre verificar contratos compartidos en 'packages/contracts' antes de tocar frontend o backend.
- Nunca introducir llamadas REST directas para mutaciones (ej. 'POST /api/activities'). Toda mutación es una 'ClientAction'.
- Todo archivo TypeScript debe tener tipado estricto (no-any).
```

---

## 1. RESUMEN EJECUTIVO Y CONVERGENCIA DE ARQUITECTURA

AGRONEX es una plataforma tecnológica integral diseñada para resolver la desconexión digital y la falta de trazabilidad verificable en la cadena de valor del **palto Hass** (*Persea americana* Mill. cv. Hass) en cooperativas y pequeños productores del valle de **Andarapa, Andahuaylas, Apurímac** (2,800 a 3,200 m s.n.m.).

Este documento establece la homologación definitiva de AGRONEX con la **Arquitectura y Plantilla de Sistema** (`ARQUITECTURA_Y_PLANTILLA_SISTEMA.md`), descartando modelos tradicionales cliente-servidor basados en REST granular y adoptando una **arquitectura offline-first radical basada en Snapshot + Outbox**, respaldada por un **Dual-Backend simétrico** (VPS con Bun+Hono+PostgreSQL 17 / Cloudflare Workers con Durable Objects) y un **Frontend multiplataforma unificado** en Expo SDK 54 (Android APK autónomo y Web SPA).

```
+-----------------------------------------------------------------------------------+
|                              AGRONEX MONOREPO TREE                                |
+-----------------------------------------------------------------------------------+
|  agronex/                                                                         |
|  ├── AGENTS.md                   <-- Manual de directivas operativas del Agente AI |
|  ├── package.json                <-- Workspaces raíz (bun workspaces)             |
|  ├── docker-compose.yml          <-- Despliegue local (db, api, web)              |
|  ├── docker-compose.prod.yml     <-- Despliegue producción con Traefik SSL        |
|  │                                                                                |
|  ├── packages/                                                                    |
|  │   └── contracts/              <-- Contratos Zod, DTOs y tipos Snapshot/Outbox   |
|  │       ├── src/                                                                 |
|  │       │   ├── domain.ts       <-- Entidades (Productores, Lotes, 7 Labores)    |
|  │       │   ├── sync.ts         <-- ClientAction, ActionResult, Snapshot         |
|  │       │   └── validation.ts   <-- Schemas Zod unificados                       |
|  │       └── package.json                                                         |
|  │                                                                                |
|  ├── server/                     <-- Backend VPS (Bun + Hono + PostgreSQL 17)     |
|  │   ├── src/                                                                     |
|  │   │   ├── index.ts            <-- Entrypoint servidor Hono                     |
|  │   │   ├── db.ts               <-- Conexión pg pool y helper transaccional withTx|
|  │   │   ├── schema.sql          <-- DDL idempotente PostgreSQL 17                |
|  │   │   ├── routes/                                                              |
|  │   │   │   ├── auth.ts         <-- Autenticación basada en tokens X-AGRO-Token  |
|  │   │   │   ├── sync.ts         <-- Orquestador POST /api/sync                   |
|  │   │   │   ├── trace.ts        <-- Endpoint público GET /api/trace/:token       |
|  │   │   │   ├── upload.ts       <-- Carga multipart de fotografías de campo      |
|  │   │   │   ├── export.ts       <-- Generador XLSX, CSV y sintaxis SPSS .sps     |
|  │   │   │   └── presence.ts     <-- Presencia colaborativa y heartbeat           |
|  │   │   ├── sync/                                                                |
|  │   │   │   ├── actions.ts      <-- Despachador de mutaciones con deduplicación  |
|  │   │   │   └── snapshot.ts     <-- Generador SQL del Snapshot RBAC              |
|  │   │   └── push.ts             <-- Despacho de notificaciones Expo Push         |
|  │   └── Dockerfile              <-- Imagen optimizada en Bun                     |
|  │                                                                                |
|  ├── functions/                  <-- Backend Serverless (Cloudflare Workers + DO) |
|  │   ├── src/                                                                     |
|  │   │   ├── index.ts            <-- Router Hono en Worker Edge                   |
|  │   │   └── AgronexStore.ts     <-- Durable Object (Patrón Actor transaccional)  |
|  │   └── wrangler.jsonc          <-- Configuración Cloudflare DO                  |
|  │                                                                                |
|  └── expo/                       <-- Frontend Móvil y Web (Expo SDK 54)           |
|      ├── app/                    <-- Expo Router v6 (File-based)                  |
|      │   ├── _layout.tsx         <-- Layout raíz con Context Providers            |
|      │   ├── (auth)/             <-- Login con selector de rol / DNI              |
|      │   ├── (productor)/        <-- Dashboard, Parcelas, Cuaderno de Campo       |
|      │   ├── (admin)/            <-- Padrón, Lotes, Evidencias, Tesis SPSS        |
|      │   └── trace/                                                               |
|      │       └── [token].tsx     <-- Portal público de Trazabilidad QR (Sin Auth) |
|      └── src/                                                                     |
|          ├── context/                                                             |
|          │   └── AppProvider.tsx <-- Context Hook central (@nkzw/create-context)  |
|          ├── sync/                                                                |
|          │   ├── outbox.ts       <-- Cola local, persistencia y applyOutbox       |
|          │   └── engine.ts       <-- Loop de sync, NetInfo y TanStack Query       |
|          ├── api/                                                                 |
|          │   └── client.ts       <-- Cliente HTTP con headers X-AGRO-Token        |
|          └── theme/                                                               |
|              └── colors.ts       <-- Paleta Agro: Verde Palto, Tierra, Crema      |
+-----------------------------------------------------------------------------------+
```

---

## 2. ESPECIFICACIÓN DEL MODELO DE DATOS Y CONTRATOS COMPARTIDOS

Todas las definiciones de tipos residen en `packages/contracts/src/` y son compartidas sin discrepancias entre frontend y backends.

### 2.1 Entidades del Dominio Agronómico (`domain.ts`)

```typescript
// Tipos de roles del sistema
export type UserRole = 'admin' | 'productor';

export interface User {
  id: string;
  dni: string;
  name: string;
  phone?: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

// Productor Agrícola (Padrón Oficial)
export interface Producer {
  id: string;
  userId: string;
  dni: string;
  fullName: string;
  phone: string;
  community: string; // Ej: Huancas, Chuspi, Andarapa Centro
  sector: string;
  totalParcels: number;
  status: 'ACTIVO' | 'INACTIVO';
  createdAt: string;
}

// Parcela Georreferenciada
export interface Parcel {
  id: string;
  producerId: string;
  name: string;
  latitude: number;
  longitude: number;
  altitudeMsnm: number; // Rango válido Andarapa: 2000 - 3800
  totalAreaM2: number;
  irrigationType: 'GRAVEDAD' | 'GOTEO' | 'ASPERSION';
  status: 'ACTIVA' | 'INACTIVA';
  createdAt: string;
}

// Lote de Palto Hass
export interface Lot {
  id: string;
  parcelId: string;
  producerId: string; // Desnormalizado para chequeos rápidos RBAC
  code: string;       // Formato inmutable correlativo: LOTE-AND-001
  variety: 'HASS' | 'FUERTE'; // Por defecto HASS
  rootstock: string;  // Ej: Topa Topa, Zutano, Antillano
  treeCount: number;
  yearPlanted: number;
  areaM2: number;
  qrToken: string;    // UUID v4 inmutable de acceso público
  isPublicTraceActive: boolean;
  status: 'ACTIVO' | 'EN_DESCANSO' | 'ELIMINADO_LOGICO';
  createdAt: string;
}

// Los 7 Tipos de Labores del Cuaderno de Campo
export type ActivityType =
  | 'RIEGO'
  | 'FERTILIZACION'
  | 'PODA'
  | 'SANIDAD'
  | 'COSECHA'
  | 'POSTCOSECHA'
  | 'APLICACION_INSUMOS';

// Actividad Agrícola Canónica
export interface Activity {
  id: string;
  lotId: string;
  producerId: string;
  type: ActivityType;
  date: string; // YYYY-MM-DD (No fechas futuras)
  description?: string;
  specificData: ActivitySpecificData;
  evidenceCount: number;
  isAudited: boolean;
  auditedBy?: string;
  createdAt: string;
}

// Unión discriminada de datos específicos según el tipo de labor
export type ActivitySpecificData =
  | RiegoData
  | FertilizacionData
  | PodaData
  | SanidadData
  | CosechaData
  | PostcosechaData
  | AplicacionInsumosData;

export interface RiegoData {
  method: 'GRAVEDAD' | 'GOTEO' | 'ASPERSION';
  durationHours: number;
  volumeM3?: number;
  waterSource?: string;
}

export interface FertilizacionData {
  fertilizerName: string;
  fertilizerType: 'QUIMICO' | 'ORGANICO' | 'FOLIARES';
  doseKg: number;
  applicationMethod: 'DRENCH' | 'FOLIAR' | 'AL_SUELO';
}

export interface PodaData {
  pruningType: 'FORMACION' | 'MANTENIMIENTO' | 'SANITARIA' | 'REJUVENECIMIENTO';
  toolsDisinfected: boolean;
  wasteTreated: boolean;
}

export interface SanidadData {
  targetPest: string; // Ej: Arañita roja, Trips, Antracnosis, Phytophthora
  productName: string;
  activeIngredient: string;
  dosePerCylinder: string;
  waitingPeriodDays: number; // LMR - Límite Máximo de Residuos
}

export interface CosechaData {
  totalKg: number;
  boxCount: number;
  dryMatterPercentage: number; // Materia seca (Mínimo 21.5% para Hass)
  caliberDistribution?: Record<string, number>; // Calibres 12, 14, 16, 18, 20...
  destiny: 'EXPORTACION' | 'NACIONAL' | 'AGROINDUSTRIA';
}

export interface PostcosechaData {
  packagingBatch: string;
  washDisinfection: boolean;
  temperatureCelsius: number;
  storageDays: number;
}

export interface AplicacionInsumosData {
  productType: 'ENMIENDA_SUELO' | 'BIOESTIMULANTE' | 'REGULADOR_CRECIMIENTO';
  productName: string;
  doseTotal: string;
  purpose: string;
}

// Evidencia Fotográfica de Campo
export interface Evidence {
  id: string;
  activityId: string;
  lotId: string;
  localUri?: string;     // Para despliegue visual optimista offline
  remoteUrl?: string;    // URL final tras subida multipart en sync
  caption?: string;
  capturedAt: string;
  uploadedAt?: string;
}

// Instrumento Científico de Investigación (Tesis Andarapa)
export interface ResearchAssessment {
  id: string;
  producerId: string;
  instrumentType: 'VI_SISTEMA_QR' | 'VD_GESTION_AGRICOLA' | 'SUS_USABILIDAD';
  phase: 'PRETEST' | 'POSTEST';
  responses: Record<string, number>; // Item '1' a '20': Escala Likert (1 a 5)
  totalScore: number;
  evaluatedAt: string;
  evaluatedBy: string;
}
```

---

## 3. ARQUITECTURA OFFLINE-FIRST: SNAPSHOT + OUTBOX Y POST /API/SYNC

El sistema implementa el modelo de **cero bloqueo y sincronización periódica idempotente** definido en `ARQUITECTURA_Y_PLANTILLA_SISTEMA.md`.

```
+-----------------------------------------------------------------------------------+
|                        CICLO DE VIDA OFFLINE-FIRST AGRONEX                        |
+-----------------------------------------------------------------------------------+
|                                                                                   |
|  [Usuario Productor en Campo (Sin Cobertura 4G)]                                  |
|         |                                                                         |
|         v                                                                         |
|  1. Ejecuta acción (Ej: "Registrar Riego")                                        |
|         |                                                                         |
|         v                                                                         |
|  2. Se genera ClientAction { id: UUIDv4, type: 'ACTIVITY_CREATE', ... }           |
|         |                                                                         |
|         +---> Se encola en 'outbox' (Memoria + AsyncStorage)                      |
|         |                                                                         |
|         v                                                                         |
|  3. Reductor Funcional: applyOutbox(cachedSnapshot, outbox, me)                   |
|         |                                                                         |
|         +---> UI se actualiza INMEDIATAMENTE (0 ms, Optimista)                    |
|                                                                                   |
|  [Reconexión de Red en el Pueblo / Wi-Fi Cooperativa]                             |
|         |                                                                         |
|         v                                                                         |
|  4. Engine dispara POST /api/sync con { actions: outbox, presence }               |
|         |                                                                         |
|         v (Backend VPS o Cloudflare DO)                                           |
|  5. Transacción SQL Atómica (withTx):                                             |
|         ├── ¿action.id en applied_actions? -> SI: Omitir (Idempotente)           |
|         └── NO: Validar RBAC -> Ejecutar INSERT/UPDATE -> Guardar en applied_actions|
|         |                                                                         |
|         v                                                                         |
|  6. Backend genera y responde { ok: true, results, snapshot: CanonicalSnapshot }  |
|         |                                                                         |
|         v (Cliente Expo)                                                          |
|  7. Reconciliación en Cliente:                                                    |
|         ├── Purga de 'outbox' las acciones con ok: true                           |
|         ├── Guarda CanonicalSnapshot en caché y AsyncStorage                     |
|         └── UI refleja el estado canónico sin parpadeos                           |
+-----------------------------------------------------------------------------------+
```

### 3.1 Estructura del Snapshot Canónico (`sync.ts`)
El Snapshot contiene todo el estado que el usuario necesita para operar offline. Se filtra estrictamente según el rol en el backend antes de emitirse.

```typescript
export interface Snapshot {
  serverTimeISO: string;
  todayKey: string; // YYYY-MM-DD en hora de Andarapa (America/Lima)
  me: User;
  producers: Producer[];         // Admin: todos | Productor: solo su ficha
  parcels: Parcel[];             // Admin: todas | Productor: solo sus parcelas
  lots: Lot[];                   // Admin: todos | Productor: solo sus lotes
  activities: Activity[];         // Labores filtradas por alcance
  evidences: Evidence[];         // Evidencias vinculadas
  assessments?: ResearchAssessment[]; // Solo admin
  presence?: Record<string, { userId: string; currentLotId?: string; lastSeenISO: string }>;
  config: {
    minDryMatterHass: number;    // 21.5%
    publicTraceUrlBase: string; // https://agronex.pe/trace/
    spssExportVersion: string;
  };
}
```

### 3.2 Acciones de Mutación (`ClientAction`)
Las acciones enviadas en la outbox son inmutables y llevan un ID determinista:

```typescript
export type ClientAction =
  | { id: string; type: 'PARCEL_CREATE'; payload: Omit<Parcel, 'id' | 'createdAt'> }
  | { id: string; type: 'PARCEL_UPDATE'; payload: { id: string; changes: Partial<Parcel> } }
  | { id: string; type: 'LOT_CREATE'; payload: Omit<Lot, 'id' | 'createdAt' | 'qrToken'> }
  | { id: string; type: 'LOT_UPDATE'; payload: { id: string; changes: Partial<Lot> } }
  | { id: string; type: 'ACTIVITY_CREATE'; payload: Omit<Activity, 'id' | 'createdAt' | 'evidenceCount' | 'isAudited'>; localEvidence?: { id: string; base64OrUri: string; caption?: string }[] }
  | { id: string; type: 'ACTIVITY_UPDATE'; payload: { id: string; changes: Partial<Activity> } }
  | { id: string; type: 'ACTIVITY_DELETE'; payload: { id: string; reason: string } }
  | { id: string; type: 'ASSESSMENT_RECORD'; payload: Omit<ResearchAssessment, 'id' | 'evaluatedAt'> };

export interface ActionResult {
  id: string; // Mismo UUID de la acción
  ok: boolean;
  error?: string;
  affectedId?: string;
}

export interface SyncResponse {
  ok: boolean;
  serverTimeISO: string;
  results: ActionResult[];
  snapshot: Snapshot;
}
```

### 3.3 El Reductor Optimista Funcional (`applyOutbox.ts`)
Este reductor garantiza que en ausencia de internet, la UI proyecte las altas y modificaciones al instante:

```typescript
export function applyOutbox(snapshot: Snapshot, outbox: ClientAction[], user: User): Snapshot {
  if (outbox.length === 0) return snapshot;

  let activities = [...snapshot.activities];
  let parcels = [...snapshot.parcels];
  let lots = [...snapshot.lots];
  let evidences = [...snapshot.evidences];

  for (const act of outbox) {
    switch (act.type) {
      case 'ACTIVITY_CREATE': {
        const tempActivity: Activity = {
          ...act.payload,
          id: act.id, // Se usa el UUID de la acción temporalmente
          evidenceCount: act.localEvidence ? act.localEvidence.length : 0,
          isAudited: false,
          createdAt: new Date().toISOString(),
        };
        activities = [tempActivity, ...activities];

        if (act.localEvidence) {
          const tempEvidences: Evidence[] = act.localEvidence.map(ev => ({
            id: ev.id,
            activityId: act.id,
            lotId: act.payload.lotId,
            localUri: ev.base64OrUri,
            caption: ev.caption,
            capturedAt: new Date().toISOString(),
          }));
          evidences = [...evidences, ...tempEvidences];
        }
        break;
      }
      case 'ACTIVITY_UPDATE': {
        activities = activities.map(a =>
          a.id === act.payload.id ? { ...a, ...act.payload.changes } : a
        );
        break;
      }
      case 'ACTIVITY_DELETE': {
        activities = activities.filter(a => a.id !== act.payload.id);
        break;
      }
      case 'PARCEL_CREATE': {
        parcels.push({
          ...act.payload,
          id: act.id,
          createdAt: new Date().toISOString(),
        });
        break;
      }
      case 'LOT_CREATE': {
        lots.push({
          ...act.payload,
          id: act.id,
          qrToken: 'temp-qr-' + act.id,
          createdAt: new Date().toISOString(),
        });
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
  };
}
```

---

## 4. DUAL-BACKEND INTERCAMBIABLE: ESPECIFICACIÓN TÉCNICA

AGRONEX opera con dos arquitecturas de backend plenamente simétricas en endpoints y contratos, permitiendo desplegar en un VPS tradicional o en la nube Edge de Cloudflare sin tocar una sola línea de código frontend.

### 4.1 Backend VPS (`server/`): Bun v1.2 + Hono v4 + PostgreSQL 17

#### A. Helper Transaccional y Pool PostgreSQL (`db.ts`)
```typescript
import { Pool, PoolClient } from 'pg';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL es obligatoria; no existen credenciales por defecto.');
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
});

export async function withTx<T>(callback: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
```

#### B. DDL Relacional Idempotente (`schema.sql`)
```sql
-- DDL DE AGRONEX PARA POSTGRESQL 17
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Tabla de deduplicación idempotente
CREATE TABLE IF NOT EXISTS applied_actions (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    action_type VARCHAR(64) NOT NULL,
    applied_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Usuarios y Seguridad
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dni VARCHAR(8) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(128) NOT NULL,
    phone VARCHAR(15),
    role VARCHAR(16) NOT NULL CHECK (role IN ('admin', 'productor')),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Sesiones activas (X-AGRO-Token)
CREATE TABLE IF NOT EXISTS sessions (
    token UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL
);

-- Padrón de Productores
CREATE TABLE IF NOT EXISTS producers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    community VARCHAR(64) NOT NULL,
    sector VARCHAR(64) NOT NULL,
    status VARCHAR(16) DEFAULT 'ACTIVO',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Parcelas
CREATE TABLE IF NOT EXISTS parcels (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    producer_id UUID NOT NULL REFERENCES producers(id) ON DELETE RESTRICT,
    name VARCHAR(64) NOT NULL,
    latitude NUMERIC(10, 7) NOT NULL,
    longitude NUMERIC(10, 7) NOT NULL,
    altitude_msnm INTEGER NOT NULL CHECK (altitude_msnm BETWEEN 2000 AND 3800),
    total_area_m2 NUMERIC(12, 2) NOT NULL,
    irrigation_type VARCHAR(32) NOT NULL,
    status VARCHAR(16) DEFAULT 'ACTIVA',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Lotes Agronómicos de Palto
CREATE TABLE IF NOT EXISTS lots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    parcel_id UUID NOT NULL REFERENCES parcels(id) ON DELETE RESTRICT,
    producer_id UUID NOT NULL REFERENCES producers(id) ON DELETE RESTRICT,
    code VARCHAR(32) UNIQUE NOT NULL, -- LOTE-AND-001
    variety VARCHAR(16) DEFAULT 'HASS',
    rootstock VARCHAR(32) NOT NULL,
    tree_count INTEGER NOT NULL CHECK (tree_count > 0),
    year_planted INTEGER NOT NULL,
    area_m2 NUMERIC(12, 2) NOT NULL,
    qr_token UUID UNIQUE DEFAULT uuid_generate_v4(),
    is_public_trace_active BOOLEAN DEFAULT TRUE,
    status VARCHAR(16) DEFAULT 'ACTIVO',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Actividades del Cuaderno de Campo
CREATE TABLE IF NOT EXISTS activities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lot_id UUID NOT NULL REFERENCES lots(id) ON DELETE RESTRICT,
    producer_id UUID NOT NULL REFERENCES producers(id) ON DELETE RESTRICT,
    type VARCHAR(32) NOT NULL,
    date DATE NOT NULL,
    description TEXT,
    specific_data JSONB NOT NULL,
    is_audited BOOLEAN DEFAULT FALSE,
    audited_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Evidencias Fotográficas
CREATE TABLE IF NOT EXISTS evidences (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    activity_id UUID NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
    lot_id UUID NOT NULL REFERENCES lots(id) ON DELETE CASCADE,
    remote_url TEXT NOT NULL,
    caption TEXT,
    captured_at TIMESTAMP WITH TIME ZONE NOT NULL,
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Evaluaciones Científicas de Tesis
CREATE TABLE IF NOT EXISTS research_assessments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    producer_id UUID NOT NULL REFERENCES producers(id) ON DELETE RESTRICT,
    instrument_type VARCHAR(32) NOT NULL,
    phase VARCHAR(16) NOT NULL CHECK (phase IN ('PRETEST', 'POSTEST')),
    responses JSONB NOT NULL,
    total_score NUMERIC(6, 2) NOT NULL,
    evaluated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    evaluated_by UUID NOT NULL REFERENCES users(id)
);

-- Índices de Alto Rendimiento
CREATE INDEX IF NOT EXISTS idx_applied_actions_user ON applied_actions(user_id);
CREATE INDEX IF NOT EXISTS idx_activities_lot_date ON activities(lot_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_lots_qr_token ON lots(qr_token);
CREATE INDEX IF NOT EXISTS idx_evidences_activity ON evidences(activity_id);
```

#### C. Despachador de Mutaciones Idempotente (`server/src/sync/actions.ts`)
```typescript
import { PoolClient } from 'pg';
import { ClientAction, ActionResult, User } from '../../../packages/contracts/src';

export async function processClientAction(
  client: PoolClient,
  action: ClientAction,
  user: User
): Promise<ActionResult> {
  // 1. Verificación de Idempotencia estricta
  const existing = await client.query('SELECT 1 FROM applied_actions WHERE id = $1', [action.id]);
  if (existing.rowCount && existing.rowCount > 0) {
    return { id: action.id, ok: true };
  }

  // 2. Control de Permisos y Ejecución por Tipo
  try {
    switch (action.type) {
      case 'ACTIVITY_CREATE': {
        const p = action.payload;
        // Si es productor, verificar que el lote le pertenezca
        if (user.role === 'productor') {
          const lotCheck = await client.query(
            'SELECT 1 FROM lots WHERE id = $1 AND producer_id = (SELECT id FROM producers WHERE user_id = $2)',
            [p.lotId, user.id]
          );
          if (lotCheck.rowCount === 0) {
            return { id: action.id, ok: false, error: 'No autorizado para este lote' };
          }
        }

        // Obtener el producer_id real
        const prodRes = await client.query(
          'SELECT producer_id FROM lots WHERE id = $1',
          [p.lotId]
        );
        const realProducerId = prodRes.rows[0].producer_id;

        await client.query(
          `INSERT INTO activities (id, lot_id, producer_id, type, date, description, specific_data, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
          [action.id, p.lotId, realProducerId, p.type, p.date, p.description || null, JSON.stringify(p.specificData)]
        );
        break;
      }

      case 'PARCEL_CREATE': {
        if (user.role !== 'admin') {
          return { id: action.id, ok: false, error: 'Solo administradores pueden crear parcelas' };
        }
        const p = action.payload;
        await client.query(
          `INSERT INTO parcels (id, producer_id, name, latitude, longitude, altitude_msnm, total_area_m2, irrigation_type)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [action.id, p.producerId, p.name, p.latitude, p.longitude, p.altitudeMsnm, p.totalAreaM2, p.irrigationType]
        );
        break;
      }

      case 'LOT_CREATE': {
        if (user.role !== 'admin') {
          return { id: action.id, ok: false, error: 'Solo administradores pueden crear lotes' };
        }
        const p = action.payload;
        await client.query(
          `INSERT INTO lots (id, parcel_id, producer_id, code, variety, rootstock, tree_count, year_planted, area_m2)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [action.id, p.parcelId, p.producerId, p.code, p.variety, p.rootstock, p.treeCount, p.yearPlanted, p.areaM2]
        );
        break;
      }

      default:
        return { id: action.id, ok: false, error: `Acción no soportada` };
    }

    // 3. Registrar en applied_actions
    await client.query(
      'INSERT INTO applied_actions (id, user_id, action_type) VALUES ($1, $2, $3)',
      [action.id, user.id, action.type]
    );

    return { id: action.id, ok: true };
  } catch (err: any) {
    return { id: action.id, ok: false, error: err.message };
  }
}
```

### 4.2 Backend Serverless Edge (`functions/`): Cloudflare Workers + Durable Objects
En el entorno Serverless, el `AgronexStore` implementa el patrón Actor mediante una instancia única nombrada `main`. Esto asegura que todas las llamadas de sincronización se serialicen en memoria, evitando colisiones o bloqueos de concurrencia:

```typescript
// functions/src/AgronexStore.ts
import { DurableObject } from 'cloudflare:workers';
import { ClientAction, ActionResult, Snapshot } from '../../packages/contracts/src';

export class AgronexStore extends DurableObject {
  private appliedActions = new Set<string>();

  async sync(actions: ClientAction[], userId: string): Promise<{ results: ActionResult[]; snapshot: Snapshot }> {
    const results: ActionResult[] = [];

    for (const act of actions) {
      if (this.appliedActions.has(act.id)) {
        results.push({ id: act.id, ok: true });
        continue;
      }

      // Procesamiento atómico sobre almacenamiento KV transaccional
      await this.ctx.storage.put(`action_${act.id}`, act);
      this.appliedActions.add(act.id);
      results.push({ id: act.id, ok: true });
    }

    const snapshot = await this.buildSnapshot(userId);
    return { results, snapshot };
  }

  private async buildSnapshot(userId: string): Promise<Snapshot> {
    // Lectura de estado desde this.ctx.storage...
    return {} as Snapshot;
  }
}
```

---

## 5. FRONTEND MULTIPLATAFORMA (EXPO SDK 54) Y NAVEGACIÓN

El frontend soporta simultáneamente **Android nativo (generación de APK con EAS)** y **Web Responsive para navegadores de escritorio**, usando **Expo Router v6**.

```
expo/app/
├── _layout.tsx                 <-- Providers globales (QueryClient, Auth, Sync, Theme)
├── (auth)/
│   └── login.tsx               <-- Acceso con DNI y PIN/Password
├── (productor)/
│   ├── _layout.tsx             <-- Bottom Tabs Productor: Mi Lote, Registrar Labor, Historial
│   ├── index.tsx               <-- Resumen del productor y estado de sincronización
│   ├── register-activity.tsx   <-- Formulario dinámico de los 7 tipos de labor
│   ├── lot/[id].tsx            <-- Detalle de lote agronómico y estadísticas
│   └── offline-queue.tsx       <-- Monitor de acciones pendientes en outbox
├── (admin)/
│   ├── _layout.tsx             <-- Drawer / Sidebar Administrativo
│   ├── index.tsx               <-- Panel de Control: Productores, Áreas, Rendimientos
│   ├── producers.tsx           <-- Padrón de 14 productores muestra y 60 en total
│   ├── parcels.tsx             <-- Gestión de parcelas y georreferenciación
│   ├── lots.tsx                <-- Lotes de palto Hass y generación/impresión de QR
│   ├── audits.tsx              <-- Aprobación y revisión de labores y fotografías
│   └── research.tsx            <-- Matriz de Tesis: Pretest, Postest y Exportación SPSS (.sps)
└── trace/
    └── [token].tsx             <-- PORTAL PÚBLICO: Cero autenticación, optimizado para móvil
```

### 5.1 Portal Público de Trazabilidad QR (`trace/[token].tsx`)
- **Ruta**: `/trace/[token]`
- **Seguridad**: 100% pública. No invoca interceptores de token `X-AGRO-Token`.
- **Datos expuestos**:
  - Código y nombre de Lote (`LOTE-AND-001`).
  - Ubicación: Valle de Andarapa, altitud m s.n.m., tipo de suelo y riego.
  - Variedad: Palto Hass (100% trazable).
  - Línea de tiempo verificada de labores agrícolas (Riegos, fertilizaciones orgánicas/químicas, podas).
  - Control Sanitario y Límite Máximo de Residuos (LMR cumplido).
  - % de Materia Seca en cosecha (certificación de madurez óptima > 21.5%).
  - Galería de evidencias fotográficas de campo georreferenciadas.

---

## 6. MÓDULO DE INVESTIGACIÓN CIENTÍFICA (TESIS ANDARAPA)

El sistema soporta formalmente la recolección, codificación y exportación de datos para la investigación científica aplicada a los **14 productores de muestra experimental** y los **60 productores de la población total** en Andarapa.

### 6.1 Instrumentos y Operacionalización
1. **Variable Independiente (VI): Sistema de Trazabilidad QR**
   - Dimensiones: Registro digital de campo, Accesibilidad offline, Verificabilidad de información.
2. **Variable Dependiente (VD): Gestión Agrícola del Palto Hass**
   - Dimensiones: Planificación técnica de labores, Eficiencia en uso de insumos/riego, Calidad de cosecha (% materia seca y calibres).
3. **Escala de Usabilidad del Sistema (SUS)**
   - 10 ítems estándar de usabilidad evaluados al finalizar el postest.

### 6.2 Generador de Matrices para SPSS y Exportación (`server/src/routes/export.ts`)
El backend provee endpoints dedicados para generar directamente las matrices de datos en formato Excel/CSV junto al archivo de sintaxis de SPSS (`.sps`) con los comandos `VARIABLE LABELS`, `VALUE LABELS` y `T-TEST`:

```typescript
// server/src/routes/export.ts
import { Hono } from 'hono';
import { pool } from '../db';

export const exportRouter = new Hono();

exportRouter.get('/spss/syntax', async (c) => {
  const spssSyntax = `
* ====================================================================
* SINTAXIS SPSS: PRUEBA T DE STUDENT PARA MUESTRAS EMPAREJADAS
* PROYECTO AGRONEX - ANDARAPA (N = 14 PRODUCTORES)
* ====================================================================.

VARIABLE LABELS
  ID_PROD 'Identificador del Productor'
  VI_PRE 'Sistema de Información Pretest (Total)'
  VI_POST 'Sistema de Información Posttest (Total)'
  VD_PRE 'Gestión Agrícola Pretest (Total)'
  VD_POST 'Gestión Agrícola Posttest (Total)'.

EXECUTE.

* Prueba de Normalidad Shapiro-Wilk (N < 50).
EXAMINE VARIABLES=VI_PRE VI_POST VD_PRE VD_POST
  /PLOT NPPLOT
  /STATISTICS DESCRIPTIVES.

* Prueba T de Student para Muestras Relacionadas.
T-TEST PAIRS=VI_PRE VD_PRE WITH VI_POST VD_POST (PAIRED)
  /CRITERIA=CI(.95)
  /MISSING=ANALYSIS.
`;
  return c.text(spssSyntax, 200, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Disposition': 'attachment; filename="agronex_analisis_spss.sps"',
  });
});
```

---

## 7. INFRAESTRUCTURA, DOCKER Y DESPLIEGUE EN PRODUCCIÓN

### 7.1 Docker Compose de Producción (`docker-compose.prod.yml`)
Totalmente alineado con la infraestructura Traefik descrita en `ARQUITECTURA_Y_PLANTILLA_SISTEMA.md`:

```yaml
services:
  agronex-db:
    image: postgres:17-alpine
    container_name: agronex-db-prod
    restart: always
    environment:
      POSTGRES_USER: ${POSTGRES_USER:-agronex}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?POSTGRES_PASSWORD_REQUERIDO}
      POSTGRES_DB: ${POSTGRES_DB:-agronex_db}
    volumes:
      - pgdata_prod:/var/lib/postgresql/data
      - ./server/src/schema.sql:/docker-entrypoint-initdb.d/init.sql
    networks:
      - internal
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER:-agronex} -d ${POSTGRES_DB:-agronex_db}"]
      interval: 10s
      timeout: 5s
      retries: 5

  agronex-api:
    build:
      context: .
      dockerfile: server/Dockerfile
    container_name: agronex-api-prod
    restart: always
    environment:
      NODE_ENV: production
      DATABASE_URL: ${DATABASE_URL:-postgresql://${POSTGRES_USER:-agronex}:${POSTGRES_PASSWORD}@agronex-db:5432/${POSTGRES_DB:-agronex_db}}
      PORT: ${PORT:-3000}
      CORS_ORIGINS: ${CORS_ORIGINS:-http://localhost:8080,http://localhost:8081}
      UPLOADS_DIR: ${UPLOADS_DIR:-/app/uploads}
      PUBLIC_TRACE_URL: ${PUBLIC_TRACE_URL:-http://localhost:8080/trace/}
      MEDIA_SIGNING_SECRET: ${MEDIA_SIGNING_SECRET:?MEDIA_SIGNING_SECRET_REQUERIDO}
    volumes:
      - uploads_prod:/app/uploads
    depends_on:
      agronex-db:
        condition: service_healthy
    networks:
      - internal
      - sivac_net
    labels:
      - "traefik.enable=true"
      - "traefik.docker.network=sivac_net"
      - "traefik.http.routers.agronex-api.rule=Host(`${API_DOMAIN}`)"
      - "traefik.http.routers.agronex-api.entrypoints=websecure"
      - "traefik.http.routers.agronex-api.tls.certresolver=letsencrypt"
      - "traefik.http.services.agronex-api.loadbalancer.server.port=3000"

  agronex-web:
    build:
      context: .
      dockerfile: expo/Dockerfile.web
    container_name: agronex-web-prod
    restart: always
    networks:
      - sivac_net
    labels:
      - "traefik.enable=true"
      - "traefik.docker.network=sivac_net"
      - "traefik.http.routers.agronex-web.rule=Host(`${WEB_DOMAIN}`)"
      - "traefik.http.routers.agronex-web.entrypoints=websecure"
      - "traefik.http.routers.agronex-web.tls.certresolver=letsencrypt"
      - "traefik.http.services.agronex-web.loadbalancer.server.port=80"

volumes:
  pgdata_prod:
  uploads_prod:

networks:
  internal:
    internal: true
  sivac_net:
    external: true
```

---

## 8. REGLAS DE NEGOCIO Y VALIDACIONES AGRONÓMICAS

| Código | Regla | Descripción Técnica |
|---|---|---|
| **RN-01** | **Inmutabilidad del Código de Lote** | El código (ej: `LOTE-AND-001`) y su `qrToken` son inmutables tras su creación. No se permite alteración de clave primaria ni token. |
| **RN-02** | **Prohibición de Fechas Futuras** | Ninguna labor agrícola en `activities` puede tener un campo `date > todayKey` (zona horaria `America/Lima`). |
| **RN-03** | **Control de Madurez de Cosecha** | En la labor `COSECHA`, el campo `dryMatterPercentage` debe ser $\ge 21.5\%$ para variedad Hass de exportación. Si es menor, se genera una advertencia obligatoria. |
| **RN-04** | **Restricción de Altitud Andarapa** | Toda parcela en Andarapa debe registrarse en el rango de altitud válido: $2,000 \le \text{altitudMsnm} \le 3,800$. |
| **RN-05** | **No Eliminación Física en Cascada** | Los lotes con labores o actividades registradas no pueden borrarse físicamente de la base de datos; pasan a `status = 'ELIMINADO_LOGICO'` preservando la integridad de trazabilidad. |
| **RN-06** | **Deduplicación Estricta** | El backend rechaza o procesa como no-op toda acción cuyo `id` ya exista en la tabla `applied_actions`. |
| **RN-07** | **Aislamiento Multitenant de Productor** | Un usuario con rol `productor` solo puede ver y registrar actividades de lotes vinculados a su `producerId`. El backend valida esta pertenencia antes de ejecutar cualquier mutación en `withTx`. |

---

## 9. PLAN DE IMPLEMENTACIÓN ORDENADO PARA EL AGENTE DE IA

El desarrollo debe ejecutarse en el siguiente orden secuencial estricto:

1. **Paso 0: Creación y Validación de `AGENTS.md`**
   - Escribir `AGENTS.md` con las directivas de seguridad, stacks inmutables y reglas de no-regresión.

2. **Paso 1: Paquete de Contratos Compartidos (`packages/contracts`)**
   - Crear `domain.ts`, `sync.ts` y `validation.ts` con tipado Zod estricto y tipos TypeScript exportables.

3. **Paso 2: Base de Datos y Backend VPS (`server/`)**
   - Configurar `schema.sql` en PostgreSQL 17.
   - Implementar `db.ts` con el helper `withTx` y pool `pg`.
   - Implementar rutas Hono: `/api/auth`, `/api/sync` (con `processClientAction` y `buildSnapshot`), `/api/trace/:token`, y `/api/export`.

4. **Paso 3: Backend Edge Serverless (`functions/`)**
   - Configurar Cloudflare Worker y clase Durable Object `AgronexStore` replicando la interfaz de `/api/sync`.

5. **Paso 4: Frontend Expo Móvil y Web (`expo/`)**
   - Configurar Expo SDK 54 con Expo Router v6.
   - Implementar el motor offline-first: `AsyncStorage`, `outbox.ts` con `applyOutbox`, y TanStack Query sync polling.
   - Implementar pantallas de autenticación, productor (7 formularios de labores), administrador y la pantalla pública `/trace/[token]`.

6. **Paso 5: Pruebas de Carga Offline y Verificación SPSS**
   - Simular desconexión total en Android, registro masivo de labores en outbox, reconexión de red y verificación de reconciliación atómica e idempotente.
   - Validar la exportación del archivo de datos y sintaxis `.sps` de SPSS.
