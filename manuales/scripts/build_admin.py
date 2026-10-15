#!/usr/bin/env python3
"""
manuales/scripts/build_admin.py
===============================
Generador del Manual de Usuario del Administrador (Plataforma Web de Escritorio) para AGRONEX.
Produce un archivo DOCX nativo de Microsoft Word con estilos formales,
campos dinamicos de TOC, lista de figuras, encabezados/pies de pagina,
tablas tecnicas y 13 figuras anotadas en resolucion de escritorio (1440x900).

Salida:
    manuales/Manual_Usuario_Administrador.docx
"""

import os
import sys
from pathlib import Path

import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

PROJECT_ROOT = Path(r"C:\Proyectos\agronex")
MANUALES_DIR = PROJECT_ROOT / "manuales"
ANNOTATED_DIR = MANUALES_DIR / "capturas" / "admin" / "annotated"
OUTPUT_DOCX_PATH = MANUALES_DIR / "Manual_Usuario_Administrador.docx"

# Paleta editorial institucional AGRONEX (Andean Botanical Precision)
COLOR_PRIMARY_DARK = RGBColor(12, 59, 36)      # #0C3B24 Verde bosque profundo
COLOR_PRIMARY = RGBColor(31, 107, 67)          # #1F6B43 Verde institucional palto Hass
COLOR_SECONDARY = RGBColor(46, 108, 181)       # #2E6CB5 Azul tecnico
COLOR_CHARCOAL = RGBColor(35, 43, 37)          # #232B25 Texto principal
COLOR_MUTED = RGBColor(111, 125, 113)          # #6F7D71 Texto secundario
COLOR_CALLOUT = RGBColor(220, 38, 38)          # #DC2626 Rojo carmesi de llamada
COLOR_HARVEST = RGBColor(162, 87, 0)           # #A25700 Ambar cosecha

FONT_NAME = "Calibri"

def set_cell_margins(cell, top=50, bottom=50, left=80, right=80):
    """Establece margenes interiores (padding) en dxa para celdas."""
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

def set_cell_borders(cell, top=None, bottom=None, left=None, right=None):
    """Aplica bordes OpenXML explicitos a una celda."""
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
            continue
        edge_el.set(qn("w:sz"), str(spec.get("sz", 4)))
        edge_el.set(qn("w:space"), "0")
        edge_el.set(qn("w:color"), spec.get("color", "D2D8D2"))

def set_cell_shading(cell, color_hex="F1F4F1"):
    """Aplica sombreado de fondo solido a la celda."""
    tcPr = cell._tc.get_or_add_tcPr()
    shd = tcPr.first_child_found_in("w:shd")
    if shd is None:
        shd = OxmlElement("w:shd")
        tcPr.append(shd)
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), color_hex)

def make_row_header(row):
    """Marca fila como cabecera repetible y no divisible."""
    trPr = row._tr.get_or_add_trPr()
    tblHeader = OxmlElement("w:tblHeader")
    trPr.append(tblHeader)
    cantSplit = OxmlElement("w:cantSplit")
    trPr.append(cantSplit)

def make_row_cant_split(row):
    """Evita division de fila en cambio de pagina."""
    trPr = row._tr.get_or_add_trPr()
    cantSplit = OxmlElement("w:cantSplit")
    trPr.append(cantSplit)

def add_heading_1(doc, text: str):
    """Inserta encabezado de Nivel 1 con formato corporativo."""
    p = doc.add_paragraph(style='Heading 1')
    p.paragraph_format.space_before = Pt(14)
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.keep_with_next = True
    pPr = p._p.get_or_add_pPr()
    outlineLvl = OxmlElement('w:outlineLvl')
    outlineLvl.set(qn('w:val'), '0')
    pPr.append(outlineLvl)

    run = p.runs[0] if p.runs else p.add_run(text)
    run.text = text
    run.font.name = FONT_NAME
    run.font.size = Pt(14)
    run.bold = True
    run.font.color.rgb = COLOR_PRIMARY_DARK
    return p

def add_heading_2(doc, text: str):
    """Inserta encabezado de Nivel 2."""
    p = doc.add_paragraph(style='Heading 2')
    p.paragraph_format.space_before = Pt(10)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.keep_with_next = True
    pPr = p._p.get_or_add_pPr()
    outlineLvl = OxmlElement('w:outlineLvl')
    outlineLvl.set(qn('w:val'), '1')
    pPr.append(outlineLvl)

    run = p.runs[0] if p.runs else p.add_run(text)
    run.text = text
    run.font.name = FONT_NAME
    run.font.size = Pt(11.5)
    run.bold = True
    run.font.color.rgb = COLOR_PRIMARY
    return p

def add_heading_3(doc, text: str):
    """Inserta encabezado de Nivel 3."""
    p = doc.add_paragraph(style='Heading 3')
    p.paragraph_format.space_before = Pt(7)
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.keep_with_next = True
    pPr = p._p.get_or_add_pPr()
    outlineLvl = OxmlElement('w:outlineLvl')
    outlineLvl.set(qn('w:val'), '2')
    pPr.append(outlineLvl)

    run = p.runs[0] if p.runs else p.add_run(text)
    run.text = text
    run.font.name = FONT_NAME
    run.font.size = Pt(10.5)
    run.bold = True
    run.font.color.rgb = COLOR_SECONDARY
    return p

def add_body_paragraph(doc, text: str, bold_prefix: str = "", space_after: float = 3.5):
    """Inserta parrafo de texto normal con prefijo en negrita opcional."""
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.line_spacing = 1.12

    if bold_prefix:
        r_pre = p.add_run(bold_prefix)
        r_pre.font.name = FONT_NAME
        r_pre.font.size = Pt(9.5)
        r_pre.bold = True
        r_pre.font.color.rgb = COLOR_CHARCOAL

    r_text = p.add_run(text)
    r_text.font.name = FONT_NAME
    r_text.font.size = Pt(9.5)
    r_text.font.color.rgb = COLOR_CHARCOAL
    return p

def add_bullet_item(doc, text: str, callout_num: int = None, step_prefix: str = ""):
    """Inserta elemento de lista con identificador numerico [Llamada X] y paso."""
    p = doc.add_paragraph(style='List Bullet')
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(2.0)
    p.paragraph_format.line_spacing = 1.08

    if callout_num is not None:
        r_badge = p.add_run(f"[Llamada {callout_num}] ")
        r_badge.font.name = FONT_NAME
        r_badge.font.size = Pt(9)
        r_badge.bold = True
        r_badge.font.color.rgb = COLOR_CALLOUT

    if step_prefix:
        r_step = p.add_run(step_prefix + " ")
        r_step.font.name = FONT_NAME
        r_step.font.size = Pt(9)
        r_step.bold = True
        r_step.font.color.rgb = COLOR_PRIMARY_DARK

    r_text = p.add_run(text)
    r_text.font.name = FONT_NAME
    r_text.font.size = Pt(9)
    r_text.font.color.rgb = COLOR_CHARCOAL
    return p

def add_callout_box(doc, text: str, title: str = "NOTA OPERATIVA"):
    """Inserta caja de aviso tecnico con barra lateral de color institucional."""
    t = doc.add_table(rows=1, cols=1)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    cell = t.rows[0].cells[0]
    cell.width = Inches(6.5)
    set_cell_margins(cell, top=60, bottom=60, left=100, right=80)
    set_cell_shading(cell, "F1F4F1")
    set_cell_borders(cell,
                     left={"val": "single", "sz": 16, "color": "1F6B43"},
                     top={"val": "single", "sz": 2, "color": "D2D8D2"},
                     right={"val": "single", "sz": 2, "color": "D2D8D2"},
                     bottom={"val": "single", "sz": 2, "color": "D2D8D2"})
    p = cell.paragraphs[0]
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(0)
    p.paragraph_format.line_spacing = 1.08

    r_title = p.add_run(f"[{title}] ")
    r_title.font.name = FONT_NAME
    r_title.font.size = Pt(8.5)
    r_title.bold = True
    r_title.font.color.rgb = COLOR_PRIMARY_DARK

    r_txt = p.add_run(text)
    r_txt.font.name = FONT_NAME
    r_txt.font.size = Pt(8.5)
    r_txt.font.color.rgb = COLOR_CHARCOAL

    p_after = doc.add_paragraph()
    p_after.paragraph_format.space_before = Pt(0)
    p_after.paragraph_format.space_after = Pt(3)

def add_desktop_procedure_figure(doc, img_filename: str, fig_num: int, title: str, callouts: list):
    """Inserta captura de escritorio anotada con leyenda y secuencia paso a paso."""
    img_path = ANNOTATED_DIR / img_filename
    if not img_path.exists():
        print(f"[AVISO] No se encontro {img_path}")
        return

    # 1. Parrafo con la imagen centrada
    p_img = doc.add_paragraph()
    p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_img.paragraph_format.space_before = Pt(4)
    p_img.paragraph_format.space_after = Pt(2)
    p_img.paragraph_format.keep_with_next = True

    # Escala horizontal calibrada: ancho de 5.8 pulgadas (altura ~3.62 pulgadas)
    run_img = p_img.add_run()
    run_img.add_picture(str(img_path), width=Inches(5.8))

    # 2. Leyenda formal de Figura
    p_cap = doc.add_paragraph()
    p_cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_cap.paragraph_format.space_before = Pt(2)
    p_cap.paragraph_format.space_after = Pt(4)
    p_cap.paragraph_format.keep_with_next = True

    r_lbl = p_cap.add_run(f"Figura {fig_num}. ")
    r_lbl.font.name = FONT_NAME
    r_lbl.font.size = Pt(9)
    r_lbl.bold = True
    r_lbl.font.color.rgb = COLOR_PRIMARY_DARK

    r_title = p_cap.add_run(title)
    r_title.font.name = FONT_NAME
    r_title.font.size = Pt(9)
    r_title.italic = True
    r_title.font.color.rgb = COLOR_CHARCOAL

    # 3. Encabezado de secuencia de operacion
    p_desc = doc.add_paragraph()
    p_desc.paragraph_format.space_before = Pt(2)
    p_desc.paragraph_format.space_after = Pt(2)
    p_desc.paragraph_format.keep_with_next = True
    r_desc = p_desc.add_run("Secuencia de operacion paso a paso:")
    r_desc.font.name = FONT_NAME
    r_desc.font.size = Pt(9)
    r_desc.bold = True
    r_desc.font.color.rgb = COLOR_PRIMARY_DARK

    for n, step_lbl, desc in callouts:
        add_bullet_item(doc, desc, callout_num=n, step_prefix=step_lbl)

