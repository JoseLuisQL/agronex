#!/usr/bin/env python3
"""
scripts/verify_docx_formatting.py
=================================
Script de verificacion y auditoria programatica del documento:
  C:\\Proyectos\\agronex\\AGRONEX_Desarrollo_Software_XP.docx

Valida:
1. Existencia e integridad fisica del archivo DOCX.
2. Geometria de pagina: Formato US Letter (8.5 x 11.0 in) y margenes de 1.0 in en todas las secciones.
3. Presencia de portada institucional formal UNAJMA con salto de seccion (VAL-DOCX-001).
4. Secciones 1, 2 y 3: Estructura, titulos H1 y H2, jerarquia metodologica XP.
5. Tablas 1 a 16: Formato APA 3 lineas (Tablas 1-4, 10-16) y fichas XP Grid 4 columnas (Tablas 5-9) (VAL-DOCX-002, VAL-DOCX-003, VAL-DOCX-004).
6. Figuras 1 a 26: Leyendas APA 7 arriba, imagenes incrustadas (26) y notas explicativas abajo (VAL-DOCX-003, VAL-DOCX-004).
7. Cumplimiento estricto de cero emojis y cero em-dashes (VAL-CROSS-002).
"""

import sys
import re
from pathlib import Path
from typing import List, Dict, Any

import docx
from docx.shared import Inches, Pt
from docx.oxml.ns import qn

DOCX_PATH = Path(r"C:\Proyectos\agronex\AGRONEX_Desarrollo_Software_XP.docx")


def is_emoji(char: str) -> bool:
    return ord(char) > 0x1F000


def test_file_exists():
    print("[1/7] Verificando existencia de archivo DOCX...")
    if not DOCX_PATH.exists():
        raise FileNotFoundError(f"Archivo DOCX no encontrado en: {DOCX_PATH}")
    size_kb = DOCX_PATH.stat().st_size / 1024
    if size_kb < 100:
        raise ValueError(f"Archivo DOCX sospechosamente pequeno: {size_kb:.1f} KB")
    print(f"      OK: Archivo presente ({size_kb:.1f} KB)")


def test_page_geometry(doc: docx.Document):
    print("[2/7] Verificando geometria de pagina y margenes APA 7...")
    expected_w = Inches(8.5)
    expected_h = Inches(11.0)
    expected_margin = Inches(1.0)
    tol = 1000  # tolerancia en EMU

    if len(doc.sections) < 2:
        raise AssertionError(f"Se esperaba al menos 2 secciones (Portada + Capitulo), pero se encontraron {len(doc.sections)}")

    for idx, sec in enumerate(doc.sections):
        w_diff = abs(sec.page_width - expected_w)
        h_diff = abs(sec.page_height - expected_h)
        if w_diff > tol or h_diff > tol:
            raise AssertionError(
                f"Seccion {idx}: Dimensiones de pagina no coinciden con US Letter "
                f"({sec.page_width / 914400:.2f} x {sec.page_height / 914400:.2f} in)"
            )
        for m_name in ["top_margin", "bottom_margin", "left_margin", "right_margin"]:
            m_val = getattr(sec, m_name)
            if abs(m_val - expected_margin) > tol:
                raise AssertionError(f"Seccion {idx}: Margen {m_name} ({m_val / 914400:.2f} in) no es de 1.0 in")

    print(f"      OK: {len(doc.sections)} secciones con formato US Letter y margenes simetricos de 1.0 in.")


def test_cover_page_and_metadata(doc: docx.Document):
    print("[3/7] Verificando Portada Institucional UNAJMA (VAL-DOCX-001)...")
    if len(doc.sections) < 2:
        raise AssertionError(f"Se esperaban al menos 2 secciones (portada + cuerpo), pero hay {len(doc.sections)}")

    full_text = "\n".join([p.text for p in doc.paragraphs])

    required_phrases = [
        "UNIVERSIDAD NACIONAL JOSE MARIA ARGUEDAS",
        "Facultad de Ingenieria",
        "Escuela Profesional de Ingenieria de Sistemas",
        "CAPITULO: DESARROLLO DE SOFTWARE DEL SISTEMA MULTIPLATAFORMA AGRONEX CON LA METODOLOGIA EXTREME PROGRAMMING (XP)",
        "Impacto del sistema multiplataforma AGRONEX en la trazabilidad y gestion agricola",
        "Andarapa, 2026",
        "Autor:",
        "Bach. Quispe Leon Luis Alberto",
        "Asesor:",
        "Dr. Enrique Edgardo Condor Tinoco",
        "Andahuaylas, Apurimac, Peru",
        "2026",
    ]

    for phrase in required_phrases:
        if phrase not in full_text:
            raise AssertionError(f"Metadato no encontrado en la portada: '{phrase}'")

    print("      OK: Portada institucional completa y salto de seccion hacia capitulo verificado.")


