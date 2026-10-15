# AGRONEX

Sistema Multiplataforma de Trazabilidad y Gestion Agricola para Palto Hass en el Distrito de Andarapa (Andahuaylas, Apurimac, Peru).

AGRONEX es una plataforma tecnologica disenada para operar en condiciones de conectividad nula o intermitente en valles interandinos. Proporciona a los productores y administradores una herramienta integral de registro de cuaderno de campo, georreferenciacion de parcelas, pasaportes digitales de trazabilidad publica mediante codigos QR y gestion cientifica de variables agronomicas y de investigacion.

---

## Arquitectura

El sistema esta construido bajo un diseno modular y tolerante a fallos, articulado en torno a cinco pilares de ingenieria de software:

### 1. Estructura de Monorepo
El repositorio utiliza workspaces nativos de Bun para compartir tipos, logica y contratos de forma estricta:

- `packages/contracts`: Paquete agnostico que define el modelo de dominio, esquemas de validacion Zod, tipos TypeScript compartidos y el reductor funcional puro de sincronizacion optimista.
- `server`: Backend principal para servidores dedicados (VPS) desarrollado con Bun v1.2+, Hono v4 y PostgreSQL 17 con cliente nativo `pg`.
- `functions`: Backend serverless edge desplegable en Cloudflare Workers con Durable Objects (`AgronexStore`), manteniendo simetria de contratos con el backend VPS.
- `expo`: Aplicacion cliente multiplataforma desarrollada con Expo SDK 54 / React Native 0.81.5 y Expo Router v6, compilable como aplicacion Android (APK) y Web SPA de alto rendimiento.

### 2. Motor Offline-First Radical (Snapshot + Outbox)
Para garantizar 0 ms de latencia visual y permitir el trabajo continuo en zonas sin cobertura celular en Andarapa:
- **Cero Bloqueo de Red**: Las mutaciones realizadas por el productor en campo no ejecutan llamadas de red bloqueantes (`await fetch`). Cada accion se almacena inmediatamente en memoria y se persiste en `AsyncStorage` particionado por DNI (`agro_snap_v1_{dni}`).
- **Reduccion Funcional Pura**: La vista del cliente se proyecta de manera inmutable mediante la funcion pura `applyOutbox(snapshot, outbox, user)` ubicada en `packages/contracts/src/sync.ts`.
- **Reconciliacion y Purga**: Tras una sincronizacion exitosa, el servidor retorna el `Snapshot` canónico consolidado y el cliente purga unicamente las acciones confirmadas con `ok: true`.

### 3. Canal Unico de Mutaciones (POST /api/sync)
- No existen endpoints REST convencionales de creacion o edicion individual (como `POST /api/activities` o `PUT /api/parcels`).
- Todas las operaciones del cliente se envian en lote a `POST /api/sync` dentro de una estructura `{ actions: ClientAction[], presence: ... }`.
- **Idempotencia Transaccional**: El backend procesa cada accion dentro de una transaccion atomica `withTx(async client => ...)`. Si el identificador `action.id` (UUID v4) ya existe en la tabla `applied_actions`, se confirma inmediatamente sin duplicar inserciones.

### 4. Backend Dual
- **VPS Autonomo (`server`)**: Diseñado para despliegue en infraestructura propia mediante Bun y PostgreSQL 17, optimizado para alto volumen de almacenamiento local de evidencias fotograficas (`/uploads`).
- **Edge Serverless (`functions`)**: Diseñado para distribucion global en Cloudflare Workers y Durable Objects, garantizando coordinacion distribuida con el actor `AgronexStore`.

### 5. Frontend Multiplataforma y Sistema de Diseno Oficial
- **Expo SDK 54 / React Native 0.81.5 (New Architecture)**: Provee una base de codigo unificada para dispositivos moviles Android e iOS, asi como para navegadores web de escritorio y tablets (Web SPA).
- **Expo Router v6**: Enrutamiento declarativo basado en sistema de archivos (`expo/app/`).
- **Sistema de Diseno "Andean Botanical Precision"**: Sistema de diseno sobrio, minimalista y de alta precision tecnica (inspirado en Linear y Things 3), adaptado a la realidad del palto Hass en Andarapa. Documentado exhaustivamente en `DESIGN.md` y `CLAUDE.md`.
- **Tokens y Soporte Dual Light / Dark**:
  - Paleta neutra de 11 pasos (`neutral-50` a `neutral-950`), verde botanico institucional (`#1F6B43`) y colores semanticos agronomicos (`harvest`, `irrigation`, `pruning`, `danger`, `warning`, `success`) con contraste verificado WCAG AAA/AA para lectura solar en campo.
  - Escala de espaciados de base 4px (0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64), bordes hairline de 1px sin sombras borrosas y breakpoints responsivos (`sm: 640`, `md: 768`, `lg: 1024`, `xl: 1280`).
