#!/usr/bin/env python3
import docx
from pathlib import Path

PROJECT_ROOT = Path(r"C:\Proyectos\agronex")
MANUALES_DIR = PROJECT_ROOT / "manuales"

for name in ["Manual_Usuario_Productor.docx", "Manual_Usuario_Administrador.docx"]:
    doc_path = MANUALES_DIR / name
    doc = docx.Document(str(doc_path))
    print(f"\n=== Styles in {name} ===")
    styles_present = [s.name for s in doc.styles if 'Heading' in s.name]
    print(f"Heading styles defined: {styles_present}")
    
    used_styles = set()
    for p in doc.paragraphs:
        if p.style:
            used_styles.add(p.style.name)
    print(f"Styles used in paragraphs: {sorted(list(used_styles))}")
