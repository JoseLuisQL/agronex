#!/usr/bin/env python3
"""
manuales/scripts/annotate.py
============================
Script para anotar capturas de pantalla de AGRONEX con recuadros
de alto contraste y marcadores numerados para los manuales de usuario.

Lee manuales/capturas/<rol>/annotations.json y guarda las imagenes anotadas
en manuales/capturas/<rol>/annotated/.

Uso:
    python manuales/scripts/annotate.py [productor|admin|all]
"""

import os
import sys
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

PROJECT_ROOT = Path(r"C:\Proyectos\agronex")
MANUALES_DIR = PROJECT_ROOT / "manuales"
CAPTURAS_DIR = MANUALES_DIR / "capturas"

# Color de alto contraste para recuadros y marcadores (Rojo Carmesi Tecnico)
CALLOUT_COLOR = (220, 38, 38)        # #DC2626
CALLOUT_OUTLINE = (255, 255, 255)    # Borde exterior blanco de separacion
TEXT_COLOR = (255, 255, 255)         # Texto numerico blanco puro

def get_font(size=13):
    """Carga fuente negrita del sistema con alternativas seguras."""
    for font_name in ["segoeuib.ttf", "arialbd.ttf", "calibrib.ttf", "arial.ttf"]:
        try:
            return ImageFont.truetype(font_name, size)
        except Exception:
            continue
    return ImageFont.load_default()

def annotate_role(role: str):
    role_dir = CAPTURAS_DIR / role
    json_path = role_dir / "annotations.json"
    raw_dir = role_dir / "raw"
    annotated_dir = role_dir / "annotated"

    if not json_path.exists():
        print(f"[ERROR] No existe {json_path}")
        return 0

    if not raw_dir.exists():
        print(f"[ERROR] No existe directorio de capturas crudas: {raw_dir}")
        return 0

    annotated_dir.mkdir(parents=True, exist_ok=True)

    with open(json_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    generated_count = 0

    print(f"\n=== Anotando capturas para el rol: {role.upper()} ===")

    for item in data:
        img_name = item.get("imagen") or item.get("image")
        boxes = item.get("cajas") or item.get("boxes", [])

        raw_img_path = raw_dir / img_name
        if not raw_img_path.exists():
            print(f"[AVISO] No se encontro {raw_img_path}, omitiendo...")
            continue

        with Image.open(raw_img_path).convert("RGBA") as base_img:
            # Crear capa de dibujo
            overlay = Image.new("RGBA", base_img.size, (255, 255, 255, 0))
            draw = ImageDraw.Draw(overlay)
            img_w, img_h = base_img.size

            # Escala adaptable segun resolucion (escritorio >= 1000px vs movil < 1000px)
            is_desktop = img_w >= 1000
            badge_radius = 16 if is_desktop else 12
            font = get_font(15 if is_desktop else 13)
            box_width = 3

            for b in boxes:
                n = b.get("n", 1)
                x = int(b.get("x", 0))
                y = int(b.get("y", 0))
                w = int(b.get("w", 50))
                h = int(b.get("h", 30))

                # Ajustar coordenadas si exceden limites
                x1 = max(1, min(x, img_w - 2))
                y1 = max(1, min(y, img_h - 2))
                x2 = max(x1 + 4, min(x + w, img_w - 2))
                y2 = max(y1 + 4, min(y + h, img_h - 2))

                # 1. Dibujar rectangulo exterior redondeado
                # Borde sutil blanco de fondo para contraste sobre fondos oscuros
                draw.rounded_rectangle([(x1 - 1, y1 - 1), (x2 + 1, y2 + 1)], radius=6, outline=(255, 255, 255, 180), width=1)
                # Borde principal de alto contraste
                draw.rounded_rectangle([(x1, y1), (x2, y2)], radius=6, outline=(*CALLOUT_COLOR, 240), width=box_width)

                # 2. Dibujar circulo con numero de llamada (Badge)
                # Posicion por defecto: esquina superior izquierda del recuadro
                bx = max(badge_radius + 2, min(x1, img_w - badge_radius - 4))
                by = max(badge_radius + 2, min(y1, img_h - badge_radius - 4))

                # Si el recuadro esta muy pegado arriba, colocar el badge adentro
                if y1 < badge_radius + 4:
                    by = y1 + badge_radius + 2

                # Circulo blanco exterior (halo de contraste)
                draw.ellipse(
                    [(bx - badge_radius - 1, by - badge_radius - 1),
                     (bx + badge_radius + 1, by + badge_radius + 1)],
                    fill=(255, 255, 255, 255)
                )
                # Circulo solido de color primario de llamada
                draw.ellipse(
                    [(bx - badge_radius, by - badge_radius),
                     (bx + badge_radius, by + badge_radius)],
                    fill=(*CALLOUT_COLOR, 255)
                )

                # Dibujar numero centrado
                text = str(n)
                bbox = font.getbbox(text)
                tw = bbox[2] - bbox[0]
                th = bbox[3] - bbox[1]
                tx = bx - tw / 2 - bbox[0]
                ty = by - th / 2 - bbox[1]
                draw.text((tx, ty), text, fill=TEXT_COLOR, font=font)

            # Combinar capas y guardar en formato RGB
            final_img = Image.alpha_composite(base_img, overlay).convert("RGB")
            out_path = annotated_dir / img_name
            final_img.save(out_path, format="PNG", quality=95)
            generated_count += 1
            print(f"  -> Guardado {out_path.name} con {len(boxes)} llamada(s)")

    print(f"[OK] Total anotadas para {role}: {generated_count} imagenes en {annotated_dir}")
    return generated_count

def main():
    target = sys.argv[1].lower() if len(sys.argv) > 1 else "productor"
    if target in ["all", "ambos"]:
        roles = ["productor", "admin"]
    else:
        roles = [target]

    total = 0
    for r in roles:
        total += annotate_role(r)
    print(f"\n=== Proceso de anotacion completado exitosamente: {total} imagen(es) generada(s) ===")

if __name__ == "__main__":
    main()
