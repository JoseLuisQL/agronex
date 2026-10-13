#!/usr/bin/env python3
"""
scripts/section_4_5_references.py
=================================
Modulo de ensamblaje OpenXML para las secciones finales del documento
de desarrollo de software XP de AGRONEX:
- Seccion 4: Pruebas (Tabla 17, Figura 27, Tabla 18, Tabla 19)
- Seccion 5: Despliegue (Lanzamiento) (Figura 28, 5 pilares de infraestructura y conclusiones XP)
- Referencias bibliograficas en formato APA 7ma Edicion con sangria francesa de 0.5 in.

Cumple estrictamente con las normas editoriales APA 7ma Edicion,
politica de cero emojis y cero em-dashes.
"""

from docx.shared import Inches, Pt
from docx.enum.text import WD_ALIGN_PARAGRAPH

from docx_helpers import (
    add_apa_paragraph,
    add_apa_bullet_item,
    add_apa_reference,
    add_h1,
    add_h2,
    add_h3,
    add_table_label_and_title,
    add_table_note,
    create_apa_3line_table,
    add_figure_with_image_and_note,
)


def build_section_4_testing(doc):
    """Construye la Seccion 4 (Pruebas) completa del documento DOCX."""

    # ========================================================================
    # 4. PRUEBAS (FASE 4 XP)
    # ========================================================================
    doc.add_page_break()
    add_h1(doc, "4. Pruebas")

    add_apa_paragraph(
        doc,
        "La metodologia Extreme Programming exige que el software supere pruebas automatizadas "
        "continuas para prevenir la regresion de fallos y validar cada entrega incremental "
        "(Beck, 2000; Beck & Andres, 2004). En el desarrollo de AGRONEX se implemento una estrategia "
        "integral de aseguramiento de calidad en tres niveles: pruebas unitarias y de integracion en "
        "Bun Test, pruebas de API REST y pruebas de aceptacion en campo en el distrito de Andarapa."
    )

    # ------------------------------------------------------------------------
    # 4.1 Pruebas Unitarias y de Integracion
    # ------------------------------------------------------------------------
    add_h2(doc, "4.1 Pruebas Unitarias y de Integracion")

    add_apa_paragraph(
        doc,
        "Las pruebas unitarias y de integracion evaluan de forma determinista los esquemas Zod en "
        "packages/contracts, las reglas agronomicas RN-01 a RN-05, el reductor applyOutbox, las "
        "transacciones con Savepoints en PostgreSQL 17 y la simetria con Cloudflare Durable Objects. "
        "La suite comprende 623 casos de prueba distribuidos en 39 archivos en Bun Test (3,784 "
        "aserciones expect() al 100 % de aprobacion sin fallos). La Tabla 17 resume los resultados."
    )

    # TABLA 17: Resumen cuantitativo de 623 pruebas en 39 archivos
    add_table_label_and_title(
        doc,
        "Tabla 17",
        "Resumen de pruebas unitarias y de integración del sistema",
    )
    t17_headers = ["Conjunto de pruebas (Dominio / Módulo)", "Archivos", "Casos", "Resultado"]
    t17_widths = [4896, 1224, 1224, 2016]  # Suma exacta: 9,360 dxa (3.4 in, 0.85 in, 0.85 in, 1.4 in)
    t17_aligns = [
        WD_ALIGN_PARAGRAPH.LEFT,
        WD_ALIGN_PARAGRAPH.CENTER,
        WD_ALIGN_PARAGRAPH.CENTER,
        WD_ALIGN_PARAGRAPH.CENTER,
    ]
    t17_data = [
        [
            "Contratos Zod, reglas RN-01 a RN-05 y auditoría (packages/contracts)",
            "2",
            "57",
            "Aprobado",
        ],
        [
            "Backend VPS Hono, transacciones withTx, Savepoints y RBAC (server.test.ts)",
            "1",
            "115",
            "Aprobado",
        ],
        [
            "Modo mantenimiento HTTP 503, producción limpia y evidencias (server/tests)",
            "3",
            "29",
            "Aprobado",
        ],
        [
            "Backend Serverless Edge y Cloudflare Durable Objects (edge.test.ts)",
            "1",
            "67",
            "Aprobado",
        ],
        [
            "Motor Offline-First, cola Outbox y resiliencia de red (offline*.test.ts)",
            "3",
            "51",
            "Aprobado",
        ],
        [
            "Cuaderno de campo, detalle de lote y validación de formularios (productor)",
            "6",
            "77",
            "Aprobado",
        ],
        [
            "Consola ejecutiva territorial, padrón, catastro y configuración (admin)",
            "6",
            "65",
            "Aprobado",
        ],
        [
            "Módulo de investigación científica SPSS y trazabilidad pública QR",
            "2",
            "34",
            "Aprobado",
        ],
        [
            "Pipeline fotográfico, geolocalización GPS, clima Open-Meteo y login",
            "5",
            "42",
            "Aprobado",
        ],
        [
            "Sistema de diseño Andean Botanical Precision, temas, íconos y primitivas UI",
            "7",
            "54",
            "Aprobado",
        ],
        [
            "Persistencia de sesión RBAC, sistema Toast y simulación E2E de campo (tests/)",
            "3",
            "32",
            "Aprobado",
        ],
        [
            "Total de la suite",
            "39",
            "623",
            "623 aprobados (100 %)",
        ],
    ]
    create_apa_3line_table(
        doc,
        t17_headers,
        t17_data,
        t17_widths,
        t17_aligns,
        bold_last_row=True,
    )
    add_table_note(
        doc,
        "Elaboración propia a partir de la ejecución automatizada de la suite de pruebas con Bun Test v1.3.6 (39 archivos de prueba, 623 casos ejecutados, 3,784 aserciones y 100 % de aprobación).",
    )

    add_apa_paragraph(
        doc,
        "El fragmento de la Figura 27 muestra una prueba unitaria representativa en Bun Test "
        "(applyOutbox.test.ts), certificando que al encolar una labor fitosanitaria (SANIDAD), "
        "el reductor proyecta instantaneamente la vista en 0 ms sin mutar el Snapshot en memoria."
    )

    # FIGURA 27
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 27",
        title_text="Prueba unitaria del motor de reglas agronomicas y reductor optimista (applyOutbox.test.ts)",
        image_filename="figura_27.png",
        note_text="Elaboracion propia. Fragmento de prueba unitaria en Bun Test que verifica la proyeccion optimista instantanea (0 ms) de una labor agronomica encolada en modo offline sin mutar el estado previo del Snapshot.",
        width_inches=4.4,
    )

    # ------------------------------------------------------------------------
    # 4.2 Pruebas de API
    # ------------------------------------------------------------------------
    add_h2(doc, "4.2 Pruebas de API")

    add_apa_paragraph(
        doc,
        "Las pruebas de seguridad y robustez sobre la API REST simulan peticiones HTTP contra "
        "los controladores de Hono VPS y Cloudflare Edge para certificar autenticacion bcrypt, "
        "validacion simetrica JWT, aislamiento RBAC, Savepoints y modo mantenimiento (RNF-002). "
        "La Tabla 18 detalla las ocho verificaciones principales ejecutadas sobre la API."
    )

    # TABLA 18: 8 verificaciones de seguridad de API y proteccion de datos
    add_table_label_and_title(
        doc,
        "Tabla 18",
        "Verificaciones de seguridad y robustez sobre la API REST",
    )
    t18_headers = ["Escenario de prueba de seguridad", "Resultado esperado", "Resultado obtenido"]
    t18_widths = [4104, 3240, 2016]  # Suma exacta: 9,360 dxa (2.85 in, 2.25 in, 1.4 in)
    t18_aligns = [
        WD_ALIGN_PARAGRAPH.LEFT,
        WD_ALIGN_PARAGRAPH.LEFT,
        WD_ALIGN_PARAGRAPH.CENTER,
    ]
    t18_data = [
        [
            "Inicio de sesión con hashing bcrypt (12 rondas) y bloqueo por fuerza bruta (POST /api/auth/login)",
            "200 OK con token válido; 401 en clave errónea; 429 tras 5 intentos fallidos",
            "200 / 401 / 429 (Correcto)",
        ],
        [
            "Acceso a endpoint protegido sin token, con token inválido o sesión expirada (X-AGRO-Token / JWT)",
            "401 No autorizado de forma simétrica en VPS Hono y Cloudflare Edge",
            "401 (Correcto)",
        ],
        [
            "Aislamiento multi-productor RBAC e intento de registrar labor en lote ajeno o crear parcela",
            "Rechazo con código 403 Prohibido y errorCode FORBIDDEN (errorKind REJECTED)",
            "403 / FORBIDDEN (Correcto)",
        ],
        [
            "Prevención de inyección SQL mediante consultas parametrizadas ($1, $2) en cliente nativo pg",
            "Neutralización de carga maliciosa y rechazo de esquema Zod con código 400",
            "400 / Sin inyección (Correcto)",
        ],
        [
            "Deduplicación idempotente ante reenvío de mutación duplicada en POST /api/sync (applied_actions)",
            "200 OK con indicador duplicated: true sin re-ejecutar ni duplicar filas",
            "Sin duplicación (Correcto)",
        ],
        [
            "Aislamiento transaccional con SAVEPOINT sp_action en lote mixto con acciones válidas e inválidas",
            "ROLLBACK TO SAVEPOINT en la acción fallida y persistencia íntegra de las válidas",
            "Atomicidad parcial (Correcto)",
        ],
        [
            "Sincronización de productor durante modo de mantenimiento activo (POST /api/system/maintenance)",
            "503 Service Unavailable (MAINTENANCE_MODE) preservando intacta la cola Outbox",
            "503 (Correcto)",
        ],
        [
            "Validación de subida de evidencias: bloqueo de Data URIs, MIME inválido y Path Traversal (../)",
            "400 Bad Request en MIME no permitido o ruta maliciosa; 413 si excede 5 MB",
            "400 / 413 (Correcto)",
        ],
    ]
    create_apa_3line_table(doc, t18_headers, t18_data, t18_widths, t18_aligns)
    add_table_note(
        doc,
        "Elaboración propia a partir de la batería de pruebas de seguridad e integración HTTP ejecutada sobre los servidores Hono VPS y Cloudflare Workers.",
    )

    # ------------------------------------------------------------------------
    # 4.3 Pruebas de Aceptacion
    # ------------------------------------------------------------------------
    add_h2(doc, "4.3 Pruebas de Aceptacion")

    add_apa_paragraph(
        doc,
        "Las pruebas de aceptacion validan que cada historia de usuario satisfaga sus criterios "
        "en condiciones reales. Se realizaron sobre telefonos Android y web junto con los productores "
        "(muestra cuasiexperimental N=14 de Huancas, Chuspi e Illahuasi en Andarapa) y el equipo tecnico "
        "al cierre de cada iteracion. En la Tabla 19 se documentan los resultados obtenidos."
    )

    # TABLA 19: Pruebas de aceptacion con usuarios en campo
    add_table_label_and_title(
        doc,
        "Tabla 19",
        "Pruebas de aceptación de las historias de usuario principales",
    )
    t19_headers = ["HU", "Escenario de aceptación en campo", "Resultado esperado", "Estado"]
    t19_widths = [1080, 3384, 3456, 1440]  # Suma exacta: 9,360 dxa (0.75 in, 2.35 in, 2.40 in, 1.00 in)
    t19_aligns = [
        WD_ALIGN_PARAGRAPH.CENTER,
        WD_ALIGN_PARAGRAPH.LEFT,
        WD_ALIGN_PARAGRAPH.LEFT,
        WD_ALIGN_PARAGRAPH.CENTER,
    ]
    t19_data = [
        [
            "HU-01",
            "Inicio de sesión con DNI de 8 dígitos y particionado local en AsyncStorage",
            "Acceso concedido según rol RBAC y carga de agro_snap_v1_{dni}",
            "Aprobado",
        ],
        [
            "HU-03",
            "Registro offline de labor de cosecha en quebrada sin señal con validación RN-02 y RN-03",
            "Refresco visual en 0 ms; bloqueo inmediato si materia seca < 21.5%",
            "Aprobado",
        ],
        [
            "HU-04",
            "Captura de evidencia fotográfica de campo con marca temporal America/Lima y metadatos",
            "Fotografía vinculada a la labor y subida binaria íntegra al reconectar",
            "Aprobado",
        ],
        [
            "HU-07",
            "Sincronización automática por lotes (POST /api/sync) al retornar a zona con cobertura",
            "Transmisión atómica con Savepoints, purga de Outbox y nuevo Snapshot",
            "Aprobado",
        ],
        [
            "HU-08",
            "Escaneo público de etiqueta QR del lote (LOTE-AND-001) sin requerir autenticación",
            "Despliegue instantáneo de pasaporte digital y certificado RN-03",
            "Aprobado",
        ],
        [
            "HU-10",
            "Auditoría administrativa de evidencias y baja lógica de lote con historial (RN-05)",
            "Evidencia aprobada en portal QR y preservación íntegra de labores",
            "Aprobado",
        ],
        [
            "HU-12",
            "Exportación de matrices pretest/posttest a SPSS (.sps) y conmutación de entorno",
            "Descarga de sintaxis estadística N=14 y registro en system_audit_logs",
            "Aprobado",
        ],
    ]
    create_apa_3line_table(doc, t19_headers, t19_data, t19_widths, t19_aligns)
    add_table_note(
        doc,
        "Elaboración propia a partir de las sesiones de validación en campo en Andarapa. Adicionalmente se ejecutó verificación estática de tipos con TypeScript 5.8 (bun x tsc --noEmit con 0 errores) para certificar la mantenibilidad del código (RNF-006).",
    )