def add_elements_summary_table(doc, elements: list):
    """Genera tabla resumen de los componentes destacados en la figura."""
    p_t = doc.add_paragraph()
    p_t.paragraph_format.space_before = Pt(4)
    p_t.paragraph_format.space_after = Pt(2)
    p_t.paragraph_format.keep_with_next = True
    r_t = p_t.add_run("Elementos y controles de interfaz:")
    r_t.font.name = FONT_NAME
    r_t.font.size = Pt(8.5)
    r_t.bold = True
    r_t.font.color.rgb = COLOR_PRIMARY_DARK

    t = doc.add_table(rows=1, cols=3)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    make_row_header(t.rows[0])

    col_headers = ["Llamada", "Elemento de Control", "Accion Operativa y Descripcion"]
    col_widths = [Inches(1.0), Inches(2.0), Inches(3.5)]

    hdr_cells = t.rows[0].cells
    for i, title in enumerate(col_headers):
        hdr_cells[i].text = title
        set_cell_shading(hdr_cells[i], "E6F1EA")
        set_cell_margins(hdr_cells[i], top=40, bottom=40, left=60, right=60)
        set_cell_borders(hdr_cells[i],
                         top={"val": "single", "sz": 4, "color": "1F6B43"},
                         bottom={"val": "single", "sz": 4, "color": "1F6B43"})
        p = hdr_cells[i].paragraphs[0]
        if i == 0:
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.runs[0].font.name = FONT_NAME
        p.runs[0].font.size = Pt(8.5)
        p.runs[0].bold = True
        p.runs[0].font.color.rgb = COLOR_PRIMARY_DARK

    for n, name, desc in elements:
        row = t.add_row()
        make_row_cant_split(row)
        cells = row.cells
        cells[0].text = f"Llamada {n}"
        cells[1].text = name
        cells[2].text = desc

        for i in range(3):
            set_cell_margins(cells[i], top=35, bottom=35, left=60, right=60)
            set_cell_borders(cells[i], bottom={"val": "single", "sz": 2, "color": "D2D8D2"})
            p = cells[i].paragraphs[0]
            if i == 0:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                p.runs[0].bold = True
                p.runs[0].font.color.rgb = COLOR_CALLOUT
            elif i == 1:
                p.runs[0].bold = True
                p.runs[0].font.color.rgb = COLOR_CHARCOAL
            else:
                p.runs[0].font.color.rgb = COLOR_CHARCOAL
            p.runs[0].font.name = FONT_NAME
            p.runs[0].font.size = Pt(8.5)

    p_post = doc.add_paragraph()
    p_post.paragraph_format.space_before = Pt(0)
    p_post.paragraph_format.space_after = Pt(4)

def add_page_number_to_section(section):
    """Inserta el campo dinamico de numeracion de pagina en el pie."""
    footer = section.footer
    p = footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(0)

    r_left = p.add_run("AGRONEX - Manual de Usuario del Administrador  |  ")
    r_left.font.name = FONT_NAME
    r_left.font.size = Pt(8.5)
    r_left.font.color.rgb = COLOR_MUTED

    r_pag = p.add_run("Pagina ")
    r_pag.font.name = FONT_NAME
    r_pag.font.size = Pt(8.5)
    r_pag.font.color.rgb = COLOR_MUTED

    fldSimple = OxmlElement("w:fldSimple")
    fldSimple.set(qn("w:instr"), "PAGE")
    r = OxmlElement("w:r")
    rPr = OxmlElement("w:rPr")
    rFonts = OxmlElement("w:rFonts")
    rFonts.set(qn("w:ascii"), FONT_NAME)
    rFonts.set(qn("w:hAnsi"), FONT_NAME)
    rPr.append(rFonts)
    sz = OxmlElement("w:sz")
    sz.set(qn("w:val"), "17")  # 8.5 pt
    rPr.append(sz)
    r.append(rPr)
    fldSimple.append(r)
    p._p.append(fldSimple)

def add_header_to_section(section):
    """Inserta encabezado superior corporativo sutil."""
    header = section.header
    p = header.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(0)

    r = p.add_run("SISTEMA AGRONEX  -  CONSOLA DE ADMINISTRACION Y CONTROL TERRITORIAL")
    r.font.name = FONT_NAME
    r.font.size = Pt(8.5)
    r.font.color.rgb = COLOR_MUTED

def add_toc_field(doc):
    """Inserta el campo dinamico TOC de Word."""
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(4)
    run = p.add_run()

    fldChar1 = OxmlElement('w:fldChar')
    fldChar1.set(qn('w:fldCharType'), 'begin')
    instrText = OxmlElement('w:instrText')
    instrText.set(qn('xml:space'), 'preserve')
    instrText.text = 'TOC \\o "1-3" \\h \\z \\u'
    fldChar2 = OxmlElement('w:fldChar')
    fldChar2.set(qn('w:fldCharType'), 'separate')
    fldChar3 = OxmlElement('w:fldChar')
    fldChar3.set(qn('w:fldCharType'), 'end')

    run._r.append(fldChar1)
    run._r.append(instrText)
    run._r.append(fldChar2)
    run._r.append(fldChar3)

def add_tof_field(doc):
    """Inserta el campo dinamico de Lista de Figuras de Word."""
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(4)
    run = p.add_run()

    fldChar1 = OxmlElement('w:fldChar')
    fldChar1.set(qn('w:fldCharType'), 'begin')
    instrText = OxmlElement('w:instrText')
    instrText.set(qn('xml:space'), 'preserve')
    instrText.text = 'TOC \\c "Figura" \\h \\z'
    fldChar2 = OxmlElement('w:fldChar')
    fldChar2.set(qn('w:fldCharType'), 'separate')
    fldChar3 = OxmlElement('w:fldChar')
    fldChar3.set(qn('w:fldCharType'), 'end')

    run._r.append(fldChar1)
    run._r.append(instrText)
    run._r.append(fldChar2)
    run._r.append(fldChar3)

