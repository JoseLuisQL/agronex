# Mapeo Exhaustivo del Sistema AGRONEX a la Metodología Extreme Programming (XP)
**Documento de Ingeniería de Software Homologado con el Estándar de Tesis UNAJMA**

**Ruta del Archivo**: `C:\Proyectos\agronex\docs\analysis_agronex_system_mapping.md`  
**Referencia Metodológica y Estructural**: `C:\Proyectos\agronex\docs\analysis_vitmaterna_xp_structure.md`  
**Proyecto**: **AGRONEX** — Sistema Multiplataforma de Trazabilidad y Gestión Agrícola para Palto Hass  
**Ámbito Geográfico y Temporal**: Distrito de Andarapa, Andahuaylas, Apurímac, Perú — 2026  

---

## 1. Identificación Institucional y Metadatos del Documento

| Parámetro | Valor Canónico para AGRONEX |
|---|---|
| **Institución Universitaria** | UNIVERSIDAD NACIONAL JOSÉ MARÍA ARGUEDAS |
| **Facultad** | Facultad de Ingeniería |
| **Escuela Profesional** | Escuela Profesional de Ingeniería de Sistemas |
| **Título del Capítulo (Portada)** | `CAPÍTULO: DESARROLLO DE SOFTWARE DEL SISTEMA MULTIPLATAFORMA AGRONEX CON LA METODOLOGÍA EXTREME PROGRAMMING (XP)` |
| **Título Interno (Página 2)** | `CAPÍTULO: DESARROLLO DE SOFTWARE` |
| **Vinculación con la Tesis** | `Documento de ingeniería de software del aplicativo móvil y web, vinculado a la tesis:`<br>`«Impacto del sistema multiplataforma AGRONEX en la trazabilidad y gestión agrícola del palto Hass en los productores del distrito de Andarapa, 2026»` |
| **Lugar y Año** | Andahuaylas – Apurímac – Perú, 2026 |
| **Población y Muestra** | Población: $N=60$ productores de palto Hass de Andarapa. Muestra cuasiexperimental: $N=14$ productores agropecuarios (Comunidades de Huancas, Chuspi e Illahuasi). |
| **Formato y Extensión** | 53 páginas estrictas en formato US Letter, márgenes simétricos de 1.0 pulgada (2.54 cm), tipografía Times New Roman (Liberation Serif) 12 pt, interlineado doble (APA 7), tablas de tres líneas y fichas XP de cuadrícula completa. |

---

## 2. Metáfora del Sistema (Metáfora XP)

> **"El Cuaderno de Campo Digital y Pasaporte Agrícola Vivo de Andarapa"**
>
> Al igual que el cuaderno de campo tradicional en papel donde el agricultor anota de forma inmediata sus riegos, fertilizaciones y podas sin requerir energía ni señal, el sistema AGRONEX actúa como un cuaderno digital ultrarrápido y tolerante a fallas en el bolsillo del productor:
> 1. **El Bolsillo Inmediato (Snapshot + Outbox)**: Cada acción realizada en campo (incluso en quebradas sin señal celular entre los 2,000 y 3,800 m s.n.m.) se registra instantáneamente en la memoria local y el almacenamiento seguro del dispositivo, ofreciendo una respuesta visual en 0 milisegundos sin bloquear la labor del agricultor.
> 2. **El Mensajero Confiable (Sincronización por Lotes con Savepoints)**: Al detectar conectividad Wi-Fi o datos móviles en el valle, la cola local viaja de forma atómica y deduplicada al backend central en un único canal transaccional (`POST /api/sync`).
> 3. **El Pasaporte Agrícola Vivo (Token QR Inmutable)**: Cada lote de palto Hass posee un código identificador inmutable y un token criptográfico UUID v4 que nunca cambia. Cualquier consumidor o auditor en los mercados nacional o internacional escanea dicho código para abrir la ficha pública de trazabilidad en tiempo real, observando el origen georreferenciado, la altitud, el cumplimiento del porcentaje de materia seca para exportación ($\ge 21.5\%$) y las evidencias fotográficas aprobadas.

