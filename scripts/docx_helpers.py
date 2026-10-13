#!/usr/bin/env python3
"""
scripts/docx_helpers.py
=======================
Modulo compartido de funciones auxiliares de formato OpenXML, estilos APA 7ma
Edicion, creacion de tablas formales y maquetacion de figuras tecnicas para
el ensamblador documental de AGRONEX.
"""

from pathlib import Path
from typing import List, Tuple, Dict, Any, Optional

import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

# Rutas canonicas
PROJECT_ROOT = Path(r"C:\Proyectos\agronex")
FIGURES_DIR = PROJECT_ROOT / "docs" / "figures"
OUTPUT_DOCX_PATH = PROJECT_ROOT / "AGRONEX_Desarrollo_Software_XP.docx"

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
        val = spec.get("val", "single")
        edge_el.set(qn("w:val"), val)
        if val in ("nil", "none"):
            for attr in ["sz", "space", "color"]:
                attr_qn = qn(f"w:{attr}")
                if attr_qn in edge_el.attrib:
                    del edge_el.attrib[attr_qn]
            continue
        edge_el.set(qn("w:sz"), str(spec.get("sz", 4)))
        edge_el.set(qn("w:space"), str(spec.get("space", 0)))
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


def add_figure_with_image_and_note(
    doc,
    label_text: str,
    title_text: str,
    image_filename: str,
    note_text: str,
    width_inches: float = 6.2,
):
    """
    Inserta de forma integrada y segura una figura completa bajo estandar APA 7:
    1. Etiqueta (Negrita 12 pt) y titulo descriptivo (Cursiva 12 pt) arriba.
    2. Imagen centrada con keep_with_next habilitado para evitar orfandad.
    3. Nota explicativa abajo ('Nota.' en cursiva + texto regular 10.5 pt).
    """
    fig_path = FIGURES_DIR / image_filename
    if not fig_path.exists():
        raise FileNotFoundError(f"Figura requerida no encontrada: {fig_path}")

    add_figure_label_and_title(doc, label_text, title_text)

    p_img = doc.add_paragraph()
    p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_img.paragraph_format.first_line_indent = Inches(0)
    p_img.paragraph_format.space_before = Pt(2)
    p_img.paragraph_format.space_after = Pt(2)
    p_img.paragraph_format.keep_with_next = True
    r_img = p_img.add_run()
    r_img.add_picture(str(fig_path), width=Inches(width_inches))

    add_figure_note(doc, note_text)


# ============================================================================
# Creadores de Tablas Formales
# ============================================================================

def create_apa_3line_table(
    doc,
    headers: List[str],
    rows_data: List[List[str]],
    col_widths: List[Any],
    alignments: Optional[List[WD_ALIGN_PARAGRAPH]] = None,
    bold_last_row: bool = False,
):
    """
    Construye una tabla bajo el estandar formal APA 7 de tres lineas:
    - Anchos exactos en DXA fijados a nivel de celda (w:tcW), tabla (w:tblW) y rejilla (w:tblGrid).
    - Borde superior: 1.0 pt
    - Borde bajo cabecera: 0.75 pt
    - Borde inferior: 1.0 pt
    - Cero bordes verticales y cero sombreado.
    - Repeticion de cabecera en saltos de pagina (w:tblHeader).
    - Prevencion de division interna de filas (w:cantSplit).
    """
    num_rows = len(rows_data) + 1
    num_cols = len(headers)
    table = doc.add_table(rows=num_rows, cols=num_cols)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    clear_table_borders(table)

    # Conversion uniforme a enteros DXA
    dxa_widths: List[int] = []
    for w in col_widths:
        if isinstance(w, int):
            dxa_widths.append(w)
        else:
            dxa_widths.append(int(round(float(w) / 914400.0 * 1440.0)))

    total_dxa = sum(dxa_widths)

    # Fijar ancho total en tblPr
    tblPr = table._tbl.tblPr
    tblW = tblPr.first_child_found_in("w:tblW")
    if tblW is None:
        tblW = OxmlElement("w:tblW")
        tblPr.append(tblW)
    tblW.set(qn("w:w"), str(total_dxa))
    tblW.set(qn("w:type"), "dxa")

    # Fijar columnas en tblGrid
    tblGrid = table._tbl.tblGrid
    tblGrid.clear()
    for w_dxa in dxa_widths:
        gridCol = OxmlElement("w:gridCol")
        gridCol.set(qn("w:w"), str(w_dxa))
        tblGrid.append(gridCol)

    border_nil = {"val": "nil"}
    border_thick = {"val": "single", "sz": 8, "space": 0, "color": "000000"}    # 1.0 pt
    border_medium = {"val": "single", "sz": 6, "space": 0, "color": "000000"}   # 0.75 pt

    if alignments is None:
        alignments = [WD_ALIGN_PARAGRAPH.LEFT] * num_cols

    # Fila de cabecera (Fila 0) con w:tblHeader y w:cantSplit
    header_row = table.rows[0]
    make_row_header(header_row)
    for c_idx, h_text in enumerate(headers):
        cell = header_row.cells[c_idx]
        w_val = dxa_widths[c_idx]
        cell.width = Inches(w_val / 1440.0)
        tcPr = cell._tc.get_or_add_tcPr()
        tcW = tcPr.get_or_add_tcW()
        tcW.set(qn("w:w"), str(w_val))
        tcW.set(qn("w:type"), "dxa")
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        set_cell_margins(cell, top=40, bottom=40, left=108, right=108)
        set_cell_borders(
            cell,
            top=border_thick,
            bottom=border_medium,
            left=border_nil,
            right=border_nil,
        )
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(2)
        p.paragraph_format.space_after = Pt(2)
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
            w_val = dxa_widths[c_idx]
            cell.width = Inches(w_val / 1440.0)
            tcPr = cell._tc.get_or_add_tcPr()
            tcW = tcPr.get_or_add_tcW()
            tcW.set(qn("w:w"), str(w_val))
            tcW.set(qn("w:type"), "dxa")
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            set_cell_margins(cell, top=40, bottom=40, left=108, right=108)
            set_cell_borders(
                cell,
                top=border_nil,
                bottom=border_thick if is_last else border_nil,
                left=border_nil,
                right=border_nil,
            )
            p = cell.paragraphs[0]
            p.alignment = alignments[c_idx]
            p.paragraph_format.space_before = Pt(2)
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.line_spacing = 1.0
            r = p.add_run(val)
            format_run(
                r,
                font_name="Times New Roman",
                size_pt=11.0,
                bold=(is_last and bold_last_row),
            )

    return table