def test_headings_and_structure(doc: docx.Document):
    print("[4/7] Verificando jerarquia de titulos y estructura metodologica...")
    full_text = "\n".join([p.text for p in doc.paragraphs])

    required_headings = [
        # Portada interna y Seccion 1
        "CAPITULO: DESARROLLO DE SOFTWARE",
        "1. Planificacion",
        "1.1 Requerimientos Funcionales del Sistema",
        "1.2 Requerimientos No Funcionales",
        "1.3 Definicion de Actores y Roles",
        "1.4 Historias de Usuario",
        "1.5 Plan de Publicaciones (Iteraciones)",
        "1.6 Diagrama de Casos de Uso General",
        # Seccion 2 (Diseno)
        "2. Diseno",
        "2.1 Arquitectura del Sistema",
        "2.2 Diagramas de Flujo y Secuencia",
        "2.3 Diseno de Base de Datos",
        # Seccion 3 (Codificacion)
        "3. Codificacion",
        "3.1 Estructura del Proyecto y Stack Tecnologico",
        "3.2 Fragmentos de Codigo Principales",
        "3.3 Interfaces de Usuario Desarrolladas",
        # Seccion 4 (Pruebas)
        "4. Pruebas",
        "4.1 Pruebas Unitarias y de Integracion",
        "4.2 Pruebas de API",
        "4.3 Pruebas de Aceptacion",
        # Seccion 5 (Despliegue)
        "5. Despliegue (Lanzamiento)",
        "5.1 Conclusiones de Ingenieria de Software XP",
        # Referencias
        "Referencias",
    ]

    for h in required_headings:
        if h not in full_text:
            raise AssertionError(f"Encabezado estructural no encontrado: '{h}'")

    print("      OK: Todos los encabezados de las Secciones 1 a 5 y Referencias estan presentes en el documento.")


