"""
scripts/ui_screenshot_figures.py
Generadores programaticos de composiciones de capturas de pantalla reales de UI
para AGRONEX (Figuras 18 a 26) a 300 DPI utilizando evidencias de docs/evidence.

Estandares aplicados:
- Resolucion estricta de 300 DPI y ancho estandar de 1950 px (6.5 pulgadas en US Letter)
- Paleta semantica institucional (Andean Botanical Precision):
    Azul Marino: #1F3A5F, Verde Botánico Palto Hass: #1F6B43,
    Borde Sutil: #C9DED2 / #D2D8D2, Fondo Header: #F4F7F4, Fondo Lienzo: #FFFFFF
- Marcos sutiles, proporciones 100% intactas y cero distorsion de relacion de aspecto
- Politica estricta de CERO EMOJIS y CERO EM-DASHES
- Cumple integralmente la asercion VAL-FIG-005
"""

import os
from pathlib import Path
from typing import Dict, Any, Tuple, Optional
import numpy as np
from PIL import Image, ImageDraw, ImageFont


def assert_clean_text(text: str) -> None:
    """Verifica que el texto no contenga emojis ni em-dashes."""
    if "\u2014" in text:
        raise ValueError(f"Violacion de politica: em-dash encontrado en '{text}'")
    for char in text:
        if ord(char) > 0x1F000:
            raise ValueError(f"Violacion de politica: emoji encontrado ({char}) en '{text}'")


def get_font(size: int, bold: bool = False) -> ImageFont.ImageFont:
    """Carga fuentes tipograficas del sistema o fallback con tamano especificado."""
    candidates = (
        ["segoeuib.ttf", "arialbd.ttf", "DejaVuSans-Bold.ttf"]
        if bold
        else ["segoeui.ttf", "arial.ttf", "DejaVuSans.ttf"]
    )
    for name in candidates:
        try:
            return ImageFont.truetype(name, size)
        except Exception:
            continue
    return ImageFont.load_default()


def verify_image(filepath: Path) -> Dict[str, Any]:
    """Verifica integridad, dimensiones, DPI y varianza no nula de la imagen."""
    with Image.open(filepath) as im:
        width, height = im.size
        dpi_info = im.info.get("dpi", (0, 0))
        fmt = im.format
        im.verify()

    with Image.open(filepath) as im:
        arr = np.array(im.convert("RGB"))
        std_val = float(np.std(arr))

    if std_val < 5.0:
        raise ValueError(f"La imagen {filepath.name} parece estar en blanco (std={std_val:.2f})")

    if not (1860 <= width <= 1950):
        print(f"ADVERTENCIA: ancho {width}px fuera del rango oficial 1860-1950px en {filepath.name}")

    dpi_x = round(dpi_info[0]) if dpi_info else 0
    dpi_y = round(dpi_info[1]) if dpi_info else 0
    if dpi_x < 290:
        raise ValueError(f"DPI insuficiente en {filepath.name}: {dpi_x} DPI")

    return {
        "file": filepath.name,
        "size": (width, height),
        "dpi": (dpi_x, dpi_y),
        "std_rgb": round(std_val, 2),
    }


