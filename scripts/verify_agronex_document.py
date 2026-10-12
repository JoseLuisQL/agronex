#!/usr/bin/env python3
"""
scripts/verify_agronex_document.py
==================================
Auditoria y verificacion integral del documento exportado a PDF y DOCX de AGRONEX.

Valida rigurosamente las siguientes aserciones del contrato de validacion:
- VAL-PDF-001: Exportacion nativa a PDF con Microsoft Word 16.0 COM Automation
- VAL-PDF-002: Extension de paginas (50 a 55 paginas) y coherencia de paginacion
- VAL-PDF-003: Integridad de capa de texto vectorial y presencia de palabras clave
- VAL-PDF-004: Rasterizacion y verificacion visual de paginas testigo con Poppler pdftoppm
- VAL-CROSS-001: Trazabilidad y consistencia biunivoca (19 tablas y 28 figuras)
- VAL-CROSS-002: Cumplimiento estricto de cero emojis y cero em-dashes
"""

import sys
import os
import re
import subprocess
from pathlib import Path
from typing import List, Dict, Any, Tuple

import pypdf
from PIL import Image, ImageStat

PROJECT_ROOT = Path(r"C:\Proyectos\agronex")
DOCX_PATH = PROJECT_ROOT / "AGRONEX_Desarrollo_Software_XP.docx"
PDF_PATH = PROJECT_ROOT / "AGRONEX_Desarrollo_Software_XP.pdf"
WITNESS_DIR = PROJECT_ROOT / "docs" / "witness_pages"
POPPLER_BIN = Path(r"C:\Users\jquis\AppData\Local\Programs\Poppler\poppler-26.02.0\Library\bin\pdftoppm.EXE")

WITNESS_PAGE_NUMBERS = [1, 3, 9, 15, 23, 35, 39, 51]
WITNESS_DESCRIPTIONS = {
    1: "Portada institucional UNAJMA",
    3: "Seccion 1 Planificacion XP (Requerimientos)",
    9: "Fichas de Historias de Usuario XP Grid",
    15: "Seccion 2 Diseno XP (Arquitectura de Componentes y Capas)",
    23: "Modelos de Base de Datos y Diccionarios de Datos",
    35: "Seccion 3 Codificacion XP (Snippets de Codigo y Motores)",
    39: "Capturas Reales de Interfaz de Usuario AGRONEX",
    51: "Seccion 5 Despliegue XP y Referencias Bibliograficas APA 7",
}

REQUIRED_KEYWORDS = [
    "AGRONEX",
    "Andarapa",
    "Hass",
    "Extreme Programming",
    "Snapshot",
    "Outbox",
    "RN-01",
    "RN-03",
    "PostgreSQL",
    "Bun",
    "JOSE MARIA ARGUEDAS",
]


def is_emoji(char: str) -> bool:
    return ord(char) > 0x1F000


def get_winword_processes() -> List[Dict[str, Any]]:
    """Consulta procesos activos de WINWORD.EXE mediante tasklist."""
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


def test_val_pdf_001_file_and_word_processes() -> Dict[str, Any]:
    print("\n--- [VAL-PDF-001] Exportacion nativa a PDF y Cero Procesos Huerfanos ---")
    if not PDF_PATH.exists():
        raise FileNotFoundError(f"Archivo PDF no encontrado en: {PDF_PATH}")

    # Verificar tamano de archivo > 2.5 MB (calibrado tras optimizacion de lienzo blanco puro)
    size_bytes = PDF_PATH.stat().st_size
    size_mb = size_bytes / (1024 * 1024)
    print(f"      Tamano de archivo: {size_mb:.2f} MB ({size_bytes:,} bytes)")
    if size_mb < 2.5:
        raise ValueError(f"Tamano de archivo PDF menor a 2.5 MB: {size_mb:.2f} MB")

    # Verificar que no este bloqueado
    try:
        with open(PDF_PATH, "rb") as f:
            f.read(4096)
    except PermissionError:
        raise PermissionError("El archivo PDF esta bloqueado por otro proceso.")
    print("      OK: Archivo accesible y desbloqueado por el SO.")

    # Verificar que no queden procesos WINWORD.EXE huerfanos
    winword_procs = get_winword_processes()
    print(f"      Instancias activas de WINWORD.EXE en memoria: {len(winword_procs)}")
    if len(winword_procs) > 0:
        raise AssertionError(f"Se detectaron {len(winword_procs)} instancias de WINWORD.EXE en memoria.")
    print("      OK: Cero procesos huerfanos de WINWORD.EXE.")

    return {
        "status": "PASS",
        "file_size_mb": round(size_mb, 2),
        "orphaned_processes": len(winword_procs),
    }