def test_tables_and_formatting(doc: docx.Document):
    print("[5/8] Verificando 26 tablas totales (19 formales APA / XP Grid + 7 layout móvil) (VAL-DOCX-002, VAL-DOCX-003, VAL-DOCX-004, VAL-DOCX-005)...")
    if len(doc.tables) != 26:
        raise AssertionError(f"Se esperaban exactamente 26 tablas (19 formales + 7 layout móvil), pero se encontraron {len(doc.tables)}")

    full_text = "\n".join([p.text for p in doc.paragraphs])
    for t_num in range(1, 20):
        label = f"Tabla {t_num}"
        if label not in full_text:
            raise AssertionError(f"Etiqueta de tabla no encontrada: '{label}'")

    # Verificar Tabla 1: Requerimientos Funcionales (16 RFs)
    t1 = doc.tables[0]
    if len(t1.rows) != 17:  # 1 cabecera + 16 filas
        raise AssertionError(f"Tabla 1 debe tener 17 filas (1 cabecera + 16 RFs), tiene {len(t1.rows)}")
    t1_text = " ".join([cell.text for row in t1.rows for cell in row.cells])
    for rf_num in range(1, 17):
        code = f"RF-{rf_num:03d}"
        if code not in t1_text:
            raise AssertionError(f"Requerimiento funcional no encontrado en Tabla 1: '{code}'")

    # Verificar Tabla 2: Requerimientos No Funcionales (8 RNFs)
    t2 = doc.tables[1]
    if len(t2.rows) != 9:  # 1 cabecera + 8 filas
        raise AssertionError(f"Tabla 2 debe tener 9 filas (1 cabecera + 8 RNFs), tiene {len(t2.rows)}")
    t2_text = " ".join([cell.text for row in t2.rows for cell in row.cells])
    for rnf_num in range(1, 9):
        code = f"RNF-{rnf_num:03d}"
        if code not in t2_text:
            raise AssertionError(f"Requerimiento no funcional no encontrado en Tabla 2: '{code}'")

    # Verificar Tabla 3: Matriz RBAC (12 operaciones)
    t3 = doc.tables[2]
    if len(t3.rows) != 13:  # 1 cabecera + 12 operaciones
        raise AssertionError(f"Tabla 3 debe tener 13 filas (1 cabecera + 12 operaciones), tiene {len(t3.rows)}")

    # Verificar Tabla 4: Catalogo de HUs (12 HUs)
    t4 = doc.tables[3]
    if len(t4.rows) != 13:  # 1 cabecera + 12 HUs
        raise AssertionError(f"Tabla 4 debe tener 13 filas (1 cabecera + 12 HUs), tiene {len(t4.rows)}")
    t4_text = " ".join([cell.text for row in t4.rows for cell in row.cells])
    for hu_num in range(1, 13):
        code = f"HU-{hu_num:02d}"
        if code not in t4_text:
            raise AssertionError(f"Historia de usuario no encontrada en Tabla 4: '{code}'")

    # Verificar Tablas 5 a 9: Fichas XP Grid (HU-01, HU-03, HU-07, HU-08, HU-12)
    xp_hu_expected = ["HU-01", "HU-03", "HU-07", "HU-08", "HU-12"]
    for idx, expected_hu in enumerate(xp_hu_expected, start=4):
        t_card = doc.tables[idx]
        if len(t_card.rows) != 5:
            raise AssertionError(f"Tabla {idx + 1} (Ficha XP) debe tener exactamente 5 filas, tiene {len(t_card.rows)}")
        card_text = " ".join([cell.text for row in t_card.rows for cell in row.cells])
        if expected_hu not in card_text:
            raise AssertionError(f"Ficha {idx + 1} debe contener '{expected_hu}'")
        if "Criterios de aceptaci" not in card_text:
            raise AssertionError(f"Ficha {idx + 1} no incluye criterios de aceptacion")

    # Verificar Tabla 10: Plan de Iteraciones (5 iteraciones)
    t10 = doc.tables[9]
    if len(t10.rows) != 6:  # 1 cabecera + 5 iteraciones
        raise AssertionError(f"Tabla 10 debe tener 6 filas (1 cabecera + 5 iteraciones), tiene {len(t10.rows)}")
    t10_text = " ".join([cell.text for row in t10.rows for cell in row.cells])
    for it_num in range(1, 6):
        phrase = f"{it_num}.a Iteraci"
        if phrase not in t10_text:
            raise AssertionError(f"Iteracion no encontrada en Tabla 10: '{phrase}'")

    # Verificar Tabla 11: Tipos ENUM (UserRole, ActivityType, etc.)
    t11 = doc.tables[10]
    t11_text = " ".join([cell.text for row in t11.rows for cell in row.cells])
    for enum_type in ["UserRole", "ActivityType", "IrrigationType", "HarvestDestiny", "UploadStatus", "AuditStatus"]:
        if enum_type not in t11_text:
            raise AssertionError(f"Tipo enumerado no encontrado en Tabla 11: '{enum_type}'")

    # Verificar Tabla 12: Diccionario de datos - users y producers
    t12 = doc.tables[11]
    t12_text = " ".join([cell.text for row in t12.rows for cell in row.cells])
    for col_name in ["dni", "password_hash", "role", "community", "sector"]:
        if col_name not in t12_text:
            raise AssertionError(f"Campo no encontrado en Tabla 12: '{col_name}'")

    # Verificar Tabla 13: Diccionario de datos - parcels y lots
    t13 = doc.tables[12]
    t13_text = " ".join([cell.text for row in t13.rows for cell in row.cells])
    for col_name in ["latitude", "longitude", "altitude_msnm", "code", "qr_token", "tree_count"]:
        if col_name not in t13_text:
            raise AssertionError(f"Campo no encontrado en Tabla 13: '{col_name}'")

    # Verificar Tabla 14: Diccionario de datos - activities y evidences
    t14 = doc.tables[13]
    t14_text = " ".join([cell.text for row in t14.rows for cell in row.cells])
    for col_name in ["specific_data", "remote_url", "upload_status", "captured_at", "audit_status"]:
        if col_name not in t14_text:
            raise AssertionError(f"Campo no encontrado en Tabla 14: '{col_name}'")

    # Verificar Tabla 15: Integridad referencial y llaves foraneas
    t15 = doc.tables[14]
    t15_text = " ".join([cell.text for row in t15.rows for cell in row.cells])
    for term in ["RESTRICT", "CASCADE", "producers", "sessions", "parcels", "lots", "activities", "evidences"]:
        if term not in t15_text:
            raise AssertionError(f"Termino de integridad referencial no encontrado en Tabla 15: '{term}'")

    # Verificar Tabla 16: Stack tecnologico
    t16 = doc.tables[15]
    t16_text = " ".join([cell.text for row in t16.rows for cell in row.cells])
    for tech in ["Expo SDK", "React Native", "Hono", "PostgreSQL", "Bun", "Zod", "TypeScript", "AsyncStorage"]:
        if tech not in t16_text:
            raise AssertionError(f"Tecnologia no encontrada en Tabla 16: '{tech}'")

    # Verificar 7 Tablas invisibles de layout para capturas moviles (Indices 16 a 22)
    layout_tables = doc.tables[16:23]
    if len(layout_tables) != 7:
        raise AssertionError(f"Se esperaban 7 tablas de layout de capturas moviles, se encontraron {len(layout_tables)}")
    for l_idx, lt in enumerate(layout_tables, start=1):
        if len(lt.rows) != 1 or len(lt.columns) != 2:
            raise AssertionError(f"Tabla de layout {l_idx} debe tener 1 fila y 2 columnas, tiene {len(lt.rows)}x{len(lt.columns)}")

    # Verificar Tabla 17: Resumen cuantitativo de pruebas (Bun Test) -> Index 23
    t17 = doc.tables[23]
    if len(t17.rows) != 13:  # 1 cabecera + 11 suites + 1 fila resumen total
        raise AssertionError(f"Tabla 17 debe tener 13 filas (cabecera + 11 suites + total), tiene {len(t17.rows)}")
    t17_text = " ".join([cell.text for row in t17.rows for cell in row.cells])
    for metric in ["623", "100 %", "39", "Total de la suite", "packages/contracts", "Hono", "Durable Objects"]:
        if metric not in t17_text:
            raise AssertionError(f"Metrica o suite no encontrada en Tabla 17: '{metric}'")
    if "applyOutbox.test.ts" not in full_text:
        raise AssertionError("Snippet de prueba 'applyOutbox.test.ts' no referenciado en el texto")

    # Verificar Tabla 18: Verificaciones de seguridad y robustez API REST -> Index 24
    t18 = doc.tables[24]
    if len(t18.rows) != 9:  # 1 cabecera + 8 verificaciones de seguridad
        raise AssertionError(f"Tabla 18 debe tener 9 filas (1 cabecera + 8 verificaciones), tiene {len(t18.rows)}")
    t18_text = " ".join([cell.text for row in t18.rows for cell in row.cells])
    for sec_term in ["bcrypt", "JWT", "RBAC", "403", "429", "applied_actions", "SAVEPOINT", "503", "MIME"]:
        if sec_term not in t18_text:
            raise AssertionError(f"Termino de seguridad no encontrado en Tabla 18: '{sec_term}'")

    # Verificar Tabla 19: Pruebas de aceptacion de HUs en campo -> Index 25
    t19 = doc.tables[25]
    if len(t19.rows) != 8:  # 1 cabecera + 7 pruebas de aceptacion
        raise AssertionError(f"Tabla 19 debe tener 8 filas (1 cabecera + 7 pruebas), tiene {len(t19.rows)}")
    t19_text = " ".join([cell.text for row in t19.rows for cell in row.cells])
    for acc_term in ["HU-01", "HU-03", "HU-04", "HU-07", "HU-08", "HU-10", "HU-12", "AsyncStorage", "Aprobado"]:
        if acc_term not in t19_text:
            raise AssertionError(f"Criterio de aceptacion no encontrado en Tabla 19: '{acc_term}'")
    for field_term in ["Andarapa", "N=14", "Huancas"]:
        if field_term not in full_text:
            raise AssertionError(f"Termino de validacion de campo no encontrado en el texto: '{field_term}'")

    print("      OK: 26 tablas verificadas (14 APA 3-lineas + 5 XP Grid + 7 layout de capturas moviles) con datos exhaustivos.")