def compose_dual_figure(
    left_path: Path,
    right_path: Path,
    left_title: str,
    left_subtitle: str,
    right_title: str,
    right_subtitle: str,
    out_path: Path,
    left_crop: Optional[Tuple[int, int, int, int]] = None,
    right_crop: Optional[Tuple[int, int, int, int]] = None,
    canvas_width: int = 1950,
    target_dpi: int = 300,
) -> Dict[str, Any]:
    """
    Maqueta dos capturas reales lado a lado en un lienzo simetrico de 1950 px a 300 DPI.
    Preserva estrictamente la relacion de aspecto e incorpora marco sutil con cabecera tecnica.
    """
    assert_clean_text(left_title)
    assert_clean_text(left_subtitle)
    assert_clean_text(right_title)
    assert_clean_text(right_subtitle)

    im_left = Image.open(left_path)
    if left_crop:
        im_left = im_left.crop(left_crop)

    im_right = Image.open(right_path)
    if right_crop:
        im_right = im_right.crop(right_crop)

    # Parametros de maquetacion
    pad_x = 35
    gap = 30
    panel_w = (canvas_width - 2 * pad_x - gap) // 2  # 925 px

    # Altura preservando aspect ratio nativo
    h_left = round(panel_w * (im_left.size[1] / im_left.size[0]))
    h_right = round(panel_w * (im_right.size[1] / im_right.size[0]))
    max_h = max(h_left, h_right)

    # Cabecera de ventana tecnica
    chrome_h = 44
    pad_y = 28
    canvas_h = pad_y * 2 + chrome_h + max_h

    # Fondo blanco puro para integracion perfecta con normas APA 7 en Word
    canvas = Image.new("RGB", (canvas_width, canvas_h), "#FFFFFF")
    draw = ImageDraw.Draw(canvas)

    font_title = get_font(15, bold=True)
    font_sub = get_font(11, bold=False)

    border_color = "#C9DED2"
    chrome_bg = "#F4F7F4"
    text_color = "#1F3A5F"
    sub_color = "#515E53"

    def draw_panel(im: Image.Image, x: int, y: int, title: str, subtitle: str, target_h: int):
        im_resized = im.resize((panel_w, target_h), Image.Resampling.LANCZOS)

        # Barra superior estilizada
        draw.rectangle(
            [x, y, x + panel_w - 1, y + chrome_h - 1],
            fill=chrome_bg,
            outline=border_color,
            width=1,
        )

        # Indicadores de ventana
        dot_r = 4
        dot_y = y + chrome_h // 2
        draw.ellipse([x + 14 - dot_r, dot_y - dot_r, x + 14 + dot_r, dot_y + dot_r], fill="#FF5F56")
        draw.ellipse([x + 28 - dot_r, dot_y - dot_r, x + 28 + dot_r, dot_y + dot_r], fill="#FFBD2E")
        draw.ellipse([x + 42 - dot_r, dot_y - dot_r, x + 42 + dot_r, dot_y + dot_r], fill="#27C93F")

        # Titulo y subtitulo tecnico
        draw.text((x + 58, y + 6), title, fill=text_color, font=font_title)
        draw.text((x + 58, y + 24), subtitle, fill=sub_color, font=font_sub)

        # Montaje de la captura
        canvas.paste(im_resized, (x, y + chrome_h))

        # Marco perimetral sutil
        draw.rectangle(
            [x, y + chrome_h, x + panel_w - 1, y + chrome_h + target_h - 1],
            outline=border_color,
            width=1,
        )

    draw_panel(im_left, pad_x, pad_y, left_title, left_subtitle, h_left)
    draw_panel(im_right, pad_x + panel_w + gap, pad_y, right_title, right_subtitle, h_right)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path, dpi=(target_dpi, target_dpi), format="PNG")
    return verify_image(out_path)


