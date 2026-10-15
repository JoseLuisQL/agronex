#!/usr/bin/env python3
import pymupdf
from pathlib import Path

PROJECT_ROOT = Path(r"C:\Proyectos\agronex")
MANUALES_DIR = PROJECT_ROOT / "manuales"

for name in ["Manual_Usuario_Productor.pdf", "Manual_Usuario_Administrador.pdf"]:
    pdf_path = MANUALES_DIR / name
    print(f"\n=================== {name} ===================")
    if not pdf_path.exists():
        print(f"  ! No existe {pdf_path}")
        continue
        
    doc = pymupdf.open(str(pdf_path))
    print(f"Total paginas: {len(doc)}")
    
    # Check TOC / Outlines in PDF
    toc = doc.get_toc()
    print(f"Entradas de TOC en PDF: {len(toc)}")
    for item in toc[:8]:
        print(f"  * Nivel {item[0]}: '{item[1]}' -> Pagina {item[2]}")
        
    # Check text presence across all pages
    empty_pages = []
    for i in range(len(doc)):
        page = doc[i]
        txt = page.get_text().strip()
        img_list = page.get_images()
        if not txt and not img_list:
            empty_pages.append(i + 1)
            
    print(f"Paginas totalmente vacias (sin texto ni imagen): {empty_pages}")
    
    # Inspect first page text (Portada)
    print("\n--- Portada (Pagina 1) ---")
    p1_lines = [l.strip() for l in doc[0].get_text().split("\n") if l.strip()]
    for l in p1_lines[:10]:
        print(f"  {l}")
