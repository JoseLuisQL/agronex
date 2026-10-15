#!/usr/bin/env python3
"""
manuales/scripts/build_productor.py
==================================
Generador del Manual de Usuario del Productor (Plataforma Movil) para AGRONEX.
Produce un archivo DOCX nativo de Microsoft Word con estilos formales,
campos dinamicos de TOC, lista de figuras, encabezados/pies de pagina,
tablas tecnicas y 14 figuras anotadas con llamadas referenciadas en el texto.

Salida:
    manuales/Manual_Usuario_Productor.docx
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
ANNOTATED_DIR = MANUALES_DIR / "capturas" / "productor" / "annotated"
OUTPUT_DOCX_PATH = MANUALES_DIR / "Manual_Usuario_Productor.docx"

# Paleta editorial institucional AGRONEX (Andean Botanical Precision)
COLOR_PRIMARY_DARK = RGBColor(12, 59, 36)      # #0C3B24 Verde bosque profundo
COLOR_PRIMARY = RGBColor(31, 107, 67)          # #1F6B43 Verde institucional palto Hass
COLOR_SECONDARY = RGBColor(46, 108, 181)       # #2E6CB5 Azul tecnico
COLOR_CHARCOAL = RGBColor(35, 43, 37)          # #232B25 Texto principal
COLOR_MUTED = RGBColor(111, 125, 113)          # #6F7D71 Texto secundario
COLOR_CALLOUT = RGBColor(220, 38, 38)          # #DC2626 Rojo carmesi de llamada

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
    p.paragraph_format.space_before = Pt(12)
    p.paragraph_format.space_after = Pt(3)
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
    p.paragraph_format.space_before = Pt(8)
    p.paragraph_format.space_after = Pt(2)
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

def add_body_paragraph(doc, text: str, bold_prefix: str = "", space_after: float = 3.0):
    """Inserta parrafo de texto normal con prefijo en negrita opcional."""
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.line_spacing = 1.1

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
    p.paragraph_format.space_after = Pt(1.5)
    p.paragraph_format.line_spacing = 1.05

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

def add_procedure_figure(doc, img_filename: str, fig_num: int, title: str, callouts: list):
    """Inserta captura anotada con centrado exacto, leyenda de figura y pasos numerados con llamadas."""
    img_path = ANNOTATED_DIR / img_filename
    if not img_path.exists():
        print(f"[AVISO] No se encontro {img_path}")
        return

    # 1. Parrafo con la imagen centrada
    p_img = doc.add_paragraph()
    p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_img.paragraph_format.space_before = Pt(3)
    p_img.paragraph_format.space_after = Pt(2)
    p_img.paragraph_format.keep_with_next = True

    # Escala vertical calibrada: ancho de 2.10 pulgadas (altura ~4.54 pulgadas)
    run_img = p_img.add_run()
    run_img.add_picture(str(img_path), width=Inches(2.10))

    # 2. Leyenda formal de Figura
    p_cap = doc.add_paragraph()
    p_cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_cap.paragraph_format.space_before = Pt(2)
    p_cap.paragraph_format.space_after = Pt(3)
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

    # 3. Lista de pasos numerados referenciando directamente cada llamada
    p_desc = doc.add_paragraph()
    p_desc.paragraph_format.space_before = Pt(1)
    p_desc.paragraph_format.space_after = Pt(1)
    p_desc.paragraph_format.keep_with_next = True
    r_desc = p_desc.add_run("Secuencia de operacion paso a paso:")
    r_desc.font.name = FONT_NAME
    r_desc.font.size = Pt(9)
    r_desc.bold = True
    r_desc.font.color.rgb = COLOR_PRIMARY_DARK

    for n, step_lbl, desc in callouts:
        add_bullet_item(doc, desc, callout_num=n, step_prefix=step_lbl)

def add_page_number_to_section(section):
    """Inserta el campo dinamico de numeracion de pagina en el pie."""
    footer = section.footer
    p = footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(0)

    r_left = p.add_run("AGRONEX - Manual de Usuario del Productor  |  ")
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
    """Inserta encabezado superior sutil."""
    header = section.header
    p = header.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(0)

    r = p.add_run("SISTEMA AGRONEX  -  TRAZABILIDAD Y GESTION AGRICOLA (ANDARAPA)")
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

def build_producer_manual():
    print("=== Iniciando generacion del Manual de Usuario del Productor (DOCX) ===")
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
    # PORTADA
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
    r_title = p_title.add_run("MANUAL DE USUARIO DEL PRODUCTOR")
    r_title.font.name = FONT_NAME
    r_title.font.size = Pt(24)
    r_title.bold = True
    r_title.font.color.rgb = COLOR_PRIMARY_DARK

    p_sub = doc.add_paragraph()
    p_sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_sub.paragraph_format.space_before = Pt(0)
    p_sub.paragraph_format.space_after = Pt(28)
    r_sub = p_sub.add_run("Guia Operativa de Campo y Cuaderno Digital Movil\nCultivo de Palto Hass (Persea americana Mill.)")
    r_sub.font.name = FONT_NAME
    r_sub.font.size = Pt(13)
    r_sub.font.color.rgb = COLOR_CHARCOAL

    p_line = doc.add_paragraph()
    p_line.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_line.paragraph_format.space_before = Pt(0)
    p_line.paragraph_format.space_after = Pt(80)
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
    r_meta2 = p_meta.add_run("Entorno: ")
    r_meta2.bold = True
    r_meta2.font.color.rgb = COLOR_PRIMARY_DARK
    p_meta.add_run("Aplicacion Movil (Resolucion de Campo 390x844 px)\n")
    r_meta3 = p_meta.add_run("Arquitectura de Operacion: ")
    r_meta3.bold = True
    r_meta3.font.color.rgb = COLOR_PRIMARY_DARK
    p_meta.add_run("Modo Desconectado (Offline-First Radical) con Sincronizacion Atomica\n")
    r_meta4 = p_meta.add_run("Version: ")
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
        "El presente documento recoge la especificacion operativa del manual de usuario para la aplicacion movil de AGRONEX, "
        "destinada a los productores agricolas del valle de Andarapa. Cualquier modificacion futura en la interfaz o en las reglas "
        "de negocio agronomico debera ser registrada formalmente en la siguiente tabla de control."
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
         "Version inicial oficial para campo: flujo completo del productor, captura movil, cuaderno digital y sincronizacion offline.", "Aprobado")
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
        "La estructura documental del manual se organiza en diez secciones tematicas que abarcan desde el acceso inicial "
        "hasta la sincronizacion offline y resolucion de incidencias en campo."
    )
    add_toc_field(doc)

    doc.add_page_break()

    # =========================================================================
    # LISTA DE FIGURAS
    # =========================================================================
    add_heading_1(doc, "Lista de Figuras")
    add_body_paragraph(
        doc,
        "Todas las figuras incluidas en este manual corresponden a capturas reales de la aplicacion movil en resolucion "
        "390x844 puntos, anotadas con circulos numerados para su correlacion paso a paso con los procedimientos descritos."
    )

    figures_list = [
        ("Figura 1. Pantalla de inicio de sesion movil y seleccion de credenciales", "7"),
        ("Figura 2. Panel principal del productor con indicador de lote y navegacion inferior", "8"),
        ("Figura 3. Ficha tecnica del lote con especificaciones, pasaporte QR y mapa satelital", "9"),
        ("Figura 4. Telemetria GPS, resumen acumulado de cosecha y cuaderno de labores", "10"),
        ("Figura 5. Asistente de registro - Paso 1: Seleccion de lugar y fecha de labor", "11"),
        ("Figura 6. Asistente de registro - Paso 2: Seleccion del tipo de trabajo agronomico", "12"),
        ("Figura 7. Asistente de registro - Paso 3: Cantidad, destino y materia seca RN-03", "13"),
        ("Figura 8. Asistente de registro - Paso 4: Evidencias fotograficas y confirmacion", "14"),
        ("Figura 9. Dialogo de confirmacion de labor guardada en el cuaderno digital", "15"),
        ("Figura 10. Consola de sincronizacion en modo sin cobertura con cola de envios", "16"),
        ("Figura 11. Detalle de labor en espera de transmision en el dispositivo movil", "17"),
        ("Figura 12. Hoja modal de perfil de usuario y acceso a la guia interactiva", "18"),
        ("Figura 13. Dialogo modal de confirmacion y advertencia de cierre de sesion", "19"),
        ("Figura 14. Pantalla de inicio de sesion restablecida tras salir del sistema", "20")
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
        tab.set(qn('w:pos'), '9360') # 6.5 pulgadas (margen derecho exacto)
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
    add_heading_1(doc, "1. Introduccion al Sistema AGRONEX Movil")

    add_heading_2(doc, "1.1 Proposito del Documento")
    add_body_paragraph(
        doc,
        "El presente manual tiene por finalidad instruir y capacitar a los productores agricolas, asistentes tecnicos y "
        "personal de cuadrilla del valle de Andarapa en la operacion completa de la aplicacion movil AGRONEX. "
        "A traves de este documento, el usuario aprendera a registrar sus labores diarias en campo, consultar la ficha "
        "tecnica de sus parcelas, monitorear el cumplimiento de los estandares de cosecha para exportacion y gestionar la "
        "sincronizacion de datos incluso en zonas donde no existe cobertura celular."
    )

    add_heading_2(doc, "1.2 Alcance del Sistema")
    add_body_paragraph(
        doc,
        "La aplicacion movil de AGRONEX constituye el componente de recoleccion primaria de datos agronomicos dentro de la plataforma "
        "territorial de trazabilidad. Su alcance operativo incluye el registro de labores culturales (riego, fertilizacion con biol, "
        "podas sanitarias, clasificacion de fruta y cosecha de palto Hass), la captura de evidencias fotograficas georreferenciadas, "
        "la emision y lectura del pasaporte digital con codigo QR inmutable y la transmision segura de datos hacia el repositorio "
        "central mediante un canal unificado de sincronizacion."
    )

    add_heading_2(doc, "1.3 Publico Objetivo")
    add_body_paragraph(
        doc,
        "Este manual esta disenado especificamente para los productores agricolas empadronados en las comunidades de Chuspi, Huancas, "
        "Toxama e Illahuasi del distrito de Andarapa, asi como para tecnicos extensionistas que acompanan a los agricultores en el "
        "seguimiento fitosanitario de sus parcelas. No se requieren conocimientos informaticos avanzados; la aplicacion cuenta con "
        "una interfaz tactil altamente intuitiva adaptada para su empleo directo bajo la luz solar en campo."
    )

    add_heading_2(doc, "1.4 Requisitos del Dispositivo y Ergonomia en Campo")
    add_body_paragraph(
        doc,
        "Para garantizar una experiencia optima, el dispositivo movil del productor debe satisfacer los siguientes requerimientos:"
    )
    add_bullet_item(doc, "Sistema Operativo: Android 9.0 o superior, o iOS 15.0 o superior.")
    add_bullet_item(doc, "Resolucion de pantalla recomendada: Viewport vertical de 390x844 puntos o similar.")
    add_bullet_item(doc, "Memoria de almacenamiento: Minimo 50 MB de espacio libre para la base de datos local y fotos offline.")
    add_bullet_item(doc, "Sensores requeridos: Modulo GPS integrado para captura de coordenadas WGS84 y camara fotografica para evidencias.")
    add_bullet_item(doc, "Conectividad: No se requiere conexion continua a Internet durante el trabajo de campo. Basta con conectarse esporadicamente a una red Wi-Fi o red movil para transmitir los registros acumulados.")

    doc.add_page_break()

    add_heading_2(doc, "1.5 Convenciones Visuales y Reglas de Negocio Agronómico")
    add_body_paragraph(
        doc,
        "A lo largo de este manual y en las capturas de pantalla se emplean recuadros de color rojo carmesi y circulos numerados "
        "(ejemplo: [Llamada 1]) para guiar al usuario en la ejecucion paso a paso de cada accion. Asimismo, el sistema aplica de forma "
        "estricta las siguientes cinco reglas de negocio agronomico aprobadas para el cultivo de palto Hass en Andarapa:"
    )

    t_rn = doc.add_table(rows=1, cols=3)
    t_rn.alignment = WD_TABLE_ALIGNMENT.CENTER
    make_row_header(t_rn.rows[0])

    rn_headers = ["Regla", "Denominacion Oficial", "Descripcion y Efecto Operativo en la Aplicacion"]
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
         "El codigo catastral del lote (ejemplo: LOTE-AND-001) y su identificador unico QR son inalterables una vez registrados para salvaguardar la trazabilidad."),
        ("RN-02", "Prohibicion de Fechas Futuras en Labores",
         "Ningun trabajo agronomico puede registrarse con una fecha posterior a la fecha actual del sistema en zona horaria America/Lima."),
        ("RN-03", "Estandar Exportable de Materia Seca (>= 21.5%)",
         "En las labores de cosecha con destino a exportacion, el porcentaje de materia seca (% MS) debe ser igual o superior a 21.5%. De lo contrario, se reclasifica a mercado local."),
        ("RN-04", "Rango Altitudinal Andino (2,000 a 3,800 m s.n.m.)",
         "Todas las parcelas y lotes georreferenciados en Andarapa deben situarse dentro del piso ecologico delimitado entre los 2,000 y 3,800 metros de altitud."),
        ("RN-05", "Anulacion Logica de Lotes con Historial",
         "Los lotes que ya cuentan con labores registradas no se borran fisicamente de la base de datos; unicamente se inhabilitan bajo el estado ELIMINADO_LOGICO.")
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
    add_heading_1(doc, "2. Acceso e Inicio de Sesion")
    add_body_paragraph(
        doc,
        "El acceso a la plataforma AGRONEX esta protegido mediante autenticacion institucional. "
        "Cada productor empadronado dispone de un identificador unico basado en su Documento Nacional de Identidad (DNI) de 8 digitos "
        "y una contrasena personal proporcionada durante la inscripcion en el padron comunal."
    )

    add_heading_2(doc, "2.1 Procedimiento de Autenticacion Paso a Paso")
    add_body_paragraph(
        doc,
        "Para ingresar a su cuenta de productor, abra la aplicacion movil en su celular y ejecute la siguiente secuencia:"
    )

    add_procedure_figure(
        doc,
        img_filename="01-login.png",
        fig_num=1,
        title="Pantalla de inicio de sesion movil y seleccion de credenciales",
        callouts=[
            (1, "Paso 1: Campo DNI", "Toque sobre la casilla e introduzca los 8 digitos numericos de su documento de identidad personal."),
            (2, "Paso 2: Campo Contrasena", "Digite su clave de seguridad. Por privacidad, los caracteres se enmascaran automaticamente."),
            (3, "Paso 3: Boton Ingresar", "Pulse el boton verde 'Ingresar' para validar sus credenciales e iniciar sesion en el sistema."),
            (4, "Paso 4: Acceso Rapido Productor", "En capacitaciones tecnicas o demostraciones de campo, pulse este acceso directo para autenticarse como Don Fortunato Quispe.")
        ]
    )

    doc.add_page_break()

    # =========================================================================
    # SECCION 3: PANTALLA PRINCIPAL Y NAVEGACION
    # =========================================================================
    add_heading_1(doc, "3. Pantalla Principal y Navegacion")
    add_body_paragraph(
        doc,
        "Una vez autenticado, el sistema presenta el Panel Principal de Campo, disenado bajo la guia ergonomica Andean Botanical "
        "Precision. Todos los botones presentan un area tactil generosa (minimo 44x44 pixeles) para facilitar su uso con una sola mano "
        "o utilizando guantes de trabajo agricola."
    )

    add_heading_2(doc, "3.1 Componentes del Panel de Inicio")
    add_body_paragraph(
        doc,
        "La Figura 2 detalla los cuatro cuadrantes operativos principales del panel del productor:"
    )

    add_procedure_figure(
        doc,
        img_filename="02-inicio.png",
        fig_num=2,
        title="Panel principal del productor con indicador de lote y navegacion inferior",
        callouts=[
            (1, "Paso 1: Verificacion de Identidad", "Compruebe en la cabecera superior su nombre (Don Fortunato Quispe), DNI y la parcela asignada."),
            (2, "Paso 2: Revision de Lote Activo", "Examine la tarjeta del lote LOTE-AND-001 para corroborar las 120 plantas y la altitud de 2,850 m s.n.m."),
            (3, "Paso 3: Anotar Trabajo Rapido", "Presione el boton verde central 'Anotar Trabajo' para iniciar de forma directa el registro en este lote."),
            (4, "Paso 4: Navegacion Movil", "Utilice la barra inferior de cinco pestanas fijas para transitar entre Inicio, Mi Lote, Cuaderno, Sincronizar y Perfil.")
        ]
    )

    doc.add_page_break()

    # =========================================================================
    # SECCION 4: FICHA TECNICA Y CONSULTA DE LOTES
    # =========================================================================
    add_heading_1(doc, "4. Consulta de Parcelas y Ficha Tecnica de Lotes")
    add_body_paragraph(
        doc,
        "El modulo 'Mi Lote' consolida la informacion catastral, fitosanitaria y de trazabilidad publica de la plantacion. "
        "Constituye la cedula de identidad digital de cada predio agricola en Andarapa."
    )

    add_heading_2(doc, "4.1 Ficha Tecnica y Pasaporte Digital QR")
    add_body_paragraph(
        doc,
        "Al acceder a la pestana 'Mi Lote', la pantalla presenta la ficha descriptiva y el codigo QR oficial del lote (Figura 3):"
    )

    add_procedure_figure(
        doc,
        img_filename="03-detalle-lote.png",
        fig_num=3,
        title="Ficha tecnica del lote con especificaciones, pasaporte QR y mapa satelital",
        callouts=[
            (1, "Paso 1: Ficha Tecnica del Lote", "Verifique las especificaciones agronomicas: variedad Palto Hass, patron Zutano, siembra 2021 y estado activo."),
            (2, "Paso 2: Pasaporte Digital QR", "Muestre el codigo QR en pantalla al comprador o auditor para comprobar el origen y trazabilidad del lote."),
            (3, "Paso 3: Delimitacion Cartografica", "Examine el perimetro satelital del lote que delimita su superficie oficial de 0.50 ha."),
            (4, "Paso 4: Confirmacion de Modulo", "Verifique en la barra inferior que se encuentra posicionado en la pestana 'Mi Lote' para consultas catastrales.")
        ]
    )

    doc.add_page_break()

    add_heading_2(doc, "4.2 Telemetria GPS y Cuaderno de Labores")
    add_body_paragraph(
        doc,
        "Al desplazar la pantalla hacia abajo, se revelan los datos de geolocalizacion, balance de cosecha y el historial de labores (Figura 4):"
    )

    add_procedure_figure(
        doc,
        img_filename="03b-detalle-lote-scroll.png",
        fig_num=4,
        title="Telemetria GPS, resumen acumulado de cosecha y cuaderno de labores",
        callouts=[
            (1, "Paso 1: Telemetria GPS y Altitud", "Corrobore las coordenadas WGS84 (-13.58230°, -73.35410°) y la altitud de 2,850 m s.n.m. segun la regla RN-04."),
            (2, "Paso 2: Resumen Acumulado de Cosecha", "Monitoree la materia seca acumulada (23.4%), las 28 jabas (560 kg) y el sello de fruta apta para exportacion."),
            (3, "Paso 3: Boton '+ Anotar Labor'", "Oprima este boton de accion directa para registrar una nueva actividad cultural directamente en este lote."),
            (4, "Paso 4: Historial de Labores Verificadas", "Revise el historial cronologico de labores verificadas en campo para Riego Tecnificado y Cosecha.")
        ]
    )

    doc.add_page_break()

    # =========================================================================
    # SECCION 5: REGISTRO ASISTIDO DE LABORES
    # =========================================================================
    add_heading_1(doc, "5. Registro Asistido de Labores Agronomicas")
    add_body_paragraph(
        doc,
        "El registro de trabajos de campo se realiza mediante un asistente visual de cuatro etapas consecutivas: "
        "1. Lugar y Fecha, 2. Tipo de Trabajo, 3. Detalles Tecnicos y 4. Evidencias Fotograficas. "
        "Este mecanismo garantiza que no se omita ningun dato critico para la trazabilidad y la certificacion exportable."
    )

    add_heading_2(doc, "5.1 Paso 1: Seleccion de Parcela, Lote y Fecha")
    add_body_paragraph(
        doc,
        "El asistente inicia solicitando la ubicacion fisica y la fecha de ejecucion del trabajo (Figura 5):"
    )

    add_procedure_figure(
        doc,
        img_filename="04-registrar-labor.png",
        fig_num=5,
        title="Asistente de registro - Paso 1: Seleccion de lugar y fecha de labor",
        callouts=[
            (1, "Paso 1: Indicador de Etapa", "Confirme en la barra superior que se encuentra en el primer paso del asistente ('1. Lugar y Fecha')."),
            (2, "Paso 2: Seleccion de Parcela y Lote", "Seleccione en la lista desplegable la parcela Chuspi Alta y el lote correspondiente a la jornada."),
            (3, "Paso 3: Calendario de Fecha de Labor", "Indique el dia de ejecucion. El sistema bloquea fechas futuras conforme a la regla agronomica RN-02."),
            (4, "Paso 4: Continuar al Siguiente Paso", "Presione el boton 'Continuar' para guardar la ubicacion y pasar a la definicion del trabajo realizado.")
        ]
    )

    doc.add_page_break()

    add_heading_2(doc, "5.2 Paso 2: Seleccion del Tipo de Labor")
    add_body_paragraph(
        doc,
        "En la segunda etapa, el agricultor selecciona la actividad desarrollada entre las opciones autorizadas (Figura 6):"
    )

    add_procedure_figure(
        doc,
        img_filename="04b-registrar-labor-tipo.png",
        fig_num=6,
        title="Asistente de registro - Paso 2: Seleccion del tipo de trabajo agronomico",
        callouts=[
            (1, "Paso 1: Pregunta Orientadora", "Verifique en el encabezado que se encuentra en el paso 2 de 4: 'Que trabajo hiciste hoy?'."),
            (2, "Paso 2: Cuadricula de Labores", "Explore las alternativas autorizadas: Cosechar, Regar, Abonar / Biol, Podar, Curar Plagas o Clasificar Fruta."),
            (3, "Paso 3: Seleccion de Labor Activa", "Toque sobre la tarjeta 'Cosechar', la cual se marcara con un borde verde de seleccion activa."),
            (4, "Paso 4: Continuar a Especificaciones", "Pulse el boton verde 'Continuar' para registrar las cantidades y caracteristicas tecnicas del fruto.")
        ]
    )

    doc.add_page_break()

    add_heading_2(doc, "5.3 Paso 3: Especificacion de Parametros y Validacion RN-03")
    add_body_paragraph(
        doc,
        "Esta fase captura los volumenes de produccion y aplica el control estricto de materia seca para exportacion (Figura 7):"
    )

    add_procedure_figure(
        doc,
        img_filename="04c-registrar-labor-detalles.png",
        fig_num=7,
        title="Asistente de registro - Paso 3: Cantidad, destino y materia seca RN-03",
        callouts=[
            (1, "Paso 1: Control de Cantidad Cosechada", "Utilice los botones (+) y (-) para fijar el numero de jabas cosechadas (1 jaba equivale a ~20 kg)."),
            (2, "Paso 2: Destino de la Fruta", "Seleccione la opcion 'Para Exportar' para fruta de primera calidad orientada a empaque internacional."),
            (3, "Paso 3: Validacion Materia Seca RN-03", "Ajuste el valor medido a 23.4% MS y compruebe que se active el distintivo verde 'Apta RN-03'."),
            (4, "Paso 4: Continuar al Resumen", "Presione el boton 'Continuar' para avanzar a la captura de fotografias de respaldo.")
        ]
    )

    doc.add_page_break()

    add_heading_2(doc, "5.4 Paso 4: Evidencias Fotograficas y Guardado Local")
    add_body_paragraph(
        doc,
        "La cuarta etapa permite registrar fotos de campo que respaldan la labor efectuada (Figura 8):"
    )

    add_procedure_figure(
        doc,
        img_filename="04d-registrar-labor-resumen.png",
        fig_num=8,
        title="Asistente de registro - Paso 4: Evidencias fotograficas y confirmacion",
        callouts=[
            (1, "Paso 1: Ficha Resumen de Labor", "Revise los parametros tecnicos: Cosecha en LOTE-AND-001, 1 jaba, exportacion y 23.4% de materia seca."),
            (2, "Paso 2: Boton 'Tomar Foto'", "Presione 'Tomar Foto' para activar la camara del celular y capturar la evidencia del acopio en campo."),
            (3, "Paso 3: Boton 'Elegir de Galeria'", "Si tomo la foto previamente durante el dia, use esta opcion para seleccionarla de la memoria del celular."),
            (4, "Paso 4: Boton 'Guardar este Trabajo'", "Oprima el boton principal para persistir la labor en la cola local del dispositivo en 0 milisegundos.")
        ]
    )

    doc.add_page_break()

    add_heading_2(doc, "5.5 Confirmacion del Registro en Cuaderno Digital")
    add_body_paragraph(
        doc,
        "Al presionar 'Guardar este Trabajo', el sistema procesa la labor a traves del reductor optimista en 0 milisegundos "
        "y despliega la confirmacion de exito (Figura 9):"
    )

    add_procedure_figure(
        doc,
        img_filename="04e-labor-guardada-exito.png",
        fig_num=9,
        title="Dialogo de confirmacion de labor guardada en el cuaderno digital",
        callouts=[
            (1, "Paso 1: Modal de Conformidad", "Lea la confirmacion 'Trabajo Guardado' que certifica el almacenamiento seguro del registro en campo."),
            (2, "Paso 2: Sintesis Tecnica Aprobada", "Compruebe el resumen que valida 1 jaba cosechada (~20 kg) con estatus de exportacion aprobado."),
            (3, "Paso 3: Boton 'Ver Mi Cuaderno'", "Toque 'Ver Mi Cuaderno' para visualizar la labor ya incorporada en la bitacora digital del lote."),
            (4, "Paso 4: Insignia en Sincronizacion", "Observe el indicador '1' en la pestana 'Sincronizar' que alerta sobre un envio pendiente en outbox.")
        ]
    )

    doc.add_page_break()

    # =========================================================================
    # SECCION 6: FUNCIONAMIENTO SIN CONEXION Y SINCRONIZACION
    # =========================================================================
    add_heading_1(doc, "6. Funcionamiento Sin Conexion (Offline) y Sincronizacion")
    add_body_paragraph(
        doc,
        "En la geografia andina de Andarapa, las plantaciones de palto se ubican frecuentemente en quebradas sin senal de telefonia. "
        "AGRONEX implementa un modelo 'Offline-First Radical' en el cual todas las acciones se guardan de inmediato en la cola "
        "local (Outbox) dentro del almacenamiento seguro del telefono (AsyncStorage). El productor jamas experimentara pantallas "
        "congeladas ni demoras por falta de Internet."
    )

    add_heading_2(doc, "6.1 Deteccion Automatica del Estado Offline")
    add_body_paragraph(
        doc,
        "Al ingresar a la pestana 'Sincronizar' sin conexion activa, el sistema advierte el estado y muestra los envios pendientes (Figura 10):"
    )

    add_procedure_figure(
        doc,
        img_filename="05-cola-sin-conexion.png",
        fig_num=10,
        title="Consola de sincronizacion en modo sin cobertura con cola de envios",
        callouts=[
            (1, "Paso 1: Alerta Modo Sin Cobertura", "Compruebe el banner 'Modo Sin Cobertura (Offline)' que garantiza el resguardo de datos sin red."),
            (2, "Paso 2: Disparo de Sincronizacion", "Al retornar a una zona con cobertura o Wi-Fi, pulse 'Sincronizar Ahora' para forzar el enlace."),
            (3, "Paso 3: Conteo de Trabajos Pendientes", "Revise la pestana 'Pendientes (1)' para confirmar cuantos trabajos estan en espera de transmision."),
            (4, "Paso 4: Tarjeta de Registro en Cola", "Examine la tarjeta con la labor de Cosecha, fecha de ejecucion y codigo identificador (#84FD5E99).")
        ]
    )

    doc.add_page_break()

    add_heading_2(doc, "6.2 Transmision Atomica por Lote y Verificacion de Cola")
    add_body_paragraph(
        doc,
        "Cuando el dispositivo detecta senal de Internet, la aplicacion transmite en un solo lote atómico (POST /api/sync) "
        "todos los registros acumulados. La Figura 11 ilustra la consola de verificacion antes de la transmision:"
    )

    add_procedure_figure(
        doc,
        img_filename="05b-cola-sincronizada.png",
        fig_num=11,
        title="Detalle de labor en espera de transmision en el dispositivo movil",
        callouts=[
            (1, "Paso 1: Cabecera de Sincronizacion", "Verifique que el sistema mantenga la cola preparada para el envio atomico en un solo lote seguro."),
            (2, "Paso 2: Filtros de Auditoria", "Alterne entre pestanas para asegurar que no figure ningun trabajo en la seccion de 'Rechazados (0)'."),
            (3, "Paso 3: Integridad de la Accion", "Constante que el detalle tecnico de la labor este integro y listo para persistirse en PostgreSQL."),
            (4, "Paso 4: Seguimiento en Barra", "Observe el contador en la barra inferior que se pondra en cero en cuanto concluya la transmision.")
        ]
    )

    doc.add_page_break()

    # =========================================================================
    # SECCION 7: PERFIL DE USUARIO Y CIERRE DE SESION SEGURO
    # =========================================================================
    add_heading_1(doc, "7. Perfil de Usuario y Cierre de Sesion Seguro")
    add_body_paragraph(
        doc,
        "La pestana 'Perfil' permite verificar la identidad del agricultor en el padron, acceder a la guia interactiva en pantalla "
        "y finalizar la sesion de trabajo garantizando la integridad de los datos guardados en el telefono."
    )

    add_heading_2(doc, "7.1 Hoja Modal de Perfil y Guia Interactiva")
    add_body_paragraph(
        doc,
        "Al pulsar la pestana 'Perfil' en la barra inferior, se despliega la hoja de control mostrada en la Figura 12:"
    )

    add_procedure_figure(
        doc,
        img_filename="06-modal-perfil.png",
        fig_num=12,
        title="Hoja modal de perfil de usuario y acceso a la guia interactiva",
        callouts=[
            (1, "Paso 1: Ficha de Productor Empadronado", "Confirme su nombre (Don Fortunato Quispe), DNI 20000002 y rol empadronado de Productor Agricola."),
            (2, "Paso 2: Guia Interactiva de Uso", "Si necesita repasar el funcionamiento de la app, pulse 'Ver Guia' para desplegar el tour en pantalla."),
            (3, "Paso 3: Desconexion de Sesion", "Toque el boton rojo 'Cerrar Sesion' cuando concluya su jornada o vaya a transferir el celular."),
            (4, "Paso 4: Cancelar Salida", "Si unicamente deseaba consultar su perfil, pulse el boton secundario 'Cerrar' para volver a la app.")
        ]
    )

    doc.add_page_break()

    add_heading_2(doc, "7.2 Confirmacion de Cierre de Sesion")
    add_body_paragraph(
        doc,
        "Al solicitar el cierre de sesion, la aplicacion solicita confirmacion explicita para prevenir salidas accidentales (Figura 13):"
    )

    add_procedure_figure(
        doc,
        img_filename="07-confirmar-cierre-sesion.png",
        fig_num=13,
        title="Dialogo modal de confirmacion y advertencia de cierre de sesion",
        callouts=[
            (1, "Paso 1: Modal de Advertencia de Salida", "Revise el dialogo de seguridad rotulado 'Cerrar Sesion' con icono precautorio."),
            (2, "Paso 2: Garantia de Persistencia Offline", "Lea el mensaje que asegura que sus registros en cola no seran eliminados del almacenamiento local."),
            (3, "Paso 3: Boton Cancelar Salida", "Oprima 'Cancelar' si desea permanecer dentro de su cuenta y continuar registrando labores en campo."),
            (4, "Paso 4: Confirmacion Definitiva", "Presione 'Cerrar Sesion' para cerrar la sesion en memoria y proteger el acceso a su cuenta.")
        ]
    )

    doc.add_page_break()

    add_heading_2(doc, "7.3 Restablecimiento de la Aplicacion")
    add_body_paragraph(
        doc,
        "Una vez confirmada la salida, la aplicacion retorna a la pantalla inicial de inicio de sesion con los campos limpios (Figura 14):"
    )

    add_procedure_figure(
        doc,
        img_filename="08-sesion-cerrada.png",
        fig_num=14,
        title="Pantalla de inicio de sesion restablecida tras salir del sistema",
        callouts=[
            (1, "Paso 1: Cabecera Restablecida", "Compruebe el logotipo oficial de AGRONEX que senala el cierre exitoso de la sesion de trabajo."),
            (2, "Paso 2: Formulario de Acceso Limpio", "Constante que las casillas de DNI y contrasena se encuentren en blanco para un proximo ingreso."),
            (3, "Paso 3: Boton de Ingreso Habilitado", "Verifique que el boton 'Ingresar' este listo para autenticar a un nuevo productor de la cuadrilla."),
            (4, "Paso 4: Selector de Tema Visual", "Si la luminosidad ambiental cambio, toque el icono superior de sol o luna para ajustar el contraste solar.")
        ]
    )

    doc.add_page_break()

    # =========================================================================
    # SECCION 8: MENSAJES DEL SISTEMA Y SOLUCION DE PROBLEMAS
    # =========================================================================
    add_heading_1(doc, "8. Mensajes del Sistema y Solucion de Problemas")
    add_body_paragraph(
        doc,
        "Durante el uso cotidiano en campo pueden suscitarse advertencias preventivas o errores de validacion. "
        "La siguiente tabla consolida los mensajes mas frecuentes, su causa agronómica o tecnica y la accion correctiva a tomar:"
    )

    t_err = doc.add_table(rows=1, cols=4)
    t_err.alignment = WD_TABLE_ALIGNMENT.CENTER
    make_row_header(t_err.rows[0])

    err_headers = ["Mensaje o Alerta en Pantalla", "Tipo de Notificacion", "Causa Tecnica o Agronomica", "Solucion Recomendada"]
    err_widths = [Inches(1.8), Inches(1.1), Inches(1.8), Inches(1.8)]

    err_hdr_cells = t_err.rows[0].cells
    for i, title in enumerate(err_headers):
        err_hdr_cells[i].text = title
        set_cell_shading(err_hdr_cells[i], "E6F1EA")
        set_cell_margins(err_hdr_cells[i], top=50, bottom=50, left=80, right=80)
        set_cell_borders(err_hdr_cells[i],
                         top={"val": "single", "sz": 6, "color": "1F6B43"},
                         bottom={"val": "single", "sz": 6, "color": "1F6B43"})
        p = err_hdr_cells[i].paragraphs[0]
        p.runs[0].font.name = FONT_NAME
        p.runs[0].font.size = Pt(9.5)
        p.runs[0].bold = True
        p.runs[0].font.color.rgb = COLOR_PRIMARY_DARK

    err_data = [
        ("No se permiten fechas futuras en la labor (Regla RN-02)", "Advertencia de Validacion",
         "El agricultor selecciono en el calendario una fecha posterior a la fecha actual del sistema.",
         "Seleccione la fecha de hoy o una fecha anterior en la que se realizo efectivamente el trabajo."),
        ("Materia seca menor a 21.5%: No apta para exportacion (Regla RN-03)", "Alerta Agronomica",
         "En labor de cosecha, se marco 'Para Exportar' pero la materia seca digitada fue inferior a 21.5%.",
         "Cambie el destino de la fruta a 'Mercado Local' o espere el periodo optimo de maduracion del lote."),
        ("Modo Sin Cobertura (Offline): Tus registros se guardan en el celular", "Informativa de Red",
         "El telefono no detecta conexion a Internet ni senal celular en la parcela.",
         "Continue trabajando con normalidad. Los registros quedan guardados en el celular y se enviaran al recuperar senal."),
        ("Sistema en Mantenimiento Tecnico (Codigo 503)", "Aviso del Servidor",
         "El administrador del sistema ha activado temporalmente una ventana de mantenimiento.",
         "No se preocupe. La aplicacion retiene de forma segura los registros en cola sin perdida de informacion."),
        ("Credenciales invalidas: Verifique su DNI y contrasena", "Error de Acceso",
         "El numero de DNI no esta empadronado o la clave ingresada no coincide.",
         "Revise que su DNI tenga exactamente 8 digitos. Si olvido su contrasena, consulte al administrador comunal.")
    ]

    for m_txt, m_tipo, m_causa, m_sol in err_data:
        row = t_err.add_row()
        make_row_cant_split(row)
        for i, val in enumerate([m_txt, m_tipo, m_causa, m_sol]):
            cell = row.cells[i]
            cell.text = val
            set_cell_margins(cell, top=45, bottom=45, left=80, right=80)
            set_cell_borders(cell, bottom={"val": "single", "sz": 4, "color": "D2D8D2"})
            p = cell.paragraphs[0]
            if i == 0:
                p.runs[0].bold = True
            p.runs[0].font.name = FONT_NAME
            p.runs[0].font.size = Pt(8.5)
            p.runs[0].font.color.rgb = COLOR_CHARCOAL

    doc.add_page_break()

    # =========================================================================
    # SECCION 9: PREGUNTAS FRECUENTES (FAQ)
    # =========================================================================
    add_heading_1(doc, "9. Preguntas Frecuentes (FAQ)")

    faq_list = [
        ("Puedo utilizar la aplicacion si en mi parcela no hay ninguna senal de celular?",
         "Si. La aplicacion AGRONEX fue disenada especificamente para trabajar sin cobertura. Puede registrar todas sus labores, "
         "tomar fotos y revisar sus lotes con normalidad. Cuando viaje al pueblo de Andarapa o a una zona con cobertura, "
         "el sistema transmitira automaticamente todos sus registros acumulados."),

        ("Que ocurre si la bateria de mi celular se agota antes de sincronizar?",
         "Sus datos no se perderan. Cada vez que presiona 'Guardar este Trabajo', la informacion queda grabada de inmediato en "
         "la memoria fisica del telefono (AsyncStorage). Al encender nuevamente el celular, encontrara sus registros intactos en "
         "la pestana 'Sincronizar' listos para su envio."),

        ("Por que el sistema me rechaza si intento registrar la cosecha de manana?",
         "Por la regla de negocio agronomico RN-02, que prohibe registrar fechas futuras. Esta directiva garantiza la veracidad y "
         "rigor cientifico del cuaderno digital de campo, un requisito indispensable para obtener certificaciones internacionales de exportacion."),

        ("Que significa que un lote tenga pasaporte digital QR inmutable?",
         "El codigo QR asignado a su lote contiene un identificador unico universal que nunca cambia (Regla RN-01). Permite que "
         "cualquier comprador o consumidor escanee la etiqueta de las jabas y verifique el origen exacto de la fruta, la altitud de la finca "
         "y las buenas practicas agricolas aplicadas en su predio."),

        ("Como se mide y para que sirve el porcentaje de materia seca (% MS)?",
         "La materia seca mide el contenido solido del palto Hass descartando el agua, y es el indicador oficial de madurez y calidad de aceite. "
         "Para ser aceptada en los mercados de exportacion, la fruta debe alcanzar como minimo un 21.5% de materia seca (Regla RN-03)."),

        ("Puedo modificar un registro si me equivoque en la cantidad de jabas?",
         "Si el registro todavia se encuentra en la cola offline de su telefono, puede comunicarse con el tecnico de campo para ajustar "
         "el dato antes de la sincronizacion final. Si ya fue sincronizado, el administrador puede generar una rectificacion justificada "
         "dejando constancia en el historial de auditoria."),

        ("Que sucede si comparto mi telefono con otro agricultor de mi familia?",
         "Cada agricultor debe cerrar su sesion desde la pestana Perfil antes de que el siguiente usuario ingrese su DNI y contrasena. "
         "El sistema almacena los registros de forma segura y separada para cada DNI, evitando cualquier mezcla de labores entre productores."),

        ("Como activo el modo oscuro para ahorrar bateria o trabajar al atardecer?",
         "En la esquina superior derecha del encabezado y en la pantalla de inicio de sesion encontrara el icono de un sol o una luna. "
         "Al tocarlo, la interfaz cambia instantaneamente a fondo oscuro de alto contraste, ideal para condiciones de baja luminosidad.")
    ]

    for q, a in faq_list:
        p_q = doc.add_paragraph()
        p_q.paragraph_format.space_before = Pt(5)
        p_q.paragraph_format.space_after = Pt(2)
        p_q.paragraph_format.keep_with_next = True
        r_q = p_q.add_run(f"P: {q}")
        r_q.font.name = FONT_NAME
        r_q.font.size = Pt(10)
        r_q.bold = True
        r_q.font.color.rgb = COLOR_PRIMARY_DARK

        p_a = doc.add_paragraph()
        p_a.paragraph_format.space_before = Pt(0)
        p_a.paragraph_format.space_after = Pt(5)
        p_a.paragraph_format.line_spacing = 1.12
        r_a = p_a.add_run(f"R: {a}")
        r_a.font.name = FONT_NAME
        r_a.font.size = Pt(9.5)
        r_a.font.color.rgb = COLOR_CHARCOAL

    doc.add_page_break()

    # =========================================================================
    # SECCION 10: GLOSARIO DE TERMINOS
    # =========================================================================
    add_heading_1(doc, "10. Glosario de Terminos Agronomicos y Tecnologicos")
    add_body_paragraph(
        doc,
        "Para facilitar la comprension integral de la terminologia tecnica y agronomica empleada en el sistema, "
        "a continuacion se definen los conceptos fundamentales:"
    )

    glossary_terms = [
        ("AsyncStorage", "Mecanismo de base de datos local y almacenamiento persistente en el dispositivo movil que resguarda los registros y fotografias del agricultor aun sin suministro electrico ni senal celular."),
        ("Biol", "Abono liquido organico obtenido de la fermentacion anaerobica de estiercol y residuos vegetales, enriquecido con minerales locales para nutrir el follaje del palto Hass."),
        ("Cuaderno de Labores", "Bitacora digital oficial donde se registran de forma inmutable todas las intervenciones tecnicas (riego, poda, abonado, sanidad) realizadas en un lote de cultivo."),
        ("Lote", "Unidad productiva minima georreferenciada dentro de una parcela, delimitada por un poligono satelital y caracterizada por una misma variedad, edad de plantas y manejo agronomico."),
        ("Materia Seca (% MS)", "Porcentaje de solidos totales presente en la pulpa del fruto tras la deshidratacion completa en laboratorio o estufa. Define el estatus de exportacion segun la norma RN-03."),
        ("Modo Offline-First", "Patron arquitectonico en el cual la aplicacion responde en 0 milisegundos de forma local sin depender de servidores remotos, encolando las acciones en memoria para su envio posterior."),
        ("Outbox (Cola de Envios)", "Estructura de almacenamiento local en el telefono que conserva en orden cronologico todas las labores realizadas en campo hasta que se establece conexion con el servidor central."),
        ("Pasaporte Digital QR", "Codigo bidimensional emitido para cada lote que vincula la produccion fisica con su ficha publica de trazabilidad en la web mediante un token criptografico seguro."),
        ("Poda Sanitaria", "Labor cultural consistente en la eliminacion de ramas secas, enfermas o entrecruzadas para mejorar la aireacion de la copa y prevenir el desarrollo de hongos y plagas."),
        ("Portainjerto Zutano", "Variedad vigorosa de palto utilizada como patron radicular en Andarapa por su destacada tolerancia a sales y adaptabilidad a suelos andinos franco-arcillosos."),
        ("Reductor Optimista", "Algoritmo funcional en el celular que actualiza la interfaz visual al instante en cuanto el productor presiona Guardar, sin aguardar la confirmacion de la red."),
        ("Sincronizacion Atomica", "Proceso de transmision de datos por lotes (POST /api/sync) donde todas las labores se validan e insertan en bloque dentro de una transaccion SQL con puntos de recuperacion seguros.")
    ]

    for term, definition in glossary_terms:
        p_t = doc.add_paragraph()
        p_t.paragraph_format.space_before = Pt(3.5)
        p_t.paragraph_format.space_after = Pt(2.5)
        p_t.paragraph_format.line_spacing = 1.12
        r_term = p_t.add_run(f"{term}: ")
        r_term.font.name = FONT_NAME
        r_term.font.size = Pt(9.5)
        r_term.bold = True
        r_term.font.color.rgb = COLOR_PRIMARY_DARK

        r_def = p_t.add_run(definition)
        r_def.font.name = FONT_NAME
        r_def.font.size = Pt(9.5)
        r_def.font.color.rgb = COLOR_CHARCOAL

    # Guardar documento DOCX nativo
    OUTPUT_DOCX_PATH.parent.mkdir(parents=True, exist_ok=True)
    doc.save(str(OUTPUT_DOCX_PATH))
    print(f"\n[OK] Documento DOCX generado exitosamente en: {OUTPUT_DOCX_PATH}")
    print(f"     Tamano del archivo: {os.path.getsize(OUTPUT_DOCX_PATH)} bytes")
    return OUTPUT_DOCX_PATH

def update_fields_and_render_pdf():
    """Actualiza campos TOC/TOF en Word COM y exporta a PDF."""
    import win32com.client
    import time
    docx_path = str(OUTPUT_DOCX_PATH.resolve())
    pdf_path = str((MANUALES_DIR / "Manual_Usuario_Productor.pdf").resolve())

    print("\n=== Actualizando campos de Word y renderizando PDF via Word COM 16.0 ===")
    word = win32com.client.Dispatch("Word.Application")
    word.Visible = False
    try:
        time.sleep(0.5)
        doc = word.Documents.Open(docx_path)
        time.sleep(1.5)
        print("  -> Documento abierto en Word")

        # Configurar estilos de TOC para maquetacion compacta
        for attempt in range(3):
            try:
                s_toc1 = doc.Styles(-20) # wdStyleTOC1
                s_toc1.ParagraphFormat.SpaceBefore = 0
                s_toc1.ParagraphFormat.SpaceAfter = 1.0
                s_toc1.ParagraphFormat.LineSpacingRule = 0 # wdLineSpaceSingle

                s_toc2 = doc.Styles(-21) # wdStyleTOC2
                s_toc2.ParagraphFormat.SpaceBefore = 0
                s_toc2.ParagraphFormat.SpaceAfter = 0.5
                s_toc2.ParagraphFormat.LineSpacingRule = 0
                print("  -> Estilos de TOC calibrados a espaciado compacto")
                break
            except Exception:
                time.sleep(1.0)

        # Actualizar campos con reintentos seguros
        print("  -> Actualizando campos y tabla de contenido (TOC)...")
        for attempt in range(5):
            try:
                doc.Fields.Update()
                for toc in doc.TablesOfContents:
                    toc.Update()
                break
            except Exception:
                time.sleep(1.0)

        doc.Save()
        time.sleep(0.5)
        print("  -> Guardado documento actualizado")

        print(f"  -> Exportando a PDF: {pdf_path}")
        doc.ExportAsFixedFormat(pdf_path, 17) # 17 = wdExportFormatPDF
        time.sleep(0.5)
        doc.Close()
        print("[OK] PDF exportado con exito.")
    finally:
        word.Quit()

    return pdf_path

def render_pdf_to_images(pdf_path):
    """Renderiza paginas del PDF a imagenes PNG para revision visual."""
    import pymupdf as fitz
    rendered_dir = MANUALES_DIR / "rendered" / "productor"
    rendered_dir.mkdir(parents=True, exist_ok=True)

    print(f"\n=== Renderizando paginas del PDF a imagenes PNG en {rendered_dir} ===")
    doc = fitz.open(pdf_path)
    total_pages = len(doc)
    print(f"  Total paginas detectadas: {total_pages}")

    rendered_pages = []
    for i in range(total_pages):
        page = doc[i]
        pix = page.get_pixmap(dpi=150)
        page_path = rendered_dir / f"pagina_{i+1:02d}.png"
        pix.save(str(page_path))
        rendered_pages.append(page_path)
        if (i + 1) % 5 == 0 or i == total_pages - 1:
            print(f"  -> Renderizada pagina {i+1:02d} / {total_pages}")

    print(f"[OK] {total_pages} paginas renderizadas exitosamente.")
    return rendered_pages

def main():
    docx_file = build_producer_manual()
    try:
        pdf_file = update_fields_and_render_pdf()
        pages = render_pdf_to_images(pdf_file)
    except Exception as e:
        print(f"[AVISO] Error durante actualizacion o renderizado Word COM: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    main()
