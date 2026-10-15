#!/usr/bin/env python3
import docx
from pathlib import Path

PROJECT_ROOT = Path(r"C:\Proyectos\agronex")
MANUALES_DIR = PROJECT_ROOT / "manuales"

for name in ["Manual_Usuario_Productor.docx", "Manual_Usuario_Administrador.docx"]:
    doc_path = MANUALES_DIR / name
    doc = docx.Document(str(doc_path))
    print(f"\n=================== {name} ===================")
    for p in doc.paragraphs:
        if p.style and p.style.name in ['Heading 1', 'Heading 2', 'Heading 3']:
            print(f"[{p.style.name}] {p.text}")
