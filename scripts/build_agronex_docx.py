#!/usr/bin/env python3
"""
scripts/build_agronex_docx.py
=============================
Ensamblador OpenXML en Python para construir la documentacion oficial de
Ingenieria de Software del sistema AGRONEX bajo la metodologia Extreme
Programming (XP) y normas editoriales APA 7ma Edicion.

Artefacto de salida:
  C:\\Proyectos\\agronex\\AGRONEX_Desarrollo_Software_XP.docx

Homologado con las pautas de presentacion de tesis de la
Universidad Nacional Jose Maria Arguedas (UNAJMA).
"""

import sys
import os
from pathlib import Path
from typing import List, Tuple, Dict, Any, Optional

import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.enum.section import WD_SECTION_START
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

# Rutas canonicas
PROJECT_ROOT = Path(r"C:\Proyectos\agronex")
FIGURES_DIR = PROJECT_ROOT / "docs" / "figures"
OUTPUT_DOCX_PATH = PROJECT_ROOT / "AGRONEX_Desarrollo_Software_XP.docx"
SCRIPTS_DIR = Path(__file__).resolve().parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from section_2_design import build_section_2_design
from section_3_coding import build_section_3_coding
from section_4_5_references import (
    build_section_4_testing,
    build_section_5_deployment,
    build_references_section,
)

# Paleta editorial institucional APA / UNAJMA
COLOR_NAVY_INSTITUTIONAL = RGBColor(31, 58, 95)   # #1F3A5F - Titulos principales y H1
COLOR_STEEL_BLUE = RGBColor(46, 108, 181)        # #2E6CB5 - Subtitulos H2
COLOR_CHARCOAL_GREY = RGBColor(64, 64, 64)       # #404040 - Subtitulos H3 y enfasis
COLOR_TEXT_BLACK = RGBColor(0, 0, 0)             # #000000 - Texto de lectura y tablas


# ============================================================================
# Helpers OpenXML de formato y estilo
# ============================================================================

def format_run(
    run,
    font_name: str = "Times New Roman",
    size_pt: float = 12.0,
    bold: bool = False,
    italic: bool = False,
    color_rgb: RGBColor = COLOR_TEXT_BLACK,
):
    """Aplica formato de fuente, tamano, peso y color a un fragmento de texto (Run)."""
    run.font.name = font_name
    run.font.size = Pt(size_pt)
    run.bold = bold
    run.italic = italic
    run.font.color.rgb = color_rgb


def set_cell_borders(cell, top=None, bottom=None, left=None, right=None):
    """Establece bordes XML especificos para una celda de tabla."""
    tcPr = cell._tc.get_or_add_tcPr()
    tcBorders = tcPr.first_child_found_in("w:tcBorders")
    if tcBorders is None:
        tcBorders = OxmlElement("w:tcBorders")
        tcPr.append(tcBorders)

    borders = {"top": top, "bottom": bottom, "left": left, "right": right}
    for edge, spec in borders.items():
        if spec is None:
            continue
        edge_el = tcBorders.find(qn(f"w:{edge}"))
        if edge_el is None:
            edge_el = OxmlElement(f"w:{edge}")
            tcBorders.append(edge_el)
        edge_el.set(qn("w:val"), spec.get("val", "single"))
        edge_el.set(qn("w:sz"), str(spec.get("sz", 4)))
        edge_el.set(qn("w:space"), "0")
        edge_el.set(qn("w:color"), spec.get("color", "000000"))


def set_cell_margins(cell, top: int = 50, bottom: int = 50, left: int = 100, right: int = 100):
    """Establece margenes interiores (padding) en dxa para una celda de tabla."""
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = tcPr.first_child_found_in("w:tcMar")
    if tcMar is None:
        tcMar = OxmlElement("w:tcMar")
        tcPr.append(tcMar)
    for m_name, val in [("top", top), ("bottom", bottom), ("left", left), ("right", right)]:
        node = tcMar.find(qn(f"w:{m_name}"))
        if node is None:
            node = OxmlElement(f"w:{m_name}")
            tcMar.append(node)
        node.set(qn("w:w"), str(val))
        node.set(qn("w:type"), "dxa")


def clear_table_borders(table):
    """Elimina bordes por defecto a nivel de tabla OpenXML."""
    tblPr = table._tbl.tblPr
    tblBorders = tblPr.first_child_found_in("w:tblBorders")
    if tblBorders is None:
        tblBorders = OxmlElement("w:tblBorders")
        tblPr.append(tblBorders)
    for b_name in ["top", "left", "bottom", "right", "insideH", "insideV"]:
        b = tblBorders.find(qn(f"w:{b_name}"))
        if b is None:
            b = OxmlElement(f"w:{b_name}")
            tblBorders.append(b)
        b.set(qn("w:val"), "none")
        b.set(qn("w:sz"), "0")
        b.set(qn("w:space"), "0")
        b.set(qn("w:color"), "auto")


def make_row_header(row):
    """Configura la fila para repetirse como cabecera en saltos de pagina y evitar division interna."""
    trPr = row._tr.get_or_add_trPr()
    tblHeader = OxmlElement("w:tblHeader")
    trPr.append(tblHeader)
    cantSplit = OxmlElement("w:cantSplit")
    trPr.append(cantSplit)


def make_row_cant_split(row):
    """Evita que una fila de datos se corte arbitrariamente entre dos paginas."""
    trPr = row._tr.get_or_add_trPr()
    cantSplit = OxmlElement("w:cantSplit")
    trPr.append(cantSplit)


def add_page_number_to_section(section):
    """Inserta el campo dinamico de numeracion de pagina en el pie de pagina."""
    footer = section.footer
    p = footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(0)

    # Evitar duplicar el campo PAGE si la seccion comparte pie de pagina
    for child in list(p._p):
        if child.tag.endswith("fldSimple") and child.get(qn("w:instr")) == "PAGE":
            return

    fldSimple = OxmlElement("w:fldSimple")
    fldSimple.set(qn("w:instr"), "PAGE")
    r = OxmlElement("w:r")
    rPr = OxmlElement("w:rPr")
    rFonts = OxmlElement("w:rFonts")
    rFonts.set(qn("w:ascii"), "Times New Roman")
    rFonts.set(qn("w:hAnsi"), "Times New Roman")
    rPr.append(rFonts)
    sz = OxmlElement("w:sz")
    sz.set(qn("w:val"), "24")  # 12 pt
    rPr.append(sz)
    r.append(rPr)
    fldSimple.append(r)
    p._p.append(fldSimple)


# ============================================================================
# Helpers de redaccion y tipografia APA 7
# ============================================================================

def add_apa_paragraph(doc, text: str, space_before: float = 0, space_after: float = 0) -> Any:
    """Anade un parrafo en estilo APA 7: doble interlineado y sangria de primera linea de 0.5 in."""
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.first_line_indent = Inches(0.5)
    p.paragraph_format.line_spacing = 2.0
    p.paragraph_format.space_before = Pt(space_before)
    p.paragraph_format.space_after = Pt(space_after)
    r = p.add_run(text)
    format_run(r, font_name="Times New Roman", size_pt=12.0)
    return p


def add_h1(doc, text: str, space_before: float = 12, space_after: float = 6) -> Any:
    """Anade un encabezado de Nivel 1 (H1) en Times New Roman Bold 13 pt, azul institucional."""
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.first_line_indent = Inches(0)
    p.paragraph_format.space_before = Pt(space_before)
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.keep_with_next = True
    r = p.add_run(text)
    format_run(r, font_name="Times New Roman", size_pt=13.0, bold=True, color_rgb=COLOR_NAVY_INSTITUTIONAL)
    return p


def add_h2(doc, text: str, space_before: float = 10, space_after: float = 4) -> Any:
    """Anade un encabezado de Nivel 2 (H2) en Times New Roman Bold 12 pt, azul acero."""
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.first_line_indent = Inches(0)
    p.paragraph_format.space_before = Pt(space_before)
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.keep_with_next = True
    r = p.add_run(text)
    format_run(r, font_name="Times New Roman", size_pt=12.0, bold=True, color_rgb=COLOR_STEEL_BLUE)
    return p