---

## 3. Catálogo Reconstruido de Tablas (Tablas 1 a 19)

Siguiendo de forma idéntica la estructura de 19 tablas del documento guía:

| Tabla | Título Canónico (Italic) | Sección | Tipo de Formato | Descripción de Contenido |
|---|---|---|---|---|
| **Tabla 1** | *Requerimientos funcionales del sistema AGRONEX* | 1.1 | APA 3 Líneas | 16 requerimientos funcionales (`RF-001` a `RF-016`) que cubren autenticación RBAC, catastro de parcelas georreferenciadas, lotes con QR inmutable (RN-01), registro offline de las 7 labores agronómicas, validación de materia seca $\ge 21.5\%$ (RN-03), rango altitudinal 2,000-3,800 msnm (RN-04), fechas no futuras (RN-02), anulación lógica de lotes (RN-05), captura de evidencias fotográficas, sincronización por lotes con outbox, portal público de trazabilidad, telemetría y auditoría de evidencias, módulo de investigación científica (SPSS), y control de entornos (Demo vs Producción). |
| **Tabla 2** | *Requerimientos no funcionales del sistema AGRONEX* | 1.2 | APA 3 Líneas | 8 requerimientos no funcionales (`RNF-001` a `RNF-008`) alineados a ISO/IEC 25010: Rendimiento (latencia visual 0 ms offline), Seguridad (bcrypt $\ge 10$ rondas, JWT simétrico, savepoints transaccionales), Confiabilidad e Idempotencia (`applied_actions`), Usabilidad (Andean Botanical Precision, Cero Emojis, Cero Em-Dashes), Portabilidad (Expo Web SPA + Android APK), Mantenibilidad (TypeScript estricto end-to-end), Trazabilidad/Integridad y Concurrencia. |
| **Tabla 3** | *Matriz de roles y permisos del sistema AGRONEX* | 1.3 | APA 3 Líneas | Matriz de permisos RBAC detallada entre los tres actores: `productor`, `admin` y `publico` sobre 12 operaciones críticas del sistema. |
| **Tabla 4** | *Catálogo de historias de usuario del sistema AGRONEX* | 1.4 | APA 3 Líneas | Catálogo consolidado de 12 historias de usuario (`HU-01` a `HU-12`) con código, título, rol, prioridad (Alta/Media), estimación en Story Points (2, 3, 5, 8, 13) e iteración asignada (Iteraciones 1 a 5). |
| **Tabla 5** | *Historia de usuario HU-01: Iniciar sesión y autenticación segura con particionado local por DNI* | 1.4 | Ficha XP Grid | Ficha detallada de HU-01: Rol, puntos (3 SP), iteración 1, descripción completa y 4 criterios de aceptación en formato Gherkin (Dado/Cuando/Entonces). |
| **Tabla 6** | *Historia de usuario HU-03: Registro offline de labores agronómicas con validación técnica en tiempo real* | 1.4 | Ficha XP Grid | Ficha detallada de HU-03: Rol, puntos (8 SP), iteración 2, descripción y 5 criterios de aceptación (validación inmediata de RN-02, RN-03, RN-04, 0 ms de latencia visual, cola outbox). |
| **Tabla 7** | *Historia de usuario HU-07: Sincronización atómica por lotes (Outbox a Snapshot) con resolución transaccional* | 1.4 | Ficha XP Grid | Ficha detallada de HU-07: Rol, puntos (8 SP), iteración 3, descripción y 4 criterios de aceptación (canal único `POST /api/sync`, deduplicación en `applied_actions`, savepoints `action_sp_${index}`, purga de outbox). |
| **Tabla 8** | *Historia de usuario HU-08: Trazabilidad pública mediante código QR permanente y token inmutable* | 1.4 | Ficha XP Grid | Ficha detallada de HU-08: Rol, puntos (5 SP), iteración 4, descripción y 4 criterios de aceptación (acceso sin credenciales a `/trace/[token]`, inmutabilidad RN-01, pasaporte digital, feedback de consumidor). |
| **Tabla 9** | *Historia de usuario HU-12: Auditoría, telemetría y control de entornos (Pruebas vs Producción Limpia)* | 1.4 | Ficha XP Grid | Ficha detallada de HU-12: Rol, puntos (5 SP), iteración 5, descripción y 4 criterios de aceptación (conmutación de entorno en `settings.tsx`, auditoría en `system_audit_logs`, modo mantenimiento HTTP 503, métricas SPSS). |
| **Tabla 10** | *Plan de iteraciones del sistema AGRONEX* | 1.5 | APA 3 Líneas | Plan de 5 iteraciones de 2 semanas cada una: Objetivos, historias cubiertas, fechas de ejecución, velocidad estimada (20-25 SP por iteración) y entregables funcionales. |
| **Tabla 11** | *Principales tipos enumerados definidos en la base de datos* | 2.3.4 | APA 3 Líneas | Tipos enumerados de PostgreSQL 17: `UserRole` (`admin`, `productor`), `ActivityType` (7 labores: `RIEGO`, `FERTILIZACION`, `PODA`, `SANIDAD`, `COSECHA`, `POSTCOSECHA`, `APLICACION_INSUMOS`), `IrrigationType`, `HarvestDestiny`, `UploadStatus`, `AuditStatus`, `ResearchPhase`. |
| **Tabla 12** | *Diccionario de datos — entidad producers y users* | 2.3.5 | APA 3 Líneas | Diccionario de datos exhaustivo para las tablas `users` y `producers` (campo, tipo, longitud, nulidad, clave, descripción). |
| **Tabla 13** | *Diccionario de datos — entidad parcels y lots* | 2.3.5 | APA 3 Líneas | Diccionario de datos para `parcels` y `lots` (coordenadas GPS, altitud msnm con constraint 2000-3800, código de lote, token QR, variedad Hass). |
| **Tabla 14** | *Diccionario de datos — entidad activities y evidences* | 2.3.5 | APA 3 Líneas | Diccionario de datos para `activities` y `evidences` (tipo de labor, fecha, `specific_data` JSONB, materia seca, evidencias fotográficas, estados de auditoría). |
| **Tabla 15** | *Principales relaciones por llave foránea del esquema relacional* | 2.3.6 | APA 3 Líneas | Tabla de integridad referencial: Tabla origen, columna FK, tabla destino, columna PK, acción ON DELETE (`RESTRICT`, `CASCADE`), justificación agronómica (RN-05). |
| **Tabla 16** | *Stack tecnológico del sistema multiplataforma AGRONEX* | 3.1 | APA 3 Líneas | Tabla completa del stack: Capa de Frontend (Expo SDK 54, React Native 0.81.5, Expo Router v6), Backend VPS (Bun v1.2+, Hono v4), Base de Datos (PostgreSQL 17 nativo con `withTx`), Edge Serverless (Cloudflare Workers + Durable Objects), Lenguaje (TypeScript 5.8 estricto), Validación (Zod en `packages/contracts`). |
| **Tabla 17** | *Resumen de pruebas unitarias y de integración del sistema* | 4.1 | APA 3 Líneas | Resumen cuantitativo de la batería de pruebas: 39 archivos de prueba, 623 casos de prueba ejecutados, 100% de aprobación en reglas agronómicas, contratos, reductor optimista y simulación end-to-end de campo. |
| **Tabla 18** | *Verificaciones de seguridad y robustez sobre la API REST* | 4.2 | APA 3 Líneas | 8 escenarios formales de prueba de seguridad: Inyección SQL prevenida con `$1`, expiración JWT, aislamiento multi-productor, deduplicación de mutaciones, savepoints transaccionales, modo de mantenimiento HTTP 503, prevención de data URIs en evidencias. |
| **Tabla 19** | *Pruebas de aceptación de las historias de usuario principales* | 4.3 | APA 3 Líneas | 7 pruebas formales de aceptación evaluadas con usuarios reales en Andarapa para `HU-01`, `HU-03`, `HU-04`, `HU-07`, `HU-08`, `HU-10` y `HU-12` con estado Aprobado y evidencia. |

