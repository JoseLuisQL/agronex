"""
scripts/verify_zero_emojis_and_emdashes.py
Auditoria automatica para validar cumplimiento estricto de CERO EMOJIS y CERO EM-DASHES.
Escanea:
- scripts/
- Documentos generados (DOCX y PDF si existen)
"""

import sys
import re
from pathlib import Path


def is_emoji(char: str) -> bool:
    return ord(char) > 0x1F000


def check_text(text: str, filename: str) -> list[str]:
    violations = []
    # Check em-dash
    if "\u2014" in text:
        violations.append(f"{filename}: Se encontro caracter em-dash (\\u2014)")

    # Check emojis
    for i, line in enumerate(text.splitlines(), start=1):
        for char in line:
            if is_emoji(char):
                violations.append(f"{filename}:{i}: Se detecto caracter emoji ({char})")
    return violations


def scan_file(fpath: Path) -> list[str]:
    violations = []
    suffix = fpath.suffix.lower()

    if suffix in [".py", ".ts", ".tsx", ".sql", ".json", ".md"]:
        try:
            content = fpath.read_text(encoding="utf-8", errors="ignore")
            violations.extend(check_text(content, str(fpath)))
        except Exception as e:
            violations.append(f"Error al leer {fpath}: {e}")

    elif suffix == ".docx":
        try:
            import docx
            doc = docx.Document(str(fpath))
            full_text = []
            for p in doc.paragraphs:
                full_text.append(p.text)
            for t in doc.tables:
                for row in t.rows:
                    for cell in row.cells:
                        full_text.append(cell.text)
            violations.extend(check_text("\n".join(full_text), str(fpath)))
        except Exception as e:
            violations.append(f"Error al procesar DOCX {fpath}: {e}")

    elif suffix == ".pdf":
        try:
            import pypdf
            reader = pypdf.PdfReader(str(fpath))
            full_text = []
            for p in reader.pages:
                full_text.append(p.extract_text() or "")
            violations.extend(check_text("\n".join(full_text), str(fpath)))
        except Exception as e:
            violations.append(f"Error al procesar PDF {fpath}: {e}")

    return violations


def main():
    print("=== Auditoria de CERO EMOJIS y CERO EM-DASHES ===")
    violations = []

    # Escanear scripts de generacion
    scripts_dir = Path("scripts")
    if scripts_dir.exists():
        for p in scripts_dir.glob("*.py"):
            violations.extend(scan_file(p))

    # Escanear artefactos finales si ya existen
    for target in [Path("AGRONEX_Desarrollo_Software_XP.docx"), Path("AGRONEX_Desarrollo_Software_XP.pdf")]:
        if target.exists():
            violations.extend(scan_file(target))

    if violations:
        print("\n=== VIOLACIONES ENCONTRADAS ===", file=sys.stderr)
        for v in violations:
            print(f"  [FALLO] {v}", file=sys.stderr)
        sys.exit(1)

    print("\n[PASS] Cero emojis y cero em-dashes detectados en todos los archivos analizados.")


if __name__ == "__main__":
    main()