def create_xp_card_table(
    doc,
    hu_id: str,
    hu_title: str,
    user_role: str,
    priority: str,
    points: str = "",
    iteration: str = "",
    description: str = "",
    acceptance_criteria: Optional[List[str]] = None,
    estimated_points: str = "",
):
    """
    Construye una tarjeta formal de Historia de Usuario (XP Story Card) en
    cuadricula completa de 4 columnas (2,340 dxa / 1.625 in cada una / suma 9,360 dxa).
    Aplica keep_with_next en las filas 0 a 3 y cantSplit en todas las filas para evitar
    historias de usuario huerfanas o fracturadas entre paginas.
    """
    if not points and estimated_points:
        points = estimated_points
    if acceptance_criteria is None:
        acceptance_criteria = []
    table = doc.add_table(rows=5, cols=4)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False

    # Fijar estilo TableGrid y ancho total 9,360 dxa
    tblPr = table._tbl.tblPr
    tblStyle = tblPr.first_child_found_in("w:tblStyle")
    if tblStyle is None:
        tblStyle = OxmlElement("w:tblStyle")
        tblPr.append(tblStyle)
    tblStyle.set(qn("w:val"), "TableGrid")

    tblW = tblPr.first_child_found_in("w:tblW")
    if tblW is None:
        tblW = OxmlElement("w:tblW")
        tblPr.append(tblW)
    tblW.set(qn("w:w"), "9360")
    tblW.set(qn("w:type"), "dxa")

    col_w_dxa = 2340
    col_w_in = Inches(2340 / 1440.0)

    # Rejilla tblGrid
    tblGrid = table._tbl.tblGrid
    tblGrid.clear()
    for _ in range(4):
        gridCol = OxmlElement("w:gridCol")
        gridCol.set(qn("w:w"), str(col_w_dxa))
        tblGrid.append(gridCol)

    border_grid = {"val": "single", "sz": 4, "space": 0, "color": "000000"}  # 0.5 pt

    for row in table.rows:
        make_row_cant_split(row)
        for cell in row.cells:
            cell.width = col_w_in
            tcPr = cell._tc.get_or_add_tcPr()
            tcW = tcPr.get_or_add_tcW()
            tcW.set(qn("w:w"), str(col_w_dxa))
            tcW.set(qn("w:type"), "dxa")
            set_cell_margins(cell, top=35, bottom=35, left=70, right=70)
            set_cell_borders(
                cell,
                top=border_grid,
                bottom=border_grid,
                left=border_grid,
                right=border_grid,
            )

    # Fila 0: ID (Col 0) y Titulo (Cols 1-3 combinadas)
    c_id = table.rows[0].cells[0]
    p_id = c_id.paragraphs[0]
    p_id.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_id.paragraph_format.space_before = Pt(2)
    p_id.paragraph_format.space_after = Pt(2)
    p_id.paragraph_format.line_spacing = 1.0
    p_id.paragraph_format.first_line_indent = Inches(0)
    p_id.paragraph_format.keep_with_next = True
    r_id = p_id.add_run(hu_id)
    format_run(r_id, font_name="Times New Roman", size_pt=11.0, bold=True)

    c_title = table.rows[0].cells[1]
    c_title.merge(table.rows[0].cells[2]).merge(table.rows[0].cells[3])
    p_t = c_title.paragraphs[0]
    p_t.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p_t.paragraph_format.line_spacing = 1.0
    p_t.paragraph_format.space_before = Pt(2)
    p_t.paragraph_format.space_after = Pt(2)
    p_t.paragraph_format.first_line_indent = Inches(0)
    p_t.paragraph_format.keep_with_next = True
    r_tt = p_t.add_run(hu_title)
    format_run(r_tt, font_name="Times New Roman", size_pt=11.0, bold=True)

    # Fila 1: 4 celdas sin combinar: Usuario: | Rol | Prioridad: | Nivel
    r1 = table.rows[1]
    p_u_lbl = r1.cells[0].paragraphs[0]
    p_u_lbl.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p_u_lbl.paragraph_format.line_spacing = 1.0
    p_u_lbl.paragraph_format.space_before = Pt(2)
    p_u_lbl.paragraph_format.space_after = Pt(2)
    p_u_lbl.paragraph_format.first_line_indent = Inches(0)
    p_u_lbl.paragraph_format.keep_with_next = True
    r_ul = p_u_lbl.add_run("Usuario:")
    format_run(r_ul, font_name="Times New Roman", size_pt=10.5, bold=True)

    p_u_val = r1.cells[1].paragraphs[0]
    p_u_val.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p_u_val.paragraph_format.line_spacing = 1.0
    p_u_val.paragraph_format.space_before = Pt(2)
    p_u_val.paragraph_format.space_after = Pt(2)
    p_u_val.paragraph_format.first_line_indent = Inches(0)
    p_u_val.paragraph_format.keep_with_next = True
    r_uv = p_u_val.add_run(user_role)
    format_run(r_uv, font_name="Times New Roman", size_pt=10.5)

    p_p_lbl = r1.cells[2].paragraphs[0]
    p_p_lbl.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p_p_lbl.paragraph_format.line_spacing = 1.0
    p_p_lbl.paragraph_format.space_before = Pt(2)
    p_p_lbl.paragraph_format.space_after = Pt(2)
    p_p_lbl.paragraph_format.first_line_indent = Inches(0)
    p_p_lbl.paragraph_format.keep_with_next = True
    r_pl = p_p_lbl.add_run("Prioridad:")
    format_run(r_pl, font_name="Times New Roman", size_pt=10.5, bold=True)

    p_p_val = r1.cells[3].paragraphs[0]
    p_p_val.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p_p_val.paragraph_format.line_spacing = 1.0
    p_p_val.paragraph_format.space_before = Pt(2)
    p_p_val.paragraph_format.space_after = Pt(2)
    p_p_val.paragraph_format.first_line_indent = Inches(0)
    p_p_val.paragraph_format.keep_with_next = True
    r_pv = p_p_val.add_run(priority)
    format_run(r_pv, font_name="Times New Roman", size_pt=10.5)

    # Fila 2: 4 celdas sin combinar: Puntos estimados: | Puntos | Iteracion: | Iteracion
    r2 = table.rows[2]
    p_pts_lbl = r2.cells[0].paragraphs[0]
    p_pts_lbl.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p_pts_lbl.paragraph_format.line_spacing = 1.0
    p_pts_lbl.paragraph_format.space_before = Pt(2)
    p_pts_lbl.paragraph_format.space_after = Pt(2)
    p_pts_lbl.paragraph_format.first_line_indent = Inches(0)
    p_pts_lbl.paragraph_format.keep_with_next = True
    r_ptsl = p_pts_lbl.add_run("Puntos estimados:")
    format_run(r_ptsl, font_name="Times New Roman", size_pt=10.5, bold=True)

    p_pts_val = r2.cells[1].paragraphs[0]
    p_pts_val.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p_pts_val.paragraph_format.line_spacing = 1.0
    p_pts_val.paragraph_format.space_before = Pt(2)
    p_pts_val.paragraph_format.space_after = Pt(2)
    p_pts_val.paragraph_format.first_line_indent = Inches(0)
    p_pts_val.paragraph_format.keep_with_next = True
    r_ptsv = p_pts_val.add_run(points)
    format_run(r_ptsv, font_name="Times New Roman", size_pt=10.5)

    p_it_lbl = r2.cells[2].paragraphs[0]
    p_it_lbl.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p_it_lbl.paragraph_format.line_spacing = 1.0
    p_it_lbl.paragraph_format.space_before = Pt(2)
    p_it_lbl.paragraph_format.space_after = Pt(2)
    p_it_lbl.paragraph_format.first_line_indent = Inches(0)
    p_it_lbl.paragraph_format.keep_with_next = True
    r_itl = p_it_lbl.add_run("Iteración:")
    format_run(r_itl, font_name="Times New Roman", size_pt=10.5, bold=True)

    p_it_val = r2.cells[3].paragraphs[0]
    p_it_val.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p_it_val.paragraph_format.line_spacing = 1.0
    p_it_val.paragraph_format.space_before = Pt(2)
    p_it_val.paragraph_format.space_after = Pt(2)
    p_it_val.paragraph_format.first_line_indent = Inches(0)
    p_it_val.paragraph_format.keep_with_next = True
    r_itv = p_it_val.add_run(iteration)
    format_run(r_itv, font_name="Times New Roman", size_pt=10.5)

    # Fila 3: Descripcion (Cols 0-3 combinadas)
    c_desc = table.rows[3].cells[0]
    c_desc.merge(table.rows[3].cells[1]).merge(table.rows[3].cells[2]).merge(table.rows[3].cells[3])
    p_desc = c_desc.paragraphs[0]
    p_desc.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p_desc.paragraph_format.line_spacing = 1.0
    p_desc.paragraph_format.space_before = Pt(2)
    p_desc.paragraph_format.space_after = Pt(2)
    p_desc.paragraph_format.first_line_indent = Inches(0)
    p_desc.paragraph_format.keep_with_next = True
    r_db = p_desc.add_run("Descripción: ")
    format_run(r_db, font_name="Times New Roman", size_pt=10.5, bold=True)
    r_dt = p_desc.add_run(description)
    format_run(r_dt, font_name="Times New Roman", size_pt=10.5)

    # Fila 4: Criterios de Aceptacion (Cols 0-3 combinadas)
    c_crit = table.rows[4].cells[0]
    c_crit.merge(table.rows[4].cells[1]).merge(table.rows[4].cells[2]).merge(table.rows[4].cells[3])
    p_crit_hdr = c_crit.paragraphs[0]
    p_crit_hdr.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p_crit_hdr.paragraph_format.line_spacing = 1.0
    p_crit_hdr.paragraph_format.space_before = Pt(2)
    p_crit_hdr.paragraph_format.space_after = Pt(2)
    p_crit_hdr.paragraph_format.first_line_indent = Inches(0)
    p_crit_hdr.paragraph_format.keep_with_next = True
    r_cb = p_crit_hdr.add_run("Criterios de aceptación:")
    format_run(r_cb, font_name="Times New Roman", size_pt=10.5, bold=True)

    for idx, item in enumerate(acceptance_criteria):
        p_item = c_crit.add_paragraph()
        p_item.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p_item.paragraph_format.line_spacing = 1.0
        p_item.paragraph_format.space_before = Pt(1)
        p_item.paragraph_format.space_after = Pt(1)
        p_item.paragraph_format.first_line_indent = Inches(0.15)
        p_item.paragraph_format.keep_with_next = (idx < len(acceptance_criteria) - 1)
        r_bullet = p_item.add_run("•  ")
        format_run(r_bullet, font_name="Times New Roman", size_pt=10.0, bold=True)
        r_txt = p_item.add_run(item)
        format_run(r_txt, font_name="Times New Roman", size_pt=10.0)

    return table