def add_h3(doc, text: str, space_before: float = 8, space_after: float = 3) -> Any:
    """Anade un encabezado de Nivel 3 (H3) en Times New Roman Bold Italic 12 pt, gris carbon."""
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.first_line_indent = Inches(0)
    p.paragraph_format.space_before = Pt(space_before)
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.keep_with_next = True
    r = p.add_run(text)
    format_run(r, font_name="Times New Roman", size_pt=12.0, bold=True, italic=True, color_rgb=COLOR_CHARCOAL_GREY)
    return p


def add_table_label_and_title(doc, label_text: str, title_text: str):
    """Anade la etiqueta de tabla (Negrita) y el titulo descriptivo (Cursiva) segun APA 7."""
    p_label = doc.add_paragraph()
    p_label.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p_label.paragraph_format.first_line_indent = Inches(0)
    p_label.paragraph_format.space_before = Pt(6)
    p_label.paragraph_format.space_after = Pt(0)
    p_label.paragraph_format.keep_with_next = True
    r_label = p_label.add_run(label_text)
    format_run(r_label, font_name="Times New Roman", size_pt=12.0, bold=True)

    p_title = doc.add_paragraph()
    p_title.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p_title.paragraph_format.first_line_indent = Inches(0)
    p_title.paragraph_format.space_before = Pt(0)
    p_title.paragraph_format.space_after = Pt(4)
    p_title.paragraph_format.keep_with_next = True
    r_title = p_title.add_run(title_text)
    format_run(r_title, font_name="Times New Roman", size_pt=12.0, italic=True)


def add_table_note(doc, note_body: str):
    """Anade la nota al pie de tabla: 'Nota.' en cursiva seguida del texto en regular."""
    p_note = doc.add_paragraph()
    p_note.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p_note.paragraph_format.first_line_indent = Inches(0)
    p_note.paragraph_format.space_before = Pt(2)
    p_note.paragraph_format.space_after = Pt(6)
    r_lbl = p_note.add_run("Nota. ")
    format_run(r_lbl, font_name="Times New Roman", size_pt=10.5, italic=True)
    r_txt = p_note.add_run(note_body)
    format_run(r_txt, font_name="Times New Roman", size_pt=10.5)


def add_figure_label_and_title(doc, label_text: str, title_text: str):
    """Anade la etiqueta de figura (Negrita) y el titulo descriptivo (Cursiva) segun APA 7."""
    p_label = doc.add_paragraph()
    p_label.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p_label.paragraph_format.first_line_indent = Inches(0)
    p_label.paragraph_format.space_before = Pt(6)
    p_label.paragraph_format.space_after = Pt(0)
    p_label.paragraph_format.keep_with_next = True
    r_label = p_label.add_run(label_text)
    format_run(r_label, font_name="Times New Roman", size_pt=12.0, bold=True)

    p_title = doc.add_paragraph()
    p_title.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p_title.paragraph_format.first_line_indent = Inches(0)
    p_title.paragraph_format.space_before = Pt(0)
    p_title.paragraph_format.space_after = Pt(3)
    p_title.paragraph_format.keep_with_next = True
    r_title = p_title.add_run(title_text)
    format_run(r_title, font_name="Times New Roman", size_pt=12.0, italic=True)


def add_figure_note(doc, note_body: str):
    """Anade la nota al pie de figura: 'Nota.' en cursiva seguida del texto en regular."""
    p_note = doc.add_paragraph()
    p_note.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p_note.paragraph_format.first_line_indent = Inches(0)
    p_note.paragraph_format.space_before = Pt(2)
    p_note.paragraph_format.space_after = Pt(6)
    r_lbl = p_note.add_run("Nota. ")
    format_run(r_lbl, font_name="Times New Roman", size_pt=10.5, italic=True)
    r_txt = p_note.add_run(note_body)
    format_run(r_txt, font_name="Times New Roman", size_pt=10.5)


# ============================================================================
# Creadores de Tablas Formales
# ============================================================================

def create_apa_3line_table(
    doc,
    headers: List[str],
    rows_data: List[List[str]],
    col_widths: List[Any],
    alignments: Optional[List[WD_ALIGN_PARAGRAPH]] = None,
):
    """
    Construye una tabla bajo el estandar formal APA 7 de tres lineas:
    - Borde superior: 1.0 pt
    - Borde bajo cabecera: 0.75 pt
    - Borde inferior: 1.0 pt
    - Cero bordes verticales y cero sombreado.
    """
    num_rows = len(rows_data) + 1
    num_cols = len(headers)
    table = doc.add_table(rows=num_rows, cols=num_cols)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    clear_table_borders(table)

    border_none = {"val": "none", "sz": 0, "color": "FFFFFF"}
    border_thick = {"val": "single", "sz": 8, "color": "000000"}    # 1.0 pt
    border_medium = {"val": "single", "sz": 6, "color": "000000"}   # 0.75 pt

    if alignments is None:
        alignments = [WD_ALIGN_PARAGRAPH.LEFT] * num_cols

    # Fila de cabecera (Fila 0)
    header_row = table.rows[0]
    make_row_header(header_row)
    for c_idx, h_text in enumerate(headers):
        cell = header_row.cells[c_idx]
        cell.width = col_widths[c_idx]
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        set_cell_margins(cell, top=45, bottom=45, left=90, right=90)
        set_cell_borders(
            cell,
            top=border_thick,
            bottom=border_medium,
            left=border_none,
            right=border_none,
        )
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(0)
        p.paragraph_format.line_spacing = 1.0
        r = p.add_run(h_text)
        format_run(r, font_name="Times New Roman", size_pt=11.0, bold=True)

    # Filas de datos
    for r_idx, row_values in enumerate(rows_data, start=1):
        row = table.rows[r_idx]
        make_row_cant_split(row)
        is_last = (r_idx == len(rows_data))
        for c_idx, val in enumerate(row_values):
            cell = row.cells[c_idx]
            cell.width = col_widths[c_idx]
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            set_cell_margins(cell, top=35, bottom=35, left=90, right=90)
            set_cell_borders(
                cell,
                top=border_none,
                bottom=border_thick if is_last else border_none,
                left=border_none,
                right=border_none,
            )
            p = cell.paragraphs[0]
            p.alignment = alignments[c_idx]
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = 1.0
            r = p.add_run(val)
            format_run(r, font_name="Times New Roman", size_pt=10.5)

    return table