- **Primitivas UI Accesibles (`expo/src/components/ui/`)**: Primitivas tipadas y accesibles (`Text`, `Box`, `Stack`, `Button`, `IconButton`, `Input`, `Card`, `Badge`, `Skeleton`, `Switch`, `EmptyState`, `DesktopSidebar`, `Header`) con areas tactiles minimas de 44x44px, estados hover y anillos de foco visibles en web.
- **Control de Tema Accesible (Light / Dark)**: Inicializacion por defecto en Modo Claro (`light`) para maxima legibilidad bajo radiacion solar andina, con boton accesible en `Header.tsx` (`sun` / `moon`), control de pie en `DesktopSidebar.tsx` y persistencia en AsyncStorage.
- **Iconografia Vectorial Unificada**: Prohibicion estricta y absoluta de caracteres emoji; toda la simbologia se implementa mediante `lucide-react-native` a traves del componente `Icon` con grosor de trazo uniforme (`strokeWidth: 1.5`).
- **Motion con Intencion**: Animaciones fluidas ejecutadas en el hilo de UI mediante `react-native-reanimated` v4 (resortes calibrados a 0.97 para pulsacion, skeletons con shimmer geometrico sin layout shift) respetando la accesibilidad de reduccion de movimiento (`useReducedMotion`).

### 6. Control de Acceso Basado en Roles (RBAC) y Modulos del Sistema
- **`productor`**: Acceso restringido estrictamente a sus parcelas, lotes y actividades (`ownProducerId`). Captura offline de cuaderno de campo y evidencias fotograficas.
- **`admin`**: Acceso integral al padron de productores, autorizacion de lotes, generacion de codigos QR, auditoria agronomica de actividades, modulo de investigacion cientifica (Pretest/Postest, matrices SPSS y exportaciones XLSX), y **Modulo de Configuracion del Sistema (`app/(admin)/settings.tsx`)**:
  - **Conmutacion de Entorno**: Alternancia segura entre Modo Pruebas / Demostracion ($N=14$ productores para tesis) y Modo Produccion Limpia con registro en `system_audit_logs`.
  - **Modo de Mantenimiento**: Activacion de mantenimiento programado con mensaje a productores (`POST /api/system/maintenance`); el backend pausa las mutaciones en campo de forma segura sin perdida de datos en outbox.
  - **Selector de Tema**: Claro, Oscuro o Automatico del Sistema.
  - **Retroalimentacion Acustica**: Conmutador accesible para activar/desactivar tonos de guardado y sincronizacion.
  - **Telemetria en Tiempo Real**: Estado de conexion PostgreSQL 17, runtime Bun 1.3.6 y latencia de API (`GET /api/health`).
- **`publico`**: Acceso de solo lectura sin autenticacion a la ruta `/trace/[token]` para consultar la ficha de trazabilidad y certificacion de origen del lote.

### 7. Nuevas Capacidades y Mejoras de Usabilidad (Andean Botanical Precision v2)
- **Pipeline Integral de Evidencias Fotograficas**:
  - Normalizacion automatica de zona horaria UTC a `America/Lima` en `server/src/sync/actions.ts`, erradicando el rechazo falso positivo por horario nocturno (RN-02).
  - Flexibilizacion de tipos MIME (`image/jpeg`, `image/png`, `image/jpg`, `image/pjpeg`) y cabeceras CORS (`Access-Control-Allow-Origin: *`) en `/api/upload/:id` y `/uploads/:lotId/:file`.
  - Resolucion canonica de URLs absolutas con `resolveMediaUrl(url)` en `expo/src/utils/mediaUrl.ts` para despliegue simultaneo en Expo Web y React Native.
  - Reconciliacion automatica en `cachedSnapshot.evidences` tras subida exitosa (`UPLOADED` y `remoteUrl`).
  - Selector de fotos desde galeria (`launchImageLibraryAsync`) y camara en cuaderno de campo (`register-activity.tsx`).
- **Navegacion Movil de Administrador (Bottom Navigation Bar)**:
  - Barra inferior fija de 64px con 5 destinos para pantallas estrechas (<1024px) en `app/(admin)/_layout.tsx`: Inicio, Productores, Parcelas, Lotes y panel deslizable Mas (con accesos a Usuarios, Investigacion y Configuracion).
- **Geolocalizacion GPS y Catastro Interactivo con Mapas**:
  - Integracion con `expo-location` para solicitud de permisos con explicacion contextual en Andarapa.
  - Chip de telemetria de precision satelital (`GpsAccuracyChip`) que muestra el margen de error en metros.
  - Selector interactivo con mapa (`LocationPickerModal`) basado en Leaflet / OpenStreetMap en Web y selector georreferenciado en movil.
- **Clima en Tiempo Real y Resiliencia Offline**:
  - Consulta a la API abierta de Open-Meteo sin llaves privadas para coordenadas de Andarapa (`-13.5823`, `-73.3541`).
  - Tarjeta meteorologica (`WeatherCard`) con temperatura, estado del cielo, humedad, velocidad de viento y marca temporal.
  - Persistencia automatica en `AsyncStorage` (`@agronex_weather_cache`) y visualizacion clara con insignia de datos en cache sin conexion.
