<p align="center">
  <img src="expo/assets/images/logo-horizontal.png" alt="AGRONEX Logo" width="380" />
</p>

<h1 align="center">AGRONEX</h1>

<p align="center">
  <strong>Sistema Multiplataforma de Trazabilidad y Gestion Agricola para Palto Hass</strong><br>
  Distrito de Andarapa, Provincia de Andahuaylas, Region Apurimac, Peru (2,850 m s.n.m.)
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Runtime-Bun%201.2%2B-000000?style=flat-square&logo=bun&logoColor=white" alt="Bun" />
  <img src="https://img.shields.io/badge/Framework-Hono%20v4-E36002?style=flat-square&logo=hono&logoColor=white" alt="Hono" />
  <img src="https://img.shields.io/badge/Database-PostgreSQL%2017-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL 17" />
  <img src="https://img.shields.io/badge/Client-Expo%20SDK%2054-000020?style=flat-square&logo=expo&logoColor=white" alt="Expo SDK 54" />
  <img src="https://img.shields.io/badge/Mobile%20%26%20Web-React%20Native%200.81-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React Native" />
  <img src="https://img.shields.io/badge/Language-TypeScript%205.7-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Edge%20Backend-Cloudflare%20Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white" alt="Cloudflare Workers" />
  <img src="https://img.shields.io/badge/Architecture-Offline--First%20Radical-1F6B43?style=flat-square" alt="Offline-First" />
  <img src="https://img.shields.io/badge/Design%20System-Andean%20Botanical-1F6B43?style=flat-square" alt="Andean Botanical Precision" />
  <img src="https://img.shields.io/badge/Accessibility-WCAG%20AAA-success?style=flat-square" alt="WCAG AAA" />
  <img src="https://img.shields.io/badge/Tests-623%20Passing-brightgreen?style=flat-square" alt="Tests" />
  <img src="https://img.shields.io/badge/License-All%20Rights%20Reserved-red?style=flat-square" alt="License" />
</p>

---

## Indice de Contenidos