def create_xp_card_table(
    doc,
    hu_id: str,
    hu_title: str,
    user_role: str,
    priority: str,
    estimated_points: str,
    iteration: str,
    description: str,
    acceptance_criteria: List[str],
):
    """
    Construye una ficha de historia de usuario formal en cuadricula XP Grid:
    - 4 columnas iguales de 1.625 pulgadas (total 6.5 in).
    - Bordes perimetrales e interiores de 0.5 pt solidos (#000000).
    - Celdas combinadas para titulo, descripcion y criterios de aceptacion.
    """
    table = doc.add_table(rows=5, cols=4)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    clear_table_borders(table)

    col_w = Inches(1.625)
    border_box = {"val": "single", "sz": 4, "color": "000000"}  # 0.5 pt

    for row in table.rows:
        make_row_cant_split(row)
        for cell in row.cells:
            cell.width = col_w
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            set_cell_margins(cell, top=35, bottom=35, left=80, right=80)
            set_cell_borders(cell, top=border_box, bottom=border_box, left=border_box, right=border_box)

    # Combinaciones de celdas
    # Fila 0: Col 1 combinada con Col 2 y 3
    table.cell(0, 1).merge(table.cell(0, 3))
    # Fila 3: Todas las columnas combinadas
    table.cell(3, 0).merge(table.cell(3, 3))
    # Fila 4: Todas las columnas combinadas
    table.cell(4, 0).merge(table.cell(4, 3))

    def write_cell(r_i: int, c_i: int, bold_prefix: str, regular_text: str = "", align=WD_ALIGN_PARAGRAPH.LEFT):
        cell = table.cell(r_i, c_i)
        p = cell.paragraphs[0]
        p.alignment = align
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(0)
        p.paragraph_format.line_spacing = 1.05
        if bold_prefix:
            rb = p.add_run(bold_prefix)
            format_run(rb, font_name="Times New Roman", size_pt=10.5, bold=True)
        if regular_text:
            rr = p.add_run(regular_text)
            format_run(rr, font_name="Times New Roman", size_pt=10.5, bold=False)

    # Fila 0: Identificador y Titulo
    write_cell(0, 0, hu_id, align=WD_ALIGN_PARAGRAPH.CENTER)
    write_cell(0, 1, hu_title)

    # Fila 1: Rol y Prioridad
    write_cell(1, 0, "Usuario:")
    write_cell(1, 1, "", user_role)
    write_cell(1, 2, "Prioridad:")
    write_cell(1, 3, "", priority)

    # Fila 2: Puntos e Iteracion
    write_cell(2, 0, "Puntos estimados:")
    write_cell(2, 1, "", estimated_points)
    write_cell(2, 2, "Iteracion:")
    write_cell(2, 3, "", iteration)

    # Fila 3: Descripcion de usuario
    write_cell(3, 0, "Descripcion: ", description)

    # Fila 4: Criterios de aceptacion
    p_crit = table.cell(4, 0).paragraphs[0]
    p_crit.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p_crit.paragraph_format.space_before = Pt(0)
    p_crit.paragraph_format.space_after = Pt(0)
    p_crit.paragraph_format.line_spacing = 1.05
    rc_title = p_crit.add_run("Criterios de aceptacion:\n")
    format_run(rc_title, font_name="Times New Roman", size_pt=10.5, bold=True)

    for idx, crit in enumerate(acceptance_criteria, start=1):
        crit_run = p_crit.add_run(f"  {idx}. {crit}" + ("\n" if idx < len(acceptance_criteria) else ""))
        format_run(crit_run, font_name="Times New Roman", size_pt=10.0, bold=False)

    return table


# ============================================================================
# Modulo 0: Portada Institucional UNAJMA
# ============================================================================

def build_cover_section(doc):
    """
    Construye la portada formal institucional de la Universidad Nacional
    Jose Maria Arguedas con metadatos de tesis de Andarapa 2026.
    """
    sec_cover = doc.sections[0]
    sec_cover.page_width = Inches(8.5)
    sec_cover.page_height = Inches(11.0)
    sec_cover.top_margin = Inches(1.0)
    sec_cover.bottom_margin = Inches(1.0)
    sec_cover.left_margin = Inches(1.0)
    sec_cover.right_margin = Inches(1.0)
    add_page_number_to_section(sec_cover)

    # Universidad
    p_uni = doc.add_paragraph()
    p_uni.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_uni.paragraph_format.space_before = Pt(12)
    p_uni.paragraph_format.space_after = Pt(8)
    r_uni = p_uni.add_run("UNIVERSIDAD NACIONAL JOSE MARIA ARGUEDAS")
    format_run(r_uni, font_name="Times New Roman", size_pt=14.0, bold=True, color_rgb=COLOR_NAVY_INSTITUTIONAL)

    # Facultad
    p_fac = doc.add_paragraph()
    p_fac.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_fac.paragraph_format.space_before = Pt(0)
    p_fac.paragraph_format.space_after = Pt(4)
    r_fac = p_fac.add_run("Facultad de Ingenieria")
    format_run(r_fac, font_name="Times New Roman", size_pt=12.0, bold=True)

    # Escuela Profesional
    p_esc = doc.add_paragraph()
    p_esc.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_esc.paragraph_format.space_before = Pt(0)
    p_esc.paragraph_format.space_after = Pt(38)
    r_esc = p_esc.add_run("Escuela Profesional de Ingenieria de Sistemas")
    format_run(r_esc, font_name="Times New Roman", size_pt=12.0, bold=True)

    # Titulo del Capitulo
    p_cap = doc.add_paragraph()
    p_cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_cap.paragraph_format.space_before = Pt(0)
    p_cap.paragraph_format.space_after = Pt(36)
    p_cap.paragraph_format.line_spacing = 1.15
    r_cap = p_cap.add_run(
        "CAPITULO: DESARROLLO DE SOFTWARE DEL SISTEMA MULTIPLATAFORMA "
        "AGRONEX CON LA METODOLOGIA EXTREME PROGRAMMING (XP)"
    )
    format_run(r_cap, font_name="Times New Roman", size_pt=15.0, bold=True, color_rgb=COLOR_NAVY_INSTITUTIONAL)

    # Vinculacion con la Tesis
    p_vinc = doc.add_paragraph()
    p_vinc.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_vinc.paragraph_format.space_before = Pt(0)
    p_vinc.paragraph_format.space_after = Pt(6)
    r_vinc = p_vinc.add_run("Documento de ingenieria de software del aplicativo movil y web, vinculado a la tesis:")
    format_run(r_vinc, font_name="Times New Roman", size_pt=11.0, bold=False)

    p_tesis = doc.add_paragraph()
    p_tesis.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_tesis.paragraph_format.space_before = Pt(0)
    p_tesis.paragraph_format.space_after = Pt(44)
    p_tesis.paragraph_format.line_spacing = 1.15
    r_tesis = p_tesis.add_run(
        "«Impacto del sistema multiplataforma AGRONEX en la trazabilidad y gestion "
        "agricola del palto Hass en los productores del distrito de Andarapa, 2026»"
    )
    format_run(r_tesis, font_name="Times New Roman", size_pt=11.5, bold=True, color_rgb=COLOR_CHARCOAL_GREY)

    # Autor
    p_aut_lbl = doc.add_paragraph()
    p_aut_lbl.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_aut_lbl.paragraph_format.space_before = Pt(0)
    p_aut_lbl.paragraph_format.space_after = Pt(2)
    r_aut_lbl = p_aut_lbl.add_run("Autor:")
    format_run(r_aut_lbl, font_name="Times New Roman", size_pt=11.0, bold=True)

    p_aut = doc.add_paragraph()
    p_aut.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_aut.paragraph_format.space_before = Pt(0)
    p_aut.paragraph_format.space_after = Pt(16)
    r_aut = p_aut.add_run("Bach. Quispe Leon Luis Alberto")
    format_run(r_aut, font_name="Times New Roman", size_pt=12.0, bold=False)

    # Asesor
    p_ases_lbl = doc.add_paragraph()
    p_ases_lbl.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_ases_lbl.paragraph_format.space_before = Pt(0)
    p_ases_lbl.paragraph_format.space_after = Pt(2)
    r_ases_lbl = p_ases_lbl.add_run("Asesor:")
    format_run(r_ases_lbl, font_name="Times New Roman", size_pt=11.0, bold=True)

    p_ases = doc.add_paragraph()
    p_ases.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_ases.paragraph_format.space_before = Pt(0)
    p_ases.paragraph_format.space_after = Pt(46)
    r_ases = p_ases.add_run("Dr. Enrique Edgardo Condor Tinoco")
    format_run(r_ases, font_name="Times New Roman", size_pt=12.0, bold=False)

    # Lugar y Ano
    p_lug = doc.add_paragraph()
    p_lug.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_lug.paragraph_format.space_before = Pt(0)
    p_lug.paragraph_format.space_after = Pt(4)
    r_lug = p_lug.add_run("Andahuaylas, Apurimac, Peru")
    format_run(r_lug, font_name="Times New Roman", size_pt=12.0, bold=True)

    p_ano = doc.add_paragraph()
    p_ano.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_ano.paragraph_format.space_before = Pt(0)
    p_ano.paragraph_format.space_after = Pt(0)
    r_ano = p_ano.add_run("2026")
    format_run(r_ano, font_name="Times New Roman", size_pt=12.0, bold=True)


# ============================================================================
# Modulo 1: Introduccion Metodologica y Seccion 1 (Planificacion)
# ============================================================================