- **Guia Interactiva de Primer Uso (Onboarding Adaptativo)**:
  - Recorrido paso a paso adaptado por rol (`OnboardingGuideModal`) con explicaciones de cuaderno de campo, fotos y modo offline (Productor) o consola ejecutiva, padron, parcelas y pasaportes QR (Administrador).
  - Persistencia del estado en `AsyncStorage` con boton de omision y reinicio desde el perfil de usuario.
- **Micro-interacciones y Retroalimentacion Acustica Opcional**:
  - Sintesis de tonos discretos (Web Audio API / haptics) para confirmacion de guardado offline y sincronizacion exitosa, desactivados por defecto.
  - Presets de resorte Reanimated de pulsacion (escala 0.97) que colapsan a escala fija 1.0 si `useReducedMotion()` esta activo.

### 8. Reglas de Negocio Agronomicas (Palto Hass Andarapa)
- **RN-01**: El codigo de lote (ej: `LOTE-AND-001`) y el identificador `qrToken` (UUID v4) son estrictamente inmutables.
- **RN-02**: Ninguna labor del cuaderno de campo (`activities`) puede registrarse con fecha futura (`date > todayKey` en zona horaria `America/Lima`).
- **RN-03**: En la labor de `COSECHA`, el porcentaje de materia seca (`dryMatterPercentage`) debe ser mayor o igual al 21.5% para autorizar lote de exportacion.
- **RN-04**: Las parcelas del distrito de Andarapa deben situarse en el rango altitudinal reglamentario de 2,000 a 3,800 m s.n.m.
- **RN-05**: Los lotes con labores registradas no se eliminan fisicamente; se procesan mediante eliminacion logica (`status = 'ELIMINADO_LOGICO'`).

---

## Requisitos

Para compilar, ejecutar y probar el proyecto se requiere el siguiente software en el entorno anfitrion:

- **Bun**: Version 1.2 o superior (gestor de paquetes principal y runtime del backend VPS).
- **PostgreSQL**: Version 17 (directamente en el sistema operativo o mediante contenedor Docker).
- **Node.js**: Version 20 LTS o superior (opcional, necesario si se compilan bundles nativos de Expo mediante herramientas de Node).
- **Docker y Docker Compose**: Opcional pero altamente recomendado para levantar la base de datos y la pila completa de desarrollo con un solo comando.

---

## Puesta en Marcha Local

### Opcion A: Entorno de Desarrollo Local con Bun y Docker (Recomendado)

1. **Clonar el repositorio**:
   ```bash
   git clone https://github.com/JoseLuisQL/agronex.git
   cd agronex
   ```

2. **Instalar dependencias del monorepo**:
   ```bash
   bun install
   ```

3. **Configurar variables de entorno**:
   Copie la plantilla `.env.example` en la raiz y en los directorios de los componentes correspondientes:
   ```bash
   # En Windows PowerShell
   Copy-Item .env.example server\.env
   Copy-Item .env.example expo\.env

   # En Linux / macOS / Git Bash
   cp .env.example server/.env
   cp .env.example expo/.env
   ```

4. **Iniciar la base de datos PostgreSQL 17**:
   Levante el contenedor de base de datos definido en `docker-compose.yml`:
   ```bash
   docker compose up -d agronex-db
   ```
   El contenedor aplicara automaticamente el script `server/src/schema.sql` durante la inicializacion.

   *Nota para PostgreSQL local sin Docker*: Cree la base de datos `agronex_db` y ejecute el schema:
   ```bash
   psql -U postgres -d postgres -c "CREATE DATABASE agronex_db;"
   psql -U postgres -d agronex_db -f server/src/schema.sql
   ```

5. **Aprovisionar los usuarios de prueba (Administrador y Productores)**:
   Para crear o actualizar al superadministrador (`10000001`):
   ```bash
   bun run seed:admin -- --dni 10000001 --name "Ing. Administrador Agricola" --password "DemoPassword2026"
   ```
   *Opcional — Sembrar el padron completo de 14 productores, parcelas, lotes QR y evaluaciones SPSS*:
   ```bash
   # En Windows PowerShell
   $env:SEED_PRODUCER_PASSWORD="DemoPassword2026"; bun run server/src/seedAll.ts

   # En Linux / macOS / Git Bash
   SEED_PRODUCER_PASSWORD="DemoPassword2026" bun run server/src/seedAll.ts
   ```

6. **Iniciar el servidor backend VPS**:
   ```bash
   bun run dev:server
   ```
   El servidor Hono iniciara en modo observador (`--watch`) en `http://localhost:3000`.
   Verifique la salud del backend en `http://localhost:3000/api/health`.

7. **Iniciar el cliente frontend**:
   - Para ejecutar la aplicacion web (Web SPA en navegador):
     ```bash
     bun run dev:web
     ```
   - Para iniciar el entorno Expo Metro (Android / Web / Dispositivo fisico):
     ```bash
     bun run dev:expo
     ```

### Opcion B: Despliegue Completo con Docker Compose

Si desea ejecutar la totalidad de los servicios (PostgreSQL 17, Backend API Hono y Web SPA en Nginx) en contenedores:

```bash
# Construir y levantar todos los servicios en segundo plano
docker compose up -d --build

# Monitorear logs de los servicios
docker compose logs -f

# Detener los servicios
docker compose down
```

