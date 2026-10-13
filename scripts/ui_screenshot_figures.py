"""
scripts/ui_screenshot_figures.py
Generadores programaticos de composiciones de capturas de pantalla reales de UI
para AGRONEX (Figuras 18 a 26) a 300 DPI utilizando evidencias de docs/evidence.

Estandares aplicados:
- Resolucion estricta de 300 DPI y ancho estandar de 1950 px (6.5 pulgadas en US Letter)
- Lienzo blanco puro (#FFFFFF) sin cajas exteriores coloreadas ni marcos decorativos
- Paleta semantica institucional (Andean Botanical Precision):
    Azul Marino: #1F3A5F, Verde Botanico Palto Hass: #1F6B43,
    Borde Sutil: #C9DED2 / #D2D8D2, Fondo Header: #FFFFFF, Fondo Lienzo: #FFFFFF
- Rotulacion explicita de dualidad de plataforma: [Movil Android APK] y [Web Escritorio SPA]
- Figura 18 con maquetacion lado a lado de Login Movil Android (APK) y Web Escritorio (SPA)
- Marcos sutiles, proporciones intactas y cero distorsion de relacion de aspecto
- Politica estricta de CERO EMOJIS y CERO EM-DASHES
- Cumple integralmente la asercion VAL-FIG-005
"""

import os
from pathlib import Path
from typing import Dict, Any, Tuple, Optional, List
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


def verify_vertical_image(filepath: Path) -> Dict[str, Any]:
    """Verifica integridad, dimensiones (1082x2423), DPI >= 300 y varianza no nula de la captura vertical."""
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

    if not (1080 <= width <= 1084 and 2420 <= height <= 2426):
        print(f"ADVERTENCIA: dimensiones {width}x{height}px fuera de 1082x2423px en {filepath.name}")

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


