"""
scripts/render_modern_figures.py
Motor de renderizado de diagramas de ultima generacion para AGRONEX v2.
Renderiza con HTML5, CSS3 Grid/Flexbox, SVG vectorial y Headless Chromium a 300 DPI:
- Figura 01: Ciclo de vida XP en formato ultra-panoramico (1950x360 px, aspecto 5.45:1)
- Figura 02: Diagrama de casos de uso general UML con canales dedicados para conectores
- Figura 03: Diagrama de componentes UML con CSS Grid y cajas redondeadas profesionales
- Figura 04: Arquitectura general por capas con CSS Grid y cajas redondeadas profesionales
- Figura 05: Diagrama de actividad UML del registro de labores de campo offline
- Figura 06: Diagrama de actividad UML del ciclo de sincronizacion con Savepoints y Snapshot
- Figura 07: Diagrama de secuencia UML de autenticacion JWT y carga de Snapshot particionado
- Figura 08: Diagrama de secuencia UML de sincronizacion transaccional con deduplicacion en applied_actions
- Figura 09: Modelo conceptual entidad-relacion (ER) en tarjeta DBeaver / Workbench
- Figura 10: Modelo logico relacional en 3FN en tarjeta DBeaver / Workbench
- Figura 11: Modelo fisico en PostgreSQL 17 en tarjeta DBeaver / Workbench
- Figura 28: Diagrama de despliegue de infraestructura UML con nodos fisicos y logicos

Ademas, preserva y re-valida a 300 DPI las figuras existentes:
- Figuras 12 a 17, 27 (arboles VS Code oscuros y snippets Monokai con marco macOS)
- Figuras 18 a 26 (capturas de pantalla reales de UI)

Politicas estrictas:
- Cero emojis y cero em-dashes
- Resolucion estricta de 300 DPI y ancho de 1950 px
"""

import os
import sys
import argparse
import subprocess
import tempfile
import numpy as np
from pathlib import Path
from typing import Dict, Any, List
from PIL import Image

# Asegurar que la raiz del repositorio este en sys.path
REPO_ROOT = Path(__file__).resolve().parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))
if str(Path(__file__).resolve().parent) not in sys.path:
    sys.path.insert(0, str(Path(__file__).resolve().parent))

# Importar plantillas HTML5 / SVG
try:
    from scripts.diagram_templates_uml import (
        assert_clean_text,
        get_html_figura_01,
        get_html_figura_02,
        get_html_figura_03,
        get_html_figura_04,
        get_html_figura_05,
        get_html_figura_06,
        get_html_figura_07,
        get_html_figura_08,
        get_html_figura_28,
    )
    from scripts.diagram_templates_db import (
        get_html_figura_09,
        get_html_figura_10,
        get_html_figura_11,
    )
except ImportError:
    from diagram_templates_uml import (
        assert_clean_text,
        get_html_figura_01,
        get_html_figura_02,
        get_html_figura_03,
        get_html_figura_04,
        get_html_figura_05,
        get_html_figura_06,
        get_html_figura_07,
        get_html_figura_08,
        get_html_figura_28,
    )
    from diagram_templates_db import (
        get_html_figura_09,
        get_html_figura_10,
        get_html_figura_11,
    )

DEFAULT_OUTPUT_DIR = Path("docs/figures")


# ============================================================================
# DETECCION DE CHROMIUM HEADLESS EN EL SISTEMA
# ============================================================================
def find_chromium() -> str:
    """Busca chrome.exe o msedge.exe en las rutas estandar de Windows y PATH."""
    candidates = [
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        os.path.expanduser(r"~\AppData\Local\Google\Chrome\Application\chrome.exe"),
        os.path.expanduser(r"~\AppData\Local\Microsoft\Edge\Application\msedge.exe"),
    ]
    for c in candidates:
        if os.path.exists(c):
            return c

    import shutil
    for name in ["chrome", "msedge", "google-chrome", "chromium"]:
        p = shutil.which(name)
        if p:
            return p

    raise RuntimeError("No se encontro un ejecutable de Chromium Headless (chrome.exe / msedge.exe)")


