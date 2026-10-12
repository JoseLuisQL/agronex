#!/usr/bin/env python3
"""
scripts/section_3_coding.py
===========================
Modulo de ensamblaje OpenXML para la Seccion 3 (Codificacion) del documento
de desarrollo de software XP de AGRONEX:
- Estructura del proyecto y stack tecnologico (Tabla 16, Figuras 12 y 13)
- Fragmentos de codigo fuente principales explicados (Figuras 14 a 17)
- Interfaces de usuario desarrolladas y descritas (Figuras 18 a 26)

Cumple estrictamente con las normas editoriales APA 7ma Edicion,
politica de cero emojis y cero em-dashes.
"""

from docx.shared import Inches, Pt
from docx.enum.text import WD_ALIGN_PARAGRAPH

from docx_helpers import (
    add_apa_paragraph,
    add_h1,
    add_h2,
    add_h3,
    add_table_label_and_title,
    add_table_note,
    create_apa_3line_table,
    add_figure_with_image_and_note,
)


def build_section_3_coding(doc):
    """Construye la Seccion 3 (Codificacion) completa del documento DOCX."""

    # ========================================================================
    # 3. CODIFICACION (FASE 3 XP)
    # ========================================================================
    add_h1(doc, "3. Codificacion")

    add_apa_paragraph(
        doc,
        "La fase de codificacion en Extreme Programming constituye el nucleo donde las decisiones de "
        "diseno se materializan en software ejecutable mediante practicas rigurosas de ingenieria. En "
        "AGRONEX se adoptaron las directivas fundamentales de XP propuestas por Beck (2000): programacion en "
        "parejas (Pair Programming), estandares uniformes de codificacion (Coding Standards), desarrollo "
        "guiado por pruebas (Test-Driven Development - TDD), diseno simple y propiedad colectiva del codigo. "
        "La programacion en parejas reunio de manera permanente a especialistas en desarrollo de software con "
        "expertos en agronomia del valle de Andarapa, permitiendo validar las reglas de negocio en tiempo real "
        "directamente en el codigo fuente."
    )

    add_apa_paragraph(
        doc,
        "Los estandares de codificacion impusieron una politica de cero tolerancia al tipo any en TypeScript, "
        "asegurando tipado estricto de extremo a extremo desde los contratos compartidos en packages/contracts "
        "hasta los controladores de base de datos. Asimismo, se establecio una arquitectura inmutable para el "
        "manejo de estado en el cliente, donde las mutaciones offline no alteran directamente el objeto en "
        "memoria sino que generan proyecciones optimistas mediante funciones puras. En los apartados siguientes "
        "se presenta la organizacion del codigo, el stack tecnologico formal, los fragmentos medulares del sistema "
        "y el catalogo completo de interfaces graficas construidas."
    )

    # ------------------------------------------------------------------------
    # 3.1 Estructura del Proyecto y Stack Tecnologico
    # ------------------------------------------------------------------------
    add_h2(doc, "3.1 Estructura del Proyecto y Stack Tecnologico")

    add_apa_paragraph(
        doc,
        "La seleccion tecnologica de AGRONEX obedece a criterios de rendimiento nativo, capacidad de "
        "ejecucion offline y portabilidad entre dispositivos moviles Android y navegadores web modernos. Se "
        "evitaron librerias sobrecargadas o generadores de codigo pesados, priorizando dependencias probadas de "
        "alta velocidad de ejecucion y bajo consumo de memoria. En la Tabla 16 se sintetiza el stack tecnologico "
        "oficial y aprobado para las capas de frontend, backend, base de datos y validacion de datos."
    )

    # TABLA 16
    add_table_label_and_title(
        doc,
        "Tabla 16",
        "Stack tecnologico del sistema multiplataforma AGRONEX",
    )
    t16_headers = ["Capa Arquitectonica", "Tecnologia / Libreria", "Version", "Rol en el Sistema"]
    t16_widths = [2016, 2160, 1152, 4032]  # Suma exacta: 9,360 dxa (1.4 in, 1.5 in, 0.8 in, 2.8 in)
    t16_aligns = [WD_ALIGN_PARAGRAPH.LEFT, WD_ALIGN_PARAGRAPH.LEFT, WD_ALIGN_PARAGRAPH.CENTER, WD_ALIGN_PARAGRAPH.LEFT]
    t16_data = [
        [
            "Frontend Multiplataforma",
            "Expo SDK",
            "v54.0.0",
            "Framework integral para compilacion nativa de Android APK y despliegue Web SPA.",
        ],
        [
            "Frontend Multiplataforma",
            "React Native",
            "v0.81.5",
            "Motor de renderizado de componentes nativos con puente de ejecucion de alto rendimiento.",
        ],
        [
            "Enrutamiento Declarativo",
            "Expo Router",
            "v6.0.0",
            "Enrutamiento basado en archivos con soporte para rutas agrupadas por rol (app/).",
        ],
        [
            "Estado y Cache de Red",
            "TanStack Query",
            "v5.0.0",
            "Gestion asincrona de cache, reintentos de red e invalidacion reactiva de consultas.",
        ],
        [
            "Contexto Modular",
            "@nkzw/create-context-hook",
            "v1.1.0",
            "Gestion de contexto modular para sesion, sincronizacion outbox y conmutacion de temas.",
        ],
        [
            "Persistencia Local",
            "AsyncStorage",
            "v2.1.0",
            "Almacenamiento seguro particionado por DNI (agro_snap_v1_{dni}) para soporte offline total.",
        ],
        [
            "Iconografia Vectorial",
            "Lucide React Native",
            "v0.475.0",
            "Iconografia profesional con trazo uniforme de 1.5 pt en cumplimiento de Cero Emojis.",
        ],
        [
            "Animacion y Gestos",
            "React Native Reanimated",
            "v3.16.0",
            "Fisica de resortes en hilo de UI respetando preferencias de movimiento reducido.",
        ],
        [
            "Backend VPS Runtime",
            "Bun",
            "v1.2.0+",
            "Runtime rapido para servidor web Hono y ejecucion de pruebas de contratos y reglas.",
        ],
        [
            "Framework Web Backend",
            "Hono",
            "v4.6.0+",
            "Framework minimalista y tipado para servicios REST, middlewares y transacciones.",
        ],
        [
            "Base de Datos Relacional",
            "PostgreSQL",
            "v17.2",
            "Motor de base de datos relacional con soporte transaccional ACID, JSONB y UUID v4.",
        ],
        [
            "Driver Nativo SQL",
            "pg (node-postgres)",
            "v8.13.0",
            "Pool de conexiones de alto desempeno con helper withTx para control de savepoints.",
        ],
        [
            "Backend Serverless Edge",
            "Cloudflare Workers + DO",
            "Compat 2024",
            "Actor stateful AgronexStore para redundancia distribuida y baja latencia de borde.",
        ],
        [
            "Validacion de Datos",
            "Zod",
            "v3.24.0",
            "Esquemas de validacion estricta y sincronica para reglas de negocio RN-01 a RN-05.",
        ],
        [
            "Lenguaje Unificado",
            "TypeScript",
            "v5.8.0",
            "Tipado estricto end-to-end garantizando cero uso de any en toda la base de codigo.",
        ],
        [
            "Motor de Pruebas",
            "Bun Test",
            "Integrado",
            "Suite de ejecucion para 623 pruebas unitarias, contratos y simulaciones de campo.",
        ],
    ]
    create_apa_3line_table(doc, t16_headers, t16_data, t16_widths, t16_aligns)
    add_table_note(
        doc,
        "Elaboracion propia. Detalla las versiones y funciones de cada tecnologia aprobada en el stack inmutable de AGRONEX.",
    )

    add_apa_paragraph(
        doc,
        "La base de codigo se organiza en un repositorio estructurado como monorrepositorio modular. En la "
        "carpeta server/ se ubica el backend en Bun y Hono, subdividido en capas de controladores (routes/), "
        "middlewares de autenticacion y cors (middleware/), esquema relacional (schema.sql) y utilitarios "
        "transaccionales (db.ts). En la Figura 12 se exhibe el arbol jerarquico de carpetas del backend en "
        "el explorador visual de Visual Studio Code."
    )

    # FIGURA 12
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 12",
        title_text="Arbol de estructura del backend (Bun + Hono + TypeScript)",
        image_filename="figura_12.png",
        note_text="Elaboracion propia en entorno VS Code. Detalla la jerarquia modular de server/src con rutas de autenticacion, sincronizacion por lotes, despachador transaccional, esquema SQL y middlewares de seguridad.",
        width_inches=4.4,
    )

    add_apa_paragraph(
        doc,
        "Por su parte, la aplicacion cliente reside en la carpeta expo/, aprovechando el enrutamiento "
        "declarativo basado en el sistema de archivos provisto por Expo Router v6 dentro de app/. Las rutas se "
        "agrupan por roles mediante carpetas entre parentesis: (auth) para acceso, (productor) para el cuaderno "
        "de campo, (admin) para la gestion territorial y trace/[token] para la trazabilidad publica ciudadana. "
        "Adicionalmente, src/ alberga el sistema de diseno botnico andino (theme/), componentes accesibles (components/) "
        "y el motor de sincronizacion offline (context/). En la Figura 13 se aprecia el arbol de directorios del frontend."
    )

    # FIGURA 13
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 13",
        title_text="Arbol de estructura del frontend (Expo SDK 54 / React Native 0.81.5)",
        image_filename="figura_13.png",
        note_text="Elaboracion propia en entorno VS Code. Muestra la organizacion de expo/app con rutas protegidas por roles (auth, productor, admin, trace), primitivas accesibles de interfaz y contexto modular de sincronizacion.",
        width_inches=4.4,
    )

    # ------------------------------------------------------------------------
    # 3.2 Fragmentos de Codigo Principales
    # ------------------------------------------------------------------------
    add_h2(doc, "3.2 Fragmentos de Codigo Principales")

    add_apa_paragraph(
        doc,
        "Con el proposito de evidenciar la implementacion practica de los patrones arquitectonicos y las "
        "reglas de negocio aprobadas para el proyecto, a continuacion se analizan cuatro fragmentos de codigo "
        "fuente medulares: el reductor optimista inmutable, la validacion estricta de reglas agronomicas, el "
        "despachador transaccional con Savepoints y el middleware simetrico de autenticacion JWT."
    )

    # 3.2.1 Reductor Funcional Optimista Puro
    add_h3(doc, "3.2.1 Reductor Funcional Optimista Puro (applyOutbox.ts)")

    add_apa_paragraph(
        doc,
        "El archivo applyOutbox.ts alberga la funcion pura responsable de proporcionar 0 ms de latencia "
        "visual en campo. Cada vez que el productor interactua con la interfaz registrando o modificando "
        "una labor, la accion se encola en outbox y se ejecuta el reductor: este toma una copia profunda del "
        "Snapshot base consolidado y le proyecta secuencialmente las mutaciones locales pendientes, "
        "devolviendo una nueva estructura inmutable sin mutar el estado anterior. En la Figura 14 se presenta "
        "el fragmento de codigo del reductor funcional."
    )

    # FIGURA 14
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 14",
        title_text="Reductor funcional optimista puro (applyOutbox.ts)",
        image_filename="figura_14.png",
        note_text="Elaboracion propia a partir del codigo fuente de expo/src/context/applyOutbox.ts. Muestra el despachador inmutable que proyecta las acciones de la outbox sobre el snapshot en memoria con latencia visual de 0 ms.",
        width_inches=5.0,
    )

    # 3.2.2 Validacion Estricta de Reglas Agronomicas
    add_h3(doc, "3.2.2 Validacion Estricta de Reglas Agronomicas (validation.ts)")

    add_apa_paragraph(
        doc,
        "Las cinco reglas de negocio agronomico de Andarapa (RN-01 a RN-05) se implementaron formalmente "
        "en el paquete unificado packages/contracts utilizando esquemas Zod. Esto garantiza que la misma regla "
        "se ejecute de forma simetrica tanto en el cliente durante la captura offline como en el servidor antes "
        "de persistir en PostgreSQL 17. En particular, se validan la inmutabilidad de codigos de lote (RN-01), "
        "la prohibicion de fechas futuras en zona horaria America/Lima (RN-02), el umbral de materia seca "
        "mayor o igual al 21.5% para cosecha exportable (RN-03), el rango altitudinal de 2,000 a 3,800 m s.n.m. (RN-04) "
        "y la anulacion logica obligatoria para lotes con historial (RN-05). La Figura 15 exhibe estas reglas."
    )

    # FIGURA 15
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 15",
        title_text="Validacion estricta de reglas agronomicas (validation.ts / agronomicRules.ts)",
        image_filename="figura_15.png",
        note_text="Elaboracion propia a partir de packages/contracts/src/validation.ts. Muestra las aserciones de validacion de las reglas agronomicas RN-01 a RN-05 con esquemas Zod ejecutados de forma simetrica en cliente y servidor.",
        width_inches=5.0,
    )

    # 3.2.3 Despachador Transaccional con Savepoints
    add_h3(doc, "3.2.3 Despachador Transaccional con Savepoints y Deduplicacion (actions.ts)")

    add_apa_paragraph(
        doc,
        "En el archivo server/src/routes/actions.ts se encuentra el motor de sincronizacion backend. Para "
        "garantizar que un lote de 20 acciones no sea abortado en su totalidad si una sola accion presenta "
        "un conflicto de validacion, cada ClientAction se aísla dentro de un SAVEPOINT action_sp_${index}. El "
        "despachador consulta la tabla applied_actions con el UUID de la accion; si ya fue procesada, responde "
        "ok: true de inmediato sin duplicar inserciones. Si es nueva, ejecuta la operacion SQL y marca la "
        "accion. Si ocurre un fallo, ejecuta ROLLBACK TO SAVEPOINT devolviendo un error clasificado en "
        "errorKind sin afectar al resto de mutaciones. En la Figura 16 se expone este fragmento."
    )

    # FIGURA 16
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 16",
        title_text="Despachador transaccional con Savepoints y deduplicacion (actions.ts)",
        image_filename="figura_16.png",
        note_text="Elaboracion propia a partir de server/src/routes/actions.ts. Ilustra el aislamiento por Savepoints de cada ClientAction en PostgreSQL 17, garantizando atomisidad por accion e idempotencia mediante deduplicacion.",
        width_inches=5.0,
    )

    # 3.2.4 Middleware de Autenticacion Simetrica JWT
    add_h3(doc, "3.2.4 Middleware de Autenticacion Simetrica JWT (auth.middleware.ts)")

    add_apa_paragraph(
        doc,
        "El archivo server/src/middleware/auth.middleware.ts implementa la verificacion de seguridad para "
        "todas las rutas protegidas. Extrae el token de portador (Bearer) del encabezado Authorization o el "
        "token de sesion X-AGRO-Token, valida la firma criptografica utilizando la variable de entorno "
        "JWT_SECRET, e inyecta en el contexto de Hono el objeto de usuario con su rol RBAC correspondiente. "
        "Este patron se replica simetricamente en el actor Cloudflare Durable Objects, impidiendo accesos no "
        "autorizados a nivel de borde. La Figura 17 muestra el codigo del middleware."
    )

    # FIGURA 17
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 17",
        title_text="Middleware de autenticacion simetrica con verificacion JWT (auth.middleware.ts)",
        image_filename="figura_17.png",
        note_text="Elaboracion propia a partir de server/src/middleware/auth.middleware.ts. Modela la validacion criptografica del token de portador, extraccion del rol RBAC del usuario y proteccion simetrica de endpoints.",
        width_inches=5.0,
    )

    # ------------------------------------------------------------------------
    # 3.3 Interfaces de Usuario Desarrolladas
    # ------------------------------------------------------------------------
    add_h2(doc, "3.3 Interfaces de Usuario Desarrolladas")

    add_apa_paragraph(
        doc,
        "El sistema AGRONEX implementa una arquitectura de interfaz de usuario de simetria dual multiplataforma, "
        "articulada en dos entornos operacionales complementarios: una aplicacion Movil Android nativa (APK para "
        "productores en campo) y una aplicacion Web Responsive de escritorio (SPA para administracion territorial en "
        "pantallas >=1024 px). Ambas soluciones comparten el sistema «Andean Botanical Precision» bajo normas de cero "
        "emojis, cero em-dashes, iconografia Lucide de 1.5 pt y areas tactiles de 44x44 px. En campo, la version Movil "
        "Android opera bajo Offline-First con AsyncStorage particionado por DNI, reductor puro applyOutbox (0 ms de "
        "latencia), camara y GPS. En gabinete, la version Web Responsive activa DesktopSidebar (260 px) y contenedor "
        "max-w-7xl para catastro WGS84, regla RN-04, padron, investigacion SPSS/Excel, control de entorno y trazabilidad "
        "QR. A continuacion se describen las 9 interfaces funcionales sobre lienzo blanco puro."
    )

    # 3.3.1 Inicio de Sesion
    add_h3(doc, "3.3.1 Pantalla de Inicio de Sesion y Acceso por Roles (Movil y Escritorio)")

    add_apa_paragraph(
        doc,
        "La pantalla de inicio de sesion (app/(auth)/login.tsx) gestiona la autenticacion y el control RBAC. En la "
        "aplicacion Movil Android (APK), los agricultores ingresan con DNI y contrasena, disponiendo de un selector de "
        "cuentas demostrativas que agiliza capacitaciones en campo sin digitacion compleja. En la aplicacion Web Responsive "
        "de escritorio, los supervisores acceden mediante un portal web de alta resolucion con validacion criptografica "
        "JWT, redireccion automatica por rol y selector de tema claro y oscuro. En la Figura 18 se exhibe esta interfaz dual."
    )

    # FIGURA 18
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 18",
        title_text="Interfaz de inicio de sesion del sistema AGRONEX (Movil Android APK y Web Escritorio SPA)",
        image_filename="figura_18.png",
        note_text="Capturas reales de expo/app/(auth)/login.tsx sobre lienzo blanco puro. Composicion lado a lado: (a) [Movil Android APK] terminal movil para productores de campo, y (b) [Web Escritorio SPA] portal web para administracion territorial.",
        width_inches=4.4,
    )

    # 3.3.2 Consola del Productor y Cuaderno de Campo
    add_h3(doc, "3.3.2 Consola Principal del Productor y Cuaderno de Campo Digital (Movil y Escritorio)")

    add_apa_paragraph(
        doc,
        "La consola del productor (app/(productor)/index.tsx) y el visor de lote (app/(productor)/lot/[id].tsx) conforman "
        "el cuaderno digital. En la aplicacion Movil Android (APK), el productor dispone de un tablero tactil con resumen "
        "de parcelas, telemetria de conectividad y accesos rapidos de 44x44 px para registrar labores. En la aplicacion "
        "Web Responsive de escritorio, los supervisores inspeccionan el expediente agronomico del predio: variedad Hass, "
        "patron portainjerto, arboles, codigo inmutable RN-01 y token QR permanente. La Figura 19 ilustra ambas pantallas."
    )

    # FIGURA 19
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 19",
        title_text="Interfaz de consola del productor y cuaderno de campo digital (Movil Android APK y Web Escritorio SPA)",
        image_filename="figura_19.png",
        note_text="Capturas de pantalla reales sobre lienzo blanco puro. Composicion dual: (a) [Movil Android APK] consola del productor en campo (app/(productor)/index.tsx), y (b) [Web Escritorio SPA] cuaderno de campo con visor de lote y QR (app/(productor)/lot/[id].tsx).",
        width_inches=5.2,
    )

    # 3.3.3 Registro de Labor y Evidencia Fotografica
    add_h3(doc, "3.3.3 Registro de Labores Agronomicas y Captura de Evidencias Fotograficas")

    add_apa_paragraph(
        doc,
        "El formulario modal (app/(productor)/register-activity.tsx) documenta las siete labores tecnicas de palto Hass. "
        "En la aplicacion Movil Android (APK), los campos se adaptan dinamicamente y validan con Zod dosis, volumenes y materia "
        "seca RN-03 (>= 21.5%), capturando fotos con camara y GPS directo. En la aplicacion Web Responsive de escritorio, los "
        "auditores examinan las evidencias en alta definicion con estampa temporal de campo. La Figura 20 muestra este modulo."
    )

    # FIGURA 20
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 20",
        title_text="Interfaz de registro de labor agronomica y captura de evidencia fotografica (Movil Android APK y Web Escritorio SPA)",
        image_filename="figura_20.png",
        note_text="Capturas reales de app/(productor)/register-activity.tsx sobre lienzo blanco puro. Composicion dual: (a) [Movil Android APK] formulario modal de 7 labores, y (b) [Web Escritorio SPA] visor de evidencias fotograficas con metadatos GPS.",
        width_inches=5.2,
    )

    # 3.3.4 Cola de Sincronizacion Fuera de Linea
    add_h3(doc, "3.3.4 Cola de Sincronizacion Fuera de Linea e Inspeccion Tecnica de Evidencias")

    add_apa_paragraph(
        doc,
        "La pantalla de cola fuera de linea (app/(productor)/offline-queue.tsx) otorga control sobre las transacciones locales. "
        "En la aplicacion Movil Android (APK), el productor monitorea las tarjetas Outbox en AsyncStorage con reintentos backoff y "
        "envio manual forzado al conectar a red. En la aplicacion Web Responsive de escritorio, los auditores usan el modal "
        "EvidenceInspectModal.tsx para verificar nitidez, hash criptografico y geolocalizacion. La Figura 21 expone estas vistas."
    )

    # FIGURA 21
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 21",
        title_text="Interfaz de cola de sincronizacion fuera de linea y detalle del lote (Movil Android APK y Web Escritorio SPA)",
        image_filename="figura_21.png",
        note_text="Capturas de pantalla reales sobre lienzo blanco puro. Composicion dual: (a) [Movil Android APK] cola Outbox FIFO y telemetria de red (app/(productor)/offline-queue.tsx), y (b) [Web Escritorio SPA] modal de inspeccion tecnica de evidencias.",
        width_inches=5.2,
    )

    # 3.3.5 Consola Territorial y Padron de Productores
    add_h3(doc, "3.3.5 Consola Territorial y Padron Oficial de Productores en Escritorio y Movil")

    add_apa_paragraph(
        doc,
        "La gobernanza del valle se gestiona desde app/(admin)/index.tsx y app/(admin)/producers.tsx. En la aplicacion Web "
        "Responsive de escritorio, el tablero activa DesktopSidebar y contenedor max-w-7xl con indicadores clave: productores, "
        "parcelas, lotes y porcentaje de labores auditadas. En la aplicacion Movil Android (APK), los directivos en recorrido rural "
        "consultan el padron en lista tactil compacta para supervision in situ. En la Figura 22 se presentan ambas consolas."
    )

    # FIGURA 22
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 22",
        title_text="Interfaz de consola ejecutiva territorial y padron de productores del rol administrador (Web Escritorio SPA y Movil Android APK)",
        image_filename="figura_22.png",
        note_text="Capturas reales sobre lienzo blanco puro. Composicion dual: (a) [Web Escritorio SPA] tablero de mando territorial con KPIs (app/(admin)/index.tsx), y (b) [Movil Android APK] padron oficial de productores de Andarapa (app/(admin)/producers.tsx).",
        width_inches=5.2,
    )

    # 3.3.6 Catastro Georreferenciado y Administracion de Lotes
    add_h3(doc, "3.3.6 Catastro Georreferenciado de Parcelas y Administracion de Lotes")

    add_apa_paragraph(
        doc,
        "La administracion predial opera en app/(admin)/parcels.tsx y lots.tsx. En la aplicacion Movil Android (APK), el agrónomo "
        "registra vertices y altitud con el chip GPS del movil, ejecutando la regla RN-04 (2,000 a 3,800 m s.n.m.). En la aplicacion "
        "Web Responsive de escritorio, los tecnicos usan el selector cartografico interactivo MapPickerModal.tsx en gabinete, trazando "
        "poligonos WGS84, asignando codigos inmutables y generando tokens QR. En la Figura 23 se visualiza esta administracion predial."
    )

    # FIGURA 23
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 23",
        title_text="Interfaz de catastro de parcelas georreferenciadas y gestion de lotes (Movil Android APK y Web Escritorio SPA)",
        image_filename="figura_23.png",
        note_text="Capturas de pantalla reales sobre lienzo blanco puro. Composicion dual: (a) [Movil Android APK] captura GPS en terreno con validacion altitudinal RN-04 (app/(admin)/parcels.tsx), y (b) [Web Escritorio SPA] selector cartografico interactivo (MapPickerModal.tsx).",
        width_inches=5.2,
    )

    # 3.3.7 Investigacion Cientifica y Exportacion SPSS/Excel
    add_h3(doc, "3.3.7 Modulo de Investigacion Cientifica y Motores de Exportacion SPSS/Excel")

    add_apa_paragraph(
        doc,
        "El modulo de investigacion cientifica (app/(admin)/research.tsx) opera en la aplicacion Web Responsive de escritorio a "
        "ancho completo, respaldando el rigor academico de la tesis en Andarapa. Registra las evaluaciones pretest y posttest de "
        "los 14 productores de la muestra en trazabilidad y gestion, e integra motores analiticos que generan matrices directas para "
        "IBM SPSS (.sps) y hojas de calculo Excel (.xlsx) para pruebas inferenciales de Wilcoxon. En la Figura 24 se aprecia este panel."
    )

    # FIGURA 24
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 24",
        title_text="Interfaz de modulo de investigacion cientifica y exportacion SPSS/Excel ([Web Escritorio SPA])",
        image_filename="figura_24.png",
        note_text="Captura real a ancho completo sobre lienzo blanco puro de app/(admin)/research.tsx. Modela en [Web Escritorio SPA] la consola cuasiexperimental con matriz N=14 (pretest y posttest) y exportacion a SPSS y Excel.",
        width_inches=4.4,
    )

    # 3.3.8 Configuracion del Sistema y Conmutador de Entorno
    add_h3(doc, "3.3.8 Configuracion del Sistema, Conmutador de Entorno y Seguridad Transaccional")

    add_apa_paragraph(
        doc,
        "La consola de configuracion (app/(admin)/settings.tsx) centraliza el control del sistema. En la aplicacion Web Responsive "
        "de escritorio, permite alternar temas, activar modo mantenimiento (HTTP 503 para proteger la cola Outbox movil) y conmutar "
        "transaccionalmente entre el entorno demostrativo y produccion limpia. En la aplicacion Movil Android (APK), operaciones criticas "
        "requieren confirmacion modal con rollback seguro y registro indeleble en system_audit_logs. La Figura 25 exhibe este modulo."
    )

    # FIGURA 25
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 25",
        title_text="Interfaz de configuracion del sistema y conmutador de entorno (Web Escritorio SPA y Movil Android APK)",
        image_filename="figura_25.png",
        note_text="Capturas reales de app/(admin)/settings.tsx sobre lienzo blanco puro. Composicion dual: (a) [Web Escritorio SPA] panel de configuracion y conmutador de entorno, y (b) [Movil Android APK] dialogo de confirmacion con proteccion transaccional.",
        width_inches=5.2,
    )

    # 3.3.9 Portal Publico de Trazabilidad QR y Pasaporte Digital
    add_h3(doc, "3.3.9 Portal Publico de Trazabilidad QR y Pasaporte Digital Interactivo")

    add_apa_paragraph(
        doc,
        "El portal publico (app/trace/[token].tsx) materializa la transparencia comercial del palto Hass. Accesible sin credenciales "
        "al escanear el codigo QR del empaque, en la aplicacion Web Responsive de escritorio expone la ficha de certificacion con el "
        "sello de materia seca exportable (RN-03 >= 21.5%) y mapa de cultivo. En terminales moviles Android, despliega el pasaporte "
        "digital interactivo con bitacora de labores, fotos de campo y formulario de retroalimentacion. La Figura 26 presenta esta vista."
    )

    # FIGURA 26
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 26",
        title_text="Interfaz publica de trazabilidad por escaneo de codigo QR y pasaporte digital (Web Escritorio SPA y Movil Android APK)",
        image_filename="figura_26.png",
        note_text="Capturas de pantalla reales de app/trace/[token].tsx sobre lienzo blanco puro. Composicion dual: (a) [Web Escritorio SPA] ficha publica con sello de certificacion de materia seca RN-03, y (b) [Movil Android APK] pasaporte digital interactivo con evidencias.",
        width_inches=5.2,
    )