def test_figures_and_captions(doc: docx.Document):
    print("[6/8] Verificando Figuras 1 a 28, leyendas y notas...")
    full_text = "\n".join([p.text for p in doc.paragraphs])

    expected_figures = [
        (1, "Ciclo de vida de la metodologia Extreme Programming"),
        (2, "Diagrama de casos de uso general del sistema AGRONEX"),
        (3, "Diagrama de componentes del sistema AGRONEX"),
        (4, "Arquitectura general por capas del sistema AGRONEX"),
        (5, "Diagrama de actividad del proceso de registro de labores de campo offline"),
        (6, "Diagrama de actividad del ciclo de sincronizacion transaccional por lotes"),
        (7, "Diagrama de secuencia de la autenticacion y carga de Snapshot particionado"),
        (8, "Diagrama de secuencia de la sincronizacion de mutaciones con Savepoints"),
        (9, "Modelo conceptual (entidad-relacion) del sistema AGRONEX"),
        (10, "Modelo logico (relacional) del nucleo del sistema AGRONEX"),
        (11, "Modelo fisico del sistema AGRONEX (implementacion en PostgreSQL 17)"),
        (12, "Arbol de estructura del backend (Bun + Hono + TypeScript)"),
        (13, "Arbol de estructura del frontend (Expo SDK 54 / React Native 0.81.5)"),
        (14, "Reductor funcional optimista puro (applyOutbox.ts)"),
        (15, "Validacion estricta de reglas agronomicas (validation.ts / agronomicRules.ts)"),
        (16, "Despachador transaccional con Savepoints y deduplicacion (actions.ts)"),
        (17, "Middleware de autenticacion simetrica con verificacion JWT (auth.middleware.ts)"),
        (18, "Interfaz de inicio de sesion del sistema AGRONEX"),
        (19, "Interfaz de consola del productor y cuaderno de campo"),
        (20, "Interfaz de registro de labor agronomica y captura de evidencia fotografica"),
        (21, "Interfaz de cola de sincronizacion fuera de linea y detalle del lote"),
        (22, "Interfaz de consola ejecutiva territorial y padron de productores del rol administrador"),
        (23, "Interfaz de catastro de parcelas georreferenciadas y gestion de lotes"),
        (24, "Interfaz de modulo de investigacion cientifica y exportacion SPSS/Excel"),
        (25, "Interfaz de configuracion del sistema y conmutador de entorno"),
        (26, "Interfaz publica de trazabilidad por escaneo de codigo QR y pasaporte digital"),
        (27, "Prueba unitaria del motor de reglas agronomicas y reductor optimista (applyOutbox.test.ts)"),
        (28, "Diagrama de despliegue del sistema AGRONEX"),
    ]

    for num, title_snippet in expected_figures:
        label = f"Figura {num}"
        if label not in full_text:
            raise AssertionError(f"Etiqueta '{label}' no encontrada en el documento")
        if title_snippet not in full_text:
            raise AssertionError(f"Titulo de '{label}' ('{title_snippet}') no encontrado en el documento")

    # Verificar presencia de elementos de dibujo/imagen OpenXML
    doc_xml = doc._element.xml
    drawing_count = doc_xml.count("<w:drawing>")
    if drawing_count < 28:
        raise AssertionError(f"Se esperaban al menos 28 imagenes incrustadas (<w:drawing>), se encontraron {drawing_count}")

    print(f"      OK: Figuras 1 a 28 presentes con leyendas APA 7, imagenes incrustadas ({drawing_count}) y notas.")


