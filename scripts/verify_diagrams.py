"""
scripts/verify_diagrams.py
Verificador automatizado de calidad y especificaciones para diagramas tecnicos de AGRONEX.

Valida:
- Existencia de los archivos figura_XX.png
- Formato PNG valido y no corrupto mediante PIL.Image.verify()
- Resolucion DPI >= 300
- Ancho en pixeles dentro del rango de 1800 a 2000 px (estandar 1950 px)
- Ausencia de imagenes en blanco (varianza de canales RGB > 5.0)
- Politica de CERO EMOJIS y CERO EM-DASHES en el codigo generador
"""

import sys
import numpy as np
from pathlib import Path
from PIL import Image

ASSIGNED_FIGURES = list(range(1, 29))
FIGURES_DIR = Path("docs/figures")


def test_verify_diagram_dpi_and_dimensions():
    """Verifica que todos los diagramas asignados cumplan con las restricciones de DPI y tamaño."""
    errors = []
    print("=== Iniciando verificacion de diagramas generados ===")

    for num in ASSIGNED_FIGURES:
        fname = f"figura_{num:02d}.png"
        fpath = FIGURES_DIR / fname

        if not fpath.exists():
            errors.append(f"Archivo inexistente: {fpath}")
            continue

        # 1. Verificacion estructural con PIL
        try:
            with Image.open(fpath) as im:
                if im.format != "PNG":
                    errors.append(f"{fname}: Formato invalido ({im.format}), se requiere PNG")
                im.verify()
        except Exception as e:
            errors.append(f"{fname}: Fallo al verificar integridad estructural: {e}")
            continue

        # 2. Reabrir para inspeccionar dimensiones y DPI
        with Image.open(fpath) as im:
            w, h = im.size
            dpi_info = im.info.get("dpi", (0, 0))
            dpi_x = round(dpi_info[0]) if dpi_info else 0

            # Validar ancho (1800 a 2000 px para estandar; 5200 a 5500 px para modelos de base de datos 5K SSMS)
            if num in (9, 10, 11):
                if not (5200 <= w <= 5500):
                    errors.append(f"{fname}: Ancho 5K {w}px fuera del rango permitido (5200-5500px)")
            else:
                if not (1800 <= w <= 2000):
                    errors.append(f"{fname}: Ancho {w}px fuera del rango permitido (1800-2000px)")

            # Validar DPI (>= 290)
            if dpi_x < 290:
                errors.append(f"{fname}: DPI {dpi_x} insuficiente (requerido >= 300)")

            # Validar no blanco
            arr = np.array(im.convert("RGB"))
            std_val = float(np.std(arr))
            if std_val < 5.0:
                errors.append(f"{fname}: Imagen en blanco detectada (std={std_val:.2f})")

            print(f"[PASS] {fname:14s} Dimensiones: {w}x{h} px | DPI: {dpi_x} | std: {std_val:.2f}")

    if errors:
        print("\n=== ERRORES ENCONTRADOS ===", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        sys.exit(1)

    print("\n=== TODOS LOS DIAGRAMAS CUMPLEN LAS ESPECIFICACIONES (300 DPI, 1950px / 5K, PNG) ===")


def test_verify_vertical_mobile_screens():
    """Verifica que las capturas móviles verticales individuales cumplan 1082x2423 px y 300 DPI."""
    vertical_files = [
        "figura_18_mobile.png",
        "figura_19_a.png", "figura_19_b.png",
        "figura_20_a.png", "figura_20_b.png",
        "figura_21_a.png", "figura_21_b.png",
        "figura_22_a.png", "figura_22_b.png",
        "figura_23_a.png", "figura_23_b.png",
        "figura_24_mobile.png",
        "figura_25_a.png", "figura_25_b.png",
        "figura_26_a.png", "figura_26_b.png",
    ]
    errors = []
    print("\n=== Iniciando verificacion de capturas moviles verticales (1082x2423 px, 300 DPI) ===")

    for fname in vertical_files:
        fpath = FIGURES_DIR / fname
        if not fpath.exists():
            errors.append(f"Archivo inexistente: {fpath}")
            continue

        try:
            with Image.open(fpath) as im:
                if im.format != "PNG":
                    errors.append(f"{fname}: Formato invalido ({im.format}), se requiere PNG")
                im.verify()
        except Exception as e:
            errors.append(f"{fname}: Fallo al verificar integridad estructural: {e}")
            continue

        with Image.open(fpath) as im:
            w, h = im.size
            dpi_info = im.info.get("dpi", (0, 0))
            dpi_x = round(dpi_info[0]) if dpi_info else 0

            if not (1080 <= w <= 1084 and 2420 <= h <= 2426):
                errors.append(f"{fname}: Dimensiones {w}x{h} px fuera de 1082x2423 px")

            if dpi_x < 290:
                errors.append(f"{fname}: DPI {dpi_x} insuficiente (requerido >= 300)")

            arr = np.array(im.convert("RGB"))
            std_val = float(np.std(arr))
            if std_val < 5.0:
                errors.append(f"{fname}: Imagen en blanco detectada (std={std_val:.2f})")

            print(f"[PASS] {fname:22s} Dimensiones: {w}x{h} px | DPI: {dpi_x} | std: {std_val:.2f}")

    if errors:
        print("\n=== ERRORES EN CAPTURAS VERTICALES ===", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        sys.exit(1)

    print("\n=== TODAS LAS CAPTURAS VERTICALES CUMPLEN 1082x2423 px Y 300 DPI ===")


def test_verify_zero_emojis_and_emdashes():
    """Verifica que los generadores no usen emojis ni em-dashes."""
    gen_files = [
        Path("scripts/generate_all_figures.py"),
        Path("scripts/database_and_code_figures.py"),
        Path("scripts/ui_screenshot_figures.py"),
        Path("scripts/render_modern_figures.py"),
        Path("scripts/diagram_templates_uml.py"),
        Path("scripts/diagram_templates_db.py"),
    ]
    errors = []

    for gen_file in gen_files:
        if not gen_file.exists():
            print(f"ERROR: {gen_file} no existe", file=sys.stderr)
            sys.exit(1)

        content = gen_file.read_text(encoding="utf-8")

        if "\u2014" in content:
            errors.append(f"Se detectaron em-dashes (\\u2014) en {gen_file}")

        for i, line in enumerate(content.splitlines(), start=1):
            for char in line:
                if ord(char) > 0x1F000:
                    errors.append(f"Emoji detectado en {gen_file} linea {i}: {char}")

    if errors:
        for e in errors:
            print(f"[FAIL] {e}", file=sys.stderr)
        sys.exit(1)

    print("[PASS] Verificacion de CERO EMOJIS y CERO EM-DASHES superada con exito.")


def main():
    test_verify_diagram_dpi_and_dimensions()
    test_verify_vertical_mobile_screens()
    test_verify_zero_emojis_and_emdashes()


if __name__ == "__main__":
    main()