def compose_single_centered_figure(
    img_path: Path,
    title: str,
    subtitle: str,
    out_path: Path,
    crop: Optional[Tuple[int, int, int, int]] = None,
    target_width: int = 880,
    canvas_width: int = 1950,
    target_dpi: int = 300,
) -> Dict[str, Any]:
    """
    Maqueta una captura unica centrada horizontalmente sobre un lienzo de 1950 px a 300 DPI.
    Ideal para formularios de login (Figura 18) preservando formato vertical compacto.
    """
    assert_clean_text(title)
    assert_clean_text(subtitle)

    im = Image.open(img_path)
    if crop:
        im = im.crop(crop)

    # Escalado manteniendo proporcion
    h_img = round(target_width * (im.size[1] / im.size[0]))

    chrome_h = 44
    pad_y = 28
    canvas_h = pad_y * 2 + chrome_h + h_img

    canvas = Image.new("RGB", (canvas_width, canvas_h), "#FFFFFF")
    draw = ImageDraw.Draw(canvas)

    font_title = get_font(15, bold=True)
    font_sub = get_font(11, bold=False)

    border_color = "#37433A"  # Borde oscuro acorde al modo gabinete
    chrome_bg = "#1A211C"     # Header oscuro elegante
    text_color = "#EDF3EE"
    sub_color = "#A1ACA2"

    x = (canvas_width - target_width) // 2
    y = pad_y

    im_resized = im.resize((target_width, h_img), Image.Resampling.LANCZOS)

    # Cabecera de ventana
    draw.rectangle(
        [x, y, x + target_width - 1, y + chrome_h - 1],
        fill=chrome_bg,
        outline=border_color,
        width=1,
    )

    dot_r = 4
    dot_y = y + chrome_h // 2
    draw.ellipse([x + 14 - dot_r, dot_y - dot_r, x + 14 + dot_r, dot_y + dot_r], fill="#FF5F56")
    draw.ellipse([x + 28 - dot_r, dot_y - dot_r, x + 28 + dot_r, dot_y + dot_r], fill="#FFBD2E")
    draw.ellipse([x + 42 - dot_r, dot_y - dot_r, x + 42 + dot_r, dot_y + dot_r], fill="#27C93F")

    draw.text((x + 58, y + 6), title, fill=text_color, font=font_title)
    draw.text((x + 58, y + 24), subtitle, fill=sub_color, font=font_sub)

    canvas.paste(im_resized, (x, y + chrome_h))
    draw.rectangle(
        [x, y + chrome_h, x + target_width - 1, y + chrome_h + h_img - 1],
        outline=border_color,
        width=1,
    )

    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path, dpi=(target_dpi, target_dpi), format="PNG")
    return verify_image(out_path)


def compose_single_full_width_figure(
    img_path: Path,
    title: str,
    subtitle: str,
    out_path: Path,
    canvas_width: int = 1950,
    target_dpi: int = 300,
) -> Dict[str, Any]:
    """
    Maqueta una captura unica a ancho completo (1880 px dentro de lienzo de 1950 px) a 300 DPI.
    Ideal para paneles anchos complejos como el modulo de investigacion cientifica (Figura 24).
    """
    assert_clean_text(title)
    assert_clean_text(subtitle)

    im = Image.open(img_path)
    pad_x = 35
    target_w = canvas_width - 2 * pad_x  # 1880 px
    h_img = round(target_w * (im.size[1] / im.size[0]))

    chrome_h = 44
    pad_y = 28
    canvas_h = pad_y * 2 + chrome_h + h_img

    canvas = Image.new("RGB", (canvas_width, canvas_h), "#FFFFFF")
    draw = ImageDraw.Draw(canvas)

    font_title = get_font(16, bold=True)
    font_sub = get_font(12, bold=False)

    border_color = "#C9DED2"
    chrome_bg = "#F4F7F4"
    text_color = "#1F3A5F"
    sub_color = "#515E53"

    x = pad_x
    y = pad_y

    im_resized = im.resize((target_w, h_img), Image.Resampling.LANCZOS)

    draw.rectangle(
        [x, y, x + target_w - 1, y + chrome_h - 1],
        fill=chrome_bg,
        outline=border_color,
        width=1,
    )

    dot_r = 4
    dot_y = y + chrome_h // 2
    draw.ellipse([x + 14 - dot_r, dot_y - dot_r, x + 14 + dot_r, dot_y + dot_r], fill="#FF5F56")
    draw.ellipse([x + 28 - dot_r, dot_y - dot_r, x + 28 + dot_r, dot_y + dot_r], fill="#FFBD2E")
    draw.ellipse([x + 42 - dot_r, dot_y - dot_r, x + 42 + dot_r, dot_y + dot_r], fill="#27C93F")

    draw.text((x + 58, y + 6), title, fill=text_color, font=font_title)
    draw.text((x + 58, y + 24), subtitle, fill=sub_color, font=font_sub)

    canvas.paste(im_resized, (x, y + chrome_h))
    draw.rectangle(
        [x, y + chrome_h, x + target_w - 1, y + chrome_h + h_img - 1],
        outline=border_color,
        width=1,
    )

    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path, dpi=(target_dpi, target_dpi), format="PNG")
    return verify_image(out_path)