def add_figure_with_dual_mobile_table_and_note(
    doc,
    label_text: str,
    title_text: str,
    image_a_filename: str,
    image_b_filename: str,
    note_text: str,
    width_inches: float = 2.70,
):
    """
    Inserta una figura de par de capturas moviles verticales lado a lado (APA 7):
    1. Etiqueta (Negrita 12 pt) y titulo descriptivo (Cursiva 12 pt) arriba.
    2. Tabla invisible de 1 fila x 2 columnas (4,680 dxa cada una = 3.25 in / suma 9,360 dxa = 6.50 in).
       - Bordes en 'none'.
       - Celda izquierda: imagen A centrada a width=2.70 in.
       - Celda derecha: imagen B centrada a width=2.70 in.
    3. Nota explicativa abajo ('Nota.' en cursiva + texto regular 10.5 pt).
    """
    fig_a_path = FIGURES_DIR / image_a_filename
    fig_b_path = FIGURES_DIR / image_b_filename
    if not fig_a_path.exists():
        raise FileNotFoundError(f"Figura requerida no encontrada: {fig_a_path}")
    if not fig_b_path.exists():
        raise FileNotFoundError(f"Figura requerida no encontrada: {fig_b_path}")

    add_figure_label_and_title(doc, label_text, title_text)

    # Crear tabla invisible de 1 fila x 2 columnas
    table = doc.add_table(rows=1, cols=2)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False

    # tblPr
    tblPr = table._tbl.tblPr
    tblW = tblPr.first_child_found_in("w:tblW")
    if tblW is None:
        tblW = OxmlElement("w:tblW")
        tblPr.append(tblW)
    tblW.set(qn("w:w"), "9360")
    tblW.set(qn("w:type"), "dxa")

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

    # tblGrid
    tblGrid = table._tbl.tblGrid
    tblGrid.clear()
    for _ in range(2):
        gridCol = OxmlElement("w:gridCol")
        gridCol.set(qn("w:w"), "4680")
        tblGrid.append(gridCol)

    row = table.rows[0]
    make_row_cant_split(row)

    col_w_in = Inches(3.25)
    border_none = {"val": "none"}
    for c_idx, (cell, img_path) in enumerate([(row.cells[0], fig_a_path), (row.cells[1], fig_b_path)]):
        cell.width = col_w_in
        tcPr = cell._tc.get_or_add_tcPr()
        tcW = tcPr.get_or_add_tcW()
        tcW.set(qn("w:w"), "4680")
        tcW.set(qn("w:type"), "dxa")
        cell.vertical_alignment = WD_ALIGN_VERTICAL.TOP

        set_cell_borders(cell, top=border_none, bottom=border_none, left=border_none, right=border_none)
        set_cell_margins(cell, top=0, bottom=0, left=0, right=0)

        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.first_line_indent = Inches(0)
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(0)
        p.paragraph_format.line_spacing = 1.0
        p.paragraph_format.keep_with_next = True
        r = p.add_run()
        r.add_picture(str(img_path), width=Inches(width_inches))

    add_figure_note(doc, note_text)


