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
    add_figure_with_dual_mobile_table_and_note,
)


def build_section_3_coding(doc):
    """Construye la Seccion 3 (Codificacion) completa del documento DOCX."""

    # ========================================================================
    # 3. CODIFICACION (FASE 3 XP)
    # ========================================================================
    doc.add_page_break()
    add_h1(doc, "3. Codificacion")

    add_apa_paragraph(
        doc,
        "La fase de codificacion en Extreme Programming constituye el nucleo donde las decisiones de "
        "diseno se materializan en software ejecutable mediante practicas rigurosas de ingenieria: programacion "
        "en parejas (Pair Programming), estandares de codificacion sin tipo any en TypeScript, desarrollo "
        "guiado por pruebas (TDD) y diseno simple (Beck, 2000; Beck & Andres, 2004). En los siguientes apartados "
        "se detallan el stack tecnologico, la estructura del codigo, los fragmentos medulares y las pantallas del sistema."
    )

    # ------------------------------------------------------------------------
    # 3.1 Estructura del Proyecto y Stack Tecnologico
    # ------------------------------------------------------------------------
    add_h2(doc, "3.1 Estructura del Proyecto y Stack Tecnologico")

    add_apa_paragraph(
        doc,
        "La seleccion tecnologica de AGRONEX prioriza rendimiento nativo, soporte offline radical y portabilidad "
        "simetrica entre el aplicativo Movil Android APK y el portal Web Escritorio SPA. En la Tabla 16 se sintetiza el stack tecnologico."
    )

    # TABLA 16
    add_table_label_and_title(
        doc,
        "Tabla 16",
        "Stack tecnológico del sistema multiplataforma AGRONEX",
    )
    t16_headers = ["Capa Arquitectónica", "Tecnología / Librería", "Versión", "Rol en el Sistema"]
    t16_widths = [2016, 2160, 1152, 4032]  # Suma exacta: 9,360 dxa (1.4 in, 1.5 in, 0.8 in, 2.8 in)
    t16_aligns = [WD_ALIGN_PARAGRAPH.LEFT, WD_ALIGN_PARAGRAPH.LEFT, WD_ALIGN_PARAGRAPH.CENTER, WD_ALIGN_PARAGRAPH.LEFT]
    t16_data = [
        [
            "Frontend Multiplataforma",
            "Expo SDK",
            "v54.0.0",
            "Framework integral para compilación nativa de Android APK y despliegue Web SPA.",
        ],
        [
            "Frontend Multiplataforma",
            "React Native",
            "v0.81.5",
            "Motor de renderizado de componentes nativos con puente de ejecución de alto rendimiento.",
        ],
        [
            "Enrutamiento Declarativo",
            "Expo Router",
            "v6.0.0",
            "Enrutamiento basado en archivos con soporte para rutas agrupadas por rol (app/).",
        ],
        [
            "Estado y Caché de Red",
            "TanStack Query",
            "v5.0.0",
            "Gestión asíncrona de caché, reintentos de red e invalidación reactiva de consultas.",
        ],
        [
            "Contexto Modular",
            "@nkzw/create-context-hook",
            "v1.1.0",
            "Gestión de contexto modular para sesión, sincronización outbox y conmutación de temas.",
        ],
        [
            "Persistencia Local",
            "AsyncStorage",
            "v2.1.0",
            "Almacenamiento seguro particionado por DNI (agro_snap_v1_{dni}) para soporte offline total.",
        ],
        [
            "Iconografía Vectorial",
            "Lucide React Native",
            "v0.475.0",
            "Iconografía profesional con trazo uniforme de 1.5 pt en cumplimiento de Cero Emojis.",
        ],
        [
            "Animación y Gestos",
            "React Native Reanimated",
            "v3.16.0",
            "Física de resortes en hilo de UI respetando preferencias de movimiento reducido.",
        ],
        [
            "Backend VPS Runtime",
            "Bun",
            "v1.2.0+",
            "Runtime rápido para servidor web Hono y ejecución de pruebas de contratos y reglas.",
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
            "Pool de conexiones de alto desempeño con helper withTx para control de savepoints.",
        ],
        [
            "Backend Serverless Edge",
            "Cloudflare Workers + DO",
            "Compat 2024",
            "Actor stateful AgronexStore para redundancia distribuida y baja latencia de borde.",
        ],
        [
            "Validación de Datos",
            "Zod",
            "v3.24.0",
            "Esquemas de validación estricta y sincrónica para reglas de negocio RN-01 a RN-05.",
        ],
        [
            "Lenguaje Unificado",
            "TypeScript",
            "v5.8.0",
            "Tipado estricto end-to-end garantizando cero uso de any en toda la base de código.",
        ],
        [
            "Motor de Pruebas",
            "Bun Test",
            "Integrado",
            "Suite de ejecución para 623 pruebas unitarias, contratos y simulaciones de campo.",
        ],
    ]
    create_apa_3line_table(doc, t16_headers, t16_data, t16_widths, t16_aligns)
    add_table_note(
        doc,
        "Elaboración propia. Detalla las versiones y funciones de cada tecnología aprobada en el stack inmutable de AGRONEX.",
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
        "A continuacion se presentan fragmentos representativos del codigo fuente del sistema, "
        "los cuales materializan los patrones de arquitectura offline-first, validacion y seguridad."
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

    add_apa_paragraph(
        doc,
        "El codigo de la Figura 15 muestra la implementacion de las reglas agronomicas (RN-01 a RN-05) "
        "mediante esquemas Zod en TypeScript, ejecutadas de forma simetrica en cliente y servidor."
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

    add_apa_paragraph(
        doc,
        "El codigo de la Figura 16 muestra el despachador transaccional con Savepoints y deduplicacion, "
        "que aisla cada accion en PostgreSQL 17 garantizando idempotencia en applied_actions."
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

    add_apa_paragraph(
        doc,
        "El codigo de la Figura 17 muestra el middleware de autenticacion simetrica JWT, que verifica "
        "el token de portador e inyecta el rol RBAC del usuario protegiendo los endpoints del sistema."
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
    doc.add_page_break()
    add_h2(doc, "3.3 Interfaces de Usuario Desarrolladas")

    add_apa_paragraph(
        doc,
        "Como resultado de la codificacion se construyeron las interfaces con simetria dual entre Movil Android APK "
        "y Web Escritorio SPA bajo el diseno Andean Botanical Precision con estricta politica de cero emojis y cero em-dashes. "
        "La Figura 18 presenta los formularios de inicio de sesion y control de acceso con asignacion de roles."
    )

    # FIGURA 18
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 18",
        title_text="Interfaz de inicio de sesion del sistema AGRONEX (Movil Android APK y Web Escritorio SPA)",
        image_filename="figura_18.png",
        note_text="Formularios de autenticacion y control de acceso con asignacion de roles mediante DNI y credenciales cifradas: (a) visualizacion en terminal movil Android APK para agricultores de campo, y (b) entorno web de escritorio para administracion tecnica. Elaboracion propia (2026).",
        width_inches=5.8,
    )

    add_apa_paragraph(
        doc,
        "La Figura 19 presenta la consola en el terminal Movil Android APK y el cuaderno digital en Web Escritorio SPA "
        "con visor de lote, token QR inmutable (RN-01) y resumen agronomico de predios en Andarapa."
    )

    # FIGURA 19
    add_figure_with_dual_mobile_table_and_note(
        doc=doc,
        label_text="Figura 19",
        title_text="Interfaz de consola del productor y cuaderno de campo digital",
        image_a_filename="figura_19_a.png",
        image_b_filename="figura_19_b.png",
        note_text="Consola operativa del productor agricola: a la izquierda, tablero de control con telemetria de campo, estado de conectividad y resumen predial; a la derecha, visor del cuaderno digital con especificaciones del lote, codigo QR inmutable y delimitacion satelital. Elaboracion propia (2026).",
        width_inches=2.70,
    )

    add_apa_paragraph(
        doc,
        "La Figura 20 muestra el registro de labores agronomicas y la captura de evidencias fotograficas "
        "con validacion de materia seca RN-03 (>= 21.5%) y metadatos de georreferenciacion."
    )

    # FIGURA 20
    add_figure_with_dual_mobile_table_and_note(
        doc=doc,
        label_text="Figura 20",
        title_text="Interfaz de registro de labor agronomica y captura de evidencia fotografica",
        image_a_filename="figura_20_a.png",
        image_b_filename="figura_20_b.png",
        note_text="Flujo guiado para el registro de labores agricolas: a la izquierda, selector de labores estandarizadas para el cultivo de palto Hass; a la derecha, ingreso de parametros cuantitativos, validacion de materia seca para exportacion y adjuncion de evidencia fotografica georreferenciada. Elaboracion propia (2026).",
        width_inches=2.70,
    )

    add_apa_paragraph(
        doc,
        "La Figura 21 presenta la cola de sincronizacion fuera de linea (Outbox) con politicas FIFO "
        "en AsyncStorage y la inspeccion tecnica de evidencias fotograficas."
    )

    # FIGURA 21
    add_figure_with_dual_mobile_table_and_note(
        doc=doc,
        label_text="Figura 21",
        title_text="Interfaz de cola de sincronizacion fuera de linea y detalle del lote",
        image_a_filename="figura_21_a.png",
        image_b_filename="figura_21_b.png",
        note_text="Gestion de operaciones en entorno desconectado: a la izquierda, bandeja local Outbox con politicas de reintento transaccional FIFO; a la derecha, modal de auditoria tecnica e inspeccion de evidencias fotograficas capturadas en campo. Elaboracion propia (2026).",
        width_inches=2.70,
    )

    add_apa_paragraph(
        doc,
        "La Figura 22 muestra el padron oficial en Movil Android APK y la consola ejecutiva territorial "
        "en Web Escritorio SPA con KPIs agronomicos de la muestra de productores de Andarapa (N=14)."
    )

    # FIGURA 22
    add_figure_with_dual_mobile_table_and_note(
        doc=doc,
        label_text="Figura 22",
        title_text="Interfaz de consola ejecutiva territorial y padron de productores del rol administrador",
        image_a_filename="figura_22_a.png",
        image_b_filename="figura_22_b.png",
        note_text="Vistas analiticas para la administracion territorial: a la izquierda, tablero de mando con indicadores clave de rendimiento (KPIs) en modo oscuro de alto contraste; a la derecha, padron oficial de productores con estados de empadronamiento y filtros por sector. Elaboracion propia (2026).",
        width_inches=2.70,
    )

    add_apa_paragraph(
        doc,
        "La Figura 23 presenta el catastro georreferenciado de parcelas con validacion altitudinal RN-04 "
        "y el selector cartografico interactivo para delimitacion predial y asignacion de lotes."
    )

    # FIGURA 23
    add_figure_with_dual_mobile_table_and_note(
        doc=doc,
        label_text="Figura 23",
        title_text="Interfaz de catastro de parcelas georreferenciadas y gestion de lotes",
        image_a_filename="figura_23_a.png",
        image_b_filename="figura_23_b.png",
        note_text="Gestion catastral y cartografica de predios: a la izquierda, registro georreferenciado de parcelas con validacion altitudinal de 2,000 a 3,800 m s.n.m.; a la derecha, formulario modal de alta y delimitacion predial interactiva sobre cartografia satelital. Elaboracion propia (2026).",
        width_inches=2.70,
    )

    add_apa_paragraph(
        doc,
        "La Figura 24 muestra el modulo de gestion integral de usuarios, asignacion de roles RBAC y credenciales de acceso en Web Escritorio SPA, "
        "permitiendo la administracion de cuentas de productores y personal tecnico, restablecimiento seguro de claves y politicas de seguridad."
    )

    # FIGURA 24
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 24",
        title_text="Interfaz de gestion integral de usuarios, asignacion de roles RBAC y credenciales de acceso ([Web Escritorio SPA])",
        image_filename="figura_24.png",
        note_text="Modulo administrativo para la gestion de identidades y accesos basado en roles (RBAC): panel de control con metricas de usuarios activos, filtros por rol institucional (administrador y productor) y acciones de restablecimiento seguro de credenciales. Elaboracion propia (2026).",
        width_inches=5.8,
    )

    add_apa_paragraph(
        doc,
        "La Figura 25 presenta el panel de configuracion del sistema, el conmutador de entorno (Pruebas vs "
        "Produccion Limpia) y el modo de mantenimiento tecnico con proteccion transaccional HTTP 503."
    )

    # FIGURA 25
    add_figure_with_dual_mobile_table_and_note(
        doc=doc,
        label_text="Figura 25",
        title_text="Interfaz de configuracion del sistema y conmutador de entorno",
        image_a_filename="figura_25_a.png",
        image_b_filename="figura_25_b.png",
        note_text="Modulo de configuracion tecnica del sistema: a la izquierda, panel de preferencias generales, conmutacion de tema visual y telemetria de servicios; a la derecha, dialogo modal de confirmacion con salvaguarda transaccional para alternar entre entorno de pruebas y produccion. Elaboracion propia (2026).",
        width_inches=2.70,
    )

    add_apa_paragraph(
        doc,
        "La Figura 26 exhibe el portal publico de trazabilidad por codigo QR y el pasaporte digital "
        "interactivo con sello de certificacion de materia seca exportable (RN-03 >= 21.5%) y bitacora de labores."
    )

    # FIGURA 26
    add_figure_with_dual_mobile_table_and_note(
        doc=doc,
        label_text="Figura 26",
        title_text="Interfaz publica de trazabilidad por escaneo de codigo QR y pasaporte digital",
        image_a_filename="figura_26_a.png",
        image_b_filename="figura_26_b.png",
        note_text="Portal publico de consulta accesible mediante codigo QR: a la izquierda, ficha tecnica de origen con sello de certificacion fitosanitaria y porcentaje de materia seca apta para exportacion; a la derecha, bitacora historica de labores agronomicas y galeria de evidencias fotograficas verificadas. Elaboracion propia (2026).",
        width_inches=2.70,
    )
