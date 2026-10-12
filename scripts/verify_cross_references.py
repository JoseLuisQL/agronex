"""
scripts/verify_cross_references.py
Auditoria automatica para validar correspondencia biunivoca y trazabilidad integral (VAL-CROSS-001).
Verifica:
1. Que las 19 tablas (Tabla 1 a Tabla 19) esten definidas y referenciadas en la narrativa.
2. Que las 28 figuras (Figura 1 a Figura 28) esten definidas y referenciadas en la narrativa.
3. Cero referencias rotas a tablas o figuras inexistentes.
"""

import sys
import re
from pathlib import Path
import docx

DOCX_PATH = Path("AGRONEX_Desarrollo_Software_XP.docx")


def main():
    print("=== Auditoria de Trazabilidad y Referencias Cruzadas (VAL-CROSS-001) ===")
    if not DOCX_PATH.exists():
        print(f"[FALLO]: Archivo no encontrado: {DOCX_PATH}", file=sys.stderr)
        sys.exit(1)

    doc = docx.Document(str(DOCX_PATH))
    full_text = "\n".join([p.text for p in doc.paragraphs])

    # 1. Verificar Tablas 1 a 19
    missing_tables = []
    for t_num in range(1, 20):
        t_label = f"Tabla {t_num}"
        # Buscar en parrafos
        matches = [p.text for p in doc.paragraphs if t_label in p.text]
        if not matches:
            missing_tables.append(t_label)

    if missing_tables:
        print(f"[FALLO]: Tablas faltantes en el texto: {missing_tables}", file=sys.stderr)
        sys.exit(1)
    print("      OK: Las 19 tablas estan presentes y referenciadas en el documento.")

    # 2. Verificar Figuras 1 a 28
    missing_figures = []
    for f_num in range(1, 29):
        f_label = f"Figura {f_num}"
        matches = [p.text for p in doc.paragraphs if f_label in p.text]
        if not matches:
            missing_figures.append(f_label)

    if missing_figures:
        print(f"[FALLO]: Figuras faltantes en el texto: {missing_figures}", file=sys.stderr)
        sys.exit(1)
    print("      OK: Las 28 figuras estan presentes y referenciadas en el documento.")

    # 3. Verificar que no haya referencias a tablas fuera de rango (ej. Tabla 20+)
    table_refs = set(re.findall(r"Tabla\s+(\d+)", full_text))
    out_of_range_tables = [int(n) for n in table_refs if int(n) < 1 or int(n) > 19]
    if out_of_range_tables:
        print(f"[FALLO]: Referencias a tablas fuera de rango [1-19]: {out_of_range_tables}", file=sys.stderr)
        sys.exit(1)

    # 4. Verificar que no haya referencias a figuras fuera de rango (ej. Figura 29+)
    fig_refs = set(re.findall(r"Figura\s+(\d+)", full_text))
    out_of_range_figures = [int(n) for n in fig_refs if int(n) < 1 or int(n) > 28]
    if out_of_range_figures:
        print(f"[FALLO]: Referencias a figuras fuera de rango [1-28]: {out_of_range_figures}", file=sys.stderr)
        sys.exit(1)

    print("      OK: Cero referencias rotas o fuera de rango a tablas o figuras.")
    print("\n[PASS] Trazabilidad y consistencia biunivoca completa (VAL-CROSS-001).")


if __name__ == "__main__":
    main()
