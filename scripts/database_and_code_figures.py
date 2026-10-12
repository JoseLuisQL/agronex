"""
scripts/database_and_code_figures.py
Generadores programaticos de modelos de base de datos relacional (Figuras 9, 10, 11),
arboles de proyecto VS Code (Figuras 12, 13) y snippets de codigo fuente Monokai
con marco macOS (Figuras 14, 15, 16, 17, 27) a 300 DPI para AGRONEX.

Estandares aplicados:
- Resolucion estricta de 300 DPI y ancho de 6.5 pulgadas (1950 px)
- Paleta semantica institucional:
    Azul Marino: #1F3A5F, Verde Palto Hass: #1F6B43, Azul Acero: #2E6CB5,
    Cosecha/Ambar: #A25700, Purpura: #6B3FA0, Peligro/Sanidad: #B42318,
    Neutros: #232B25, #38433A, #515E53, #F8FAF8, #FAFBFD
- Politica estricta de CERO EMOJIS y CERO EM-DASHES
- Renderizado vectorial limpio sin superposiciones de conectores ni textos
"""

import sys
import numpy as np
from pathlib import Path
from typing import Dict, Any, List, Tuple

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, Rectangle, Circle
from PIL import Image
from pygments.lexers import TypeScriptLexer
from pygments import lex


def assert_clean_text(text: str) -> None:
    """Verifica que el texto no contenga emojis ni em-dashes."""
    if "\u2014" in text:
        raise ValueError(f"Violacion de politica: em-dash encontrado en '{text}'")
    for char in text:
        if ord(char) > 0x1F000:
            raise ValueError(f"Violacion de politica: emoji encontrado ({char}) en '{text}'")


def save_and_verify(fig: plt.Figure, filepath: Path, target_dpi: int = 300) -> Dict[str, Any]:
    """Guarda la figura a 300 DPI y verifica sus propiedades con Pillow."""
    filepath.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(filepath, dpi=target_dpi, format="png")
    plt.close(fig)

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

    if not (1800 <= width <= 2000):
        print(f"ADVERTENCIA: ancho {width}px fuera del rango optimo 1800-2000px en {filepath.name}")

    dpi_x = round(dpi_info[0]) if dpi_info else 0
    if dpi_x < 290:
        raise ValueError(f"DPI menor a 300 ({dpi_x}) en {filepath.name}")

    return {
        "file": filepath.name,
        "size": f"{width}x{height}",
        "dpi": dpi_x,
        "format": fmt,
        "std_rgb": round(std_val, 2),
    }


# ============================================================================
# HELPER DE RENDERIZADO: SNIPPET MONOKAI CON MARCO MACOS
# ============================================================================
def draw_monokai_code_card(
    filepath_title: str,
    badge_text: str,
    code_text: str,
    output_path: Path,
    fig_height: float = 4.2,
) -> Dict[str, Any]:
    """
    Renderiza un snippet de codigo con resaltado Monokai autentico,
    barra de titulo macOS con botones estilo semaforo y canaleta de lineas.
    """
    assert_clean_text(filepath_title)
    assert_clean_text(badge_text)
    assert_clean_text(code_text)

    fig, ax = plt.subplots(figsize=(6.5, fig_height), dpi=300)
    fig.patch.set_facecolor("#FFFFFF")
    ax.set_facecolor("#FFFFFF")
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis("off")

    card_x = 1.0
    card_y = 1.0
    card_w = 98.0
    card_h = 98.0
    radius = 2.2

    # Fondo general Monokai
    outer_card = FancyBboxPatch(
        (card_x, card_y), card_w, card_h,
        boxstyle=f"round,pad=0,rounding_size={radius}",
        facecolor="#272822",
        edgecolor="#3E3D32",
        linewidth=1.2,
    )
    ax.add_patch(outer_card)

    # Barra superior de ventana macOS
    title_bar_h = 7.5
    title_bar_y = card_y + card_h - title_bar_h
    title_bar = FancyBboxPatch(
        (card_x, title_bar_y), card_w, title_bar_h,
        boxstyle=f"round,pad=0,rounding_size={radius}",
        facecolor="#1E1F1C",
        edgecolor="#3E3D32",
        linewidth=1.2,
    )
    ax.add_patch(title_bar)
    ax.add_patch(Rectangle((card_x, title_bar_y), card_w, title_bar_h / 2, facecolor="#1E1F1C", edgecolor="none"))
    ax.plot([card_x, card_x + card_w], [title_bar_y, title_bar_y], color="#3E3D32", lw=1.0)

    # Botones estilo semaforo macOS
    dot_y = title_bar_y + title_bar_h / 2
    ax.add_patch(Circle((card_x + 3.0, dot_y), 1.1, facecolor="#FF5F56", edgecolor="#E0443E", lw=0.5))
    ax.add_patch(Circle((card_x + 6.2, dot_y), 1.1, facecolor="#FFBD2E", edgecolor="#DEA123", lw=0.5))
    ax.add_patch(Circle((card_x + 9.4, dot_y), 1.1, facecolor="#27C93F", edgecolor="#1AAB29", lw=0.5))

    # Titulo de archivo centrado
    ax.text(
        card_x + card_w / 2, dot_y,
        filepath_title,
        ha="center", va="center",
        fontfamily="Consolas", fontsize=7.0, fontweight="bold",
        color="#CCCCCC"
    )

    # Insignia del lenguaje a la derecha
    ax.text(
        card_x + card_w - 3.0, dot_y,
        badge_text,
        ha="right", va="center",
        fontfamily="Consolas", fontsize=6.5,
        color="#66D9EF"
    )

    # Canaleta para numeros de linea
    gutter_w = 6.8
    gutter_x = card_x
    code_area_y = card_y
    code_area_h = title_bar_y - card_y
    ax.add_patch(Rectangle((gutter_x, code_area_y), gutter_w, code_area_h, facecolor="#1E1F1C", edgecolor="none"))
    ax.plot([gutter_x + gutter_w, gutter_x + gutter_w], [code_area_y, title_bar_y], color="#3E3D32", lw=1.0)

    lines = code_text.strip().splitlines()
    n_lines = len(lines)
    line_h = (code_area_h - 4.0) / max(n_lines, 1)
    start_y = title_bar_y - 2.8

    lexer = TypeScriptLexer()

    custom_colors = {
        "Token.Keyword": "#F92672",
        "Token.Keyword.Declaration": "#F92672",
        "Token.Keyword.Reserved": "#F92672",
        "Token.Keyword.Type": "#66D9EF",
        "Token.Keyword.Constant": "#AE81FF",
        "Token.Name.Function": "#A6E22E",
        "Token.Name.Class": "#66D9EF",
        "Token.Name.Decorator": "#A6E22E",
        "Token.Name.Builtin": "#66D9EF",
        "Token.Name.Other": "#F8F8F2",
        "Token.Literal.String": "#E6DB74",
        "Token.Literal.String.Single": "#E6DB74",
        "Token.Literal.String.Double": "#E6DB74",
        "Token.Literal.Number": "#AE81FF",
        "Token.Literal.Number.Integer": "#AE81FF",
        "Token.Literal.Number.Float": "#AE81FF",
        "Token.Operator": "#F92672",
        "Token.Punctuation": "#F8F8F2",
        "Token.Comment": "#75715E",
        "Token.Comment.Single": "#75715E",
        "Token.Comment.Multiline": "#75715E",
    }

    font_size = 7.0 if n_lines <= 20 else 6.1
    char_w_data = 1.05 if n_lines <= 20 else 0.94

    for idx, line in enumerate(lines):
        curr_y = start_y - idx * line_h
        line_num = idx + 1

        ax.text(
            gutter_x + gutter_w - 1.6, curr_y,
            str(line_num),
            ha="right", va="center",
            fontfamily="Consolas", fontsize=font_size - 0.6,
            color="#75715E"
        )

        tokens = list(lex(line + "\n", lexer))
        curr_x = gutter_x + gutter_w + 2.0

        for ttype, val in tokens:
            if val == "\n":
                continue
            col = "#F8F8F2"
            key = str(ttype)
            for prefix, c in custom_colors.items():
                if key.startswith(prefix):
                    col = c
                    break

            is_italic = "Comment" in key
            is_bold = "Function" in key or "Class" in key

            ax.text(
                curr_x, curr_y,
                val,
                ha="left", va="center",
                fontfamily="Consolas", fontsize=font_size,
                fontstyle="italic" if is_italic else "normal",
                fontweight="bold" if is_bold else "normal",
                color=col
            )
            curr_x += len(val) * char_w_data

    return save_and_verify(fig, output_path)