1. [Vision General y Contexto Territorial](#vision-general-y-contexto-territorial)
2. [Vitrina Visual del Sistema](#vitrina-visual-del-sistema)
3. [Pilares de Arquitectura de Software](#pilares-de-arquitectura-de-software)
4. [Estructura del Monorepo](#estructura-del-monorepo)
5. [Reglas de Negocio Agronomicas (RN-01 a RN-05)](#reglas-de-negocio-agronomicas-rn-01-a-rn-05)
6. [Gobernanza RBAC y Modulos del Sistema](#gobernanza-rbac-y-modulos-del-sistema)
7. [Padron Territorial y Cuentas de Demostracion](#padron-territorial-y-cuentas-de-demostracion)
8. [Puesta en Marcha Local](#puesta-en-marcha-local)
9. [Variables de Entorno](#variables-de-entorno)
10. [Despliegue de Produccion VPS y APK](#despliegue-de-produccion-vps-y-apk)
11. [Bateria de Pruebas y Aseguramiento de Calidad](#bateria-de-pruebas-y-aseguramiento-de-calidad)
12. [Documentacion de Ingenieria XP (Tesis UNAJMA)](#documentacion-de-ingenieria-xp-tesis-unajma)
13. [Manuales de Usuario Oficiales](#manuales-de-usuario-oficiales)
14. [Flujo de Contribucion y Estandares](#flujo-de-contribucion-y-estandares)
15. [Licencia y Propiedad Intelectual](#licencia-y-propiedad-intelectual)

---

## Vision General y Contexto Territorial

**AGRONEX** es una plataforma de software de grado empresarial desarrollada para resolver el desafio critico de trazabilidad fitosanitaria, registro de labores de campo y certificacion de origen del cultivo de palto (*Persea americana* cv. Hass) en el distrito de **Andarapa** (provincia de Andahuaylas, departamento de Apurimac, Peru).

### La Realidad del Campo Andino
- **Geografia**: Valle interandino a 2,850 m s.n.m. con parcelas distribuidas entre los 2,000 y 3,800 m s.n.m. (quebradas de Huancas, Chuspi, Tullpay, Illanya y Andarapa Centro).
- **Conectividad Nula o Intermitente**: Ausencia total de red de datos celular (3G/4G) en el fondo de las parcelas.
- **Radiacion Solar Extrema**: Lectura en pantallas moviles bajo luz solar andina directa que exige contrastes rigurosos (WCAG AAA).
- **Exigencia de Exportacion**: Estandares fitosanitarios internacionales (SENASA, GLOBALG.A.P.) y determinacion precisa de materia seca ($>= 21.5\%$) como criterio habilitante para la cosecha de exportacion.

### La Respuesta de Ingenieria
AGRONEX implementa una arquitectura **Offline-First Radical con cero latencia visual (0 ms)**: los productores registran labores, dosificaciones y fotografias en campo sin esperar confirmacion de red. Cada mutacion se aplica instantaneamente a traves de un reductor funcional puro, se almacena en una cola local persistente (`outbox`) y se reconcilia de forma atomica e idempotente con el servidor al detectar conexion.

---

## Vitrina Visual del Sistema

El sistema implementa el lenguaje visual **Andean Botanical Precision**, inspirado en la sobriedad y eficiencia de herramientas como Linear y Things 3.

### Consola de Administracion Territorial vs Cuaderno de Campo Movil

| Consola Territorial Widescreen (Administrador) | Cuaderno de Campo Smartphone (Productor) |
|---|---|
| ![Consola de Administrador](docs/evidence/producer-dashboard.png) | ![Dashboard Movil Productor](docs/evidence/producer-dashboard-mobile.png) |
| Vista ejecutiva con KPIs territoriales, padron de productores, auditoria en tiempo real y telemetria de PostgreSQL 17 / Bun. | Interfaz vertical optimizada para operacion con una mano a 2,850 m s.n.m., clima local y acceso inmediato a labores. |

### Ficha de Lote y Emision QR vs Pasaporte Publico de Trazabilidad

| Ficha Tecnica de Lote y Codigo QR Inmutable | Pasaporte Digital de Trazabilidad Publica (/trace/[token]) |
|---|---|
| ![Detalle de Lote y QR](docs/evidence/lot-detail-qr.png) | ![Pasaporte de Trazabilidad](docs/evidence/public-trace-passport.png) |
| Gestion catastral con calculo de densidad, portainjerto, arboles y generacion formal de QR (ISO/IEC 18004). | Ficha publica accesible sin autenticacion por consumidores y auditores internacionales con historial certificado. |

### Registro Resiliente de Labores vs Georreferenciacion con Mapas

| Cuaderno de Campo Digital (7 Labores Oficiales) | Selector Catastral de Coordenadas GPS y Altitud |
|---|---|
| ![Formulario de Registro](docs/evidence/register-activity-form.png) | ![Selector con Mapa](docs/evidence/map-picker-modal.png) |
| Registro estructurado de Cosecha, Riego, Abonamiento, Poda, Sanidad, Deshierbe y Analisis Foliar con fotos. | Georreferenciacion interactiva con Leaflet / OpenStreetMap y validacion altitudinal obligatoria (2,000-3,800 m s.n.m.). |

### Resiliencia Fuera de Linea vs Soporte Dual Modo Claro / Oscuro

| Cola Local Persistente sin Red (Outbox Resiliente) | Modo Oscuro Agronomico de Alto Contraste |
|---|---|
| ![Cola Fuera de Linea](docs/evidence/offline-queue-view.png) | ![Modo Oscuro](docs/evidence/dark-mode-view.png) |
| Visualizacion transparente de transacciones pendientes en cola local con 0 ms de latencia visual y reintentos automaticos. | Paleta neutra de 11 pasos, verde botanico (#1F6B43) y fondos adaptativos sin deslumbramiento nocturno. |

---

## Pilares de Arquitectura de Software

```mermaid
flowchart TD
    subgraph CLIENTE["Frontend Multiplataforma (Expo SDK 54 / React Native 0.81)"]
        UI["Interfaz de Usuario (Andean Botanical Precision)"]
        MEM["Memoria Volatil React (TanStack Query + Context)"]
        STORE["AsyncStorage Particionado por DNI (agro_snap_v1_dni)"]
        OUTBOX["Cola Outbox Local (Mutaciones Pendientes)"]
        REDUCER["Reductor Funcional Puro applyOutbox()"]
        
        UI -->|Accion de Campo| OUTBOX
        OUTBOX -->|Persistencia Inmediata| STORE
        OUTBOX -->|Proyeccion 0 ms| REDUCER
        STORE -->|Carga Inicial| REDUCER
        REDUCER -->|Vista Inmutable Actualizada| MEM
        MEM -->|Render Reactivo| UI
    end

    subgraph RED["Canal Unico de Sincronizacion"]
        OUTBOX -->|POST /api/sync en Lote| SYNC_ENDPOINT["POST /api/sync"]
    end

    subgraph BACKEND["Infraestructura Dual de Backend"]
        SYNC_ENDPOINT --> TX["Transaccion Atomica con Savepoints"]
        TX --> IDEMP{"action.id existe en applied_actions?"}
        IDEMP -- Si --> ACK["Confirmar { id, ok: true }"]
        IDEMP -- No --> EXEC["Ejecutar Mutacion SQL"]
        EXEC --> REG["Insertar en applied_actions"]
        REG --> ACK
        ACK --> SNAP["Retornar Snapshot Canonico Consolidado"]
    end

    SNAP -->|Respuesta HTTP| CLIENTE
    CLIENTE -->|Purga de Acciones Confirmadas| OUTBOX
```

### 1. Motor Offline-First Radical (Snapshot + Outbox)
- **Cero Bloqueo de Red**: Ningun formulario de campo ejecuta llamadas de red bloqueantes (`await fetch`). El registro se completa localmente en memoria y en `AsyncStorage` en menos de 5 milisegundos.
- **Reduccion Funcional Pura**: La interfaz proyecta su estado a traves de la funcion matematica inmutable:
  $$\text{View} = \text{applyOutbox}(\text{Snapshot}_{\text{canonico}}, \text{Outbox}_{\text{acciones}}, \text{Usuario})$$
  Ubicada en `packages/contracts/src/sync.ts`, garantiza consistencia total antes de que los datos toquen el cable.
- **Reconciliacion Atomica**: Tras la sincronizacion exitosa, el servidor entrega un `Snapshot` canónico consolidado y el cliente purga unicamente las acciones confirmadas con `ok: true`.

### 2. Canal Unico de Mutaciones Atómicas (`POST /api/sync`)
- El sistema no expone endpoints REST individuales de mutacion (`POST /api/activities`, `PUT /api/parcels`, etc.).
- Toda interaccion viaja en lote a `POST /api/sync` dentro de la estructura formal `{ actions: ClientAction[], presence: ... }`.
- **Aislamiento por Savepoints**: Cada accion se ejecuta dentro de un `SAVEPOINT action_sp_${index}` individual. Si una labor particular falla por validacion de negocio, esa accion se revierte individualmente (`ROLLBACK TO SAVEPOINT`) y retorna `{ ok: false, errorKind: ... }` sin abortar las demas acciones validas del lote.
- **Idempotencia Transaccional**: La tabla `applied_actions` almacena el UUID v4 de cada accion aplicada. Las retransmisiones por perdida de senal no duplican registros en la base de datos.

### 3. Backend Dual Simetrico
- **VPS Autonomo (`server/`)**: Desarrollado con **Bun v1.2+**, framework minimalista **Hono v4** y base de datos relacional **PostgreSQL 17** mediante el driver nativo `pg` y el helper `withTx`. Optimizado para alto volumen de evidencias fotograficas locales en `/uploads`.
- **Serverless Edge (`functions/`)**: Desplegable en la red global de **Cloudflare Workers** con actores basados en **Durable Objects (`AgronexStore`)**, manteniendo estricta simetria de contratos con el VPS.

### 4. Sistema de Diseno "Andean Botanical Precision"
- Especificado formalmente en `DESIGN.md` y gobernado por `CLAUDE.md`.
- **Paleta de 11 Pasos**: Neutros (`neutral-50` a `neutral-950`), verde botanico institucional palto Hass (`#1F6B43`), y colores semanticos agronomicos (`harvest`: `#A25700`, `irrigation`: `#1D5C7A`, `pruning`: `#6B3FA0`, `danger`: `#B42318`).
- **Accesibilidad Solar Andina**: Contrastes tipograficos verificados superiores a 7:1 (WCAG AAA) para lectura bajo sol directo en quebradas.
- **Regla Estricta Anti-Emojis**: Prohibicion absoluta de caracteres emoji en toda la plataforma. Toda la simbologia se resuelve mediante `lucide-react-native` con trazo uniforme (`strokeWidth: 1.5`).
- **Regla Anti-Em-Dashes**: Redaccion tecnica sobria sin guiones largos (em-dashes).
- **Micro-interacciones Reanimated**: Animaciones a 60 fps en el hilo de UI nativo que colapsan a transiciones inmediatas si el usuario tiene `useReducedMotion()` activado.

---

## Estructura del Monorepo

El repositorio utiliza **Workspaces Nativos de Bun** para compartir tipos, esquemas Zod y logica de reduccion sin pasos de empaquetado intermedios:

```
agronex/
├── packages/
│   └── contracts/                 # Contratos compartidos Zod, tipos TypeScript y applyOutbox
│       ├── src/
│       │   ├── actions.ts         # Definicion de acciones del cliente (ClientAction)
│       │   ├── domain.ts          # Modelos de dominio (Productores, Parcelas, Lotes, Labores)
│       │   ├── sync.ts            # Reductor optimista puro applyOutbox()
│       │   └── index.ts           # Punto de entrada unificado de contratos
│       └── package.json
├── server/                        # Backend principal VPS (Bun + Hono + PostgreSQL 17)
│   ├── src/
│   │   ├── auth/                  # Autenticacion JWT, hashing bcrypt y guardas RBAC
│   │   ├── db/                    # Cliente nativo pg, helper transaccional withTx y schema.sql
│   │   ├── routes/                # Endpoints de sync, uploads, auth, trace y health
│   │   ├── sync/                  # Despachador transaccional atomico processClientAction()
│   │   ├── index.ts               # Servidor HTTP Hono
│   │   ├── schema.sql             # DDL relacional idempotente PostgreSQL 17
│   │   └── seedAll.ts             # Sembrado integral de 14 productores y evaluaciones SPSS
│   ├── scripts/                   # CLI de aprovisionamiento administrativo (seed-admin.ts)
│   └── package.json
├── functions/                     # Backend Serverless Edge (Cloudflare Workers + Durable Objects)
│   ├── src/
│   │   ├── store.ts               # Actor distribuido Durable Object AgronexStore
│   │   └── index.ts               # Router Edge con Hono
│   └── wrangler.jsonc             # Configuracion de despliegue Cloudflare y binding R2
├── expo/                          # Frontend Multiplataforma (Android APK + Web SPA)
│   ├── app/                       # Enrutamiento basado en archivos (Expo Router v6)
│   │   ├── (auth)/login.tsx       # Pantalla de acceso con seleccion de credenciales
│   │   ├── (productor)/           # Vistas operativas de campo del productor
│   │   ├── (admin)/               # Consola ejecutiva, padron, catastro y settings.tsx
│   │   └── trace/[token].tsx      # Pasaporte publico de trazabilidad por codigo QR
│   ├── src/
│   │   ├── components/            # Componentes de dominio y primitivas UI accesibles
│   │   ├── hooks/                 # Hooks de estado, sincronizacion y ciclo de red
│   │   ├── theme/                 # Tokens de diseno, colores, espaciados y motor de iconos
│   │   └── sync/                  # Orquestador offline, storage y semilla inicial
│   └── package.json
├── docs/                          # Especificaciones PRD, diagramas, figuras tecnicas y evidencias
│   ├── evidence/                  # Capturas de pantalla reales anotadas del sistema
│   ├── figures/                   # 28 figuras vectoriales y tecnicas a 300 DPI para tesis
│   └── witness_pages/             # Paginas testigo de control editorial
├── manuales/                      # Modulo oficial de manuales de usuario (DOCX / PDF)
│   ├── Manual_Usuario_Productor.docx / .pdf     # Manual ilustrado movil (23 paginas)
│   ├── Manual_Usuario_Administrador.docx / .pdf   # Manual ilustrado consola (36 paginas)
│   └── scripts/                   # Suites de verificacion y compilacion de manuales
├── scripts/                       # Pipeline de compilacion de tesis DOCX y exportacion PDF COM
├── tests/                         # Pruebas integrales de flujo de campo y concurrencia
├── docker-compose.yml             # Orquestacion de PostgreSQL 17 y pgweb para desarrollo
├── docker-compose.prod.yml        # Pila de produccion completa (Postgres 17, Backend, Nginx Web)
├── AGRONEX_Desarrollo_Software_XP.docx  # Documento academico formal APA 7ma edicion
├── AGRONEX_Desarrollo_Software_XP.pdf   # Tesis de ingenieria XP exportada a 53 paginas
├── AGENTS.md                      # Directivas tecnicas inmutables para desarrollo con IA
├── CLAUDE.md                      # Guia operativa de sistema de diseno y validaciones
├── DESIGN.md                      # Especificacion canonica Andean Botanical Precision
└── package.json                   # Raiz del monorepo con scripts globales
```

---

## Reglas de Negocio Agronomicas (RN-01 a RN-05)

El nucleo del sistema aplica 5 invariantes agronomicas obligatorias, validadas tanto de forma optimista en el cliente como de forma transaccional estricta en el servidor:

| Regla | Nombre | Tipo de Validacion | Descripcion Tecnica y Fundamento Agronomico |
|---|---|---|---|
| **RN-01** | Inmutabilidad de Identificadores | Estructural / Criptografica | El codigo catastral del lote (ej: `LOTE-AND-001`) y su token de trazabilidad publica `qrToken` (UUID v4) son estrictamente inmutables una vez emitidos. Garantiza que ningun pasaporte fisico QR impreso en cajas de exportacion quede huerfano. |
| **RN-02** | Prohibicion de Fechas Futuras | Temporal (`America/Lima`) | Ninguna labor del cuaderno de campo (`activities.date`) puede registrarse con fecha posterior al dia actual en la zona horaria oficial del Peru (`America/Lima`). Previene adulteraciones en auditorias fitosanitarias. |
| **RN-03** | Umbral Exportable de Materia Seca | Calidad Fitosanitaria | En la labor agronomica de `COSECHA`, el porcentaje de materia seca (`dryMatterPercentage`) debe ser **mayor o igual al 21.5%**. Si el valor es inferior, el lote no califica para exportacion y se clasifica como descarte o consumo nacional. |
| **RN-04** | Rango Altitudinal Andarapa | Catastral Georreferenciada | Las parcelas registradas en el distrito deben situarse obligatoriamente dentro del piso ecologico reglamentario del valle de Andarapa, comprendido entre **2,000 y 3,800 m s.n.m.** (`CHECK altitude_msnm BETWEEN 2000 AND 3800`). |
| **RN-05** | Eliminacion Logica de Lotes | Integridad Referencial | Todo lote que contenga labores historicas o evidencias fotograficas asociadas no se elimina fisicamente de la base de datos; se marca con estado `'ELIMINADO_LOGICO'` para preservar la trazabilidad forense. |

---

## Gobernanza RBAC y Modulos del Sistema

El sistema implementa un estricto Control de Acceso Basado en Roles (RBAC):

### 1. Rol Productor (`productor`)
- Autenticacion mediante DNI (8 digitos) y contrasena cifrada con `bcrypt`.
- Acceso restringido exclusivamente a sus parcelas, lotes y labores (`ownProducerId`).
- Cuaderno de campo digital con captura guiada de las 7 labores agronomicas.
- Subida de evidencias fotograficas con camara nativa o galeria, geolocalizacion automatica y cola local persistente.
- Visualizacion en tiempo real de condiciones meteorologicas de Andarapa provistas por Open-Meteo.

### 2. Rol Administrador (`admin`)
- Consola territorial integral con KPIs de produccion, volumenes de cosecha y superficie cultivada.
- Padron general de productores: alta, edicion, bloqueo preventivo y busqueda por comunidad.
- Catastro de parcelas con mapa satelital interactivo, dibujo poligonal y validacion de cota altitudinal.
- Emision de lotes de cultivo y generacion de codigos QR bajo norma ISO/IEC 18004.
- Auditoria agronomica de campo: revision y validacion de evidencias fotograficas con marcas de tiempo y ubicacion.
- **Modulo de Investigacion Cientifica**:
  - Matriz de evaluacion Pretest y Postest ($N=14$ productores del estudio territorial).
  - Puntuacion automatica de dimensiones agronomicas.
  - Exportacion de datos tabulados para analisis estadistico en IBM SPSS Statistics.
- **Modulo de Configuracion del Sistema (`app/(admin)/settings.tsx`)**:
  - Alternancia entre Entorno de Pruebas / Demostracion y Produccion Limpia con auditoria formal.
  - Modo de Mantenimiento Tecnico con mensaje a campo (pausa segura de mutaciones HTTP 503 sin perdida de outbox).
  - Selector de tema visual (Claro, Oscuro o Automatico).
  - Telemetria de conectividad PostgreSQL 17, runtime Bun y latencia de API (`GET /api/health`).

### 3. Rol Publico (Consumidor / Auditor)
- Acceso de solo lectura sin autenticacion a traves de la ruta `/trace/[token]`.
- Ficha web interactiva con la historia completa del lote: productor, comunidad, altitud, fecha de cosecha, % de materia seca y certificacion fitosanitaria.
- Las evidencias locales se sirven con URLs firmadas de expiracion corta. Una URL publica deja de funcionar cuando expira, cuando la evidencia deja de estar aprobada o cuando el administrador retira la publicacion del pasaporte QR.
- Las credenciales de descarga `app` y `public` expiran en 1 hora y se renuevan al obtener una trazabilidad o snapshot actualizado. Los documentos de certificaciones solo admiten audiencia `app`; nunca se sirven con audiencia publica.
- Rotar `MEDIA_SIGNING_SECRET` invalida inmediatamente las credenciales de descarga emitidas; los clientes obtienen firmas nuevas en la próxima sincronización o consulta de trazabilidad.

---

## Padron Territorial y Cuentas de Demostracion

El sistema provee herramientas de sembrado idempotentes (`server/src/seedAll.ts`) con el padron de los 14 productores del estudio de investigacion en Andarapa:

### Cuentas Principales de Acceso

No existen contrasenas demo incrustadas en el codigo ni documentadas en el repositorio. El administrador inicial se crea con una contrasena explicita mediante `seed:admin`. Los productores de prueba reciben la contrasena definida en `SEED_PRODUCER_PASSWORD` o una contrasena temporal generada y mostrada una sola vez al restaurar el modo de pruebas.

| Rol | DNI | Titular / Responsable | Alcance Operativo |
|---|---|---|---|
| **Administrador** | `10000001` | Ing. Administrador Agricola | Control total de consola territorial, catastro, lotes QR, settings y matriz cientifica SPSS. |
| **Productor Lider** | `20000002` | Don Fortunato Quispe Condori | Acceso a Parcela Chuspi Alta, Lote LOTE-AND-001 y cuaderno de campo con fotos. |

### Padron de los 14 Productores del Estudio Territorial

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

---

## Puesta en Marcha Local

### Prerrequisitos
- **Bun**: Version 1.2 o superior ([bun.sh](https://bun.sh)).
- **Docker y Docker Compose**: Para la base de datos PostgreSQL 17 y pgweb.
- **Node.js**: Version 20 LTS o superior (opcional, util si se compilan bundles nativos de Expo).

---

### Metodo 1: Pila Completa con Docker Compose (Recomendado para Evaluacion Rapida)

Levanta la base de datos PostgreSQL 17, el backend Hono y el cliente Web SPA en un solo comando:

```bash
# 1. Clonar el repositorio
git clone https://github.com/JoseLuisQL/agronex.git
cd agronex

# 2. Crear la configuracion local y definir POSTGRES_PASSWORD con un valor seguro
cp .env.example .env

# 3. Levantar los tres contenedores en segundo plano
docker compose up -d --build

# 4. Monitorear logs de inicializacion
docker compose logs -f
```

En Docker Compose, `POSTGRES_PASSWORD` es obligatorio y no tiene valor por defecto. Si `DATABASE_URL` queda vacia, Compose construye automaticamente la cadena interna `agronex-db`; para ejecucion nativa si debe completarse con el host `localhost`. En volumenes Docker ya inicializados, cambiar `POSTGRES_PASSWORD` en `.env` no rota la contrasena interna de PostgreSQL; primero rotela dentro de la base con `ALTER USER` o reprovisione el volumen en entornos desechables.

Puntos de acceso en Docker Compose:
- **Web SPA (Nginx)**: `http://localhost:8080`
- **Backend API (Hono / Bun)**: `http://localhost:3000`
- **Visor de Base de Datos (pgweb)**: `http://localhost:8081`
- **PostgreSQL 17**: `localhost:5432` (usuario: `agronex`, base: `agronex_db`)

---

### Metodo 2: Entorno de Desarrollo Nativo con Bun

Para desarrollo activo con recarga en caliente (`hot reload`):

```bash
# 1. Instalar dependencias del monorepo
bun install

# 2. Configurar variables de entorno desde plantillas
cp .env.example .env
cp server/.env.example server/.env
cp expo/.env.example expo/.env
# Complete POSTGRES_PASSWORD en .env y DATABASE_URL en server/.env usando la misma contrasena

# 3. Iniciar el contenedor de PostgreSQL 17
docker compose up -d agronex-db

# 4. Aprovisionar el administrador del sistema con una contrasena explicita
# Defina ADMIN_PASSWORD en el entorno o ejecute el script en terminal interactiva;
# evite pasar contrasenas reales como argumentos CLI porque quedan en historial/procesos.
bun run seed:admin -- --dni 10000001 --name "Ing. Administrador Agricola"

# 5. (Opcional) Sembrar los 14 productores con parcelas, lotes y evaluaciones
# Defina SEED_PRODUCER_PASSWORD en el entorno sin escribirla como argumento visible.
read -s -p "Contrasena demo para productores: " SEED_PRODUCER_PASSWORD; echo
export SEED_PRODUCER_PASSWORD
bun run server/src/seedAll.ts

# 6. Iniciar el servidor backend en modo observador
bun run dev:server
# Escuchando en http://localhost:3000 (verificar salud en /api/health)

# 7. Iniciar el cliente frontend Web SPA
bun run dev:web
# Disponible en http://localhost:8081

# O iniciar Metro Bundler para dispositivo fisico o Android Emulator:
bun run dev:expo
```

---

## Variables de Entorno

El archivo `.env.example` en la raiz define la configuracion de referencia. Cada variable cuenta con validacion estricta al iniciar el servidor:

| Variable | Descripcion | Valor Predeterminado | Componente |
|---|---|---|---|
| `PORT` | Puerto HTTP donde escucha el servidor Hono VPS | `3000` | `server`, `docker` |
| `NODE_ENV` | Entorno de ejecucion (`development`, `production`, `test`) | `development` | `server`, `docker` |
| `DATABASE_URL` | Cadena de conexion PostgreSQL con credenciales | Sin valor por defecto | `server` |
| `CORS_ORIGINS` | Lista blanca de origenes web permitidos separados por coma | `http://localhost:8080,http://localhost:8081` | `server`, `functions` |
| `UPLOADS_DIR` | Directorio local en disco para evidencias fotograficas | `./uploads` (`/app/uploads` en contenedor) | `server`, `docker` |
| `PUBLIC_TRACE_URL` | URL base para resolver el pasaporte de trazabilidad QR | `http://localhost:8080/trace/` | `server`, `docker` |
| `MEDIA_SIGNING_SECRET` | Secreto HMAC de al menos 32 caracteres para URLs temporales de evidencias | Obligatoria en produccion | `server`, `functions`, `docker` |
| `POSTGRES_USER` | Usuario de conexion a PostgreSQL | `agronex` | `docker`, local |
| `POSTGRES_PASSWORD` | Contrasena del usuario de base de datos | Sin valor por defecto | `docker`, local |
| `POSTGRES_DB` | Nombre de la base de datos relacional | `agronex_db` | `docker`, local |
| `POSTGRES_PORT` | Puerto de escucha de PostgreSQL expuesto al anfitrion | `5432` | `docker`, local |
| `WEB_PORT` | Puerto expuesto para el contenedor Web SPA | `8080` | `docker` |
| `EXPO_PUBLIC_API_URL` | URL del backend consumida por la aplicacion Expo | `http://localhost:3000` | `expo` |
| `ADMIN_DNI` | DNI de 8 digitos para aprovisionamiento con `seed:admin` | Opcional | `server` (CLI) |
| `ADMIN_NAME` | Nombre completo para aprovisionamiento con `seed:admin` | Opcional | `server` (CLI) |
| `ADMIN_PASSWORD` | Contrasena inicial explicita (minimo 8 car.) para `seed:admin` | Sin valor por defecto | `server` (CLI) |
| `SEED_PRODUCER_PASSWORD` | Contrasena asignada a los 14 productores en `seedAll.ts` | Obligatoria para sembrado | `server` (Script) |
| `ENABLE_DEMO_SEED` | `"1"` habilita el sembrado demo en backend Edge | `"0"` (desactivado) | `functions` |
| `DEMO_SEED_PASSWORD` | Contrasena explicita del sembrado demo Edge cuando `ENABLE_DEMO_SEED=1` | Obligatoria si el sembrado demo esta activo | `functions` |
| `EXPO_PUBLIC_ENABLE_DEMO_ACCESS` | `"1"` muestra botones de acceso rapido demo en login; solo completan DNI | `"0"` (desactivado) | `expo` |

Para el backend Edge, `functions/wrangler.jsonc` declara el binding `EVIDENCE_BUCKET` apuntando al bucket R2 `agronex-evidences`. Antes del primer despliegue productivo del Worker debe crearse ese bucket en Cloudflare R2; si el binding no esta disponible en un entorno de prueba, el Durable Object conserva un almacenamiento fragmentado de respaldo con el mismo contrato funcional. El bucket debe permanecer privado: las evidencias solo deben salir a traves del Worker, que valida la firma y el estado de publicacion.

`MEDIA_SIGNING_SECRET` y `DEMO_SEED_PASSWORD` deben configurarse como secretos de Wrangler (`wrangler secret put`), nunca dentro de `wrangler.jsonc` ni del codigo fuente. Cuando el sembrado demo Edge esta habilitado, cambiar `DEMO_SEED_PASSWORD` rota las cuentas demo heredadas en la siguiente autenticacion. Si se actualiza una instalacion VPS que fue sembrada con versiones antiguas, rota las contrasenas de administrador y productores antes de exponerla a produccion. El cambio a Produccion Limpia admite una nueva contrasena de administrador desde Configuracion para reemplazar credenciales heredadas.

---

## Despliegue de Produccion VPS y APK

El repositorio incluye una configuracion operativa completa para publicar el sistema en `https://agronex.luisdkb.tech/` con un unico dominio HTTPS:

- `/` sirve la SPA web exportada con Expo;
- `/api/*` se enruta al backend Bun + Hono;
- `/uploads/*` se enruta al backend para evidencias firmadas;
- PostgreSQL permanece aislado en red interna.

La guia operativa paso a paso, incluyendo DNS, secretos, Caddy, Traefik existente, respaldos, verificacion y compilacion del APK con EAS Build, esta en:

- [docs/DESPLIEGUE_PRODUCCION_VPS.md](docs/DESPLIEGUE_PRODUCCION_VPS.md)

Comando base recomendado para un VPS sin reverse proxy previo:

```bash
cp .env.production.example .env.production
# Editar .env.production con POSTGRES_PASSWORD y MEDIA_SIGNING_SECRET reales
docker compose --env-file .env.production \
  -f docker-compose.prod.yml \
  -f docker-compose.caddy.yml \
  up -d --build
```

Compilacion del APK Android directamente instalable, ya apuntando al dominio HTTPS de produccion:

```bash
cd expo
eas login
eas init
eas build --platform android --profile production-apk
```

---

## Bateria de Pruebas y Aseguramiento de Calidad

El monorepo cuenta con una suite integral de **más de 970 pruebas automatizadas** ejecutadas sobre **Bun Test** con un ratio de aprobacion del **100%**:

```bash
# Ejecutar la totalidad de las suites de prueba del monorepo
bun test

# Ejecutar pruebas del paquete de contratos (esquemas Zod y reductor optimista outbox)
bun run test:contracts

# Ejecutar pruebas del backend VPS (autenticacion, transacciones SQL, uploads, idempotencia)
bun run test:server

# Ejecutar pruebas del backend serverless edge (Cloudflare Durable Objects AgronexStore)
bun run test:functions

# Ejecutar pruebas de la aplicacion Expo (componentes, hooks y logica de navegacion)
bun run test:expo
```

### Verificacion Estatica de Tipos (TypeScript)
Para asegurar que no existan errores de tipado o uso injustificado de `any`:
```bash
bunx tsc --noEmit
```

---

## Documentacion de Ingenieria XP (Tesis UNAJMA)

El proyecto incluye la documentacion academica completa de ingenieria de software desarrollada bajo la metodologia **Extreme Programming (XP)**, homologada con el formato de tesis de la **Universidad Nacional Jose Maria Arguedas (UNAJMA)**:

### Entregables Academicos en la Raiz:
- `AGRONEX_Desarrollo_Software_XP.docx`: Documento editable OpenXML estructurado bajo **APA 7ma Edicion** (Times New Roman 12 pt, interlineado doble, sangria de 0.5 pulgadas, tablas de 3 lineas formales y fichas de historias de usuario en cuadricula formal XP Grid).
- `AGRONEX_Desarrollo_Software_XP.pdf`: Documento final exportado mediante automatizacion COM de **Microsoft Word 16.0** (53 paginas continuas, 19 tablas tecnicas, 28 figuras vectoriales a 300 DPI, texto buscable y paginacion formal centrada).

### Estructura de las 5 Fases XP:
1. **Fase 1. Planificacion**: 16 requerimientos funcionales (RF-001 a RF-016), matriz de requerimientos no funcionales bajo ISO/IEC 25010, matriz RBAC de roles, catalogo de 12 historias de usuario con criterios Gherkin (HU-01 a HU-12), plan de 5 iteraciones de 2 semanas y diagrama de casos de uso general UML.
2. **Fase 2. Diseno**: Metafora del sistema ("El Cuaderno de Campo Digital y Pasaporte Agricola Vivo"), diagramas de arquitectura de 4 capas, flujos de actividad y secuencia de sincronizacion con savepoints, modelo conceptual, logico relacional 3FN y fisico en PostgreSQL 17 con 9 tablas y diccionarios de datos completos.
3. **Fase 3. Codificacion**: Practicas tecnicas XP (Pair Programming, TDD, Integracion Continua), arboles de componentes, fragmentos de codigo explicados en sintaxis Monokai y catalogo de 9 interfaces reales a 300 DPI.
4. **Fase 4. Pruebas**: Bateria cuantitativa de 623 pruebas en Bun Test, pruebas de aceptacion de campo con productores en Andarapa y 8 verificaciones de seguridad OWASP.
5. **Fase 5. Despliegue**: Diagrama de despliegue de infraestructura, produccion virtualizada en Docker, configuracion SSL con Traefik, conclusiones y lecciones aprendidas.

### Pipeline de Compilacion Editorial (Python):
```bash
# 1. Regenerar las 28 figuras tecnicas vectoriales a 300 DPI
python scripts/generate_all_figures.py

# 2. Ensamblar el documento DOCX bajo normas APA 7
python scripts/build_agronex_docx.py

# 3. Exportar a PDF mediante Word COM Automation
python scripts/export_agronex_pdf.py

# 4. Ejecutar auditoria integral de calidad editorial
python scripts/verify_agronex_document.py
```

---

## Manuales de Usuario Oficiales

El proyecto provee manuales de usuario oficiales completos e ilustrados, generados bajo los principios del sistema de diseno Andean Botanical Precision:

### 1. Manual de Usuario del Productor Agricola (Plataforma Movil)
- **Archivos**: `manuales/Manual_Usuario_Productor.docx` y `manuales/Manual_Usuario_Productor.pdf`.
- **Enfoque**: 100% movil (smartphone vertical en viewport de 390 x 844 px).
- **Metricas**: 23 paginas continuas (0 paginas en blanco), 14 capturas de pantalla reales anotadas con 56 llamadas tecnicas y 4,591 palabras.
- **Contenido**: Inicio de sesion, panel principal, telemetria de clima de Andarapa, ficha de lote con codigo QR (RN-01), registro paso a paso de las 7 labores agronomicas, validacion de fecha no futura (RN-02), umbral de materia seca exportable (RN-03), resiliencia de la cola fuera de linea (Outbox con 0 ms de latencia) y cierre seguro de sesion.

### 2. Manual de Usuario del Administrador (Consola Territorial y Cientifica)
- **Archivos**: `manuales/Manual_Usuario_Administrador.docx` y `manuales/Manual_Usuario_Administrador.pdf`.
- **Enfoque**: Consola de escritorio / Web Widescreen (viewport de 1440 x 900 px).
- **Metricas**: 36 paginas continuas (0 paginas en blanco), 13 capturas de pantalla reales con 52 llamadas tecnicas, 26 tablas tecnicas y 6,958 palabras.
- **Contenido**: Autenticacion administrativa, Consola Territorial con KPIs ejecutivos, padron de productores, catastro de parcelas con validacion altitudinal de 2,000 a 3,800 m s.n.m. (RN-04), lotes QR (ISO/IEC 18004), modulo de investigacion cientifica (SPSS, N=14), configuracion del sistema (conmutacion de entorno, modo de mantenimiento HTTP 503 y telemetria PostgreSQL 17 / Bun) y auditoria de evidencias.

### Comandos de Verificacion Editorial:
```bash
# Verificar higiene textual (cero emojis, cero em-dashes, cero credenciales expuestas)
python manuales/scripts/verify_manuals.py

# Verificar maquetacion visual y densidad de pagina
python manuales/scripts/check_layout_quality.py

# Ejecutar bateria exhaustiva de aserciones tecnicas
python manuales/scripts/comprehensive_test.py
```

---

## Flujo de Contribucion y Estandares

Para garantizar la estabilidad arquitectonica y la integridad del sistema, todo aporte debe seguir estas directivas:

### 1. Convencion de Ramas Git
- Ramas creadas exclusivamente desde `master`:
  ```bash
  git checkout -b <tu-usuario>/p<prioridad>-<tipo>-<descripcion-corta>
  # Ejemplo:
  git checkout -b JoseLuisQL/p1-feat-offline-gps-accuracy
  ```
- No se permiten commits directos sobre `master`.

### 2. Formato de Commits (Conventional Commits)
- `feat(<modulo>): descripcion clara de la nueva funcionalidad`
- `fix(<modulo>): correccion de defecto verificado`
- `docs(<modulo>): documentacion tecnica exclusiva`
- `test(<modulo>): suites de prueba unitarias o de integracion`
- `refactor(<modulo>): refactorizacion interna sin cambio de comportamiento`
- `ci(<modulo>): flujos de integracion continua o configuracion Docker`

### 3. Puerta de Verificacion Obligatoria Antes de PR
Antes de enviar un Pull Request o solicitar revision, deben cumplirse sin excepcion:
1. `bunx tsc --noEmit` -> **0 errores de tipado**.
2. `bun test` -> **100% de pruebas aprobadas**.
3. **Regla Estricta Anti-Emojis**: Ningun caracter emoji en codigo fuente, UI, logs o documentacion.
4. **Regla Anti-Em-Dashes**: Ningun caracter de guion largo (em-dash) en textos de interfaz o documentacion.

---

## Licencia y Propiedad Intelectual

**Copyright (c) 2026 Jose Luis Quispe Lima. Todos los derechos reservados.**

Este software, su arquitectura, diseno visual, modelos de datos, documentacion tecnica, tesis academica y manuales de usuario son propiedad intelectual exclusiva de su autor. Queda estrictamente prohibida su reproduccion total o parcial, distribucion, modificacion o uso comercial sin la autorizacion previa y por escrito del titular de los derechos.

---

<p align="center">
  <strong>AGRONEX - Andean Botanical Precision Enterprise Agritech</strong><br>
  Facultad de Ingenieria - Escuela Profesional de Ingenieria de Sistemas<br>
  Universidad Nacional Jose Maria Arguedas (UNAJMA) - Andahuaylas, Apurimac, Peru
</p>