---

## 4. Catálogo Reconstruido de Figuras y Diagramas (Figuras 1 a 28)

| Figura | Título Canónico (Italic) | Sección | Categoría Visual | Descripción Técnica y Diseño |
|---|---|---|---|---|
| **Figura 1** | *Ciclo de vida de la metodología Extreme Programming (XP)* | Intro | Proceso XP | Diagrama conceptual en 5 fases de XP (Exploración, Planificación, Iteraciones, Producción, Mantenimiento) adaptado al ciclo agronómico del palto Hass. |
| **Figura 2** | *Diagrama de casos de uso general del sistema AGRONEX* | 1.6 | UML Use Case | Diagrama UML formal con los 3 actores (`Productor Agrícola`, `Administrador del Sistema`, `Consumidor / Público`), límite del sistema, y los 16 casos de uso clave con relaciones `<<include>>` y `<<extend>>`. |
| **Figura 3** | *Diagrama de componentes del sistema AGRONEX* | 2.1 | UML Component | Diagrama de componentes que ilustra el Frontend Expo (UI Primitives, Outbox Engine, Reductor `applyOutbox`), Backend VPS (Hono Router, `withTx` Pool, Transactor de Sincronización), Edge Cloudflare (`AgronexStore` Durable Object) y PostgreSQL 17. |
| **Figura 4** | *Arquitectura general por capas del sistema AGRONEX* | 2.1 | Capas de Software | Arquitectura de 4 capas: Capa de Presentación (Web y Móvil Android), Capa de Lógica de Negocio y Offline-First (Snapshot + Outbox + Reglas Agronómicas), Capa de Servicios e Integración Dual-Backend, y Capa de Persistencia Relacional. |
| **Figura 5** | *Diagrama de actividad del proceso de registro de labores de campo offline* | 2.2 | UML Actividad | Flujo vertical con carriles (Productor, App Móvil, Memoria Local): Selección de lote, ingreso de datos de labor, validación de reglas agronómicas (RN-02, RN-03), cálculo de materia seca, inserción en Outbox y refresco visual en 0 ms. |
| **Figura 6** | *Diagrama de actividad del ciclo de sincronización transaccional por lotes* | 2.2 | UML Actividad | Flujo del motor de sincronización: Detección de conectividad online, empaquetado de `ClientAction[]`, envío a `POST /api/sync`, apertura de transacción `withTx`, verificación en `applied_actions`, creación de Savepoints por acción, commit/rollback individual, retorno de Snapshot consolidado y purga de Outbox. |
| **Figura 7** | *Diagrama de secuencia de la autenticación y carga de Snapshot particionado* | 2.2 | UML Secuencia | Secuencia UML con lifelines: Productor, `login.tsx`, Hono Auth Controller, `bcrypt.compare`, DB Users, DB Sessions, Generador de Snapshot y `AsyncStorage` (`agro_snap_v1_{dni}`). |
| **Figura 8** | *Diagrama de secuencia de la sincronización de mutaciones con Savepoints* | 2.2 | UML Secuencia | Secuencia UML detallada de `POST /api/sync`: Cliente, Sync Controller, `withTx` Pool, `SAVEPOINT action_sp_i`, deduplicación idempotente, inserción en `activities`, confirmación `ok: true` y regeneración del Snapshot RBAC. |
| **Figura 9** | *Modelo conceptual (entidad-relación) del sistema AGRONEX* | 2.3.1 | DB Conceptual ER | Diagrama ER conceptual: Entidades `Usuario`, `Productor`, `Parcela`, `Lote`, `Actividad`, `Evidencia`, `Evaluación Científica`, `Feedback Consumidor`, con cardinalidades `1:1`, `1:N` y atributos clave. |
| **Figura 10** | *Modelo lógico (relacional) del núcleo del sistema AGRONEX* | 2.3.2 | DB Lógico Relacional | Diagrama relacional normalizado en 3FN: Tablas con claves primarias PK y foráneas FK, tipos de datos abstractos y restricciones de dominio. |
| **Figura 11** | *Modelo físico del sistema AGRONEX (implementación en PostgreSQL 17)* | 2.3.3 | DB Físico PostgreSQL | Diagrama físico con tipos nativos (`UUID`, `VARCHAR`, `NUMERIC`, `JSONB`, `TIMESTAMP WITH TIME ZONE`), índices B-Tree parciales y constraints CHECK (RN-03, RN-04). |
| **Figura 12** | *Árbol de estructura del backend (Bun + Hono + TypeScript)* | 3.1 | Árbol VS Code | Captura técnica de la estructura de directorios de `server/src` en tema visual oscuro VS Code con etiquetas descriptivas de rutas, sincronización, base de datos y seguridad. |
| **Figura 13** | *Árbol de estructura del frontend (Expo SDK 54 / React Native 0.81.5)* | 3.1 | Árbol VS Code | Captura técnica de `expo/app` y `expo/src` mostrando enrutamiento por archivos de Expo Router v6, componentes de diseño botánico andino y contexto de estado. |
| **Figura 14** | *Reductor funcional optimista puro (applyOutbox.ts)* | 3.2 | Código Monokai | Snippet enmarcado en ventana macOS oscura con numeración de líneas y sintaxis TypeScript mostrando el reductor inmutable que proyecta las acciones de la Outbox sobre el Snapshot. |
| **Figura 15** | *Validación estricta de reglas agronómicas (validation.ts / agronomicRules.ts)* | 3.2 | Código Monokai | Snippet de código con los esquemas Zod y validaciones de campo: RN-01 (código inmutable), RN-02 (fechas no futuras en America/Lima), RN-03 (materia seca $\ge 21.5\%$) y RN-04 (altitud 2,000-3,800 msnm). |
| **Figura 16** | *Despachador transaccional con Savepoints y deduplicación (actions.ts)* | 3.2 | Código Monokai | Snippet de código backend en Hono implementando la transacción con `SAVEPOINT action_sp_${index}`, consulta a `applied_actions` y ejecución atómica por acción. |
| **Figura 17** | *Middleware de autenticación simétrica con verificación JWT (auth.middleware.ts)* | 3.2 | Código Monokai | Snippet de código del middleware de validación simétrica de tokens JWT y extracción de contexto de usuario con rol RBAC. |
| **Figura 18** | *Interfaz de inicio de sesión del sistema AGRONEX* | 3.3 | Captura UI Única | Captura centrada de la pantalla de Login (`app/(auth)/login.tsx`), mostrando selector de DNI, contraseña, diseño limpio sin emojis y estilo botánico andino. |
| **Figura 19** | *Interfaz de consola del productor y cuaderno de campo* | 3.3 | Capturas UI Dobles | Capturas dobles lado a lado: Panel principal del productor con resumen de parcelas y lotes (`app/(productor)/index.tsx`) y detalle técnico del lote (`app/(productor)/lot/[id].tsx`). |
| **Figura 20** | *Interfaz de registro de labor agronómica y captura de evidencia fotográfica* | 3.3 | Capturas UI Dobles | Capturas dobles: Formulario de registro de labor con selector de las 7 labores (`app/(productor)/register-activity.tsx`) y paso de captura de evidencia fotográfica con georreferenciación. |
| **Figura 21** | *Interfaz de cola de sincronización fuera de línea y detalle del lote* | 3.3 | Capturas UI Dobles | Capturas dobles: Pantalla de cola Outbox con estado de conexión y acciones pendientes (`app/(productor)/offline-queue.tsx`) y modal de inspección técnica de labores. |
| **Figura 22** | *Interfaz de consola ejecutiva territorial y padrón de productores del rol administrador* | 3.3 | Capturas UI Dobles | Capturas dobles: Tablero general de indicadores territoriales con 4 KPIs (`app/(admin)/index.tsx`) y tabla del padrón oficial de productores (`app/(admin)/producers.tsx`). |
| **Figura 23** | *Interfaz de catastro de parcelas georreferenciadas y gestión de lotes* | 3.3 | Capturas UI Dobles | Capturas dobles: Módulo de catastro de parcelas con selector de mapa y altitud (`app/(admin)/parcels.tsx`) y administración de lotes con asignación de códigos inmutables (`app/(admin)/lots.tsx`). |
| **Figura 24** | *Interfaz de módulo de investigación científica y exportación SPSS/Excel* | 3.3 | Captura UI Única | Captura centrada del módulo de investigación (`app/(admin)/research.tsx`) con diseño cuasiexperimental, instrumentos pretest/posttest y botones de exportación a matrices SPSS (.sps) y Excel (.xlsx). |
| **Figura 25** | *Interfaz de configuración del sistema y conmutador de entorno* | 3.3 | Capturas UI Dobles | Capturas dobles: Configuración del sistema con conmutador de entorno Pruebas vs Producción Limpia (`app/(admin)/settings.tsx`) y diálogo de confirmación de modo de mantenimiento con telemetría. |
| **Figura 26** | *Interfaz pública de trazabilidad por escaneo de código QR y pasaporte digital* | 3.3 | Capturas UI Dobles | Capturas dobles: Ficha pública de trazabilidad abierta tras escanear el QR (`app/trace/[token].tsx`) con certificación de materia seca para exportación y sección de pasaporte digital interactivo. |
| **Figura 27** | *Prueba unitaria del motor de reglas agronómicas y reductor optimista (applyOutbox.test.ts)* | 4.1 | Código Monokai Test | Snippet de código de prueba en Bun Test ejecutando aserciones de validación para RN-02, RN-03 y proyección optimista de mutaciones en memoria. |
| **Figura 28** | *Diagrama de despliegue del sistema AGRONEX* | 5 | UML Despliegue | Diagrama UML formal de nodos de despliegue: Dispositivos de campo (Android APK y Navegador Web), Edge Serverless (Cloudflare CDN / Workers), Servidor VPS Ubuntu (Docker, Traefik Reverse Proxy SSL, Bun/Hono Container, PostgreSQL 17 Container con volumen persistente). |

