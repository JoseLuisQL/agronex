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
    doc.add_page_break()
    add_h1(doc, "2. Diseno")

    add_apa_paragraph(
        doc,
        "La metodologia XP promueve el «diseno simple»: la solucion mas directa que resuelva el problema "
        "actual (Beck & Andres, 2004). En AGRONEX se adopto la metafora «El Cuaderno de Campo Digital y "
        "Pasaporte Agricola Vivo de Andarapa», articulando el bolsillo inmediato (Snapshot y Outbox en memoria "
        "local con 0 ms de latencia), el mensajero confiable (sincronizacion transaccional con Savepoints) "
        "y el pasaporte agricola vivo (token QR inmutable para consulta publica de origen y calidad)."
    )

    # ------------------------------------------------------------------------
    # 2.1 Arquitectura del Sistema
    # ------------------------------------------------------------------------
    add_h2(doc, "2.1 Arquitectura del Sistema")

    add_apa_paragraph(
        doc,
        "La arquitectura del sistema organiza los componentes en capas desacopladas mediante una estrategia "
        "Dual-Backend, articulada con un cliente multiplataforma Expo (Android APK y Web SPA) y una base de datos "
        "relacional PostgreSQL 17. En la Figura 3 se ilustra el diagrama formal de componentes del sistema."
    )

    # FIGURA 3
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 3",
        title_text="Diagrama de componentes del sistema AGRONEX",
        image_filename="figura_03.png",
        note_text="Elaboracion propia con base en el estandar UML 2.5. Ilustra los subsistemas desacoplados del sistema AGRONEX: el cliente multiplataforma Expo (Android/Web), el backend principal en VPS con Hono sobre Bun, el backend Edge con Cloudflare Durable Objects y la base de datos relacional PostgreSQL 17.",
        width_inches=4.4,
    )

    add_apa_paragraph(
        doc,
        "La logica interna se estructura en cuatro capas horizontales: Presentacion, Dominio con Offline-First, "
        "Servicios con integracion transaccional Dual-Backend, y Persistencia Relacional en PostgreSQL 17 y local "
        "en AsyncStorage particionado por DNI. En la Figura 4 se aprecia la interaccion estructurada de estas capas."
    )

    # FIGURA 4
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 4",
        title_text="Arquitectura general por capas del sistema AGRONEX",
        image_filename="figura_04.png",
        note_text="Elaboracion propia. Representa la organizacion en cuatro capas logicas del sistema: Presentacion, Dominio / Offline-First, Servicios e Integracion Dual-Backend, y Persistencia Relacional y Local particionada.",
        width_inches=4.4,
    )

    # ------------------------------------------------------------------------
    # 2.2 Diagramas de Flujo y Secuencia
    # ------------------------------------------------------------------------
    add_h2(doc, "2.2 Diagramas de Flujo y Secuencia")

    add_apa_paragraph(
        doc,
        "Los diagramas de flujo y secuencia establecen la logica operativa de los procesos clave "
        "bajo la notacion UML 2.5. En la Figura 5 se detalla el diagrama de actividad del registro de labores "
        "agricolas en campo bajo condiciones fuera de linea."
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

    add_apa_paragraph(
        doc,
        "De manera complementaria, la Figura 6 representa el ciclo de sincronizacion transaccional por lotes, "
        "el cual transmite las mutaciones hacia POST /api/sync al detectar conectividad a Internet."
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

    add_apa_paragraph(
        doc,
        "La Figura 7 presenta el diagrama de secuencia de la autenticacion con JWT y carga del Snapshot inicial "
        "particionado en AsyncStorage, garantizando aislamiento estricto por usuario."
    )

    # FIGURA 7
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 7",
        title_text="Diagrama de secuencia de la autenticacion y carga de Snapshot particionado",
        image_filename="figura_07.png",
        note_text="Elaboracion propia con base en el estandar UML 2.5. Detalla el intercambio de mensajes entre la aplicacion cliente, el servicio de autenticacion en Hono, la base de datos PostgreSQL 17 y la particion local en AsyncStorage indexada por DNI.",
        width_inches=4.4,
    )

    add_apa_paragraph(
        doc,
        "La Figura 8 muestra el diagrama de secuencia de la sincronizacion de mutaciones con Savepoints, "
        "asegurando procesamiento atomico por accion e idempotencia mediante la tabla applied_actions."
    )

    # FIGURA 8
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 8",
        title_text="Diagrama de secuencia de la sincronizacion de mutaciones con Savepoints",
        image_filename="figura_08.png",
        note_text="Elaboracion propia con base en el estandar UML 2.5. Muestra el procesamiento atomico de cada ClientAction dentro de un bloque SAVEPOINT individual, la deduplicacion idempotente en applied_actions y la respuesta con el Snapshot canonico consolidado.",
        width_inches=4.4,
    )

    # ------------------------------------------------------------------------
    # 2.3 Diseno de Base de Datos
    # ------------------------------------------------------------------------
    add_h2(doc, "2.3 Diseno de Base de Datos")

    add_apa_paragraph(
        doc,
        "Para la persistencia de datos se estructuro un sistema relacional sobre PostgreSQL 17. El esquema "
        "se organiza en tres niveles: conceptual, logico y fisico, asegurando integridad referencial estricta."
    )

    # 2.3.1 Modelo Conceptual
    add_h3(doc, "2.3.1 Modelo Conceptual (Entidad-Relacion)")

    add_apa_paragraph(
        doc,
        "El modelo conceptual representa a alto nivel las entidades del dominio agronomico y sus relaciones. "
        "La Figura 9 presenta el diagrama entidad-relacion con estetica de base de datos SQL Server (SSMS)."
    )

    # FIGURA 9
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 9",
        title_text="Modelo conceptual (entidad-relacion) del sistema AGRONEX",
        image_filename="figura_09.png",
        note_text="Elaboracion propia sobre lienzo blanco puro con estetica de diagrama de base de datos estilo SQL Server (SSMS). Modela las entidades del dominio agronomico (Usuarios, Productores, Parcelas, Lotes, Actividades, Evidencias, Evaluaciones Cientificas y Feedback) con llaves doradas de clave primaria y conectores ortogonales de cardinalidad llave a infinito.",
        width_inches=6.50,
    )

    # 2.3.2 Modelo Logico Relacional
    add_h3(doc, "2.3.2 Modelo Logico (Relacional en 3FN)")

    add_apa_paragraph(
        doc,
        "El modelo logico traduce el modelo conceptual a un conjunto de relaciones normalizadas en 3FN. "
        "La Figura 10 expone el esquema relacional normalizado bajo estetica de diagramas SQL Server (SSMS)."
    )

    # FIGURA 10
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 10",
        title_text="Modelo logico (relacional) del nucleo del sistema AGRONEX",
        image_filename="figura_10.png",
        note_text="Elaboracion propia sobre lienzo blanco puro con estetica de diagrama de base de datos estilo SQL Server (SSMS). Estructura relacional normalizada en Tercera Forma Normal (3FN), detallando llaves primarias doradas (PK), llaves foraneas (FK) y relaciones ortogonales de integridad referencial.",
        width_inches=6.50,
    )

    # 2.3.3 Modelo Fisico en PostgreSQL 17
    add_h3(doc, "2.3.3 Modelo Fisico en PostgreSQL 17")

    add_apa_paragraph(
        doc,
        "El modelo fisico implementa las tablas en PostgreSQL 17 con tipos nativos, constraints CHECK "
        "e indices B-Tree. La Figura 11 presenta el modelo fisico bajo estetica de diagramas SQL Server (SSMS)."
    )

    # FIGURA 11
    add_figure_with_image_and_note(
        doc=doc,
        label_text="Figura 11",
        title_text="Modelo fisico del sistema AGRONEX (implementacion en PostgreSQL 17)",
        image_filename="figura_11.png",
        note_text="Elaboracion propia sobre lienzo blanco puro con base en PostgreSQL 17 y estetica de diagrama relacional estilo SQL Server (SSMS). Presenta la definicion fisica de tablas, tipos de datos nativos, indices B-Tree y restricciones CHECK (RN-03 y RN-04) con llaves doradas y conectores normalizados.",
        width_inches=6.50,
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
    t11_headers = ["Tipo ENUM / Dominio", "Valores Permitidos", "Descripción Agronómica / Técnica"]
    t11_widths = [2160, 3168, 4032]  # Suma exacta: 9,360 dxa (1.5 in, 2.2 in, 2.8 in)
    t11_aligns = [WD_ALIGN_PARAGRAPH.LEFT, WD_ALIGN_PARAGRAPH.LEFT, WD_ALIGN_PARAGRAPH.LEFT]
    t11_data = [
        [
            "UserRole",
            "'admin', 'productor'",
            "Roles RBAC: productor (restringido a sus predios) y admin (control total).",
        ],
        [
            "ActivityType",
            "'RIEGO', 'FERTILIZACION', 'PODA', 'SANIDAD', 'COSECHA', 'POSTCOSECHA', 'APLICACION_INSUMOS'",
            "Las 7 labores agrícolas normalizadas del cuaderno de campo de palto Hass.",
        ],
        [
            "IrrigationType",
            "'GRAVEDAD', 'GOTEO', 'ASPERSION'",
            "Métodos de suministro hídrico empleados en las parcelas de Andarapa.",
        ],
        [
            "HarvestDestiny",
            "'EXPORTACION', 'MERCADO_NACIONAL', 'LOCAL', 'DESCARTE'",
            "Destino comercial según materia seca >= 21.5% (regla de negocio RN-03).",
        ],
        [
            "UploadStatus",
            "'PENDING', 'UPLOADED', 'FAILED'",
            "Estados de carga de evidencias fotográficas desde la caché al servidor.",
        ],
        [
            "AuditStatus",
            "'APROBADO', 'RECHAZADO'",
            "Dictamen de revisión técnica para publicación en el portal público QR.",
        ],
        [
            "ResearchPhase",
            "'PRETEST', 'POSTEST'",
            "Fases cuasiexperimentales de la investigación con productores (N=14).",
        ],
        [
            "LotStatus",
            "'ACTIVO', 'EN_DESCANSO', 'ELIMINADO_LOGICO'",
            "Estados del lote; 'ELIMINADO_LOGICO' preserva historial (regla RN-05).",
        ],
    ]
    create_apa_3line_table(doc, t11_headers, t11_data, t11_widths, t11_aligns)
    add_table_note(
        doc,
        "Elaboración propia con base en el esquema relacional de PostgreSQL 17 y los contratos TypeScript compartidos en packages/contracts.",
    )

    # 2.3.5 Diccionario de Datos del Sistema
    add_h3(doc, "2.3.5 Diccionario de Datos del Sistema")

    add_apa_paragraph(
        doc,
        "El diccionario de datos documenta los campos, tipos y restricciones de las tablas "
        "principales del sistema relacional en PostgreSQL 17: padron de productores y usuarios (Tabla 12), "
        "catastro de parcelas y lotes (Tabla 13), y actividades y evidencias fotograficas (Tabla 14)."
    )

    # TABLA 12
    add_table_label_and_title(
        doc,
        "Tabla 12",
        "Diccionario de datos - entidad producers y users",
    )
    t12_headers = ["Campo", "Tipo de Dato", "Longitud", "Nulo", "Clave", "Descripción"]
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
        ["id", "UUID", "16 bytes", "No", "PK", "Identificador único universal generado con uuid_generate_v4()."],
        ["dni", "VARCHAR", "8", "No", "UK", "Documento Nacional de Identidad del usuario."],
        ["password_hash", "VARCHAR", "255", "No", "-", "Hash seguro procesado con bcrypt (10 rondas)."],
        ["name", "VARCHAR", "128", "No", "-", "Nombres y apellidos completos."],
        ["phone", "VARCHAR", "15", "Si", "-", "Número de teléfono celular para coordinación."],
        ["role", "VARCHAR", "16", "No", "-", "Rol asignado: 'admin' o 'productor'."],
        ["is_active", "BOOLEAN", "1 byte", "No", "-", "Habilitación de la cuenta en el sistema."],
        ["must_change_password", "BOOLEAN", "1 byte", "No", "-", "Fuerza cambio de clave temporal en primer inicio."],
        ["created_at", "TIMESTAMPTZ", "8 bytes", "No", "-", "Marca temporal de creación del registro."],
        ["id (producers)", "UUID", "16 bytes", "No", "PK", "Identificador del productor en el padrón oficial."],
        ["user_id", "UUID", "16 bytes", "No", "FK/UK", "Referencia a users(id) con ON DELETE RESTRICT."],
        ["community", "VARCHAR", "64", "No", "-", "Comunidad campesina de pertenencia."],
        ["sector", "VARCHAR", "64", "No", "-", "Sector geográfico de producción en Andarapa."],
        ["status", "VARCHAR", "16", "No", "-", "Estado operativo del productor ('ACTIVO')."],
        ["created_at (producers)", "TIMESTAMPTZ", "8 bytes", "No", "-", "Marca temporal de empadronamiento oficial."],
    ]
    create_apa_3line_table(doc, t12_headers, t12_data, t12_widths, t12_aligns)
    add_table_note(
        doc,
        "Elaboración propia con base en las tablas users y producers del esquema relacional de PostgreSQL 17 en server/src/schema.sql.",
    )

    # TABLA 13
    add_table_label_and_title(
        doc,
        "Tabla 13",
        "Diccionario de datos - entidad parcels y lots",
    )
    t13_headers = ["Campo", "Tipo de Dato", "Longitud", "Nulo", "Clave", "Descripción"]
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
        ["id (parcels)", "UUID", "16 bytes", "No", "PK", "Identificador único de la parcela georreferenciada."],
        ["producer_id (parcels)", "UUID", "16 bytes", "No", "FK", "Referencia a producers(id) con ON DELETE RESTRICT."],
        ["name", "VARCHAR", "64", "No", "-", "Denominación toponímica asignada al predio."],
        ["latitude", "NUMERIC", "10, 7", "No", "-", "Coordenada de latitud decimal mediante GPS."],
        ["longitude", "NUMERIC", "10, 7", "No", "-", "Coordenada de longitud decimal mediante GPS."],
        ["altitude_msnm", "INTEGER", "4 bytes", "No", "-", "Altitud en m s.n.m. (2000 a 3800, regla RN-04)."],
        ["total_area_m2", "NUMERIC", "12, 2", "No", "-", "Superficie catastral total en metros cuadrados."],
        ["irrigation_type", "VARCHAR", "32", "No", "-", "Sistema de riego: 'GRAVEDAD', 'GOTEO', 'ASPERSION'."],
        ["status (parcels)", "VARCHAR", "16", "No", "-", "Estado catastral ('ACTIVA' o 'INACTIVA')."],
        ["id (lots)", "UUID", "16 bytes", "No", "PK", "Identificador único del lote de palto Hass."],
        ["parcel_id", "UUID", "16 bytes", "No", "FK", "Referencia a parcela matriz parcels(id)."],
        ["producer_id (lots)", "UUID", "16 bytes", "No", "FK", "Referencia a titular en producers(id)."],
        ["code", "VARCHAR", "32", "No", "UK", "Código inmutable de lote (regla RN-01)."],
        ["variety", "VARCHAR", "16", "No", "-", "Variedad cultivada (predeterminada 'HASS')."],
        ["rootstock", "VARCHAR", "32", "No", "-", "Patrón portainjerto (Topa Topa, Zutano)."],
        ["tree_count", "INTEGER", "4 bytes", "No", "-", "Cantidad de árboles productivos (> 0)."],
        ["year_planted", "INTEGER", "4 bytes", "No", "-", "Año de instalación de plantones en campo."],
        ["area_m2", "NUMERIC", "12, 2", "No", "-", "Superficie productiva en metros cuadrados."],
        ["qr_token", "UUID", "16 bytes", "No", "UK", "Token criptográfico inmutable (regla RN-01)."],
        ["is_public_trace_active", "BOOLEAN", "1 byte", "No", "-", "Habilitador de publicación de trazabilidad."],
        ["status (lots)", "VARCHAR", "16", "No", "-", "Estado del lote (anulación lógica RN-05)."],
    ]
    create_apa_3line_table(doc, t13_headers, t13_data, t13_widths, t13_aligns)
    add_table_note(
        doc,
        "Elaboración propia con base en las tablas parcels y lots del esquema relacional de PostgreSQL 17 en server/src/schema.sql.",
    )

    # TABLA 14
    add_table_label_and_title(
        doc,
        "Tabla 14",
        "Diccionario de datos - entidad activities y evidences",
    )
    t14_headers = ["Campo", "Tipo de Dato", "Longitud", "Nulo", "Clave", "Descripción"]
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
        ["id (activities)", "UUID", "16 bytes", "No", "PK", "Identificador único de la labor agronómica."],
        ["lot_id (activities)", "UUID", "16 bytes", "No", "FK", "Referencia a lots(id) con ON DELETE RESTRICT."],
        ["producer_id (activities)", "UUID", "16 bytes", "No", "FK", "Referencia a producers(id) autor de la labor."],
        ["type", "VARCHAR", "32", "No", "-", "Tipo de labor entre las 7 normalizadas."],
        ["date", "DATE", "4 bytes", "No", "-", "Fecha en campo; no futura en Lima (RN-02)."],
        ["description", "TEXT", "Variable", "Si", "-", "Observaciones cualitativas del productor."],
        ["specific_data", "JSONB", "Variable", "No", "-", "Datos específicos JSONB tipados por labor."],
        ["is_audited", "BOOLEAN", "1 byte", "No", "-", "Indicador de revisión por auditoría técnica."],
        ["audited_by", "UUID", "16 bytes", "Si", "FK", "Referencia a users(id) que auditó la labor."],
        ["created_at (activities)", "TIMESTAMPTZ", "8 bytes", "No", "-", "Marca temporal de persistencia en servidor."],
        ["deleted_at", "TIMESTAMPTZ", "8 bytes", "Si", "-", "Marca temporal de anulación lógica (RN-05)."],
        ["delete_reason", "TEXT", "Variable", "Si", "-", "Justificación documentada de anulación."],
        ["id (evidences)", "UUID", "16 bytes", "No", "PK", "Identificador único de evidencia fotográfica."],
        ["activity_id", "UUID", "16 bytes", "No", "FK", "Referencia a activities(id) con RESTRICT."],
        ["lot_id (evidences)", "UUID", "16 bytes", "No", "FK", "Referencia a lots(id) con CASCADE."],
        ["remote_url", "TEXT", "Variable", "Si", "-", "URL pública en CDN de almacenamiento."],
        ["upload_status", "VARCHAR", "16", "No", "-", "Estado de carga: PENDING, UPLOADED, FAILED."],
        ["caption", "TEXT", "Variable", "Si", "-", "Descripción técnica del hallazgo fotografiado."],
        ["captured_at", "TIMESTAMPTZ", "8 bytes", "No", "-", "Marca temporal de captura fotográfica GPS."],
        ["audit_status", "VARCHAR", "16", "Si", "-", "Dictamen editorial: APROBADO o RECHAZADO."],
    ]
    create_apa_3line_table(doc, t14_headers, t14_data, t14_widths, t14_aligns)
    add_table_note(
        doc,
        "Elaboración propia con base en las tablas activities y evidences del esquema relacional de PostgreSQL 17 en server/src/schema.sql.",
    )

    # 2.3.6 Integridad Referencial y Llaves Foraneas
    add_h3(doc, "2.3.6 Integridad Referencial y Llaves Foraneas")

    add_apa_paragraph(
        doc,
        "Las reglas de integridad referencial protegen la consistencia transaccional y la validez "
        "historica de la informacion de trazabilidad. En la Tabla 15 se detallan las relaciones por llave "
        "foranea del esquema relacional y sus justificaciones agronomicas."
    )

    # TABLA 15
    add_table_label_and_title(
        doc,
        "Tabla 15",
        "Principales relaciones por llave foránea del esquema relacional",
    )
    t15_headers = [
        "Tabla Origen",
        "Columna FK",
        "Tabla Destino",
        "Columna PK",
        "Acción ON DELETE",
        "Justificación Agronómica / Técnica",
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
            "Protege la cuenta de usuario ligada al padrón agrario.",
        ],
        [
            "sessions",
            "user_id",
            "users",
            "id",
            "CASCADE",
            "Elimina sesiones activas al revocar cuenta de usuario.",
        ],
        [
            "parcels",
            "producer_id",
            "producers",
            "id",
            "RESTRICT",
            "Garantiza titularidad territorial inmutable de parcelas.",
        ],
        [
            "lots",
            "parcel_id",
            "parcels",
            "id",
            "RESTRICT",
            "Preserva vinculación de lote con su parcela matriz.",
        ],
        [
            "lots",
            "producer_id",
            "producers",
            "id",
            "RESTRICT",
            "Asigna titular directo para efectos de trazabilidad.",
        ],
        [
            "activities",
            "lot_id",
            "lots",
            "id",
            "RESTRICT",
            "Protege historial agronómico del lote (regla RN-05).",
        ],
        [
            "activities",
            "producer_id",
            "producers",
            "id",
            "RESTRICT",
            "Salvaguarda autoría de registros de campo del productor.",
        ],
        [
            "evidences",
            "activity_id",
            "activities",
            "id",
            "RESTRICT",
            "Impide eliminar labores con evidencias fotográficas.",
        ],
        [
            "evidences",
            "lot_id",
            "lots",
            "id",
            "CASCADE",
            "Propaga depuración de punteros al reestructurar lotes.",
        ],
        [
            "research_assessments",
            "producer_id",
            "producers",
            "id",
            "RESTRICT",
            "Garantiza validez de datos cuasiexperimentales (N=14).",
        ],
        [
            "consumer_feedback",
            "lot_id",
            "lots",
            "id",
            "CASCADE",
            "Depura opiniones asociadas a lotes anulados.",
        ],
    ]
    create_apa_3line_table(doc, t15_headers, t15_data, t15_widths, t15_aligns)
    add_table_note(
        doc,
        "Elaboración propia con base en los constraints de clave foránea definidos en server/src/schema.sql.",
    )
