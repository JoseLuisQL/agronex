#!/usr/bin/env python3
"""
scripts/section_2_design.py
===========================
Modulo de ensamblaje OpenXML para la Seccion 2 (Diseno) del documento
de desarrollo de software XP de AGRONEX:
- Arquitectura del sistema (Figuras 3 y 4)
- Diagramas de flujo y secuencia UML (Figuras 5 a 8)
- Diseno de base de datos relacional (Figuras 9 a 11)
- Tipos enumerados (Tabla 11)
- Diccionario de datos (Tablas 12, 13 y 14)
- Integridad referencial y llaves foraneas (Tabla 15)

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


def build_section_2_design(doc):
    """Construye la Seccion 2 (Diseno) completa del documento DOCX."""

    # ========================================================================
    # 2. DISENO (FASE 2 XP)
    # ========================================================================
    add_h1(doc, "2. Diseno")

    add_apa_paragraph(
        doc,
        "La fase de diseno en la metodologia Extreme Programming enfatiza la busqueda constante "
        "de la simplicidad tecnica, la adopcion de metaforas del sistema intuitivas y la eliminacion "
        "proactiva de sobreingenieria innecesaria (Beck & Andres, 2004). En lugar de concebir "
        "modelados monoliticos rigidos y estaticos, el diseno en AGRONEX se origino a traves de "
        "tarjetas de colaboracion clase-responsabilidad-colaborador (CRC) y soluciones exploratorias "
        "rapidas (Spike Solutions) orientadas a resolver el reto medular del proyecto: operar bajo "
        "condiciones de conectividad nula o intermitente en las quebradas del distrito de Andarapa, "
        "garantizando a la vez la trazabilidad inmutable requerida para la exportacion de palto Hass."
    )

    add_apa_paragraph(
        doc,
        "Para guiar las decisiones arquitectonicas y facilitar la comunicacion unificada entre el "
        "equipo de desarrollo y los agricultores familiares, se adopto la metafora metodologica "
        "denominada «El Cuaderno de Campo Digital y Pasaporte Agricola Vivo de Andarapa». Dicha metafora "
        "se descompone en tres componentes operativos concretos: primero, «El Bolsillo Inmediato» "
        "(Snapshot y Outbox), donde cualquier accion realizada en campo por el productor se registra "
        "de forma instantanea en la memoria local con 0 milisegundos de latencia visual; segundo, "
        "«El Mensajero Confiable» (Sincronizacion transaccional con Savepoints), que empaqueta las "
        "labores acumuladas y las envia al servidor central mediante un canal unico (POST /api/sync) "
        "al detectar conectividad; y tercero, «El Pasaporte Agricola Vivo» (Token QR Inmutable), "
        "que otorga a cada lote un codigo criptografico permanente para consulta publica de origen "
        "y calidad por consumidores y compradores nacionales e internacionales."
    )

    # ------------------------------------------------------------------------
    # 2.1 Arquitectura del Sistema
    # ------------------------------------------------------------------------
    add_h2(doc, "2.1 Arquitectura del Sistema")

    add_apa_paragraph(
        doc,
        "La arquitectura global del sistema AGRONEX responde a una estrategia desacoplada y redundante "
        "denominada Dual-Backend, articulada con un cliente multiplataforma unificado y un motor de base "
        "de datos relacional de nivel empresarial. En el cliente, se implemento una aplicacion "
        "hibrida mediante Expo SDK 54 y React Native 0.81.5, capaz de generar un paquete binario nativo "
        "para dispositivos Android (APK) y una aplicacion web progresiva (SPA) de alta respuesta. El cliente "
        "incorpora el motor Outbox, el reductor funcional puro applyOutbox y un almacenamiento seguro "
        "particionado en AsyncStorage bajo la clave agro_snap_v1_{dni}, aislando de manera estricta "
        "los datos de cada productor en el dispositivo compartido."
    )

    add_apa_paragraph(
        doc,
        "En la capa de servidores, el backend primario reside en un servidor virtual privado (VPS) "
        "ejecutado sobre el runtime ultrarrapido Bun (v1.2+) utilizando el framework modular Hono (v4+). "
        "Este entorno gestiona un pool de conexiones directas con PostgreSQL 17 mediante el controlador "
        "nativo pg y el despachador transaccional withTx, gobernando la logica de Savepoints e idempotencia "
        "en la tabla applied_actions. Como nodo perimetral de alta disponibilidad, se diseno un segundo "
        "backend serverless en Cloudflare Workers integrando Durable Objects (actor con estado AgronexStore), "
        "el cual proporciona respaldo distribuido, distribucion de contenido y balanceo de carga "
        "geografica. En la Figura 3 se ilustra el diagrama formal de componentes del sistema."
    )

    # FIGURA 3
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 3",
        title_text="Diagrama de componentes del sistema AGRONEX",
        image_filename="figura_03.png",
        note_text="Elaboracion propia con base en el estandar UML 2.5. Ilustra los subsistemas desacoplados del sistema AGRONEX: el cliente multiplataforma Expo (Android/Web), el backend principal en VPS con Hono sobre Bun, el backend Edge con Cloudflare Durable Objects y la base de datos relacional PostgreSQL 17.",
        width_inches=4.8,
    )

    add_apa_paragraph(
        doc,
        "Para asegurar una estricta separacion de responsabilidades y permitir la evolucion "
        "independiente de cada modulo, la logica interna de AGRONEX se organizo formalmente en cuatro "
        "capas horizontales de software: Capa de Presentacion, Capa de Dominio y Offline-First, "
        "Capa de Servicios e Integracion Dual-Backend, y Capa de Persistencia Relacional y Local. "
        "La Capa de Presentacion consume exclusivamente primitivas accesibles tipadas y resuelve los "
        "estados visuales mediante el patron Skeleton. La Capa de Dominio contiene los contratos "
        "inmutables en TypeScript, esquemas de validacion Zod y el reductor optimista applyOutbox. "
        "La Capa de Servicios expone el canal transaccional POST /api/sync y middlewares simetricos "
        "de autenticacion JWT. Finalmente, la Capa de Persistencia consolida las transacciones ACID "
        "en PostgreSQL 17 y la particion local en AsyncStorage. En la Figura 4 se aprecia la "
        "interaccion estructurada de estas cuatro capas."
    )

    # FIGURA 4
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 4",
        title_text="Arquitectura general por capas del sistema AGRONEX",
        image_filename="figura_04.png",
        note_text="Elaboracion propia. Representa la organizacion en cuatro capas logicas del sistema: Presentacion, Dominio / Offline-First, Servicios e Integracion Dual-Backend, y Persistencia Relacional y Local particionada.",
        width_inches=4.8,
    )

    # ------------------------------------------------------------------------
    # 2.2 Diagramas de Flujo y Secuencia
    # ------------------------------------------------------------------------
    add_h2(doc, "2.2 Diagramas de Flujo y Secuencia")

    add_apa_paragraph(
        doc,
        "La dinamica operativa de AGRONEX se fundamenta en flujos de informacion bidireccionales "
        "diseñados para mitigar la falta de conectividad en el campo y preservar la integridad transaccional "
        "de los datos agronómicos. A continuacion, se modelan los procesos clave mediante diagramas de "
        "actividad y de secuencia bajo la notacion estandar UML 2.5."
    )

    # 2.2.1 Proceso de Registro Offline
    add_h3(doc, "2.2.1 Diagrama de Actividad del Proceso de Registro de Labores Offline")

    add_apa_paragraph(
        doc,
        "El registro de labores agricolas es la operacion mas frecuente ejecutada por el productor "
        "en sus parcelas de Andarapa. Dado que la mayoria de los predios carece de senal de telefonia "
        "movil, el proceso se ejecuta íntegramente en el cliente mediante un flujo reactivo asincrono. "
        "Al seleccionar el lote y completar los parametros de la labor (por ejemplo, volumen de riego o "
        "porcentaje de materia seca), el sistema evalua de inmediato las reglas agronómicas RN-02 y RN-03. "
        "Si los datos son conformes, se genera una accion inmutable con identificador UUID v4, la cual "
        "se encola en la Outbox local y es proyectada por el reductor optimista sobre la vista en 0 ms. "
        "En la Figura 5 se detalla el flujo de actividades correspondiente."
    )

    # FIGURA 5
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 5",
        title_text="Diagrama de actividad del proceso de registro de labores de campo offline",
        image_filename="figura_05.png",
        note_text="Elaboracion propia con base en el estandar UML 2.5. Modela las actividades ejecutadas por el productor agricola en zonas sin cobertura celular, el reductor optimista que proyecta el estado en 0 ms de latencia visual y la persistencia local en la cola outbox.",
        width_inches=4.2,
    )

    # 2.2.2 Ciclo de Sincronizacion Transaccional
    add_h3(doc, "2.2.2 Diagrama de Actividad del Ciclo de Sincronizacion Transaccional por Lotes")

    add_apa_paragraph(
        doc,
        "Cuando el dispositivo movil detecta el restablecimiento del enlace de datos (Wi-Fi en el centro "
        "poblado o cobertura celular en las partes altas), se activa de forma automatica el ciclo de "
        "sincronizacion transaccional por lotes. El cliente extrae todas las mutaciones pendientes de la "
        "Outbox y las envia al endpoint POST /api/sync. En el backend, el despachador inicia una transaccion "
        "ACID mediante withTx y crea un punto de restauracion (Savepoint) para cada accion individual. "
        "Se verifica la tabla applied_actions para descartar duplicados; si la accion es novedosa y valida, "
        "se aplica a la base de datos y se registra como confirmada. En caso de error, se ejecuta un rollback "
        "exclusivo al Savepoint sin invalidar el resto del lote. Tras procesar la totalidad de acciones, el "
        "servidor retorna el nuevo Snapshot canonico y el cliente purga de la Outbox unicamente las acciones "
        "confirmadas. La Figura 6 ilustra este ciclo completo de sincronizacion."
    )

    # FIGURA 6
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 6",
        title_text="Diagrama de actividad del ciclo de sincronizacion transaccional por lotes",
        image_filename="figura_06.png",
        note_text="Elaboracion propia con base en el estandar UML 2.5. Describe el ciclo de transmision en lote hacia POST /api/sync, la apertura de transaccion con Savepoints individuales, la verificacion de idempotencia en applied_actions y la purga selectiva de la cola outbox.",
        width_inches=4.2,
    )

    # 2.2.3 Autenticacion y Carga de Snapshot
    add_h3(doc, "2.2.3 Diagrama de Secuencia de Autenticacion y Carga de Snapshot Particionado")

    add_apa_paragraph(
        doc,
        "La secuencia de inicio de sesion garantiza el aislamiento de privilegios y la inicializacion "
        "del almacenamiento local del dispositivo. El usuario ingresa su DNI y clave en login.tsx, enviando "
        "una solicitud HTTPS al backend en Hono. El servidor consulta la tabla users, valida el hash seguro "
        "mediante bcrypt.compare y genera una sesion activa en sessions con un token criptografico JWT. "
        "Seguidamente, el backend ensambla el Snapshot inicial con los datos correspondientes al rol del usuario "
        "(restringido a sus parcelas y lotes si es productor, o consolidado si es administrador). El cliente "
        "almacena este Snapshot en la particion segura agro_snap_v1_{dni} de AsyncStorage, dejando la aplicacion "
        "lista para operar de inmediato fuera de linea. En la Figura 7 se representa la secuencia temporal."
    )

    # FIGURA 7
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 7",
        title_text="Diagrama de secuencia de la autenticacion y carga de Snapshot particionado",
        image_filename="figura_07.png",
        note_text="Elaboracion propia con base en el estandar UML 2.5. Detalla el intercambio de mensajes entre la aplicacion cliente, el servicio de autenticacion en Hono, la base de datos PostgreSQL 17 y la particion local en AsyncStorage indexada por DNI.",
        width_inches=4.8,
    )

    # 2.2.4 Sincronizacion de Mutaciones con Deduplicacion
    add_h3(doc, "2.2.4 Diagrama de Secuencia de Sincronizacion de Mutaciones con Savepoints")

    add_apa_paragraph(
        doc,
        "El intercambio de mensajes durante la sincronizacion por lotes garantiza la propiedad de idempotencia "
        "y tolerancia a desconexiones abruptas. La aplicacion cliente invoca POST /api/sync transmitiendo un "
        "arreglo de ClientAction[]. El controlador SyncController delega el procesamiento al pool transaccional, "
        "donde cada accion se procesa bajo un SAVEPOINT action_sp_${index}. Si action.id ya figura en "
        "applied_actions, se emite una respuesta inmediata ok: true sin reejecutar la insercion en activities o "
        "parcels. Si es una nueva accion, se procesa la mutacion y se persiste el identificador en "
        "applied_actions. Al finalizar el lote, se genera el Snapshot consolidado y se transfiere al cliente "
        "para la reconciliacion en memoria. La Figura 8 modela esta interaccion de extremo a extremo."
    )

    # FIGURA 8
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 8",
        title_text="Diagrama de secuencia de la sincronizacion de mutaciones con Savepoints",
        image_filename="figura_08.png",
        note_text="Elaboracion propia con base en el estandar UML 2.5. Muestra el procesamiento atomico de cada ClientAction dentro de un bloque SAVEPOINT individual, la deduplicacion idempotente en applied_actions y la respuesta con el Snapshot canonico consolidado.",
        width_inches=4.6,
    )

    # ------------------------------------------------------------------------
    # 2.3 Diseno de Base de Datos
    # ------------------------------------------------------------------------
    add_h2(doc, "2.3 Diseno de Base de Datos")

    add_apa_paragraph(
        doc,
        "El diseno de la base de datos de AGRONEX se estructura en torno a las entidades agronomicas "
        "fundamentales del cultivo de palto Hass en Andarapa: productores empadronados, parcelas "
        "georreferenciadas, lotes con codigo inmutable, labores del cuaderno de campo, evidencias fotograficas, "
        "instrumentos de evaluacion cientifica y retroalimentacion de consumidores. La persistencia se modela "
        "en tres niveles formales: conceptual, logico y fisico, garantizando la maxima integridad referencial "
        "y eficiencia en consultas espaciales y temporales."
    )

    # 2.3.1 Modelo Conceptual
    add_h3(doc, "2.3.1 Modelo Conceptual (Entidad-Relacion)")

    add_apa_paragraph(
        doc,
        "El modelo conceptual captura las entidades del dominio agronomico y sus relaciones semanticas "
        "independientemente de cualquier gestor de bases de datos. La entidad Usuario se especializa en "
        "Productor mediante una relacion 1:1, asegurando que cada productor tenga asignada una credencial "
        "formal. Un Productor posee una o varias Parcelas (1:N), y cada Parcela se subdivide en uno o varios "
        "Lotes de palto Hass (1:N). Sobre cada Lote se registran multiples Actividades (1:N), las cuales a su "
        "vez pueden documentarse mediante cero o varias Evidencias fotograficas (1:N). Adicionalmente, las "
        "entidades de Investigacion Cientifica y Feedback de Consumidores vinculan la medicion cuasiexperimental "
        "de la tesis y la participacion ciudadana. En la Figura 9 se visualiza el modelo entidad-relacion sobre "
        "lienzo blanco puro, modelado con estetica de diagramas de base de datos de SQL Server (SSMS)."
    )

    # FIGURA 9
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 9",
        title_text="Modelo conceptual (entidad-relacion) del sistema AGRONEX",
        image_filename="figura_09.png",
        note_text="Elaboracion propia sobre lienzo blanco puro con estetica de diagrama de base de datos estilo SQL Server (SSMS). Modela las entidades del dominio agronomico (Usuarios, Productores, Parcelas, Lotes, Actividades, Evidencias, Evaluaciones Cientificas y Feedback) con llaves doradas de clave primaria y conectores ortogonales de cardinalidad llave a infinito.",
        width_inches=3.9,
    )

    # 2.3.2 Modelo Logico Relacional
    add_h3(doc, "2.3.2 Modelo Logico (Relacional en 3FN)")

    add_apa_paragraph(
        doc,
        "El modelo logico transforma las entidades conceptuales en tablas relacionales normalizadas bajo "
        "la Tercera Forma Normal (3FN), eliminando redundancias y garantizando que cada atributo no clave "
        "dependa de forma directa e intransitiva de la clave primaria. Se definen claves primarias "
        "universales (PK) de tipo UUID para todas las tablas, permitiendo la generacion descentralizada de "
        "identificadores en clientes offline sin riesgo de colision. Las relaciones se materializan mediante "
        "claves foraneas (FK) estrictas con restricciones de integridad. En la Figura 10 se presenta el "
        "esquema relacional normalizado del nucleo del sistema bajo estetica de diagramas SQL Server (SSMS)."
    )

    # FIGURA 10
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 10",
        title_text="Modelo logico (relacional) del nucleo del sistema AGRONEX",
        image_filename="figura_10.png",
        note_text="Elaboracion propia sobre lienzo blanco puro con estetica de diagrama de base de datos estilo SQL Server (SSMS). Estructura relacional normalizada en Tercera Forma Normal (3FN), detallando llaves primarias doradas (PK), llaves foraneas (FK) y relaciones ortogonales de integridad referencial.",
        width_inches=3.9,
    )

    # 2.3.3 Modelo Fisico en PostgreSQL 17
    add_h3(doc, "2.3.3 Modelo Fisico en PostgreSQL 17")

    add_apa_paragraph(
        doc,
        "El modelo fisico implementa el esquema relacional en el motor PostgreSQL 17, aprovechando "
        "sus capacidades avanzadas de almacenamiento estructurado y semiestructurado. Se utiliza la "
        "extension nativa uuid-ossp con uuid_generate_v4() para llaves primarias, tipos NUMERIC de alta "
        "precision para coordenadas GPS (NUMERIC(10, 7)) y superficies (NUMERIC(12, 2)), y columnas JSONB "
        "para specific_data en activities, permitiendo almacenar la heterogeneidad de parametros de las siete "
        "labores sin dispersar el esquema. Adicionalmente, se configuran restricciones CHECK a nivel de columna "
        "(altitud entre 2,000 y 3,800 m s.n.m. para RN-04, conteo de arboles mayor a cero y roles validos) e "
        "indices B-Tree parciales para acelerar consultas de actividades activas y tokens QR. En la Figura 11 "
        "se aprecia el modelo fisico de la base de datos bajo estetica de diagramas SQL Server (SSMS)."
    )

    # FIGURA 11
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 11",
        title_text="Modelo fisico del sistema AGRONEX (implementacion en PostgreSQL 17)",
        image_filename="figura_11.png",
        note_text="Elaboracion propia sobre lienzo blanco puro con base en PostgreSQL 17 y estetica de diagrama relacional estilo SQL Server (SSMS). Presenta la definicion fisica de tablas, tipos de datos nativos, indices B-Tree y restricciones CHECK (RN-03 y RN-04) con llaves doradas y conectores normalizados.",
        width_inches=3.9,
    )

    # 2.3.4 Tipos Enumerados Definidos
    add_h3(doc, "2.3.4 Principales Tipos Enumerados Definidos en la Base de Datos")

    add_apa_paragraph(
        doc,
        "Con el objetivo de restringir el dominio de valores validos y evitar inconsistencias semanticas "
        "en los registros de campo, el esquema define tipos enumerados y restricciones CHECK que gobiernan "
        "los estados, tipos de labores, metodos de riego y destinos comerciales de la cosecha. En la Tabla 11 "
        "se describen los principales tipos enumerados definidos en el sistema."
    )

    # TABLA 11
    add_table_label_and_title(
        doc,
        "Tabla 11",
        "Principales tipos enumerados definidos en la base de datos",
    )
    t11_headers = ["Tipo ENUM / Dominio", "Valores Permitidos", "Descripcion Agronomica / Tecnica"]
    t11_widths = [2160, 3168, 4032]  # Suma exacta: 9,360 dxa (1.5 in, 2.2 in, 2.8 in)
    t11_aligns = [WD_ALIGN_PARAGRAPH.LEFT, WD_ALIGN_PARAGRAPH.LEFT, WD_ALIGN_PARAGRAPH.LEFT]
    t11_data = [
        [
            "UserRole",
            "'admin', 'productor'",
            "Roles de acceso con politicas RBAC estrictas: productor (restringido a sus predios) y admin (control territorial total).",
        ],
        [
            "ActivityType",
            "'RIEGO', 'FERTILIZACION', 'PODA', 'SANIDAD', 'COSECHA', 'POSTCOSECHA', 'APLICACION_INSUMOS'",
            "Las 7 labores agronomicas normalizadas del cuaderno de campo de palto Hass segun buenas practicas agricolas.",
        ],
        [
            "IrrigationType",
            "'GRAVEDAD', 'GOTEO', 'ASPERSION'",
            "Metodos de suministro hidrico empleados en las parcelas del distrito de Andarapa segun topografia y tecnologia.",
        ],
        [
            "HarvestDestiny",
            "'EXPORTACION', 'MERCADO_NACIONAL', 'LOCAL', 'DESCARTE'",
            "Destino de comercializacion determinado por el cumplimiento de materia seca >= 21.5% (regla de negocio RN-03).",
        ],
        [
            "UploadStatus",
            "'PENDING', 'UPLOADED', 'FAILED'",
            "Estados del ciclo de vida de carga de evidencias fotograficas desde la cache local hacia el almacenamiento remoto.",
        ],
        [
            "AuditStatus",
            "'APROBADO', 'RECHAZADO'",
            "Dictamen de revision tecnica emitido por el administrador para publicar la evidencia en el portal de trazabilidad.",
        ],
        [
            "ResearchPhase",
            "'PRETEST', 'POSTEST'",
            "Fases de medicion cuasiexperimental de la investigacion cientifica con la muestra de productores de Andarapa.",
        ],
        [
            "LotStatus",
            "'ACTIVO', 'EN_DESCANSO', 'ELIMINADO_LOGICO'",
            "Estados del ciclo productivo del lote de palto; 'ELIMINADO_LOGICO' garantiza la inmutabilidad historica (regla RN-05).",
        ],
    ]
    create_apa_3line_table(doc, t11_headers, t11_data, t11_widths, t11_aligns)
    add_table_note(
        doc,
        "Elaboracion propia con base en el esquema relacional de PostgreSQL 17 y los contratos TypeScript compartidos en packages/contracts.",
    )

    # 2.3.5 Diccionario de Datos del Sistema
    add_h3(doc, "2.3.5 Diccionario de Datos del Sistema")

    add_apa_paragraph(
        doc,
        "El diccionario de datos proporciona la descripcion formal exhaustiva de las columnas, tipos "
        "de datos, longitudes de almacenamiento, nulabilidad, restricciones de clave y definiciones "
        "agronomicas de las tablas medulares del sistema. A continuacion, se presentan las especificaciones "
        "para el padron de productores y usuarios (Tabla 12), el catastro de parcelas y lotes (Tabla 13) y "
        "el registro de actividades y evidencias fotograficas (Tabla 14)."
    )

    # TABLA 12
    add_table_label_and_title(
        doc,
        "Tabla 12",
        "Diccionario de datos - entidad producers y users",
    )
    t12_headers = ["Campo", "Tipo de Dato", "Longitud", "Nulo", "Clave", "Descripcion"]
    t12_widths = [1584, 1368, 1008, 792, 864, 3744]  # Suma exacta: 9,360 dxa (6.5 in)
    t12_aligns = [
        WD_ALIGN_PARAGRAPH.LEFT,
        WD_ALIGN_PARAGRAPH.CENTER,
        WD_ALIGN_PARAGRAPH.CENTER,
        WD_ALIGN_PARAGRAPH.CENTER,
        WD_ALIGN_PARAGRAPH.CENTER,
        WD_ALIGN_PARAGRAPH.LEFT,
    ]
    t12_data = [
        ["id", "UUID", "16 bytes", "No", "PK", "Identificador universal unico generado mediante uuid_generate_v4()."],
        ["dni", "VARCHAR", "8", "No", "UK", "Documento Nacional de Identidad del usuario para autenticacion en el sistema."],
        ["password_hash", "VARCHAR", "255", "No", "-", "Hash criptografico seguro de la contrasena procesado con bcrypt (10 rondas de salt)."],
        ["name", "VARCHAR", "128", "No", "-", "Nombres y apellidos completos del productor o administrador del sistema."],
        ["phone", "VARCHAR", "15", "Si", "-", "Numero de telefonia celular para coordinaciones operativas en campo."],
        ["role", "VARCHAR", "16", "No", "-", "Rol asignado con constraint CHECK: 'admin' o 'productor'."],
        ["is_active", "BOOLEAN", "1 byte", "No", "-", "Indicador de vigencia y habilitacion de la cuenta en el sistema."],
        ["must_change_password", "BOOLEAN", "1 byte", "No", "-", "Bandera para forzar cambio de clave temporal en el primer inicio de sesion."],
        ["created_at", "TIMESTAMPTZ", "8 bytes", "No", "-", "Marca temporal de creacion del registro con soporte de huso horario."],
        ["id (producers)", "UUID", "16 bytes", "No", "PK", "Identificador universal unico del productor en el padron agrario oficial."],
        ["user_id", "UUID", "16 bytes", "No", "FK/UK", "Referencia hacia users(id) con politica de eliminacion restringida ON DELETE RESTRICT."],
        ["community", "VARCHAR", "64", "No", "-", "Comunidad campesina de pertenencia (Huancas, Chuspi, Illahuasi, etc.)."],
        ["sector", "VARCHAR", "64", "No", "-", "Sector o anexo geografico de produccion agropecuaria en el distrito."],
        ["status", "VARCHAR", "16", "No", "-", "Estado operativo del productor en el padron agrario ('ACTIVO')."],
        ["created_at (producers)", "TIMESTAMPTZ", "8 bytes", "No", "-", "Marca temporal de empadronamiento oficial en el sistema."],
    ]
    create_apa_3line_table(doc, t12_headers, t12_data, t12_widths, t12_aligns)
    add_table_note(
        doc,
        "Elaboracion propia con base en las tablas users y producers del esquema relacional de PostgreSQL 17 en server/src/schema.sql.",
    )

    # TABLA 13
    add_table_label_and_title(
        doc,
        "Tabla 13",
        "Diccionario de datos - entidad parcels y lots",
    )
    t13_headers = ["Campo", "Tipo de Dato", "Longitud", "Nulo", "Clave", "Descripcion"]
    t13_widths = [1584, 1368, 1008, 792, 864, 3744]  # Suma exacta: 9,360 dxa (6.5 in)
    t13_aligns = [
        WD_ALIGN_PARAGRAPH.LEFT,
        WD_ALIGN_PARAGRAPH.CENTER,
        WD_ALIGN_PARAGRAPH.CENTER,
        WD_ALIGN_PARAGRAPH.CENTER,
        WD_ALIGN_PARAGRAPH.CENTER,
        WD_ALIGN_PARAGRAPH.LEFT,
    ]
    t13_data = [
        ["id (parcels)", "UUID", "16 bytes", "No", "PK", "Identificador universal unico de la parcela agricola georreferenciada."],
        ["producer_id (parcels)", "UUID", "16 bytes", "No", "FK", "Referencia hacia producers(id) con restriccion de borrado ON DELETE RESTRICT."],
        ["name", "VARCHAR", "64", "No", "-", "Denominacion toponimica asignada a la unidad predial por el productor."],
        ["latitude", "NUMERIC", "10, 7", "No", "-", "Coordenada geografica de latitud decimal obtenida mediante GPS en campo."],
        ["longitude", "NUMERIC", "10, 7", "No", "-", "Coordenada geografica de longitud decimal obtenida mediante GPS en campo."],
        ["altitude_msnm", "INTEGER", "4 bytes", "No", "-", "Altitud en m s.n.m. con constraint CHECK entre 2000 y 3800 segun regla RN-04."],
        ["total_area_m2", "NUMERIC", "12, 2", "No", "-", "Superficie catastral total del predio expresada en metros cuadrados."],
        ["irrigation_type", "VARCHAR", "32", "No", "-", "Sistema de riego tecnificado instalado ('GRAVEDAD', 'GOTEO', 'ASPERSION')."],
        ["status (parcels)", "VARCHAR", "16", "No", "-", "Estado catastral de la parcela ('ACTIVA' o 'INACTIVA')."],
        ["id (lots)", "UUID", "16 bytes", "No", "PK", "Identificador universal unico del lote agronomico de palto."],
        ["parcel_id", "UUID", "16 bytes", "No", "FK", "Referencia hacia la parcela matriz parcels(id) con ON DELETE RESTRICT."],
        ["producer_id (lots)", "UUID", "16 bytes", "No", "FK", "Referencia hacia producers(id) para vinculacion directa de titularidad."],
        ["code", "VARCHAR", "32", "No", "UK", "Codigo inmutable del lote (ej. LOTE-AND-001) bajo la regla de negocio RN-01."],
        ["variety", "VARCHAR", "16", "No", "-", "Variedad botanica de palto cultivada (predeterminada 'HASS')."],
        ["rootstock", "VARCHAR", "32", "No", "-", "Patron o portainjerto empleado (Topa Topa, Zutano, Antillano)."],
        ["tree_count", "INTEGER", "4 bytes", "No", "-", "Cantidad de arboles productivos con constraint CHECK (tree_count > 0)."],
        ["year_planted", "INTEGER", "4 bytes", "No", "-", "Ano calendario de instalacion definitiva de los plantones en campo."],
        ["area_m2", "NUMERIC", "12, 2", "No", "-", "Superficie productiva especifica ocupada por el lote en metros cuadrados."],
        ["qr_token", "UUID", "16 bytes", "No", "UK", "Token criptografico inmutable para consulta publica de trazabilidad (RN-01)."],
        ["is_public_trace_active", "BOOLEAN", "1 byte", "No", "-", "Habilitador de publicacion de ficha de trazabilidad para consumidores."],
        ["status (lots)", "VARCHAR", "16", "No", "-", "Estado agronomico del lote: 'ACTIVO', 'EN_DESCANSO' o 'ELIMINADO_LOGICO' (RN-05)."],
    ]
    create_apa_3line_table(doc, t13_headers, t13_data, t13_widths, t13_aligns)
    add_table_note(
        doc,
        "Elaboracion propia con base en las tablas parcels y lots del esquema relacional de PostgreSQL 17 en server/src/schema.sql.",
    )

    # TABLA 14
    add_table_label_and_title(
        doc,
        "Tabla 14",
        "Diccionario de datos - entidad activities y evidences",
    )
    t14_headers = ["Campo", "Tipo de Dato", "Longitud", "Nulo", "Clave", "Descripcion"]
    t14_widths = [1584, 1368, 1008, 792, 864, 3744]  # Suma exacta: 9,360 dxa (6.5 in)
    t14_aligns = [
        WD_ALIGN_PARAGRAPH.LEFT,
        WD_ALIGN_PARAGRAPH.CENTER,
        WD_ALIGN_PARAGRAPH.CENTER,
        WD_ALIGN_PARAGRAPH.CENTER,
        WD_ALIGN_PARAGRAPH.CENTER,
        WD_ALIGN_PARAGRAPH.LEFT,
    ]
    t14_data = [
        ["id (activities)", "UUID", "16 bytes", "No", "PK", "Identificador universal unico de la labor agronomica registrada."],
        ["lot_id (activities)", "UUID", "16 bytes", "No", "FK", "Referencia hacia lots(id) con politica de eliminacion ON DELETE RESTRICT."],
        ["producer_id (activities)", "UUID", "16 bytes", "No", "FK", "Referencia hacia producers(id) que certifica la autoria del registro."],
        ["type", "VARCHAR", "32", "No", "-", "Tipo de labor ejecutada entre las 7 labores agronomicas normalizadas."],
        ["date", "DATE", "4 bytes", "No", "-", "Fecha de realizacion en campo; restringida a no futura en America/Lima (RN-02)."],
        ["description", "TEXT", "Variable", "Si", "-", "Observaciones agronomicas y detalles cualitativos ingresados por el productor."],
        ["specific_data", "JSONB", "Variable", "No", "-", "Estructura JSONB tipada segun la labor (dosis, volumen hidrico, materia seca)."],
        ["is_audited", "BOOLEAN", "1 byte", "No", "-", "Indicador booleano de revision y conformidad por auditoria tecnica."],
        ["audited_by", "UUID", "16 bytes", "Si", "FK", "Referencia al usuario administrador que aprobo tecnicamente la labor."],
        ["created_at (activities)", "TIMESTAMPTZ", "8 bytes", "No", "-", "Marca temporal de persistencia del registro en la base de datos central."],
        ["deleted_at", "TIMESTAMPTZ", "8 bytes", "Si", "-", "Marca temporal de anulacion logica en cumplimiento de la regla RN-05."],
        ["delete_reason", "TEXT", "Variable", "Si", "-", "Justificacion agronomica documentada para la anulacion logica del registro."],
        ["id (evidences)", "UUID", "16 bytes", "No", "PK", "Identificador universal unico del registro de evidencia fotografica."],
        ["activity_id", "UUID", "16 bytes", "No", "FK", "Referencia hacia activities(id) con proteccion ON DELETE RESTRICT."],
        ["lot_id (evidences)", "UUID", "16 bytes", "No", "FK", "Referencia directa hacia lots(id) con propagacion ON DELETE CASCADE."],
        ["remote_url", "TEXT", "Variable", "Si", "-", "URL publica en CDN de almacenamiento (restringe data URIs y file URIs)."],
        ["upload_status", "VARCHAR", "16", "No", "-", "Estado del proceso de sincronizacion: 'PENDING', 'UPLOADED', 'FAILED'."],
        ["caption", "TEXT", "Variable", "Si", "-", "Descripcion tecnica o anotacion del hallazgo fotografiado en campo."],
        ["captured_at", "TIMESTAMPTZ", "8 bytes", "No", "-", "Marca temporal de captura fotografica en el dispositivo movil con GPS."],
        ["audit_status", "VARCHAR", "16", "Si", "-", "Estado de auditoria editorial para portal publico: 'APROBADO' o 'RECHAZADO'."],
    ]
    create_apa_3line_table(doc, t14_headers, t14_data, t14_widths, t14_aligns)
    add_table_note(
        doc,
        "Elaboracion propia con base en las tablas activities y evidences del esquema relacional de PostgreSQL 17 en server/src/schema.sql.",
    )

    # 2.3.6 Integridad Referencial y Llaves Foraneas
    add_h3(doc, "2.3.6 Integridad Referencial y Llaves Foraneas")

    add_apa_paragraph(
        doc,
        "Las reglas de integridad referencial protegen la consistencia transaccional y la validez "
        "historica de la informacion de trazabilidad. En concordancia con los principios de auditoria de "
        "campo, se establecen politicas ON DELETE RESTRICT en las relaciones maestras, impidiendo que el "
        "borrado accidental de un productor, parcela o lote destruya antecedentes productivos. Asimismo, "
        "la regla RN-05 impone que un lote con labores de campo no puede ser eliminado fisicamente, "
        "transicionando unicamente a 'ELIMINADO_LOGICO'. En la Tabla 15 se detallan las relaciones foraneas "
        "del esquema y sus justificaciones agronomicas."
    )

    # TABLA 15
    add_table_label_and_title(
        doc,
        "Tabla 15",
        "Principales relaciones por llave foranea del esquema relacional",
    )
    t15_headers = [
        "Tabla Origen",
        "Columna FK",
        "Tabla Destino",
        "Columna PK",
        "Accion ON DELETE",
        "Justificacion Agronomica / Tecnica",
    ]
    t15_widths = [1440, 1296, 1368, 1080, 1224, 2952]  # Suma exacta: 9,360 dxa (6.5 in)
    t15_aligns = [
        WD_ALIGN_PARAGRAPH.LEFT,
        WD_ALIGN_PARAGRAPH.LEFT,
        WD_ALIGN_PARAGRAPH.LEFT,
        WD_ALIGN_PARAGRAPH.CENTER,
        WD_ALIGN_PARAGRAPH.CENTER,
        WD_ALIGN_PARAGRAPH.LEFT,
    ]
    t15_data = [
        [
            "producers",
            "user_id",
            "users",
            "id",
            "RESTRICT",
            "Protege la cuenta de usuario ligada al padron; impide eliminar un usuario con registro de productor activo.",
        ],
        [
            "sessions",
            "user_id",
            "users",
            "id",
            "CASCADE",
            "Elimina de forma automatica las sesiones activas cuando se revoca o elimina la cuenta del usuario.",
        ],
        [
            "parcels",
            "producer_id",
            "producers",
            "id",
            "RESTRICT",
            "Garantiza la propiedad territorial inmutable; prohibe desasociar predios con antecedentes catastrales.",
        ],
        [
            "lots",
            "parcel_id",
            "parcels",
            "id",
            "RESTRICT",
            "Preserva la integridad catastral; un lote de palto no puede quedar desvinculado de su parcela matriz.",
        ],
        [
            "lots",
            "producer_id",
            "producers",
            "id",
            "RESTRICT",
            "Asegura la asignacion directa del titular del cultivo para efectos de certificacion y trazabilidad.",
        ],
        [
            "activities",
            "lot_id",
            "lots",
            "id",
            "RESTRICT",
            "Protege el historial agronomico (RN-05); impide el borrado fisico de un lote si posee labores registradas.",
        ],
        [
            "activities",
            "producer_id",
            "producers",
            "id",
            "RESTRICT",
            "Salvaguarda la autoria de los registros de campo efectuados por los productores durante la campana.",
        ],
        [
            "evidences",
            "activity_id",
            "activities",
            "id",
            "RESTRICT",
            "Red de seguridad; rechaza la eliminacion de una labor de campo si mantiene evidencias fotograficas.",
        ],
        [
            "evidences",
            "lot_id",
            "lots",
            "id",
            "CASCADE",
            "Propaga la depuracion de punteros de evidencia si un lote es reestructurado manteniendo el archivo.",
        ],
        [
            "research_assessments",
            "producer_id",
            "producers",
            "id",
            "RESTRICT",
            "Garantiza la validez cientifica de los datos cuasiexperimentales pretest y postest de la tesis.",
        ],
        [
            "consumer_feedback",
            "lot_id",
            "lots",
            "id",
            "CASCADE",
            "Depura opiniones asociadas a lotes eliminados preservando el balance de almacenamiento.",
        ],
    ]
    create_apa_3line_table(doc, t15_headers, t15_data, t15_widths, t15_aligns)
    add_table_note(
        doc,
        "Elaboracion propia con base en los constraints de clave foranea definidos en server/src/schema.sql.",
    )