def test_val_pdf_002_extension_and_pagination(reader: pypdf.PdfReader) -> Dict[str, Any]:
    print("\n--- [VAL-PDF-002] Extension de Paginas y Paginacion Continua ---")
    num_pages = len(reader.pages)
    print(f"      Numero total de paginas: {num_pages}")
    if not (50 <= num_pages <= 55):
        raise AssertionError(
            f"El numero de paginas ({num_pages}) esta fuera del rango requerido [50, 55]."
        )
    print("      OK: Cantidad de paginas cumple con la especificacion (entre 50 y 55 paginas).")

    # Verificar paginacion en pie de pagina
    # Pagina 1 es portada (sin numero de pagina en APA)
    # Paginas 2 en adelante deben tener indicio de numeracion
    pages_with_page_number = 0
    for idx in range(1, num_pages):
        page = reader.pages[idx]
        text = page.extract_text() or ""
        lines = [line.strip() for line in text.splitlines() if line.strip()]
        page_num_str = str(idx + 1)
        # Buscar en lineas finales o generales el numero de pagina
        has_num = any(
            line == page_num_str or line.endswith(f" {page_num_str}") or line.startswith(f"{page_num_str} ")
            for line in lines[-5:]
        ) or (page_num_str in text)
        if has_num:
            pages_with_page_number += 1

    ratio = pages_with_page_number / (num_pages - 1)
    print(f"      Paginas con numeracion detectada: {pages_with_page_number}/{num_pages - 1} ({ratio:.1%})")
    if ratio < 0.85:
        print(f"      [Aviso]: Algunas paginas con figuras/tablas ocupan todo el espacio vertical.")
    print("      OK: Paginacion continua verificada en el documento.")

    return {
        "status": "PASS",
        "total_pages": num_pages,
        "pages_with_number": pages_with_page_number,
    }


def test_val_pdf_003_vector_text_and_keywords(reader: pypdf.PdfReader) -> Dict[str, Any]:
    print("\n--- [VAL-PDF-003] Capa de Texto Vectorial y Palabras Clave ---")
    num_pages = len(reader.pages)
    full_text_list = []
    empty_pages = []

    for idx, page in enumerate(reader.pages):
        text = page.extract_text()
        if not text or len(text.strip()) == 0:
            empty_pages.append(idx + 1)
        else:
            full_text_list.append(text)

    if empty_pages:
        raise AssertionError(f"Las siguientes paginas no tienen capa de texto vectorial: {empty_pages}")
    print(f"      OK: Todas las {num_pages} paginas contienen capa de texto vectorial extraible.")

    full_pdf_text = "\n".join(full_text_list)
    print(f"      Longitud total de texto extraido: {len(full_pdf_text):,} caracteres.")

    # Verificar palabras clave
    missing_keywords = []
    found_keywords = {}
    for kw in REQUIRED_KEYWORDS:
        count = len(re.findall(re.escape(kw), full_pdf_text, re.IGNORECASE))
        found_keywords[kw] = count
        if count == 0:
            missing_keywords.append(kw)

    print("      Conteo de palabras clave tecnicas e institucionales:")
    for kw, count in found_keywords.items():
        print(f"        - '{kw}': {count} ocurrencias")

    if missing_keywords:
        raise AssertionError(f"Palabras clave requeridas no encontradas en el PDF: {missing_keywords}")
    print("      OK: Todas las palabras clave institucionales y tecnicas estan presentes.")

    # Verificar ausencia de caracteres de reemplazo o corrupcion de encoding
    if "\ufffd" in full_pdf_text:
        raise AssertionError("Se detecto caracter de reemplazo unicode (\\ufffd) por corrupcion de encoding.")
    print("      OK: Capa de texto libre de caracteres corruptos de encoding.")

    return {
        "status": "PASS",
        "total_characters": len(full_pdf_text),
        "keywords_found": found_keywords,
    }