Accesos en Docker Compose:
- **Web SPA**: `http://localhost:8080`
- **Backend API**: `http://localhost:3000`
- **PostgreSQL 17**: `localhost:5432`

---

## Variables de Entorno

A continuacion se detallan todas las variables de configuracion del sistema. El archivo `.env.example` en la raiz provee una plantilla lista para usar.

| Variable | Descripcion | Valor por Defecto | Componente |
|---|---|---|---|
| `PORT` | Puerto HTTP donde escucha el backend VPS Hono | `3000` | `server`, `docker` |
| `NODE_ENV` | Entorno de ejecucion (`development`, `production`, `test`) | `development` | `server`, `docker` |
| `DATABASE_URL` | Cadena de conexion PostgreSQL con credenciales | `postgresql://agronex:agronex_pass@localhost:5432/agronex_db` | `server` |
| `CORS_ORIGINS` | Lista blanca de origenes web permitidos separados por coma | `http://localhost:8080,http://localhost:8081` | `server`, `functions`, `docker` |
| `UPLOADS_DIR` | Directorio en disco para evidencias fotograficas | `./uploads` (`/app/uploads` en Docker) | `server`, `docker` |
| `PUBLIC_TRACE_URL`| URL base para el pasaporte de trazabilidad publica QR | `http://localhost:8080/trace/` | `server`, `docker` |
| `POSTGRES_USER` | Usuario de base de datos PostgreSQL | `agronex` | `docker`, local |
| `POSTGRES_PASSWORD`| Contrasena del usuario de base de datos | `agronex_pass` | `docker`, local |
| `POSTGRES_DB` | Nombre de la base de datos relacional | `agronex_db` | `docker`, local |
| `POSTGRES_PORT` | Puerto de escucha de PostgreSQL expuesto al host | `5432` | `docker`, local |
| `WEB_PORT` | Puerto expuesto para el contenedor Web SPA | `8080` | `docker` |
| `EXPO_PUBLIC_API_URL`| URL del backend que consumira la aplicacion Expo | `http://localhost:3000` | `expo` |
| `ADMIN_DNI` | DNI de 8 digitos para aprovisionamiento con `seed:admin` | Opcional | `server` (CLI/Script) |
| `ADMIN_NAME` | Nombre completo para aprovisionamiento con `seed:admin` | Opcional | `server` (CLI/Script) |
| `ADMIN_PASSWORD` | Contrasena inicial (minimo 8 car.) para `seed:admin` | Opcional | `server` (CLI/Script) |
| `ADMIN_PHONE` | Telefono celular opcional para `seed:admin` | Opcional | `server` (CLI/Script) |
| `SEED_PRODUCER_PASSWORD`| Contrasena (minimo 8 car.) asignada a los productores del sembrado integral `server/src/seedAll.ts`. Obligatoria para ese script | Sin defecto (obligatoria) | `server` (CLI/Script) |
| `ENABLE_DEMO_SEED` | `"1"` habilita el sembrado de usuarios demo de evaluacion en el backend Edge | `"0"` (desactivado) | `functions` (wrangler) |
| `EXPO_PUBLIC_ENABLE_DEMO_ACCESS` | `"1"` muestra los botones de acceso rapido demo en la pantalla de login | `"0"` (desactivado) | `expo` |

Nota de seguridad (Norma 8.2): no existen credenciales por defecto en el codigo. `DATABASE_URL` es obligatoria para el backend VPS y `seed.sql` es exclusivo del desarrollo local con Docker. Los accesos demo (login rapido y sembrado Edge) permanecen ocultos salvo que se activen explicitamente con las banderas anteriores.

---

## Tests

El proyecto implementa una amplia suite de pruebas unitarias y de integracion que cubren validacion de contratos, reduccion funcional optimista, transacciones PostgreSQL, idempotencia, hashing seguro y compatibilidad serverless edge:

```bash
# Ejecutar todas las suites de prueba del monorepo
bun test

# Ejecutar pruebas exclusivas del paquete de contratos (dominio, Zod, reductor outbox)
bun run test:contracts

# Ejecutar pruebas del backend VPS (Hono, rutas, auth, sincronizacion, uploads, seed)
bun run test:server

# Ejecutar pruebas del backend serverless edge (Cloudflare Durable Objects)
bun run test:functions

# Ejecutar pruebas de la aplicacion Expo
bun run test:expo
```

### Verificacion de Tipos Estaticos (Typecheck)
Para validar la integridad de tipos en todos los workspaces sin emitir archivos JavaScript:
```bash
bunx tsc --noEmit
```

---

## Base de Datos

El almacenamiento relacional reside en **PostgreSQL 17**. La interaccion con la base de datos se realiza mediante el cliente nativo `pg` (sin ORMs pesados) utilizando el helper transaccional atomico `withTx`:

```typescript
import { withTx } from './db';

await withTx(async (client) => {
  await client.query('UPDATE ...', [...]);
  await client.query('INSERT ...', [...]);
});
```

### Tablas Principales (`server/src/schema.sql`)