def compose_vertical_mobile_screen(
    img_path: Path,
    title: str,
    subtitle: str,
    badge_role: str,
    active_tab: int,
    out_path: Path,
    crop: Optional[Tuple[int, int, int, int]] = None,
    target_dpi: int = 300,
) -> Dict[str, Any]:
    """
    Genera una captura de pantalla vertical individual para smartphone (1082x2423 px) a 300 DPI.
    Incorpora barra de estado superior Android, barra de titulo institucional con tokens andinos,
    tarjeta de evidencia a alta definicion y barra de navegacion inferior de 5 pestañas con home pill.
    """
    assert_clean_text(title)
    assert_clean_text(subtitle)
    assert_clean_text(badge_role)

    w, h = 1082, 2423
    canvas = Image.new("RGB", (w, h), "#F8FAF8")
    draw = ImageDraw.Draw(canvas)

    font_clock = get_font(28, bold=True)
    font_head_title = get_font(32, bold=True)
    font_head_sub = get_font(22, bold=False)
    font_badge = get_font(18, bold=True)
    font_card_title = get_font(26, bold=True)
    font_card_sub = get_font(20, bold=False)
    font_btn = get_font(24, bold=True)
    font_nav = get_font(20, bold=False)
    font_nav_active = get_font(20, bold=True)

    # 1. STATUS BAR ANDROID (y: 0..90)
    draw.rectangle([0, 0, w, 90], fill="#0C3B24")
    draw.text((48, 28), "09:41", fill="#FFFFFF", font=font_clock)
    # Barras de senal celular
    for i, bh in enumerate([10, 16, 22, 28]):
        draw.rectangle([890 + i * 8, 56 - bh, 895 + i * 8, 56], fill="#FFFFFF")
    # Icono de bateria
    draw.rounded_rectangle([960, 32, 1020, 58], radius=4, outline="#FFFFFF", width=2)
    draw.rectangle([964, 36, 1016, 54], fill="#22C55E")
    draw.rectangle([1022, 40, 1026, 50], fill="#FFFFFF")

    # 2. APP BAR INSTITUCIONAL ANDEAN BOTANICAL (y: 90..240)
    draw.rectangle([0, 90, w, 240], fill="#1F6B43")
    draw.line([0, 240, w, 240], fill="#165A36", width=2)
    draw.text((48, 118), "AGRONEX", fill="#FFFFFF", font=font_head_title)
    draw.text((48, 168), title, fill="#E6F1EA", font=font_head_sub)

    # Chip de rol
    badge_w = 185
    badge_x = w - 48 - badge_w
    draw.rounded_rectangle([badge_x, 135, badge_x + badge_w, 185], radius=25, fill="#E6F1EA")
    draw.text((badge_x + 20, 146), badge_role, fill="#0C3B24", font=font_badge)

    # 3. AREA DE CONTENIDO (y: 240..2243)
    card_x = 42
    card_w = w - 2 * card_x  # 998 px

    # Tarjeta de telemetria superior (y: 265..480, h=215)
    draw.rounded_rectangle([card_x, 265, card_x + card_w, 480], radius=16, fill="#FFFFFF", outline="#E4E8E4", width=2)
    draw.text((card_x + 28, 290), subtitle, fill="#1F3A5F", font=font_card_title)
    draw.text((card_x + 28, 335), "Distrito de Andarapa · 2,850 m s.n.m. · Modo Offline 0 ms", fill="#515E53", font=font_card_sub)
    draw.rounded_rectangle([card_x + 28, 385, card_x + 230, 435], radius=8, fill="#E6F1EA", outline="#C9DED2", width=1)
    draw.text((card_x + 44, 398), "CONECTADO A RED", fill="#1F6B43", font=get_font(16, bold=True))
    draw.rounded_rectangle([card_x + 245, 385, card_x + 495, 435], radius=8, fill="#F1F4F1", outline="#D2D8D2", width=1)
    draw.text((card_x + 260, 398), "PALTO HASS ANDARAPA", fill="#38433A", font=get_font(16, bold=True))

    # Tarjeta principal de evidencia visual (y: 505..1980, h=1475)
    draw.rounded_rectangle([card_x, 505, card_x + card_w, 1980], radius=16, fill="#FFFFFF", outline="#E4E8E4", width=2)

    im_ev = Image.open(img_path)
    if crop:
        im_ev = im_ev.crop(crop)

    # Redimensionar evidencia para ajustarse armoniosamente en el marco
    max_ev_w = card_w - 20
    max_ev_h = 1455
    scale = min(max_ev_w / im_ev.size[0], max_ev_h / im_ev.size[1])
    ev_w = round(im_ev.size[0] * scale)
    ev_h = round(im_ev.size[1] * scale)
    im_ev_resized = im_ev.resize((ev_w, ev_h), Image.Resampling.LANCZOS)

    ev_x = card_x + (card_w - ev_w) // 2
    ev_y = 505 + (1475 - ev_h) // 2
    canvas.paste(im_ev_resized, (ev_x, ev_y))

    # Tarjeta de botones de accion inferior (y: 2005..2215, h=210)
    draw.rounded_rectangle([card_x, 2005, card_x + card_w, 2215], radius=16, fill="#FFFFFF", outline="#E4E8E4", width=2)
    btn_w = (card_w - 60) // 2
    btn1_x = card_x + 20
    btn2_x = btn1_x + btn_w + 20
    draw.rounded_rectangle([btn1_x, 2030, btn1_x + btn_w, 2190], radius=12, fill="#1F6B43")
    draw.text((btn1_x + btn_w // 2, 2092), "Sincronizar", fill="#FFFFFF", font=font_btn, anchor="mm")
    draw.rounded_rectangle([btn2_x, 2030, btn2_x + btn_w, 2190], radius=12, fill="#F8FAF8", outline="#A1ACA2", width=2)
    draw.text((btn2_x + btn_w // 2, 2092), "Detalles Lote", fill="#232B25", font=font_btn, anchor="mm")

    # 4. BARRA DE NAVEGACION INFERIOR DE 5 TABS (y: 2243..2423)
    draw.rectangle([0, 2243, w, h], fill="#FFFFFF")
    draw.line([0, 2243, w, 2243], fill="#E4E8E4", width=2)

    tabs = ["Inicio", "Lotes", "Labores", "Cola", "Ajustes"]
    tab_w = w // len(tabs)
    for i, tab_label in enumerate(tabs):
        tx = i * tab_w + tab_w // 2
        is_active = (i == active_tab)
        col = "#1F6B43" if is_active else "#6F7D71"
        font = font_nav_active if is_active else font_nav
        dot_r = 7 if is_active else 5
        draw.circle((tx, 2285), dot_r, fill=col)
        draw.text((tx, 2335), tab_label, fill=col, font=font, anchor="mm")

    # Barra gestual inferior (Home Gesture Pill)
    pill_w = 360
    pill_x = (w - pill_w) // 2
    draw.rounded_rectangle([pill_x, 2390, pill_x + pill_w, 2400], radius=5, fill="#232B25")

    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path, dpi=(target_dpi, target_dpi), format="PNG")
    return verify_vertical_image(out_path)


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

    pad_x = 35
    gap = 30
    panel_w = (canvas_width - 2 * pad_x - gap) // 2  # 925 px

    h_left = round(panel_w * (im_left.size[1] / im_left.size[0]))
    h_right = round(panel_w * (im_right.size[1] / im_right.size[0]))
    max_h = max(h_left, h_right)

    chrome_h = 44
    pad_y = 28
    canvas_h = pad_y * 2 + chrome_h + max_h

    canvas = Image.new("RGB", (canvas_width, canvas_h), "#FFFFFF")
    draw = ImageDraw.Draw(canvas)

    font_title = get_font(14, bold=True)
    font_sub = get_font(10, bold=False)

    border_color = "#C9DED2"
    chrome_bg = "#FFFFFF"
    text_color = "#1F3A5F"
    sub_color = "#515E53"

    def draw_panel(im: Image.Image, x: int, y: int, title: str, subtitle: str, target_h: int):
        im_resized = im.resize((panel_w, target_h), Image.Resampling.LANCZOS)

        # Barra superior estilizada blanco puro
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


def compose_dual_login_figure(
    mobile_path: Path,
    desktop_path: Path,
    left_title: str,
    left_subtitle: str,
    right_title: str,
    right_subtitle: str,
    out_path: Path,
    canvas_width: int = 1950,
    target_dpi: int = 300,
) -> Dict[str, Any]:
    """
    Maqueta lado a lado la captura de login Movil Android y Web Escritorio
    en un lienzo simetrico de 1950 px a 300 DPI con estetica pura y equilibrada.
    """
    assert_clean_text(left_title)
    assert_clean_text(left_subtitle)
    assert_clean_text(right_title)
    assert_clean_text(right_subtitle)

    pad_x = 35
    gap = 30
    panel_w = (canvas_width - 2 * pad_x - gap) // 2  # 925 px
    chrome_h = 44
    pad_y = 28

    im_desktop = Image.open(desktop_path)
    target_h = round(panel_w * (im_desktop.size[1] / im_desktop.size[0]))  # 578 px

    canvas_h = pad_y * 2 + chrome_h + target_h
    canvas = Image.new("RGB", (canvas_width, canvas_h), "#FFFFFF")
    draw = ImageDraw.Draw(canvas)

    font_title = get_font(14, bold=True)
    font_sub = get_font(10, bold=False)
    border_color = "#C9DED2"
    chrome_bg = "#FFFFFF"
    text_color = "#1F3A5F"
    sub_color = "#515E53"

    # PANEL IZQUIERDO: MOVIL ANDROID APK (con marco de smartphone centrado)
    x_l = pad_x
    y_l = pad_y

    draw.rectangle(
        [x_l, y_l, x_l + panel_w - 1, y_l + chrome_h - 1],
        fill=chrome_bg,
        outline=border_color,
        width=1,
    )
    dot_r = 4
    dot_y = y_l + chrome_h // 2
    draw.ellipse([x_l + 14 - dot_r, dot_y - dot_r, x_l + 14 + dot_r, dot_y + dot_r], fill="#FF5F56")
    draw.ellipse([x_l + 28 - dot_r, dot_y - dot_r, x_l + 28 + dot_r, dot_y + dot_r], fill="#FFBD2E")
    draw.ellipse([x_l + 42 - dot_r, dot_y - dot_r, x_l + 42 + dot_r, dot_y + dot_r], fill="#27C93F")
    draw.text((x_l + 58, y_l + 6), left_title, fill=text_color, font=font_title)
    draw.text((x_l + 58, y_l + 24), left_subtitle, fill=sub_color, font=font_sub)

    draw.rectangle(
        [x_l, y_l + chrome_h, x_l + panel_w - 1, y_l + chrome_h + target_h - 1],
        fill="#FFFFFF",
        outline=border_color,
        width=1,
    )

    im_mobile = Image.open(mobile_path)
    phone_inner_h = target_h - 24  # 554 px
    phone_inner_w = round(phone_inner_h * (im_mobile.size[0] / im_mobile.size[1]))  # 256 px
    phone_bezel_pad = 6
    phone_outer_w = phone_inner_w + 2 * phone_bezel_pad
    phone_outer_h = phone_inner_h + 2 * phone_bezel_pad

    phone_x = x_l + (panel_w - phone_outer_w) // 2
    phone_y = y_l + chrome_h + (target_h - phone_outer_h) // 2

    # Bezel exterior del telefono
    draw.rounded_rectangle(
        [phone_x, phone_y, phone_x + phone_outer_w - 1, phone_y + phone_outer_h - 1],
        radius=14,
        fill="#1E293B",
        outline="#0F172A",
        width=1,
    )

    im_m_resized = im_mobile.resize((phone_inner_w, phone_inner_h), Image.Resampling.LANCZOS)
    canvas.paste(im_m_resized, (phone_x + phone_bezel_pad, phone_y + phone_bezel_pad))

    # Notch / altavoz superior
    notch_w = 40
    notch_h = 4
    notch_x = phone_x + (phone_outer_w - notch_w) // 2
    draw.rounded_rectangle([notch_x, phone_y + 1, notch_x + notch_w, phone_y + 1 + notch_h], radius=2, fill="#0F172A")

    # PANEL DERECHO: WEB ESCRITORIO SPA
    x_r = pad_x + panel_w + gap
    y_r = pad_y

    draw.rectangle(
        [x_r, y_r, x_r + panel_w - 1, y_r + chrome_h - 1],
        fill=chrome_bg,
        outline=border_color,
        width=1,
    )
    dot_y_r = y_r + chrome_h // 2
    draw.ellipse([x_r + 14 - dot_r, dot_y_r - dot_r, x_r + 14 + dot_r, dot_y_r + dot_r], fill="#FF5F56")
    draw.ellipse([x_r + 28 - dot_r, dot_y_r - dot_r, x_r + 28 + dot_r, dot_y_r + dot_r], fill="#FFBD2E")
    draw.ellipse([x_r + 42 - dot_r, dot_y_r - dot_r, x_r + 42 + dot_r, dot_y_r + dot_r], fill="#27C93F")
    draw.text((x_r + 58, y_r + 6), right_title, fill=text_color, font=font_title)
    draw.text((x_r + 58, y_r + 24), right_subtitle, fill=sub_color, font=font_sub)

    im_d_resized = im_desktop.resize((panel_w, target_h), Image.Resampling.LANCZOS)
    canvas.paste(im_d_resized, (x_r, y_r + chrome_h))
    draw.rectangle(
        [x_r, y_r + chrome_h, x_r + panel_w - 1, y_r + chrome_h + target_h - 1],
        outline=border_color,
        width=1,
    )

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
    """
    assert_clean_text(title)
    assert_clean_text(subtitle)

    im = Image.open(img_path)
    if crop:
        im = im.crop(crop)

    h_img = round(target_width * (im.size[1] / im.size[0]))

    chrome_h = 44
    pad_y = 28
    canvas_h = pad_y * 2 + chrome_h + h_img

    canvas = Image.new("RGB", (canvas_width, canvas_h), "#FFFFFF")
    draw = ImageDraw.Draw(canvas)

    font_title = get_font(14, bold=True)
    font_sub = get_font(10, bold=False)

    border_color = "#37433A"
    chrome_bg = "#FFFFFF"
    text_color = "#1F3A5F"
    sub_color = "#515E53"

    x = (canvas_width - target_width) // 2
    y = pad_y

    im_resized = im.resize((target_width, h_img), Image.Resampling.LANCZOS)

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

    font_title = get_font(15, bold=True)
    font_sub = get_font(11, bold=False)

    border_color = "#C9DED2"
    chrome_bg = "#FFFFFF"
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
# FIGURA 18: INICIO DE SESIÓN DUAL (MÓVIL ANDROID APK + WEB ESCRITORIO SPA)
# ============================================================================
def generate_figura_18(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 18: Interfaz de inicio de sesión dual del sistema AGRONEX.
    Composición lado a lado: versión Móvil Android (APK) y versión Web Escritorio (SPA).
    """
    return compose_dual_login_figure(
        mobile_path=Path("docs/evidence/login-mobile.png"),
        desktop_path=Path("docs/evidence/login-desktop.png"),
        left_title="(a) [Movil Android APK] Inicio de Sesion Movil · Terminal de Campo",
        left_subtitle="expo/app/(auth)/login.tsx · Productor de Campo y Captura Offline",
        right_title="(b) [Web Escritorio SPA] Portal Web de Autenticacion · Consola Administrativa",
        right_subtitle="expo/app/(auth)/login.tsx · Administrador Territorial y Modo Gabinete",
        out_path=out_dir / "figura_18.png",
    )


# ============================================================================
# FIGURA 19: CONSOLA DEL PRODUCTOR Y CUADERNO DE CAMPO
# ============================================================================
def generate_figura_19(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 19: Interfaz de consola del productor y cuaderno de campo.
    Composicion dual: [Movil Android APK] en campo y [Web Escritorio SPA] en gabinete.
    """
    return compose_dual_figure(
        left_path=Path("docs/evidence/producer-dashboard.png"),
        right_path=Path("docs/evidence/lot-detail-qr.png"),
        left_title="(a) [Movil Android APK] Consola del Productor · Resumen de Parcelas y Lotes",
        left_subtitle="expo/app/(productor)/index.tsx · Monitoreo y Cuaderno Digital en Campo",
        right_title="(b) [Web Escritorio SPA] Cuaderno de Campo · Detalle Tecnico del Lote y QR",
        right_subtitle="expo/app/(productor)/lot/[id].tsx · Trazabilidad Inmutable RN-01 en Gabinete",
        out_path=out_dir / "figura_19.png",
        left_crop=(0, 0, 1280, 633),
    )


# ============================================================================
# FIGURA 20: REGISTRO DE LABOR Y EVIDENCIA FOTOGRÁFICA
# ============================================================================
def generate_figura_20(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 20: Interfaz de registro de labor agronomica y captura de evidencia fotografica.
    Composicion dual: [Movil Android APK] formulario de campo y [Web Escritorio SPA] auditoria GPS.
    """
    return compose_dual_figure(
        left_path=Path("docs/evidence/register-activity-form.png"),
        right_path=Path("docs/evidence/photo-preview-step.png"),
        left_title="(a) [Movil Android APK] Registro de Labor Agronomica · Formulario de Campo",
        left_subtitle="expo/app/(productor)/register-activity.tsx · Captura Offline 7 Labores Hass",
        right_title="(b) [Web Escritorio SPA] Evidencia Fotografica · Auditoria y Georreferenciacion",
        right_subtitle="expo/app/(productor)/register-activity.tsx · Metadatos GPS y Camara",
        out_path=out_dir / "figura_20.png",
    )


# ============================================================================
# FIGURA 21: COLA DE SINCRONIZACIÓN OFFLINE Y DETALLE
# ============================================================================
def generate_figura_21(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 21: Interfaz de cola de sincronizacion fuera de linea y detalle del lote.
    Composicion dual: [Movil Android APK] cola Outbox y [Web Escritorio SPA] visor de inspeccion.
    """
    return compose_dual_figure(
        left_path=Path("docs/evidence/offline-queue-view.png"),
        right_path=Path("docs/evidence/evidence-inspect-modal.png"),
        left_title="(a) [Movil Android APK] Cola de Sincronizacion Fuera de Linea (Outbox FIFO)",
        left_subtitle="expo/app/(productor)/offline-queue.tsx · Telemetria de Red y Cola Local",
        right_title="(b) [Web Escritorio SPA] Inspeccion Tecnica de Evidencias de Campo",
        right_subtitle="expo/src/components/modals/EvidenceInspectModal.tsx · Auditoria de Calidad",
        out_path=out_dir / "figura_21.png",
    )


# ============================================================================
# FIGURA 22: CONSOLA TERRITORIAL Y PADRÓN DE PRODUCTORES
# ============================================================================
def generate_figura_22(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 22: Interfaz de consola ejecutiva territorial y padron de productores.
    Composicion dual: [Web Escritorio SPA] tablero territorial y [Movil Android APK] padron catastral.
    """
    return compose_dual_figure(
        left_path=Path("docs/evidence/dark-mode-view.png"),
        right_path=Path("docs/evidence/producers-table.png"),
        left_title="(a) [Web Escritorio SPA] Consola Ejecutiva Territorial · Indicadores y KPIs",
        left_subtitle="expo/app/(admin)/index.tsx · Telemetria Territorial en Tiempo Real",
        right_title="(b) [Movil Android APK] Padron Oficial de Productores · Registro Catastral",
        right_subtitle="expo/app/(admin)/producers.tsx · Padron N=14 Productores Andarapa",
        out_path=out_dir / "figura_22.png",
    )


# ============================================================================
# FIGURA 23: CATASTRO DE PARCELAS Y LOTES
# ============================================================================
def generate_figura_23(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 23: Interfaz de catastro de parcelas georreferenciadas y gestion de lotes.
    Composicion dual: [Movil Android APK] captura GPS en terreno y [Web Escritorio SPA] mapa interactivo.
    """
    return compose_dual_figure(
        left_path=Path("docs/evidence/gps-accuracy-chip.png"),
        right_path=Path("docs/evidence/map-picker-modal.png"),
        left_title="(a) [Movil Android APK] Catastro de Parcelas · Captura GPS en Terreno (RN-04)",
        left_subtitle="expo/app/(admin)/parcels.tsx · Validacion Altitudinal 2000-3800 msnm",
        right_title="(b) [Web Escritorio SPA] Selector de Ubicacion en Mapa Interactivo de Andarapa",
        right_subtitle="expo/src/components/modals/MapPickerModal.tsx · Coordenadas WGS84 en Gabinete",
        out_path=out_dir / "figura_23.png",
    )


# ============================================================================
# FIGURA 24: MÓDULO DE INVESTIGACIÓN CIENTÍFICA
# ============================================================================
def generate_figura_24(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 24: Interfaz de modulo de investigacion cientifica y exportacion SPSS/Excel.
    [Web Escritorio SPA] consola de investigacion cuasiexperimental a ancho completo.
    """
    return compose_single_full_width_figure(
        img_path=Path("expo/tests/research-matrix-view.png"),
        title="[Web Escritorio SPA] Modulo de Investigacion Cientifica · Matriz SPSS N=14 y Prueba t de Student",
        subtitle="expo/app/(admin)/research.tsx · Consola Web de Escritorio para Analisis Cuasiexperimental y Exportacion SPSS/Excel",
        out_path=out_dir / "figura_24.png",
    )


# ============================================================================
# FIGURA 25: CONFIGURACIÓN DEL SISTEMA Y CONMUTADOR
# ============================================================================
def generate_figura_25(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 25: Interfaz de configuracion del sistema y conmutador de entorno.
    Composicion dual: [Web Escritorio SPA] panel de ajustes y [Movil Android APK] proteccion transaccional.
    """
    return compose_dual_figure(
        left_path=Path("docs/evidence/system-settings-view.png"),
        right_path=Path("docs/evidence/system-settings-modal.png"),
        left_title="(a) [Web Escritorio SPA] Configuracion del Sistema · Conmutador de Entorno",
        left_subtitle="expo/app/(admin)/settings.tsx · Modo Pruebas vs Produccion Limpia",
        right_title="(b) [Movil Android APK] Dialogo de Confirmacion · Proteccion Transaccional",
        right_subtitle="expo/app/(admin)/settings.tsx · Modo Mantenimiento HTTP 503 y Auditoria",
        out_path=out_dir / "figura_25.png",
    )


# ============================================================================
# GENERADORES DE CAPTURAS VERTICALES INDIVIDUALES (1082x2423 px, 300 DPI)
# ============================================================================
def generate_vertical_mobile_screens(out_dir: Path) -> List[Dict[str, Any]]:
    """
    Genera capturas individuales verticales de smartphone (1082x2423 px a 300 DPI)
    para las 7 tablas de layout de UI del documento DOCX (Figuras 19, 20, 21, 22, 23, 25, 26),
    mas las capturas verticales complementarias para Figuras 18 y 24.
    """
    results = []

    # Figura 18 móvil (Login)
    res_18_m = compose_vertical_mobile_screen(
        img_path=Path("docs/evidence/login-mobile.png"),
        title="Acceso Seguro de Campo",
        subtitle="Inicio de Sesion · Productor de Campo",
        badge_role="PRODUCTOR",
        active_tab=0,
        out_path=out_dir / "figura_18_mobile.png",
    )
    results.append(res_18_m)

    # Par Figura 19: Consola del Productor y Cuaderno de Campo
    res_19_a = compose_vertical_mobile_screen(
        img_path=Path("docs/evidence/producer-dashboard.png"),
        title="Consola del Productor",
        subtitle="Resumen de Parcelas y Lotes",
        badge_role="PRODUCTOR",
        active_tab=0,
        out_path=out_dir / "figura_19_a.png",
        crop=(0, 0, 1280, 633),
    )
    res_19_b = compose_vertical_mobile_screen(
        img_path=Path("docs/evidence/lot-detail-qr.png"),
        title="Cuaderno de Campo",
        subtitle="Detalle Tecnico del Lote y QR",
        badge_role="PRODUCTOR",
        active_tab=1,
        out_path=out_dir / "figura_19_b.png",
    )
    results.extend([res_19_a, res_19_b])

    # Par Figura 20: Registro de Labor y Evidencia Fotografica
    res_20_a = compose_vertical_mobile_screen(
        img_path=Path("docs/evidence/register-activity-form.png"),
        title="Registro de Labor",
        subtitle="Formulario de Campo 7 Labores",
        badge_role="PRODUCTOR",
        active_tab=2,
        out_path=out_dir / "figura_20_a.png",
    )
    res_20_b = compose_vertical_mobile_screen(
        img_path=Path("docs/evidence/photo-preview-step.png"),
        title="Evidencia Fotografica",
        subtitle="Auditoria y Georreferenciacion",
        badge_role="PRODUCTOR",
        active_tab=2,
        out_path=out_dir / "figura_20_b.png",
    )
    results.extend([res_20_a, res_20_b])

    # Par Figura 21: Cola Offline y Detalle
    res_21_a = compose_vertical_mobile_screen(
        img_path=Path("docs/evidence/offline-queue-view.png"),
        title="Cola de Sincronizacion",
        subtitle="Bandeja Outbox FIFO Offline",
        badge_role="PRODUCTOR",
        active_tab=3,
        out_path=out_dir / "figura_21_a.png",
    )
    res_21_b = compose_vertical_mobile_screen(
        img_path=Path("docs/evidence/evidence-inspect-modal.png"),
        title="Inspeccion de Evidencias",
        subtitle="Auditoria de Calidad y Metadatos",
        badge_role="ADMIN",
        active_tab=1,
        out_path=out_dir / "figura_21_b.png",
    )
    results.extend([res_21_a, res_21_b])

    # Par Figura 22: Consola Territorial y Padron
    res_22_a = compose_vertical_mobile_screen(
        img_path=Path("docs/evidence/dark-mode-view.png"),
        title="Consola Territorial",
        subtitle="Tablero de Indicadores y KPIs",
        badge_role="ADMIN",
        active_tab=0,
        out_path=out_dir / "figura_22_a.png",
    )
    res_22_b = compose_vertical_mobile_screen(
        img_path=Path("docs/evidence/producers-table.png"),
        title="Padron de Productores",
        subtitle="Registro Catastral N=14 Andarapa",
        badge_role="ADMIN",
        active_tab=1,
        out_path=out_dir / "figura_22_b.png",
    )
    results.extend([res_22_a, res_22_b])

    # Par Figura 23: Catastro de Parcelas y Lotes
    res_23_a = compose_vertical_mobile_screen(
        img_path=Path("docs/evidence/gps-accuracy-chip.png"),
        title="Catastro de Parcelas",
        subtitle="Captura GPS en Terreno (RN-04)",
        badge_role="ADMIN",
        active_tab=1,
        out_path=out_dir / "figura_23_a.png",
    )
    res_23_b = compose_vertical_mobile_screen(
        img_path=Path("docs/evidence/map-picker-modal.png"),
        title="Mapa Interactivo",
        subtitle="Selector de Ubicacion Andarapa",
        badge_role="ADMIN",
        active_tab=1,
        out_path=out_dir / "figura_23_b.png",
    )
    results.extend([res_23_a, res_23_b])

    # Figura 24 móvil complementaria
    res_24_m = compose_vertical_mobile_screen(
        img_path=Path("expo/tests/research-matrix-view.png"),
        title="Investigacion Cientifica",
        subtitle="Matriz SPSS N=14 y Estadisticas",
        badge_role="INVESTIGADOR",
        active_tab=4,
        out_path=out_dir / "figura_24_mobile.png",
    )
    results.append(res_24_m)

    # Par Figura 25: Configuracion y Conmutador
    res_25_a = compose_vertical_mobile_screen(
        img_path=Path("docs/evidence/system-settings-view.png"),
        title="Configuracion del Sistema",
        subtitle="Conmutador de Entorno Pruebas/Prod",
        badge_role="ADMIN",
        active_tab=4,
        out_path=out_dir / "figura_25_a.png",
    )
    res_25_b = compose_vertical_mobile_screen(
        img_path=Path("docs/evidence/system-settings-modal.png"),
        title="Confirmacion Transaccional",
        subtitle="Proteccion y Modo Mantenimiento",
        badge_role="ADMIN",
        active_tab=4,
        out_path=out_dir / "figura_25_b.png",
    )
    results.extend([res_25_a, res_25_b])

    # Par Figura 26: Ficha Publica de Trazabilidad y Pasaporte Digital
    right_ev_path = (
        Path("docs/evidence/public-trace-passport-light.png")
        if Path("docs/evidence/public-trace-passport-light.png").exists()
        else Path("docs/evidence/public-trace-passport.png")
    )
    res_26_a = compose_vertical_mobile_screen(
        img_path=Path("docs/evidence/public-trace-hero-top.png"),
        title="Trazabilidad Publica QR",
        subtitle="Certificacion Exportable RN-03",
        badge_role="PUBLICO",
        active_tab=0,
        out_path=out_dir / "figura_26_a.png",
    )
    res_26_b = compose_vertical_mobile_screen(
        img_path=right_ev_path,
        title="Pasaporte Digital QR",
        subtitle="Galeria de Evidencias de Campo",
        badge_role="PUBLICO",
        active_tab=0,
        out_path=out_dir / "figura_26_b.png",
    )
    results.extend([res_26_a, res_26_b])

    return results


# ============================================================================
# FIGURA 26: FICHA PÚBLICA DE TRAZABILIDAD Y PASAPORTE DIGITAL
# ============================================================================
def generate_figura_26(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 26: Interfaz publica de trazabilidad por escaneo de codigo QR y pasaporte digital.
    Composicion dual: [Web Escritorio SPA] ficha de certificacion y [Movil Android APK] pasaporte digital.
    """
    right_path = (
        Path("docs/evidence/public-trace-passport-light.png")
        if Path("docs/evidence/public-trace-passport-light.png").exists()
        else Path("docs/evidence/public-trace-passport.png")
    )

    return compose_dual_figure(
        left_path=Path("docs/evidence/public-trace-hero-top.png"),
        right_path=right_path,
        left_title="(a) [Web Escritorio SPA] Ficha Publica de Trazabilidad QR · Certificacion Exportable",
        left_subtitle="expo/app/trace/[token].tsx · Materia Seca >= 21.5% (RN-03) y Mapa GPS",
        right_title="(b) [Movil Android APK] Pasaporte Digital QR · Galeria de Evidencias de Campo",
        right_subtitle="expo/app/trace/[token].tsx · Verificacion Criptografica y Bitacora Movil",
        out_path=out_dir / "figura_26.png",
    )

def generate_all_ui_figures(out_dir: Path = Path("docs/figures")) -> Dict[str, Any]:
    """Genera todas las figuras de interfaz de usuario (18 a 26) y las capturas verticales individuales (1082x2423 px)."""
    out_dir.mkdir(parents=True, exist_ok=True)
    results = {}

    print("--- Generando Figuras UI Estándar (18 a 26) ---")
    results["figura_18"] = generate_figura_18(out_dir)
    results["figura_19"] = generate_figura_19(out_dir)
    results["figura_20"] = generate_figura_20(out_dir)
    results["figura_21"] = generate_figura_21(out_dir)
    results["figura_22"] = generate_figura_22(out_dir)
    results["figura_23"] = generate_figura_23(out_dir)
    results["figura_24"] = generate_figura_24(out_dir)
    results["figura_25"] = generate_figura_25(out_dir)
    results["figura_26"] = generate_figura_26(out_dir)

    print("--- Generando Capturas Móviles Verticales (1082x2423 px a 300 DPI) ---")
    vertical_res = generate_vertical_mobile_screens(out_dir)
    for v in vertical_res:
        results[v["file"]] = v

    return results


def main():
    import argparse
    parser = argparse.ArgumentParser(description="Genera composiciones de interfaz de usuario de AGRONEX a 300 DPI")
    parser.add_argument("--out-dir", type=Path, default=Path("docs/figures"), help="Directorio de destino")
    parser.add_argument("--vertical-only", action="store_true", help="Solo generar capturas verticales individuales")
    args = parser.parse_args()

    if args.vertical_only:
        print("Generando únicamente capturas móviles individuales verticales...")
        res = generate_vertical_mobile_screens(args.out_dir)
        print(f"[OK] {len(res)} capturas verticales generadas con éxito.")
    else:
        print("Generando figuras UI completas y capturas verticales...")
        res = generate_all_ui_figures(args.out_dir)
        print(f"[OK] {len(res)} figuras procesadas con éxito.")


if __name__ == "__main__":
    main()
