#!/usr/bin/env python3
"""
End-to-End Validation Pipeline Readiness Check for AGRONEX Documentation Toolchain:
1. Technical Diagram Generation (matplotlib + Pillow, 300 DPI, AgTech palette, sans-serif)
2. DOCX Construction (python-docx: Title, H1, H2, APA 7 body, APA 7 3-line table, XP User Story Card, Embedded Diagram with caption & note)
3. Native Microsoft Word COM PDF Export (win32com.client headless ExportAsFixedFormat)
4. Poppler PDF Rasterization (pdftoppm -png -r 150) & Image Verification
5. Resource Consumption & Process Lifecycle Telemetry
"""

import os
import sys
import time
import json
import ctypes
import ctypes.wintypes
import subprocess
import tracemalloc
import datetime
from pathlib import Path
from typing import Dict, Any, List

# Paths
SCRIPTS_DIR = Path(r"C:\Proyectos\agronex\scripts")
DIAGRAM_PATH = SCRIPTS_DIR / "test_diagram.png"
DOCX_PATH = SCRIPTS_DIR / "test_doc.docx"
PDF_PATH = SCRIPTS_DIR / "test_doc.pdf"
PAGE_PREFIX = SCRIPTS_DIR / "test_page"
POPPLER_BIN = Path(r"C:\Users\jquis\AppData\Local\Programs\Poppler\poppler-26.02.0\Library\bin\pdftoppm.EXE")


# ============================================================================
# Windows Native Resource & Process Telemetry Helpers
# ============================================================================

class MEMORYSTATUSEX(ctypes.Structure):
    _fields_ = [
        ("dwLength", ctypes.wintypes.DWORD),
        ("dwMemoryLoad", ctypes.wintypes.DWORD),
        ("ullTotalPhys", ctypes.c_ulonglong),
        ("ullAvailPhys", ctypes.c_ulonglong),
        ("ullTotalPageFile", ctypes.c_ulonglong),
        ("ullAvailPageFile", ctypes.c_ulonglong),
        ("ullTotalVirtual", ctypes.c_ulonglong),
        ("ullAvailVirtual", ctypes.c_ulonglong),
        ("ullAvailExtendedVirtual", ctypes.c_ulonglong),
    ]


class PROCESS_MEMORY_COUNTERS_EX(ctypes.Structure):
    _fields_ = [
        ("cb", ctypes.wintypes.DWORD),
        ("PageFaultCount", ctypes.wintypes.DWORD),
        ("PeakWorkingSetSize", ctypes.c_size_t),
        ("WorkingSetSize", ctypes.c_size_t),
        ("QuotaPeakPagedPoolUsage", ctypes.c_size_t),
        ("QuotaPagedPoolUsage", ctypes.c_size_t),
        ("QuotaPeakNonPagedPoolUsage", ctypes.c_size_t),
        ("QuotaNonPagedPoolUsage", ctypes.c_size_t),
        ("PagefileUsage", ctypes.c_size_t),
        ("PeakPagefileUsage", ctypes.c_size_t),
        ("PrivateUsage", ctypes.c_size_t),
    ]


def get_system_memory() -> Dict[str, Any]:
    stat = MEMORYSTATUSEX()
    stat.dwLength = ctypes.sizeof(MEMORYSTATUSEX)
    ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(stat))
    total_mb = stat.ullTotalPhys / (1024 * 1024)
    avail_mb = stat.ullAvailPhys / (1024 * 1024)
    used_mb = total_mb - avail_mb
    return {
        "memory_load_pct": stat.dwMemoryLoad,
        "total_phys_mb": round(total_mb, 2),
        "avail_phys_mb": round(avail_mb, 2),
        "used_phys_mb": round(used_mb, 2),
    }


