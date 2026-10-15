#!/usr/bin/env python3
"""
manuales/scripts/render_pdf.py
==============================
Convierte los archivos DOCX de los manuales a PDF utilizando Microsoft Word via COM,
actualizando todos los campos (TOC, Lista de Figuras, Numeracion de Paginas),
y renderiza imagenes PNG de cada pagina para su revision visual automatica.
"""

import os
import sys
import time
from pathlib import Path
import win32com.client
import pymupdf

PROJECT_ROOT = Path(r"C:\Proyectos\agronex")
MANUALES_DIR = PROJECT_ROOT / "manuales"
RENDERED_DIR = MANUALES_DIR / "rendered"

def convert_docx_to_pdf(docx_path: Path, pdf_path: Path):
    print(f"Abriendo Word COM para convertir: {docx_path.name} -> {pdf_path.name}...")
    word = win32com.client.Dispatch("Word.Application")
    word.Visible = False
    word.DisplayAlerts = 0

    try:
        doc = word.Documents.Open(str(docx_path.resolve()))
        print("  Actualizando campos del documento (TOC, TOF, numeros de pagina)...")
        # Actualizar campos de tabla de contenidos
        for toc in doc.TablesOfContents:
            toc.Update()
        for tof in doc.TablesOfFigures:
            tof.Update()
        for s in doc.Sections:
            for p in s.Headers:
                p.Range.Fields.Update()
            for p in s.Footers:
                p.Range.Fields.Update()

        doc.SaveAs2(str(pdf_path.resolve()), FileFormat=17) # 17 = wdFormatPDF
        doc.Close(SaveChanges=False)
        print(f"  -> PDF guardado exitosamente: {pdf_path.name} ({pdf_path.stat().st_size / 1024:.1f} KB)")
    finally:
        word.Quit()

def render_pdf_pages_to_images(pdf_path: Path, output_subdir: str):
    out_dir = RENDERED_DIR / output_subdir
    out_dir.mkdir(parents=True, exist_ok=True)

    print(f"Renderizando paginas de {pdf_path.name} a imagenes PNG en {out_dir}...")
    doc = pymupdf.open(str(pdf_path))
    page_count = len(doc)
    print(f"  Total paginas detectadas: {page_count}")

    rendered_images = []
    for i in range(page_count):
        page = doc[i]
        pix = page.get_pixmap(dpi=150)
        img_name = f"page-{i+1:02d}.png"
        img_path = out_dir / img_name
        pix.save(str(img_path))
        rendered_images.append(img_path)

    print(f"  -> Renderizadas {len(rendered_images)} paginas.")
    return page_count, rendered_images

def main():
    target = sys.argv[1].lower() if len(sys.argv) > 1 else "admin"

    if target in ["admin", "all"]:
        docx_admin = MANUALES_DIR / "Manual_Usuario_Administrador.docx"
        pdf_admin = MANUALES_DIR / "Manual_Usuario_Administrador.pdf"
        convert_docx_to_pdf(docx_admin, pdf_admin)
        pages, imgs = render_pdf_pages_to_images(pdf_admin, "admin")
        print(f"[OK] Administrador: {pages} paginas renderizadas exitosamente.")

    if target in ["productor", "all"]:
        docx_prod = MANUALES_DIR / "Manual_Usuario_Productor.docx"
        pdf_prod = MANUALES_DIR / "Manual_Usuario_Productor.pdf"
        convert_docx_to_pdf(docx_prod, pdf_prod)
        pages, imgs = render_pdf_pages_to_images(pdf_prod, "productor")
        print(f"[OK] Productor: {pages} paginas renderizadas exitosamente.")

if __name__ == "__main__":
    main()
