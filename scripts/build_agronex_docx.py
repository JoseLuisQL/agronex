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

from docx_helpers import create_apa_3line_table, create_xp_card_table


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
    p_cap_title.paragraph_format.space_after = Pt(12)
    p_cap_title.paragraph_format.keep_with_next = True
    r_ct = p_cap_title.add_run("CAPITULO: DESARROLLO DE SOFTWARE")
    format_run(r_ct, font_name="Times New Roman", size_pt=14.0, bold=True, color_rgb=COLOR_NAVY_INSTITUTIONAL)

    # Parrafos Introductorios
    add_apa_paragraph(
        doc,
        "Para la construccion del sistema multiplataforma AGRONEX, concebido para transformar "
        "la trazabilidad y gestion agronomica del cultivo de palto Hass en el distrito de Andarapa "
        "(Andahuaylas, Apurimac), se aplico la metodologia agil Extreme Programming (XP). Dicha "
        "metodologia resulta idonea para entornos rurales con requerimientos dinamicos, priorizando la "
        "adaptabilidad, la simplicidad del diseno y la entrega continua de valor mediante iteraciones "
        "cortas (Beck & Andres, 2004)."
    )

    add_apa_paragraph(
        doc,
        "El sistema integra el patron arquitectonico Offline-First Radical y expone una solucion "
        "multiplataforma (movil Android y web) usable tanto por los productores de campo como por los "
        "administradores. El ciclo de vida de Extreme Programming comprende cinco fases: planificacion, "
        "diseno, codificacion, pruebas y despliegue, descritas a lo largo de este capitulo. En la "
        "Figura 1 se representa dicho ciclo metodologico adaptado a la dinamica productiva de Andarapa."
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
        p_img1.paragraph_format.space_before = Pt(2)
        p_img1.paragraph_format.space_after = Pt(2)
        p_img1.paragraph_format.keep_with_next = True
        r_img1 = p_img1.add_run()
        r_img1.add_picture(str(fig1_path), width=Inches(6.0))
        add_figure_note(
            doc,
            "Elaboracion propia adaptada de los principios de Extreme Programming (Beck & Andres, 2004). "
            "El bucle inferior ilustra la retroalimentacion permanente en iteraciones cortas de desarrollo.",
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
    t1_headers = ["ID", "Nombre del requerimiento", "Descripción del requerimiento", "Módulo asociado"]
    t1_widths = [1224, 2448, 3960, 1728]  # Suma exacta: 9,360 dxa (6.5 in)
    t1_aligns = [WD_ALIGN_PARAGRAPH.CENTER, WD_ALIGN_PARAGRAPH.LEFT, WD_ALIGN_PARAGRAPH.LEFT, WD_ALIGN_PARAGRAPH.CENTER]
    t1_data = [
        [
            "RF-001",
            "Iniciar sesión y autenticación segura",
            "Autentica usuarios con credenciales validadas con bcrypt y emite tokens JWT simétricos con particionado por DNI.",
            "Autenticación",
        ],
        [
            "RF-002",
            "Gestión del padrón de productores",
            "Permite al administrador registrar, listar, editar y auditar los datos del padrón de productores en Andarapa.",
            "Productores",
        ],
        [
            "RF-003",
            "Catastro y georreferenciación de parcelas",
            "Registra parcelas con coordenadas GPS y valida altitud en el rango de 2,000 a 3,800 m s.n.m. (RN-04).",
            "Catastro",
        ],
        [
            "RF-004",
            "Asignación de lotes y códigos inmutables",
            "Crea lotes de palto asignando código correlativo inmutable y token QR UUID v4 para trazabilidad (RN-01).",
            "Lotes y QR",
        ],
        [
            "RF-005",
            "Registro de labor de riego tecnificado",
            "Registra labores de riego con método (goteo, aspersión, gravedad), volumen hídrico y duración en horas.",
            "Labores Campo",
        ],
        [
            "RF-006",
            "Registro de labor de fertilización y nutrición",
            "Registra fertilizaciones con dosis, formulación N-P-K, unidad de medida y método de incorporación.",
            "Labores Campo",
        ],
        [
            "RF-007",
            "Registro de poda y manejo cultural",
            "Registra podas sanitarias, de formación o producción, aclareo y deshierbe con fecha y responsable.",
            "Labores Campo",
        ],
        [
            "RF-008",
            "Registro de control fitosanitario y plagas",
            "Registra tratamientos contra plagas y enfermedades, producto, dosis, periodo de carencia e ingrediente activo.",
            "Labores Campo",
        ],
        [
            "RF-009",
            "Registro de cosecha y control de materia seca",
            "Registra cosecha y valida estrictamente materia seca mayor o igual al 21.5% para exportación (RN-03).",
            "Cosecha",
        ],
        [
            "RF-010",
            "Registro de postcosecha y selección",
            "Registra acopio, clasificación por calibres, desinfección y despacho de fruta desde centro de empaque.",
            "Labores Campo",
        ],
        [
            "RF-011",
            "Registro de aplicación de insumos foliares",
            "Registra aplicaciones de bioestimulantes, enmiendas orgánicas y compost con volumen y objetivo.",
            "Labores Campo",
        ],
        [
            "RF-012",
            "Captura y persistencia de evidencias fotográficas",
            "Permite capturar hasta tres fotos georreferenciadas por labor, comprimidas y asociadas a la outbox.",
            "Multimedia",
        ],
        [
            "RF-013",
            "Motor offline-first y sincronización outbox",
            "Opera sin red con respuesta en 0 ms con applyOutbox y sincroniza en lote mediante POST /api/sync.",
            "Sincronización",
        ],
        [
            "RF-014",
            "Portal público de trazabilidad por código QR",
            "Permite escanear el QR y consultar ficha técnica, altitud, origen y certificación sin autenticación.",
            "Portal Público",
        ],
        [
            "RF-015",
            "Telemetría territorial e investigación científica",
            "Genera consolidados estadísticos, exportaciones a Excel y matrices SPSS para evaluaciones pretest y posttest.",
            "Investigación",
        ],
        [
            "RF-016",
            "Conmutación de entorno y modo mantenimiento",
            "Permite alternar entre entorno demostrativo y producción limpia, y activar modo mantenimiento con HTTP 503.",
            "Configuración",
        ],
    ]
    create_apa_3line_table(doc, t1_headers, t1_data, t1_widths, t1_aligns)
    add_table_note(
        doc,
        "Elaboración propia con base en el análisis de necesidades agronómicas de los productores de palto Hass de Andarapa y el estándar IEEE 830.",
    )

    # 1.2 Requerimientos No Funcionales
    add_h2(doc, "1.2 Requerimientos No Funcionales")

    add_apa_paragraph(
        doc,
        "Los requerimientos no funcionales definen los estandares de calidad, rendimiento, seguridad, "
        "portabilidad y confiabilidad técnica conforme a la norma internacional ISO/IEC 25010. "
        "En la Tabla 2 se describen los ocho requerimientos no funcionales del sistema AGRONEX."
    )

    # TABLA 2
    add_table_label_and_title(doc, "Tabla 2", "Requerimientos no funcionales del sistema AGRONEX")
    t2_headers = ["ID", "Categoría ISO/IEC 25010", "Descripción del requerimiento no funcional"]
    t2_widths = [1440, 2592, 5328]  # Suma exacta: 9,360 dxa (6.5 in)
    t2_aligns = [WD_ALIGN_PARAGRAPH.CENTER, WD_ALIGN_PARAGRAPH.LEFT, WD_ALIGN_PARAGRAPH.LEFT]
    t2_data = [
        [
            "RNF-001",
            "Eficiencia de desempeño (Latencia visual 0 ms)",
            "Actualización de interfaz móvil en 0 ms ante registros en campo mediante applyOutbox, eliminando bloqueos de red.",
        ],
        [
            "RNF-002",
            "Seguridad (Criptografía y RBAC simétrico)",
            "Contraseñas con bcrypt (costo >= 10), verificación JWT simétrica en VPS y Cloudflare Edge, y aislamiento entre productores.",
        ],
        [
            "RNF-003",
            "Confiabilidad e Idempotencia transaccional",
            "Canal POST /api/sync con transacciones atómicas mediante SAVEPOINTs y deduplicación en applied_actions.",
        ],
        [
            "RNF-004",
            "Usabilidad (Andean Botanical Precision)",
            "Contraste solar superior a 7:1 (WCAG AAA) a 2,850 m s.n.m., con política estricta de cero emojis y cero em-dashes.",
        ],
        [
            "RNF-005",
            "Portabilidad multiplataforma simétrica",
            "Compilación idéntica como APK Android y SPA web con Expo SDK 54, React Native 0.81.5 y enrutamiento por archivos.",
        ],
        [
            "RNF-006",
            "Mantenibilidad y Calidad de código",
            "Tipado estricto en TypeScript 5.8 sin any, validación unificada Zod en packages/contracts y suite de 623 pruebas.",
        ],
        [
            "RNF-007",
            "Integridad de datos agronómicos",
            "Restricciones CHECK en PostgreSQL 17 para altitud (2,000 a 3,800 m s.n.m.), materia seca (>= 21.5%) y fechas no futuras.",
        ],
        [
            "RNF-008",
            "Capacidad y Concurrencia de red",
            "Procesamiento de lotes de hasta 100 acciones por segundo con Bun y Hono, con consumo de RAM inferior a 128 MB.",
        ],
    ]
    create_apa_3line_table(doc, t2_headers, t2_data, t2_widths, t2_aligns)
    add_table_note(
        doc,
        "Elaboración propia con base en el modelo de calidad de software establecido en la norma internacional ISO/IEC 25010.",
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
    t3_headers = ["Operación o funcionalidad del sistema", "Productor", "Administrador", "Público"]
    t3_widths = [4860, 1500, 1500, 1500]  # Suma exacta: 9,360 dxa (evita fracturarse en dos páginas)
    t3_aligns = [WD_ALIGN_PARAGRAPH.LEFT, WD_ALIGN_PARAGRAPH.CENTER, WD_ALIGN_PARAGRAPH.CENTER, WD_ALIGN_PARAGRAPH.CENTER]
    t3_data = [
        ["Iniciar sesión con DNI y credenciales cifradas", "Sí", "Sí", "No"],
        ["Consultar parcelas y lotes asignados propios", "Sí", "Sí (todos)", "No"],
        ["Registrar labores agronómicas en campo offline", "Sí", "Sí", "No"],
        ["Capturar y adjuntar evidencias fotográficas", "Sí", "Sí", "No"],
        ["Sincronizar cola outbox local hacia el backend", "Sí", "Sí", "No"],
        ["Registrar nuevos productores y parcelas en catastro", "No", "Sí", "No"],
        ["Asignar códigos de lote y generar códigos QR", "No", "Sí", "No"],
        ["Auditar, aprobar o rechazar evidencias de campo", "No", "Sí", "No"],
        ["Consultar ficha pública de trazabilidad mediante QR", "Sí", "Sí", "Sí"],
        ["Exportar información a Excel y matrices para SPSS", "No", "Sí", "No"],
        ["Conmutar entorno de datos (Pruebas vs Producción)", "No", "Sí", "No"],
        ["Activar modo de mantenimiento técnico del sistema", "No", "Sí", "No"],
    ]
    create_apa_3line_table(doc, t3_headers, t3_data, t3_widths, t3_aligns)
    add_table_note(
        doc,
        "Elaboración propia según el modelo de control de acceso basado en roles (RBAC) implementado en la arquitectura de seguridad de AGRONEX.",
    )

    # 1.4 Historias de Usuario (Salto de pagina coincidente con Vitmaterna p[37])
    doc.add_page_break()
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
    add_table_label_and_title(doc, "Tabla 4", "Catálogo de historias de usuario del sistema AGRONEX")
    t4_headers = ["ID", "Historia de usuario", "Rol", "Prioridad", "Iteración"]
    t4_widths = [1152, 4032, 1440, 1296, 1440]  # Suma exacta: 9,360 dxa (0.8 in, 2.8 in, 1.0 in, 0.9 in, 1.0 in)
    t4_aligns = [WD_ALIGN_PARAGRAPH.CENTER, WD_ALIGN_PARAGRAPH.LEFT, WD_ALIGN_PARAGRAPH.CENTER, WD_ALIGN_PARAGRAPH.CENTER, WD_ALIGN_PARAGRAPH.CENTER]
    t4_data = [
        [
            "HU-01",
            "Iniciar sesión y autenticación segura con particionado local por DNI",
            "Todos (Auth)",
            "Alta",
            "Iteración 1 (3 SP)",
        ],
        [
            "HU-02",
            "Consultar parcelas georreferenciadas y detalle agronómico del lote",
            "Productor",
            "Alta",
            "Iteración 1 (5 SP)",
        ],
        [
            "HU-03",
            "Registro offline de labores agronómicas con validación en tiempo real",
            "Productor",
            "Alta",
            "Iteración 2 (8 SP)",
        ],
        [
            "HU-04",
            "Capturar evidencias fotográficas de labores y compresión local",
            "Productor",
            "Media",
            "Iteración 2 (5 SP)",
        ],
        [
            "HU-05",
            "Gestión del padrón territorial de productores y asignación de fincas",
            "Administrador",
            "Alta",
            "Iteración 2 (5 SP)",
        ],
        [
            "HU-06",
            "Catastro de parcelas con validación altitudinal y delimitación de lotes",
            "Administrador",
            "Alta",
            "Iteración 3 (5 SP)",
        ],
        [
            "HU-07",
            "Sincronización atómica por lotes (Outbox a Snapshot) transaccional",
            "Productor",
            "Alta",
            "Iteración 3 (8 SP)",
        ],
        [
            "HU-08",
            "Trazabilidad pública mediante código QR permanente y pasaporte digital",
            "Consumidor",
            "Alta",
            "Iteración 4 (5 SP)",
        ],
        [
            "HU-09",
            "Auditoría técnica, revisión de evidencias y anulación lógica de lotes",
            "Administrador",
            "Media",
            "Iteración 4 (5 SP)",
        ],
        [
            "HU-10",
            "Tablero ejecutivo territorial e indicadores de rendimiento agrícola",
            "Administrador",
            "Media",
            "Iteración 4 (5 SP)",
        ],
        [
            "HU-11",
            "Módulo de investigación cuasiexperimental y exportación a matrices SPSS",
            "Administrador",
            "Media",
            "Iteración 5 (5 SP)",
        ],
        [
            "HU-12",
            "Auditoría, telemetría y control de entornos (Pruebas vs Producción)",
            "Administrador",
            "Media",
            "Iteración 5 (5 SP)",
        ],
    ]
    create_apa_3line_table(doc, t4_headers, t4_data, t4_widths, t4_aligns)
    add_table_note(
        doc,
        "Elaboración propia según la técnica de historias de usuario de la metodología Extreme Programming.",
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
        "Historia de usuario HU-01: Iniciar sesión y autenticación segura con particionado local por DNI",
    )
    create_xp_card_table(
        doc,
        hu_id="HU-01",
        hu_title="Iniciar sesión y autenticación segura con particionado local por DNI",
        user_role="Productor / Administrador",
        priority="Alta",
        estimated_points="3 (aprox. 1 semana)",
        iteration="Iteración 1",
        description="Como usuario del sistema (productor o administrador), quiero iniciar sesión ingresando mi número de DNI y contraseña, para acceder a la información agronómica de forma segura y trabajar con almacenamiento local particionado.",
        acceptance_criteria=[
            "Dado un DNI registrado de 8 dígitos y contraseña válida, el sistema verifica las credenciales mediante bcrypt (costo >= 10), emite un token JWT simétrico y carga el Snapshot en AsyncStorage bajo agro_snap_v1_{dni}.",
            "Dado un intento de acceso con credenciales incorrectas, el sistema responde con código HTTP 401 y muestra un mensaje accesible sin revelar si el fallo proviene del usuario o la contraseña.",
            "Cuando el usuario cierra sesión, el sistema purga el token de memoria y conserva la partición local en disco sin mezclar datos con otros usuarios del mismo dispositivo.",
            "El aplicativo mantiene la sesión operativa abierta sin solicitar credenciales cuando el terminal se encuentra sin cobertura de red celular en campo.",
        ],
    )
    add_table_note(
        doc,
        "Elaboración propia, según el formato de ficha de historia de usuario de Extreme Programming.",
    )

    # TABLA 6: Ficha HU-03
    add_table_label_and_title(
        doc,
        "Tabla 6",
        "Historia de usuario HU-03: Registro offline de labores agronómicas con validación técnica en tiempo real",
    )
    create_xp_card_table(
        doc,
        hu_id="HU-03",
        hu_title="Registro offline de labores agronómicas con validación técnica en tiempo real",
        user_role="Productor Agrícola",
        priority="Alta",
        estimated_points="8 (aprox. 2 semanas)",
        iteration="Iteración 2",
        description="Como productor de palto Hass, quiero registrar cualquiera de las 7 labores agronómicas directamente en campo sin conexión a internet, para mantener actualizado mi cuaderno de campo digital con respuesta visual en 0 ms.",
        acceptance_criteria=[
            "Dado que el dispositivo no tiene señal celular, cuando el productor guarda una labor, el sistema valida los campos mediante Zod y encola la mutación en la outbox con latencia de 0 ms mediante applyOutbox.",
            "En labores de COSECHA, el sistema valida que el porcentaje de materia seca sea mayor o igual al 21.5% (RN-03) para calificar como fruto apto para exportación.",
            "El sistema bloquea estrictamente el ingreso de fechas de labor posteriores a la fecha actual en la zona horaria America/Lima conforme a la regla RN-02.",
            "El formulario exige campos técnicos obligatorios según la labor (volumen en riego, formulación N-P-K en fertilización, producto y carencia en sanidad).",
            "La labor registrada se muestra de inmediato en la línea de tiempo del lote con un distintivo visual de estado pendiente de sincronización.",
        ],
    )
    add_table_note(
        doc,
        "Elaboración propia, según el formato de ficha de historia de usuario de Extreme Programming.",
    )

    # TABLA 7: Ficha HU-07
    add_table_label_and_title(
        doc,
        "Tabla 7",
        "Historia de usuario HU-07: Sincronización atómica por lotes (Outbox a Snapshot) con resolución transaccional",
    )
    create_xp_card_table(
        doc,
        hu_id="HU-07",
        hu_title="Sincronización atómica por lotes (Outbox a Snapshot) con resolución transaccional",
        user_role="Productor / Administrador",
        priority="Alta",
        estimated_points="8 (aprox. 2 semanas)",
        iteration="Iteración 3",
        description="Como productor con labores acumuladas en campo, quiero que el sistema detecte la conexión a internet y sincronice las mutaciones en lote mediante POST /api/sync, para consolidar mis datos en el servidor central sin duplicidades.",
        acceptance_criteria=[
            "Al detectar conectividad Wi-Fi o móvil, el motor empaqueta las acciones locales en ClientAction[] y las remite en lote al endpoint unificado POST /api/sync.",
            "El backend procesa el lote dentro de una transacción withTx aislando cada acción con SAVEPOINT action_sp_{index} y deduplicando mediante la tabla applied_actions.",
            "Si una acción individual falla por validación, se revierte únicamente su punto de restauración (SAVEPOINT) respondiendo ok: false, confirmando las acciones válidas restantes.",
            "Al recibir la confirmación del servidor y el nuevo Snapshot consolidado, el cliente purga de la outbox solo las acciones confirmadas y actualiza el almacenamiento local.",
        ],
    )
    add_table_note(
        doc,
        "Elaboración propia, según el formato de ficha de historia de usuario de Extreme Programming.",
    )

    # TABLA 8: Ficha HU-08
    add_table_label_and_title(
        doc,
        "Tabla 8",
        "Historia de usuario HU-08: Trazabilidad pública mediante código QR permanente y token inmutable",
    )
    create_xp_card_table(
        doc,
        hu_id="HU-08",
        hu_title="Trazabilidad pública mediante código QR permanente y token inmutable",
        user_role="Consumidor / Público / Auditor",
        priority="Alta",
        estimated_points="5 (aprox. 1 semana)",
        iteration="Iteración 4",
        description="Como consumidor o auditor de calidad en destino comercial, quiero escanear el código QR impreso en la jaba de palto Hass para consultar el pasaporte digital del lote, verificando su origen geográfico, altitud y conformidad técnica.",
        acceptance_criteria=[
            "Al escanear el código QR o acceder a la ruta /trace/[token], el sistema presenta la ficha técnica de trazabilidad sin exigir credenciales ni autenticación.",
            "El portal muestra el código inmutable del lote (RN-01), fecha de floración, altitud de la parcela (2,000 a 3,800 m s.n.m.), variedad Hass y coordenadas GPS.",
            "La pantalla exhibe la línea de tiempo de labores culturales ejecutadas, destacando la certificación de materia seca en cosecha (>= 21.5%) y fotos aprobadas.",
            "El portal permite al consumidor registrar una calificación cualitativa de retroalimentación (feedback) que se enlaza de forma segura al lote auditado.",
        ],
    )
    add_table_note(
        doc,
        "Elaboración propia, según el formato de ficha de historia de usuario de Extreme Programming.",
    )

    # TABLA 9: Ficha HU-12
    add_table_label_and_title(
        doc,
        "Tabla 9",
        "Historia de usuario HU-12: Auditoría, telemetría y control de entornos (Pruebas vs Producción Limpia)",
    )
    create_xp_card_table(
        doc,
        hu_id="HU-12",
        hu_title="Auditoría, telemetría y control de entornos (Pruebas vs Producción Limpia)",
        user_role="Administrador del Sistema",
        priority="Media",
        estimated_points="5 (aprox. 1 semana)",
        iteration="Iteración 5",
        description="Como administrador del sistema, quiero disponer de un módulo de control para alternar entre el entorno de demostración experimental (N=14) y producción limpia, así como activar el modo mantenimiento y supervisar la telemetría del servidor.",
        acceptance_criteria=[
            "Desde la pantalla settings.tsx, el administrador puede conmutar entre el entorno de pruebas cuasiexperimental y producción limpia tras confirmación modal explícita.",
            "Toda conmutación de entorno o cambio de configuración se registra de manera inmutable en system_audit_logs con marca de tiempo, usuario y detalle operativo.",
            "Al activar el modo de mantenimiento técnico, el backend retorna código HTTP 503 a las peticiones de sincronización, garantizando que la outbox retenga sus datos.",
            "El módulo presenta telemetría operativa del tamaño de la base de datos, memoria del VPS, total de acciones aplicadas y latencia promedio de respuesta.",
        ],
    )
    add_table_note(
        doc,
        "Elaboración propia, según el formato de ficha de historia de usuario de Extreme Programming.",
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
    t10_headers = ["Iteración", "Historias asignadas", "Objetivos y tareas principales", "Entregable funcional"]
    t10_widths = [1872, 1872, 3816, 1800]  # Suma exacta: 9,360 dxa (1.3 in, 1.3 in, 2.65 in, 1.25 in)
    t10_aligns = [WD_ALIGN_PARAGRAPH.CENTER, WD_ALIGN_PARAGRAPH.CENTER, WD_ALIGN_PARAGRAPH.LEFT, WD_ALIGN_PARAGRAPH.LEFT]
    t10_data = [
        [
            "1.a Iteración (2 semanas)",
            "HU-01, HU-02 (8 SP)",
            "Monorepo, esquema relacional PostgreSQL 17, Dual-Backend (Hono VPS y Edge), JWT y bcrypt, particionado por DNI y consulta de parcelas.",
            "Módulo de autenticación y visor inicial de parcelas.",
        ],
        [
            "2.a Iteración (2 semanas)",
            "HU-03, HU-04, HU-05 (18 SP)",
            "Reductor applyOutbox (0 ms), registro de 7 labores, validación RN-02 y RN-04, compresión de evidencias fotográficas y padrón de productores.",
            "Cuaderno de campo digital offline y padrón de agricultores.",
        ],
        [
            "3.a Iteración (2 semanas)",
            "HU-06, HU-07 (13 SP)",
            "Catastro georreferenciado, delimitación de lotes (RN-04), códigos inmutables (RN-01), y sincronización POST /api/sync con Savepoints e idempotencia.",
            "Motor de sincronización transaccional y catastro territorial.",
        ],
        [
            "4.a Iteración (2 semanas)",
            "HU-08, HU-09, HU-10 (15 SP)",
            "Portal público QR (/trace/[token]), etiquetas de empaque, auditoría de labores con anulación lógica (RN-05) y consola ejecutiva territorial.",
            "Pasaporte digital QR y consola de auditoría agronómica.",
        ],
        [
            "5.a Iteración (2 semanas)",
            "HU-11, HU-12 (10 SP)",
            "Módulo cuasiexperimental de investigación (N=14, SPSS y Excel), conmutador de entorno, modo mantenimiento HTTP 503 y suite de pruebas.",
            "Sistema multiplataforma completo desplegado y validado.",
        ],
    ]
    create_apa_3line_table(doc, t10_headers, t10_data, t10_widths, t10_aligns)
    add_table_note(
        doc,
        "Elaboración propia con base en la planificación temporal de iteraciones de Extreme Programming.",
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