---

## 5. Especificación Detallada de Secciones del Documento

### Sección 1: Planificación (Fase 1 XP)
- **1.1 Requerimientos Funcionales**: Presenta la Tabla 1 con los 16 RFs que abarcan todas las funciones del PRD maestro de AGRONEX.
- **1.2 Requerimientos No Funcionales**: Presenta la Tabla 2 con los 8 RNFs clasificados en calidad de software según ISO/IEC 25010.
- **1.3 Definición de Actores y Roles**: Presenta la Tabla 3 con la matriz de permisos para los roles Productor, Administrador y Público.
- **1.4 Historias de Usuario**:
  - Presenta la Tabla 4 con el catálogo de 12 historias de usuario.
  - Desarrolla las Tablas 5, 6, 7, 8 y 9 con las fichas completas en formato XP Card de 4 columnas iguales (1.625 in cada una) para `HU-01`, `HU-03`, `HU-07`, `HU-08` y `HU-12`.
- **1.5 Plan de Publicaciones (Iteraciones)**: Presenta la Tabla 10 con el cronograma de 5 iteraciones distribuidas en sprints de 2 semanas.
- **1.6 Diagrama de Casos de Uso General**: Presenta la Figura 2 ilustrando las relaciones actor-caso de uso con límite del sistema.