def build_section_5_deployment(doc):
    """Construye la Seccion 5 (Despliegue / Lanzamiento) y las conclusiones de ingenieria XP."""

    # ========================================================================
    # 5. DESPLIEGUE (LANZAMIENTO) (FASE 5 XP)
    # ========================================================================
    doc.add_page_break()
    add_h1(doc, "5. Despliegue (Lanzamiento)")

    add_apa_paragraph(
        doc,
        "La quinta fase del ciclo de vida de Extreme Programming comprende la puesta en produccion "
        "y liberacion operativa del sistema una vez superadas las pruebas de la iteracion. El despliegue "
        "se diseno sobre contenedores inmutables Docker orquestados con Docker Compose (docker-compose.prod.yml) "
        "en sinergia con nodos de borde en Cloudflare, garantizando alta disponibilidad y reproducibilidad "
        "del entorno (RNF-005, RNF-006). En la Figura 28 se presenta el diagrama de despliegue UML."
    )

    # FIGURA 28
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 28",
        title_text="Diagrama de despliegue del sistema AGRONEX",
        image_filename="figura_28.png",
        note_text="Elaboracion propia mediante notacion UML 2.5 de despliegue. Modela la topologia fisica de produccion compuesta por los dispositivos de campo (Android APK y Web SPA), la infraestructura global de borde en Cloudflare (Workers, Durable Objects AgronexStore y R2) y el servidor VPS Ubuntu 24.04 LTS con contenedores independientes para Traefik v3, Backend Bun/Hono y PostgreSQL 17.",
        width_inches=5.0,
    )

    add_apa_paragraph(
        doc,
        "Los componentes y actividades de infraestructura en produccion se describen a continuacion:"
    )

    # Los 5 pilares de infraestructura virtualizada
    add_apa_bullet_item(
        doc,
        "Entornos virtualizados y aislamiento de red",
        "aprovisionamiento del servidor virtual privado (VPS) sobre Ubuntu 24.04 LTS con Docker Engine 27.x, aislando la base de datos en una red interna privada (internal).",
    )
    add_apa_bullet_item(
        doc,
        "Despliegue del backend dual y persistencia relacional",
        "servicio Bun y Hono (puerto 3000) acoplado a PostgreSQL 17 (puerto 5432) con volumenes persistentes NVMe y respaldo sincronico en Cloudflare Durable Objects.",
    )
    add_apa_bullet_item(
        doc,
        "Despliegue del frontend web y proxy inverso SSL",
        "aplicacion web servida por Nginx y proxy inverso Traefik v3 con cifrado TLS 1.3 y certificados digitales automaticos emitidos mediante Let's Encrypt.",
    )
    add_apa_bullet_item(
        doc,
        "Distribucion movil nativa para trabajo en campo",
        "paquete APK generado mediante EAS Build con almacenamiento local AsyncStorage particionado por DNI (agro_snap_v1_{dni}) para operar con 0 ms de latencia en campo.",
    )
    add_apa_bullet_item(
        doc,
        "Configuracion de seguridad perimetral y gobernanza",
        "inyeccion exclusiva de credenciales mediante variables de entorno del sistema operativo, deshabilitando trafico en texto plano y auditando operaciones en system_audit_logs.",
    )

    # Conclusiones de ingenieria de software XP para AGRONEX
    add_h2(doc, "5.1 Conclusiones de Ingenieria de Software XP")

    add_apa_paragraph(
        doc,
        "La aplicacion rigurosa de las cinco fases de Extreme Programming (XP) permitio construir, "
        "verificar y desplegar el sistema multiplataforma AGRONEX de forma incremental y adaptada a los "
        "productores de palto Hass del distrito de Andarapa. El empleo de entregas quincenales bajo la "
        "metafora «El Cuaderno de Campo Digital y Pasaporte Agricola Vivo» aseguro una adopcion fluida "
        "en las comunidades de Huancas, Chuspi e Illahuasi."
    )

    add_apa_paragraph(
        doc,
        "Desde la perspectiva arquitectonica, la combinacion del patron Offline-First Radical (applyOutbox "
        "con 0 ms de latencia visual) y el canal transaccional POST /api/sync con Savepoints e idempotencia "
        "resolvio la perdida de informacion en zonas rurales a 2,000-3,800 m s.n.m. La codificacion "
        "estricta de las reglas RN-01 a RN-05, respaldada por 623 pruebas en Bun Test, certifica la calidad "
        "del software y el cumplimiento de materia seca (>= 21.5% segun NTP 011.018) para exportacion."
    )