def build_admin_manual():
    print("=== Iniciando generacion del Manual de Usuario del Administrador (DOCX) ===")
    doc = docx.Document()

    # Configuracion de pagina Carta con margenes de 1 pulgada
    for sec in doc.sections:
        sec.page_width = Inches(8.5)
        sec.page_height = Inches(11.0)
        sec.top_margin = Inches(1.0)
        sec.bottom_margin = Inches(1.0)
        sec.left_margin = Inches(1.0)
        sec.right_margin = Inches(1.0)
        sec.different_first_page_header_footer = True
        add_header_to_section(sec)
        add_page_number_to_section(sec)

    # =========================================================================
    # PORTADA CORPORATIVA
    # =========================================================================
    p_pre = doc.add_paragraph()
    p_pre.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_pre.paragraph_format.space_before = Pt(80)
    p_pre.paragraph_format.space_after = Pt(12)
    r_pre = p_pre.add_run("SISTEMA AGRONEX")
    r_pre.font.name = FONT_NAME
    r_pre.font.size = Pt(14)
    r_pre.bold = True
    r_pre.font.color.rgb = COLOR_PRIMARY

    p_title = doc.add_paragraph()
    p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_title.paragraph_format.space_before = Pt(0)
    p_title.paragraph_format.space_after = Pt(12)
    r_title = p_title.add_run("MANUAL DE USUARIO DEL ADMINISTRADOR")
    r_title.font.name = FONT_NAME
    r_title.font.size = Pt(24)
    r_title.bold = True
    r_title.font.color.rgb = COLOR_PRIMARY_DARK

    p_sub = doc.add_paragraph()
    p_sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_sub.paragraph_format.space_before = Pt(0)
    p_sub.paragraph_format.space_after = Pt(28)
    r_sub = p_sub.add_run("Consola Web de Gestion Territorial, Trazabilidad QR e Investigacion Cientifica\nCultivo de Palto Hass (Persea americana Mill.)")
    r_sub.font.name = FONT_NAME
    r_sub.font.size = Pt(13)
    r_sub.font.color.rgb = COLOR_CHARCOAL

    p_line = doc.add_paragraph()
    p_line.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_line.paragraph_format.space_before = Pt(0)
    p_line.paragraph_format.space_after = Pt(75)
    r_line = p_line.add_run("____________________________________________________")
    r_line.font.name = FONT_NAME
    r_line.font.size = Pt(10)
    r_line.font.color.rgb = COLOR_PRIMARY

    p_meta = doc.add_paragraph()
    p_meta.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_meta.paragraph_format.space_before = Pt(0)
    p_meta.paragraph_format.space_after = Pt(4)
    r_meta1 = p_meta.add_run("Ambito Territorial: ")
    r_meta1.bold = True
    r_meta1.font.color.rgb = COLOR_PRIMARY_DARK
    p_meta.add_run("Distrito de Andarapa, Andahuaylas, Apurimac, Peru\n")
    r_meta2 = p_meta.add_run("Entorno Operativo: ")
    r_meta2.bold = True
    r_meta2.font.color.rgb = COLOR_PRIMARY_DARK
    p_meta.add_run("Consola Web de Escritorio (Resolucion de Pantalla 1440x900 px o superior)\n")
    r_meta3 = p_meta.add_run("Modulos de Consola: ")
    r_meta3.bold = True
    r_meta3.font.color.rgb = COLOR_PRIMARY_DARK
    p_meta.add_run("Padron, Parcelas, Lotes QR, Usuarios RBAC, Investigacion SPSS, Configuracion y Telemetria\n")
    r_meta4 = p_meta.add_run("Version Oficial: ")
    r_meta4.bold = True
    r_meta4.font.color.rgb = COLOR_PRIMARY_DARK
    p_meta.add_run("1.0  |  Fecha de Edicion: Octubre 2026")

    doc.add_page_break()

    # =========================================================================
    # CONTROL DE VERSIONES
    # =========================================================================
    add_heading_1(doc, "Control de Versiones y Aprobaciones")
    add_body_paragraph(
        doc,
        "El presente documento recoge la especificacion de operacion del manual de usuario para la consola administrativa "
        "de escritorio del sistema AGRONEX. Toda modificacion futura en la interfaz grafica, reglas agronomicas o "
        "modulos cientificos debera ser consignada formalmente en la tabla de control historico que se presenta a continuacion."
    )

    t_ver = doc.add_table(rows=1, cols=5)
    t_ver.alignment = WD_TABLE_ALIGNMENT.CENTER
    make_row_header(t_ver.rows[0])

    headers = ["Version", "Fecha", "Autor / Responsable", "Descripcion del Cambio", "Estado"]
    col_widths = [Inches(0.8), Inches(1.0), Inches(1.5), Inches(2.2), Inches(1.0)]

    hdr_cells = t_ver.rows[0].cells
    for i, title in enumerate(headers):
        hdr_cells[i].text = title
        set_cell_shading(hdr_cells[i], "E6F1EA")
        set_cell_margins(hdr_cells[i], top=60, bottom=60, left=80, right=80)
        set_cell_borders(hdr_cells[i],
                         top={"val": "single", "sz": 6, "color": "1F6B43"},
                         bottom={"val": "single", "sz": 6, "color": "1F6B43"})
        p = hdr_cells[i].paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.runs[0].font.name = FONT_NAME
        p.runs[0].font.size = Pt(9.5)
        p.runs[0].bold = True
        p.runs[0].font.color.rgb = COLOR_PRIMARY_DARK

    version_data = [
        ("1.0", "15/10/2026", "Equipo de Desarrollo AGRONEX",
         "Version inicial oficial para escritorio: padron territorial, catastro de parcelas, pasaportes QR, gobernanza RBAC, matriz cientifica SPSS y telemetria.", "Aprobado")
    ]

    for row_data in version_data:
        row = t_ver.add_row()
        make_row_cant_split(row)
        for i, val in enumerate(row_data):
            cell = row.cells[i]
            cell.text = val
            set_cell_margins(cell, top=50, bottom=50, left=80, right=80)
            set_cell_borders(cell, bottom={"val": "single", "sz": 4, "color": "D2D8D2"})
            p = cell.paragraphs[0]
            if i in (0, 1, 4):
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p.runs[0].font.name = FONT_NAME
            p.runs[0].font.size = Pt(9)
            p.runs[0].font.color.rgb = COLOR_CHARCOAL

    doc.add_page_break()

    # =========================================================================
    # INDICE DE CONTENIDOS (TOC)
    # =========================================================================
    add_heading_1(doc, "Indice General")
    add_body_paragraph(
        doc,
        "La estructura documental de este manual cubre la totalidad de procedimientos tecnicos y administrativos "
        "requeridos para la supervision territorial de la cadena de valor del palto Hass en Andarapa."
    )
    add_toc_field(doc)

    doc.add_page_break()

    # =========================================================================
    # LISTA DE FIGURAS
    # =========================================================================
    add_heading_1(doc, "Lista de Figuras")
    add_body_paragraph(
        doc,
        "Todas las figuras incluidas en este manual corresponden a capturas reales de la aplicacion web de escritorio "
        "en resolucion de 1440x900 puntos, procesadas con recuadros tecnicos y marcadores numerados de llamada [Llamada N] "
        "para una correlacion exacta con la secuencia de operacion."
    )

    figures_list = [
        ("Figura 1. Pantalla de inicio de sesion en entorno de escritorio y credenciales administrativas", "7"),
        ("Figura 2. Consola Territorial y Panel General con metricas clave y auditoria de campo", "9"),
        ("Figura 3. Padron territorial de productores agricolas y controles de busqueda catastral", "11"),
        ("Figura 4. Catastro georreferenciado de parcelas y verificacion de altitud segun norma RN-04", "13"),
        ("Figura 5. Administracion de lotes de palto Hass, densidad y pasaportes digitales QR", "15"),
        ("Figura 6. Modal oficial de Pasaporte Digital QR con estandar ISO/IEC 18004 y ficha tecnica", "17"),
        ("Figura 7. Gestion de usuarios, asignacion de roles RBAC y restablecimiento de credenciales", "19"),
        ("Figura 8. Modulo de investigacion cientifica con matriz Pretest/Postest y exportacion SPSS", "21"),
        ("Figura 9. Panel de configuracion del sistema, modo de entorno y pausa de mantenimiento", "23"),
        ("Figura 10. Telemetria de servidores Bun/Hono, PostgreSQL 17 y latencia de red en tiempo real", "25"),
        ("Figura 11. Ficha publica de trazabilidad del lote con mapa satelital y especificaciones RN-03", "27"),
        ("Figura 12. Modal de inspeccion de evidencia fotografica con metadatos tecnicos de auditoria", "29"),
        ("Figura 13. Dialogo modal de confirmacion y advertencia para cierre de sesion seguro", "31")
    ]

    for title, pg in figures_list:
        p_row = doc.add_paragraph()
        p_row.paragraph_format.space_before = Pt(2)
        p_row.paragraph_format.space_after = Pt(2)
        pPr = p_row._p.get_or_add_pPr()
        tabs = OxmlElement('w:tabs')
        tab = OxmlElement('w:tab')
        tab.set(qn('w:val'), 'right')
        tab.set(qn('w:leader'), 'dot')
        tab.set(qn('w:pos'), '9360')
        tabs.append(tab)
        pPr.append(tabs)

        r_t = p_row.add_run(title)
        r_t.font.name = FONT_NAME
        r_t.font.size = Pt(9.5)
        r_t.font.color.rgb = COLOR_CHARCOAL

        r_tab = p_row.add_run("\t")
        r_tab.font.name = FONT_NAME

        r_p = p_row.add_run(pg)
        r_p.font.name = FONT_NAME
        r_p.font.size = Pt(9.5)
        r_p.bold = True
        r_p.font.color.rgb = COLOR_PRIMARY_DARK

    doc.add_page_break()

    # =========================================================================
    # SECCION 1: INTRODUCCION
    # =========================================================================
    add_heading_1(doc, "1. Introduccion a la Consola Administrativa AGRONEX")

    add_heading_2(doc, "1.1 Proposito del Documento")
    add_body_paragraph(
        doc,
        "El proposito de este manual es proporcionar una guia exhaustiva y sistematica para la operacion de la consola "
        "administrativa de AGRONEX en entorno de escritorio. A traves de este documento, los ingenieros supervisores, "
        "administradores agricolas, auditores de certificacion y directores tecnicos aprenderan a gestionar el padron "
        "de productores, fiscalizar el catastro de parcelas georreferenciadas, supervisar la emision de pasaportes QR, "
        "gobernar los privilegios de usuarios mediante el modelo RBAC, analizar los indicadores experimentales de la tesis "
        "y configurar los parametros globales de la infraestructura tecnologica."
    )

    add_heading_2(doc, "1.2 Alcance del Sistema")
    add_body_paragraph(
        doc,
        "La consola web de escritorio representa el centro de comando y control territorial de AGRONEX. Abarca la consolidacion "
        "centralizada de datos transmitidos por la aplicacion movil desde el campo, la validacion en tiempo real de estandares "
        "fitosanitarios y de exportacion, la generacion automatica de matrices estadisticas compatibles con IBM SPSS Statistics "
        "para contrastacion de hipotesis, la administracion de pasaportes de trazabilidad publica conforme al estandar ISO/IEC 18004 "
        "y el monitoreo continuo de telemetria sobre el servidor Bun/Hono y la base de datos PostgreSQL 17."
    )

    add_heading_2(doc, "1.3 Publico Objetivo y Perfiles de Administracion")
    add_body_paragraph(
        doc,
        "Este documento esta orientado especificamente a los siguientes perfiles institucionales:"
    )
    add_bullet_item(doc, "Ingeniero Administrador Agricola: Responsable de la gestion integral del padron, aprobacion de lotes y supervision agronimica.", step_prefix="Perfil Principal:")
    add_bullet_item(doc, "Auditor Fitosanitario y de Certificacion: Encargado de verificar el cumplimiento de Buenas Practicas Agricolas (BPA), certificacion SENASA y estandares de exportacion.", step_prefix="Perfil Auditor:")
    add_bullet_item(doc, "Investigador / Tesista: Responsable del analisis estadistico de las variables de investigacion (VD Gestion Agricola, VI Sistema QR y Escala de Usabilidad SUS).", step_prefix="Perfil Cientifico:")
    add_bullet_item(doc, "Administrador Tecnologico / DevOps: Encargado de la supervision de telemetria, modos de mantenimiento, latencia de red y persistencia transaccional.", step_prefix="Perfil Tecnico:")

    add_heading_2(doc, "1.4 Requisitos del Sistema y Ergonomia en Escritorio")
    add_body_paragraph(
        doc,
        "Para una visualizacion y rendimiento optimos de la consola territorial, la estacion de trabajo del administrador "
        "debe cumplir con las siguientes especificaciones tecnicas:"
    )
    add_bullet_item(doc, "Resolucion de pantalla recomendada: Minimo 1440x900 puntos (proporcion 16:10 o 16:9) con escala al 100%.")
    add_bullet_item(doc, "Navegador web compatible: Google Chrome (version 120 o superior), Microsoft Edge, Mozilla Firefox o Safari.")
    add_bullet_item(doc, "Hardware recomendado: Procesador con velocidad minima de 2.0 GHz, 4 GB de memoria RAM y conexion de red estable.")
    add_bullet_item(doc, "Soporte de Entrada: Teclado estandar y dispositivo apuntador (raton o panel tactil de alta precision).")
    add_bullet_item(doc, "Diseño Responsivo: Para anchos de pantalla iguales o superiores a 1024 puntos, el sistema activa la barra lateral fija (DesktopSidebar) de 260 puntos con navegacion permanente.")

    add_heading_2(doc, "1.5 Convenciones Visuales y Reglas de Negocio Agronómico")
    add_body_paragraph(
        doc,
        "En este manual, cada procedimiento se encuentra ilustrado con una captura de pantalla real del sistema, en la cual "
        "se senalan los puntos de interaccion mediante recuadros de color rojo carmesi y circulos numerados correlativos "
        "(ejemplo: [Llamada 1]). Asimismo, la consola administrativa vela por el cumplimiento estricto de las cinco reglas "
        "de negocio agronomico aprobadas para el cultivo de palto Hass en Andarapa:"
    )

    t_rn = doc.add_table(rows=1, cols=3)
    t_rn.alignment = WD_TABLE_ALIGNMENT.CENTER
    make_row_header(t_rn.rows[0])

    rn_headers = ["Regla", "Denominacion Oficial", "Descripcion y Efecto Operativo en la Consola"]
    rn_widths = [Inches(1.0), Inches(2.0), Inches(3.5)]

    rn_hdr_cells = t_rn.rows[0].cells
    for i, title in enumerate(rn_headers):
        rn_hdr_cells[i].text = title
        set_cell_shading(rn_hdr_cells[i], "E6F1EA")
        set_cell_margins(rn_hdr_cells[i], top=50, bottom=50, left=80, right=80)
        set_cell_borders(rn_hdr_cells[i],
                         top={"val": "single", "sz": 6, "color": "1F6B43"},
                         bottom={"val": "single", "sz": 6, "color": "1F6B43"})
        p = rn_hdr_cells[i].paragraphs[0]
        if i == 0:
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.runs[0].font.name = FONT_NAME
        p.runs[0].font.size = Pt(9.5)
        p.runs[0].bold = True
        p.runs[0].font.color.rgb = COLOR_PRIMARY_DARK

    rn_data = [
        ("RN-01", "Inmutabilidad del Codigo de Lote y Token QR",
         "El codigo catastral del lote (ejemplo: LOTE-AND-001) y su token criptografico UUID v4 son estrictamente inmutables una vez creados para asegurar la cadena de custodia digital."),
        ("RN-02", "Prohibicion de Fechas Futuras en Labores",
         "El sistema rechaza cualquier registro de labor cuya fecha sea posterior a la fecha actual del servidor en la zona horaria America/Lima."),
        ("RN-03", "Estandar Exportable de Materia Seca (>= 21.5%)",
         "Para lotes destinados a exportacion internacional, el porcentaje de materia seca (% MS) medido en laboratorio de campo debe ser mayor o igual a 21.5%."),
        ("RN-04", "Rango Altitudinal Andino (2,000 a 3,800 m s.n.m.)",
         "El catastro georreferenciado exige que toda parcela del distrito de Andarapa este emplazada en el rango altitudinal valido de 2,000 a 3,800 metros sobre el nivel del mar."),
        ("RN-05", "Anulacion Logica de Lotes con Historial",
         "Los lotes con registros historicos de labores o evidencias jamas se eliminan fisicamente; el administrador solo puede aplicar anulacion logica (ELIMINADO_LOGICO).")
    ]

    for r_code, r_name, r_desc in rn_data:
        row = t_rn.add_row()
        make_row_cant_split(row)
        for i, val in enumerate([r_code, r_name, r_desc]):
            cell = row.cells[i]
            cell.text = val
            set_cell_margins(cell, top=45, bottom=45, left=80, right=80)
            set_cell_borders(cell, bottom={"val": "single", "sz": 4, "color": "D2D8D2"})
            p = cell.paragraphs[0]
            if i == 0:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                p.runs[0].bold = True
            p.runs[0].font.name = FONT_NAME
            p.runs[0].font.size = Pt(9)
            p.runs[0].font.color.rgb = COLOR_CHARCOAL

    doc.add_page_break()

    # =========================================================================
    # SECCION 2: ACCESO E INICIO DE SESION
    # =========================================================================
    add_heading_1(doc, "2. Acceso y Autenticacion Administrativa")
    add_body_paragraph(
        doc,
        "La consola administrativa de AGRONEX implementa un esquema de autenticacion robusto basado en el Documento Nacional "
        "de Identidad (DNI) y contrasenas con cifrado irreversible mediante algoritmo bcrypt (10 rondas de salt). "
        "El acceso se encuentra restringido a usuarios que posean formalmente el rol institucional ADMIN en el catalogo RBAC."
    )

    add_heading_2(doc, "Procedimiento 1: Autenticacion en la Consola Web de Escritorio")
    add_body_paragraph(
        doc,
        "Para iniciar sesion como administrador en una computadora de escritorio o estacion de trabajo, siga la secuencia "
        "operativa senalada en la Figura 1:"
    )

    callouts_p1 = [
        (1, "Paso 1 - Documento de Identidad:", "Haga clic en la casilla 'Documento de Identidad (DNI)' e introduzca los 8 digitos de su documento asignado (ejemplo: 10000001). El campo cuenta con validacion numerica instantanea."),
        (2, "Paso 2 - Contrasena de Acceso:", "Haga clic en la casilla 'Contrasena' e ingrese su clave secreta autorizada. Por motivos de seguridad y privacidad visual, los caracteres se mostraran enmascarados con puntos de proteccion."),
        (3, "Paso 3 - Ejecucion de Ingreso:", "Presione el boton verde principal 'Ingresar al Sistema'. El sistema validara sus credenciales ante el backend VPS Hono y emitira un token JWT firmado criptograficamente con una vigencia de 8 horas."),
        (4, "Paso 4 - Acceso Rapido de Pruebas:", "En entornos de capacitacion, auditoria interna o demostracion cientifica, puede pulsar el boton secundario 'Administrador' para cargar automaticamente las credenciales maestras autorizadas.")
    ]
    add_desktop_procedure_figure(doc, "01-login.png", 1,
                                 "Pantalla de inicio de sesion en entorno de escritorio y credenciales administrativas",
                                 callouts_p1)

    elem_p1 = [
        (1, "Campo DNI", "Entrada de texto restringida a 8 digitos numericos con validacion de formato de identidad peruano."),
        (2, "Campo Contrasena", "Entrada protegida con mascara visual y soporte de visualizacion segura mediante icono de ojo."),
        (3, "Boton Ingresar", "Disparador de la peticion HTTP POST /api/auth/login hacia el servidor central."),
        (4, "Acceso Rapido Admin", "Control ergonomico de prueba que agiliza la autenticacion en sesiones de capacitacion.")
    ]
    add_elements_summary_table(doc, elem_p1)

    add_callout_box(
        doc,
        "Por politica de seguridad institucional, nunca comparta su clave de administrador ni la almacene en documentos "
        "de texto sin cifrar. Si sospecha que su contrasena ha sido vulnerada, restablezcala inmediatamente desde el modulo de Usuarios.",
        "AVISO DE SEGURIDAD OPERATIVA"
    )

    doc.add_page_break()

    # =========================================================================
    # SECCION 3: CONSOLA TERRITORIAL Y PANEL GENERAL
    # =========================================================================
    add_heading_1(doc, "3. Consola Territorial y Panel General")
    add_body_paragraph(
        doc,
        "Una vez completada la autenticacion, el sistema despliega el Panel General de la Consola Territorial. "
        "Esta vista centraliza los indicadores clave de rendimiento (KPI), el resumen de productividad del distrito de Andarapa, "
        "el acceso a los modulos laterales y la auditoria en tiempo real de las labores capturadas en campo."
    )

    add_heading_2(doc, "Procedimiento 2: Navegacion y Supervision Territorial Ejecutiva")
    add_body_paragraph(
        doc,
        "Para realizar la supervision integral del valle agricola y consultar el estado operativo, ejecute las acciones "
        "senialadas en la Figura 2:"
    )

    callouts_p2 = [
        (1, "Paso 1 - Barra Lateral Ejecutiva (DesktopSidebar):", "Utilice la barra vertical fija izquierda de 260 puntos para desplazarse de forma instantanea entre los modulos del sistema: Panel General, Productores, Parcelas, Lotes y Codigos QR, Usuarios y Accesos, Configuracion y Modulo de Tesis (SPSS)."),
        (2, "Paso 2 - Telemetria Territorial de Cabecera:", "Verifique en la barra superior el indicador ambiental de Andarapa a 2,850 m s.n.m., el estado climatico actual y el distintivo de conectividad 'En vivo', acompanado del boton de sincronizacion manual inmediata."),
        (3, "Paso 3 - Cuadricula de Metricas Clave (KPI):", "Examine las cuatro tarjetas ejecutivas principales: 14 Productores activos, 1 Parcela georreferenciada (1.25 ha totales), 320 Arboles Hass en produccion y 23.4% de Materia Seca promedio (cumplimiento pleno de la norma RN-03)."),
        (4, "Paso 4 - Secciones Operativas y Auditoria de Campo:", "Consulte en la zona central el listado sintetico del Padron Territorial con accesos directos y, a su derecha, la bitacora de Auditoria de Campo con los registros de cosecha y labores ingresados recientemente.")
    ]
    add_desktop_procedure_figure(doc, "02-panel.png", 2,
                                 "Consola Territorial y Panel General con metricas clave y auditoria de campo",
                                 callouts_p2)

    elem_p2 = [
        (1, "DesktopSidebar Fijo", "Menu lateral de 260 px con navegacion accesible, perfil institucional del administrador y selector de tema claro/oscuro."),
        (2, "Cabecera Territorial", "Telemetria distrital con altitud, temperatura local, condicion de sincronizacion y selector de campaña 2026."),
        (3, "Tarjetas de KPI", "Indicadores cuantitativos consolidados de productores, extension en hectareas, masa arborea y porcentaje de materia seca."),
        (4, "Auditoria en Vivo", "Modulo interactivo que refleja las labores reportadas por los productores con boton de auditoria detallada.")
    ]
    add_elements_summary_table(doc, elem_p2)

    add_callout_box(
        doc,
        "La informacion exhibida en los KPI proviene de una agregacion reactiva sobre la base de datos central. "
        "Cuando un productor transmite una nueva labor desde campo mediante la sincronizacion por lotes, los contadores se actualizan sin requerir recarga manual de la pagina.",
        "SINCRONIZACION REACTIVA"
    )

    doc.add_page_break()

    # =========================================================================
    # SECCION 4: GESTION DEL PADRON DE PRODUCTORES
    # =========================================================================
    add_heading_1(doc, "4. Gestion del Padron de Productores Agricolas")
    add_body_paragraph(
        doc,
        "El modulo de Productores constituye el registro maestro territorial de los agricultores de palto Hass empadronados "
        "en las comunidades del distrito de Andarapa. Desde esta interfaz se fiscalizan los datos catastrales, la condicion de "
        "actividad de cada productor y su asignacion de parcelas cultivadas."
    )

    add_heading_2(doc, "Procedimiento 3: Administracion, Busqueda y Filtrado del Padron")
    add_body_paragraph(
        doc,
        "Para localizar a un productor, examinar su ficha catastral o dar de alta a un nuevo agricultor, siga las instrucciones "
        "ilustradas en la Figura 3:"
    )

    callouts_p3 = [
        (1, "Paso 1 - Registro de Nuevo Productor:", "Presione el boton verde '+ Nuevo' ubicado en la esquina superior derecha para desplegar el formulario de empadronamiento territorial (DNI, nombres completos, comunidad de residencia y telefono de contacto)."),
        (2, "Paso 2 - Monitor de Padron y Comunidades:", "Revise los contadores de padron que indican el total de 14 productores registrados (14 activos) distribuidos a traves de 5 comunidades andinas clave."),
        (3, "Paso 3 - Buscador Textual y Filtros por Comunidad:", "Escriba el nombre, DNI o sector en la caja de busqueda, o presione las etiquetas de filtro rapido: 'Todos', 'Activos (14)', 'Huancas', 'Chuspi', 'Andarapa Centro', 'Tullpay' o 'Illanya' para aislar cuadrillas territoriales."),
        (4, "Paso 4 - Acciones Catastrales sobre el Productor:", "En cada fila de la tabla, emplee los botones de accion correspondientes: 'Ver Ficha' para examinar las parcelas asociadas, 'Editar' para actualizar telefonos o comunidad, o 'Baja' para suspender el acceso.")
    ]
    add_desktop_procedure_figure(doc, "03-productores.png", 3,
                                 "Padron territorial de productores agricolas y controles de busqueda catastral",
                                 callouts_p3)

    elem_p3 = [
        (1, "Boton '+ Nuevo'", "Abre el asistente modal para registrar un agricultor con validacion de DNI unico ante la base de datos."),
        (2, "Indicadores de Padron", "Tarjetas cuantitativas de productores totales, activos, parcelas vinculadas y comunidades organizadas."),
        (3, "Barra de Busqueda y Chips", "Mecanismo de filtrado instantaneo en memoria sin latencia de red para busquedas rapidas en campo."),
        (4, "Tabla de Productores", "Listado catastral con columnas de DNI, Titular, Comunidad, Parcelas Vinculadas, Lotes, Estado y Acciones.")
    ]
    add_elements_summary_table(doc, elem_p3)

    add_callout_box(
        doc,
        "El DNI de cada productor es unico y actua como clave natural en la persistencia local de la aplicacion movil. "
        "No es posible registrar dos agricultores con el mismo numero de documento de identidad.",
        "INTEGRIDAD CATASTRAL"
    )

    doc.add_page_break()

    # =========================================================================
    # SECCION 5: CATASTRO Y GEORREFERENCIACION DE PARCELAS
    # =========================================================================
    add_heading_1(doc, "5. Catastro y Georreferenciacion de Parcelas")
    add_body_paragraph(
        doc,
        "El modulo de Parcelas administra la division fisica de la tierra cultivable en el distrito de Andarapa. "
        "Cada parcela agrupa uno o varios lotes de cultivo y debe estar estrictamente delimitada mediante coordenadas "
        "georreferenciadas WGS84 y medicion altitudinal conforme a la regla agronomica RN-04."
    )

    add_heading_2(doc, "Procedimiento 4: Fiscalizacion de Parcelas y Validacion Altitudinal RN-04")
    add_body_paragraph(
        doc,
        "Para auditar la delimitacion catastral y altimetrica de una parcela, efectue las operaciones senaladas en la Figura 4:"
    )

    callouts_p4 = [
        (1, "Paso 1 - Alta de Nueva Parcela Catastral:", "Pulse el boton '+ Nuevo' en la cabecera superior derecha para abrir el modal de registro de unidad de tierra, vinculando la titularidad al productor correspondiente."),
        (2, "Paso 2 - Verificacion de Cumplimiento de la Norma RN-04:", "Compruebe en la tarjeta de resumen altitudinal que la parcela registre una cota media dentro del piso ecologico autorizado de 2,000 a 3,800 m s.n.m. (ejemplo: Parcela Chuspi Alta a 2,850 m s.n.m.)."),
        (3, "Paso 3 - Busqueda y Filtro de Estado Catastral:", "Utilice la barra de busqueda por nombre de predio, titular o codigo interno, aplicando los filtros de estado 'Todas', 'Activas (1)' o 'Bajas (0)'."),
        (4, "Paso 4 - Inspeccion de Lotes y Acciones Catastrales:", "Presione 'Ver Lotes' en la fila de la parcela para desplegar la composicion de lotes de palto Hass dependientes, o seleccione 'Editar' para actualizar la superficie en hectareas.")
    ]
    add_desktop_procedure_figure(doc, "04-parcelas.png", 4,
                                 "Catastro georreferenciado de parcelas y verificacion de altitud segun norma RN-04",
                                 callouts_p4)

    elem_p4 = [
        (1, "Boton '+ Nuevo'", "Dispara la creacion de predios solicitando poligono perimetrico, titular, comunidad y altitud sobre el nivel del mar."),
        (2, "Metrica RN-04", "Indicador verde de conformidad altitudinal andina que valida la aptitud microclimatica para palto Hass."),
        (3, "Filtros de Parcela", "Selectores de segmentacion por condicion operativa y titularidad de la tierra."),
        (4, "Fila de Parcela", "Registro tabular con nombre del predio, titular, comunidad, area (1.25 ha), altitud (2,850 m), lotes y acciones.")
    ]
    add_elements_summary_table(doc, elem_p4)

    add_callout_box(
        doc,
        "Regla de Negocio RN-04: Si el administrador intenta registrar una parcela situada a menos de 2,000 m s.n.m. "
        "o a mas de 3,800 m s.n.m., el sistema bloqueara la insercion advirtiendo que la cota no satisface las condiciones ecologicas del palto Hass en Andarapa.",
        "VALIDACION AGROECOLOGICA RN-04"
    )

    doc.add_page_break()

    # =========================================================================
    # SECCION 6: ADMINISTRACION DE LOTES Y PASAPORTES QR
    # =========================================================================
    add_heading_1(doc, "6. Administracion de Lotes y Pasaportes Digitales QR")
    add_body_paragraph(
        doc,
        "Los lotes constituyen la celda basica de produccion y trazabilidad en AGRONEX. A cada lote se le asigna de manera "
        "inmutable un codigo identificador (norma RN-01, ej. LOTE-AND-001) y un Pasaporte Digital QR de alta densidad "
        "gobernado bajo el estandar internacional ISO/IEC 18004."
    )

    add_heading_2(doc, "Procedimiento 5: Registro y Supervision de Lotes de Palto Hass")
    add_body_paragraph(
        doc,
        "Para auditar la densidad de arboles, estado fenologico y pasaportes QR de los lotes, siga la secuencia senalada en la Figura 5:"
    )

    callouts_p5 = [
        (1, "Paso 1 - Evaluacion de Metricas de Lote y Pasaportes:", "Revise los indicadores consolidados en la cabecera: 1 lote activo, superficie de 0.50 ha, densidad de 320 arboles de variedad Hass y 1 pasaporte QR oficial emitido bajo norma RN-01."),
        (2, "Paso 2 - Localizacion de Lote en Catalogo:", "Emplee la barra de busqueda escribiendo el codigo inmutable (ejemplo: LOTE-AND-001) o el nombre del titular para acceder al registro correspondiente."),
        (3, "Paso 3 - Verificacion de Atributos Agronomicos:", "Compruebe en la fila del lote la vinculacion con la Parcela Chuspi Alta, el titular Don Fortunato Quispe Condori, el anio de plantacion (2021) y el area neta de 5,000 m2."),
        (4, "Paso 4 - Apertura del Pasaporte Digital QR:", "Haga clic sobre el boton con icono de codigo QR 'Ver codigo QR' ubicado en el extremo derecho para abrir la ventana modal del pasaporte digital.")
    ]
    add_desktop_procedure_figure(doc, "05-lotes-qr.png", 5,
                                 "Administracion de lotes de palto Hass, densidad y pasaportes digitales QR",
                                 callouts_p5)

    elem_p5 = [
        (1, "Panel de Estadisticas de Lotes", "Resumen de masa productiva, densidad de plantacion y pasaportes digitales emitidos."),
        (2, "Buscador de Lotes", "Entrada de texto con filtrado en tiempo real por codigo catastral inmutable RN-01."),
        (3, "Fila de LOTE-AND-001", "Registro maestro con titular, parcela, variedad de palto Hass, año de siembra y estado ACTIVO."),
        (4, "Boton de Accion QR", "Control interactivo que dispara la emision del pasaporte criptografico y visualizador QR.")
    ]
    add_elements_summary_table(doc, elem_p5)

    doc.add_page_break()

    add_heading_2(doc, "Procedimiento 6: Emision, Exportacion y Consulta del Pasaporte QR")
    add_body_paragraph(
        doc,
        "El dialogo modal del Pasaporte Digital QR representa la credencial publica de trazabilidad del lote. "
        "Permite exportar graficos vectoriales, copiar enlaces de trazabilidad y auditar la ficha tecnica, como se detalla en la Figura 6:"
    )

    callouts_p6 = [
        (1, "Paso 1 - Certificacion y Marco Normativo:", "Compruebe en la cabecera del modal el distintivo de cumplimiento 'ISO/IEC 18004' y la leyenda oficial que certifica la inmutabilidad del token criptografico segun la norma RN-01."),
        (2, "Paso 2 - Codigo QR Bidimensional de Alta Densidad:", "Visualice el codigo QR generado en tiempo real. Este codigo codifica la URL publica canonica del lote (https://agronex.pe/trace/[token]) con correccion de errores de nivel M para lectura en campo."),
        (3, "Paso 3 - Herramientas de Exportacion y Consulta:", "Utilice los tres botones de operacion: 'Copiar URL' para copiar el enlace al portapapeles, 'Descargar PNG' para guardar la imagen del codigo para rotulacion en jabas o pallets, y 'Ver Ficha' para abrir la vista publica de trazabilidad."),
        (4, "Paso 4 - Ficha de Metadatos y Token Inmutable:", "Examine la tabla inferior con las especificaciones tecnicas: Lote LOTE-AND-001, Variedad Hass, Parcela Chuspi Alta, Titular Don Fortunato Quispe, Altitud 2,850 m s.n.m. y el Token UUID inmutable.")
    ]
    add_desktop_procedure_figure(doc, "05b-modal-qr.png", 6,
                                 "Modal oficial de Pasaporte Digital QR con estandar ISO/IEC 18004 y ficha tecnica",
                                 callouts_p6)

    elem_p6 = [
        (1, "Cabecera Normativa", "Insignias de certificacion de trazabilidad digital e inmutabilidad garantizada por diseño."),
        (2, "Matriz QR ISO/IEC 18004", "Grafico bidimensional de contraste maximo optimizado para lectura con camaras de telefonos moviles."),
        (3, "Botones de Exportacion", "Herramientas de copia de URL, descarga de archivo grafico PNG en alta resolucion y enlace directo."),
        (4, "Ficha Tecnica del Pasaporte", "Especificaciones agronomicas del lote acompanadas del token UUID v4 inmutable.")
    ]
    add_elements_summary_table(doc, elem_p6)

    add_callout_box(
        doc,
        "Regla de Negocio RN-01: El codigo de lote y el Token QR son completamente inmutables. "
        "Bajo ninguna circunstancia la consola administrativa permite modificar o reasignar un token una vez creado, "
        "garantizando la inviolabilidad de la cadena de custodia ante compradores y entidades auditoras.",
        "PRINCIPIO DE INMUTABILIDAD RN-01"
    )

    doc.add_page_break()

    # =========================================================================
    # SECCION 7: CONTROL DE USUARIOS Y GOBERNANZA RBAC
    # =========================================================================
    add_heading_1(doc, "7. Control de Usuarios y Gobernanza RBAC")
    add_body_paragraph(
        doc,
        "La seguridad de acceso en AGRONEX se rige por un esquema estricto de Control de Acceso Basado en Roles (RBAC). "
        "El modulo de Usuarios permite a los administradores gestionar cuentas, supervisar privilegios y ejecutar "
        "protocolos de restablecimiento de credenciales con aislamiento criptografico."
    )

    add_heading_2(doc, "Procedimiento 7: Administracion de Cuentas y Restablecimiento Seguro")
    add_body_paragraph(
        doc,
        "Para auditar las cuentas activas o restablecer la contrasena de un productor o administrador, proceda conforme a la Figura 7:"
    )

    callouts_p7 = [
        (1, "Paso 1 - Cuadro de Gobernanza RBAC:", "Revise el balance de cuentas institucionales: 8 cuentas registradas en total, compuestas por 1 Administrador Agrícola (ADMIN) y 7 Productores (PRODUCTOR), todas en estado activo."),
        (2, "Paso 2 - Filtrado por Rol y Estado de Cuenta:", "Utilice los botones de clasificacion para segmentar el listado: 'Todos', 'Activos (8)', 'Inactivos (0)', 'Admins' o 'Productores'."),
        (3, "Paso 3 - Inspeccion de Cuenta de Administrador:", "Verifique en la fila principal los datos del Administrador: DNI 10000001, Nombres 'Ing. Administrador Agrícola', rol asignado ADMIN y telefono corporativo registrado."),
        (4, "Paso 4 - Restablecimiento Seguro de Contrasena:", "Presione el boton 'Restablecer Contrasena' en la fila del usuario para generar una clave temporal segura cifrada con bcrypt o actualizar los permisos de acceso del usuario.")
    ]
    add_desktop_procedure_figure(doc, "06-usuarios.png", 7,
                                 "Gestion de usuarios, asignacion de roles RBAC y restablecimiento de credenciales",
                                 callouts_p7)

    elem_p7 = [
        (1, "Metricas RBAC", "Cuadro cuantitativo con el desglose de cuentas por rol institucional y condicion de vigencia."),
        (2, "Filtros de Seguridad", "Controles ergonomicos para listar usuarios administradores o productores de campo."),
        (3, "Fila de Cuenta", "Informacion de identidad, DNI, rol asignado, numero telefonico de contacto y badge de estado ACTIVO."),
        (4, "Boton 'Restablecer'", "Accion de seguridad que ejecuta la actualizacion de hash de contrasena bajo protocolo bcrypt.")
    ]
    add_elements_summary_table(doc, elem_p7)

    add_callout_box(
        doc,
        "Los usuarios con rol 'productor' unicamente pueden acceder a sus propias parcelas y lotes en la aplicacion movil. "
        "Jamas tienen acceso a la consola administrativa de escritorio ni pueden consultar datos de otros agricultores.",
        "AISLAMIENTO ESTRICTO DE ROLES"
    )

    doc.add_page_break()

    # =========================================================================
    # SECCION 8: MODULO DE INVESTIGACION CIENTIFICA (SPSS / PRETEST-POSTEST)
    # =========================================================================
    add_heading_1(doc, "8. Modulo de Investigacion Cientifica (SPSS / Pretest-Postest)")
    add_body_paragraph(
        doc,
        "El modulo de Investigacion Cientifica es un componente exclusivo de la consola administrativa concebido para soportar "
        "el rigor metodologico de la tesis experimental sobre trazabilidad de palto Hass en Andarapa. Centraliza la matriz "
        "censal de N=14 productores, el calculo automatizado de contrastacion de hipotesis y la exportacion directa de sintaxis "
        "y matrices compatibles con IBM SPSS Statistics."
    )

    add_heading_2(doc, "Procedimiento 8: Analisis Estadistico de Tesis y Exportacion de Matrices SPSS")
    add_body_paragraph(
        doc,
        "Para evaluar los resultados estadisticos de las variables y descargar los archivos para SPSS, siga los pasos de la Figura 8:"
    )

    callouts_p8 = [
        (1, "Paso 1 - Evaluacion de Variables y Usabilidad SUS:", "Examine los tres indicadores experimentales superiores: Variable Dependiente Gestion Agricola (de 10.5 a 23.4, incremento de +12.9 pts), Variable Independiente Sistema QR (de 18.5 a 44.4, incremento de +25.9 pts) y Escala de Usabilidad del Sistema (SUS de 83.2 / 100, Grado A - Excelente)."),
        (2, "Paso 2 - Panel de Prueba t Pareada para Muestras Relacionadas:", "Compruebe los estimadores inferenciales de la prueba t de Student (N=14 pareada): t calculada de 55.65 (muy superior a la t critica de 2.160), significancia p < 0.001 (H1 confirmada) y tamanio de efecto d de Cohen de 14.87 (efecto colosal)."),
        (3, "Paso 3 - Centro de Exportacion para IBM SPSS y R:", "Haga clic sobre los botones de descarga de instrumentos: 'Ficha VD', 'Ficha VI', 'Escala SUS', 'Sintaxis .SPS' (genera el archivo de sintaxis SPSS listo para ejecucion) y 'Matriz .CSV (N=14)'."),
        (4, "Paso 4 - Matriz Experimental Censal por Productor:", "Consulte la tabla censal completa con los 14 agricultores de Andarapa, sus puntuaciones Pretest, Postest, deltas individuales y puntaje individual en la escala SUS.")
    ]
    add_desktop_procedure_figure(doc, "07-investigacion.png", 8,
                                 "Modulo de investigacion cientifica con matriz Pretest/Postest y exportacion SPSS",
                                 callouts_p8)

    elem_p8 = [
        (1, "Tarjetas de Variables (VD, VI, SUS)", "Mediciones cuantitativas pre y post intervencion con cálculo automatico de diferencias medias."),
        (2, "Panel de Prueba t Pareada", "Resultado formal de contraste de hipotesis con valor t, grados de libertad, valor p y d de Cohen."),
        (3, "Botones de Exportacion SPSS", "Generadores de archivos .SPS y .CSV formateados con etiquetas de variables y valores para software estadistico."),
        (4, "Matriz Primaria N=14", "Registro tabular de cada sujeto experimental con DNI, puntajes brutos y evaluacion individual.")
    ]
    add_elements_summary_table(doc, elem_p8)

    add_callout_box(
        doc,
        "La sintaxis generada por el boton 'Sintaxis .SPS' incluye comandos nativos T-TEST PAIRS, DESCRIPTIVES y VARIABLE LABELS, "
        "lo que permite replicar los resultados de la investigacion en IBM SPSS Statistics en menos de 10 segundos.",
        "REPRODUCIBILIDAD CIENTIFICA"
    )

    doc.add_page_break()

    # =========================================================================
    # SECCION 9: CONFIGURACION DEL SISTEMA, MODOS Y TELEMETRIA
    # =========================================================================
    add_heading_1(doc, "9. Configuracion del Sistema, Modos y Telemetria")
    add_body_paragraph(
        doc,
        "El modulo de Configuracion proporciona el control operativo global de la plataforma AGRONEX. "
        "Permite alternar entre el entorno de demostracion cientifica y la produccion limpia, gestionar sedes territoriales, "
        "activar el modo de mantenimiento y fiscalizar la telemetria de los servicios de backend y base de datos."
    )

    add_heading_2(doc, "Procedimiento 9: Gestion de Entorno, Sedes y Modo Mantenimiento")
    add_body_paragraph(
        doc,
        "Para ajustar los parametros de ejecucion y las sedes operativas, ejecute los pasos indicados en la Figura 9:"
    )

    callouts_p9 = [
        (1, "Paso 1 - Selector de Modo de Entorno:", "Verifique el estado del entorno activo (badge 'Pruebas' con datos demostrativos de N=14). Para iniciar operaciones reales en blanco, utilice el boton 'Activar Produccion' o presione 'Restablecer' para reiniciar los datos de prueba."),
        (2, "Paso 2 - Administracion de Sedes y Sucursales:", "Consulte las cotas altitudinales de las sedes territoriales autorizadas: Andarapa (2,850 m), Pacucha (3,120 m), Ocobamba (3,016 m) y Limatambo (2,554 m), presionando 'Gestionar' para agregar nuevos centros de acopio."),
        (3, "Paso 3 - Activacion de Modo de Mantenimiento:", "Si requiere suspender temporalmente la recepcion de datos de campo, active el interruptor 'Pausar sincronizacion de campo', redacte el mensaje explicativo para los productores y presione 'Guardar'."),
        (4, "Paso 4 - Preferencia de Tema Visual:", "Seleccione el estilo de interfaz deseado: 'Claro' (optimizado para maxima legibilidad y contraste solar), 'Oscuro' o 'Auto' (segun preferencias del sistema operativo).")
    ]
    add_desktop_procedure_figure(doc, "08-configuracion.png", 9,
                                 "Panel de configuracion del sistema, modo de entorno y pausa de mantenimiento",
                                 callouts_p9)

    elem_p9 = [
        (1, "Control de Modo de Entorno", "Conmutador entre base de datos de tesis (N=14) y base de datos limpia de produccion con registro de auditoria."),
        (2, "Sedes y Sucursales", "Catalogo de localidades de acopio con identificacion altitudinal y gestion de sedes."),
        (3, "Modo Mantenimiento", "Interruptor de emergencia que responde HTTP 503 a la app movil, protegiendo la cola local outbox."),
        (4, "Selector de Tema", "Conmutador de paleta visual respetando los tokens de Andean Botanical Precision.")
    ]
    add_elements_summary_table(doc, elem_p9)

    doc.add_page_break()

    add_heading_2(doc, "Procedimiento 10: Telemetria de Servidores y Diagnostico en Vivo")
    add_body_paragraph(
        doc,
        "Al desplazarse hacia la seccion inferior de la pantalla de configuracion, se revela el monitor de telemetria "
        "y diagnostico tecnico del sistema, como se muestra en la Figura 10:"
    )

    callouts_p10 = [
        (1, "Paso 1 - Modo de Mantenimiento y Notificacion a Campo:", "Supervise el estado del modo de mantenimiento y el mensaje programado que se notificara a los dispositivos moviles en caso de suspension de labores."),
        (2, "Paso 2 - Selector de Tema Corporativo:", "Verifique la seleccion del tema visual 'Claro' que garantiza una relacion de contraste superior a 7:1 (WCAG AAA) en pantallas de alta luminosidad."),
        (3, "Paso 3 - Efectos de Sonido y Reinicio de Guias:", "Configure los tonos auditivos de confirmacion ('Tono Guardado' y 'Tono Sync') y utilice el boton 'Reiniciar' para reactivar las guias interactivas para administradores o productores."),
        (4, "Paso 4 - Telemetria y Salud de Servidores en Vivo:", "Audite en tiempo real los cuatro indicadores de infraestructura: Estado del Servicio 'Activo' (Online), Runtime de Backend 'Bun / Hono' (puerto 3100), Base de Datos 'PostgreSQL 17' y latencia de red (11 ms).")
    ]
    add_desktop_procedure_figure(doc, "08b-configuracion-telemetria.png", 10,
                                 "Telemetria de servidores Bun/Hono, PostgreSQL 17 y latencia de red en tiempo real",
                                 callouts_p10)

    elem_p10 = [
        (1, "Modulo de Mantenimiento", "Panel de control del estado de sincronizacion territorial con mensaje personalizado."),
        (2, "Tema de Interfaz", "Selector de visualizacion clara/oscura con soporte de persistencia local en navegador."),
        (3, "Guias de Usuario", "Disparador para reiniciar los recorridos interactivos paso a paso dentro de la aplicacion."),
        (4, "Monitor de Telemetria", "Panel de diagnostico de salud del stack tecnologico: Bun v1.2+, Hono v4, Postgres 17 y tiempo de respuesta.")
    ]
    add_elements_summary_table(doc, elem_p10)

    add_callout_box(
        doc,
        "Cuando el Modo de Mantenimiento se encuentra activado, los productores que esten en campo no perderan sus registros; "
        "las labores quedaran almacenadas de forma segura en la cola outbox de sus dispositivos moviles hasta que el mantenimiento concluya.",
        "PROTECCION DE REGISTROS DE CAMPO"
    )

    doc.add_page_break()

    # =========================================================================
    # SECCION 10: TRAZABILIDAD PUBLICA Y AUDITORIA DE EVIDENCIAS
    # =========================================================================
    add_heading_1(doc, "10. Trazabilidad Publica y Auditoria de Evidencias")
    add_body_paragraph(
        doc,
        "La Ficha Publica de Trazabilidad accesible a traves de la ruta /trace/[token] representa la ventana de transparencia "
        "hacia compradores internacionales, exportadores y consumidores finales. No requiere inicio de sesion y expone "
        "el pasaporte digital del lote, coordenadas WGS84 satelitales, certificaciones fitosanitarias y evidencias fotograficas."
    )

    add_heading_2(doc, "Procedimiento 11: Consulta Publica de Trazabilidad por Token QR")
    add_body_paragraph(
        doc,
        "Para inspeccionar la ficha que visualizan los consumidores al escanear el codigo QR de un lote de palto Hass, "
        "consulte la Figura 11:"
    )

    callouts_p11 = [
        (1, "Paso 1 - Ficha Agronomica y Certificaciones:", "Examine en la columna izquierda los parametros del lote: LOTE-AND-001 en Parcela Chuspi Alta, Materia Seca 23.4% (cumple norma RN-03), Cosecha 560 kg (28 jabas), Certificacion SENASA (BPA Aprobado), Titular Don Fortunato Quispe Condori y portainjerto Zutano."),
        (2, "Paso 2 - Capa Satelital Georreferenciada WGS84:", "Audite en la columna derecha el visor de satelite interactivo que delimita el poligono del lote sobre ortofoto satelital, indicando coordenadas WGS84 (Latitud -13.58230°, Longitud -73.35410°) y altitud de 2,858 m s.n.m. (norma RN-04)."),
        (3, "Paso 3 - Pasaporte QR y Formulario de Contacto:", "Verifique el modulo de Pasaporte QR oficial con el token criptografico inmutable y el formulario directo para enviar consultas o pedidos al productor."),
        (4, "Paso 4 - Bitacora de Evidencias y Labores Auditadas:", "Revise el historial cronologico de labores realizadas en el lote (Cosecha, Poda de Mantenimiento y Riego Tecnificado) junto con las miniaturas de evidencia fotografica registradas en campo.")
    ]
    add_desktop_procedure_figure(doc, "09-trazabilidad-publica.png", 11,
                                 "Ficha publica de trazabilidad del lote con mapa satelital y especificaciones RN-03",
                                 callouts_p11)

    elem_p11 = [
        (1, "Ficha Agronomica", "Tarjeta comprensiva con parametros de sanidad SENASA, porcentaje de materia seca y certificacion BPA."),
        (2, "Visor Satelital WGS84", "Mapa dinamico con georreferenciacion del lote, cotas altitudinales y controles de acercamiento."),
        (3, "Modulo Pasaporte QR", "Exhibicion del codigo de escaneo rapido y canal de comunicacion con el agricultor."),
        (4, "Bitacora de Labores", "Linea de tiempo con las labores culturales aprobadas y fotografias de evidencia en campo.")
    ]
    add_elements_summary_table(doc, elem_p11)

    doc.add_page_break()

    add_heading_2(doc, "Procedimiento 12: Inspeccion Tecnica de Evidencias Fotograficas")
    add_body_paragraph(
        doc,
        "Al presionar sobre una de las fotografias en la bitacora de labores, el sistema abre la ventana modal "
        "de Inspeccion de Evidencia, ilustrada en la Figura 12:"
    )

    callouts_p12 = [
        (1, "Paso 1 - Sello de Conformidad de Evidencia:", "Compruebe en la cabecera del visor el distintivo verde 'EVIDENCIA VERIFICADA', que certifica que la captura fue auditada por el personal tecnico agronimico."),
        (2, "Paso 2 - Visualizador Fotografico de Campo:", "Examine la fotografia de alta definicion capturada por el agricultor con la camara de su dispositivo movil al momento de ejecutar la labor."),
        (3, "Paso 3 - Metadatos Tecnicos de Trazabilidad:", "Audite la ficha de parametros: Lote LOTE-AND-001, Fecha exacta de captura (17 set. 2026), Estado de sincronizacion 'En la nube', Condicion de auditoria 'Aprobada' e Identificador unico 'ev-1'."),
        (4, "Paso 4 - Cierre del Visor de Evidencias:", "Haga clic en el boton 'Cerrar' ubicado en la esquina inferior derecha para retornar a la ficha publica de trazabilidad.")
    ]
    add_desktop_procedure_figure(doc, "09b-inspeccion-evidencia.png", 12,
                                 "Modal de inspeccion de evidencia fotografica con metadatos tecnicos de auditoria",
                                 callouts_p12)

    elem_p12 = [
        (1, "Sello 'Evidencia Verificada'", "Distintivo formal de auditoria fitosanitaria que avala la veracidad del trabajo registrado."),
        (2, "Visor Fotografico", "Contenedor de imagen en alta resolucion con optimizacion de carga y preservacion de metadatos EXIF."),
        (3, "Tabla de Metadatos", "Registro con fecha exacta, sello temporal del servidor, canal de sincronizacion y estado de auditoria."),
        (4, "Boton 'Cerrar'", "Control para cerrar la vista modal y retomar la navegacion en la ficha publica.")
    ]
    add_elements_summary_table(doc, elem_p12)

    add_callout_box(
        doc,
        "Cada fotografia registrada en campo viaja como evidencia criptografica vinculada a la accion de labor. "
        "Esto impide que productores o terceros agreguen imagenes tomadas en fechas u ubicaciones distintas a las del lote verificado.",
        "CADENA DE CUSTODIA DIGITAL"
    )

    doc.add_page_break()

    # =========================================================================
    # SECCION 11: SEGURIDAD Y CIERRE DE SESION
    # =========================================================================
    add_heading_1(doc, "11. Seguridad y Cierre de Sesion Seguro")
    add_body_paragraph(
        doc,
        "Para preservar la integridad de los datos administrativos y evitar accesos no autorizados en terminales compartidas, "
        "AGRONEX implementa un protocolo de cierre de sesion con invalidacion formal de tokens JWT y cuadro de dialogo confirmatorio."
    )

    add_heading_2(doc, "Procedimiento 13: Protocolo de Desconexion de la Consola Administrativa")
    add_body_paragraph(
        doc,
        "Al finalizar su turno o salir de la computadora de administracion, ejecute las acciones mostradas en la Figura 13:"
    )

    callouts_p13 = [
        (1, "Paso 1 - Activacion de Cierre desde la Barra Lateral:", "Haga clic en el boton 'Cerrar Sesion' ubicado en el pie de la barra lateral izquierda (DesktopSidebar) para invocar el dialogo modal de confirmacion."),
        (2, "Paso 2 - Verificacion de Mensaje de Advertencia:", "Lea el aviso de seguridad en el modal: '¿Esta seguro de que desea cerrar sesion? Los registros pendientes permanecen guardados en este dispositivo.'"),
        (3, "Paso 3 - Opcion de Cancelar y Permanecer:", "Si pulsa el boton 'Cancelar', el cuadro de dialogo se cerrara inmediatamente y su sesion administrativa permanecera activa sin ninguna alteracion."),
        (4, "Paso 4 - Confirmacion Definitiva de Salida:", "Presione el boton rojo 'Cerrar Sesion'. El sistema purgara el token de sesion de la memoria y redirigira el navegador a la pantalla de inicio de sesion.")
    ]
    add_desktop_procedure_figure(doc, "10-confirmar-cierre-sesion.png", 13,
                                 "Dialogo modal de confirmacion y advertencia para cierre de sesion seguro",
                                 callouts_p13)

    elem_p13 = [
        (1, "Cabecera Modal de Salida", "Icono de seguridad y titulo formal de confirmacion de cierre de sesion."),
        (2, "Mensaje de Advertencia", "Informacion que certifica que las colas locales persistiran para la proxima conexion."),
        (3, "Boton 'Cancelar'", "Control de retorno que mantiene la sesion administrativa intacta."),
        (4, "Boton Rojo 'Cerrar Sesion'", "Accion destructiva controlada que invalida el token JWT y limpia las credenciales en memoria.")
    ]
    add_elements_summary_table(doc, elem_p13)

    add_callout_box(
        doc,
        "Al pulsar 'Cerrar Sesion', el sistema ejecuta una llamada de desconexion hacia el backend que revoca el token JWT "
        "en la capa de persistencia, impidiendo que comandos de navegacion hacia atras ('Back') puedan restaurar la sesion.",
        "REVOCACION CRIPTOGRAFICA"
    )

    doc.add_page_break()

    # =========================================================================
    # SECCION 12: MENSAJES DEL SISTEMA Y SOLUCION DE PROBLEMAS
    # =========================================================================
    add_heading_1(doc, "12. Mensajes del Sistema y Solucion de Problemas")
    add_body_paragraph(
        doc,
        "La consola administrativa de AGRONEX cuenta con un sistema de diagnostico que emite codigos de estado normalizados "
        "ante eventos operativos o condiciones excepcionales. La Tabla 1 consolida las incidencias mas frecuentes, "
        "sus causas tecnicas y las acciones correctivas recomendadas."
    )

    p_t1 = doc.add_paragraph()
    p_t1.paragraph_format.space_before = Pt(4)
    p_t1.paragraph_format.space_after = Pt(2)
    p_t1.paragraph_format.keep_with_next = True
    r_t1 = p_t1.add_run("Tabla 1. Catalogo de errores del sistema, diagnostico de causas y resolucion operativa")
    r_t1.font.name = FONT_NAME
    r_t1.font.size = Pt(9)
    r_t1.bold = True
    r_t1.font.color.rgb = COLOR_PRIMARY_DARK

    t_err = doc.add_table(rows=1, cols=4)
    t_err.alignment = WD_TABLE_ALIGNMENT.CENTER
    make_row_header(t_err.rows[0])

    err_headers = ["Codigo / Estado", "Mensaje en Pantalla", "Causa Tecnica Probable", "Accion Correctiva para el Administrador"]
    err_widths = [Inches(1.2), Inches(1.8), Inches(1.8), Inches(1.7)]

    hdr_cells = t_err.rows[0].cells
    for i, title in enumerate(err_headers):
        hdr_cells[i].text = title
        set_cell_shading(hdr_cells[i], "E6F1EA")
        set_cell_margins(hdr_cells[i], top=50, bottom=50, left=60, right=60)
        set_cell_borders(hdr_cells[i],
                         top={"val": "single", "sz": 6, "color": "1F6B43"},
                         bottom={"val": "single", "sz": 6, "color": "1F6B43"})
        p = hdr_cells[i].paragraphs[0]
        p.runs[0].font.name = FONT_NAME
        p.runs[0].font.size = Pt(8.5)
        p.runs[0].bold = True
        p.runs[0].font.color.rgb = COLOR_PRIMARY_DARK

    error_catalog = [
        ("AUTH_INVALID_CREDENTIALS", "DNI o contrasena incorrectos.",
         "El DNI no existe en la base de datos o la contrasena no coincide con el hash bcrypt.",
         "Verificar el numero de DNI en el padron o utilizar la funcion de restablecimiento de contrasena desde la consola."),
        ("AUTH_FORBIDDEN_ROLE", "Acceso denegado: se requiere rol de Administrador.",
         "El usuario autenticado posee rol de productor o rol publico e intenta acceder a rutas protegidas de administracion.",
         "Asignar formalmente el rol ADMIN en el modulo de Usuarios o iniciar sesion con una cuenta autorizada."),
        ("RN01_IMMUTABLE_VIOLATION", "El codigo de lote y el token QR son inmutables.",
         "Se intento alterar el codigo catastral de lote o su UUID asignado.",
         "Respetar la regla RN-01. Si el lote fue registrado por error y no tiene labores, crear un lote nuevo."),
        ("RN02_FUTURE_DATE_REJECTED", "La fecha de labor no puede ser futura.",
         "La fecha ingresada supera la fecha de hoy en el huso America/Lima.",
         "Ajustar la fecha de la labor en el dispositivo movil a la fecha real de ejecucion."),
        ("RN03_DRY_MATTER_WARNING", "Materia seca inferior a 21.5%: no apto para exportacion.",
         "El valor de materia seca ingresado en cosecha es menor a 21.5%.",
         "Reclasificar el lote para comercializacion en mercado local y coordinar nuevo muestreo en campo."),
        ("RN04_ALTITUDE_OUT_OF_RANGE", "La altitud de la parcela esta fuera del rango andino.",
         "La altitud registrada no se encuentra en el rango de 2,000 a 3,800 m s.n.m.",
         "Verificar las coordenadas WGS84 del poligono con el receptor GPS topografico y rectificar la cota."),
        ("RN05_CANNOT_PHYSICAL_DELETE", "No se puede eliminar un lote con labores historicas.",
         "Se solicito el borrado fisico de un lote que posee labores vinculadas.",
         "Aplicar la baja logica (estado ELIMINADO_LOGICO) para conservar la trazabilidad historica."),
        ("MAINTENANCE_MODE_ACTIVE", "Sistema en mantenimiento programado.",
         "El administrador activo la pausa de sincronizacion de campo en Configuracion.",
         "Desactivar el interruptor en el panel de Configuracion una vez concluidas las tareas tecnicas."),
        ("DB_CONNECTION_TIMEOUT", "Error de conexion con la base de datos central.",
         "El servicio de PostgreSQL 17 no responde en el puerto 5432 o hay congestion de red.",
         "Verificar el estado del servicio en el panel de telemetria y reiniciar el contenedor o servicio si fuera necesario.")
    ]

    for code, msg, cause, fix in error_catalog:
        row = t_err.add_row()
        make_row_cant_split(row)
        cells = row.cells
        cells[0].text = code
        cells[1].text = msg
        cells[2].text = cause
        cells[3].text = fix

        for i in range(4):
            set_cell_margins(cells[i], top=40, bottom=40, left=60, right=60)
            set_cell_borders(cells[i], bottom={"val": "single", "sz": 2, "color": "D2D8D2"})
            p = cells[i].paragraphs[0]
            if i == 0:
                p.runs[0].font.size = Pt(8)
                p.runs[0].bold = True
                p.runs[0].font.color.rgb = COLOR_CALLOUT
            else:
                p.runs[0].font.size = Pt(8)
                p.runs[0].font.color.rgb = COLOR_CHARCOAL
            p.runs[0].font.name = FONT_NAME

    doc.add_page_break()

    # =========================================================================
    # SECCION 13: PREGUNTAS FRECUENTES (FAQ)
    # =========================================================================
    add_heading_1(doc, "13. Preguntas Frecuentes (FAQ)")

    faqs = [
        ("¿Como se asegura que las capturas de campo no sean falsificadas o alteradas?",
         "Cada fotografia tomada en campo viaja integrada dentro de una accion de mutacion criptografica firmada que "
         "incluye el ID del productor, las coordenadas GPS WGS84 del lote y la marca de tiempo de captura. "
         "El backend valida que la altitud y ubicacion coincidan con el catastro registrado antes de admitir la evidencia."),

        ("¿Que sucede si un productor registra labores en una zona sin cobertura celular?",
         "La aplicacion movil funciona bajo el paradigma Offline-First Radical. Los registros se guardan instantaneamente "
         "en el almacenamiento interno del telefono (AsyncStorage) dentro del arreglo outbox. En cuanto el productor "
         "ingresa a una zona con señal celular o Wi-Fi, la aplicacion transmite las labores en un lote atomico mediante POST /api/sync."),

        ("¿Puedo modificar el codigo de un lote si hubo un error de digitacion?",
         "No. Por la regla de inmutabilidad RN-01, una vez emitido un codigo de lote (ejemplo: LOTE-AND-001) y su pasaporte QR, "
         "estos no pueden modificarse. Si el lote no contiene labores, el administrador puede crear uno nuevo con el codigo "
         "correcto y desactivar el anterior mediante baja logica (RN-05)."),

        ("¿Como se exporta la matriz de investigacion para procesarla en IBM SPSS Statistics?",
         "Ingrese al modulo de Investigacion y presione el boton 'Sintaxis .SPS' o 'Matriz .CSV (N=14)'. "
         "Al abrir la sintaxis en IBM SPSS Statistics, el software cargara automaticamente las variables (VD Pre/Post, "
         "VI Pre/Post, Escala SUS) y ejecutara la prueba t de Student de muestras relacionadas con un solo clic."),

        ("¿Que ocurre si un comprador escanea el codigo QR del lote desde el extranjero?",
         "El codigo QR dirige al navegador a la URL publica canonica https://agronex.pe/trace/[token]. "
         "La Ficha Publica de Trazabilidad se carga de inmediato sin requerir contrasena, mostrando el mapa satelital, "
         "las certificaciones fitosanitarias, el porcentaje de materia seca de exportacion y las evidencias auditadas."),

        ("¿Cual es el procedimiento si el servidor Bun/Hono presenta alta latencia?",
         "Consulte el modulo de Configuracion, seccion 'Telemetria y Salud del Sistema'. Si la latencia supera los 200 ms, "
         "compruebe el estado del servicio PostgreSQL 17 y la carga de conexiones activas en el puerto 5432.")
    ]

    for q, a in faqs:
        add_heading_2(doc, q)
        add_body_paragraph(doc, a)

    doc.add_page_break()

    # =========================================================================
    # SECCION 14: GLOSARIO DE TERMINOS AGRONOMICOS Y TECNOLOGICOS
    # =========================================================================
    add_heading_1(doc, "14. Glosario de Terminos Agronomicos y Tecnologicos")
    add_body_paragraph(
        doc,
        "A continuacion se presentan las definiciones normativas y tecnicas de los terminos utilizados a lo largo "
        "de este manual y en la interfaz de usuario de AGRONEX:"
    )

    terms = [
        ("Andarapa:", "Distrito ubicado en la provincia de Andahuaylas, departamento de Apurimac, Peru, situado a una altitud media de 2,850 m s.n.m., zona ecologica productora de palto Hass."),
        ("Palto Hass (Persea americana Mill.):", "Variedad comercial de palto caracterizada por su fruto de cascara rugosa que adquiere tonalidad oscura en maduracion y alto contenido de acidos grasos monoinsaturados."),
        ("Pasaporte Digital QR:", "Identificador grafico bidimensional conforme a la norma ISO/IEC 18004 que codifica la ruta de trazabilidad unica y publica del lote de produccion."),
        ("Materia Seca (% MS):", "Proporcion de peso de la pulpa de palta tras la deshidratacion completa en estufa. En Andarapa, el estandar de cosecha para exportacion (norma RN-03) exige un minimo de 21.5%."),
        ("Buenas Practicas Agricolas (BPA):", "Conjunto de normas y recomendaciones tecnicas aplicadas a la produccion, procesamiento y transporte de alimentos orientadas a cuidar la salud humana y ambiental."),
        ("SENASA:", "Servicio Nacional de Sanidad Agraria del Peru, autoridad oficial encargada de la certificacion fitosanitaria y sanidad agropecuaria de los lotes de exportacion."),
        ("RBAC (Role-Based Access Control):", "Modelo de seguridad de control de acceso basado en roles que restringe los privilegios de los usuarios segun su funcion institucional (ADMIN, PRODUCTOR o PUBLICO)."),
        ("Offline-First Radical:", "Patron arquitectonico de software donde la aplicacion movil opera prioritariamente sobre almacenamiento local (AsyncStorage y memoria), sincronizando en segundo plano sin bloquear al usuario."),
        ("Prueba t de Student Pareada:", "Prueba de hipotesis inferencial parametrica empleada para contrastar las medias de un mismo grupo de sujetos (N=14) antes (Pretest) y despues (Postest) de la intervencion tecnologica."),
        ("Escala de Usabilidad del Sistema (SUS):", "Instrumento estandarizado de 10 reactivos psicometricos tipo Likert que produce un puntaje de usabilidad global entre 0 y 100 puntos."),
        ("Bun / Hono:", "Pila tecnologica de ejecucion en servidor VPS conformada por el runtime Bun (v1.2+) y el framework minimalista Hono (v4+), caracterizados por latencias de respuesta menores a 15 milisegundos."),
        ("PostgreSQL 17:", "Sistema de gestion de bases de datos relacional de codigo abierto utilizado como repositorio central de datos transaccionales, auditoria e historicos agronomicos.")
    ]

    for term_title, term_def in terms:
        add_body_paragraph(doc, term_def, bold_prefix=term_title + " ", space_after=3.0)

    # =========================================================================
    # GUARDADO DEL DOCUMENTO DOCX
    # =========================================================================
    doc.save(str(OUTPUT_DOCX_PATH))
    print(f"\n[EXITO] Documento generado exitosamente en: {OUTPUT_DOCX_PATH}")
    file_size_kb = OUTPUT_DOCX_PATH.stat().st_size / 1024
    print(f"[INFO] Tamaño del archivo: {file_size_kb:.1f} KB")

if __name__ == "__main__":
    build_admin_manual()