# ============================================================================
# HELPER DE RENDERIZADO: ARBOL DE PROYECTO VS CODE OSCURO
# ============================================================================
def draw_vscode_tree_card(
    window_title: str,
    explorer_title: str,
    items: List[Tuple[int, bool, str, str, str, str]],
    output_path: Path,
    fig_height: float = 5.8,
) -> Dict[str, Any]:
    """
    Renderiza un explorador de directorios en tema oscuro de VS Code
    con marco macOS, insignias de tipo de archivo y notas descriptivas.
    """
    assert_clean_text(window_title)
    assert_clean_text(explorer_title)
    for depth, is_dir, name, badge, col, desc in items:
        assert_clean_text(name)
        assert_clean_text(badge)
        assert_clean_text(desc)

    fig, ax = plt.subplots(figsize=(6.5, fig_height), dpi=300)
    fig.patch.set_facecolor("#FFFFFF")
    ax.set_facecolor("#FFFFFF")
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis("off")

    card_x, card_y, card_w, card_h = 1.0, 1.0, 98.0, 98.0
    radius = 2.0
    outer = FancyBboxPatch(
        (card_x, card_y), card_w, card_h,
        boxstyle=f"round,pad=0,rounding_size={radius}",
        facecolor="#1E1E1E",
        edgecolor="#333333",
        linewidth=1.2,
    )
    ax.add_patch(outer)

    # Barra superior de ventana
    tb_h = 5.5
    tb_y = card_y + card_h - tb_h
    tb = FancyBboxPatch(
        (card_x, tb_y), card_w, tb_h,
        boxstyle=f"round,pad=0,rounding_size={radius}",
        facecolor="#2D2D2D",
        edgecolor="#333333",
        linewidth=1.2,
    )
    ax.add_patch(tb)
    ax.add_patch(Rectangle((card_x, tb_y), card_w, tb_h / 2, facecolor="#2D2D2D", edgecolor="none"))
    ax.plot([card_x, card_x + card_w], [tb_y, tb_y], color="#333333", lw=1.0)

    dot_y = tb_y + tb_h / 2
    ax.add_patch(Circle((card_x + 2.5, dot_y), 0.9, facecolor="#FF5F56", edgecolor="#E0443E", lw=0.4))
    ax.add_patch(Circle((card_x + 5.0, dot_y), 0.9, facecolor="#FFBD2E", edgecolor="#DEA123", lw=0.4))
    ax.add_patch(Circle((card_x + 7.5, dot_y), 0.9, facecolor="#27C93F", edgecolor="#1AAB29", lw=0.4))

    ax.text(
        card_x + card_w / 2, dot_y,
        window_title,
        ha="center", va="center",
        fontfamily="Consolas", fontsize=7.2, fontweight="bold",
        color="#CCCCCC"
    )

    # Sub-barra de explorador
    eh_h = 4.0
    eh_y = tb_y - eh_h
    ax.add_patch(Rectangle((card_x, eh_y), card_w, eh_h, facecolor="#252526", edgecolor="none"))
    ax.plot([card_x, card_x + card_w], [eh_y, eh_y], color="#333333", lw=0.8)
    ax.text(
        card_x + 3.0, eh_y + eh_h / 2,
        explorer_title,
        ha="left", va="center",
        fontfamily="Consolas", fontsize=6.2, fontweight="bold",
        color="#969696"
    )

    start_y = eh_y - 2.5
    row_h = (eh_y - 3.0) / len(items)

    for i, (depth, is_folder, name, badge, badge_color, desc) in enumerate(items):
        y = start_y - i * row_h
        indent = depth * 3.2
        x = card_x + 3.0 + indent

        if is_folder:
            glyph = "> "
            name_color = "#E8AB53" if depth == 0 else "#E0E0E0"
            weight = "bold"
        else:
            glyph = "  "
            name_color = "#CCCCCC"
            weight = "normal"

        ax.text(
            x, y, glyph + name,
            ha="left", va="center",
            fontfamily="Consolas", fontsize=6.3, fontweight=weight,
            color=name_color
        )

        if badge:
            badge_x = x + len(glyph + name) * 0.94 + 1.2
            ax.text(
                badge_x, y, badge,
                ha="left", va="center",
                fontfamily="Consolas", fontsize=5.6, fontweight="bold",
                color=badge_color
            )

        if desc:
            ax.text(
                card_x + card_w - 3.0, y,
                desc,
                ha="right", va="center",
                fontfamily="Consolas", fontsize=5.8,
                color="#858585"
            )

    return save_and_verify(fig, output_path)