def build_references_section(doc):
    """Construye la seccion de Referencias bibliograficas en formato APA 7ma Edicion con sangria francesa de 0.5 in."""

    # ========================================================================
    # REFERENCIAS BIBLIOGRAFICAS (APA 7MA EDICION)
    # ========================================================================
    add_h1(doc, "Referencias")

    references = [
        (
            "Beck, K. (2000). ",
            "Extreme programming explained: Embrace change",
            ". Addison-Wesley.",
        ),
        (
            "Beck, K., & Andres, C. (2004). ",
            "Extreme programming explained: Embrace change",
            " (2.a ed.). Addison-Wesley.",
        ),
        (
            "Fowler, M. (2018). ",
            "Refactoring: Improving the design of existing code",
            " (2.a ed.). Addison-Wesley.",
        ),
        (
            "Instituto Nacional de Calidad [INACAL]. (2021). ",
            "Norma Tecnica Peruana NTP 011.018: Palto. Frutos frescos. Requisitos",
            ". INACAL.",
        ),
        (
            "International Organization for Standardization [ISO/IEC]. (2011). ",
            "ISO/IEC 25010:2011. Systems and software engineering - Systems and software Quality Requirements and Evaluation (SQuaRE) - System and software quality models",
            ". ISO.",
        ),
        (
            "Pressman, R. S., & Maxim, B. R. (2020). ",
            "Software engineering: A practitioner's approach",
            " (9.a ed.). McGraw-Hill.",
        ),
        (
            "Sommerville, I. (2016). ",
            "Software engineering",
            " (10.a ed.). Pearson.",
        ),
    ]

    for authors_yr, italic_title, suffix in references:
        add_apa_reference(doc, authors_yr, italic_title, suffix)
