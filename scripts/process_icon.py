# scripts/process_icon.py
# Utilitario para procesar iconos generados y convertirlos en PNG con fondo transparente
import sys
import os
from PIL import Image, ImageFilter
import numpy as np

def make_transparent(input_path, output_path, tolerance=30, feather=15, target_size=(256, 256)):
    """
    Convierte una imagen sobre fondo solido claro/blanco en un PNG transparente con bordes suaves.
    Utiliza flood-fill desde las 4 esquinas/bordes para proteger partes blancas internas.
    """
    img = Image.open(input_path).convert("RGBA")
    w, h = img.size
    data = np.array(img, dtype=np.float32)

    # Muestrear el color de fondo promedio de los bordes
    border_pixels = np.concatenate([
        data[0, :, :3],       # Borde superior
        data[-1, :, :3],      # Borde inferior
        data[:, 0, :3],       # Borde izquierdo
        data[:, -1, :3]       # Borde derecho
    ], axis=0)
    bg_color = np.median(border_pixels, axis=0)

    # Calcular distancia de color euclidiana respecto al fondo
    diff = np.sqrt(np.sum((data[:, :, :3] - bg_color) ** 2, axis=2))

    # Mascara binaria preliminar para el fondo exterior
    # Umbral bajo: seguro fondo
    # Umbral alto: objeto
    from collections import deque

    is_bg = diff < (tolerance + feather)
    
    # Flood fill desde los bordes para solo eliminar el fondo exterior conectado
    visited = np.zeros((h, w), dtype=bool)
    queue = deque()

    # Agregar todos los pixeles del borde que parezcan fondo
    for x in range(w):
        if is_bg[0, x]:
            queue.append((0, x))
            visited[0, x] = True
        if is_bg[h-1, x]:
            queue.append((h-1, x))
            visited[h-1, x] = True

    for y in range(h):
        if is_bg[y, 0] and not visited[y, 0]:
            queue.append((y, 0))
            visited[y, 0] = True
        if is_bg[y, w-1] and not visited[y, w-1]:
            queue.append((y, w-1))
            visited[y, w-1] = True

    # BFS para encontrar toda la region conectada de fondo
    while queue:
        cy, cx = queue.popleft()
        for dy, dx in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
            ny, nx = cy + dy, cx + dx
            if 0 <= ny < h and 0 <= nx < w:
                if not visited[ny, nx] and is_bg[ny, nx]:
                    visited[ny, nx] = True
                    queue.append((ny, nx))

    # Calcular canal alfa basado en la distancia al fondo solo para pixeles conectados al exterior
    alpha = np.ones((h, w), dtype=np.float32) * 255.0

    for y in range(h):
        for x in range(w):
            if visited[y, x]:
                d = diff[y, x]
                if d <= tolerance:
                    alpha[y, x] = 0.0
                elif d <= tolerance + feather:
                    # Interpolacion lineal suave
                    alpha[y, x] = 255.0 * ((d - tolerance) / feather)
                else:
                    alpha[y, x] = 255.0

    # Crear imagen con nuevo canal alfa
    result_array = np.copy(data)
    result_array[:, :, 3] = alpha
    result_img = Image.fromarray(result_array.astype(np.uint8), mode="RGBA")

    # Obtener bounding box del contenido no transparente
    bbox = result_img.getbbox()
    if bbox:
        # Añadir padding del 6%
        pad = int(max(w, h) * 0.06)
        x0 = max(0, bbox[0] - pad)
        y0 = max(0, bbox[1] - pad)
        x1 = min(w, bbox[2] + pad)
        y1 = min(h, bbox[3] + pad)
        result_img = result_img.crop((x0, y0, x1, y1))

    # Redimensionar al tamaño objetivo con antialiasing de alta calidad
    result_img = result_img.resize(target_size, Image.Resampling.LANCZOS)

    # Asegurar directorio de destino
    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
    result_img.save(output_path, "PNG", optimize=True)
    print(f"[OK] Icono generado con exito: {output_path}")

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Uso: python scripts/process_icon.py <input_path> <output_path> [tolerance] [feather]")
        sys.exit(1)
    
    in_p = sys.argv[1]
    out_p = sys.argv[2]
    tol = int(sys.argv[3]) if len(sys.argv) > 3 else 30
    fea = int(sys.argv[4]) if len(sys.argv) > 4 else 15
    make_transparent(in_p, out_p, tol, fea)