def get_current_process_memory() -> Dict[str, float]:
    counters = PROCESS_MEMORY_COUNTERS_EX()
    counters.cb = ctypes.sizeof(PROCESS_MEMORY_COUNTERS_EX)
    k32 = ctypes.windll.kernel32
    k32.GetCurrentProcess.restype = ctypes.c_void_p
    psapi = ctypes.windll.psapi
    psapi.GetProcessMemoryInfo.argtypes = [
        ctypes.c_void_p,
        ctypes.POINTER(PROCESS_MEMORY_COUNTERS_EX),
        ctypes.wintypes.DWORD,
    ]
    psapi.GetProcessMemoryInfo.restype = ctypes.wintypes.BOOL
    handle = k32.GetCurrentProcess()
    ok = psapi.GetProcessMemoryInfo(
        handle, ctypes.byref(counters), ctypes.sizeof(counters)
    )
    if not ok:
        return {"working_set_mb": 0.0, "peak_working_set_mb": 0.0, "private_mb": 0.0}
    return {
        "working_set_mb": round(counters.WorkingSetSize / (1024 * 1024), 2),
        "peak_working_set_mb": round(counters.PeakWorkingSetSize / (1024 * 1024), 2),
        "private_mb": round(counters.PrivateUsage / (1024 * 1024), 2),
    }


def get_winword_processes() -> List[Dict[str, Any]]:
    """Query active WINWORD.EXE processes via tasklist CSV output."""
    try:
        res = subprocess.run(
            ["tasklist", "/FI", "IMAGENAME eq WINWORD.EXE", "/FO", "CSV", "/NH"],
            capture_output=True,
            text=True,
            timeout=10,
        )
        procs = []
        for line in res.stdout.strip().splitlines():
            line = line.strip()
            if not line or "WINWORD.EXE" not in line.upper():
                continue
            parts = [p.strip('"') for p in line.split('","')]
            if len(parts) >= 5:
                procs.append({
                    "image": parts[0],
                    "pid": int(parts[1]) if parts[1].isdigit() else parts[1],
                    "session": parts[2],
                    "mem_usage": parts[4],
                })
        return procs
    except Exception as e:
        return [{"error": str(e)}]


def get_cpu_snapshot() -> Dict[str, float]:
    t = os.times()
    return {
        "user_time_s": round(t.user, 4),
        "system_time_s": round(t.system, 4),
        "total_cpu_s": round(t.user + t.system, 4),
    }


# ============================================================================
# Stage 1: Technical Diagram Generation (matplotlib + PIL, 300 DPI)
# ============================================================================