1. **`applied_actions`**:
   - Registro de deduplicacion e idempotencia para el motor Offline-First.
   - Columnas: `id` (UUID, llave primaria que coincide con `action.id`), `user_id` (UUID), `action_type` (VARCHAR), `applied_at` (TIMESTAMP).
2. **`users`**:
   - Cuentas de usuario y credenciales de acceso con hashing criptografico `bcrypt` (12 rondas de salt).
   - Columnas: `id` (UUID), `dni` (VARCHAR 8 unico), `password_hash`, `name`, `phone`, `role` (`'admin'` o `'productor'`), `is_active`, `must_change_password`, `created_at`.
3. **`sessions`**:
   - Gestion de sesiones activas identificadas mediante tokens `X-AGRO-Token`.
   - Columnas: `token` (UUID), `user_id`, `created_at`, `expires_at`.
4. **`producers`**:
   - Padron oficial de productores de palto Hass de Andarapa.
   - Columnas: `id` (UUID), `user_id` (UUID unico con llave foranea a `users`), `community`, `sector`, `status` (`'ACTIVO'` o `'INACTIVO'`), `created_at`.
5. **`parcels`**:
   - Parcelas agricolas georreferenciadas con restriccion de altitud RN-04.
   - Columnas: `id` (UUID), `producer_id` (UUID), `name`, `latitude`, `longitude`, `altitude_msnm` (CHECK entre 2000 y 3800), `total_area_m2`, `irrigation_type`, `status`, `created_at`.
6. **`lots`**:
   - Lotes agronomicos de cultivo de palto Hass.
   - Columnas: `id` (UUID), `parcel_id` (UUID), `producer_id` (UUID), `code` (VARCHAR unico), `variety` (`'HASS'`), `rootstock`, `tree_count`, `year_planted`, `area_m2`, `qr_token` (UUID inmutable RN-01), `is_public_trace_active`, `status` (`'ACTIVO'`, `'INACTIVO'`, `'ELIMINADO_LOGICO'` RN-05), `created_at`.
7. **`activities`**:
   - Cuaderno de campo digital con las 7 labores agronomicas reglamentarias.
   - Columnas: `id` (UUID), `lot_id` (UUID), `producer_id` (UUID), `type` (VARCHAR), `date` (DATE no futura RN-02), `description`, `specific_data` (JSONB con parametros tecnicos y materia seca RN-03), `is_audited`, `audited_by`, `deleted_at`, `deleted_by`, `delete_reason`, `created_at`.
8. **`evidences`**:
   - Registro de fotografias y evidencias recolectadas en campo.
   - Columnas: `id` (UUID), `activity_id` (UUID con `ON DELETE RESTRICT`), `lot_id` (UUID), `remote_url` (URL de descarga servida en `/api/upload/:id/file`), `upload_status` (`'PENDING'`, `'UPLOADED'`, `'FAILED'`), `caption`, `captured_at`, `uploaded_at`.
9. **`research_assessments`**:
   - Evaluaciones cientificas del estudio de investigacion en Andarapa (muestra N=14 / N=60).
   - Columnas: `id` (UUID), `producer_id` (UUID), `instrument_type`, `phase` (`'PRETEST'` o `'POSTEST'`), `responses` (JSONB), `total_score`, `evaluated_at`, `evaluated_by`.

El script DDL idempotente se ubica en `server/src/schema.sql`.

---

## Usuarios Iniciales y Credenciales de Prueba

El sistema provee herramientas de aprovisionamiento idempotentes para inicializar tanto al usuario administrador como al padron completo de 14 productores de prueba con sus parcelas, lotes QR y evaluaciones cientificas.

### 1. Credenciales Principales de Acceso (Demo / Desarrollo Local)

Al inicializar los datos de prueba (`seedAll.ts`, `seed.sql`, modo Edge Demo con `ENABLE_DEMO_SEED=1`, o acceso rapido con `EXPO_PUBLIC_ENABLE_DEMO_ACCESS=1`), las cuentas principales para iniciar sesion son:

| Rol | DNI | Contrasena de Prueba | Nombre / Titular | Alcance |
|---|---|---|---|---|
| **Administrador** (`admin`) | `10000001` | `DemoPassword2026` *(o `AdminPassAndarapa2026*` si se usa `.env` con `seed:admin`)* | Ing. Administrador Agricola | Acceso total: padron de productores, catastro de parcelas, emision de lotes QR, auditoria de evidencias y matriz cientifica SPSS |
| **Productor Principal** (`productor`) | `20000002` | `DemoPassword2026` | Don Fortunato Quispe Condori | Acceso a sus parcelas (`Parcela Chuspi Alta`), lotes (`LOTE-AND-001`) y registro offline de cuaderno de campo |

> **Nota para Modo Offline**: Los DNIs `10000001` y `20000002` cuentan tambien con semilla local preconfigurada en `expo/src/sync/initialSeed.ts` para pruebas sin conexion a internet.

### 2. Sembrado Completo del Padron (Admin + 14 Productores)

