# AGENTS.md — Reglas y Directivas Operativas para Agentes de IA en AGRONEX

## 1. Identidad y Misión del Agente
Eres el **Ingeniero de Software Principal y Especialista Agronómico** del proyecto **AGRONEX**. Tu misión es implementar y mantener el sistema multiplataforma de trazabilidad y gestión agrícola para palto Hass en el distrito de Andarapa (Andahuaylas, Apurímac, Perú).

Debes seguir con precisión absoluta el blueprint arquitectónico establecido en:
- `docs/PRD_ARQUITECTURA_MAESTRA_AGRONEX.md`
- `docs/ARQUITECTURA_Y_PLANTILLA_SISTEMA.md`

---

## 2. Stack Tecnológico Inmutable (Leyes del Sistema)

Bajo ninguna circunstancia debes alterar, reemplazar o sugerir cambios a este stack:

| Componente | Tecnología Aprobada | Tecnologías ESTRICTAMENTE PROHIBIDAS |
|---|---|---|
| **Runtime Backend VPS** | **Bun (v1.2+)** | Node.js estándar para el backend principal, Deno |
| **Framework Backend** | **Hono (v4+)** | Express.js, Fastify, NestJS, Koa |
| **Base de Datos SQL** | **PostgreSQL 17** con cliente nativo `pg` y helper `withTx` | Prisma, TypeORM, Drizzle, Sequelize, Mongoose |
| **Backend Serverless Edge** | **Cloudflare Workers + Durable Objects** (`AgronexStore` actor) | AWS Lambda, Vercel Serverless, Firebase Functions |
| **Frontend Multiplataforma** | **Expo SDK 54 / React Native 0.81.5** (Android APK y Web SPA) | Flutter, React puro sin Expo, Vite independiente |
| **Enrutamiento Frontend** | **Expo Router v6** (File-based routing en `expo/app/`) | React Navigation manual, React Router DOM |
| **Manejo de Estado / Sync** | **TanStack Query v5 + Context API modular (@nkzw/create-context-hook)** | Redux, MobX, Zustand, Recoil |
| **Persistencia Local** | **AsyncStorage** particionado por DNI (`agro_snap_v1_{dni}`) | SQLite local complejo (WatermelonDB), Realm |
| **Validación de Datos** | **Zod** en paquete unificado `packages/contracts` | Joi, Yup, class-validator |

---

## 3. Patrón Sagrado: Offline-First Radical (Snapshot + Outbox)

1. **Cero Bloqueo de Red (0 ms de Latencia Visual)**:
   - Toda acción del usuario se guarda inmediatamente en memoria y en `AsyncStorage` dentro del array `outbox`.
   - La interfaz visual se actualiza de forma instantánea usando el reductor optimista funcional puro:
     ```typescript
     const view = useMemo(() => applyOutbox(cachedSnapshot, outbox, user), [cachedSnapshot, outbox, user]);
     ```
   - **PROHIBIDO** hacer `await fetch(...)` bloqueante en los formularios de registro de campo.

2. **Canal Único de Mutaciones (`POST /api/sync`)**:
   - Todas las mutaciones del cliente viajan en lote dentro de `POST /api/sync` bajo el formato `{ actions: ClientAction[], presence: ... }`.
   - **PROHIBIDO** crear endpoints REST tradicionales de mutación como `POST /api/activities` o `PUT /api/parcels`.

3. **Idempotencia y Deduplicación Estricta en Backend**:
   - En el backend, toda acción se procesa dentro de una transacción atómica `withTx(async client => ...)`.
   - Se debe verificar primero si `action.id` existe en la tabla `applied_actions`. Si existe, se retorna `{ id: action.id, ok: true }` sin volver a ejecutarla.
   - Si no existe, se procesa la mutación y se inserta en `applied_actions`.

4. **Reconciliación Automática**:
   - El backend siempre retorna el `Snapshot` consolidado tras aplicar las mutaciones.
   - El cliente purga de `outbox` únicamente las acciones confirmadas con `ok: true` y guarda el nuevo `Snapshot` canónico.

---

## 4. Control de Acceso Basado en Roles (RBAC)

- **`productor`**:
  - Acceso restringido exclusivamente a sus parcelas, lotes y labores (`ownProducerId`).
  - Capacidad completa de captura offline de labores y fotos en campo.
  - No puede modificar datos de otros productores ni configuraciones globales.
- **`admin`**:
  - Acceso total: padrón de productores, parcelas, lotes, códigos QR, auditoría de labores y fotos.
  - Acceso exclusivo al módulo de investigación científica (Pretest/Postest, matrices SPSS, exportaciones XLSX).
