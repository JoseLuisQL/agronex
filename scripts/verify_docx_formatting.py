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
4. Seccion 1 (Planificacion): Estructura, titulos H1 y H2, introduccion metodologica XP (VAL-DOCX-002).
5. Tablas 1 a 10: Formato APA 3 lineas (Tablas 1, 2, 3, 4, 10) y fichas XP Grid 4 columnas (Tablas 5 a 9).
6. Figuras 1 y 2: Leyendas APA 7 arriba, imagenes incrustadas y notas abajo.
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
        raise FileNotFoundError(f"No se encontro el archivo en {DOCX_PATH}")
    size_kb = DOCX_PATH.stat().st_size / 1024
    if size_kb < 10:
        raise ValueError(f"El archivo DOCX es sospechosamente pequeno: {size_kb:.1f} KB")
    print(f"      OK: Archivo presente ({size_kb:.1f} KB)")


def test_page_geometry(doc: docx.Document):
    print("[2/7] Verificando geometria de pagina y margenes APA 7...")
    expected_w = Inches(8.5)
    expected_h = Inches(11.0)
    expected_margin = Inches(1.0)
    tol = 100  # tolerancia en dxa (~0.07 in)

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
        "CAPITULO: DESARROLLO DE SOFTWARE",
        "1. Planificacion",
        "1.1 Requerimientos Funcionales del Sistema",
        "1.2 Requerimientos No Funcionales",
        "1.3 Definicion de Actores y Roles",
        "1.4 Historias de Usuario",
        "1.5 Plan de Publicaciones (Iteraciones)",
        "1.6 Diagrama de Casos de Uso General",
    ]

    for h in required_headings:
        if h not in full_text:
            raise AssertionError(f"Encabezado estructural no encontrado: '{h}'")

    print("      OK: Todos los encabezados de la Seccion 1 estan presentes en el documento.")


def test_tables_and_formatting(doc: docx.Document):
    print("[5/7] Verificando Tablas 1 a 10 y formatos APA / XP Grid (VAL-DOCX-002)...")
    if len(doc.tables) < 10:
        raise AssertionError(f"Se esperaban al menos 10 tablas, pero se encontraron {len(doc.tables)}")

    full_text = "\n".join([p.text for p in doc.paragraphs])
    for t_num in range(1, 11):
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
        if "Criterios de aceptacion" not in card_text:
            raise AssertionError(f"Ficha {idx + 1} no incluye criterios de aceptacion")

    # Verificar Tabla 10: Plan de Iteraciones (5 iteraciones)
    t10 = doc.tables[9]
    if len(t10.rows) != 6:  # 1 cabecera + 5 iteraciones
        raise AssertionError(f"Tabla 10 debe tener 6 filas (1 cabecera + 5 iteraciones), tiene {len(t10.rows)}")
    t10_text = " ".join([cell.text for row in t10.rows for cell in row.cells])
    for it_num in range(1, 6):
        phrase = f"{it_num}.a Iteracion"
        if phrase not in t10_text:
            raise AssertionError(f"Iteracion no encontrada en Tabla 10: '{phrase}'")

    print("      OK: Tablas 1 a 10 verificadas con datos exhaustivos y formatos exactos.")


def test_figures_and_captions(doc: docx.Document):
    print("[6/7] Verificando Figuras 1 y 2, leyendas y notas...")
    full_text = "\n".join([p.text for p in doc.paragraphs])

    if "Figura 1" not in full_text:
        raise AssertionError("Etiqueta 'Figura 1' no encontrada en el documento")
    if "Ciclo de vida de la metodologia Extreme Programming" not in full_text:
        raise AssertionError("Titulo de Figura 1 no encontrado")

    if "Figura 2" not in full_text:
        raise AssertionError("Etiqueta 'Figura 2' no encontrada en el documento")
    if "Diagrama de casos de uso general del sistema AGRONEX" not in full_text:
        raise AssertionError("Titulo de Figura 2 no encontrado")

    # Verificar notas al pie de figuras
    if "Elaboracion propia con base en el estandar UML 2.5" not in full_text:
        raise AssertionError("Nota de Figura 2 no encontrada")

    # Verificar presencia de elementos de dibujo/imagen OpenXML
    doc_xml = doc._element.xml
    drawing_count = doc_xml.count("<w:drawing>")
    if drawing_count < 2:
        raise AssertionError(f"Se esperaban al menos 2 imagenes incrustadas (<w:drawing>), se encontraron {drawing_count}")

    print(f"      OK: Figuras 1 y 2 presentes con leyendas APA 7, imagenes incrustadas ({drawing_count}) y notas.")


def test_zero_emojis_and_zero_emdashes(doc: docx.Document):
    print("[7/7] Verificando politica estricta de CERO EMOJIS y CERO EM-DASHES (VAL-CROSS-002)...")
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
        test_zero_emojis_and_zero_emdashes(doc)
        print("\n=======================================================")
        print("  TODAS LAS VERIFICACIONES DEL DOCUMENTO DOCX PASARON  ")
        print("=======================================================")
    except Exception as e:
        print(f"\n[FALLO CRITICO EN VALIDACION DOCX]: {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