Para cargar en PostgreSQL al Administrador (`10000001`) junto con los **14 productores del estudio**, sus parcelas, lotes con codigo QR y evaluaciones Pretest/Postest, ejecute:

```bash
# En Windows PowerShell
$env:SEED_PRODUCER_PASSWORD="DemoPassword2026"; bun run server/src/seedAll.ts

# En Linux / macOS / Git Bash
SEED_PRODUCER_PASSWORD="DemoPassword2026" bun run server/src/seedAll.ts
```

Con este comando quedan habilitadas las siguientes 14 cuentas con rol `productor` (todas con la contrasena definida en `SEED_PRODUCER_PASSWORD`, ej. `DemoPassword2026`):

| N° | DNI | Productor | Comunidad / Sector | Lote Asignado | Token QR Publico (`/trace/[token]`) |
|---|---|---|---|---|---|
| 1 | `20000002` | Don Fortunato Quispe Condori | Huancas / Chuspi | `LOTE-AND-001` | `55555555-5555-4555-8555-555555555555` |
| 2 | `20000003` | Benancio Alcarraz Rojas | Huancas / Centro | `LOTE-AND-002` | `55555555-5555-4555-8555-555555555556` |
| 3 | `20000004` | Saturnino Cardenas Vega | Chuspi / Valle Alto | `LOTE-AND-003` | `55555555-5555-4555-8555-555555555557` |
| 4 | `20000005` | Teofila Mendoza Palomino | Chuspi / El Mirador | `LOTE-AND-004` | `55555555-5555-4555-8555-555555555558` |
| 5 | `20000006` | Celedonio Huaman Bendezu | Andarapa Centro / San Martin | `LOTE-AND-005` | `55555555-5555-4555-8555-555555555559` |
| 6 | `20000007` | Justina Vivanco Barrientos | Andarapa Centro / Santa Rosa | `LOTE-AND-006` | `55555555-5555-4555-8555-555555555560` |
| 7 | `20000008` | Flabio Gomez Altamirano | Tullpay / Bajo | `LOTE-AND-007` | `55555555-5555-4555-8555-555555555561` |
| 8 | `20000009` | Primitiva Carrasco Lima | Tullpay / Alto | `LOTE-AND-008` | `55555555-5555-4555-8555-555555555562` |
| 9 | `20000010` | Bonifacio Pillaca Perez | Illanya / Sector 1 | `LOTE-AND-009` | `55555555-5555-4555-8555-555555555563` |
| 10 | `20000011` | Herminia Gutierrez Ramos | Illanya / Sector 2 | `LOTE-AND-010` | `55555555-5555-4555-8555-555555555564` |
| 11 | `20000012` | Nemesio Saune Ccahuana | Huancas / Cuchicancha | `LOTE-AND-011` | `55555555-5555-4555-8555-555555555565` |
| 12 | `20000013` | Rosalia Yupanqui Allcca | Chuspi / La Florida | `LOTE-AND-012` | `55555555-5555-4555-8555-555555555566` |
| 13 | `20000014` | Wenceslao Cuadros Meza | Andarapa Centro / Progreso | `LOTE-AND-013` | `55555555-5555-4555-8555-555555555567` |
| 14 | `20000015` | Epifania Miranda Valenzuela | Tullpay / Pampa | `LOTE-AND-014` | `55555555-5555-4555-8555-555555555568` |

### 3. Creacion o Actualizacion Individual del Administrador (`seed:admin`)

El script `server/scripts/seed-admin.ts` permite crear o actualizar exclusivamente la cuenta de administrador:

```bash
# Modo Interactivo (solicita DNI, nombre y contrasena por consola)
bun run seed:admin

# Mediante argumentos CLI
bun run seed:admin -- --dni 10000001 --name "Ing. Administrador Agricola" --password "DemoPassword2026" --phone 987654321

# Mediante variables de entorno
ADMIN_DNI=10000001 ADMIN_NAME="Ing. Administrador Agricola" ADMIN_PASSWORD="DemoPassword2026" bun run seed:admin
```

*Nota de Seguridad*: Ninguna contrasena real o de entornos de produccion se versiona en el repositorio. En despliegues productivos, utilice siempre contrasenas robustas mediante `bun run seed:admin`.

---

## Flujo de Contribucion

Para mantener la estabilidad arquitectonica y la integridad del codigo fuente, todas las contribuciones deben seguir el siguiente flujo de trabajo:

### 1. Ramas y Flujo Git
- Cree una rama especifica a partir de `master` siguiendo la convencion de nomenclatura del proyecto:
  ```bash
  git checkout -b <tu-usuario>/p<prioridad>-<tipo>-<descripcion-corta>
  # Ejemplo:
  git checkout -b JoseLuisQL/p3-docs-crear-readme-md
  ```
- Nunca realice commits directamente sobre la rama `master`.

### 2. Convencion de Commits
Los mensajes de commit deben seguir el estandar de **Conventional Commits**:
- `feat(<modulo>): descripcion clara de la nueva funcionalidad`
- `fix(<modulo>): correccion de defecto o bug verificado`
- `docs(<modulo>): cambios exclusivos en documentacion`
- `test(<modulo>): adicion o modificacion de suites de prueba`
- `refactor(<modulo>): refactorizacion de codigo sin cambio de comportamiento`
- `ci(<modulo>): cambios en pipelines o flujos de integracion continua`

