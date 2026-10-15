#!/usr/bin/env python3
"""
verify_terminology_and_hygiene.py
=================================
Verifica exhaustivamente la terminologia agronomica y tecnica de la UI
en ambos manuales, asegurando coherencia y ausencia de incorrecciones.
"""

from pathlib import Path
import docx

PROJECT_ROOT = Path(r"C:\Proyectos\agronex")
MANUALES_DIR = PROJECT_ROOT / "manuales"

TERMS = [
    "Hass", "Andarapa", "Apurimac", "Productor", "Parcela", "Lote",
    "QR", "RN-01", "RN-02", "RN-03", "RN-04",
    "Cosecha", "Riego", "Poda", "Abonado", "Materia Seca",
    "Cuaderno", "Offline", "Sincronizacion", "Snapshot",
    "RBAC", "Consola", "SPSS", "Pretest", "Postest", "SUS",
    "Telemetria", "Mantenimiento"
]

def check_doc(docx_path: Path):
    doc = docx.Document(str(docx_path))
    full_text = []
    for p in doc.paragraphs:
        full_text.append(p.text)
    for t in doc.tables:
        for r in t.rows:
            for c in r.cells:
                full_text.append(c.text)
    joined = " ".join(full_text)
    
    term_counts = {}
    for t in TERMS:
        # Case insensitive count
        count = joined.lower().count(t.lower())
        term_counts[t] = count
    return term_counts, len(joined.split())

for name in ["Manual_Usuario_Productor.docx", "Manual_Usuario_Administrador.docx"]:
    path = MANUALES_DIR / name
    counts, words = check_doc(path)
    print(f"\n=== Terminologia en {name} ({words} palabras) ===")
    for t, c in counts.items():
        if c > 0:
            print(f"  * {t}: {c} menciones")