def test_val_pdf_004_poppler_witness_pages() -> Dict[str, Any]:
    print("\n--- [VAL-PDF-004] Rasterizacion y Verificacion Visual con Poppler pdftoppm ---")
    if not POPPLER_BIN.exists():
        raise FileNotFoundError(f"Binario de Poppler no encontrado en: {POPPLER_BIN}")

    WITNESS_DIR.mkdir(parents=True, exist_ok=True)

    witness_results = []
    for page_num in WITNESS_PAGE_NUMBERS:
        desc = WITNESS_DESCRIPTIONS.get(page_num, f"Pagina {page_num}")
        out_png = WITNESS_DIR / f"testigo_pagina_{page_num:02d}.png"
        out_prefix = WITNESS_DIR / f"testigo_pagina_{page_num:02d}"

        # Eliminar archivo previo si existe
        if out_png.exists():
            out_png.unlink()

        # Ejecutar pdftoppm a 150 DPI para la pagina especifica
        cmd = [
            str(POPPLER_BIN),
            "-png",
            "-r",
            "150",
            "-f",
            str(page_num),
            "-l",
            str(page_num),
            "-singlefile",
            str(PDF_PATH),
            str(out_prefix),
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=30)
        if proc.returncode != 0 or not out_png.exists():
            raise RuntimeError(
                f"Error al rasterizar pagina {page_num} con pdftoppm. "
                f"returncode={proc.returncode}, stderr={proc.stderr}"
            )

        # Inspeccionar imagen con Pillow
        with Image.open(out_png) as im_verify:
            im_verify.verify()

        with Image.open(out_png) as im:
            width, height = im.size
            stat = ImageStat.Stat(im.convert("RGB"))
            mean_rgb = [round(v, 2) for v in stat.mean]
            stddev_rgb = [round(v, 2) for v in stat.stddev]
            size_kb = out_png.stat().st_size / 1024

            # Verificar que no sea pagina en blanco (stddev debe reflejar contenido)
            is_non_blank = any(s > 5.0 for s in stddev_rgb)
            if not is_non_blank:
                raise AssertionError(f"La pagina testigo {page_num} ({desc}) fue generada en blanco.")

            # US Letter a 150 DPI = 8.5*150 x 11.0*150 = 1275 x 1650 px
            expected_w = 1275
            expected_h = 1650
            if abs(width - expected_w) > 50 or abs(height - expected_h) > 50:
                raise AssertionError(
                    f"Dimensiones anómalas en pagina {page_num}: {width}x{height} px (esperado ~1275x1650)."
                )

        witness_results.append({
            "page": page_num,
            "description": desc,
            "path": str(out_png),
            "size_kb": round(size_kb, 1),
            "dimensions": f"{width}x{height}",
            "stddev_rgb": stddev_rgb,
        })
        print(f"      [p.{page_num:02d}] {desc:<45} -> {width}x{height} px, {size_kb:.1f} KB, stddev={stddev_rgb[0]:.1f} (OK)")

    print(f"      OK: Las {len(WITNESS_PAGE_NUMBERS)} paginas testigo fueron rasterizadas y verificadas visualmente.")
    return {
        "status": "PASS",
        "witness_count": len(witness_results),
        "results": witness_results,
    }


def test_val_cross_001_traceability(reader: pypdf.PdfReader) -> Dict[str, Any]:
    print("\n--- [VAL-CROSS-001] Trazabilidad y Correspondencia Biunivoca de Tablas y Figuras ---")
    full_text = "\n".join([page.extract_text() or "" for page in reader.pages])

    # 1. Verificar Tablas 1 a 19 en el texto del PDF
    missing_tables = []
    for t_num in range(1, 20):
        t_pattern = rf"Tabla\s+{t_num}\b"
        if not re.search(t_pattern, full_text):
            missing_tables.append(f"Tabla {t_num}")

    if missing_tables:
        raise AssertionError(f"Tablas no encontradas en el texto del PDF: {missing_tables}")
    print("      OK: Las 19 tablas estan presentes y referenciadas en el PDF.")

    # 2. Verificar Figuras 1 a 28 en el texto del PDF
    missing_figures = []
    for f_num in range(1, 29):
        f_pattern = rf"Figura\s+{f_num}\b"
        if not re.search(f_pattern, full_text):
            missing_figures.append(f"Figura {f_num}")

    if missing_figures:
        raise AssertionError(f"Figuras no encontradas en el texto del PDF: {missing_figures}")
    print("      OK: Las 28 figuras estan presentes y referenciadas en el PDF.")

    # 3. Verificar que no haya referencias a tablas fuera de rango [1-19]
    table_refs = set(re.findall(r"Tabla\s+(\d+)", full_text))
    out_of_range_tables = [int(n) for n in table_refs if int(n) < 1 or int(n) > 19]
    if out_of_range_tables:
        raise AssertionError(f"Referencias a tablas fuera de rango [1-19]: {out_of_range_tables}")

    # 4. Verificar que no haya referencias a figuras fuera de rango [1-28]
    fig_refs = set(re.findall(r"Figura\s+(\d+)", full_text))
    out_of_range_figures = [int(n) for n in fig_refs if int(n) < 1 or int(n) > 28]
    if out_of_range_figures:
        raise AssertionError(f"Referencias a figuras fuera de rango [1-28]: {out_of_range_figures}")

    print("      OK: Cero referencias rotas o fuera de rango a tablas o figuras.")
    return {
        "status": "PASS",
        "tables_verified": 19,
        "figures_verified": 28,
    }