Ejemplo:
```bash
git commit -m "docs(readme): agregar guia de arquitectura y puesta en marcha local (Issue #8)"
```

### 3. Chequeos Requeridos Antes de Solicitar Revision (PR)
Antes de abrir un Pull Request, ejecute y verifique exitosamente los siguientes comandos:

1. **Verificacion de Tipos (TypeScript)**:
   ```bash
   bunx tsc --noEmit
   ```
   Debe completar con 0 errores de tipado. El uso de `any` no justificado esta estrictamente prohibido.

2. **Suite de Pruebas Automatizadas**:
   ```bash
   bun test
   ```
   Todas las pruebas unitarias y de integracion deben finalizar en estado exitoso.

3. **Cumplimiento Estricto de la Regla Anti-Emojis (Regla 7 de AGENTS.md)**:
   Queda terminantemente prohibido el uso de caracteres emoji en cualquier parte del codigo fuente, interfaces de usuario, logs de consola, mensajes de commit o documentacion.

---

## 8. Documentacion de Desarrollo de Software XP (DOCX y PDF)

El proyecto cuenta con la documentacion academica completa de ingenieria de software desarrollada bajo la metodologia **Extreme Programming (XP)**, homologada con el estandar de tesis de la **Universidad Nacional Jose Maria Arguedas (UNAJMA)**:

### Entregables Principales:
- `AGRONEX_Desarrollo_Software_XP.docx`: Documento editable en Microsoft Word OpenXML, estructurado segun **APA 7ma Edicion** (papel US Letter, margenes de 1 pulgada, tipografia Times New Roman 12 pt, interlineado doble, sangria de 0.5 pulgadas, tablas de 3 lineas y fichas de historias de usuario en cuadricula formal XP Grid).
- `AGRONEX_Desarrollo_Software_XP.pdf`: Documento final exportado mediante el motor nativo de **Microsoft Word 16.0 COM Automation** (53 paginas, 19 tablas academicas, 28 figuras tecnicas vectoriales y de 300 DPI, capa de texto buscable y paginacion continua centrada).

### Estructura del Documento:
1. **Portada Institucional UNAJMA**: Facultad de Ingenieria, Escuela Profesional de Ingenieria de Sistemas, titulo formal, vinculacion a la tesis de impacto en Andarapa 2026, y campos de autor y asesor.
2. **Introduccion Metodologica**: Justificacion de Extreme Programming (XP) en el entorno agrotecnologico andino y Figura 1 (Ciclo de vida XP).
3. **Seccion 1. Planificacion (Fase 1 XP)**: Requerimientos funcionales RF-001 a RF-016 (Tabla 1), no funcionales bajo ISO/IEC 25010 (Tabla 2), matriz RBAC de roles (Tabla 3), catalogo de 12 historias de usuario (Tabla 4), fichas detalladas de HU-01, HU-03, HU-07, HU-08 y HU-12 en cuadricula XP Grid con criterios Gherkin (Tablas 5 a 9), plan de 5 iteraciones de 2 semanas (Tabla 10) y diagrama de casos de uso general UML (Figura 2).
4. **Seccion 2. Diseno (Fase 2 XP)**: Metafora del sistema ("El Cuaderno de Campo Digital y Pasaporte Agricola Vivo"), arquitectura por componentes y capas (Figuras 3 y 4), diagramas de actividad y secuencia de registro offline y sincronizacion atomica con savepoints (Figuras 5 a 8), modelos de base de datos conceptual, logico relacional 3FN y fisico en PostgreSQL 17 (Figuras 9 a 11), tipos ENUM (Tabla 11), diccionarios de datos detallados (Tablas 12 a 14) y relaciones por llave foranea (Tabla 15).
5. **Seccion 3. Codificacion (Fase 3 XP)**: Practicas tecnicas XP, stack tecnologico integral (Tabla 16), arboles de estructura de backend y frontend (Figuras 12 y 13), fragmentos de codigo fuente explicados en sintaxis Monokai y marco macOS (Figuras 14 a 17), y catalogo ilustrado de las 9 interfaces de usuario con capturas reales del sistema a 300 DPI (Figuras 18 a 26).
6. **Seccion 4. Pruebas (Fase 4 XP)**: Resumen cuantitativo de la bateria de 623 pruebas en Bun Test con 100% de aprobacion (Tabla 17), codigo de prueba unitaria de reductor optimista (Figura 27), 8 verificaciones de seguridad y robustez de la API REST (Tabla 18), y pruebas de aceptacion de campo con productores en Andarapa (Tabla 19).
7. **Seccion 5. Despliegue (Fase 5 XP)**: Diagrama de despliegue de infraestructura UML (Figura 28), los 5 pilares de produccion virtualizada (Docker, Bun/Hono, PostgreSQL 17, Cloudflare Edge DO, Traefik SSL, Android APK y Web SPA), conclusiones de ingenieria y lecciones aprendidas.
8. **Referencias Bibliograficas**: Normas APA 7ma edicion con sangria francesa de 0.5 pulgadas.