# ============================================================================
# MOTOR DE RENDERIZADO HTML -> CHROMIUM HEADLESS -> PIL 300 DPI PNG
# ============================================================================
def render_html_to_png(
    html_content: str,
    output_path: Path,
    viewport_width: int = 975,
    viewport_height: int = 600,
    scale: int = 2,
    target_dpi: int = 300,
) -> Dict[str, Any]:
    """
    Renderiza codigo HTML5/CSS/SVG mediante Chromium Headless con factor de escala
    para garantizar resolucion de impresion de 300 DPI (ancho 1950 px) sin colisiones.
    """
    assert_clean_text(html_content)
    chrome_bin = find_chromium()

    # Guardar HTML temporal
    with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False, encoding="utf-8") as f:
        f.write(html_content)
        html_path = f.name

    raw_png = tempfile.mktemp(suffix=".png")
    output_path.parent.mkdir(parents=True, exist_ok=True)

    try:
        cmd = [
            chrome_bin,
            "--headless=new",
            "--disable-gpu",
            f"--force-device-scale-factor={scale}",
            f"--window-size={viewport_width},{viewport_height}",
            "--hide-scrollbars",
            f"--screenshot={raw_png}",
            html_path,
        ]
        res = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
        if res.returncode != 0:
            raise RuntimeError(f"Fallo Chromium Headless (codigo {res.returncode}): {res.stderr}")

        # Inyectar metadatos DPI con Pillow y ajustar tamaño exacto si difiere
        target_w = viewport_width * scale
        target_h = viewport_height * scale

        with Image.open(raw_png) as im:
            cur_w, cur_h = im.size
            if (cur_w, cur_h) != (target_w, target_h):
                # Recortar o rellenar a la resolucion exacta del lienzo
                im = im.crop((0, 0, min(cur_w, target_w), min(cur_h, target_h)))
                if im.size != (target_w, target_h):
                    canvas = Image.new("RGB", (target_w, target_h), (255, 255, 255))
                    canvas.paste(im, (0, 0))
                    im = canvas
            im.save(output_path, "PNG", dpi=(target_dpi, target_dpi))

        # Verificacion estructural con Pillow
        with Image.open(output_path) as im:
            w, h = im.size
            dpi_info = im.info.get("dpi", (0, 0))
            dpi_x = round(dpi_info[0]) if dpi_info else 0
            im.verify()

        with Image.open(output_path) as im:
            arr = np.array(im.convert("RGB"))
            std_val = float(np.std(arr))

        if std_val < 5.0:
            raise ValueError(f"La imagen {output_path.name} parece estar en blanco (std={std_val:.2f})")

        if not (1800 <= w <= 2000 or 5200 <= w <= 5500):
            print(f"ADVERTENCIA: Ancho {w}px fuera de rango (1800-2000px o 5200-5500px) en {output_path.name}")

        if dpi_x < 290:
            raise ValueError(f"DPI menor a 300 ({dpi_x}) en {output_path.name}")

        return {
            "file": output_path.name,
            "size": f"{w}x{h}",
            "dpi": dpi_x,
            "std_rgb": round(std_val, 2),
        }
    finally:
        if os.path.exists(html_path):
            try:
                os.remove(html_path)
            except OSError:
                pass
        if os.path.exists(raw_png):
            try:
                os.remove(raw_png)
            except OSError:
                pass


# ============================================================================
# GENERADORES ESPECIFICOS PARA CADA FIGURA MODERNA
# ============================================================================
def render_figura_01(out_dir: Path) -> Dict[str, Any]:
    """Figura 1: Ciclo de vida XP en formato ultra-panoramico (1950x360 px, aspecto 5.45:1)."""
    html = get_html_figura_01()
    return render_html_to_png(html, out_dir / "figura_01.png", viewport_width=975, viewport_height=180)


def render_figura_02(out_dir: Path) -> Dict[str, Any]:
    """Figura 2: Diagrama de casos de uso general UML con canales dedicados."""
    html = get_html_figura_02()
    return render_html_to_png(html, out_dir / "figura_02.png", viewport_width=975, viewport_height=960)


def render_figura_03(out_dir: Path) -> Dict[str, Any]:
    """Figura 3: Diagrama de componentes UML con CSS Grid."""
    html = get_html_figura_03()
    return render_html_to_png(html, out_dir / "figura_03.png", viewport_width=975, viewport_height=720)


def render_figura_04(out_dir: Path) -> Dict[str, Any]:
    """Figura 4: Arquitectura general por capas con CSS Grid."""
    html = get_html_figura_04()
    return render_html_to_png(html, out_dir / "figura_04.png", viewport_width=975, viewport_height=750)


def render_figura_05(out_dir: Path) -> Dict[str, Any]:
    """Figura 5: Diagrama de actividad UML de registro de labores de campo offline."""
    html = get_html_figura_05()
    return render_html_to_png(html, out_dir / "figura_05.png", viewport_width=1950, viewport_height=1600, scale=1)


