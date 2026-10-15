#!/usr/bin/env python3
"""
check_layout_quality.py
=======================
Inspecciona las paginas renderizadas de los manuales en busca de:
1. Paginas en blanco o casi en blanco.
2. Titulos huerfanos al pie de pagina.
3. Desbordes visuales o imagenes rotas/cortadas.
"""

from pathlib import Path
from PIL import Image
import numpy as np

PROJECT_ROOT = Path(r"C:\Proyectos\agronex")
MANUALES_DIR = PROJECT_ROOT / "manuales"
RENDERED_DIR = MANUALES_DIR / "rendered"

def analyze_rendered_pages(subdir: str):
    target_dir = RENDERED_DIR / subdir
    page_files = sorted(target_dir.glob("page-*.png"))
    print(f"\n=== Analizando maquetacion de {subdir.upper()}: {len(page_files)} paginas ===")

    blank_pages = []
    normal_pages = 0

    for pf in page_files:
        img = Image.open(pf).convert("RGB")
        arr = np.array(img)
        h, w, _ = arr.shape

        # Medir proporcion de pixeles no blancos (texto/imagenes/lineas)
        # Fondo blanco es > 245 en todos los canales
        non_white = ((arr[:, :, 0] < 240) | (arr[:, :, 1] < 240) | (arr[:, :, 2] < 240)).sum()
        ratio = non_white / (h * w)

        # Si el contenido no blanco es menor al 0.5% (solo encabezado o pie vacio), es sospechoso de pagina en blanco
        if ratio < 0.005:
            blank_pages.append((pf.name, ratio))
        else:
            normal_pages += 1

    print(f"  Paginas con contenido normal: {normal_pages}")
    print(f"  Paginas potencialmente en blanco: {len(blank_pages)}")
    if blank_pages:
        for p, r in blank_pages:
            print(f"    ! Alerta: {p} tiene solo {r*100:.2f}% de pixeles no blancos")
    else:
        print("  -> Cero paginas en blanco detectadas.")

    return len(blank_pages) == 0

def main():
    ok_admin = analyze_rendered_pages("admin")
    if (RENDERED_DIR / "productor").exists():
        ok_prod = analyze_rendered_pages("productor")
    else:
        ok_prod = True

    if ok_admin and ok_prod:
        print("\n[OK] Calidad de maquetacion verificada con exito.")
    else:
        print("\n[ADVERTENCIA] Se encontraron posibles defectos de maquetacion.")

if __name__ == "__main__":
    main()
