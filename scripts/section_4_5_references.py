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
    add_h1(doc, "4. Pruebas")

    add_apa_paragraph(
        doc,
        "La metodologia Extreme Programming establece que la verificacion automatizada y continua "
        "no es una etapa aislada al final del proyecto, sino el eje vertebrador que garantiza la "
        "confiabilidad de cada entrega incremental y previene la regresion de defectos tras las "
        "refactorizaciones (Beck, 2000; Beck & Andres, 2004). En el desarrollo del sistema "
        "multiplataforma AGRONEX se institucionalizo una estrategia integral de aseguramiento de la "
        "calidad estructurada en tres niveles complementarios: pruebas unitarias y de integracion "
        "ejecutadas sobre el motor nativo Bun Test, pruebas de seguridad y robustez transaccional "
        "sobre la API REST, y pruebas de aceptacion en campo con los productores de palto Hass del "
        "distrito de Andarapa."
    )

    # ------------------------------------------------------------------------
    # 4.1 Pruebas Unitarias y de Integracion
    # ------------------------------------------------------------------------
    add_h2(doc, "4.1 Pruebas Unitarias y de Integracion")

    add_apa_paragraph(
        doc,
        "Las pruebas unitarias y de integracion evaluan de forma determinista los esquemas de "
        "contratos compartidos en Zod, las reglas de negocio agronomico (RN-01 a RN-05), el reductor "
        "funcional puro applyOutbox, las transacciones ACID con puntos de restauracion (Savepoints) "
        "en PostgreSQL 17, la simetria del actor distribuido AgronexStore en Cloudflare Durable Objects "
        "y los flujos reactivos del cliente movil y web. La bateria automatizada comprende un total de "
        "623 casos de prueba distribuidos en 39 archivos de prueba (con 3,784 aserciones expect() "
        "verificadas), alcanzando un 100 % de aprobacion sin fallos ni regresiones. En la Tabla 17 se "
        "presenta el resumen cuantitativo consolidado por dominio funcional."
    )

    # TABLA 17: Resumen cuantitativo de 623 pruebas en 39 archivos
    add_table_label_and_title(
        doc,
        "Tabla 17",
        "Resumen de pruebas unitarias y de integracion del sistema",
    )
    t17_headers = ["Conjunto de pruebas (Dominio / Modulo)", "Archivos", "Casos", "Resultado"]
    t17_widths = [4896, 1224, 1224, 2016]  # Suma exacta: 9,360 dxa (3.4 in, 0.85 in, 0.85 in, 1.4 in)
    t17_aligns = [
        WD_ALIGN_PARAGRAPH.LEFT,
        WD_ALIGN_PARAGRAPH.CENTER,
        WD_ALIGN_PARAGRAPH.CENTER,
        WD_ALIGN_PARAGRAPH.CENTER,
    ]
    t17_data = [
        [
            "Contratos Zod, reglas RN-01 a RN-05 y auditoria (packages/contracts)",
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
            "Modo mantenimiento HTTP 503, produccion limpia y evidencias (server/tests)",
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
            "Cuaderno de campo, detalle de lote y validacion de formularios (productor)",
            "6",
            "77",
            "Aprobado",
        ],
        [
            "Consola ejecutiva territorial, padron, catastro y configuracion (admin)",
            "6",
            "65",
            "Aprobado",
        ],
        [
            "Modulo de investigacion cientifica SPSS y trazabilidad publica QR",
            "2",
            "34",
            "Aprobado",
        ],
        [
            "Pipeline fotografico, geolocalizacion GPS, clima Open-Meteo y login",
            "5",
            "42",
            "Aprobado",
        ],
        [
            "Sistema de diseno Andean Botanical Precision, temas, iconos y primitivas UI",
            "7",
            "54",
            "Aprobado",
        ],
        [
            "Persistencia de sesion RBAC, sistema Toast y simulacion E2E de campo (tests/)",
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
        "Elaboracion propia a partir de la ejecucion automatizada de la suite de pruebas con Bun Test v1.3.6 (39 archivos de prueba, 623 casos ejecutados, 3,784 aserciones y 100 % de aprobacion).",
    )

    add_apa_paragraph(
        doc,
        "En la Figura 27 se exhibe un fragmento representativo de prueba unitaria implementado en "
        "Bun Test (applyOutbox.test.ts / offline.test.ts). Dicha prueba certifica que al encolar "
        "una accion de creacion de labor fitosanitaria (ACTIVITY_CREATE de tipo SANIDAD para control "
        "de Aranita Roja en Andarapa), el reductor funcional puro applyOutbox proyecta instantaneamente "
        "la nueva labor sobre la vista en 0 milisegundos de latencia visual, preservando al mismo "
        "tiempo la inmutabilidad estricta del objeto Snapshot original en memoria."
    )

    # FIGURA 27
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 27",
        title_text="Prueba unitaria del motor de reglas agronomicas y reductor optimista (applyOutbox.test.ts)",
        image_filename="figura_27.png",
        note_text="Elaboracion propia. Fragmento de prueba unitaria en Bun Test que verifica la proyeccion optimista instantanea (0 ms) de una labor agronomica encolada en modo offline sin mutar el estado previo del Snapshot.",
        width_inches=4.8,
    )

    # ------------------------------------------------------------------------
    # 4.2 Pruebas de API
    # ------------------------------------------------------------------------
    add_h2(doc, "4.2 Pruebas de API")

    add_apa_paragraph(
        doc,
        "Las pruebas de seguridad y robustez sobre la API REST simulan peticiones HTTP directas "
        "contra los controladores del servidor Hono VPS y del enrutador Cloudflare Edge para "
        "certificar el cumplimiento de las normas de seguridad inmutables del sistema (RNF-002). "
        "Se verificaron exhaustivamente la autenticacion con hashing bcrypt (12 rondas de salt), "
        "el limite de tasa contra ataques de fuerza bruta por DNI, la validacion simetrica de tokens "
        "de sesion, el aislamiento estricto de datos entre productores, la prevencion de inyeccion "
        "SQL mediante parametros posicionales ($1), la deduplicacion en applied_actions y la "
        "proteccion de colas en modo mantenimiento. La Tabla 18 detalla las ocho verificaciones "
        "principales ejecutadas sobre la API."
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
            "Inicio de sesion con hashing bcrypt (12 rondas) y bloqueo por fuerza bruta (POST /api/auth/login)",
            "200 OK con token valido; 401 en clave erronea; 429 tras 5 intentos fallidos",
            "200 / 401 / 429 (Correcto)",
        ],
        [
            "Acceso a endpoint protegido sin token, con token invalido o sesion expirada (X-AGRO-Token / JWT)",
            "401 No autorizado de forma simetrica en VPS Hono y Cloudflare Edge",
            "401 (Correcto)",
        ],
        [
            "Aislamiento multi-productor RBAC e intento de registrar labor en lote ajeno o crear parcela",
            "Rechazo con codigo 403 Prohibido y errorCode FORBIDDEN (errorKind REJECTED)",
            "403 / FORBIDDEN (Correcto)",
        ],
        [
            "Prevencion de inyeccion SQL mediante consultas parametrizadas ($1, $2) en cliente nativo pg",
            "Neutralizacion de carga maliciosa y rechazo de esquema Zod con codigo 400",
            "400 / Sin inyeccion (Correcto)",
        ],
        [
            "Deduplicacion idempotente ante reenvio de mutacion duplicada en POST /api/sync (applied_actions)",
            "200 OK con indicador duplicated: true sin re-ejecutar ni duplicar filas",
            "Sin duplicacion (Correcto)",
        ],
        [
            "Aislamiento transaccional con SAVEPOINT sp_action en lote mixto con acciones validas e invalidas",
            "ROLLBACK TO SAVEPOINT en la accion fallida y persistencia integra de las validas",
            "Atomicidad parcial (Correcto)",
        ],
        [
            "Sincronizacion de productor durante modo de mantenimiento activo (POST /api/system/maintenance)",
            "503 Service Unavailable (MAINTENANCE_MODE) preservando intacta la cola Outbox",
            "503 (Correcto)",
        ],
        [
            "Validacion de subida de evidencias: bloqueo de Data URIs, MIME invalido y Path Traversal (../)",
            "400 Bad Request en MIME no permitido o ruta maliciosa; 413 si excede 5 MB",
            "400 / 413 (Correcto)",
        ],
    ]
    create_apa_3line_table(doc, t18_headers, t18_data, t18_widths, t18_aligns)
    add_table_note(
        doc,
        "Elaboracion propia a partir de la bateria de pruebas de seguridad e integracion HTTP ejecutada sobre los servidores Hono VPS y Cloudflare Workers.",
    )

    # ------------------------------------------------------------------------
    # 4.3 Pruebas de Aceptacion
    # ------------------------------------------------------------------------
    add_h2(doc, "4.3 Pruebas de Aceptacion")

    add_apa_paragraph(
        doc,
        "Las pruebas de aceptacion en Extreme Programming validan que cada historia de usuario "
        "satisfaga los criterios funcionales y de usabilidad definidos por el cliente en condiciones "
        "reales de operacion. Dichas pruebas se ejecutaron sobre telefonos inteligentes Android y "
        "estaciones de escritorio junto con los productores agropecuarios de las comunidades de "
        "Huancas, Chuspi e Illahuasi (muestra cuasiexperimental N=14 del distrito de Andarapa) y "
        "el equipo tecnico al cierre de cada una de las cinco iteraciones. En la Tabla 19 se "
        "documentan los resultados de aceptacion de las historias de usuario principales."
    )

    # TABLA 19: Pruebas de aceptacion con usuarios en campo
    add_table_label_and_title(
        doc,
        "Tabla 19",
        "Pruebas de aceptacion de las historias de usuario principales",
    )
    t19_headers = ["HU", "Escenario de aceptacion en campo", "Resultado esperado", "Estado"]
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
            "Inicio de sesion con DNI de 8 digitos y particionado local en AsyncStorage",
            "Acceso concedido según rol RBAC y carga de agro_snap_v1_{dni}",
            "Aprobado",
        ],
        [
            "HU-03",
            "Registro offline de labor de cosecha en quebrada sin senal con validacion RN-02 y RN-03",
            "Refresco visual en 0 ms; bloqueo inmediato si materia seca < 21.5%",
            "Aprobado",
        ],
        [
            "HU-04",
            "Captura de evidencia fotografica de campo con marca temporal America/Lima y metadatos",
            "Fotografia vinculada a la labor y subida binaria integra al reconectar",
            "Aprobado",
        ],
        [
            "HU-07",
            "Sincronizacion automatica por lotes (POST /api/sync) al retornar a zona con cobertura",
            "Transmision atomica con Savepoints, purga de Outbox y nuevo Snapshot",
            "Aprobado",
        ],
        [
            "HU-08",
            "Escaneo publico de etiqueta QR del lote (LOTE-AND-001) sin requerir autenticacion",
            "Despliegue instantaneo de pasaporte digital y certificado RN-03",
            "Aprobado",
        ],
        [
            "HU-10",
            "Auditoria administrativa de evidencias y baja logica de lote con historial (RN-05)",
            "Evidencia aprobada en portal QR y preservacion integra de labores",
            "Aprobado",
        ],
        [
            "HU-12",
            "Exportacion de matrices pretest/posttest a SPSS (.sps) y conmutacion de entorno",
            "Descarga de sintaxis estadistica N=14 y registro en system_audit_logs",
            "Aprobado",
        ],
    ]
    create_apa_3line_table(doc, t19_headers, t19_data, t19_widths, t19_aligns)
    add_table_note(
        doc,
        "Elaboracion propia a partir de las sesiones de validacion en campo en Andarapa. Adicionalmente se ejecuto verificacion estatica de tipos con TypeScript 5.8 (bun x tsc --noEmit con 0 errores) para certificar la mantenibilidad del codigo (RNF-006).",
    )