# ============================================================================
# FIGURA 18: INICIO DE SESIÓN CENTRADO
# ============================================================================
def generate_figura_18(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 18: Interfaz de inicio de sesión del sistema AGRONEX.
    Captura centrada con selector de roles y formulario seguro de credenciales.
    """
    return compose_single_centered_figure(
        img_path=Path("docs/evidence/login-desktop.png"),
        title="Portal Oficial de Autenticacion · AGRONEX OS",
        subtitle="expo/app/(auth)/login.tsx · Control de Acceso RBAC y Operacion Fuera de Linea",
        out_path=out_dir / "figura_18.png",
        crop=(400, 50, 880, 750),  # Tarjeta central completa con logo y selectores demo
        target_width=860,
    )


# ============================================================================
# FIGURA 19: CONSOLA DEL PRODUCTOR Y DETALLE DEL LOTE
# ============================================================================
def generate_figura_19(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 19: Interfaz de consola del productor y cuaderno de campo.
    Composicion dual: panel de control de labores y detalle del lote LOTE-AND-001 con QR.
    """
    return compose_dual_figure(
        left_path=Path("docs/evidence/producer-dashboard.png"),
        right_path=Path("docs/evidence/lot-detail-qr.png"),
        left_title="(a) Consola del Productor · Resumen de Parcelas y Lotes",
        left_subtitle="expo/app/(productor)/index.tsx · Monitoreo y Cuaderno Digital",
        right_title="(b) Cuaderno de Campo · Detalle Tecnico del Lote y QR",
        right_subtitle="expo/app/(productor)/lot/[id].tsx · Trazabilidad Inmutable RN-01",
        out_path=out_dir / "figura_19.png",
        left_crop=(0, 0, 1280, 633),  # Ajuste de proporcion para simetria perfecta
    )


# ============================================================================
# FIGURA 20: REGISTRO DE LABOR Y EVIDENCIA FOTOGRÁFICA
# ============================================================================
def generate_figura_20(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 20: Interfaz de registro de labor agronómica y captura de evidencia fotográfica.
    Composicion dual: formulario de 7 labores y paso de fotografia con georreferenciacion.
    """
    return compose_dual_figure(
        left_path=Path("docs/evidence/register-activity-form.png"),
        right_path=Path("docs/evidence/photo-preview-step.png"),
        left_title="(a) Registro de Labor Agronomica · Formulario Digital",
        left_subtitle="expo/app/(productor)/register-activity.tsx · Selector de 7 Labores",
        right_title="(b) Evidencia Fotografica · Previsualizacion y Georreferenciacion",
        right_subtitle="expo/app/(productor)/register-activity.tsx · Captura con Metadatos GPS",
        out_path=out_dir / "figura_20.png",
    )


# ============================================================================
# FIGURA 21: COLA DE SINCRONIZACIÓN OFFLINE Y DETALLE
# ============================================================================
def generate_figura_21(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 21: Interfaz de cola de sincronización fuera de línea y detalle del lote.
    Composicion dual: cola Outbox particionada y modal de inspeccion tecnica.
    """
    return compose_dual_figure(
        left_path=Path("docs/evidence/offline-queue-view.png"),
        right_path=Path("docs/evidence/evidence-inspect-modal.png"),
        left_title="(a) Cola de Sincronizacion Fuera de Linea (Outbox FIFO)",
        left_subtitle="expo/app/(productor)/offline-queue.tsx · Estado de Red y Acciones",
        right_title="(b) Inspeccion Tecnica de Evidencias de Campo",
        right_subtitle="expo/src/components/modals/EvidenceInspectModal.tsx · Auditoria",
        out_path=out_dir / "figura_21.png",
    )


# ============================================================================
# FIGURA 22: CONSOLA TERRITORIAL Y PADRÓN DE PRODUCTORES
# ============================================================================
def generate_figura_22(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 22: Interfaz de consola ejecutiva territorial y padrón de productores.
    Composicion dual: tablero de 4 KPIs y tabla del padron oficial de Andarapa.
    """
    return compose_dual_figure(
        left_path=Path("docs/evidence/dark-mode-view.png"),
        right_path=Path("docs/evidence/producers-table.png"),
        left_title="(a) Consola Ejecutiva Territorial · Indicadores y KPIs",
        left_subtitle="expo/app/(admin)/index.tsx · Telemetria Territorial en Tiempo Real",
        right_title="(b) Padron Oficial de Productores · Registro Catastral",
        right_subtitle="expo/app/(admin)/producers.tsx · Padron N=14 Productores Andarapa",
        out_path=out_dir / "figura_22.png",
    )


# ============================================================================
# FIGURA 23: CATASTRO DE PARCELAS Y LOTES
# ============================================================================
def generate_figura_23(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 23: Interfaz de catastro de parcelas georreferenciadas y gestión de lotes.
    Composicion dual: datos de parcela con chip GPS y selector de mapa interactivo.
    """
    return compose_dual_figure(
        left_path=Path("docs/evidence/gps-accuracy-chip.png"),
        right_path=Path("docs/evidence/map-picker-modal.png"),
        left_title="(a) Catastro de Parcelas · Registro de Terreno y Altitud",
        left_subtitle="expo/app/(admin)/parcels.tsx · Validacion RN-04 (2000-3800 msnm)",
        right_title="(b) Selector de Ubicacion en Mapa Interactivo de Andarapa",
        right_subtitle="expo/src/components/modals/MapPickerModal.tsx · Coordenadas WGS84",
        out_path=out_dir / "figura_23.png",
    )


# ============================================================================
# FIGURA 24: MÓDULO DE INVESTIGACIÓN CIENTÍFICA
# ============================================================================
def generate_figura_24(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 24: Interfaz de módulo de investigación científica y exportación SPSS/Excel.
    Captura panoramica a ancho completo de la matriz N=14 y prueba t de Student.
    """
    return compose_single_full_width_figure(
        img_path=Path("expo/tests/research-matrix-view.png"),
        title="Modulo de Investigacion Cientifica · Matriz SPSS N=14 y Prueba t de Student",
        subtitle="expo/app/(admin)/research.tsx · Diseno Cuasiexperimental y Exportacion .sps / .csv",
        out_path=out_dir / "figura_24.png",
    )


# ============================================================================
# FIGURA 25: CONFIGURACIÓN DEL SISTEMA Y CONMUTADOR
# ============================================================================
def generate_figura_25(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 25: Interfaz de configuración del sistema y conmutador de entorno.
    Composicion dual: panel de ajustes de sistema y dialogo modal de activacion.
    """
    return compose_dual_figure(
        left_path=Path("docs/evidence/system-settings-view.png"),
        right_path=Path("docs/evidence/system-settings-modal.png"),
        left_title="(a) Configuracion del Sistema · Conmutador de Entorno",
        left_subtitle="expo/app/(admin)/settings.tsx · Modo Pruebas vs Produccion Limpia",
        right_title="(b) Dialogo de Confirmacion · Conmutacion de Entorno Operativo",
        right_subtitle="expo/app/(admin)/settings.tsx · Proteccion Transaccional y Auditoria",
        out_path=out_dir / "figura_25.png",
    )


# ============================================================================
# FIGURA 26: FICHA PÚBLICA DE TRAZABILIDAD Y PASAPORTE DIGITAL
# ============================================================================
def generate_figura_26(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 26: Interfaz pública de trazabilidad por escaneo de código QR y pasaporte digital.
    Composicion dual: ficha tecnica con indicador RN-03 y pasaporte interactivo con evidencias.
    """
    # Preferir version simetrica en modo claro si existe
    right_path = (
        Path("docs/evidence/public-trace-passport-light.png")
        if Path("docs/evidence/public-trace-passport-light.png").exists()
        else Path("docs/evidence/public-trace-passport.png")
    )

    return compose_dual_figure(
        left_path=Path("docs/evidence/public-trace-hero-top.png"),
        right_path=right_path,
        left_title="(a) Ficha Publica de Trazabilidad · Certificacion Exportable",
        left_subtitle="expo/app/trace/[token].tsx · Materia Seca >= 21.5% (RN-03) y Mapa GPS",
        right_title="(b) Pasaporte Digital QR · Galeria de Evidencias de Campo",
        right_subtitle="expo/app/trace/[token].tsx · Verificacion Criptografica y Feedback",
        out_path=out_dir / "figura_26.png",
    )