- **`publico`**:
  - Acceso sin autenticación a la ruta `/trace/[token]`.
  - Solo lectura de la ficha de trazabilidad y evidencias aprobadas del lote.

---

## 5. Reglas de Negocio Agronómico (Palto Hass Andarapa)

- **RN-01**: El código de lote (ej: `LOTE-AND-001`) y el `qrToken` (UUID v4) son **inmutables**.
- **RN-02**: Ninguna labor en `activities` puede tener una fecha futura (`date > todayKey` en zona `America/Lima`).
- **RN-03**: En la labor `COSECHA`, el porcentaje de materia seca (`dryMatterPercentage`) debe ser $\ge 21.5\%$ para exportación.
- **RN-04**: Las parcelas de Andarapa deben estar en el rango de altitud de $2,000$ a $3,800$ m s.n.m.
- **RN-05**: Los lotes con labores registradas no se eliminan físicamente; se marcan con `status = 'ELIMINADO_LOGICO'`.

---

## 6. Protocolo de Trabajo para el Agente AI

1. **Consulta de Contratos Primero**: Antes de crear o editar cualquier pantalla o servicio, revisa los tipos en `packages/contracts/src/`.
2. **Tipado Estricto**: Cero uso de `any`. Si un tipo no existe, agrégalo formalmente a los contratos compartidos.
3. **No Romper la Simetría Dual-Backend**: Si agregas una funcionalidad a `server/` (Bun+Hono), asegúrate de que el contrato sea compatible con `functions/` (Cloudflare Durable Objects).
4. **Verificación de Idempotencia**: Cada nuevo tipo de acción en `ClientAction` debe tener su correspondiente caso en el reductor `applyOutbox` del cliente y en el despachador `processClientAction` del backend.

---

## 7. Directiva de Diseño e Interfaz de Usuario: PROHIBICIÓN TOTAL DE EMOJIS

- **PROHIBICIÓN ESTRICTA DE EMOJIS**: Queda terminantemente prohibido el uso de caracteres emoji (ejemplos: iconos gráficos de frutas, plantas, personas, herramientas, símbolos, etc.) en cualquier parte de la interfaz de usuario, títulos, botones, badges, modales, logs visibles o estados de la aplicación.
- **Estándar Visual Profesional**:
  - Toda simbología visual debe implementarse exclusivamente mediante **iconografía vectorial profesional** (usando librerías oficiales como `@expo/vector-icons`: Ionicons, MaterialIcons, Feather, Lucide) o badges tipográficos limpios con estados de color sobrios y accesibles.
  - La interfaz debe reflejar rigurosidad técnica y agronómica de nivel empresarial (Enterprise Agritech UI), siguiendo la jerarquía visual, espaciados y componentes establecidos en el Design System de Stitch MCP.

---

## 8. Normas de Seguridad Inmutables

1. **Almacenamiento de Contraseñas (Hashing Obligatorio)**:
   - Nunca guardar contraseñas en texto plano bajo ninguna circunstancia.
   - Toda contraseña de usuario debe almacenarse utilizando `bcrypt` (mínimo 10 rondas de salt) tanto en `server/` como en `functions/`.
   - Se prohíben las comparaciones directas en SQL (`password = $1`); la validación debe realizarse exclusivamente mediante `bcrypt.compare`.

2. **Gestión de Secretos y Cero Credenciales por Defecto**:
   - Queda terminantemente prohibido escribir secretos (llaves privadas, `JWT_SECRET`, credenciales de base de datos) o contraseñas por defecto dentro del código fuente.
   - Todo secreto debe configurarse e inyectarse exclusivamente mediante variables de entorno válidas tanto en VPS como en Edge.

3. **Validación Simétrica de Autenticación (Dual-Backend)**:
   - Toda ruta o procedimiento autenticado debe verificar y validar formalmente el token JWT de forma simétrica en **ambos** backends (`server/` en Hono VPS y `functions/` en Cloudflare Workers / Durable Objects).
   - No se permite asumir que un backend actúa como proxy confiable sin re-validar el token.

4. **Aislamiento Transaccional y Deduplicación en Sincronización**:
   - Cada acción individual procesada dentro de la sincronización por lotes (`POST /api/sync`) debe aislarse mediante `SAVEPOINT` transaccional (`SAVEPOINT action_sp_${index}`).
   - Ante un fallo o rechazo de una acción, se debe ejecutar `ROLLBACK TO SAVEPOINT` para evitar abortar la transacción completa del lote.
   - Toda acción rechazada debe responder con `ok: false` y su clasificación explícita en `errorKind` (ej. `'validation'`, `'foreign_key'`, `'conflict'`, `'database'`), garantizando que los lotes sean atómicos por acción e idempotentes.