def build_intro_and_section_1(doc):
    """
    Construye el cuerpo principal iniciando con salto de seccion hacia la Pagina 2:
    - Titulo interno: CAPITULO: DESARROLLO DE SOFTWARE
    - Introduccion con justificacion XP y Figura 1
    - Seccion 1. Planificacion (Tablas 1 a 10 y Figura 2)
    """
    # Salto de seccion hacia el capitulo principal
    main_section = doc.add_section(WD_SECTION_START.NEW_PAGE)
    main_section.page_width = Inches(8.5)
    main_section.page_height = Inches(11.0)
    main_section.top_margin = Inches(1.0)
    main_section.bottom_margin = Inches(1.0)
    main_section.left_margin = Inches(1.0)
    main_section.right_margin = Inches(1.0)
    add_page_number_to_section(main_section)

    # Titulo Interno de Capitulo
    p_cap_title = doc.add_paragraph()
    p_cap_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_cap_title.paragraph_format.first_line_indent = Inches(0)
    p_cap_title.paragraph_format.space_before = Pt(0)
    p_cap_title.paragraph_format.space_after = Pt(18)
    p_cap_title.paragraph_format.keep_with_next = True
    r_ct = p_cap_title.add_run("CAPITULO: DESARROLLO DE SOFTWARE")
    format_run(r_ct, font_name="Times New Roman", size_pt=14.0, bold=True, color_rgb=COLOR_NAVY_INSTITUTIONAL)

    # Parrafos Introductorios
    add_apa_paragraph(
        doc,
        "El presente capitulo describe la ingenieria de desarrollo de software del sistema "
        "multiplataforma AGRONEX, concebido para transformar integralmente la trazabilidad "
        "y gestion agronomica del cultivo de palto Hass (Persea americana Mill.) en el distrito "
        "de Andarapa, provincia de Andahuaylas, departamento de Apurimac. Las condiciones operativas "
        "del entorno rural andino, caracterizadas por pendientes georreferenciadas entre los 2,000 "
        "y 3,800 m s.n.m. y cobertura de red celular inexistente o intermitente en las parcelas, "
        "demandaron una metodologia agil con alta capacidad de adaptacion, ciclos iterativos cortos "
        "y comunicacion continua con los productores. Por ello, se selecciono la metodologia "
        "Extreme Programming (XP) (Beck & Andres, 2004), la cual prioriza el diseno simple, la "
        "programacion orientada a pruebas tecnicas y la entrega regular de software funcional."
    )

    add_apa_paragraph(
        doc,
        "La metodologia Extreme Programming se ejecuto de manera estructurada a traves de cinco "
        "fases secuenciales e iterativas: planificacion, diseno, codificacion, pruebas y despliegue. "
        "El proceso integro de forma transversal el patron arquitectonico Offline-First Radical, "
        "soportado por el reductor inmutable applyOutbox y un canal transaccional atomico con puntos "
        "de restauracion (Savepoints) en PostgreSQL 17. En la Figura 1 se representa el ciclo de "
        "vida metodologico adaptado a las dinamicas del cultivo de palto Hass, resaltando el bucle "
        "inferior de retroalimentacion permanente derivado de las pruebas directas con los agricultores."
    )

    # FIGURA 1
    fig1_path = FIGURES_DIR / "figura_01.png"
    if fig1_path.exists():
        add_figure_label_and_title(
            doc,
            "Figura 1",
            "Ciclo de vida de la metodologia Extreme Programming (XP) adaptado a AGRONEX",
        )
        p_img1 = doc.add_paragraph()
        p_img1.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_img1.paragraph_format.first_line_indent = Inches(0)
        p_img1.paragraph_format.space_before = Pt(4)
        p_img1.paragraph_format.space_after = Pt(4)
        p_img1.paragraph_format.keep_with_next = True
        r_img1 = p_img1.add_run()
        r_img1.add_picture(str(fig1_path), width=Inches(6.2))
        add_figure_note(
            doc,
            "Elaboracion propia adaptada de los principios de Extreme Programming (Beck & Andres, 2004) "
            "y contextualizada a la realidad productiva de palto Hass en Andarapa. El bucle inferior ilustra "
            "la retroalimentacion continua en sprints quincenales de desarrollo.",
        )

    # ========================================================================
    # 1. PLANIFICACION (FASE 1 XP)
    # ========================================================================
    add_h1(doc, "1. Planificacion")

    add_apa_paragraph(
        doc,
        "La fase de planificacion en Extreme Programming engloba la exploracion de necesidades del "
        "dominio agropecuario, la delimitacion del alcance del sistema y la definicion del plan de "
        "publicaciones e iteraciones. En el distrito de Andarapa, los agricultores familiares "
        "enfrentaban graves limitaciones en el registro fisico en cuadernos de papel, inconsistencias "
        "en las fechas de aplicacion de insumos y dificultades criticas para certificar el porcentaje "
        "de materia seca requerido para la exportacion (mayor o igual al 21.5% segun la norma tecnica "
        "peruana NTP 011.018). Mediante reuniones participativas con la muestra cuasiexperimental de "
        "productores (N=14) de las comunidades de Huancas, Chuspi e Illahuasi, se consolidaron los "
        "requerimientos funcionales, requerimientos no funcionales bajo el estandar ISO/IEC 25010, "
        "la estructura de roles y permisos, las historias de usuario y el plan de cinco iteraciones."
    )

    # 1.1 Requerimientos Funcionales
    add_h2(doc, "1.1 Requerimientos Funcionales del Sistema")

    add_apa_paragraph(
        doc,
        "Los requerimientos funcionales especifican las acciones y comportamientos concretos que el "
        "sistema multiplataforma AGRONEX ejecuta para satisfacer los objetivos de gestion y trazabilidad "
        "agricola. Se formularon 16 requerimientos funcionales (RF-001 a RF-016) organizados en modulos "
        "de autenticacion, catastro de parcelas y lotes, registro offline de las siete labores culturales "
        "(riego, fertilizacion, poda, sanidad, cosecha, postcosecha y aplicacion de insumos), captura "
        "de evidencias fotograficas, sincronizacion por lotes, consulta publica por codigo QR e "
        "investigacion cientifica. En la Tabla 1 se presenta la matriz completa de requerimientos funcionales."
    )

    # TABLA 1
    add_table_label_and_title(doc, "Tabla 1", "Requerimientos funcionales del sistema AGRONEX")
    t1_headers = ["ID", "Nombre del requerimiento", "Descripcion del requerimiento", "Modulo asociado"]
    t1_widths = [Inches(0.85), Inches(1.70), Inches(2.75), Inches(1.20)]
    t1_aligns = [WD_ALIGN_PARAGRAPH.CENTER, WD_ALIGN_PARAGRAPH.LEFT, WD_ALIGN_PARAGRAPH.LEFT, WD_ALIGN_PARAGRAPH.CENTER]
    t1_data = [
        [
            "RF-001",
            "Iniciar sesion y autenticacion segura",
            "El sistema debe autenticar a productores y administradores mediante credenciales validadas con bcrypt (costo >= 10) y emitir tokens JWT simetricos con particionado local por DNI.",
            "Autenticacion",
        ],
        [
            "RF-002",
            "Gestion del padron de productores",
            "El sistema debe permitir al administrador registrar, listar, editar y auditar los datos filiales de los productores agropecuarios de la muestra experimental en Andarapa.",
            "Productores",
        ],
        [
            "RF-003",
            "Catastro y georreferenciacion de parcelas",
            "El sistema debe registrar parcelas con coordenadas geograficas y altitud obligatoriamente validada en el rango de 2,000 a 3,800 m s.n.m. bajo la regla RN-04.",
            "Catastro",
        ],
        [
            "RF-004",
            "Asignacion de lotes y codigos inmutables",
            "El sistema debe crear lotes de palto Hass asignando un codigo correlativo inmutable y un token criptografico UUID v4 permanente para trazabilidad fisica (RN-01).",
            "Lotes y QR",
        ],
        [
            "RF-005",
            "Registro de labor de riego tecnificado",
            "El sistema debe registrar labores de riego indicando metodo (goteo, aspersion, gravedad), volumen hidrico aplicado y duracion en horas de la jornada.",
            "Labores Campo",
        ],
        [
            "RF-006",
            "Registro de labor de fertilizacion y nutricion",
            "El sistema debe registrar aplicaciones de macro y micronutrientes con dosis, formulacion N-P-K, unidad de medida y metodo de incorporacion al suelo o follaje.",
            "Labores Campo",
        ],
        [
            "RF-007",
            "Registro de poda y manejo cultural",
            "El sistema debe registrar podas sanitarias, de formacion o produccion, aclareo de ramas y deshierbe manual con fecha y operario responsable.",
            "Labores Campo",
        ],
        [
            "RF-008",
            "Registro de control fitosanitario y plagas",
            "El sistema debe registrar tratamientos contra plagas y enfermedades del palto, producto comercial, dosis, periodo de carencia e ingrediente activo.",
            "Labores Campo",
        ],
        [
            "RF-009",
            "Registro de cosecha y control de materia seca",
            "El sistema debe registrar peso cosechado, destino del fruto y validar estrictamente que la materia seca sea mayor o igual al 21.5% para exportacion (RN-03).",
            "Cosecha",
        ],
        [
            "RF-010",
            "Registro de postcosecha y seleccion",
            "El sistema debe registrar el acopio, clasificacion por calibres comerciales, desinfeccion y despacho de fruta desde el centro de empaque.",
            "Labores Campo",
        ],
        [
            "RF-011",
            "Registro de aplicacion de insumos foliares",
            "El sistema debe registrar aplicaciones de bioestimulantes, enmiendas organicas y compost con volumen administrado y objetivo de la aplicacion.",
            "Labores Campo",
        ],
        [
            "RF-012",
            "Captura y persistencia de evidencias fotograficas",
            "El sistema debe permitir capturar hasta tres fotografias georreferenciadas por labor, comprimirlas localmente y asociarlas a la cola offline.",
            "Multimedia",
        ],
        [
            "RF-013",
            "Motor offline-first y sincronizacion outbox",
            "El sistema debe operar sin red con respuesta visual en 0 ms mediante el reductor applyOutbox y sincronizar en lote mediante POST /api/sync.",
            "Sincronizacion",
        ],
        [
            "RF-014",
            "Portal publico de trazabilidad por codigo QR",
            "El sistema debe permitir escanear el QR y consultar la ficha tecnica, altitud, origen y certificacion de materia seca sin requerir autenticacion.",
            "Portal Publico",
        ],
        [
            "RF-015",
            "Telemetria territorial e investigacion cientifica",
            "El sistema debe generar consolidados estadisticos, exportaciones en Excel y matrices para SPSS de evaluaciones pretest y posttest en Andarapa.",
            "Investigacion",
        ],
        [
            "RF-016",
            "Conmutacion de entorno y modo mantenimiento",
            "El sistema debe permitir alternar entre el entorno de demostracion (N=14) y produccion limpia, asi como activar modo mantenimiento con HTTP 503.",
            "Configuracion",
        ],
    ]
    create_apa_3line_table(doc, t1_headers, t1_data, t1_widths, t1_aligns)
    add_table_note(
        doc,
        "Elaboracion propia con base en el analisis de necesidades agronomicas de los productores de palto Hass de Andarapa y el estandar IEEE 830.",
    )

    # 1.2 Requerimientos No Funcionales
    add_h2(doc, "1.2 Requerimientos No Funcionales")

    add_apa_paragraph(
        doc,
        "Los requerimientos no funcionales definen los estandares de calidad, rendimiento, seguridad, "
        "portabilidad y confiabilidad técnica que gobiernan la operacion de la plataforma. Fueron "
        "categorizados conforme a la norma internacional ISO/IEC 25010 (Systems and software Quality "
        "Requirements and Evaluation - SQuaRE). En el entorno rural andino resultan criticas la "
        "eficiencia de respuesta visual instantanea, la tolerancia a desconexiones de red prolongadas "
        "y la precision estricta en el formateo visual. En la Tabla 2 se describen los ocho requerimientos "
        "no funcionales del sistema AGRONEX."
    )

    # TABLA 2
    add_table_label_and_title(doc, "Tabla 2", "Requerimientos no funcionales del sistema AGRONEX")
    t2_headers = ["ID", "Categoria ISO/IEC 25010", "Descripcion del requerimiento no funcional"]
    t2_widths = [Inches(1.00), Inches(1.80), Inches(3.70)]
    t2_aligns = [WD_ALIGN_PARAGRAPH.CENTER, WD_ALIGN_PARAGRAPH.LEFT, WD_ALIGN_PARAGRAPH.LEFT]
    t2_data = [
        [
            "RNF-001",
            "Eficiencia de desempeno (Latencia visual 0 ms)",
            "La interfaz movil debe actualizarse en 0 milisegundos ante cualquier registro en campo mediante el reductor funcional puro applyOutbox, eliminando bloqueos de interfaz por peticiones de red.",
        ],
        [
            "RNF-002",
            "Seguridad (Criptografia y RBAC simetrico)",
            "El sistema debe almacenar contrasenas con bcrypt (costo >= 10), verificar tokens JWT de manera simetrica en VPS y Cloudflare Edge, y aislar estrictamente los datos entre productores.",
        ],
        [
            "RNF-003",
            "Confiabilidad e Idempotencia transaccional",
            "El canal unificado POST /api/sync debe ejecutar transacciones atomicas con SAVEPOINTs y deduplicar acciones mediante la tabla applied_actions, tolerando reintentos sin duplicidad.",
        ],
        [
            "RNF-004",
            "Usabilidad (Andean Botanical Precision)",
            "El diseno visual debe garantizar contraste solar superior a 7:1 (WCAG AAA) para lectura bajo radiacion andina a 2,850 m s.n.m., con politica estricta de cero emojis y cero em-dashes.",
        ],
        [
            "RNF-005",
            "Portabilidad multiplataforma simetrica",
            "El cliente debe compilarse de forma identica como APK nativa para Android y como SPA web utilizando Expo SDK 54, React Native 0.81.5 y enrutamiento por archivos con Expo Router v6.",
        ],
        [
            "RNF-006",
            "Mantenibilidad y Calidad de codigo",
            "El codigo fuente debe estar tipado estrictamente en TypeScript 5.8 con validacion unificada Zod en packages/contracts y respaldado por una bateria de mas de 600 pruebas unitarias.",
        ],
        [
            "RNF-007",
            "Integridad de datos agronomicos",
            "La base de datos PostgreSQL 17 debe validar mediante restricciones CHECK la altitud (2,000 a 3,800 m s.n.m.), materia seca (>= 21.5% en cosecha exportable) y fechas no futuras (RN-02).",
        ],
        [
            "RNF-008",
            "Capacidad y Concurrencia de red",
            "La arquitectura Bun y Hono en VPS debe procesar simultaneamente lotes de hasta 100 acciones por segundo con un consumo de memoria RAM inferior a 128 MB en el proceso de ejecucion.",
        ],
    ]
    create_apa_3line_table(doc, t2_headers, t2_data, t2_widths, t2_aligns)
    add_table_note(
        doc,
        "Elaboracion propia con base en el modelo de calidad de software establecido en la norma internacional ISO/IEC 25010.",
    )

    # 1.3 Definicion de Actores y Roles
    add_h2(doc, "1.3 Definicion de Actores y Roles")

    add_apa_paragraph(
        doc,
        "La arquitectura de seguridad de AGRONEX implementa un modelo formal de Control de Acceso "
        "Basado en Roles (RBAC) que divide las facultades operativas entre tres actores: Productor "
        "Agricola, Administrador del Sistema y Consumidor o Publico General. El Productor tiene acceso "
        "restringido exclusivamente a sus parcelas y lotes asignados (aislamiento por ownProducerId), "
        "con plena facultad de captura offline de labores y fotos en campo. El Administrador cuenta con "
        "privilegios integrales para gestionar el padron de agricultores, administrar catastro, auditar "
        "labores, conmutar entornos y exportar datasets cientificos. Finalmente, el Publico accede sin "
        "credenciales al portal de trazabilidad escaneando el codigo QR impreso en el fruto. En la "
        "Tabla 3 se presenta la matriz detallada de permisos sobre las 12 operaciones criticas del sistema."
    )

    # TABLA 3
    add_table_label_and_title(doc, "Tabla 3", "Matriz de roles y permisos del sistema AGRONEX")
    t3_headers = ["Operacion o funcionalidad del sistema", "Productor", "Administrador", "Publico"]
    t3_widths = [Inches(2.75), Inches(1.25), Inches(1.25), Inches(1.25)]
    t3_aligns = [WD_ALIGN_PARAGRAPH.LEFT, WD_ALIGN_PARAGRAPH.CENTER, WD_ALIGN_PARAGRAPH.CENTER, WD_ALIGN_PARAGRAPH.CENTER]
    t3_data = [
        ["Iniciar sesion con DNI y credenciales cifradas", "Si", "Si", "No"],
        ["Consultar parcelas y lotes asignados propios", "Si", "Si (todos)", "No"],
        ["Registrar labores agronomicas en campo offline", "Si", "Si", "No"],
        ["Capturar y adjuntar evidencias fotograficas", "Si", "Si", "No"],
        ["Sincronizar cola outbox local hacia el backend", "Si", "Si", "No"],
        ["Registrar nuevos productores y parcelas en catastro", "No", "Si", "No"],
        ["Asignar codigos de lote y generar codigos QR", "No", "Si", "No"],
        ["Auditar, aprobar o rechazar evidencias de campo", "No", "Si", "No"],
        ["Consultar ficha publica de trazabilidad mediante QR", "Si", "Si", "Si"],
        ["Exportar informacion a Excel y matrices para SPSS", "No", "Si", "No"],
        ["Conmutar entorno de datos (Pruebas vs Produccion)", "No", "Si", "No"],
        ["Activar modo de mantenimiento tecnico del sistema", "No", "Si", "No"],
    ]
    create_apa_3line_table(doc, t3_headers, t3_data, t3_widths, t3_aligns)
    add_table_note(
        doc,
        "Elaboracion propia segun el modelo de control de acceso basado en roles (RBAC) implementado en la arquitectura de seguridad de AGRONEX.",
    )

    # 1.4 Historias de Usuario
    add_h2(doc, "1.4 Historias de Usuario")

    add_apa_paragraph(
        doc,
        "En la metodologia Extreme Programming, las historias de usuario constituyen la herramienta "
        "central para capturar requerimientos funcionales desde la perspectiva del cliente, estimar el "
        "esfuerzo de construccion mediante puntos de historia (Story Points) y planificar las entregas "
        "(Beck & Andres, 2004). El equipo descompuso el alcance de AGRONEX en un catalogo de 12 historias "
        "de usuario (HU-01 a HU-12), totalizando 67 puntos de historia distribuidos en cinco iteraciones. "
        "En la Tabla 4 se consolida el catalogo general de historias de usuario del sistema."
    )

    # TABLA 4
    add_table_label_and_title(doc, "Tabla 4", "Catalogo de historias de usuario del sistema AGRONEX")
    t4_headers = ["ID", "Historia de usuario", "Rol", "Prioridad", "Iteracion"]
    t4_widths = [Inches(0.85), Inches(2.75), Inches(1.05), Inches(0.95), Inches(0.90)]
    t4_aligns = [WD_ALIGN_PARAGRAPH.CENTER, WD_ALIGN_PARAGRAPH.LEFT, WD_ALIGN_PARAGRAPH.CENTER, WD_ALIGN_PARAGRAPH.CENTER, WD_ALIGN_PARAGRAPH.CENTER]
    t4_data = [
        [
            "HU-01",
            "Iniciar sesion y autenticacion segura con particionado local por DNI",
            "Todos (Auth)",
            "Alta",
            "Iteracion 1 (3 SP)",
        ],
        [
            "HU-02",
            "Consultar parcelas georreferenciadas y detalle agronomico del lote",
            "Productor",
            "Alta",
            "Iteracion 1 (5 SP)",
        ],
        [
            "HU-03",
            "Registro offline de labores agronomicas con validacion en tiempo real",
            "Productor",
            "Alta",
            "Iteracion 2 (8 SP)",
        ],
        [
            "HU-04",
            "Capturar evidencias fotograficas de labores y compresion local",
            "Productor",
            "Media",
            "Iteracion 2 (5 SP)",
        ],
        [
            "HU-05",
            "Gestion del padron territorial de productores y asignacion de fincas",
            "Administrador",
            "Alta",
            "Iteracion 2 (5 SP)",
        ],
        [
            "HU-06",
            "Catastro de parcelas con validacion altitudinal y delimitacion de lotes",
            "Administrador",
            "Alta",
            "Iteracion 3 (5 SP)",
        ],
        [
            "HU-07",
            "Sincronizacion atomica por lotes (Outbox a Snapshot) transaccional",
            "Productor",
            "Alta",
            "Iteracion 3 (8 SP)",
        ],
        [
            "HU-08",
            "Trazabilidad publica mediante codigo QR permanente y pasaporte digital",
            "Consumidor",
            "Alta",
            "Iteracion 4 (5 SP)",
        ],
        [
            "HU-09",
            "Auditoria tecnica, revision de evidencias y anulacion logica de lotes",
            "Administrador",
            "Media",
            "Iteracion 4 (5 SP)",
        ],
        [
            "HU-10",
            "Tablero ejecutivo territorial e indicadores de rendimiento agricola",
            "Administrador",
            "Media",
            "Iteracion 4 (5 SP)",
        ],
        [
            "HU-11",
            "Modulo de investigacion cuasiexperimental y exportacion a matrices SPSS",
            "Administrador",
            "Media",
            "Iteracion 5 (5 SP)",
        ],
        [
            "HU-12",
            "Auditoria, telemetria y control de entornos (Pruebas vs Produccion)",
            "Administrador",
            "Media",
            "Iteracion 5 (5 SP)",
        ],
    ]
    create_apa_3line_table(doc, t4_headers, t4_data, t4_widths, t4_aligns)
    add_table_note(
        doc,
        "Elaboracion propia segun la tecnica de historias de usuario de la metodologia Extreme Programming.",
    )

    add_apa_paragraph(
        doc,
        "A continuacion se presentan las fichas detalladas de las historias de usuario nucleares "
        "(HU-01, HU-03, HU-07, HU-08 y HU-12) maquetadas en la cuadricula estandar de Extreme Programming "
        "(XP Grid) de cuatro columnas simetricas de 1.625 pulgadas cada una. Cada tarjeta formaliza el rol, "
        "los puntos estimados, la iteracion, la declaracion de valor y los criterios de aceptacion "
        "tecnicos expresados bajo el enfoque de pruebas de comportamiento."
    )

    # TABLA 5: Ficha HU-01
    add_table_label_and_title(
        doc,
        "Tabla 5",
        "Historia de usuario HU-01: Iniciar sesion y autenticacion segura con particionado local por DNI",
    )
    create_xp_card_table(
        doc,
        hu_id="HU-01",
        hu_title="Iniciar sesion y autenticacion segura con particionado local por DNI",
        user_role="Productor / Administrador",
        priority="Alta",
        estimated_points="3 (aprox. 1 semana)",
        iteration="Iteracion 1",
        description="Como usuario del sistema (productor o administrador), quiero iniciar sesion ingresando mi numero de DNI y contrasena, para acceder a la informacion agronomica de forma segura y trabajar con almacenamiento local particionado.",
        acceptance_criteria=[
            "Dado un DNI registrado de 8 digitos y contrasena valida, el sistema verifica las credenciales mediante bcrypt (costo >= 10), emite un token JWT simetrico y carga el Snapshot en AsyncStorage bajo agro_snap_v1_{dni}.",
            "Dado un intento de acceso con credenciales incorrectas, el sistema responde con codigo HTTP 401 y muestra un mensaje accesible sin revelar si el fallo proviene del usuario o la contrasena.",
            "Cuando el usuario cierra sesion, el sistema purga el token de memoria y conserva la particion local en disco sin mezclar datos con otros usuarios del mismo dispositivo.",
            "El aplicativo mantiene la sesion operativa abierta sin solicitar credenciales cuando el terminal se encuentra sin cobertura de red celular en campo.",
        ],
    )
    add_table_note(
        doc,
        "Elaboracion propia, segun el formato de ficha de historia de usuario de Extreme Programming.",
    )

    # TABLA 6: Ficha HU-03
    add_table_label_and_title(
        doc,
        "Tabla 6",
        "Historia de usuario HU-03: Registro offline de labores agronomicas con validacion tecnica en tiempo real",
    )
    create_xp_card_table(
        doc,
        hu_id="HU-03",
        hu_title="Registro offline de labores agronomicas con validacion tecnica en tiempo real",
        user_role="Productor Agricola",
        priority="Alta",
        estimated_points="8 (aprox. 2 semanas)",
        iteration="Iteracion 2",
        description="Como productor de palto Hass, quiero registrar cualquiera de las 7 labores agronomicas directamente en campo sin conexion a internet, para mantener actualizado mi cuaderno de campo digital con respuesta visual en 0 ms.",
        acceptance_criteria=[
            "Dado que el dispositivo no tiene senal celular, cuando el productor guarda una labor, el sistema valida los campos mediante Zod y encola la mutacion en la outbox con latencia de 0 ms mediante applyOutbox.",
            "En labores de COSECHA, el sistema valida que el porcentaje de materia seca sea mayor o igual al 21.5% (RN-03) para calificar como fruto apto para exportacion.",
            "El sistema bloquea estrictamente el ingreso de fechas de labor posteriores a la fecha actual en la zona horaria America/Lima conforme a la regla RN-02.",
            "El formulario exige campos tecnicos obligatorios segun la labor (volumen en riego, formulacion N-P-K en fertilizacion, producto y carencia en sanidad).",
            "La labor registrada se muestra de inmediato en la linea de tiempo del lote con un distintivo visual de estado pendiente de sincronizacion.",
        ],
    )
    add_table_note(
        doc,
        "Elaboracion propia, segun el formato de ficha de historia de usuario de Extreme Programming.",
    )

    # TABLA 7: Ficha HU-07
    add_table_label_and_title(
        doc,
        "Tabla 7",
        "Historia de usuario HU-07: Sincronizacion atomica por lotes (Outbox a Snapshot) con resolucion transaccional",
    )
    create_xp_card_table(
        doc,
        hu_id="HU-07",
        hu_title="Sincronizacion atomica por lotes (Outbox a Snapshot) con resolucion transaccional",
        user_role="Productor / Administrador",
        priority="Alta",
        estimated_points="8 (aprox. 2 semanas)",
        iteration="Iteracion 3",
        description="Como productor con labores acumuladas en campo, quiero que el sistema detecte la conexion a internet y sincronice las mutaciones en lote mediante POST /api/sync, para consolidar mis datos en el servidor central sin duplicidades.",
        acceptance_criteria=[
            "Al detectar conectividad Wi-Fi o movil, el motor empaqueta las acciones locales en ClientAction[] y las remite en lote al endpoint unificado POST /api/sync.",
            "El backend procesa el lote dentro de una transaccion withTx aislando cada accion con SAVEPOINT action_sp_{index} y deduplicando mediante la tabla applied_actions.",
            "Si una accion individual falla por validacion, se revierte unicamente su punto de restauracion (SAVEPOINT) respondiendo ok: false, confirmando las acciones validas restantes.",
            "Al recibir la confirmacion del servidor y el nuevo Snapshot consolidado, el cliente purga de la outbox solo las acciones confirmadas y actualiza el almacenamiento local.",
        ],
    )
    add_table_note(
        doc,
        "Elaboracion propia, segun el formato de ficha de historia de usuario de Extreme Programming.",
    )

    # TABLA 8: Ficha HU-08
    add_table_label_and_title(
        doc,
        "Tabla 8",
        "Historia de usuario HU-08: Trazabilidad publica mediante codigo QR permanente y token inmutable",
    )
    create_xp_card_table(
        doc,
        hu_id="HU-08",
        hu_title="Trazabilidad publica mediante codigo QR permanente y token inmutable",
        user_role="Consumidor / Publico / Auditor",
        priority="Alta",
        estimated_points="5 (aprox. 1 semana)",
        iteration="Iteracion 4",
        description="Como consumidor o auditor de calidad en destino comercial, quiero escanear el codigo QR impreso en la jaba de palto Hass para consultar el pasaporte digital del lote, verificando su origen geografico, altitud y conformidad tecnica.",
        acceptance_criteria=[
            "Al escanear el codigo QR o acceder a la ruta /trace/[token], el sistema presenta la ficha tecnica de trazabilidad sin exigir credenciales ni autenticacion.",
            "El portal muestra el codigo inmutable del lote (RN-01), fecha de floracion, altitud de la parcela (2,000 a 3,800 m s.n.m.), variedad Hass y coordenadas GPS.",
            "La pantalla exhibe la linea de tiempo de labores culturales ejecutadas, destacando la certificacion de materia seca en cosecha (>= 21.5%) y fotos aprobadas.",
            "El portal permite al consumidor registrar una calificacion cualitativa de retroalimentacion (feedback) que se enlaza de forma segura al lote auditado.",
        ],
    )
    add_table_note(
        doc,
        "Elaboracion propia, segun el formato de ficha de historia de usuario de Extreme Programming.",
    )

    # TABLA 9: Ficha HU-12
    add_table_label_and_title(
        doc,
        "Tabla 9",
        "Historia de usuario HU-12: Auditoria, telemetria y control de entornos (Pruebas vs Produccion Limpia)",
    )
    create_xp_card_table(
        doc,
        hu_id="HU-12",
        hu_title="Auditoria, telemetria y control de entornos (Pruebas vs Produccion Limpia)",
        user_role="Administrador del Sistema",
        priority="Media",
        estimated_points="5 (aprox. 1 semana)",
        iteration="Iteracion 5",
        description="Como administrador del sistema, quiero disponer de un modulo de control para alternar entre el entorno de demostracion experimental (N=14) y produccion limpia, asi como activar el modo mantenimiento y supervisar la telemetria del servidor.",
        acceptance_criteria=[
            "Desde la pantalla settings.tsx, el administrador puede conmutar entre el entorno de pruebas cuasiexperimental y produccion limpia tras confirmacion modal explicita.",
            "Toda conmutacion de entorno o cambio de configuracion se registra de manera inmutable en system_audit_logs con marca de tiempo, usuario y detalle operativo.",
            "Al activar el modo de mantenimiento tecnico, el backend retorna codigo HTTP 503 a las peticiones de sincronizacion, garantizando que la outbox retenga sus datos.",
            "El modulo presenta telemetria operativa del tamano de la base de datos, memoria del VPS, total de acciones aplicadas y latencia promedio de respuesta.",
        ],
    )
    add_table_note(
        doc,
        "Elaboracion propia, segun el formato de ficha de historia de usuario de Extreme Programming.",
    )

    # 1.5 Plan de Publicaciones (Iteraciones)
    add_h2(doc, "1.5 Plan de Publicaciones (Iteraciones)")

    add_apa_paragraph(
        doc,
        "El plan de publicaciones (Release Planning) en Extreme Programming estructura la ejecucion "
        "temporal del proyecto en ciclos de desarrollo breves de dos semanas de duracion (sprints de "
        "10 dias laborables) (Beck & Andres, 2004). Para AGRONEX se diseno un plan compuesto por cinco "
        "iteraciones consecutivas que totalizan diez semanas de desarrollo, orientado a desplegar "
        "incrementos de software potencialmente entregables y evaluables directamente con los productores "
        "agricolas de Andarapa. La velocidad del equipo se mantuvo en un promedio de 13.4 puntos de historia "
        "por iteracion. En la Tabla 10 se presenta el cronograma detallado del plan de iteraciones."
    )

    # TABLA 10
    add_table_label_and_title(doc, "Tabla 10", "Plan de iteraciones del sistema AGRONEX")
    t10_headers = ["Iteracion", "Historias asignadas", "Objetivos y tareas principales", "Entregable funcional"]
    t10_widths = [Inches(1.30), Inches(1.30), Inches(2.65), Inches(1.25)]
    t10_aligns = [WD_ALIGN_PARAGRAPH.CENTER, WD_ALIGN_PARAGRAPH.CENTER, WD_ALIGN_PARAGRAPH.LEFT, WD_ALIGN_PARAGRAPH.LEFT]
    t10_data = [
        [
            "1.a Iteracion (2 semanas)",
            "HU-01, HU-02 (8 SP)",
            "Configuracion del monorepo, esquema relacional en PostgreSQL 17, arquitectura Dual-Backend (Hono VPS y Cloudflare Edge), autenticacion con JWT y bcrypt, particionado de almacenamiento por DNI y consulta basica de fincas.",
            "Modulo de autenticacion y visor inicial de parcelas.",
        ],
        [
            "2.a Iteracion (2 semanas)",
            "HU-03, HU-04, HU-05 (18 SP)",
            "Desarrollo del reductor funcional optimista puro applyOutbox (0 ms de latencia), captura de las 7 labores agronomicas, validacion de reglas RN-02 y RN-04, captura y compresion de evidencias fotograficas, y padron de productores.",
            "Cuaderno de campo digital offline y padron de agricultores.",
        ],
        [
            "3.a Iteracion (2 semanas)",
            "HU-06, HU-07 (13 SP)",
            "Catastro georreferenciado con delimitacion de lotes y validacion altitudinal (RN-04), asignacion de codigos inmutables (RN-01), motor de sincronizacion por lotes POST /api/sync con Savepoints e idempotencia.",
            "Motor de sincronizacion transaccional y catastro territorial.",
        ],
        [
            "4.a Iteracion (2 semanas)",
            "HU-08, HU-09, HU-10 (15 SP)",
            "Portal publico de trazabilidad por codigo QR (/trace/[token]), generacion de etiquetas fisicas para empaque, auditoria tecnica de labores con anulacion logica (RN-05) y tablero ejecutivo territorial con cuatro indicadores.",
            "Pasaporte digital QR y consola de auditoria agronomica.",
        ],
        [
            "5.a Iteracion (2 semanas)",
            "HU-11, HU-12 (10 SP)",
            "Modulo de investigacion cuasiexperimental para la tesis (instrumentos pretest y posttest N=14, exportacion SPSS y Excel), conmutador de entornos (Pruebas vs Produccion), modo mantenimiento HTTP 503 y suite de 623 pruebas.",
            "Sistema multiplataforma completo desplegado y validado.",
        ],
    ]
    create_apa_3line_table(doc, t10_headers, t10_data, t10_widths, t10_aligns)
    add_table_note(
        doc,
        "Elaboracion propia con base en la planificacion temporal de iteraciones de Extreme Programming.",
    )

    # 1.6 Diagrama de Casos de Uso General
    add_h2(doc, "1.6 Diagrama de Casos de Uso General")

    add_apa_paragraph(
        doc,
        "Como complemento formal a las historias de usuario y para ofrecer una sintesis estandarizada "
        "de las interacciones del sistema, se diseno el diagrama de casos de uso general bajo la "
        "notacion UML 2.5. El diagrama delimita con exactitud las fronteras del sistema multiplataforma "
        "AGRONEX e integra a los tres actores operacionales (Productor Agricola, Administrador del Sistema "
        "y Consumidor o Publico) con los 16 casos de uso clave. En la composicion se modelan relaciones "
        "de inclusion (<<include>>) para las validaciones agronomicas mandatorias (RN-02, RN-03 y RN-04) "
        "y la verificacion de materia seca en la cosecha, asi como dependencias funcionales para la "
        "sincronizacion de colas offline. En la Figura 2 se presenta el diagrama de casos de uso general."
    )

    # FIGURA 2
    fig2_path = FIGURES_DIR / "figura_02.png"
    if fig2_path.exists():
        add_figure_label_and_title(
            doc,
            "Figura 2",
            "Diagrama de casos de uso general del sistema AGRONEX",
        )
        p_img2 = doc.add_paragraph()
        p_img2.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_img2.paragraph_format.first_line_indent = Inches(0)
        p_img2.paragraph_format.space_before = Pt(4)
        p_img2.paragraph_format.space_after = Pt(4)
        p_img2.paragraph_format.keep_with_next = True
        r_img2 = p_img2.add_run()
        # Ancho optimizado a 5.4 in para asegurar que figura y nota convivan armoniosamente
        r_img2.add_picture(str(fig2_path), width=Inches(5.4))
        add_figure_note(
            doc,
            "Elaboracion propia con base en el estandar UML 2.5. Ilustra las interacciones de los tres actores del sistema (Productor Agricola, Administrador del Sistema y Consumidor / Publico) con los 16 casos de uso organizados dentro del limite del sistema, destacando relaciones <<include>> de validacion y sincronizacion.",
        )


