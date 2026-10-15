#!/usr/bin/env python3
import docx
from pathlib import Path
from docx.oxml.ns import qn

PROJECT_ROOT = Path(r"C:\Proyectos\agronex")
MANUALES_DIR = PROJECT_ROOT / "manuales"

for name in ["Manual_Usuario_Productor.docx", "Manual_Usuario_Administrador.docx"]:
    doc_path = MANUALES_DIR / name
    doc = docx.Document(str(doc_path))
    print(f"\n=================== {name} ===================")
    
    # Check fields in paragraphs
    fields = []
    for i, p in enumerate(doc.paragraphs):
        # Check w:fldSimple
        for fld in p._p.findall(qn('w:fldSimple')):
            fields.append((f"Parrafo {i+1}", "fldSimple", fld.get(qn('w:instr'))))
        # Check w:instrText
        for it in p._p.findall('.//' + qn('w:instrText')):
            fields.append((f"Parrafo {i+1}", "instrText", it.text))
            
    print(f"Total campos encontrados en cuerpo: {len(fields)}")
    for f in fields[:10]:
        print(f"  * {f[0]}: {f[1]} -> '{f[2]}'")
        
    # Check footer fields
    footer_fields = []
    for s_idx, sec in enumerate(doc.sections):
        for p in sec.footer.paragraphs:
            for fld in p._p.findall(qn('w:fldSimple')):
                footer_fields.append((f"Seccion {s_idx+1} Pie", "fldSimple", fld.get(qn('w:instr'))))
            for it in p._p.findall('.//' + qn('w:instrText')):
                footer_fields.append((f"Seccion {s_idx+1} Pie", "instrText", it.text))
                
    print(f"Total campos encontrados en pie de pagina: {len(footer_fields)}")
    for f in footer_fields:
        print(f"  * {f[0]}: {f[1]} -> '{f[2]}'")
        
    # Check TOF (Lista de Figuras)
    tof_entries = []
    in_tof = False
    for p in doc.paragraphs:
        if p.style and p.style.name == 'Heading 1' and 'figura' in p.text.lower():
            in_tof = True
            continue
        elif p.style and p.style.name == 'Heading 1' and in_tof:
            in_tof = False
        if in_tof and p.text.strip():
            tof_entries.append(p.text.strip())
            
    print(f"Entradas en Lista de Figuras: {len(tof_entries)}")
    for te in tof_entries[:5]:
        print(f"  * {te[:70]}...")