def stage1_generate_diagram() -> Dict[str, Any]:
    t0 = time.perf_counter()
    cpu0 = get_cpu_snapshot()

    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from matplotlib.patches import FancyBboxPatch
    from PIL import Image

    plt.rcParams["font.family"] = "sans-serif"
    plt.rcParams["font.sans-serif"] = ["Segoe UI", "Arial", "DejaVu Sans"]

    fig, ax = plt.subplots(figsize=(6.4, 1.75), dpi=300)
    fig.patch.set_facecolor("#FFFFFF")
    ax.set_facecolor("#FFFFFF")
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 3.0)
    ax.axis("off")

    # Outer architectural container
    outer = FancyBboxPatch(
        (0.15, 0.15), 9.7, 2.7,
        boxstyle="round,pad=0.06,rounding_size=0.12",
        facecolor="#F8FAF8",
        edgecolor="#C9DED2",
        linewidth=1.2,
    )
    ax.add_patch(outer)
    ax.text(
        5.0, 2.62,
        "AGRONEX: ARQUITECTURA OFFLINE-FIRST Y FLUJO DE SINCRONIZACION (XP)",
        ha="center", va="center", fontsize=8.5, fontweight="bold", color="#0C3B24"
    )

    nodes = [
        (0.45, 1.05, 1.85, 1.25, "#E8F5E9", "#1F6B43", "#0C3B24",
         "1. Captura Campo", "AsyncStorage Outbox\napplyOutbox (0 ms)"),
        (2.85, 1.05, 1.85, 1.25, "#E3F2FD", "#1976D2", "#0D47A1",
         "2. Canal Unico", "POST /api/sync\nLote ClientAction[]"),
        (5.25, 1.05, 1.85, 1.25, "#FFF3E0", "#A25700", "#7C2D12",
         "3. Transaccion SQL", "PostgreSQL 17 withTx\nSAVEPOINT + RN-03"),
        (7.65, 1.05, 1.85, 1.25, "#F3E5F5", "#6B3FA0", "#4A148C",
         "4. Reconciliacion", "Snapshot Canonico\nTrazabilidad QR"),
    ]

    for (x, y, w, h, fill, stroke, text_col, title, subtitle) in nodes:
        box = FancyBboxPatch(
            (x, y), w, h,
            boxstyle="round,pad=0.04,rounding_size=0.10",
            facecolor=fill,
            edgecolor=stroke,
            linewidth=1.5,
        )
        ax.add_patch(box)
        ax.text(
            x + w / 2, y + h - 0.32, title,
            ha="center", va="center", fontsize=7.8, fontweight="bold", color=text_col
        )
        ax.text(
            x + w / 2, y + 0.42, subtitle,
            ha="center", va="center", fontsize=6.8, color="#232B25", linespacing=1.25
        )

    # Arrows between nodes
    arrow_xs = [(2.32, 2.82), (4.72, 5.22), (7.12, 7.62)]
    for (x1, x2) in arrow_xs:
        ax.annotate(
            "",
            xy=(x2, 1.67), xytext=(x1, 1.67),
            arrowprops=dict(arrowstyle="-|>", color="#263238", lw=1.5, mutation_scale=11),
        )

    # Clean orthogonal feedback loop underneath boxes (zero overlap with boxes)
    ax.plot([8.57, 8.57, 1.37, 1.37], [1.00, 0.68, 0.68, 0.96], color="#515E53", lw=1.1, ls="--")
    ax.annotate(
        "",
        xy=(1.37, 1.01), xytext=(1.37, 0.85),
        arrowprops=dict(arrowstyle="-|>", color="#515E53", lw=1.1, mutation_scale=10),
    )
    ax.text(
        5.0, 0.38,
        "Ciclo iterativo de confirmacion idempotente (applied_actions) y purga de cola local",
        ha="center", va="center", fontsize=6.6, style="italic", color="#515E53"
    )

    fig.savefig(str(DIAGRAM_PATH), format="png", dpi=300, bbox_inches="tight", pad_inches=0.06)
    plt.close(fig)

    # Verify with Pillow
    with Image.open(DIAGRAM_PATH) as im:
        width, height = im.size
        mode = im.mode
        dpi_info = im.info.get("dpi", (0, 0))
        im.verify()

    t1 = time.perf_counter()
    cpu1 = get_cpu_snapshot()
    file_size = DIAGRAM_PATH.stat().st_size

    return {
        "status": "PASS",
        "path": str(DIAGRAM_PATH),
        "file_size_bytes": file_size,
        "dimensions_px": f"{width}x{height}",
        "color_mode": mode,
        "dpi": [round( dpi_info[0] ), round( dpi_info[1] )] if dpi_info else None,
        "wall_time_ms": round((t1 - t0) * 1000, 2),
        "cpu_time_ms": round((cpu1["total_cpu_s"] - cpu0["total_cpu_s"]) * 1000, 2),
        "mem_after": get_current_process_memory(),
    }


# ============================================================================
# Stage 2: Build Test DOCX Document (python-docx)
# ============================================================================

def set_cell_borders(cell, top=None, bottom=None, left=None, right=None):
    from docx.oxml import OxmlElement
    from docx.oxml.ns import qn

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


def set_cell_margins(cell, top=60, bottom=60, left=110, right=110):
    from docx.oxml import OxmlElement
    from docx.oxml.ns import qn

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