# ============================================================================
# FIGURA 09: MODELO CONCEPTUAL ENTIDAD-RELACION (ER)
# ============================================================================
def generate_figura_09(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 9: Modelo conceptual entidad-relacion (ER) del sistema AGRONEX.
    Ilustra entidades del dominio agronomico, cuaderno de campo y trazabilidad.
    """
    fig, ax = plt.subplots(figsize=(6.5, 4.8), dpi=300)
    fig.patch.set_facecolor("#FFFFFF")
    ax.set_facecolor("#FFFFFF")
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 5.0)
    ax.axis("off")

    outer = FancyBboxPatch(
        (0.12, 0.12), 9.76, 4.76,
        boxstyle="round,pad=0.04,rounding_size=0.10",
        facecolor="#FAFBFD",
        edgecolor="#C9DED2",
        linewidth=1.3,
    )
    ax.add_patch(outer)

    t_title = "MODELO CONCEPTUAL ENTIDAD-RELACION (ER) - SISTEMA AGRONEX"
    t_sub = "Entidades del dominio agronomico, cuaderno de campo, trazabilidad QR y actores en Andarapa"
    assert_clean_text(t_title)
    assert_clean_text(t_sub)

    ax.text(5.0, 4.72, t_title, ha="center", va="center", fontsize=8.6, fontweight="bold", color="#1F3A5F")
    ax.text(5.0, 4.52, t_sub, ha="center", va="center", fontsize=6.8, style="italic", color="#38433A")

    def draw_entity(x, y, w, h, name, attrs, hdr_bg="#1F3A5F", border="#2E6CB5"):
        box = FancyBboxPatch(
            (x, y), w, h,
            boxstyle="round,pad=0.02,rounding_size=0.06",
            facecolor="#FFFFFF",
            edgecolor=border,
            linewidth=1.0,
        )
        ax.add_patch(box)
        hh = h * 0.28
        hy = y + h - hh
        hdr = FancyBboxPatch(
            (x, hy), w, hh,
            boxstyle="round,pad=0.02,rounding_size=0.06",
            facecolor=hdr_bg,
            edgecolor=border,
            linewidth=1.0,
        )
        ax.add_patch(hdr)
        ax.add_patch(Rectangle((x, hy), w, hh * 0.4, facecolor=hdr_bg, edgecolor="none"))
        ax.text(x + w / 2, hy + hh / 2, name, ha="center", va="center",
                fontsize=6.8, fontweight="bold", color="#FFFFFF")

        n_attrs = len(attrs)
        line_h = (h - hh - 0.08) / max(n_attrs, 1)
        for i, attr in enumerate(attrs):
            ay = hy - 0.06 - i * line_h - line_h / 2
            is_pk = "(id)" in attr or "id (" in attr
            is_rn = "(RN" in attr
            txt_col = "#A25700" if is_pk else ("#1F6B43" if is_rn else "#232B25")
            weight = "bold" if is_pk or is_rn else "normal"
            ax.text(x + 0.10, ay, "- " + attr, ha="left", va="center",
                    fontsize=5.2, fontweight=weight, color=txt_col)

    # Entidades
    draw_entity(0.35, 3.25, 2.00, 1.05, "USUARIO", [
        "id (Identificador UUID)",
        "dni (8 digitos numericos)",
        "nombre / telefono",
        "rol (admin | productor)",
        "estado_activo (Booleano)",
    ])

    draw_entity(0.35, 1.75, 2.00, 1.15, "AUDITORIA_SISTEMA", [
        "id (Identificador)",
        "accion_ejecutada",
        "modo_previo / nuevo",
        "ejecutado_por (DNI)",
        "motivo_cambio",
        "fecha_registro (Timestamp)",
    ])

    draw_entity(2.65, 3.25, 2.05, 1.05, "PRODUCTOR", [
        "id (Identificador UUID)",
        "usuario_id (Perfil)",
        "comunidad (Huancas/Chuspi)",
        "sector (Andarapa)",
        "total_parcelas (Entero)",
    ], hdr_bg="#1F6B43", border="#2E7D32")

    draw_entity(2.65, 1.75, 2.05, 1.15, "PARCELA", [
        "id (Identificador UUID)",
        "productor_id (Propietario)",
        "nombre_predio",
        "latitud / longitud (GPS)",
        "altitud_msnm (RN-04: 2000-3800)",
        "area_total_m2 / tipo_riego",
    ], hdr_bg="#1F6B43", border="#2E7D32")

    draw_entity(2.65, 0.25, 2.05, 1.15, "LOTE", [
        "id (Identificador UUID)",
        "parcela_id / productor_id",
        "codigo_lote (RN-01: Inmutable)",
        "variedad (Hass) / portainjerto",
        "conteo_arboles / ano_plantado",
        "token_qr (RN-01: UUID v4)",
        "estado_lote (RN-05: Logico)",
    ], hdr_bg="#1F6B43", border="#2E7D32")

    draw_entity(5.00, 3.25, 2.10, 1.05, "EVALUACION_CIENTIFICA", [
        "id (Identificador UUID)",
        "productor_id (Muestra N=14)",
        "instrumento_tipo (Tesis)",
        "fase (PRETEST | POSTEST)",
        "puntaje_total (SPSS)",
    ], hdr_bg="#6B3FA0", border="#7B1FA2")

    draw_entity(5.00, 1.75, 2.10, 1.15, "ACTIVIDAD", [
        "id (Identificador UUID)",
        "lote_id / productor_id",
        "tipo_labor (7 Labores Hass)",
        "fecha_labor (RN-02: No futura)",
        "datos_especificos (JSON)",
        "materia_seca_pct (RN-03: >=21.5%)",
        "estado_auditoria (Booleano)",
    ], hdr_bg="#A25700", border="#E65100")

    draw_entity(5.00, 0.25, 2.10, 1.15, "FEEDBACK_CONSUMIDOR", [
        "id (Identificador UUID)",
        "lote_id (Vinculacion)",
        "token_qr_escaneado",
        "mensaje_consumidor",
        "fecha_recepcion",
    ], hdr_bg="#2E6CB5", border="#1976D2")

    draw_entity(7.40, 3.25, 2.15, 1.05, "APPLIED_ACTIONS", [
        "id (UUID accion mutacion)",
        "usuario_id (Operador)",
        "tipo_accion (ClientAction)",
        "fecha_aplicacion",
        "deduplicacion (Offline-First)",
    ], hdr_bg="#38433A", border="#607D8B")

    draw_entity(7.40, 1.75, 2.15, 1.15, "EVIDENCIA", [
        "id (Identificador UUID)",
        "actividad_id (Labor vinculada)",
        "lote_id (Trazabilidad QR)",
        "url_remota (Limpia no data:)",
        "estado_subida (PENDING/OK)",
        "descripcion_foto / fecha",
    ], hdr_bg="#00796B", border="#004D40")

    # Conectores y cardinalidades
    def draw_rel(x1, y1, x2, y2, card_1="1", card_2="N", label=""):
        ax.plot([x1, x2], [y1, y2], color="#2E6CB5", lw=1.2, zorder=2)
        mx, my = (x1 + x2) / 2, (y1 + y2) / 2
        if label:
            ax.text(mx, my + 0.08, label, ha="center", va="center",
                    fontsize=5.0, color="#1F3A5F", fontweight="bold",
                    bbox=dict(boxstyle="square,pad=0.1", fc="#FFFFFF", ec="none"))
        ax.text(x1 + (0.12 if x2 > x1 else (-0.12 if x2 < x1 else 0)),
                y1 + (0.10 if y2 > y1 else (-0.10 if y2 < y1 else 0)),
                card_1, fontsize=5.8, fontweight="bold", color="#A25700", ha="center", va="center")
        ax.text(x2 - (0.12 if x2 > x1 else (-0.12 if x2 < x1 else 0)),
                y2 - (0.10 if y2 > y1 else (-0.10 if y2 < y1 else 0)),
                card_2, fontsize=5.8, fontweight="bold", color="#A25700", ha="center", va="center")

    draw_rel(2.35, 3.75, 2.65, 3.75, "1", "1", "perfil")
    draw_rel(4.70, 3.75, 5.00, 3.75, "1", "N", "evalua")
    draw_rel(1.35, 3.25, 1.35, 2.90, "1", "N", "audita")
    draw_rel(3.68, 3.25, 3.68, 2.90, "1", "N", "posee")
    draw_rel(3.68, 1.75, 3.68, 1.40, "1", "N", "subdivide")
    draw_rel(7.10, 2.32, 7.40, 2.32, "1", "N", "documenta")
    draw_rel(4.70, 0.82, 5.00, 0.82, "1", "N", "recibe QR")

    # Lote -> Actividad
    ax.plot([4.70, 4.85, 4.85, 5.00], [1.10, 1.10, 2.10, 2.10], color="#2E6CB5", lw=1.2, zorder=2)
    ax.text(4.78, 1.18, "1", fontsize=5.8, fontweight="bold", color="#A25700")
    ax.text(4.90, 2.18, "N", fontsize=5.8, fontweight="bold", color="#A25700")
    ax.text(4.85, 1.60, "registra", ha="center", va="center", fontsize=5.0, color="#1F3A5F", fontweight="bold",
            bbox=dict(boxstyle="square,pad=0.1", fc="#FFFFFF", ec="none"))

    # Usuario -> Applied Actions
    ax.annotate(
        "", xy=(7.40, 3.75), xytext=(2.35, 4.10),
        arrowprops=dict(arrowstyle="->", color="#38433A", lw=1.1, connectionstyle="arc3,rad=-0.15")
    )
    ax.text(4.85, 4.35, "sincroniza (1:N)", ha="center", va="center", fontsize=5.0, color="#38433A", fontweight="bold",
            bbox=dict(boxstyle="square,pad=0.1", fc="#FFFFFF", ec="none"))

    ax.text(0.35, 0.12, "Leyenda:  [1:1] Uno a Uno  |  [1:N] Uno a Muchos  |  (RN-0X) Reglas Agronomicas Hass  |  Claves primarias en marron",
            ha="left", va="center", fontsize=5.4, color="#515E53")

    return save_and_verify(fig, out_dir / "figura_09.png")


# ============================================================================
# FIGURA 10: MODELO LOGICO RELACIONAL EN 3FN
# ============================================================================
def generate_figura_10(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 10: Modelo logico relacional en Tercera Forma Normal (3FN) para AGRONEX.
    Ilustra tablas normalizadas, tipos de datos logicos y llaves primarias/foraneas.
    """
    fig, ax = plt.subplots(figsize=(6.5, 5.2), dpi=300)
    fig.patch.set_facecolor("#FFFFFF")
    ax.set_facecolor("#FFFFFF")
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 5.5)
    ax.axis("off")

    outer = FancyBboxPatch(
        (0.12, 0.12), 9.76, 5.26,
        boxstyle="round,pad=0.04,rounding_size=0.10",
        facecolor="#FAFBFD",
        edgecolor="#C9DED2",
        linewidth=1.3,
    )
    ax.add_patch(outer)

    t_title = "MODELO LOGICO RELACIONAL EN TERCERA FORMA NORMAL (3FN) - AGRONEX"
    t_sub = "Tablas normalizadas, claves primarias/foraneas e integridad referencial del nucleo agronomico"
    assert_clean_text(t_title)
    assert_clean_text(t_sub)

    ax.text(5.0, 5.22, t_title, ha="center", va="center", fontsize=8.6, fontweight="bold", color="#1F3A5F")
    ax.text(5.0, 5.04, t_sub, ha="center", va="center", fontsize=6.8, style="italic", color="#38433A")

    def draw_logical_table(x, y, w, h, table_name, rows, header_bg="#1F3A5F", border_col="#2E6CB5"):
        box = FancyBboxPatch(
            (x, y), w, h,
            boxstyle="round,pad=0.01,rounding_size=0.04",
            facecolor="#FFFFFF",
            edgecolor=border_col,
            linewidth=1.0,
        )
        ax.add_patch(box)

        hh = 0.24
        hy = y + h - hh
        hdr = FancyBboxPatch(
            (x, hy), w, hh,
            boxstyle="round,pad=0.01,rounding_size=0.04",
            facecolor=header_bg,
            edgecolor=border_col,
            linewidth=1.0,
        )
        ax.add_patch(hdr)
        ax.add_patch(Rectangle((x, hy), w, hh * 0.4, facecolor=header_bg, edgecolor="none"))

        ax.text(x + 0.10, hy + hh / 2, table_name + " [3FN]", ha="left", va="center",
                fontsize=5.6, fontweight="bold", color="#FFFFFF")

        n_rows = len(rows)
        avail_h = h - hh - 0.04
        row_h = avail_h / max(n_rows, 1)

        for i, (key_type, col_name, data_type) in enumerate(rows):
            ry = hy - 0.02 - (i + 1) * row_h + row_h / 2
            bg_alt = "#F8FAFC" if i % 2 == 1 else "#FFFFFF"
            ax.add_patch(Rectangle((x + 0.02, hy - 0.02 - (i + 1) * row_h), w - 0.04, row_h,
                                   facecolor=bg_alt, edgecolor="none"))

            if key_type == "PK":
                ax.add_patch(FancyBboxPatch((x + 0.06, ry - 0.055), 0.26, 0.11,
                                            boxstyle="round,pad=0.01,rounding_size=0.02",
                                            facecolor="#D97706", edgecolor="none"))
                ax.text(x + 0.19, ry, "PK", ha="center", va="center",
                        fontsize=4.0, fontweight="bold", color="#FFFFFF")
            elif key_type == "FK":
                ax.add_patch(FancyBboxPatch((x + 0.06, ry - 0.055), 0.26, 0.11,
                                            boxstyle="round,pad=0.01,rounding_size=0.02",
                                            facecolor="#2563EB", edgecolor="none"))
                ax.text(x + 0.19, ry, "FK", ha="center", va="center",
                        fontsize=4.0, fontweight="bold", color="#FFFFFF")
            elif "PK" in key_type and "FK" in key_type:
                ax.add_patch(FancyBboxPatch((x + 0.04, ry - 0.055), 0.32, 0.11,
                                            boxstyle="round,pad=0.01,rounding_size=0.02",
                                            facecolor="#7C3AED", edgecolor="none"))
                ax.text(x + 0.20, ry, "PK,FK", ha="center", va="center",
                        fontsize=3.6, fontweight="bold", color="#FFFFFF")

            is_bold = bool(key_type)
            ax.text(x + 0.40, ry, col_name, ha="left", va="center",
                    fontsize=4.7, fontweight="bold" if is_bold else "normal", color="#232B25")
            ax.text(x + w - 0.06, ry, data_type, ha="right", va="center",
                    fontsize=4.4, color="#515E53", fontfamily="Consolas")

    # Columna 1 (Izquierda)
    draw_logical_table(0.35, 3.80, 2.85, 1.05, "users", [
        ("PK", "id", "UUID"),
        ("", "dni", "Texto(8) [UNQ]"),
        ("", "password_hash", "Texto(255)"),
        ("", "name / phone", "Texto(128 / 15)"),
        ("", "role", "Texto(16) [admin/prod]"),
        ("", "is_active", "Booleano"),
        ("", "created_at", "FechaHora"),
    ])

    draw_logical_table(0.35, 2.50, 2.85, 0.95, "producers", [
        ("PK", "id", "UUID"),
        ("FK", "user_id", "UUID -> users"),
        ("", "community", "Texto(64)"),
        ("", "sector", "Texto(64)"),
        ("", "status", "Texto(16) [ACTIVO]"),
        ("", "created_at", "FechaHora"),
    ], header_bg="#1F6B43", border_col="#2E7D32")

    draw_logical_table(0.35, 0.95, 2.85, 1.25, "parcels", [
        ("PK", "id", "UUID"),
        ("FK", "producer_id", "UUID -> producers"),
        ("", "name", "Texto(64)"),
        ("", "latitude / longitude", "Decimal(10,7) [GPS]"),
        ("", "altitude_msnm", "Entero (RN-04)"),
        ("", "total_area_m2", "Decimal(12,2)"),
        ("", "irrigation_type", "Texto(32) [GOTEO]"),
        ("", "status / created_at", "Texto / FechaHora"),
    ], header_bg="#1F6B43", border_col="#2E7D32")

    draw_logical_table(0.35, 0.20, 2.85, 0.60, "system_settings", [
        ("PK", "id", "Texto(32)"),
        ("", "maintenance_mode", "Booleano [HTTP 503]"),
        ("", "updated_at", "FechaHora"),
    ], header_bg="#38433A", border_col="#607D8B")

    # Columna 2 (Centro)
    draw_logical_table(3.55, 3.70, 2.90, 1.15, "lots", [
        ("PK", "id", "UUID"),
        ("FK", "parcel_id", "UUID -> parcels"),
        ("FK", "producer_id", "UUID -> producers"),
        ("", "code", "Texto(32) [RN-01]"),
        ("", "variety / rootstock", "Texto(16/32) [HASS]"),
        ("", "tree_count / year", "Entero / Entero"),
        ("", "area_m2", "Decimal(12,2)"),
        ("", "qr_token", "UUID [RN-01 QR]"),
        ("", "status", "Texto(16) [RN-05]"),
    ], header_bg="#1F6B43", border_col="#2E7D32")

    draw_logical_table(3.55, 1.90, 2.90, 1.45, "activities", [
        ("PK", "id", "UUID"),
        ("FK", "lot_id", "UUID -> lots"),
        ("FK", "producer_id", "UUID -> producers"),
        ("", "type", "Texto(32) [7 Labores]"),
        ("", "date", "Fecha [RN-02 NoFutura]"),
        ("", "specific_data", "JSON [RN-03 >=21.5%]"),
        ("", "is_audited", "Booleano"),
        ("FK", "audited_by", "UUID -> users"),
        ("", "created_at", "FechaHora"),
    ], header_bg="#A25700", border_col="#E65100")

    draw_logical_table(3.55, 0.65, 2.90, 0.95, "consumer_feedback", [
        ("PK", "id", "UUID"),
        ("FK", "lot_id", "UUID -> lots"),
        ("", "qr_token", "UUID"),
        ("", "message", "Texto"),
        ("", "created_at", "FechaHora"),
    ], header_bg="#2E6CB5", border_col="#1976D2")

    # Columna 3 (Derecha)
    draw_logical_table(6.75, 3.65, 2.90, 1.20, "evidences", [
        ("PK", "id", "UUID"),
        ("FK", "activity_id", "UUID -> activities"),
        ("FK", "lot_id", "UUID -> lots"),
        ("", "remote_url", "Texto [Limpia]"),
        ("", "upload_status", "Texto(16) [OK]"),
        ("", "caption", "Texto"),
        ("", "audit_status", "Texto(16) [APROBADO]"),
        ("FK", "audited_by", "UUID -> users"),
    ], header_bg="#00796B", border_col="#004D40")

    draw_logical_table(6.75, 2.30, 2.90, 0.95, "applied_actions", [
        ("PK", "id", "UUID (Mutacion)"),
        ("FK", "user_id", "UUID -> users"),
        ("", "action_type", "Texto(64)"),
        ("", "applied_at", "FechaHora"),
    ], header_bg="#38433A", border_col="#607D8B")

    draw_logical_table(6.75, 1.05, 2.90, 1.00, "research_assessments", [
        ("PK", "id", "UUID"),
        ("FK", "producer_id", "UUID -> producers"),
        ("", "instrument_type", "Texto(32)"),
        ("", "phase", "Texto(16) [PRE/POST]"),
        ("", "total_score", "Decimal(6,2)"),
        ("FK", "evaluated_by", "UUID -> users"),
    ], header_bg="#6B3FA0", border_col="#7B1FA2")

    draw_logical_table(6.75, 0.20, 2.90, 0.60, "system_audit_logs", [
        ("PK", "id", "Texto(64)"),
        ("", "action / executed_by", "Texto(64 / 128)"),
        ("", "created_at", "FechaHora"),
    ], header_bg="#38433A", border_col="#607D8B")

    # Lineas de integridad relacional (FK)
    ax.annotate("", xy=(1.75, 3.45), xytext=(1.75, 3.80),
                arrowprops=dict(arrowstyle="->", color="#2563EB", lw=1.1))
    ax.annotate("", xy=(1.75, 2.20), xytext=(1.75, 2.50),
                arrowprops=dict(arrowstyle="->", color="#2563EB", lw=1.1))

    # Parcela -> Lote
    ax.plot([3.20, 3.38, 3.38, 3.55], [1.60, 1.60, 4.20, 4.20], color="#2563EB", lw=1.0)
    ax.annotate("", xy=(3.55, 4.20), xytext=(3.40, 4.20),
                arrowprops=dict(arrowstyle="->", color="#2563EB", lw=1.0))

    # Lote -> Actividad
    ax.annotate("", xy=(5.00, 3.35), xytext=(5.00, 3.70),
                arrowprops=dict(arrowstyle="->", color="#2563EB", lw=1.1))

    # Actividad -> Evidencias
    ax.plot([6.45, 6.60, 6.60, 6.75], [2.60, 2.60, 4.25, 4.25], color="#2563EB", lw=1.0)
    ax.annotate("", xy=(6.75, 4.25), xytext=(6.60, 4.25),
                arrowprops=dict(arrowstyle="->", color="#2563EB", lw=1.0))

    # Lote -> Feedback
    ax.annotate("", xy=(5.00, 1.60), xytext=(5.00, 1.90),
                arrowprops=dict(arrowstyle="->", color="#2563EB", lw=1.1))

    # Productor -> Evaluacion
    ax.plot([3.20, 3.38, 3.38, 6.75], [2.90, 2.90, 0.85, 0.85], color="#7B1FA2", lw=0.9, ls="--")
    ax.annotate("", xy=(6.75, 1.55), xytext=(6.60, 1.55),
                arrowprops=dict(arrowstyle="->", color="#7B1FA2", lw=0.9))

    return save_and_verify(fig, out_dir / "figura_10.png")