def add_apa_bullet_item(doc, bold_lead: str, regular_text: str, space_before: float = 0, space_after: float = 2) -> Any:
    """
    Anade un elemento de lista tecnica en estilo APA 7 con sangria colgante:
    - Termino inicial en Negrita 12 pt seguido de descripcion en Regular 12 pt.
    - Interlineado doble (2.0).
    """
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.left_indent = Inches(0.75)
    p.paragraph_format.first_line_indent = Inches(-0.25)
    p.paragraph_format.line_spacing = 2.0
    p.paragraph_format.space_before = Pt(space_before)
    p.paragraph_format.space_after = Pt(space_after)

    r_b = p.add_run(f"- {bold_lead}: ")
    format_run(r_b, font_name="Times New Roman", size_pt=12.0, bold=True)
    r_t = p.add_run(regular_text)
    format_run(r_t, font_name="Times New Roman", size_pt=12.0, bold=False)
    return p


def add_apa_reference(
    doc,
    authors_and_year: str,
    italic_title: str,
    edition_and_source: str,
    space_before: float = 0,
    space_after: float = 4,
) -> Any:
    """
    Anade una referencia bibliografica en formato estricto APA 7ma Edicion:
    - Sangria francesa (hanging indent) de 0.5 pulgadas (left_indent = 0.5 in, first_line_indent = -0.5 in).
    - Interlineado doble (line_spacing = 2.0).
    - Tipografia Times New Roman 12 pt, con el titulo de la obra en cursiva.
    """
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.left_indent = Inches(0.5)
    p.paragraph_format.first_line_indent = Inches(-0.5)
    p.paragraph_format.line_spacing = 2.0
    p.paragraph_format.space_before = Pt(space_before)
    p.paragraph_format.space_after = Pt(space_after)

    r_auth = p.add_run(authors_and_year)
    format_run(r_auth, font_name="Times New Roman", size_pt=12.0, bold=False, italic=False)

    r_title = p.add_run(italic_title)
    format_run(r_title, font_name="Times New Roman", size_pt=12.0, bold=False, italic=True)

    r_src = p.add_run(edition_and_source)
    format_run(r_src, font_name="Times New Roman", size_pt=12.0, bold=False, italic=False)
    return p