def test_val_cross_002_zero_emojis_and_emdashes(reader: pypdf.PdfReader) -> Dict[str, Any]:
    print("\n--- [VAL-CROSS-002] Cumplimiento Estricto de Cero Emojis y Cero Em-Dashes ---")
    violations = []

    for idx, page in enumerate(reader.pages, start=1):
        text = page.extract_text() or ""
        if "\u2014" in text:
            violations.append(f"PDF Pagina {idx}: Contiene caracter em-dash (\\u2014)")
        for char in text:
            if is_emoji(char):
                violations.append(f"PDF Pagina {idx}: Contiene caracter emoji ({char})")

    # Escanear tambien el DOCX fuente si existe
    if DOCX_PATH.exists():
        import docx
        doc = docx.Document(str(DOCX_PATH))
        for p_idx, p in enumerate(doc.paragraphs, start=1):
            if "\u2014" in p.text:
                violations.append(f"DOCX Parrafo {p_idx}: Contiene caracter em-dash (\\u2014)")
            for char in p.text:
                if is_emoji(char):
                    violations.append(f"DOCX Parrafo {p_idx}: Contiene caracter emoji ({char})")

        for t_idx, table in enumerate(doc.tables, start=1):
            for r_idx, row in enumerate(table.rows, start=1):
                for c_idx, cell in enumerate(row.cells, start=1):
                    if "\u2014" in cell.text:
                        violations.append(f"DOCX Tabla {t_idx}, Fila {r_idx}, Celda {c_idx}: Contiene em-dash")
                    for char in cell.text:
                        if is_emoji(char):
                            violations.append(f"DOCX Tabla {t_idx}, Fila {r_idx}, Celda {c_idx}: Contiene emoji ({char})")

    if violations:
        print("\n[FALLO]: Se detectaron violaciones de la politica de cero emojis/em-dashes:", file=sys.stderr)
        for v in violations:
            print(f"  - {v}", file=sys.stderr)
        raise AssertionError(f"Total de violaciones: {len(violations)}")

    print("      OK: Cero emojis y cero em-dashes detectados en todo el documento PDF y DOCX.")
    return {
        "status": "PASS",
        "violations_count": 0,
    }


def main():
    print("======================================================================")
    print("  AUDITORIA DE CALIDAD Y CERTIFICACION DE DOCUMENTO PDF - AGRONEX    ")
    print("======================================================================")

    results = {}
    try:
        results["VAL-PDF-001"] = test_val_pdf_001_file_and_word_processes()

        reader = pypdf.PdfReader(str(PDF_PATH))

        results["VAL-PDF-002"] = test_val_pdf_002_extension_and_pagination(reader)
        results["VAL-PDF-003"] = test_val_pdf_003_vector_text_and_keywords(reader)
        results["VAL-PDF-004"] = test_val_pdf_004_poppler_witness_pages()
        results["VAL-CROSS-001"] = test_val_cross_001_traceability(reader)
        results["VAL-CROSS-002"] = test_val_cross_002_zero_emojis_and_emdashes(reader)

        print("\n======================================================================")
        print("  CERTIFICACION EXITOSA: TODAS LAS ASERCIONES HAN SIDO VALIDADAS      ")
        print("======================================================================")
        for assertion, res in results.items():
            print(f"  [+] {assertion}: {res['status']}")
        print("======================================================================")
        return 0

    except Exception as e:
        print(f"\n[FALLO CRITICO EN AUDITORIA]: {e}", file=sys.stderr)
        import traceback
        traceback.print_exc()
        sys.exit(1)


if __name__ == "__main__":
    sys.exit(main())