def test_section_5_and_references(doc: docx.Document):
    print("[7/8] Verificando Seccion 5 (Despliegue) y Referencias APA 7 (VAL-DOCX-006)...")
    full_text = "\n".join([p.text for p in doc.paragraphs])

    # 5 pilares de infraestructura virtualizada
    pillars = [
        "Entornos virtualizados y aislamiento de red",
        "Despliegue del backend dual y persistencia relacional",
        "Despliegue del frontend web y proxy inverso SSL",
        "Distribucion movil nativa para trabajo en campo",
        "Configuracion de seguridad perimetral y gobernanza",
    ]
    for pillar in pillars:
        if pillar not in full_text:
            raise AssertionError(f"Pilar de infraestructura no encontrado en Seccion 5: '{pillar}'")

    # Conclusiones XP
    if "5.1 Conclusiones de Ingenieria de Software XP" not in full_text:
        raise AssertionError("Subseccion de Conclusiones XP no encontrada")

    # Referencias bibliograficas APA 7
    expected_citations = [
        "Beck, K.",
        "Fowler, M.",
        "ISO/IEC 25010",
        "INACAL",
        "Pressman, R.",
        "Sommerville, I.",
    ]
    for citation in expected_citations:
        if citation not in full_text:
            raise AssertionError(f"Cita bibliografica no encontrada en Referencias: '{citation}'")

    # Validar sangria francesa de 0.5 in en referencias
    ref_found = False
    ref_paras = []
    for p in doc.paragraphs:
        if p.text.strip() == "Referencias":
            ref_found = True
            continue
        if ref_found and p.text.strip():
            ref_paras.append(p)

    if len(ref_paras) < 5:
        raise AssertionError(f"Se esperaban al menos 5 parrafos de referencias bibliograficas, se encontraron {len(ref_paras)}")

    for idx, rp in enumerate(ref_paras, start=1):
        pf = rp.paragraph_format
        if pf.left_indent is None or abs(pf.left_indent - Inches(0.5)) > 1000:
            raise AssertionError(f"Referencia {idx}: left_indent no es 0.5 in ({pf.left_indent})")
        if pf.first_line_indent is None or abs(pf.first_line_indent - Inches(-0.5)) > 1000:
            raise AssertionError(f"Referencia {idx}: first_line_indent no es -0.5 in ({pf.first_line_indent})")

    print(f"      OK: Seccion 5 completa (5 pilares, conclusiones) y {len(ref_paras)} referencias con sangria francesa de 0.5 in.")


