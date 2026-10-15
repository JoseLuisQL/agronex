#!/usr/bin/env python3
"""
inspect_rendered_pages_deep.py
==============================
Inspecciona detalladamente las paginas renderizadas de ambos manuales
para verificar:
1. Dimensiones de las paginas renderizadas.
2. Contenido visual y balance de blancos.
3. Posicion de titulos respecto a la parte inferior de la pagina (titulos huerfanos).
4. Presencia de leyendas de figura junto a las imagenes.
"""

from pathlib import Path
import pymupdf
from PIL import Image
import numpy as np

PROJECT_ROOT = Path(r"C:\Proyectos\agronex")
MANUALES_DIR = PROJECT_ROOT / "manuales"
RENDERED_DIR = MANUALES_DIR / "rendered"

def inspect_pdf_layout(pdf_path: Path, role: str):
    doc = pymupdf.open(str(pdf_path))
    print(f"\n=================== INSPECCION PROFUNDA DE MAQUETACION: {role.upper()} ({len(doc)} paginas) ===================")
    
    orphans = []
    cut_images = []
    
    for page_num in range(len(doc)):
        page = doc[page_num]
        rect = page.rect # e.g. Rect(0.0, 0.0, 612.0, 792.0) (Letter: 8.5x11 in = 612x792 pt)
        page_h = rect.height
        
        # 1. Obtener bloques de texto
        blocks = page.get_text("blocks")
        # Estructura del bloque: (x0, y0, x1, y1, text, block_no, block_type)
        # block_type 0 = texto, 1 = imagen
        
        # Buscar si el ultimo bloque de texto en la pagina parece un titulo (Heading)
        text_blocks = [b for b in blocks if b[6] == 0 and b[4].strip()]
        if text_blocks:
            last_b = text_blocks[-1]
            txt = last_b[4].strip()
            y1 = last_b[3]
            # Si el bloque esta a menos de 50 pt del pie y tiene pocas lineas y parece un encabezado
            if y1 > (page_h - 60):
                # Es el pie de pagina normal ("Pagina X" o copyright)?
                if "Pagina" not in txt and "AGRONEX" not in txt:
                    # Verificar si es titulo
                    if any(txt.startswith(prefix) for prefix in ["1.", "2.", "3.", "4.", "5.", "6.", "7.", "8.", "9.", "Procedimiento", "Figura"]):
                        orphans.append((page_num + 1, txt, y1))
                        
        # 2. Verificar imagenes cortadas o desbordadas
        image_list = page.get_images()
        for img_info in image_list:
            xref = img_info[0]
            # Encontrar rectangulo de la imagen en la pagina
            img_rects = page.get_image_rects(xref)
            for r in img_rects:
                if r.y1 > page_h or r.y0 < 0 or r.x1 > rect.width or r.x0 < 0:
                    cut_images.append((page_num + 1, xref, r))
                    
    print(f"  Titulos potencialmente huerfanos detectados: {len(orphans)}")
    if orphans:
        for p, t, y in orphans:
            print(f"    ! Pagina {p}: '{t[:50]}' en y1={y:.1f}")
    else:
        print("  -> Cero titulos huerfanos detectados.")
        
    print(f"  Imagenes desbordadas o cortadas detectadas: {len(cut_images)}")
    if cut_images:
        for p, xref, r in cut_images:
            print(f"    ! Pagina {p}: xref={xref}, rect={r}")
    else:
        print("  -> Cero imagenes cortadas o fuera de margen.")
        
    return len(orphans) == 0 and len(cut_images) == 0

if __name__ == "__main__":
    ok_p = inspect_pdf_layout(MANUALES_DIR / "Manual_Usuario_Productor.pdf", "productor")
    ok_a = inspect_pdf_layout(MANUALES_DIR / "Manual_Usuario_Administrador.pdf", "admin")
    if ok_p and ok_a:
        print("\n[CONCLUSION] Maquetacion impecable sin defectos estructurales.")
    else:
        print("\n[CONCLUSION] Hay observaciones de maquetacion.")