### Sección 2: Diseño (Fase 2 XP)
- **2.1 Arquitectura del Sistema**: Presenta la Figura 3 (Componentes) y la Figura 4 (Arquitectura por Capas), detallando el Dual-Backend y el patrón Offline-First Radical (Snapshot + Outbox).
- **2.2 Diagramas de Flujo y Secuencia**:
  - Figura 5: Diagrama de actividad de registro de labores de campo.
  - Figura 6: Diagrama de actividad del ciclo de sincronización transaccional con Savepoints.
  - Figura 7: Diagrama de secuencia de autenticación JWT y carga de Snapshot.
  - Figura 8: Diagrama de secuencia de sincronización atómica con deduplicación en `applied_actions`.
- **2.3 Diseño de Base de Datos**:
  - 2.3.1 Modelo Conceptual (Figura 9)
  - 2.3.2 Modelo Lógico (Figura 10)
  - 2.3.3 Modelo Físico (Figura 11)
  - 2.3.4 Tipos Enumerados (Tabla 11)
  - 2.3.5 Diccionario de Datos (Tablas 12, 13 y 14)
  - 2.3.6 Relaciones entre Entidades por Llave Foránea (Tabla 15)

### Sección 3: Codificación (Fase 3 XP)
- **3.1 Estructura del Proyecto y Stack Tecnológico**: Presenta la Tabla 16 y las Figuras 12 y 13 con los árboles de carpetas de backend y frontend.
- **3.2 Fragmentos de Código Principales**: Presenta las Figuras 14, 15, 16 y 17 con snippets en tema Monokai y marcos de ventana estilo macOS.
- **3.3 Interfaces de Usuario Desarrolladas**: Presenta las Figuras 18 a 26 integrando las capturas reales del sistema en alta resolución con formato de figura APA 7 (título en cursiva arriba, nota descriptiva abajo).