def build_section_5_deployment(doc):
    """Construye la Seccion 5 (Despliegue / Lanzamiento) y las conclusiones de ingenieria XP."""

    # ========================================================================
    # 5. DESPLIEGUE (LANZAMIENTO) (FASE 5 XP)
    # ========================================================================
    add_h1(doc, "5. Despliegue (Lanzamiento)")

    add_apa_paragraph(
        doc,
        "La quinta fase del ciclo de vida de Extreme Programming comprende la puesta en produccion "
        "y liberacion operativa del sistema una vez superadas la totalidad de las pruebas unitarias, "
        "de seguridad y de aceptacion. La arquitectura de despliegue de AGRONEX se diseno sobre "
        "contenedores inmutables de Docker orquestados mediante Docker Compose (docker-compose.prod.yml) "
        "en sinergia con nodos serverless de borde en Cloudflare, garantizando alta disponibilidad, "
        "reproducibilidad exacta del entorno (RNF-005, RNF-006) y tolerancia a desconexiones "
        "prolongadas en el valle de Andarapa. En la Figura 28 se presenta el diagrama de despliegue "
        "bajo el estandar UML 2.5."
    )

    # FIGURA 28
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 28",
        title_text="Diagrama de despliegue del sistema AGRONEX",
        image_filename="figura_28.png",
        note_text="Elaboracion propia mediante notacion UML 2.5 de despliegue. Modela la topologia fisica de produccion compuesta por los dispositivos de campo (Android APK y Web SPA), la infraestructura global de borde en Cloudflare (Workers, Durable Objects AgronexStore y R2) y el servidor VPS Ubuntu 24.04 LTS con contenedores independientes para Traefik v3, Backend Bun/Hono y PostgreSQL 17.",
        width_inches=4.8,
    )

    add_apa_paragraph(
        doc,
        "La infraestructura productiva y las actividades de lanzamiento del sistema se articulan "
        "en torno a cinco pilares tecnologicos fundamentales:"
    )

    # Los 5 pilares de infraestructura virtualizada
    add_apa_bullet_item(
        doc,
        "Entornos virtualizados y aislamiento de red",
        "aprovisionamiento del servidor virtual privado (VPS) sobre Ubuntu Server 24.04 LTS mediante "
        "contenedores Docker Engine 27.x definidos en docker-compose.prod.yml. La topologia segmenta "
        "una red perimetral externa (sivac_net) para el enrutador inverso y una red puente privada "
        "(internal) que aisla estrictamente la base de datos de cualquier acceso externo.",
    )
    add_apa_bullet_item(
        doc,
        "Despliegue del backend dual y persistencia relacional",
        "ejecucion del servicio principal (agronex-api-prod) en un contenedor ligero sobre el runtime "
        "Bun v1.2+ y Hono v4 (puerto interno 3000), acoplado al contenedor PostgreSQL 17 Alpine "
        "(agronex-db-prod, puerto 5432) con volumenes persistentes NVMe (pgdata_prod y uploads_prod) "
        "y respaldo sincronico en el borde mediante el actor AgronexStore en Cloudflare Durable Objects.",
    )
    add_apa_bullet_item(
        doc,
        "Despliegue del frontend web y proxy inverso SSL",
        "compilacion estatica de la aplicacion web progresiva (agronex-web-prod) generada con Expo "
        "SDK 54 Web y servida por Nginx con compresion de activos. El trafico entrante es gobernado "
        "por el proxy inverso Traefik v3, que fuerza el cifrado HTTPS (TLS 1.3 en puerto 443) y "
        "automatiza la emision y renovacion de certificados digitales mediante Let's Encrypt.",
    )
    add_apa_bullet_item(
        doc,
        "Distribucion movil nativa para trabajo en campo",
        "empaquetado del binario instalable para Android (.apk) mediante Expo Application Services "
        "(EAS Build), parametrizando las variables de entorno de produccion (EXPO_PUBLIC_API_URL) "
        "y habilitando el motor local AsyncStorage particionado por DNI (agro_snap_v1_{dni}) para "
        "operar con 0 milisegundos de latencia visual en las parcelas sin cobertura celular.",
    )
    add_apa_bullet_item(
        doc,
        "Configuracion de seguridad perimetral y gobernanza",
        "inyeccion exclusiva de credenciales y llaves criptograficas mediante variables de entorno "
        "del sistema operativo (POSTGRES_PASSWORD, DATABASE_URL, CORS_ORIGINS), erradicando "
        "contrasenas por defecto en el codigo fuente, deshabilitando el trafico en texto plano y "
        "auditando toda conmutacion operativa en la tabla inmutable system_audit_logs.",
    )

    # Conclusiones de ingenieria de software XP para AGRONEX
    add_h2(doc, "5.1 Conclusiones de Ingenieria de Software XP")

    add_apa_paragraph(
        doc,
        "La aplicacion rigurosa de las cinco fases de la metodologia Extreme Programming (XP) "
        "permitio construir, verificar y desplegar el sistema multiplataforma AGRONEX de manera "
        "incremental y centrada en las necesidades reales de los productores de palto Hass del "
        "distrito de Andarapa. El empleo de entregas cortas en cinco iteraciones quincenales, "
        "respaldadas por la metafora arquitectonica «El Cuaderno de Campo Digital y Pasaporte "
        "Agricola Vivo de Andarapa», facilito la validacion temprana de los formularios de campo "
        "y aseguro una adopcion fluida por parte de los agricultores de las comunidades de Huancas, "
        "Chuspi e Illahuasi."
    )

    add_apa_paragraph(
        doc,
        "Desde la perspectiva de la arquitectura de software, la combinacion del patron Offline-First "
        "Radical (proyeccion funcional inmutable mediante applyOutbox con 0 ms de latencia visual) "
        "y el canal unico de sincronizacion transaccional por lotes (POST /api/sync con puntos de "
        "restauracion SAVEPOINT y deduplicacion idempotente en applied_actions) resolvio de forma "
        "definitiva la problematica de perdida de informacion en zonas rurales interandinas ubicadas "
        "entre los 2,000 y 3,800 m s.n.m. Asimismo, la codificacion estricta de las reglas de "
        "negocio agronomico (RN-01 a RN-05), verificada por una suite automatizada de 623 pruebas "
        "en Bun Test al 100 % de aprobacion, garantiza la integridad cientifica de los datos de "
        "trazabilidad y el cumplimiento del estandar de materia seca (mayor o igual al 21.5 % segun "
        "la norma NTP 011.018) exigido por los mercados de exportacion."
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
