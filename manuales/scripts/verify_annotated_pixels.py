#!/usr/bin/env python3
"""
verify_annotated_pixels.py
==========================
Verifica que las imagenes anotadas efectivamente tengan los recuadros
y circulos de llamada dibujados en comparacion con las imagenes raw.
"""

from pathlib import Path
from PIL import Image
import numpy as np
import json

PROJECT_ROOT = Path(r"C:\Proyectos\agronex")
MANUALES_DIR = PROJECT_ROOT / "manuales"

def verify_dir(role: str):
    capturas_dir = MANUALES_DIR / "capturas" / role
    raw_dir = capturas_dir / "raw"
    ann_dir = capturas_dir / "annotated"
    ann_json = capturas_dir / "annotations.json"

    with open(ann_json, "r", encoding="utf-8") as f:
        annotations = json.load(f)

    print(f"\n=== Verificando anotaciones visuales para: {role.upper()} ===")
    all_ok = True

    for item in annotations:
        img_name = item["imagen"]
        raw_p = raw_dir / img_name
        ann_p = ann_dir / img_name

        if not raw_p.exists() or not ann_p.exists():
            print(f"  ! Falta imagen {img_name}")
            all_ok = False
            continue

        raw_im = Image.open(raw_p).convert("RGB")
        ann_im = Image.open(ann_p).convert("RGB")

        raw_arr = np.array(raw_im)
        ann_arr = np.array(ann_im)

        # Medir diferencia entre raw y annotated
        diff = np.abs(ann_arr.astype(int) - raw_arr.astype(int))
        changed_pixels = np.sum(diff > 20)

        # Buscar pixeles en la gama de rojo carmesi (#DC2626 -> R ~ 220, G ~ 38, B ~ 38)
        red_pixels = ((ann_arr[:, :, 0] > 180) & (ann_arr[:, :, 1] < 80) & (ann_arr[:, :, 2] < 80)).sum()

        print(f"  Imagen {img_name}: {changed_pixels} pixeles modificados, {red_pixels} pixeles de llamada roja (cajas: {len(item.get('cajas', []))})")

        if changed_pixels == 0 or red_pixels == 0:
            print(f"    ! Error: no se detectan anotaciones visibles en {img_name}")
            all_ok = False

    return all_ok

if __name__ == "__main__":
    ok_p = verify_dir("productor")
    ok_a = verify_dir("admin")
    if ok_p and ok_a:
        print("\n[OK] Todas las capturas tienen recuadros y llamadas visuales verificadas.")
    else:
        print("\n[FALLO] Algunas capturas carecen de anotaciones visuales.")