### Sección 4: Pruebas (Fase 4 XP)
- **4.1 Pruebas Unitarias y de Integración**: Presenta la Tabla 17 (resumen cuantitativo de la suite de pruebas) y la Figura 27 (código de prueba unitaria en Bun Test).
- **4.2 Pruebas de API**: Presenta la Tabla 18 con las 8 verificaciones de seguridad HTTP y protección de datos.
- **4.3 Pruebas de Aceptación**: Presenta la Tabla 19 con las pruebas de aceptación con usuarios en campo para las HUs principales.

### Sección 5: Despliegue (Lanzamiento) (Fase 5 XP)
- Presenta la Figura 28 con el diagrama de despliegue UML.
- Describe la infraestructura en VPS Ubuntu 24.04, Docker, Traefik SSL, Bun/Hono, PostgreSQL 17, Cloudflare Edge DO y distribución multiplataforma (Android APK y Web SPA).
- Conclusiones de ingeniería de software XP y lecciones aprendidas en el valle de Andarapa.

### Sección 6: Referencias
- 5 referencias bibliográficas académicas en formato APA 7ma edición con sangría francesa de 0.5 pulgadas:
  1. Beck, K. (2000). *Extreme Programming Explained: Embrace Change*. Addison-Wesley.
  2. Pressman, R. S., & Maxim, B. R. (2020). *Software Engineering: A Practitioner's Approach* (9th ed.). McGraw-Hill.
  3. Sommerville, I. (2016). *Software Engineering* (10th ed.). Pearson.
  4. Instituto Nacional de Calidad [INACAL]. (2021). *Norma Técnica Peruana NTP 011.018: Palto. Frutos frescos. Requisitos*. INACAL.
  5. Fowler, M. (2018). *Refactoring: Improving the Design of Existing Code* (2nd ed.). Addison-Wesley.
