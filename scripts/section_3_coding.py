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
        "El diseno de la interfaz de usuario se rige por el sistema visual «Andean Botanical Precision», "
        "concebido expresamente para soportar las condiciones de operacion en campo del distrito de Andarapa. "
        "Sus directivas no negociables incluyen: prohibicion estricta de caracteres emoji, prohibicion de guiones "
        "largos (em-dashes), iconografia vectorial profesional unificada mediante Lucide con grosor uniforme de "
        "1.5 pt, areas tactiles minimas de 44x44 pixeles para manipulacion comoda con guantes o dedos humedos, y "
        "contraste solar superior a 7:1 (WCAG AAA) para lectura nitida bajo alta radiacion solar a 2,850 m s.n.m. "
        "Asimismo, se garantiza simetria responsiva entre dispositivos moviles (<1024 px) y pantallas de "
        "escritorio (>=1024 px). A continuacion, se describen las 9 pantallas funcionales del sistema."
    )

    # 3.3.1 Inicio de Sesion
    add_h3(doc, "3.3.1 Pantalla de Inicio de Sesion y Acceso por Roles")

    add_apa_paragraph(
        doc,
        "La pantalla de inicio de sesion (app/(auth)/login.tsx) permite a los productores y administradores "
        "acceder al sistema ingresando su DNI y contrasena segura. Para agilizar los talleres de capacitacion "
        "y pruebas de campo en Andarapa, se incorporo un selector interactivo de cuentas demostrativas que "
        "precarga credenciales autorizadas con un solo toque. La pantalla cuenta con anillo de foco visible, "
        "botones con respuesta elastica Reanimated y conmutador accesible de tema claro y oscuro en la cabecera. "
        "En la Figura 18 se aprecia la captura de la interfaz de inicio de sesion."
    )

    # FIGURA 18
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 18",
        title_text="Interfaz de inicio de sesion del sistema AGRONEX",
        image_filename="figura_18.png",
        note_text="Captura de pantalla real de app/(auth)/login.tsx. Muestra el formulario de inicio de sesion con validacion de DNI, selector de credenciales de prueba y soporte accesible de tema claro y oscuro.",
        width_inches=4.6,
    )

    # 3.3.2 Consola del Productor y Cuaderno de Campo
    add_h3(doc, "3.3.2 Consola Principal del Productor y Cuaderno de Campo Digital")

    add_apa_paragraph(
        doc,
        "La consola principal del productor (app/(productor)/index.tsx) y la vista de detalle del lote "
        "(app/(productor)/lot/[id].tsx) conforman el cuaderno de campo digital del agricultor. En el panel "
        "superior se despliega el resumen de parcelas y lotes a su cargo, junto con telemetria en tiempo real "
        "del estado de red y sincronizacion. En la seccion inferior se habilitan accesos rapidos para el registro "
        "inmediato de las siete labores culturales, mientras que el visor del lote detalla la variedad botanica Hass, "
        "el patron portainjerto, el conteo de arboles y el codigo inmutable del predio. La Figura 19 presenta "
        "ambas vistas en composicion dual."
    )

    # FIGURA 19
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 19",
        title_text="Interfaz de consola del productor y cuaderno de campo",
        image_filename="figura_19.png",
        note_text="Capturas de pantalla reales de app/(productor)/index.tsx y app/(productor)/lot/[id].tsx. Ilustran el panel principal del productor con metricas de campo y el visor detallado del lote agronomico.",
        width_inches=6.2,
    )

    # 3.3.3 Registro de Labor y Evidencia Fotografica
    add_h3(doc, "3.3.3 Registro de Labores Agronomicas y Captura de Evidencias Fotograficas")

    add_apa_paragraph(
        doc,
        "El formulario modal de registro de labores (app/(productor)/register-activity.tsx) permite documentar "
        "cualquiera de las siete labores tecnicas: riego, fertilizacion, poda, sanidad, cosecha, postcosecha y "
        "aplicacion de insumos foliares. Los campos del formulario se adaptan dinamicamente segun la labor "
        "seleccionada, realizando validacion matematica instantanea de dosis y materias secas. Seguidamente, el "
        "productor puede adjuntar fotografias de evidencia capturadas con la camara del telefono, registrando la "
        "georreferenciacion y la marca temporal de campo. En la Figura 20 se ilustran el formulario y el paso de captura."
    )

    # FIGURA 20
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 20",
        title_text="Interfaz de registro de labor agronomica y captura de evidencia fotografica",
        image_filename="figura_20.png",
        note_text="Capturas de pantalla reales de app/(productor)/register-activity.tsx. Muestran el formulario modal de registro de labores de campo con selector de tipo de labor y la interfaz de carga de evidencias fotograficas.",
        width_inches=6.2,
    )

    # 3.3.4 Cola de Sincronizacion Fuera de Linea
    add_h3(doc, "3.3.4 Cola de Sincronizacion Fuera de Linea y Detalle del Lote")

    add_apa_paragraph(
        doc,
        "La pantalla de cola fuera de linea (app/(productor)/offline-queue.tsx) otorga al productor total "
        "transparencia sobre las operaciones locales pendientes de transmision al servidor. Cada tarjeta detalla "
        "el tipo de labor, la fecha, el lote asociado y el estado del registro. La interfaz incluye un indicador "
        "activo de conectividad que notifica si el dispositivo opera en modo sin red o en linea, asi como un "
        "boton de sincronizacion manual que permite forzar el vaciado de la cola en cuanto se recupera la cobertura "
        "movil. La Figura 21 muestra la pantalla de cola de sincronizacion fuera de linea."
    )

    # FIGURA 21
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 21",
        title_text="Interfaz de cola de sincronizacion fuera de linea y detalle del lote",
        image_filename="figura_21.png",
        note_text="Capturas de pantalla reales de app/(productor)/offline-queue.tsx. Describen la lista de acciones en cola de sincronizacion local, telemetria de conectividad y control manual de transmision transaccional.",
        width_inches=6.2,
    )

    # 3.3.5 Consola Territorial y Padron de Productores
    add_h3(doc, "3.3.5 Consola Territorial y Padron de Productores")

    add_apa_paragraph(
        doc,
        "La consola ejecutiva del administrador (app/(admin)/index.tsx) y el padron de productores "
        "(app/(admin)/producers.tsx) estan concebidos para la gestion territorial en estaciones de trabajo y "
        "computadoras portatiles. En resoluciones mayores a 1024 pixeles se activa la barra lateral de navegacion "
        "fija (DesktopSidebar) y el contenedor centrado max-w-7xl. El tablero exhibe cuatro indicadores clave: "
        "total de productores empadronados, parcelas georreferenciadas, lotes registrados y porcentaje de labores "
        "auditadas, ademas del directorio interactivo de agricultores. La Figura 22 ilustra ambas interfaces."
    )

    # FIGURA 22
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 22",
        title_text="Interfaz de consola ejecutiva territorial y padron de productores del rol administrador",
        image_filename="figura_22.png",
        note_text="Capturas de pantalla reales de app/(admin)/index.tsx y app/(admin)/producers.tsx. Muestran el tablero de mando ejecutivo con indicadores territoriales y el padron oficial de productores de Andarapa.",
        width_inches=6.2,
    )

    # 3.3.6 Catastro Georreferenciado y Administracion de Lotes
    add_h3(doc, "3.3.6 Catastro Georreferenciado de Parcelas y Administracion de Lotes")

    add_apa_paragraph(
        doc,
        "Los modulos de catastro de parcelas (app/(admin)/parcels.tsx) y gestion de lotes (app/(admin)/lots.tsx) "
        "facilitan la organizacion espacial del valle. Al ingresar una parcela se capturan las coordenadas GPS "
        "y se valida obligatoriamente la regla RN-04 para confirmar que el terreno se encuentre en la franja "
        "ecologica de 2,000 a 3,800 m s.n.m. En la gestion de lotes, el administrador asigna el codigo inmutable "
        "y supervisa la generacion automatica del token QR permanente utilizado en las etiquetas de comercializacion. "
        "En la Figura 23 se visualiza la administracion catastral de parcelas y lotes."
    )

    # FIGURA 23
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 23",
        title_text="Interfaz de catastro de parcelas georreferenciadas y gestion de lotes",
        image_filename="figura_23.png",
        note_text="Capturas de pantalla reales de app/(admin)/parcels.tsx y app/(admin)/lots.tsx. Ilustran la gestion catastral de parcelas georreferenciadas con validacion altitudinal y el control de lotes con codigos inmutables.",
        width_inches=6.2,
    )

    # 3.3.7 Investigacion Cientifica y Exportacion SPSS/Excel
    add_h3(doc, "3.3.7 Modulo de Investigacion Cientifica y Exportacion SPSS/Excel")

    add_apa_paragraph(
        doc,
        "El modulo de investigacion cientifica (app/(admin)/research.tsx) responde directamente al rigor "
        "academico y metodologico de la tesis universitaria vinculada al proyecto. Permite registrar las "
        "evaluaciones pretest y posttest aplicadas a los 14 productores de la muestra cuasiexperimental de "
        "Andarapa sobre las dimensiones de trazabilidad y gestion. La pantalla incluye motores de exportacion "
        "que generan matrices de datos directas para el paquete estadistico IBM SPSS (.sps) y libros de calculo "
        "Excel (.xlsx), posibilitando la prueba de hipotesis mediante estadistica inferencial (Wilcoxon). En la "
        "Figura 24 se aprecia la interfaz de investigacion cientifica."
    )

    # FIGURA 24
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 24",
        title_text="Interfaz de modulo de investigacion cientifica y exportacion SPSS/Excel",
        image_filename="figura_24.png",
        note_text="Captura de pantalla real de app/(admin)/research.tsx. Muestra el entorno de captura de instrumentos de medicion cuasiexperimental pretest y posttest con opciones de exportacion hacia SPSS y Excel.",
        width_inches=4.8,
    )

    # 3.3.8 Configuracion del Sistema y Conmutador de Entorno
    add_h3(doc, "3.3.8 Configuracion del Sistema, Conmutador de Entorno y Telemetria")

    add_apa_paragraph(
        doc,
        "La consola de configuracion del sistema (app/(admin)/settings.tsx) provee funciones avanzadas de "
        "administracion del entorno operativo. Incorpora un selector de temas (Claro, Oscuro o Deteccion Automatica), "
        "un conmutador de modo de mantenimiento que responde temporalmente con codigo HTTP 503 para proteger la cola "
        "outbox sin perdida de datos, y un interruptor transaccional de entorno que permite conmutar entre el padron "
        "de pruebas cientificas (con datos demostrativos de Andarapa) y un entorno de produccion limpio. Cada conmutacion "
        "se audita de forma indeleble en la tabla system_audit_logs. La Figura 25 exhibe este panel."
    )

    # FIGURA 25
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 25",
        title_text="Interfaz de configuracion del sistema y conmutador de entorno",
        image_filename="figura_25.png",
        note_text="Capturas de pantalla reales de app/(admin)/settings.tsx. Describen el selector de temas, el conmutador de entorno pruebas/produccion, el control de modo mantenimiento y el visor de registros de auditoria.",
        width_inches=6.2,
    )

    # 3.3.9 Portal Publico de Trazabilidad QR y Pasaporte Digital
    add_h3(doc, "3.3.9 Portal Publico de Trazabilidad QR y Pasaporte Digital")

    add_apa_paragraph(
        doc,
        "El portal publico de trazabilidad (app/trace/[token].tsx) es la cara visible del sistema hacia los "
        "mercados y consumidores finales. Se accede de forma universal y sin requerir credenciales al escanear "
        "el codigo QR adherido a los empaques de palto Hass. La interfaz exhibe el pasaporte digital interactivo "
        "del lote, detallando la comunidad de origen (Huancas, Chuspi, etc.), altitud de cultivo, linea de tiempo "
        "auditada de labores de campo, evidencias fotograficas en alta definicion, certificacion oficial del "
        "porcentaje de materia seca para exportacion (RN-03 >= 21.5%) y un formulario para emitir retroalimentacion. "
        "En la Figura 26 se presenta la ficha publica de trazabilidad."
    )

    # FIGURA 26
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 26",
        title_text="Interfaz publica de trazabilidad por escaneo de codigo QR y pasaporte digital",
        image_filename="figura_26.png",
        note_text="Capturas de pantalla reales de app/trace/[token].tsx. Ilustran el pasaporte digital interactivo del lote de palto Hass con sello de certificacion de materia seca y bitacora de labores auditadas.",
        width_inches=6.2,
    )