# ============================================================================
# FIGURA 11: MODELO FISICO EN POSTGRESQL 17
# ============================================================================
def generate_figura_11(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 11: Modelo fisico de base de datos implementado en PostgreSQL 17.
    Detalla tipos nativos UUID, JSONB, constraints CHECK e indices B-Tree.
    """
    fig, ax = plt.subplots(figsize=(6.5, 5.3), dpi=300)
    fig.patch.set_facecolor("#FFFFFF")
    ax.set_facecolor("#FFFFFF")
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 5.5)
    ax.axis("off")

    outer = FancyBboxPatch(
        (0.12, 0.12), 9.76, 5.26,
        boxstyle="round,pad=0.04,rounding_size=0.10",
        facecolor="#FAFBFD",
        edgecolor="#C9DED2",
        linewidth=1.3,
    )
    ax.add_patch(outer)

    t_title = "MODELO FISICO DE BASE DE DATOS EN POSTGRESQL 17 - AGRONEX"
    t_sub = "Tipos nativos UUID/JSONB, constraints CHECK de negocio agronomico e indices B-Tree"
    assert_clean_text(t_title)
    assert_clean_text(t_sub)

    ax.text(5.0, 5.24, t_title, ha="center", va="center", fontsize=8.6, fontweight="bold", color="#1F3A5F")
    ax.text(5.0, 5.06, t_sub, ha="center", va="center", fontsize=6.8, style="italic", color="#38433A")

    def draw_phys_table(x, y, w, h, table_name, rows, header_bg="#0F2942", border_col="#2E6CB5"):
        box = FancyBboxPatch(
            (x, y), w, h,
            boxstyle="round,pad=0.01,rounding_size=0.04",
            facecolor="#FFFFFF",
            edgecolor=border_col,
            linewidth=1.0,
        )
        ax.add_patch(box)

        hh = 0.24
        hy = y + h - hh
        hdr = FancyBboxPatch(
            (x, hy), w, hh,
            boxstyle="round,pad=0.01,rounding_size=0.04",
            facecolor=header_bg,
            edgecolor=border_col,
            linewidth=1.0,
        )
        ax.add_patch(hdr)
        ax.add_patch(Rectangle((x, hy), w, hh * 0.4, facecolor=header_bg, edgecolor="none"))

        ax.text(x + 0.10, hy + hh / 2, table_name + " [PostgreSQL 17]", ha="left", va="center",
                fontsize=5.6, fontweight="bold", color="#FFFFFF")

        n_rows = len(rows)
        avail_h = h - hh - 0.04
        row_h = avail_h / max(n_rows, 1)

        for i, (badge_txt, col_name, sql_type) in enumerate(rows):
            ry = hy - 0.02 - (i + 1) * row_h + row_h / 2
            bg_alt = "#F8FAFC" if i % 2 == 1 else "#FFFFFF"
            ax.add_patch(Rectangle((x + 0.02, hy - 0.02 - (i + 1) * row_h), w - 0.04, row_h,
                                   facecolor=bg_alt, edgecolor="none"))

            if badge_txt == "PK":
                badge_fc = "#D97706"
            elif badge_txt == "FK":
                badge_fc = "#2563EB"
            elif "PK" in badge_txt:
                badge_fc = "#7C3AED"
            elif badge_txt == "UQ":
                badge_fc = "#16A34A"
            else:
                badge_fc = "#64748B"

            if badge_txt:
                bw = 0.28 if len(badge_txt) > 2 else 0.24
                ax.add_patch(FancyBboxPatch((x + 0.05, ry - 0.05), bw, 0.10,
                                            boxstyle="round,pad=0.01,rounding_size=0.02",
                                            facecolor=badge_fc, edgecolor="none"))
                ax.text(x + 0.05 + bw / 2, ry, badge_txt, ha="center", va="center",
                        fontsize=3.8, fontweight="bold", color="#FFFFFF")

            ax.text(x + 0.38, ry, col_name, ha="left", va="center",
                    fontsize=4.6, fontweight="bold" if badge_txt else "normal", color="#232B25")
            ax.text(x + w - 0.06, ry, sql_type, ha="right", va="center",
                    fontsize=4.2, color="#334155", fontfamily="Consolas")

    # Columna 1
    draw_phys_table(0.35, 3.80, 2.85, 1.05, "users", [
        ("PK", "id", "UUID DEFAULT uuid_gen_v4()"),
        ("UQ", "dni", "VARCHAR(8) UNIQUE NOT NULL"),
        ("", "password_hash", "VARCHAR(255) NOT NULL"),
        ("", "role", "VARCHAR(16) CHECK (...)"),
        ("", "is_active", "BOOLEAN DEFAULT TRUE"),
        ("", "created_at", "TIMESTAMPTZ DEFAULT NOW()"),
    ])

    draw_phys_table(0.35, 2.50, 2.85, 0.95, "producers", [
        ("PK", "id", "UUID PRIMARY KEY"),
        ("FK", "user_id", "UUID UNIQUE REFERENCES users"),
        ("", "community", "VARCHAR(64) NOT NULL"),
        ("", "sector", "VARCHAR(64) NOT NULL"),
        ("", "status", "VARCHAR(16) DEFAULT 'ACTIVO'"),
        ("", "created_at", "TIMESTAMPTZ DEFAULT NOW()"),
    ], header_bg="#0C3B24", border_col="#16A34A")

    draw_phys_table(0.35, 1.15, 2.85, 1.10, "parcels", [
        ("PK", "id", "UUID PRIMARY KEY"),
        ("FK", "producer_id", "UUID REFERENCES producers"),
        ("", "latitude/long", "NUMERIC(10, 7) NOT NULL"),
        ("", "altitude_msnm", "INTEGER CHECK (2000..3800)"),
        ("", "total_area_m2", "NUMERIC(12, 2) NOT NULL"),
        ("", "irrigation_type", "VARCHAR(32) NOT NULL"),
    ], header_bg="#0C3B24", border_col="#16A34A")

    # Columna 2
    draw_phys_table(3.55, 3.75, 2.90, 1.10, "lots", [
        ("PK", "id", "UUID PRIMARY KEY"),
        ("FK", "parcel_id", "UUID REFERENCES parcels"),
        ("UQ", "code", "VARCHAR(32) UNIQUE (RN-01)"),
        ("", "tree_count", "INTEGER CHECK (tree_count > 0)"),
        ("UQ", "qr_token", "UUID UNIQUE DEFAULT uuid_v4()"),
        ("", "status", "VARCHAR(16) DEFAULT 'ACTIVO'"),
        ("", "created_at", "TIMESTAMPTZ DEFAULT NOW()"),
    ], header_bg="#0C3B24", border_col="#16A34A")

    draw_phys_table(3.55, 2.30, 2.90, 1.25, "activities", [
        ("PK", "id", "UUID PRIMARY KEY"),
        ("FK", "lot_id", "UUID REFERENCES lots"),
        ("", "type", "VARCHAR(32) NOT NULL"),
        ("", "date", "DATE NOT NULL (RN-02)"),
        ("", "specific_data", "JSONB NOT NULL (RN-03)"),
        ("", "is_audited", "BOOLEAN DEFAULT FALSE"),
        ("FK", "audited_by", "UUID REFERENCES users(id)"),
        ("", "deleted_at", "TIMESTAMPTZ (RN-05 Logico)"),
    ], header_bg="#7C2D12", border_col="#EA580C")

    draw_phys_table(3.55, 1.15, 2.90, 0.95, "consumer_feedback", [
        ("PK", "id", "UUID PRIMARY KEY"),
        ("FK", "lot_id", "UUID REFERENCES lots CASCADE"),
        ("IDX", "qr_token", "UUID NOT NULL"),
        ("", "message", "TEXT NOT NULL"),
        ("", "created_at", "TIMESTAMPTZ DEFAULT NOW()"),
    ], header_bg="#1E3A8A", border_col="#3B82F6")

    # Columna 3
    draw_phys_table(6.75, 3.70, 2.90, 1.15, "evidences", [
        ("PK", "id", "UUID PRIMARY KEY"),
        ("FK", "activity_id", "UUID REFERENCES activities"),
        ("FK", "lot_id", "UUID REFERENCES lots CASCADE"),
        ("", "remote_url", "TEXT (check_clean_url)"),
        ("", "upload_status", "VARCHAR(16) CHECK (...)"),
        ("IDX", "audit_status", "VARCHAR(16) ['APROBADO']"),
        ("FK", "audited_by", "UUID REFERENCES users(id)"),
    ], header_bg="#134E4A", border_col="#14B8A6")

    draw_phys_table(6.75, 2.45, 2.90, 0.95, "applied_actions", [
        ("PK", "id", "UUID PRIMARY KEY"),
        ("IDX", "user_id", "UUID NOT NULL"),
        ("", "action_type", "VARCHAR(64) NOT NULL"),
        ("", "applied_at", "TIMESTAMPTZ DEFAULT NOW()"),
    ], header_bg="#334155", border_col="#64748B")

    draw_phys_table(6.75, 1.15, 2.90, 1.05, "research_assessments", [
        ("PK", "id", "UUID PRIMARY KEY"),
        ("FK", "producer_id", "UUID REFERENCES producers"),
        ("", "phase", "VARCHAR(16) CHECK ('PRE/POST')"),
        ("", "responses", "JSONB NOT NULL"),
        ("", "total_score", "NUMERIC(6, 2) NOT NULL"),
        ("FK", "evaluated_by", "UUID REFERENCES users(id)"),
    ], header_bg="#581C87", border_col="#9333EA")

    # Cuadro inferior de indices y constraints PostgreSQL 17
    idx_box = FancyBboxPatch(
        (0.35, 0.20), 9.30, 0.75,
        boxstyle="round,pad=0.01,rounding_size=0.04",
        facecolor="#F1F5F9",
        edgecolor="#94A3B8",
        linewidth=1.0,
    )
    ax.add_patch(idx_box)
    ax.text(0.50, 0.80, "INDICES B-TREE Y RESTRICCIONES CHECK DE POSTGRESQL 17 IMPLEMENTADAS:",
            fontsize=5.2, fontweight="bold", color="#0F172A")
    ax.text(0.50, 0.60,
            "- idx_activities_lot_date ON activities(lot_id, date DESC) WHERE deleted_at IS NULL\n"
            "- idx_lots_qr_token ON lots(qr_token) | idx_applied_actions_user ON applied_actions(user_id)\n"
            "- CHECK (altitude_msnm BETWEEN 2000 AND 3800) [RN-04] | ON DELETE RESTRICT en lotes con labores [RN-05]",
            fontsize=4.7, color="#334155", fontfamily="Consolas")

    return save_and_verify(fig, out_dir / "figura_11.png")


# ============================================================================
# FIGURA 12: ARBOL DE PROYECTO BACKEND (VS CODE THEME)
# ============================================================================
def generate_figura_12(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 12: Arbol de estructura del backend (Bun + Hono + TypeScript).
    Visualizado en explorador oscuro de VS Code con etiquetas tecnicas.
    """
    items = [
        (0, True, "server/", "", "", "Raiz del microservicio VPS"),
        (1, True, "src/", "", "", "Nucleo del codigo fuente TypeScript"),
        (2, False, "index.ts", "[TS]", "#3178C6", "Punto de entrada Hono VPS y middleware perimetral"),
        (2, False, "db.ts", "[TS]", "#3178C6", "Pool nativo pg y helper transaccional withTx"),
        (2, False, "schema.sql", "[SQL]", "#E48E00", "DDL PostgreSQL 17 idempotente (11 tablas)"),
        (2, False, "seed.ts", "[TS]", "#3178C6", "Padron inicial N=14 productores Andarapa"),
        (2, True, "routes/", "", "", "Enrutadores REST modulares por dominio"),
        (3, False, "auth.ts", "[TS]", "#3178C6", "Login seguro, rate limit y token X-AGRO"),
        (3, False, "sync.ts", "[TS]", "#3178C6", "Canal transaccional POST /api/sync con savepoints"),
        (3, False, "trace.ts", "[TS]", "#3178C6", "Portal publico QR de trazabilidad palto Hass"),
        (3, False, "admin.ts", "[TS]", "#3178C6", "Padron territorial, matrices SPSS y entornos"),
        (2, True, "sync/", "", "", "Motor de sincronizacion y resolucion de mutaciones"),
        (3, False, "actions.ts", "[TS]", "#3178C6", "Despachador idempotente (reglas RN-01 a RN-05)"),
        (3, False, "snapshot.ts", "[TS]", "#3178C6", "Generador de snapshot particionado por rol"),
        (2, True, "security/", "", "", "Criptografia y proteccion de datos"),
        (3, False, "password.ts", "[TS]", "#3178C6", "Hashing bcrypt con minimo 10 rondas de salt"),
        (2, True, "auth/", "", "", "Control de acceso y rate limiting"),
        (3, False, "rateLimit.ts", "[TS]", "#3178C6", "Proteccion contra fuerza bruta por DNI"),
        (1, True, "tests/", "", "", "Suites de pruebas automatizadas Bun Test"),
        (2, False, "server.test.ts", "[TEST]", "#4CAF50", "Pruebas de integracion API y transacciones"),
        (2, False, "maintenance.test.ts", "[TEST]", "#4CAF50", "Pruebas de modo mantenimiento HTTP 503"),
        (1, False, "Dockerfile", "[DOCKER]", "#2496ED", "Contenedor de produccion Bun v1.2+"),
        (1, False, "package.json", "[JSON]", "#FBC02D", "Dependencias Hono v4, pg, bcryptjs, zod"),
        (1, False, "tsconfig.json", "[CFG]", "#9C27B0", "Configuracion TypeScript 5.8 estricto sin any"),
    ]

    return draw_vscode_tree_card(
        window_title="agronex-backend - Visual Studio Code",
        explorer_title="EXPLORADOR: AGRONEX-BACKEND (BUN + HONO + POSTGRESQL 17)",
        items=items,
        output_path=out_dir / "figura_12.png",
        fig_height=5.8,
    )


# ============================================================================
# FIGURA 13: ARBOL DE PROYECTO FRONTEND (VS CODE THEME)
# ============================================================================
def generate_figura_13(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 13: Arbol de estructura del frontend (Expo SDK 54 / React Native 0.81.5).
    Visualizado en explorador oscuro de VS Code con enrutamiento por archivos.
    """
    items = [
        (0, True, "expo/", "", "", "Raiz de la aplicacion multiplataforma"),
        (1, True, "app/", "[ROUTER]", "#29B6F6", "Enrutamiento por archivos (Expo Router v6)"),
        (2, False, "_layout.tsx", "[TSX]", "#29B6F6", "Proveedor global: tema, red y sesion DNI"),
        (2, True, "(auth)/", "", "", "Rutas de autenticacion de usuarios"),
        (3, False, "login.tsx", "[TSX]", "#29B6F6", "Inicio de sesion con DNI y contrasena"),
        (2, True, "(productor)/", "", "", "Modulo operativo del cuaderno de campo"),
        (3, False, "index.tsx", "[TSX]", "#29B6F6", "Consola del productor: parcelas y lotes"),
        (3, False, "lot/[id].tsx", "[TSX]", "#29B6F6", "Detalle agronomico del lote e historial"),
        (3, False, "register-activity.tsx", "[TSX]", "#29B6F6", "Registro offline de 7 labores y fotos"),
        (3, False, "offline-queue.tsx", "[TSX]", "#29B6F6", "Cola outbox y telemetria de conexion"),
        (2, True, "(admin)/", "", "", "Consola ejecutiva y administracion"),
        (3, False, "index.tsx", "[TSX]", "#29B6F6", "Panel general: 4 KPIs territoriales"),
        (3, False, "producers.tsx", "[TSX]", "#29B6F6", "Padron oficial de productores Andarapa"),
        (3, False, "parcels.tsx", "[TSX]", "#29B6F6", "Catastro georreferenciado (2000-3800 msnm)"),
        (3, False, "lots.tsx", "[TSX]", "#29B6F6", "Administracion de lotes y emision de QR"),
        (3, False, "research.tsx", "[TSX]", "#29B6F6", "Modulo de investigacion cientifica SPSS"),
        (3, False, "settings.tsx", "[TSX]", "#29B6F6", "Conmutador de entorno (Demo / Produccion)"),
        (2, False, "trace/[token].tsx", "[TSX]", "#29B6F6", "Ficha publica de trazabilidad QR Hass"),
        (1, True, "src/", "", "", "Capa de componentes y logica offline"),
        (2, True, "components/ui/", "[UI]", "#4CAF50", "Primitivas Andean Botanical Precision"),
        (2, True, "sync/", "[SYNC]", "#FF9800", "Motor offline-first y almacenamiento local"),
        (3, False, "outbox.ts", "[TS]", "#3178C6", "Cola outbox y AsyncStorage particionado"),
        (3, False, "engine.ts", "[TS]", "#3178C6", "Detector de conectividad y auto-sync"),
        (2, True, "theme/", "[THEME]", "#9C27B0", "Tokens de color, fuentes e iconos Lucide"),
        (1, True, "tests/", "", "", "Suites de pruebas en Bun Test"),
        (2, False, "offline.test.ts", "[TEST]", "#4CAF50", "Pruebas de outbox y latencia visual 0 ms"),
        (1, False, "app.json", "[CFG]", "#9C27B0", "Configuracion Expo SDK 54 / React Native"),
        (1, False, "package.json", "[JSON]", "#FBC02D", "Dependencias: lucide, reanimated, tanstack"),
    ]

    return draw_vscode_tree_card(
        window_title="agronex-frontend - Visual Studio Code",
        explorer_title="EXPLORADOR: AGRONEX-FRONTEND (EXPO SDK 54 / REACT NATIVE 0.81)",
        items=items,
        output_path=out_dir / "figura_13.png",
        fig_height=5.8,
    )


# ============================================================================
# FIGURA 14: SNIPPET MONOKAI - REDUCTOR OPTIMISTA (applyOutbox.ts)
# ============================================================================
def generate_figura_14(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 14: Reductor funcional optimista puro (applyOutbox.ts).
    Snippet de codigo Monokai en marco de ventana macOS.
    """
    code = """// packages/contracts/src/sync.ts - Reductor Optimista Puro (0 ms de Latencia)
export function applyOutbox(
  snapshot: Snapshot,
  outbox: ClientAction[],
  user: User
): Snapshot {
  if (!outbox || outbox.length === 0) return snapshot;

  let activities = [...snapshot.activities];
  let lots = [...snapshot.lots];
  let parcels = [...snapshot.parcels];
  let evidences = [...snapshot.evidences];

  for (const act of outbox) {
    switch (act.type) {
      case 'ACTIVITY_CREATE': {
        const tempAct: Activity = {
          id: act.id,
          lotId: act.payload.lotId,
          producerId: act.payload.producerId,
          type: act.payload.type,
          date: act.payload.date,
          specificData: act.payload.specificData,
          evidenceCount: act.payload.localEvidence?.length ?? 0,
          isAudited: false,
          createdAt: new Date().toISOString(),
        };
        activities = [tempAct, ...activities];
        break;
      }
      case 'LOT_UPDATE': {
        lots = lots.map((l) => (l.id === act.payload.id ? { ...l, ...act.payload.changes } : l));
        break;
      }
    }
  }
  return { ...snapshot, activities, lots, parcels, evidences };
}"""

    return draw_monokai_code_card(
        filepath_title="packages/contracts/src/sync.ts - applyOutbox()",
        badge_text="TypeScript",
        code_text=code,
        output_path=out_dir / "figura_14.png",
        fig_height=4.2,
    )


# ============================================================================
# FIGURA 15: SNIPPET MONOKAI - REGLAS AGRONOMICAS (validation.ts)
# ============================================================================
def generate_figura_15(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 15: Validacion estricta de reglas agronomicas (validation.ts).
    Snippet de esquemas Zod con reglas RN-01 a RN-05 en marco macOS.
    """
    code = """// packages/contracts/src/validation.ts - Reglas Agronomicas RN-01 a RN-05
import { z } from 'zod';

// RN-01: Formato inmutable de codigo de lote y QR Token UUID v4
export const LotSchema = z.object({
  code: z.string().regex(/^LOTE-[A-Z]{3,4}-\d{3,4}$/, 'Codigo invalido (RN-01)'),
  qrToken: z.string().uuid('Token QR debe ser UUID v4 inmutable (RN-01)'),
  status: z.enum(['ACTIVO', 'EN_DESCANSO', 'ELIMINADO_LOGICO']).default('ACTIVO'), // RN-05
});

// RN-02: Prohibicion estricta de fechas futuras en America/Lima
export function validateNonFutureDate(dateStr: string): boolean {
  const todayKey = getTodayLimaKey(); // YYYY-MM-DD en America/Lima
  return dateStr <= todayKey;
}

// RN-03: Cosecha y Materia Seca >= 21.5% para Hass de Exportacion
export const CosechaDataSchema = z.object({
  totalKg: z.number().positive('El peso cosechado debe ser mayor a 0 kg'),
  dryMatterPercentage: z.number().min(10).max(45),
  destiny: z.enum(['EXPORTACION', 'NACIONAL', 'AGROINDUSTRIA']),
}).refine((data) => {
  if (data.destiny === 'EXPORTACION') return data.dryMatterPercentage >= 21.5;
  return true;
}, { message: 'Para EXPORTACION, la materia seca minima es 21.5% (RN-03)' });

// RN-04: Rango altitudinal estricto en Andarapa: 2,000 a 3,800 m s.n.m.
export const ParcelSchema = z.object({
  altitudeMsnm: z.number().int().min(2000, 'Min 2000 msnm').max(3800, 'Max 3800 msnm'),
});"""

    return draw_monokai_code_card(
        filepath_title="packages/contracts/src/validation.ts - Reglas RN-01 a RN-05",
        badge_text="TypeScript",
        code_text=code,
        output_path=out_dir / "figura_15.png",
        fig_height=4.3,
    )


# ============================================================================
# FIGURA 16: SNIPPET MONOKAI - SAVEPOINTS Y DEDUPLICACION (actions.ts / sync.ts)
# ============================================================================
def generate_figura_16(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 16: Despachador transaccional con Savepoints y deduplicacion (sync.ts).
    Snippet de sincronizacion atómica en Hono con marco macOS.
    """
    code = """// server/src/routes/sync.ts - Sincronizacion por Lotes con Savepoints
return await withTx(async (client) => {
  const results: ActionResult[] = [];

  for (const act of actions) {
    await client.query('SAVEPOINT sp_action');
    try {
      // Deduplicacion estricta e idempotencia en applied_actions
      const dup = await client.query('SELECT 1 FROM applied_actions WHERE id = $1', [act.id]);
      if (dup.rowCount && dup.rowCount > 0) {
        results.push({ id: act.id, ok: true, duplicated: true });
        await client.query('RELEASE SAVEPOINT sp_action');
        continue;
      }

      const actionResult = await processClientAction(client, act, user);
      if (actionResult.ok) {
        await client.query(
          'INSERT INTO applied_actions (id, user_id, action_type) VALUES ($1, $2, $3)',
          [act.id, user.id, act.type]
        );
        await client.query('RELEASE SAVEPOINT sp_action');
      } else {
        await client.query('ROLLBACK TO SAVEPOINT sp_action');
      }
      results.push(actionResult);
    } catch (err) {
      await client.query('ROLLBACK TO SAVEPOINT sp_action');
      results.push({ id: act.id, ok: false, error: toSafeMessage(err), errorKind: 'RETRYABLE' });
    }
  }
  const snapshot = await buildSnapshot(client, user);
  return c.json({ ok: true, serverTimeISO: new Date().toISOString(), results, snapshot }, 200);
});"""

    return draw_monokai_code_card(
        filepath_title="server/src/routes/sync.ts - Savepoints y Deduplicacion",
        badge_text="TypeScript",
        code_text=code,
        output_path=out_dir / "figura_16.png",
        fig_height=4.2,
    )


# ============================================================================
# FIGURA 17: SNIPPET MONOKAI - AUTENTICACION Y JWT (auth.ts)
# ============================================================================
def generate_figura_17(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 17: Middleware de autenticacion simetrica y token de sesion (auth.ts).
    Snippet de seguridad con bcrypt y rate limiting en marco macOS.
    """
    code = """// server/src/routes/auth.ts - Autenticacion y Validacion de Sesion X-AGRO-Token
export async function authenticateToken(token: string | undefined): Promise<User | null> {
  if (!token) return null;
  return withTx(async (client) => {
    const res = await client.query(
      `SELECT u.id, u.dni, u.name, u.role, u.is_active as "isActive"
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = $1 AND s.expires_at > NOW() AND u.is_active = TRUE`,
      [token]
    );
    if (!res.rowCount || res.rowCount === 0) return null;
    return res.rows[0] as User;
  });
}

authRouter.post('/login', async (c) => {
  const { dni, password } = LoginRequestSchema.parse(await c.req.json());

  // Control de tasa contra ataques de fuerza bruta (Rate Limiting)
  const rateCheck = checkLoginRateLimit(dni);
  if (!rateCheck.allowed) return c.json({ ok: false, error: 'Demasiados intentos' }, 429);

  return withTx(async (client) => {
    const user = await findUserByDni(client, dni);
    const valid = await verifyPassword(password, user.password_hash); // bcrypt >= 10 rondas
    if (!valid) return c.json({ ok: false, error: 'Credenciales invalidas' }, 401);

    const session = await createSession(client, user.id);
    return c.json({ ok: true, token: session.token, user });
  });
});"""

    return draw_monokai_code_card(
        filepath_title="server/src/routes/auth.ts - Autenticacion y Sesion X-AGRO",
        badge_text="TypeScript",
        code_text=code,
        output_path=out_dir / "figura_17.png",
        fig_height=4.0,
    )


# ============================================================================
# FIGURA 27: SNIPPET MONOKAI - PRUEBA UNITARIA EN BUN TEST (offline.test.ts)
# ============================================================================
def generate_figura_27(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 27: Snippet de prueba unitaria en Bun Test (offline.test.ts).
    Demuestra verificacion de proyeccion optimista y reglas agronomicas.
    """
    code = """// expo/tests/offline.test.ts - Bateria de Pruebas Unitarias en Bun Test
import { describe, expect, it } from 'bun:test';
import { applyOutbox } from '../src/sync/outbox';

describe('FASE 4: Motor Offline-First Radical en Frontend (Expo SDK 54)', () => {
  describe('Proyeccion Optimista con applyOutbox (Latencia 0 ms en Campo)', () => {
    it('agrega labores y evidencias instantaneamente sin mutar el snapshot previo', () => {
      const newAction: ClientAction = {
        id: 'act-opt-01',
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: 'lot-1',
          producerId: 'prod-1',
          type: 'SANIDAD',
          date: getTodayLimaKey(),
          description: 'Control fitosanitario de Aranita Roja en Andarapa',
          specificData: { targetPest: 'Aranita Roja', dosePerCylinder: '200ml' },
        },
      };

      // Ejecutar proyeccion optimista funcional en memoria
      const view = applyOutbox(sampleSnapshot, [newAction], mockUser1);

      // Verificacion estricta de aserciones en Bun Test
      expect(sampleSnapshot.activities.length).toBe(0); // Inmutabilidad garantizada
      expect(view.activities.length).toBe(1);            // Proyeccion inmediata 0 ms
      expect(view.activities[0].id).toBe('act-opt-01');
      expect(view.activities[0].type).toBe('SANIDAD');
    });
  });
});"""

    return draw_monokai_code_card(
        filepath_title="expo/tests/offline.test.ts - Bun Test: Proyeccion Optimista",
        badge_text="Bun Test",
        code_text=code,
        output_path=out_dir / "figura_27.png",
        fig_height=4.2,
    )