def format_run(run, font_name="Times New Roman", size_pt=12.0, bold=False, italic=False, color_rgb=(0, 0, 0)):
    from docx.shared import Pt, RGBColor
    run.font.name = font_name
    run.font.size = Pt(size_pt)
    run.bold = bold
    run.italic = italic
    run.font.color.rgb = RGBColor(*color_rgb)


def stage2_build_docx() -> Dict[str, Any]:
    t0 = time.perf_counter()
    cpu0 = get_cpu_snapshot()

    import docx
    from docx.shared import Inches, Pt, RGBColor
    from docx.enum.text import WD_ALIGN_PARAGRAPH
    from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL

    doc = docx.Document()

    # Page setup: US Letter with 1-inch margins on all sides
    section = doc.sections[0]
    section.page_width = Inches(8.5)
    section.page_height = Inches(11.0)
    section.top_margin = Inches(1.0)
    section.bottom_margin = Inches(1.0)
    section.left_margin = Inches(1.0)
    section.right_margin = Inches(1.0)

    # Footer with centered page number
    footer = section.footer
    fp = footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    fr = fp.add_run("1")
    format_run(fr, size_pt=12.0)

    # 1. Title
    p_title = doc.add_paragraph()
    p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_title.paragraph_format.space_before = Pt(0)
    p_title.paragraph_format.space_after = Pt(4)
    p_title.paragraph_format.keep_with_next = True
    r_title = p_title.add_run("CAPITULO: DESARROLLO DE SOFTWARE")
    format_run(r_title, size_pt=14.0, bold=True, color_rgb=(31, 58, 95))

    # 2. Heading 1
    p_h1 = doc.add_paragraph()
    p_h1.paragraph_format.space_before = Pt(2)
    p_h1.paragraph_format.space_after = Pt(2)
    p_h1.paragraph_format.keep_with_next = True
    r_h1 = p_h1.add_run("1. Planificacion")
    format_run(r_h1, size_pt=13.0, bold=True, color_rgb=(31, 58, 95))

    # 3. Heading 2
    p_h2 = doc.add_paragraph()
    p_h2.paragraph_format.space_before = Pt(1)
    p_h2.paragraph_format.space_after = Pt(2)
    p_h2.paragraph_format.keep_with_next = True
    r_h2 = p_h2.add_run("1.1 Requerimientos Funcionales y Historias de Usuario")
    format_run(r_h2, size_pt=12.0, bold=True, color_rgb=(46, 108, 181))

    # 4. Body Paragraph with APA 7 Indentation (0.5 in first line indent, double-spaced)
    p_body = doc.add_paragraph()
    p_body.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p_body.paragraph_format.first_line_indent = Inches(0.5)
    p_body.paragraph_format.line_spacing = 2.0
    p_body.paragraph_format.space_before = Pt(0)
    p_body.paragraph_format.space_after = Pt(2)
    r_body = p_body.add_run(
        "El sistema AGRONEX implementa una arquitectura Offline-First para la trazabilidad "
        "agronomica de palto Hass en el distrito de Andarapa (2,000 a 3,800 m s.n.m.), "
        "garantizando latencia visual de 0 ms y validacion de materia seca minima de 21.5%."
    )
    format_run(r_body, size_pt=12.0)

    # 5. APA 7 Three-Line Table
    p_t1_label = doc.add_paragraph()
    p_t1_label.paragraph_format.space_before = Pt(1)
    p_t1_label.paragraph_format.space_after = Pt(0)
    p_t1_label.paragraph_format.keep_with_next = True
    r_t1_label = p_t1_label.add_run("Tabla 1")
    format_run(r_t1_label, size_pt=12.0, bold=True)

    p_t1_title = doc.add_paragraph()
    p_t1_title.paragraph_format.space_before = Pt(0)
    p_t1_title.paragraph_format.space_after = Pt(2)
    p_t1_title.paragraph_format.keep_with_next = True
    r_t1_title = p_t1_title.add_run("Requerimientos funcionales verificados en el pipeline de AGRONEX")
    format_run(r_t1_title, size_pt=12.0, italic=True)

    apa_table = doc.add_table(rows=3, cols=4)
    apa_table.alignment = WD_TABLE_ALIGNMENT.CENTER
    apa_table.autofit = False
    col_widths_t1 = [Inches(0.85), Inches(1.75), Inches(2.70), Inches(1.20)]

    headers_t1 = ["ID", "Requerimiento", "Regla de negocio asociada", "Modulo"]
    rows_t1 = [
        ["RF-001", "Inmutabilidad de lote", "RN-01: Codigo y qrToken UUID v4 inmutables", "Trazabilidad"],
        ["RF-002", "Control de cosecha", "RN-03: Materia seca >= 21.5% para exportacion", "Campo Offline"],
    ]

    border_none = {"val": "none", "sz": 0, "color": "FFFFFF"}
    border_top_bottom_thick = {"val": "single", "sz": 8, "color": "000000"}   # 1.0 pt
    border_header_bottom = {"val": "single", "sz": 6, "color": "000000"}      # 0.75 pt

    for c_idx, h_text in enumerate(headers_t1):
        cell = apa_table.cell(0, c_idx)
        cell.width = col_widths_t1[c_idx]
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        set_cell_margins(cell, top=50, bottom=50, left=100, right=100)
        set_cell_borders(
            cell,
            top=border_top_bottom_thick,
            bottom=border_header_bottom,
            left=border_none,
            right=border_none,
        )
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(0)
        r = p.add_run(h_text)
        format_run(r, size_pt=11.0, bold=True)

    for r_idx, row_data in enumerate(rows_t1, start=1):
        is_last = r_idx == len(rows_t1)
        for c_idx, val in enumerate(row_data):
            cell = apa_table.cell(r_idx, c_idx)
            cell.width = col_widths_t1[c_idx]
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            set_cell_margins(cell, top=45, bottom=45, left=100, right=100)
            set_cell_borders(
                cell,
                top=border_none,
                bottom=border_top_bottom_thick if is_last else border_none,
                left=border_none,
                right=border_none,
            )
            p = cell.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER if c_idx in (0, 3) else WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            r = p.add_run(val)
            format_run(r, size_pt=11.0)

    p_t1_note = doc.add_paragraph()
    p_t1_note.paragraph_format.space_before = Pt(1)
    p_t1_note.paragraph_format.space_after = Pt(3)
    r_t1_n1 = p_t1_note.add_run("Nota. ")
    format_run(r_t1_n1, size_pt=10.5, italic=True)
    r_t1_n2 = p_t1_note.add_run("Elaboracion propia con base en la especificacion tecnica de AGRONEX.")
    format_run(r_t1_n2, size_pt=10.5)

    # 6. XP User Story Card Grid Table
    p_t2_label = doc.add_paragraph()
    p_t2_label.paragraph_format.space_before = Pt(1)
    p_t2_label.paragraph_format.space_after = Pt(0)
    p_t2_label.paragraph_format.keep_with_next = True
    r_t2_label = p_t2_label.add_run("Tabla 2")
    format_run(r_t2_label, size_pt=12.0, bold=True)

    p_t2_title = doc.add_paragraph()
    p_t2_title.paragraph_format.space_before = Pt(0)
    p_t2_title.paragraph_format.space_after = Pt(2)
    p_t2_title.paragraph_format.keep_with_next = True
    r_t2_title = p_t2_title.add_run("Historia de usuario HU-01: Sincronizacion por lotes mediante cola Outbox")
    format_run(r_t2_title, size_pt=12.0, italic=True)

    xp_table = doc.add_table(rows=5, cols=4)
    xp_table.alignment = WD_TABLE_ALIGNMENT.CENTER
    xp_table.autofit = False
    xp_col_w = Inches(1.625)  # 4 * 1.625 = 6.5 in (468 pt)
    border_box = {"val": "single", "sz": 4, "color": "000000"}  # 0.5 pt grid border

    for row in xp_table.rows:
        for cell in row.cells:
            cell.width = xp_col_w
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            set_cell_margins(cell, top=30, bottom=30, left=90, right=90)
            set_cell_borders(cell, top=border_box, bottom=border_box, left=border_box, right=border_box)

    # Merges per XP Card template
    xp_table.cell(0, 1).merge(xp_table.cell(0, 3))
    xp_table.cell(3, 0).merge(xp_table.cell(3, 3))
    xp_table.cell(4, 0).merge(xp_table.cell(4, 3))

    def fill_xp_cell(r_i, c_i, label_bold, value_reg=None):
        p = xp_table.cell(r_i, c_i).paragraphs[0]
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(0)
        rb = p.add_run(label_bold)
        format_run(rb, size_pt=10.5, bold=True)
        if value_reg:
            rr = p.add_run(value_reg)
            format_run(rr, size_pt=10.5, bold=False)

    fill_xp_cell(0, 0, "HU-01")
    fill_xp_cell(0, 1, "Sincronizacion por lotes mediante cola Outbox")
    fill_xp_cell(1, 0, "Usuario:")
    fill_xp_cell(1, 1, "", "Productor / Admin")
    fill_xp_cell(1, 2, "Prioridad:")
    fill_xp_cell(1, 3, "", "Alta")
    fill_xp_cell(2, 0, "Puntos estimados:")
    fill_xp_cell(2, 1, "", "5 (aprox. 2 semanas)")
    fill_xp_cell(2, 2, "Iteracion:")
    fill_xp_cell(2, 3, "", "Iteracion 1")
    fill_xp_cell(
        3, 0, "Descripcion: ",
        "Como productor de palto Hass, quiero registrar labores en campo sin red y sincronizarlas via POST /api/sync."
    )
    fill_xp_cell(
        4, 0, "Criterios de aceptacion: ",
        "1) Reductor applyOutbox actualiza la vista en 0 ms; 2) Aislamiento con SAVEPOINT e idempotencia en applied_actions."
    )

    p_t2_note = doc.add_paragraph()
    p_t2_note.paragraph_format.space_before = Pt(1)
    p_t2_note.paragraph_format.space_after = Pt(3)
    r_t2_n1 = p_t2_note.add_run("Nota. ")
    format_run(r_t2_n1, size_pt=10.5, italic=True)
    r_t2_n2 = p_t2_note.add_run("Elaboracion propia, segun el formato de historia de usuario de XP.")
    format_run(r_t2_n2, size_pt=10.5)

    # 7. Embedded Test Diagram with Caption Above and Note Below
    p_f1_label = doc.add_paragraph()
    p_f1_label.paragraph_format.space_before = Pt(1)
    p_f1_label.paragraph_format.space_after = Pt(0)
    p_f1_label.paragraph_format.keep_with_next = True
    r_f1_label = p_f1_label.add_run("Figura 1")
    format_run(r_f1_label, size_pt=12.0, bold=True)

    p_f1_title = doc.add_paragraph()
    p_f1_title.paragraph_format.space_before = Pt(0)
    p_f1_title.paragraph_format.space_after = Pt(2)
    p_f1_title.paragraph_format.keep_with_next = True
    r_f1_title = p_f1_title.add_run("Arquitectura de sincronizacion Offline-First del sistema AGRONEX")
    format_run(r_f1_title, size_pt=12.0, italic=True)

    p_img = doc.add_paragraph()
    p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_img.paragraph_format.space_before = Pt(0)
    p_img.paragraph_format.space_after = Pt(1)
    p_img.paragraph_format.keep_with_next = True
    r_img = p_img.add_run()
    r_img.add_picture(str(DIAGRAM_PATH), width=Inches(4.9))

    p_f1_note = doc.add_paragraph()
    p_f1_note.paragraph_format.space_before = Pt(1)
    p_f1_note.paragraph_format.space_after = Pt(0)
    r_f1_n1 = p_f1_note.add_run("Nota. ")
    format_run(r_f1_n1, size_pt=10.5, italic=True)
    r_f1_n2 = p_f1_note.add_run("El flujo ilustra la cola local Outbox, el endpoint POST /api/sync y la reconciliacion del Snapshot.")
    format_run(r_f1_n2, size_pt=10.5)

    doc.save(str(DOCX_PATH))

    t1 = time.perf_counter()
    cpu1 = get_cpu_snapshot()

    return {
        "status": "PASS",
        "path": str(DOCX_PATH),
        "file_size_bytes": DOCX_PATH.stat().st_size,
        "paragraphs_count": len(doc.paragraphs),
        "tables_count": len(doc.tables),
        "wall_time_ms": round((t1 - t0) * 1000, 2),
        "cpu_time_ms": round((cpu1["total_cpu_s"] - cpu0["total_cpu_s"]) * 1000, 2),
        "mem_after": get_current_process_memory(),
    }


