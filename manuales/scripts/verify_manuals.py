#!/usr/bin/env python3
"""
verify_manuals.py
=================
Verificador automatico de calidad editorial y cumplimiento del contrato de validacion
para los dos manuales de usuario de AGRONEX:
- Manual_Usuario_Productor.docx
- Manual_Usuario_Administrador.docx
"""

import sys
import re
from pathlib import Path
import docx

PROJECT_ROOT = Path(r"C:\Proyectos\agronex")
MANUALES_DIR = PROJECT_ROOT / "manuales"

DOCX_FILES = [
    MANUALES_DIR / "Manual_Usuario_Productor.docx",
    MANUALES_DIR / "Manual_Usuario_Administrador.docx"
]

# Expresion regular para detectar caracteres emoji en texto
EMOJI_REGEX = re.compile(
    r"[\U00010000-\U0010ffff]|[\u2600-\u27bf]|[\u2300-\u23ff]|[\u2b50-\u2b55]|[\u203c\u2049\u2122\u2139\u2194-\u2199\u21a9-\u21aa]"
)

# Caracteres em-dash prohibidos
EM_DASH_CHARS = ["\u2014", "—", "\u2015"]

def check_text_cleanliness(doc_path: Path):
    doc = docx.Document(str(doc_path))
    emojis_found = []
    em_dashes_found = []
    secrets_found = []

    secret_patterns = [
        re.compile(r"postgres://[^\s]+"),
        re.compile(r"JWT_SECRET"),
        # Fragmentado para detectar la credencial prohibida sin reincrustarla en el repositorio.
        re.compile(r"Admin" r"1234!"),
        re.compile(r"password\s*=\s*['\"][^'\"]+['\"]", re.IGNORECASE)
    ]

    def scan_string(txt, location):
        if not txt:
            return
        # Emojis
        em_matches = EMOJI_REGEX.findall(txt)
        if em_matches:
            emojis_found.append((location, em_matches, txt[:80]))
        # Em-dashes
        for ed in EM_DASH_CHARS:
            if ed in txt:
                em_dashes_found.append((location, ed, txt[:80]))
        # Secrets
        for sp in secret_patterns:
            if sp.search(txt):
                secrets_found.append((location, sp.pattern, txt[:80]))

    # Parrafos
    for i, p in enumerate(doc.paragraphs):
        scan_string(p.text, f"Parrafo {i+1}")

    # Tablas
    for t_idx, t in enumerate(doc.tables):
        for r_idx, row in enumerate(t.rows):
            for c_idx, cell in enumerate(row.cells):
                scan_string(cell.text, f"Tabla {t_idx+1} [Fila {r_idx+1}, Celda {c_idx+1}]")

    # Encabezados y pies
    for s_idx, sec in enumerate(doc.sections):
        for hp in sec.header.paragraphs:
            scan_string(hp.text, f"Seccion {s_idx+1} Encabezado")
        for fp in sec.footer.paragraphs:
            scan_string(fp.text, f"Seccion {s_idx+1} Pie")

    return emojis_found, em_dashes_found, secrets_found

def verify_admin_structure():
    doc_path = MANUALES_DIR / "Manual_Usuario_Administrador.docx"
    doc = docx.Document(str(doc_path))

    headings_h1 = []
    headings_h2 = []
    headings_h3 = []

    for p in doc.paragraphs:
        if p.style.name == 'Heading 1':
            headings_h1.append(p.text)
        elif p.style.name == 'Heading 2':
            headings_h2.append(p.text)
        elif p.style.name == 'Heading 3':
            headings_h3.append(p.text)

    print("\n--- Encabezados Heading 1 encontrados en Administrador ---")
    for h in headings_h1:
        print(f"  * {h}")

    required_sections = [
        "Control de Versiones",
        "Indice General",
        "Lista de Figuras",
        "Introduccion",
        "Acceso",
        "Consola Territorial",
        "Padron de Productores",
        "Parcelas",
        "Lotes",
        "Usuarios",
        "Investigacion Cientifica",
        "Configuracion",
        "Trazabilidad Publica",
        "Seguridad",
        "Mensajes del Sistema",
        "Preguntas Frecuentes",
        "Glosario"
    ]

    missing = []
    full_h1_text = " ".join(headings_h1)
    for req in required_sections:
        if req.lower() not in full_h1_text.lower():
            missing.append(req)

    return headings_h1, missing

def main():
    print("==================================================")
    print("VERIFICACION CRUZADA DE MANUALES AGRONEX (DOCX)")
    print("==================================================")

    all_passed = True

    for p in DOCX_FILES:
        print(f"\nAnalizando: {p.name} ({p.stat().st_size / 1024:.1f} KB)")
        emojis, em_dashes, secrets = check_text_cleanliness(p)

        print(f"  [CHECK] Emojis detectados: {len(emojis)}")
        if emojis:
            all_passed = False
            for loc, match, snippet in emojis[:5]:
                print(f"    ! Error en {loc}: match={match} en '{snippet}'")

        print(f"  [CHECK] Em-dashes detectados: {len(em_dashes)}")
        if em_dashes:
            all_passed = False
            for loc, match, snippet in em_dashes[:5]:
                print(f"    ! Error en {loc}: match={match} en '{snippet}'")

        print(f"  [CHECK] Secretos o contrasenas expuestas: {len(secrets)}")
        if secrets:
            all_passed = False
            for loc, pattern, snippet in secrets[:5]:
                print(f"    ! Error en {loc}: pattern={pattern} en '{snippet}'")

    h1_list, missing_sections = verify_admin_structure()
    print(f"\n[CHECK] Secciones faltantes en Administrador: {len(missing_sections)}")
    if missing_sections:
        all_passed = False
        print(f"  ! Faltan: {missing_sections}")
    else:
        print("  -> Todas las secciones requeridas estan presentes.")

    if all_passed:
        print("\n==================================================")
        print("[EXITO TOTAL] Todos los checks de calidad pasaron!")
        print("==================================================")
        sys.exit(0)
    else:
        print("\n==================================================")
        print("[FALLO] Se detectaron observaciones de calidad.")
        print("==================================================")
        sys.exit(1)

if __name__ == "__main__":
    main()