### Comandos de Regeneracion y Auditoria:
```bash
# 1. Regenerar las 28 figuras tecnicas a 300 DPI
python scripts/generate_all_figures.py

# 2. Ensamblar el documento DOCX con formato APA 7
python scripts/build_agronex_docx.py

# 3. Exportar a PDF mediante Word COM Automation
python scripts/export_agronex_pdf.py

# 4. Ejecutar auditoria integral de calidad editorial
python scripts/verify_agronex_document.py
```

---

## 9. Manuales de Usuario Oficiales (DOCX / PDF)

El sistema AGRONEX cuenta con manuales de usuario oficiales completos e ilustrados, orientados a los dos perfiles de usuario y desarrollados bajo los principios del sistema de diseno Andean Botanical Precision. Ambos manuales estan disponibles tanto en formato editable Microsoft Word OpenXML (`.docx`) como en formato de distribucion final (`.pdf`) generado mediante automatizacion COM de Microsoft Word:

### Entregables Principales:

1. **Manual de Usuario del Productor Agricola (Plataforma Movil)**:
   - **Rutas Relativas**: `manuales/Manual_Usuario_Productor.docx` y `manuales/Manual_Usuario_Productor.pdf`.
   - **Perfil de Usuario**: Productor agricola de palto Hass en comunidades campesinas de Andarapa (Huancas, Chuspi, Tullpay, Illanya, Andarapa Centro).
   - **Especificaciones de Resolucion**: 100% movil (viewport smartphone vertical de 390 x 844 px).
   - **Extension y Metricas**: 23 paginas continuas (0 paginas en blanco), 14 capturas de pantalla reales anotadas con 4 llamadas tecnicas por imagen (56 llamadas en total) y 4,591 palabras.
   - **Contenido Destacado**: Inicio de sesion y seleccion de rol, navegacion del panel principal y clima en tiempo real de Andarapa, ficha de lote y pasaporte QR inmutable (RN-01), registro offline paso a paso de las 7 labores agronomicas, validacion de fecha no futura (RN-02), umbral de materia seca exportable (>= 21.5%, RN-03), resiliencia de la cola local sin conexion (Outbox con 0 ms de latencia), sincronizacion y cierre seguro de sesion.

2. **Manual de Usuario del Administrador (Consola Territorial y Cientifica)**:
   - **Rutas Relativas**: `manuales/Manual_Usuario_Administrador.docx` y `manuales/Manual_Usuario_Administrador.pdf`.
   - **Perfil de Usuario**: Administrador agronomo, directivo territorial o investigador cientifico.
   - **Especificaciones de Resolucion**: Consola de escritorio / Web Widescreen (viewport de 1440 x 900 px).
   - **Extension y Metricas**: 36 paginas continuas (0 paginas en blanco), 13 capturas de pantalla reales anotadas con 4 llamadas tecnicas por imagen (52 llamadas en total), 26 tablas tecnicas y 6,958 palabras.
   - **Contenido Destacado**: Autenticacion administrativa y gobernanza RBAC, Consola Territorial con KPIs ejecutivos y auditoria en tiempo real, gestion del padron de productores agricolas, catastro y georreferenciacion de parcelas con validacion altitudinal de 2,000 a 3,800 m s.n.m. (RN-04), administracion de lotes y generacion de codigos QR bidimensionales (ISO/IEC 18004), gobernanza de cuentas y roles, modulo cientifico de investigacion (SPSS, evaluaciones Pretest y Postest N=14), configuracion del sistema (conmutacion Pruebas vs Produccion Limpia, modo mantenimiento HTTP 503 y telemetria de PostgreSQL 17 / Bun), trazabilidad publica (/trace/[token]) y auditoria de evidencias fotograficas.

### Calidad Editorial y Directivas Cumplidas:
- **Cero Emojis y Cero Em-Dashes**: Redaccion tecnica sobria y profesional que prohibe estrictamente caracteres emoji y guiones largos (em-dashes).
- **Campos Dinamicos Nativos de Word**: Indices generales (TOC), listas de figuras (TOF) y paginacion formal ("Pagina X de Y") generados con campos nativos de Microsoft Word OpenXML.
- **Seguridad**: Capturas de pantalla libres de credenciales expuestas, con contrasenas enmascaradas en los formularios de autenticacion.
- **Documentacion del Modulo**: Para detalles sobre la estructura de directorios (`capturas/`, `rendered/`, `scripts/`), dependencias de Python y el pipeline de regeneracion, consulte `manuales/README.md`.

### Comandos de Validacion Rapida:
```bash
# 1. Verificacion de higiene textual (sin emojis, sin em-dashes, sin secretos) y estructura
python manuales/scripts/verify_manuals.py

# 2. Verificacion de maquetacion visual (ausencia de paginas en blanco y ratios de densidad)
python manuales/scripts/check_layout_quality.py

# 3. Bateria exhaustiva de aserciones de validacion tecnica
python manuales/scripts/comprehensive_test.py
```