# ============================================================================
# Stage 3: Native Microsoft Word COM PDF Export (win32com.client)
# ============================================================================

def stage3_export_pdf_word_com() -> Dict[str, Any]:
    t0 = time.perf_counter()
    cpu0 = get_cpu_snapshot()

    import pythoncom
    import win32com.client
    import pypdf

    pre_procs = get_winword_processes()

    pythoncom.CoInitialize()
    word_app = None
    doc = None
    during_procs = []
    word_version = "Unknown"
    word_build = "Unknown"

    try:
        word_app = win32com.client.DispatchEx("Word.Application")
        word_app.Visible = False
        word_app.DisplayAlerts = 0  # wdAlertsNone
        word_version = str(word_app.Version)
        word_build = str(getattr(word_app, "Build", word_version))

        doc = word_app.Documents.Open(
            str(DOCX_PATH.resolve()),
            ConfirmConversions=False,
            ReadOnly=True,
            AddToRecentFiles=False,
            Visible=False,
        )

        during_procs = get_winword_processes()

        # wdExportFormatPDF = 17, wdExportOptimizeForPrint = 0
        doc.ExportAsFixedFormat(
            OutputFileName=str(PDF_PATH.resolve()),
            ExportFormat=17,
            OpenAfterExport=False,
            OptimizeFor=0,
            Range=0,
            From=1,
            To=1,
            Item=0,
            IncludeDocProps=True,
            KeepIRM=True,
            CreateBookmarks=1,
            DocStructureTags=True,
            BitmapMissingFonts=True,
            UseISO19005_1=False,
        )
    finally:
        if doc is not None:
            doc.Close(SaveChanges=0)
        if word_app is not None:
            word_app.Quit()
        pythoncom.CoUninitialize()

    # Brief pause to allow OS process table cleanup after Quit()
    time.sleep(0.35)
    post_procs = get_winword_processes()

    # Inspect generated PDF via pypdf
    reader = pypdf.PdfReader(str(PDF_PATH))
    num_pages = len(reader.pages)
    page0 = reader.pages[0]
    mediabox = [float(page0.mediabox.width), float(page0.mediabox.height)]
    extracted_text = page0.extract_text() or ""

    t1 = time.perf_counter()
    cpu1 = get_cpu_snapshot()

    return {
        "status": "PASS" if PDF_PATH.exists() and num_pages >= 1 else "FAIL",
        "path": str(PDF_PATH),
        "file_size_bytes": PDF_PATH.stat().st_size if PDF_PATH.exists() else 0,
        "word_version": f"{word_version} (Build {word_build})",
        "pdf_page_count": num_pages,
        "page_1_mediabox_pt": mediabox,
        "extracted_text_length": len(extracted_text),
        "winword_before_count": len(pre_procs),
        "winword_during": during_procs,
        "winword_after_count": len(post_procs),
        "zero_orphaned_processes": len(post_procs) == len(pre_procs),
        "wall_time_ms": round((t1 - t0) * 1000, 2),
        "cpu_time_ms": round((cpu1["total_cpu_s"] - cpu0["total_cpu_s"]) * 1000, 2),
        "mem_after": get_current_process_memory(),
    }


