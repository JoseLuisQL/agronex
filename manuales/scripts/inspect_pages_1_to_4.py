#!/usr/bin/env python3
import pymupdf
from pathlib import Path

PROJECT_ROOT = Path(r"C:\Proyectos\agronex")
MANUALES_DIR = PROJECT_ROOT / "manuales"

for name in ["Manual_Usuario_Productor.pdf", "Manual_Usuario_Administrador.pdf"]:
    pdf_path = MANUALES_DIR / name
    print(f"\n=================== {name} (Paginas 1 a 4) ===================")
    doc = pymupdf.open(str(pdf_path))
    for p_num in range(min(4, len(doc))):
        page = doc[p_num]
        print(f"\n--- PAGINA {p_num + 1} ---")
        lines = [l.strip() for l in page.get_text().split("\n") if l.strip()]
        for l in lines[:15]:
            print(f"  {l}")
