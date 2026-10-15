#!/usr/bin/env python3
import docx
import re
from pathlib import Path

PROJECT_ROOT = Path(r"C:\Proyectos\agronex")
MANUALES_DIR = PROJECT_ROOT / "manuales"

for name in ["Manual_Usuario_Productor.docx", "Manual_Usuario_Administrador.docx"]:
    doc_path = MANUALES_DIR / name
    doc = docx.Document(str(doc_path))
    
    full_text = []
    for p in doc.paragraphs:
        full_text.append(p.text)
    for t in doc.tables:
        for r in t.rows:
            for c in r.cells:
                full_text.append(c.text)
    
    joined = "\n".join(full_text)
    
    callout_matches = re.findall(r"\[Llamada\s*(\d+)\]", joined, re.IGNORECASE)
    figs = re.findall(r"Figura\s+(\d+)", joined, re.IGNORECASE)
    
    print(f"\n=== {name} ===")
    print(f"Total coincidencias '[Llamada X]': {len(callout_matches)}")
    print(f"Llamadas encontradas: {set(callout_matches)}")
    print(f"Total menciones 'Figura X': {len(figs)}")
    print(f"Figuras mencionadas: {sorted(list(set(map(int, figs))))}")