def render_figura_06(out_dir: Path) -> Dict[str, Any]:
    """Figura 6: Diagrama de actividad UML del ciclo de sincronizacion con Savepoints y Snapshot."""
    html = get_html_figura_06()
    return render_html_to_png(html, out_dir / "figura_06.png", viewport_width=1950, viewport_height=1350, scale=1)


def render_figura_07(out_dir: Path) -> Dict[str, Any]:
    """Figura 7: Diagrama de secuencia UML de autenticacion JWT y carga de Snapshot."""
    html = get_html_figura_07()
    return render_html_to_png(html, out_dir / "figura_07.png", viewport_width=975, viewport_height=750)


def render_figura_08(out_dir: Path) -> Dict[str, Any]:
    """Figura 8: Diagrama de secuencia UML de sincronizacion transaccional con deduplicacion."""
    html = get_html_figura_08()
    return render_html_to_png(html, out_dir / "figura_08.png", viewport_width=975, viewport_height=810)


def render_figura_09(out_dir: Path) -> Dict[str, Any]:
    """Figura 9: Modelo conceptual entidad-relacion (ER) con estetica exacta de Microsoft SQL Server (SSMS) en resolucion 5K (5300x4100 px)."""
    html = get_html_figura_09()
    return render_html_to_png(html, out_dir / "figura_09.png", viewport_width=2650, viewport_height=2050, scale=2)


def render_figura_10(out_dir: Path) -> Dict[str, Any]:
    """Figura 10: Modelo logico relacional en 3FN con estetica exacta de Microsoft SQL Server (SSMS) en resolucion 5K (5300x4100 px)."""
    html = get_html_figura_10()
    return render_html_to_png(html, out_dir / "figura_10.png", viewport_width=2650, viewport_height=2050, scale=2)


def render_figura_11(out_dir: Path) -> Dict[str, Any]:
    """Figura 11: Modelo fisico en PostgreSQL 17 con estetica exacta de Microsoft SQL Server (SSMS) en resolucion 5K (5300x4100 px)."""
    html = get_html_figura_11()
    return render_html_to_png(html, out_dir / "figura_11.png", viewport_width=2650, viewport_height=2050, scale=2)


def render_figura_28(out_dir: Path) -> Dict[str, Any]:
    """Figura 28: Diagrama de despliegue de infraestructura UML con nodos fisicos y logicos."""
    html = get_html_figura_28()
    return render_html_to_png(html, out_dir / "figura_28.png", viewport_width=975, viewport_height=720)


MODERN_FIGURE_DISPATCHER = {
    1: render_figura_01,
    2: render_figura_02,
    3: render_figura_03,
    4: render_figura_04,
    5: render_figura_05,
    6: render_figura_06,
    7: render_figura_07,
    8: render_figura_08,
    9: render_figura_09,
    10: render_figura_10,
    11: render_figura_11,
    28: render_figura_28,
}


# ============================================================================
# PRESERVACION Y VERIFICACION DE TODAS LAS 28 FIGURAS
# ============================================================================
def ensure_preserved_figures(out_dir: Path):
    """
    Verifica que las figuras 12 a 17, 27 y capturas UI 18 a 26 existan;
    si alguna no existe, la genera con sus respectivos modulos.
    """
    # Figuras de arboles y codigo: 12-17, 27
    code_figs = [12, 13, 14, 15, 16, 17, 27]
    missing_code = [i for i in code_figs if not (out_dir / f"figura_{i:02d}.png").exists()]
    if missing_code:
        print(f"Regenerando figuras de codigo faltantes: {missing_code}")
        try:
            import scripts.database_and_code_figures as db_code
            for num in missing_code:
                gen_fn = getattr(db_code, f"generate_figura_{num:02d}", None)
                if gen_fn:
                    gen_fn(out_dir)
        except Exception as e:
            print(f"Advertencia al regenerar figuras de codigo: {e}", file=sys.stderr)

    # Figuras de UI screenshots: 18-26
    ui_figs = list(range(18, 27))
    missing_ui = [i for i in ui_figs if not (out_dir / f"figura_{i:02d}.png").exists()]
    if missing_ui:
        print(f"Regenerando figuras de UI faltantes: {missing_ui}")
        try:
            import scripts.ui_screenshot_figures as ui_mod
            for num in missing_ui:
                gen_fn = getattr(ui_mod, f"generate_figura_{num:02d}", None)
                if gen_fn:
                    gen_fn(out_dir)
        except Exception as e:
            print(f"Advertencia al regenerar figuras de UI: {e}", file=sys.stderr)