# ============================================================================
# Stage 4: Rasterize Page 1 via Poppler pdftoppm & Verify Image
# ============================================================================

def stage4_rasterize_poppler() -> Dict[str, Any]:
    t0 = time.perf_counter()
    cpu0 = get_cpu_snapshot()

    from PIL import Image, ImageStat

    for stale in SCRIPTS_DIR.glob("test_page*.png"):
        stale.unlink(missing_ok=True)

    cmd = [
        str(POPPLER_BIN),
        "-png",
        "-r",
        "150",
        str(PDF_PATH),
        str(PAGE_PREFIX),
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=30)

    # Identify generated page image(s)
    candidates = sorted(SCRIPTS_DIR.glob("test_page*.png"))
    if not candidates:
        raise RuntimeError(f"pdftoppm produced no PNG files. stderr={proc.stderr}")

    page1_path = candidates[0]

    with Image.open(page1_path) as im_verify:
        im_verify.verify()

    with Image.open(page1_path) as im:
        width, height = im.size
        mode = im.mode
        dpi_info = im.info.get("dpi", (0, 0))
        stat = ImageStat.Stat(im.convert("RGB"))
        mean_rgb = [round(v, 2) for v in stat.mean]
        stddev_rgb = [round(v, 2) for v in stat.stddev]

    t1 = time.perf_counter()
    cpu1 = get_cpu_snapshot()

    return {
        "status": "PASS" if proc.returncode == 0 and page1_path.exists() else "FAIL",
        "command_executed": " ".join(cmd),
        "return_code": proc.returncode,
        "generated_files": [str(p) for p in candidates],
        "page1_path": str(page1_path),
        "file_size_bytes": page1_path.stat().st_size,
        "dimensions_px": f"{width}x{height}",
        "color_mode": mode,
        "dpi": [round(dpi_info[0]), round(dpi_info[1])] if dpi_info else None,
        "mean_rgb": mean_rgb,
        "stddev_rgb": stddev_rgb,
        "non_blank_verified": any(s > 5.0 for s in stddev_rgb),
        "wall_time_ms": round((t1 - t0) * 1000, 2),
        "cpu_time_ms": round((cpu1["total_cpu_s"] - cpu0["total_cpu_s"]) * 1000, 2),
        "mem_after": get_current_process_memory(),
    }