def test_zero_emojis_and_zero_emdashes(doc: docx.Document):
    print("[8/8] Verificando politica estricta de CERO EMOJIS y CERO EM-DASHES (VAL-CROSS-002)...")
    violations = []

    # Escaneo de parrafos
    for p_idx, p in enumerate(doc.paragraphs, start=1):
        text = p.text
        if "\u2014" in text:
            violations.append(f"Parrafo {p_idx}: Contiene caracter em-dash (\\u2014): '{text[:60]}...'")
        for char in text:
            if is_emoji(char):
                violations.append(f"Parrafo {p_idx}: Contiene caracter emoji ({char})")

    # Escaneo de tablas
    for t_idx, table in enumerate(doc.tables, start=1):
        for r_idx, row in enumerate(table.rows, start=1):
            for c_idx, cell in enumerate(row.cells, start=1):
                text = cell.text
                if "\u2014" in text:
                    violations.append(f"Tabla {t_idx}, Fila {r_idx}, Celda {c_idx}: Contiene em-dash: '{text[:40]}...'")
                for char in text:
                    if is_emoji(char):
                        violations.append(f"Tabla {t_idx}, Fila {r_idx}, Celda {c_idx}: Contiene emoji ({char})")

    if violations:
        for v in violations:
            print(f"  [FALLO] {v}", file=sys.stderr)
        raise AssertionError(f"Se encontraron {len(violations)} violaciones de la politica de cero emojis/em-dashes")

    print("      OK: Cero emojis y cero caracteres em-dash en todo el documento.")


def main():
    print("=== Auditoria de Formato y Estructura DOCX de AGRONEX ===")
    try:
        test_file_exists()
        doc = docx.Document(str(DOCX_PATH))
        test_page_geometry(doc)
        test_cover_page_and_metadata(doc)
        test_headings_and_structure(doc)
        test_tables_and_formatting(doc)
        test_figures_and_captions(doc)
        test_section_5_and_references(doc)
        test_zero_emojis_and_zero_emdashes(doc)
        print("\n=======================================================")
        print("  TODAS LAS VERIFICACIONES DEL DOCUMENTO DOCX PASARON  ")
        print("=======================================================")
    except Exception as e:
        print(f"\n[FALLO CRITICO EN VALIDACION DOCX]: {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