# ============================================================================
# Funcion Principal de Ensamblaje
# ============================================================================

def configure_normal_style(doc):
    """Configura la fuente base del estilo Normal del documento bajo estandar APA 7ma Edicion."""
    normal_style = doc.styles["Normal"]
    normal_style.font.name = "Times New Roman"
    normal_style.font.size = Pt(12.0)
    normal_style.font.color.rgb = COLOR_TEXT_BLACK


def build_agronex_docx(output_path: Path = OUTPUT_DOCX_PATH) -> Path:
    """Ensambla el documento DOCX completo y lo guarda en la ruta indicada."""
    print("=== Iniciando Ensamblador OpenXML de AGRONEX (DOCX) ===")
    doc = docx.Document()
    configure_normal_style(doc)

    # 1. Portada Institucional UNAJMA
    print("  -> Construyendo Portada Institucional UNAJMA...")
    build_cover_section(doc)

    # 2. Introduccion Metodologica y Seccion 1 (Planificacion)
    print("  -> Construyendo Introduccion Metodologica y Seccion 1 (Planificacion)...")
    build_intro_and_section_1(doc)

    # 3. Seccion 2 (Diseno)
    print("  -> Construyendo Seccion 2 (Diseno)...")
    build_section_2_design(doc)

    # 4. Seccion 3 (Codificacion)
    print("  -> Construyendo Seccion 3 (Codificacion)...")
    build_section_3_coding(doc)

    # 5. Seccion 4 (Pruebas)
    print("  -> Construyendo Seccion 4 (Pruebas)...")
    build_section_4_testing(doc)

    # 6. Seccion 5 (Despliegue)
    print("  -> Construyendo Seccion 5 (Despliegue)...")
    build_section_5_deployment(doc)

    # 7. Referencias bibliograficas APA 7
    print("  -> Construyendo Referencias bibliograficas APA 7...")
    build_references_section(doc)

    # Guardar documento
    output_path.parent.mkdir(parents=True, exist_ok=True)
    doc.save(str(output_path))
    file_size_kb = output_path.stat().st_size / 1024
    print(f"[PASS] Documento guardado exitosamente en: {output_path} ({file_size_kb:.1f} KB)")
    print(f"       Total de parrafos: {len(doc.paragraphs)}")
    print(f"       Total de tablas: {len(doc.tables)}")
    print(f"       Total de secciones: {len(doc.sections)}")
    return output_path


def main():
    try:
        build_agronex_docx()
    except Exception as e:
        print(f"[ERROR] Fallo al ensamblar el documento DOCX: {e}", file=sys.stderr)
        import traceback
        traceback.print_exc()
        sys.exit(1)


if __name__ == "__main__":
    main()