def main():
    tracemalloc.start()
    pipeline_t0 = time.perf_counter()
    pipeline_cpu0 = get_cpu_snapshot()
    sys_mem_start = get_system_memory()
    proc_mem_start = get_current_process_memory()

    s1 = stage1_generate_diagram()
    s2 = stage2_build_docx()
    s3 = stage3_export_pdf_word_com()
    s4 = stage4_rasterize_poppler()

    pipeline_t1 = time.perf_counter()
    pipeline_cpu1 = get_cpu_snapshot()
    sys_mem_end = get_system_memory()
    proc_mem_end = get_current_process_memory()
    current_traced, peak_traced = tracemalloc.get_traced_memory()
    tracemalloc.stop()

    report = {
        "timestamp": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "system_memory_start": sys_mem_start,
        "system_memory_end": sys_mem_end,
        "python_process_memory_start": proc_mem_start,
        "python_process_memory_end": proc_mem_end,
        "python_tracemalloc_peak_mb": round(peak_traced / (1024 * 1024), 2),
        "total_pipeline_wall_time_ms": round((pipeline_t1 - pipeline_t0) * 1000, 2),
        "total_pipeline_cpu_time_ms": round((pipeline_cpu1["total_cpu_s"] - pipeline_cpu0["total_cpu_s"]) * 1000, 2),
        "stages": {
            "stage1_diagram": s1,
            "stage2_docx": s2,
            "stage3_word_com_pdf": s3,
            "stage4_poppler_raster": s4,
        },
    }

    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