def verify_all_28_figures(out_dir: Path) -> bool:
    """Verifica que las 28 figuras existan y cumplan las especificaciones a 300 DPI."""
    all_ok = True
    print("\n=== VERIFICACION DE CALIDAD EDITORIAL PARA TODAS LAS 28 FIGURAS ===")
    for num in range(1, 29):
        fname = f"figura_{num:02d}.png"
        fpath = out_dir / fname
        if not fpath.exists():
            print(f"[FAIL] {fname}: Archivo inexistente", file=sys.stderr)
            all_ok = False
            continue

        try:
            with Image.open(fpath) as im:
                w, h = im.size
                dpi_info = im.info.get("dpi", (0, 0))
                dpi_x = round(dpi_info[0]) if dpi_info else 0
                im.verify()

            with Image.open(fpath) as im:
                arr = np.array(im.convert("RGB"))
                std_val = float(np.std(arr))

            aspect = f"{w/h:.2f}:1"
            print(f"[PASS] {fname:14s} | {w:4d}x{h:4d} px ({aspect:7s}) | {dpi_x:3d} DPI | std={std_val:5.2f}")

            if num in (9, 10, 11):
                if not (5200 <= w <= 5500):
                    print(f"  [WARN] Ancho 5K fuera de rango: {w}px", file=sys.stderr)
            else:
                if not (1800 <= w <= 2000):
                    print(f"  [WARN] Ancho fuera de rango: {w}px", file=sys.stderr)
            if dpi_x < 290:
                print(f"  [FAIL] DPI menor a 300: {dpi_x}", file=sys.stderr)
                all_ok = False
            if std_val < 5.0:
                print(f"  [FAIL] Imagen en blanco: std={std_val:.2f}", file=sys.stderr)
                all_ok = False

        except Exception as e:
            print(f"[FAIL] Error al procesar {fname}: {e}", file=sys.stderr)
            all_ok = False

    return all_ok


# ============================================================================
# FUNCION PRINCIPAL Y CLI
# ============================================================================
def main():
    parser = argparse.ArgumentParser(
        description="Renderiza figuras tecnicas y UML modernas de AGRONEX con Chromium Headless a 300 DPI"
    )
    parser.add_argument(
        "--figures",
        nargs="+",
        type=int,
        help="Numeros de figuras a renderizar (ej. 1 2 3). Si se omite, renderiza todas las figuras modernas.",
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=DEFAULT_OUTPUT_DIR,
        help="Directorio de destino para las imagenes generadas (default: docs/figures)",
    )
    parser.add_argument(
        "--skip-verify",
        action="store_true",
        help="Omitir verificacion completa de las 28 figuras al finalizar",
    )
    args = parser.parse_args()

    out_dir = args.output_dir
    out_dir.mkdir(parents=True, exist_ok=True)

    target_figures = args.figures or list(MODERN_FIGURE_DISPATCHER.keys())

    print("=================================================================")
    print("AGRONEX - MOTOR DE RENDERIZADO MODERNO CHROMIUM HEADLESS 300 DPI")
    print(f"Navegador: {find_chromium()}")
    print(f"Directorio de salida: {out_dir.resolve()}")
    print(f"Figuras seleccionadas: {target_figures}")
    print("=================================================================\n")

    results = []
    for num in sorted(target_figures):
        if num not in MODERN_FIGURE_DISPATCHER:
            print(f"[OMITIR] Figura {num} no corresponde a figuras modernas Chromium (1-11, 28)")
            continue

        render_fn = MODERN_FIGURE_DISPATCHER[num]
        print(f"Renderizando Figura {num:02d}...")
        try:
            res = render_fn(out_dir)
            results.append(res)
            print(f"  -> Generada: {res['file']} ({res['size']} px, {res['dpi']} DPI, std={res['std_rgb']})")
        except Exception as e:
            print(f"  -> [ERROR] en Figura {num:02d}: {e}", file=sys.stderr)
            sys.exit(1)

    print(f"\n[OK] Se renderizaron exitosamente {len(results)} figuras modernas a 300 DPI.")

    # Asegurar preservacion de figuras 12 a 27
    ensure_preserved_figures(out_dir)

    if not args.skip_verify:
        success = verify_all_28_figures(out_dir)
        if not success:
            print("\n[ERROR] Al menos una figura no cumplio con los estandares de calidad.", file=sys.stderr)
            sys.exit(1)
        print("\n=== TODAS LAS 28 FIGURAS HAN SIDO CERTIFICADAS A 300 DPI ===")


if __name__ == "__main__":
    main()
