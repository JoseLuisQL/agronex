"""
scripts/generate_all_figures.py
Generador programático de diagramas técnicos y de ingeniería para AGRONEX
Figuras 1, 2, 3, 4, 5, 6, 7, 8 y 28 a 300 DPI usando Matplotlib (Agg) y Pillow.

Estándares aplicados:
- Resolución estricta de 300 DPI y ancho de 6.2 a 6.5 pulgadas (1860 a 1950 px)
- Paleta semántica institucional:
    Azul Marino: #1F3A5F, Verde Palto Hass: #1F6B43, Azul Acero: #2E6CB5,
    Cosecha/Ambar: #A25700, Purpura: #6B3FA0, Peligro/Sanidad: #B42318,
    Neutros: #232B25, #38433A, #515E53, #F8FAF8, #FAFBFD
- Politica estricta de CERO EMOJIS y CERO EM-DASHES
- Renderizado vectorial limpio sin superposiciones de conectores ni textos
"""

import os
import sys
import argparse
import numpy as np
from pathlib import Path
from typing import List, Tuple, Dict, Any

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, Rectangle, Circle, Polygon
from PIL import Image

# Typography configuration
plt.rcParams["font.family"] = "sans-serif"
plt.rcParams["font.sans-serif"] = ["Segoe UI", "Arial", "DejaVu Sans"]
plt.rcParams["mathtext.fontset"] = "dejavusans"
plt.rcParams["text.color"] = "#232B25"
plt.rcParams["axes.edgecolor"] = "#D2D8D2"

# Semantic Color Palette (Andean Botanical Precision)
NAVY_INSTITUTIONAL = "#1F3A5F"
GREEN_BOTANICAL = "#1F6B43"
GREEN_DARK = "#0C3B24"
STEEL_BLUE = "#2E6CB5"
HARVEST_OCHRE = "#A25700"
PURPLE_PRUNING = "#6B3FA0"
CRIMSON_SANITY = "#B42318"
DARK_SLATE = "#38433A"
TEXT_MAIN = "#232B25"
TEXT_MUTED = "#515E53"

# Backgrounds and pastels
BG_WHITE = "#FFFFFF"
BG_CARD = "#FFFFFF"
PASTEL_BLUE = "#E3F2FD"
BORDER_BLUE = "#1976D2"
PASTEL_GREEN = "#E8F5E9"
BORDER_GREEN = "#2E7D32"
PASTEL_AMBER = "#FFF3E0"
BORDER_AMBER = "#E65100"
PASTEL_PURPLE = "#F3E5F5"
BORDER_PURPLE = "#7B1FA2"
PASTEL_TEAL = "#E0F2F1"
BORDER_TEAL = "#00796B"
PASTEL_RED = "#FFEBEE"
BORDER_RED = "#C62828"
PASTEL_GRAY = "#ECEFF1"
BORDER_GRAY = "#607D8B"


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

    # Reabrir para chequear contenido de canales
    with Image.open(filepath) as im:
        arr = np.array(im.convert("RGB"))
        std_val = float(np.std(arr))

    if std_val < 5.0:
        raise ValueError(f"La imagen {filepath.name} parece estar en blanco (std={std_val:.2f})")

    if not (1800 <= width <= 2000):
        print(f"ADVERTENCIA: ancho {width}px fuera del rango óptimo 1800-2000px en {filepath.name}")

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
# FIGURA 01: Ciclo de Vida XP Adaptado al Palto Hass
# ============================================================================
def generate_figura_01(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 1: Ciclo de vida de la metodologia Extreme Programming (XP) adaptado
    al cultivo y trazabilidad de palto Hass en Andarapa.
    """
    fig, ax = plt.subplots(figsize=(6.5, 3.8), dpi=300)
    fig.patch.set_facecolor(BG_WHITE)
    ax.set_facecolor(BG_WHITE)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 5.0)
    ax.axis("off")

    # Contenedor exterior
    outer = FancyBboxPatch(
        (0.12, 0.12), 9.76, 4.76,
        boxstyle="round,pad=0.04,rounding_size=0.12",
        facecolor="#FFFFFF",
        edgecolor="none",
        linewidth=0,
    )
    ax.add_patch(outer)

    # Titulo institucional superior
    t_title = "METODOLOGIA EXTREME PROGRAMMING (XP) ADAPTADA A AGRONEX"
    t_sub = "Ciclo de vida iterativo para trazabilidad y gestion del palto Hass (Andarapa)"
    assert_clean_text(t_title)
    assert_clean_text(t_sub)
    ax.text(5.0, 4.60, t_title, ha="center", va="center", fontsize=9.0, fontweight="bold", color=NAVY_INSTITUTIONAL)
    ax.text(5.0, 4.34, t_sub, ha="center", va="center", fontsize=7.2, style="italic", color=DARK_SLATE)

    phases = [
        ("1. PLANIFICACION", PASTEL_BLUE, BORDER_BLUE, NAVY_INSTITUTIONAL, [
            "Requerimientos funcionales",
            "(RF-001 a RF-016)",
            "Historias de usuario",
            "(HU-01 a HU-12)",
            "Reglas agronomicas",
            "(RN-01 a RN-05)",
            "Plan de 5 iteraciones",
            "(Sprints de 2 sem)",
        ]),
        ("2. DISENO", PASTEL_GREEN, BORDER_GREEN, GREEN_DARK, [
            "Diseno simple y desacoplado",
            "Metafora: Cuaderno Digital",
            "Arquitectura Dual-Backend",
            "Patron Offline-First",
            "Modelo relacional 3FN",
            "(PostgreSQL 17)",
            "Tarjetas CRC y Zod",
        ]),
        ("3. CODIFICACION", PASTEL_AMBER, BORDER_AMBER, "#7C2D12", [
            "Estandares TypeScript",
            "Programacion en parejas",
            "Reductor applyOutbox",
            "(0 ms de latencia visual)",
            "Integracion continua Git",
            "Refactorizacion constante",
            "Cero emojis / em-dashes",
        ]),
        ("4. PRUEBAS", PASTEL_PURPLE, BORDER_PURPLE, "#4A148C", [
            "TDD: Pruebas primero",
            "Suite Bun Test",
            "(623 pruebas unitarias)",
            "Pruebas de API REST",
            "Simulacion de red y sync",
            "Aceptacion en campo",
            "(Comunidad Andarapa)",
        ]),
        ("5. DESPLIEGUE", PASTEL_TEAL, BORDER_TEAL, "#004D40", [
            "Lanzamiento iterativo",
            "Contenedores Docker VPS",
            "Proxy Traefik con SSL",
            "Cloudflare Workers Edge",
            "Distribucion APK Android",
            "Consola Web SPA",
            "Monitoreo territorial",
        ]),
    ]

    box_w = 1.74
    box_h = 2.85
    start_x = 0.26
    gap = 0.21
    box_y = 1.30

    for idx, (title, bg_col, border_col, header_text_col, bullets) in enumerate(phases):
        bx = start_x + idx * (box_w + gap)
        # Card
        card = FancyBboxPatch(
            (bx, box_y), box_w, box_h,
            boxstyle="round,pad=0.03,rounding_size=0.09",
            facecolor=bg_col,
            edgecolor=border_col,
            linewidth=1.4,
        )
        ax.add_patch(card)

        # Header pill
        hpill = FancyBboxPatch(
            (bx + 0.06, box_y + box_h - 0.42), box_w - 0.12, 0.36,
            boxstyle="round,pad=0.02,rounding_size=0.06",
            facecolor=border_col,
            edgecolor="none",
        )
        ax.add_patch(hpill)
        assert_clean_text(title)
        ax.text(bx + box_w / 2, box_y + box_h - 0.24, title, ha="center", va="center",
                fontsize=7.2, fontweight="bold", color=BG_WHITE)

        # Bullets
        curr_y = box_y + box_h - 0.62
        for line in bullets:
            assert_clean_text(line)
            is_parenthesis = line.startswith("(")
            fsize = 6.0 if is_parenthesis else 6.3
            fweight = "normal" if is_parenthesis else "medium"
            fcolor = "#455A64" if is_parenthesis else TEXT_MAIN
            ax.text(bx + box_w / 2, curr_y, line, ha="center", va="center",
                    fontsize=fsize, fontweight=fweight, color=fcolor)
            curr_y -= 0.28 if not is_parenthesis else 0.24

        # Forward arrow
        if idx < len(phases) - 1:
            ax.annotate(
                "",
                xy=(bx + box_w + gap - 0.03, box_y + box_h / 2),
                xytext=(bx + box_w + 0.03, box_y + box_h / 2),
                arrowprops=dict(arrowstyle="-|>", color=NAVY_INSTITUTIONAL, lw=1.6, mutation_scale=12),
            )

    # Bucle inferior de retroalimentacion continua
    # Desde fase 5 hasta fase 1
    ax.plot([9.02, 9.02, 1.13, 1.13], [1.25, 0.70, 0.70, 1.25], color=GREEN_BOTANICAL, lw=1.5, ls="--")
    ax.annotate(
        "",
        xy=(1.13, 1.28), xytext=(1.13, 0.95),
        arrowprops=dict(arrowstyle="-|>", color=GREEN_BOTANICAL, lw=1.5, mutation_scale=11),
    )

    t_loop = "Iteracion continua y retroalimentacion agronomica de productores en campo (Sprints de 2 semanas)"
    assert_clean_text(t_loop)
    ax.text(5.08, 0.45, t_loop, ha="center", va="center",
            fontsize=6.8, style="italic", fontweight="bold", color=GREEN_BOTANICAL)

    return save_and_verify(fig, out_dir / "figura_01.png")


# ============================================================================
# FIGURA 02: Diagrama de Casos de Uso General UML
# ============================================================================
def generate_figura_02(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 2: Diagrama de casos de uso general UML con 3 actores y 16 casos de uso.
    """
    fig, ax = plt.subplots(figsize=(6.5, 6.4), dpi=300)
    fig.patch.set_facecolor(BG_WHITE)
    ax.set_facecolor(BG_WHITE)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 10)
    ax.axis("off")

    # Limite del sistema (System Boundary)
    sys_box = FancyBboxPatch(
        (2.10, 0.35), 5.75, 9.30,
        boxstyle="round,pad=0.03,rounding_size=0.10",
        facecolor="#FCFDFD",
        edgecolor=STEEL_BLUE,
        linewidth=1.4,
    )
    ax.add_patch(sys_box)

    # Titulo del limite del sistema
    t_sys = "Sistema Multiplataforma AGRONEX"
    assert_clean_text(t_sys)
    ax.text(4.97, 9.42, t_sys, ha="center", va="center",
            fontsize=8.5, fontweight="bold", color=NAVY_INSTITUTIONAL)

    # Helper para dibujar actor humano UML estilizado
    def draw_actor(x: float, y: float, name: str, role_col: str):
        assert_clean_text(name)
        # Cabeza
        c = Circle((x, y + 0.35), 0.16, facecolor=BG_WHITE, edgecolor=role_col, lw=1.5)
        ax.add_patch(c)
        # Torso
        ax.plot([x, x], [y + 0.19, y - 0.15], color=role_col, lw=1.6)
        # Brazos
        ax.plot([x - 0.22, x + 0.22], [y + 0.08, y + 0.08], color=role_col, lw=1.6)
        # Piernas
        ax.plot([x, x - 0.20], [y - 0.15, y - 0.45], color=role_col, lw=1.6)
        ax.plot([x, x + 0.20], [y - 0.15, y - 0.45], color=role_col, lw=1.6)
        # Etiqueta
        lines = name.split("\n")
        lbl_y = y - 0.60
        for l in lines:
            ax.text(x, lbl_y, l, ha="center", va="top", fontsize=6.8, fontweight="bold", color=role_col)
            lbl_y -= 0.18

    # 3 Actores
    draw_actor(0.95, 7.30, "Productor\nAgricola", GREEN_BOTANICAL)
    draw_actor(0.95, 2.70, "Administrador\ndel Sistema", NAVY_INSTITUTIONAL)
    draw_actor(8.95, 5.00, "Consumidor\n/ Publico", HARVEST_OCHRE)

    # Helper para dibujar caso de uso UML (elipse / rounded pill)
    def draw_uc(cx: float, cy: float, w: float, h: float, code: str, title: str, fill: str, stroke: str, tcol: str):
        assert_clean_text(code)
        assert_clean_text(title)
        pill = FancyBboxPatch(
            (cx - w / 2, cy - h / 2), w, h,
            boxstyle="round,pad=0.02,rounding_size=0.18",
            facecolor=fill,
            edgecolor=stroke,
            linewidth=1.2,
        )
        ax.add_patch(pill)
        ax.text(cx, cy + 0.08, code, ha="center", va="center", fontsize=6.0, fontweight="bold", color=stroke)
        ax.text(cx, cy - 0.10, title, ha="center", va="center", fontsize=6.3, color=tcol)

    # Lista de Casos de Uso (16 casos de uso clave)
    # 1. Compartido
    draw_uc(4.97, 8.85, 3.4, 0.46, "CU-01", "Iniciar sesion y autenticar credenciales", PASTEL_GRAY, BORDER_GRAY, TEXT_MAIN)

    # Productor
    draw_uc(3.70, 7.95, 2.8, 0.44, "CU-02", "Consultar parcelas y lotes asignados", PASTEL_GREEN, BORDER_GREEN, GREEN_DARK)
    draw_uc(3.70, 7.05, 2.8, 0.44, "CU-03", "Registrar labor agronomica offline", PASTEL_GREEN, BORDER_GREEN, GREEN_DARK)
    draw_uc(6.45, 7.05, 2.3, 0.44, "CU-04", "Validar reglas (RN-02/RN-04)", PASTEL_GREEN, BORDER_GREEN, GREEN_DARK)
    draw_uc(3.70, 6.15, 2.8, 0.44, "CU-05", "Capturar evidencias fotograficas", PASTEL_GREEN, BORDER_GREEN, GREEN_DARK)
    draw_uc(6.45, 6.15, 2.3, 0.44, "CU-06", "Sincronizar cola outbox por lotes", PASTEL_GREEN, BORDER_GREEN, GREEN_DARK)
    draw_uc(3.70, 5.25, 2.8, 0.44, "CU-07", "Consultar historial y estado del lote", PASTEL_GREEN, BORDER_GREEN, GREEN_DARK)

    # Administrador
    draw_uc(3.70, 4.35, 2.8, 0.44, "CU-08", "Gestionar padron de productores", PASTEL_BLUE, BORDER_BLUE, NAVY_INSTITUTIONAL)
    draw_uc(6.45, 4.35, 2.3, 0.44, "CU-09", "Administrar catastro georreferenciado", PASTEL_BLUE, BORDER_BLUE, NAVY_INSTITUTIONAL)
    draw_uc(3.70, 3.45, 2.8, 0.44, "CU-10", "Asignar codigos de lote y QR (RN-01)", PASTEL_BLUE, BORDER_BLUE, NAVY_INSTITUTIONAL)
    draw_uc(6.45, 3.45, 2.3, 0.44, "CU-11", "Auditar labores y evidencias de campo", PASTEL_BLUE, BORDER_BLUE, NAVY_INSTITUTIONAL)
    draw_uc(3.70, 2.55, 2.8, 0.44, "CU-12", "Monitorear indicadores y telemetria", PASTEL_BLUE, BORDER_BLUE, NAVY_INSTITUTIONAL)
    draw_uc(6.45, 2.55, 2.3, 0.44, "CU-13", "Exportar matrices cientificas (SPSS)", PASTEL_BLUE, BORDER_BLUE, NAVY_INSTITUTIONAL)
    draw_uc(5.00, 1.65, 3.3, 0.44, "CU-14", "Configurar entorno y mantenimiento", PASTEL_BLUE, BORDER_BLUE, NAVY_INSTITUTIONAL)

    # Consumidor / Público
    draw_uc(5.00, 0.85, 3.3, 0.44, "CU-15", "Escanear QR y ver trazabilidad publica", PASTEL_AMBER, BORDER_AMBER, "#7C2D12")
    draw_uc(6.45, 7.95, 2.3, 0.44, "CU-16", "Verificar materia seca (RN-03)", PASTEL_AMBER, BORDER_AMBER, "#7C2D12")

    # Conexiones Actor Productor
    p_x, p_y = 1.15, 7.30
    ax.plot([p_x, 3.30], [p_y, 8.85], color=BORDER_GRAY, lw=1.1)  # CU-01
    ax.plot([p_x, 2.30], [p_y, 7.95], color=BORDER_GREEN, lw=1.2) # CU-02
    ax.plot([p_x, 2.30], [p_y, 7.05], color=BORDER_GREEN, lw=1.2) # CU-03
    ax.plot([p_x, 2.30], [p_y, 6.15], color=BORDER_GREEN, lw=1.2) # CU-05
    ax.plot([p_x, 2.30], [p_y, 5.25], color=BORDER_GREEN, lw=1.2) # CU-07
    ax.plot([p_x, 5.30], [p_y, 6.15], color=BORDER_GREEN, lw=1.1, ls=":") # CU-06

    # Relaciones Include / Extend en Productor
    # CU-03 include CU-04
    ax.annotate(
        "",
        xy=(5.30, 7.05), xytext=(5.10, 7.05),
        arrowprops=dict(arrowstyle="-|>", color=BORDER_GREEN, lw=1.1, ls="--", mutation_scale=9),
    )
    ax.text(5.20, 7.22, "<<include>>", ha="center", va="center", fontsize=5.6, style="italic", color=BORDER_GREEN)

    # CU-05 extend CU-03
    ax.annotate(
        "",
        xy=(3.70, 6.83), xytext=(3.70, 6.37),
        arrowprops=dict(arrowstyle="-|>", color=BORDER_GREEN, lw=1.1, ls="--", mutation_scale=9),
    )
    ax.text(3.96, 6.60, "<<extend>>", ha="left", va="center", fontsize=5.6, style="italic", color=BORDER_GREEN)

    # Conexiones Actor Administrador
    a_x, a_y = 1.15, 2.70
    ax.plot([a_x, 3.30], [a_y, 8.85], color=BORDER_GRAY, lw=1.1)  # CU-01
    ax.plot([a_x, 2.30], [a_y, 4.35], color=BORDER_BLUE, lw=1.2)  # CU-08
    ax.plot([a_x, 5.30], [a_y, 4.35], color=BORDER_BLUE, lw=1.1)  # CU-09
    ax.plot([a_x, 2.30], [a_y, 3.45], color=BORDER_BLUE, lw=1.2)  # CU-10
    ax.plot([a_x, 5.30], [a_y, 3.45], color=BORDER_BLUE, lw=1.1)  # CU-11
    ax.plot([a_x, 2.30], [a_y, 2.55], color=BORDER_BLUE, lw=1.2)  # CU-12
    ax.plot([a_x, 5.30], [a_y, 2.55], color=BORDER_BLUE, lw=1.1)  # CU-13
    ax.plot([a_x, 3.35], [a_y, 1.65], color=BORDER_BLUE, lw=1.2)  # CU-14

    # Conexiones Actor Consumidor / Público
    c_x, c_y = 8.75, 5.00
    ax.plot([c_x, 6.65], [c_y, 0.85], color=BORDER_AMBER, lw=1.3) # CU-15

    # CU-15 include CU-16
    ax.annotate(
        "",
        xy=(6.45, 7.73), xytext=(6.45, 1.07),
        arrowprops=dict(arrowstyle="-|>", color=BORDER_AMBER, lw=1.1, ls="--", mutation_scale=9),
    )
    ax.text(6.75, 4.80, "<<include>>", ha="left", va="center", fontsize=5.6, style="italic", color=BORDER_AMBER)

    return save_and_verify(fig, out_dir / "figura_02.png")


# ============================================================================
# FIGURA 03: Diagrama de Componentes UML
# ============================================================================
def generate_figura_03(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 3: Diagrama de componentes UML del sistema AGRONEX.
    Frontend Expo, Backend VPS Bun/Hono, Serverless Edge Cloudflare DO, PostgreSQL 17.
    """
    fig, ax = plt.subplots(figsize=(6.5, 4.8), dpi=300)
    fig.patch.set_facecolor(BG_WHITE)
    ax.set_facecolor(BG_WHITE)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 10)
    ax.axis("off")

    # Helper para dibujar el icono clasico de componente UML en esquina
    def draw_uml_component_icon(x: float, y: float, col: str):
        # Rectangulo base
        ax.add_patch(Rectangle((x, y), 0.22, 0.16, facecolor=BG_WHITE, edgecolor=col, lw=0.9))
        # Pestañas
        ax.add_patch(Rectangle((x - 0.05, y + 0.09), 0.08, 0.04, facecolor=col, edgecolor=col, lw=0.5))
        ax.add_patch(Rectangle((x - 0.05, y + 0.03), 0.08, 0.04, facecolor=col, edgecolor=col, lw=0.5))

    # Helper para caja de componente
    def draw_component(x: float, y: float, w: float, h: float, stereotype: str, name: str, fill: str, border: str, text_col: str):
        assert_clean_text(stereotype)
        assert_clean_text(name)
        box = FancyBboxPatch(
            (x, y), w, h,
            boxstyle="round,pad=0.02,rounding_size=0.06",
            facecolor=fill,
            edgecolor=border,
            linewidth=1.2,
        )
        ax.add_patch(box)
        draw_uml_component_icon(x + w - 0.28, y + h - 0.20, border)
        ax.text(x + w / 2, y + h - 0.18, stereotype, ha="center", va="center", fontsize=5.6, color="#546E7A")
        ax.text(x + w / 2, y + 0.22, name, ha="center", va="center", fontsize=6.6, fontweight="bold", color=text_col)

    # 1. SUBSISTEMA FRONTEND (Izquierda)
    sub_front = FancyBboxPatch(
        (0.20, 3.80), 4.40, 5.85,
        boxstyle="round,pad=0.03,rounding_size=0.10",
        facecolor="#F4F8FB",
        edgecolor=STEEL_BLUE,
        linewidth=1.3,
    )
    ax.add_patch(sub_front)
    ax.text(0.35, 9.40, "«dispositivo» Aplicacion Multiplataforma (Expo SDK 54)",
            fontsize=7.2, fontweight="bold", color=NAVY_INSTITUTIONAL)

    # Componentes de Frontend
    draw_component(0.38, 8.25, 4.04, 0.85, "«component»", "UI Primitives (Andean Botanical Precision)", PASTEL_BLUE, BORDER_BLUE, NAVY_INSTITUTIONAL)
    draw_component(0.38, 7.20, 4.04, 0.85, "«component»", "Reductor Optimista (applyOutbox 0 ms)", PASTEL_GREEN, BORDER_GREEN, GREEN_DARK)
    draw_component(0.38, 6.15, 4.04, 0.85, "«component»", "Motor de Cola Local (Outbox Engine)", PASTEL_AMBER, BORDER_AMBER, "#7C2D12")
    draw_component(0.38, 5.10, 4.04, 0.85, "«component»", "Persistencia AsyncStorage (agro_snap_v1_{dni})", PASTEL_GRAY, BORDER_GRAY, TEXT_MAIN)
    draw_component(0.38, 4.05, 4.04, 0.85, "«component»", "Gestor de Estado (TanStack Query Cache)", PASTEL_PURPLE, BORDER_PURPLE, "#4A148C")

    # 2. SUBSISTEMA BACKEND VPS (Derecha Superior)
    sub_back = FancyBboxPatch(
        (5.40, 4.85), 4.40, 4.80,
        boxstyle="round,pad=0.03,rounding_size=0.10",
        facecolor="#F3F9F5",
        edgecolor=GREEN_BOTANICAL,
        linewidth=1.3,
    )
    ax.add_patch(sub_back)
    ax.text(5.55, 9.40, "«servidor» Backend VPS Principal (Bun v1.2+ / Hono v4)",
            fontsize=7.2, fontweight="bold", color=GREEN_DARK)

    # Componentes de Backend VPS
    draw_component(5.58, 8.25, 4.04, 0.85, "«component»", "Hono Router y Middlewares (JWT / RBAC / Zod)", PASTEL_GREEN, BORDER_GREEN, GREEN_DARK)
    draw_component(5.58, 7.20, 4.04, 0.85, "«component»", "Transactor de Sincronizacion (POST /api/sync)", PASTEL_AMBER, BORDER_AMBER, "#7C2D12")
    draw_component(5.58, 6.15, 4.04, 0.85, "«component»", "Motor de Deduplicacion (applied_actions)", PASTEL_BLUE, BORDER_BLUE, NAVY_INSTITUTIONAL)
    draw_component(5.58, 5.10, 4.04, 0.85, "«component»", "Acceso a Datos Nativo (withTx Pool pg)", PASTEL_PURPLE, BORDER_PURPLE, "#4A148C")

    # 3. SUBSISTEMA SERVERLESS EDGE (Izquierda Inferior)
    sub_edge = FancyBboxPatch(
        (0.20, 0.35), 4.40, 3.00,
        boxstyle="round,pad=0.03,rounding_size=0.10",
        facecolor="#FFFBF2",
        edgecolor=HARVEST_OCHRE,
        linewidth=1.3,
    )
    ax.add_patch(sub_edge)
    ax.text(0.35, 3.08, "«edge» Servidor Serverless Edge (Cloudflare)",
            fontsize=7.2, fontweight="bold", color="#7C2D12")

    draw_component(0.38, 1.85, 4.04, 0.95, "«component»", "AgronexStore (Durable Object Actor)", PASTEL_AMBER, BORDER_AMBER, "#7C2D12")
    draw_component(0.38, 0.60, 4.04, 0.95, "«component»", "Coordinador de Presencia y Micro-Sync", PASTEL_TEAL, BORDER_TEAL, "#004D40")

    # 4. SUBSISTEMA BASE DE DATOS RELACIONAL (Derecha Inferior)
    sub_db = FancyBboxPatch(
        (5.40, 0.35), 4.40, 4.10,
        boxstyle="round,pad=0.03,rounding_size=0.10",
        facecolor="#FBF5FC",
        edgecolor=PURPLE_PRUNING,
        linewidth=1.3,
    )
    ax.add_patch(sub_db)
    ax.text(5.55, 4.18, "«infraestructura» Base de Datos Relacional",
            fontsize=7.2, fontweight="bold", color="#4A148C")

    draw_component(5.58, 2.75, 4.04, 1.15, "«database»", "PostgreSQL 17 (11 tablas 3FN, JSONB)", PASTEL_PURPLE, BORDER_PURPLE, "#4A148C")

    # Notas internas de DB
    db_notes = [
        "- Integridad referencial con CHECK constraints (RN-03, RN-04)",
        "- Tabla applied_actions para deduplicacion transaccional",
        "- Indices B-Tree parciales para consultas de alto rendimiento",
    ]
    dy = 2.30
    for note in db_notes:
        assert_clean_text(note)
        ax.text(5.70, dy, note, fontsize=5.8, color=TEXT_MAIN)
        dy -= 0.30

    # CONECTORES ENTRE SUBSISTEMAS
    # Frontend -> Backend (HTTPS Sync)
    ax.annotate(
        "",
        xy=(5.40, 7.62), xytext=(4.60, 7.62),
        arrowprops=dict(arrowstyle="<|-|>", color=NAVY_INSTITUTIONAL, lw=1.5, mutation_scale=11),
    )
    ax.text(5.00, 7.82, "HTTPS / TLS 1.3\n(POST /api/sync)", ha="center", va="bottom",
            fontsize=5.8, fontweight="bold", color=NAVY_INSTITUTIONAL)

    # Frontend -> Edge (WSS Presencia)
    ax.annotate(
        "",
        xy=(2.40, 3.35), xytext=(2.40, 3.80),
        arrowprops=dict(arrowstyle="<|-|>", color=HARVEST_OCHRE, lw=1.4, ls="--", mutation_scale=10),
    )
    ax.text(2.55, 3.58, "WSS Seguro (Presencia)", ha="left", va="center",
            fontsize=5.8, fontweight="bold", color=HARVEST_OCHRE)

    # Backend -> PostgreSQL 17 (TCP 5432 withTx)
    ax.annotate(
        "",
        xy=(7.60, 4.45), xytext=(7.60, 4.85),
        arrowprops=dict(arrowstyle="<|-|>", color=PURPLE_PRUNING, lw=1.5, mutation_scale=11),
    )
    ax.text(7.75, 4.65, "TCP 5432 (Pool nativo pg con withTx)", ha="left", va="center",
            fontsize=5.8, fontweight="bold", color=PURPLE_PRUNING)

    return save_and_verify(fig, out_dir / "figura_03.png")


# ============================================================================
# FIGURA 04: Arquitectura General por Capas
# ============================================================================
def generate_figura_04(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 4: Arquitectura general por capas del sistema AGRONEX.
    4 capas: Presentación, Dominio/Offline-First, Servicios Dual-Backend, Persistencia.
    """
    fig, ax = plt.subplots(figsize=(6.5, 5.0), dpi=300)
    fig.patch.set_facecolor(BG_WHITE)
    ax.set_facecolor(BG_WHITE)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 10)
    ax.axis("off")

    layers = [
        (7.45, 2.15, PASTEL_BLUE, BORDER_BLUE, NAVY_INSTITUTIONAL,
         "CAPA DE PRESENTACION (FRONTEND MULTIPLATAFORMA - EXPO SDK 54)", [
             ("Cliente Movil Android", "Android APK optimizado para campo,\ncuaderno digital y captura sin red", PASTEL_BLUE, BORDER_BLUE),
             ("Cliente Web Escritorio", "Expo Router SPA para gestion central,\npadron territorial e investigacion", PASTEL_BLUE, BORDER_BLUE),
             ("Portal Publico de Trazabilidad", "Ruta /trace/[token] para escaneo QR,\npasaporte digital y feedback", PASTEL_AMBER, BORDER_AMBER),
         ],
         "Andean Botanical Precision UI: Tokens semanticos, contraste solar y Cero Emojis / Em-Dashes"),

        (5.05, 2.15, PASTEL_GREEN, BORDER_GREEN, GREEN_DARK,
         "CAPA DE DOMINIO Y OFFLINE-FIRST RADICAL (CLIENT-SIDE)", [
             ("Snapshot Canonico", "cachedSnapshot en memoria particionado\npor DNI (agro_snap_v1_{dni})", PASTEL_GREEN, BORDER_GREEN),
             ("Cola Outbox Local", "Array outbox[] de ClientAction con\nUUID v4 para mutaciones optimistas", PASTEL_AMBER, BORDER_AMBER),
             ("Reductor applyOutbox", "Funcion pura con proyeccion optimista\ny latencia visual de 0 ms en campo", PASTEL_GREEN, BORDER_GREEN),
         ],
         "Reglas agronomicas de Andarapa: RN-01 (QR inmutable), RN-02 (fecha), RN-03 (materia seca), RN-04 (altitud)"),

        (2.65, 2.15, PASTEL_AMBER, BORDER_AMBER, "#7C2D12",
         "CAPA DE SERVICIOS E INTEGRACION DUAL-BACKEND", [
             ("Backend VPS (Bun / Hono)", "API REST unificada, canal POST /api/sync\ny transacciones atomicas con withTx", PASTEL_AMBER, BORDER_AMBER),
             ("Seguridad y Middlewares", "Validacion simetrica JWT, RBAC estricto\ny contratos compartidos Zod", PASTEL_BLUE, BORDER_BLUE),
             ("Edge Serverless (Cloudflare)", "Workers + Durable Objects (AgronexStore)\npara presencia en tiempo real", PASTEL_TEAL, BORDER_TEAL),
         ],
         "Aislamiento transaccional con Savepoints: SAVEPOINT action_sp_{i} y rollback selectivo"),

        (0.25, 2.15, PASTEL_PURPLE, BORDER_PURPLE, "#4A148C",
         "CAPA DE PERSISTENCIA E INFRAESTRUCTURA DE DATOS", [
             ("PostgreSQL 17 (VPS)", "11 tablas relacionales normalizadas 3FN,\ntipos JSONB e indices B-Tree", PASTEL_PURPLE, BORDER_PURPLE),
             ("Deduplicacion Idempotente", "Tabla applied_actions para verificacion\nde unicidad en sincronizacion", PASTEL_GREEN, BORDER_GREEN),
             ("Almacenamiento Local", "AsyncStorage particionado seguro en\ndispositivo movil para Snapshot", PASTEL_GRAY, BORDER_GRAY),
         ],
         "Persistencia fisica garantizada con volumenes Docker NVMe y constraints de dominio SQL"),
    ]

    for (ly, lh, bg_col, border_col, title_col, layer_title, sub_boxes, bottom_note) in layers:
        # Contenedor de capa
        layer_card = FancyBboxPatch(
            (0.20, ly), 9.60, lh,
            boxstyle="round,pad=0.03,rounding_size=0.09",
            facecolor=bg_col,
            edgecolor=border_col,
            linewidth=1.3,
        )
        ax.add_patch(layer_card)

        # Header de capa
        assert_clean_text(layer_title)
        ax.text(0.38, ly + lh - 0.22, layer_title, fontsize=7.2, fontweight="bold", color=title_col)

        # Sub-bloques (3 columnas)
        bx_w = 3.00
        bx_h = 1.05
        bx_y = ly + 0.48
        start_x = 0.38
        gap_x = 0.18

        for idx, (b_title, b_desc, b_bg, b_stroke) in enumerate(sub_boxes):
            bx = start_x + idx * (bx_w + gap_x)
            sbox = FancyBboxPatch(
                (bx, bx_y), bx_w, bx_h,
                boxstyle="round,pad=0.02,rounding_size=0.06",
                facecolor=BG_WHITE,
                edgecolor=b_stroke,
                linewidth=1.1,
            )
            ax.add_patch(sbox)
            assert_clean_text(b_title)
            assert_clean_text(b_desc)
            ax.text(bx + bx_w / 2, bx_y + bx_h - 0.22, b_title, ha="center", va="center",
                    fontsize=6.5, fontweight="bold", color=title_col)
            ax.text(bx + bx_w / 2, bx_y + 0.38, b_desc, ha="center", va="center",
                    fontsize=5.6, color=TEXT_MAIN, linespacing=1.2)

        # Nota al pie de capa
        assert_clean_text(bottom_note)
        ax.text(0.38, ly + 0.22, bottom_note, fontsize=5.8, style="italic", color=title_col)

    # Flechas verticales de interaccion entre capas
    arrow_y_pairs = [(7.45, 7.20), (5.05, 4.80), (2.65, 2.40)]
    arrow_labels = [
        "Invocacion en memoria (0 ms) / Despacho de mutaciones",
        "HTTPS POST /api/sync (Lote ClientAction[]) / Token JWT",
        "Conexiones nativas TCP pg con withTx / Persistencia SQL",
    ]
    for idx, (y_top, y_bot) in enumerate(arrow_y_pairs):
        ax.annotate(
            "",
            xy=(5.00, y_bot), xytext=(5.00, y_top),
            arrowprops=dict(arrowstyle="<|-|>", color=NAVY_INSTITUTIONAL, lw=1.4, mutation_scale=10),
        )

    return save_and_verify(fig, out_dir / "figura_04.png")


# ============================================================================
# FIGURA 05: Diagrama de Actividad de Registro de Labores Offline
# ============================================================================
def generate_figura_05(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 5: Diagrama de actividad UML del registro de labores de campo offline.
    Swimlanes: Productor Agrícola, Aplicación Móvil, Memoria Local / AsyncStorage.
    """
    fig, ax = plt.subplots(figsize=(6.5, 6.4), dpi=300)
    fig.patch.set_facecolor(BG_WHITE)
    ax.set_facecolor(BG_WHITE)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 10)
    ax.axis("off")

    # Contenedor exterior
    outer = FancyBboxPatch(
        (0.15, 0.15), 9.70, 9.70,
        boxstyle="round,pad=0.03,rounding_size=0.10",
        facecolor=BG_WHITE,
        edgecolor="#C9DED2",
        linewidth=1.3,
    )
    ax.add_patch(outer)

    # 3 Carriles (Swimlanes)
    # Carril 1: Productor (0.2 a 3.4)
    # Carril 2: App Movil (3.4 a 6.7)
    # Carril 3: AsyncStorage (6.7 a 9.7)
    ax.plot([3.40, 3.40], [0.30, 9.30], color="#D2D8D2", lw=1.2, ls="--")
    ax.plot([6.70, 6.70], [0.30, 9.30], color="#D2D8D2", lw=1.2, ls="--")

    # Cabeceras de carriles
    def draw_lane_header(x1, x2, title, bg_col, tcol):
        assert_clean_text(title)
        pill = FancyBboxPatch(
            (x1 + 0.10, 9.30), (x2 - x1) - 0.20, 0.45,
            boxstyle="round,pad=0.02,rounding_size=0.08",
            facecolor=bg_col,
            edgecolor=tcol,
            linewidth=1.2,
        )
        ax.add_patch(pill)
        ax.text((x1 + x2) / 2, 9.52, title, ha="center", va="center",
                fontsize=7.2, fontweight="bold", color=tcol)

    draw_lane_header(0.20, 3.40, "Productor Agricola (Campo)", PASTEL_GREEN, GREEN_DARK)
    draw_lane_header(3.40, 6.70, "Aplicacion Movil (Expo)", PASTEL_BLUE, NAVY_INSTITUTIONAL)
    draw_lane_header(6.70, 9.70, "Almacenamiento Local (AsyncStorage)", PASTEL_PURPLE, "#4A148C")

    # Helper para dibujar accion de actividad
    def draw_act(cx: float, cy: float, w: float, h: float, text: str, bg_col: str, stroke: str, tcol: str):
        assert_clean_text(text)
        b = FancyBboxPatch(
            (cx - w / 2, cy - h / 2), w, h,
            boxstyle="round,pad=0.02,rounding_size=0.10",
            facecolor=bg_col,
            edgecolor=stroke,
            linewidth=1.2,
        )
        ax.add_patch(b)
        ax.text(cx, cy, text, ha="center", va="center", fontsize=6.2, color=tcol, linespacing=1.2)

    # Helper para dibujar rombo de decision
    def draw_diamond(cx: float, cy: float, w: float, h: float, text: str):
        assert_clean_text(text)
        pts = [[cx, cy + h / 2], [cx + w / 2, cy], [cx, cy - h / 2], [cx - w / 2, cy]]
        p = Polygon(pts, closed=True, facecolor=PASTEL_AMBER, edgecolor=BORDER_AMBER, lw=1.2)
        ax.add_patch(p)
        ax.text(cx, cy, text, ha="center", va="center", fontsize=5.8, fontweight="bold", color="#7C2D12")

    # FLUJO EN CARRIL 1 (Productor)
    # Nodo de inicio
    ax.add_patch(Circle((1.80, 8.95), 0.15, facecolor="#232B25", edgecolor="none"))

    # Paso 1: Seleccionar lote
    ax.annotate("", xy=(1.80, 8.45), xytext=(1.80, 8.80),
                arrowprops=dict(arrowstyle="-|>", color=TEXT_MAIN, lw=1.3, mutation_scale=10))
    draw_act(1.80, 8.20, 2.60, 0.48, "Seleccionar parcela y lote\ngeorreferenciado (LOTE-AND-XXX)", PASTEL_GREEN, BORDER_GREEN, GREEN_DARK)

    # Paso 2: Elegir labor
    ax.annotate("", xy=(1.80, 7.65), xytext=(1.80, 7.95),
                arrowprops=dict(arrowstyle="-|>", color=TEXT_MAIN, lw=1.3, mutation_scale=10))
    draw_act(1.80, 7.40, 2.60, 0.48, "Elegir labor agronomica\n(Riego, Poda, Fertilizacion...)", PASTEL_GREEN, BORDER_GREEN, GREEN_DARK)

    # Paso 3: Ingresar datos
    ax.annotate("", xy=(1.80, 6.85), xytext=(1.80, 7.15),
                arrowprops=dict(arrowstyle="-|>", color=TEXT_MAIN, lw=1.3, mutation_scale=10))
    draw_act(1.80, 6.60, 2.60, 0.48, "Ingresar fecha de labor, dosis,\nnotas tecnicas y fotografia", PASTEL_GREEN, BORDER_GREEN, GREEN_DARK)

    # Rombo: ¿Labor es Cosecha?
    ax.annotate("", xy=(1.80, 6.05), xytext=(1.80, 6.35),
                arrowprops=dict(arrowstyle="-|>", color=TEXT_MAIN, lw=1.3, mutation_scale=10))
    draw_diamond(1.80, 5.75, 2.10, 0.58, "Es labor\nCOSECHA?")

    # Rama Si de cosecha: materia seca
    ax.annotate("", xy=(0.85, 5.15), xytext=(0.85, 5.75),
                arrowprops=dict(arrowstyle="-|>", color=TEXT_MAIN, lw=1.2, mutation_scale=9))
    ax.plot([1.25, 0.85], [5.75, 5.75], color=TEXT_MAIN, lw=1.2)
    ax.text(0.95, 5.85, "Si", fontsize=5.8, fontweight="bold", color=BORDER_AMBER)
    draw_act(0.85, 4.90, 1.45, 0.48, "Ingresar % de\nmateria seca", PASTEL_AMBER, BORDER_AMBER, "#7C2D12")

    # Evaluacion RN-03
    draw_diamond(0.85, 4.05, 1.45, 0.58, "Materia seca\n>= 21.5%?")
    ax.annotate("", xy=(0.85, 4.35), xytext=(0.85, 4.65),
                arrowprops=dict(arrowstyle="-|>", color=TEXT_MAIN, lw=1.2, mutation_scale=9))

    # Ramas RN-03
    draw_act(0.50, 3.15, 0.78, 0.45, "Apto para\nExportacion", PASTEL_GREEN, BORDER_GREEN, GREEN_DARK)
    draw_act(1.30, 3.15, 0.78, 0.45, "Mercado\nNacional", PASTEL_GRAY, BORDER_GRAY, TEXT_MAIN)
    ax.plot([0.50, 0.50], [3.75, 3.40], color=TEXT_MAIN, lw=1.1)
    ax.plot([0.85, 0.50], [3.75, 3.75], color=TEXT_MAIN, lw=1.1)
    ax.text(0.55, 3.82, "Si", fontsize=5.4, color=BORDER_GREEN)
    ax.plot([1.30, 1.30], [3.75, 3.40], color=TEXT_MAIN, lw=1.1)
    ax.plot([0.85, 1.30], [3.75, 3.75], color=TEXT_MAIN, lw=1.1)
    ax.text(1.15, 3.82, "No", fontsize=5.4, color=BORDER_GRAY)

    # Union de ramas de cosecha hacia validacion de fecha
    ax.plot([0.50, 0.50, 1.80], [2.90, 2.65, 2.65], color=TEXT_MAIN, lw=1.1)
    ax.plot([1.30, 1.30, 1.80], [2.90, 2.65, 2.65], color=TEXT_MAIN, lw=1.1)

    # Rama No de cosecha (baja directo)
    ax.plot([1.80, 1.80], [5.45, 2.65], color=TEXT_MAIN, lw=1.2)
    ax.text(1.90, 5.35, "No", fontsize=5.8, fontweight="bold", color=TEXT_MUTED)

    # Validacion RN-02: Fecha no futura
    draw_diamond(1.80, 2.30, 2.30, 0.58, "Fecha <= hoy en\nAmerica/Lima? (RN-02)")
    ax.annotate("", xy=(1.80, 2.60), xytext=(1.80, 2.65),
                arrowprops=dict(arrowstyle="-|>", color=TEXT_MAIN, lw=1.2, mutation_scale=9))

    # Rama No (RN-02 falla): bucle de error
    ax.plot([2.95, 3.20, 3.20, 3.10], [2.30, 2.30, 6.60, 6.60], color=CRIMSON_SANITY, lw=1.1, ls=":")
    ax.annotate("", xy=(3.10, 6.60), xytext=(3.15, 6.60),
                arrowprops=dict(arrowstyle="-|>", color=CRIMSON_SANITY, lw=1.1, mutation_scale=8))
    ax.text(3.10, 4.45, "No: Error semantico", ha="center", va="center", rotation=90,
            fontsize=5.4, fontweight="bold", color=CRIMSON_SANITY)

    # Rama Si (RN-02 pasa): Pasa a Carril 2 (App Movil)
    ax.plot([1.80, 1.80, 5.05], [2.00, 1.65, 1.65], color=TEXT_MAIN, lw=1.2)
    ax.text(1.90, 1.80, "Si", fontsize=5.8, fontweight="bold", color=BORDER_GREEN)

    # FLUJO EN CARRIL 2 (App Movil)
    ax.annotate("", xy=(5.05, 7.80), xytext=(5.05, 1.65),
                arrowprops=dict(arrowstyle="-|>", color=NAVY_INSTITUTIONAL, lw=1.3, mutation_scale=10))
    # Accion: Generar ClientAction
    draw_act(5.05, 8.10, 2.80, 0.55, "Generar ClientAction con UUID v4\ne incluir metadatos de presencia", PASTEL_BLUE, BORDER_BLUE, NAVY_INSTITUTIONAL)

    # Accion: applyOutbox (0 ms)
    ax.annotate("", xy=(5.05, 7.05), xytext=(5.05, 7.80),
                arrowprops=dict(arrowstyle="-|>", color=NAVY_INSTITUTIONAL, lw=1.3, mutation_scale=10))
    draw_act(5.05, 6.75, 2.80, 0.55, "Ejecutar applyOutbox(snapshot, outbox)\nen memoria (0 ms latencia)", PASTEL_GREEN, BORDER_GREEN, GREEN_DARK)

    # Accion: Actualizar UI
    ax.annotate("", xy=(5.05, 5.75), xytext=(5.05, 6.45),
                arrowprops=dict(arrowstyle="-|>", color=NAVY_INSTITUTIONAL, lw=1.3, mutation_scale=10))
    draw_act(5.05, 5.45, 2.80, 0.55, "Actualizar interfaz instantanea\nen cuaderno de campo digital", PASTEL_BLUE, BORDER_BLUE, NAVY_INSTITUTIONAL)

    # FLUJO EN CARRIL 3 (AsyncStorage)
    # Persistir en Outbox
    ax.plot([5.05, 8.20, 8.20], [6.45, 6.45, 5.75], color=PURPLE_PRUNING, lw=1.2)
    ax.annotate("", xy=(8.20, 5.75), xytext=(8.20, 6.00),
                arrowprops=dict(arrowstyle="-|>", color=PURPLE_PRUNING, lw=1.2, mutation_scale=9))
    draw_act(8.20, 5.45, 2.70, 0.55, "Persistir ClientAction en outbox\nde AsyncStorage seguro", PASTEL_PURPLE, BORDER_PURPLE, "#4A148C")

    # Retorno al Productor
    ax.plot([5.05, 5.05, 1.80], [5.15, 0.95, 0.95], color=GREEN_BOTANICAL, lw=1.2)
    ax.annotate("", xy=(1.80, 0.95), xytext=(2.20, 0.95),
                arrowprops=dict(arrowstyle="-|>", color=GREEN_BOTANICAL, lw=1.2, mutation_scale=9))
    draw_act(1.80, 0.95, 2.60, 0.48, "Visualizar labor registrada\ncon badge 'Pendiente de sincronizar'", PASTEL_GREEN, BORDER_GREEN, GREEN_DARK)

    # Nodo final (Bullseye)
    ax.annotate("", xy=(1.80, 0.45), xytext=(1.80, 0.70),
                arrowprops=dict(arrowstyle="-|>", color=TEXT_MAIN, lw=1.2, mutation_scale=9))
    ax.add_patch(Circle((1.80, 0.38), 0.16, facecolor=BG_WHITE, edgecolor=TEXT_MAIN, lw=1.4))
    ax.add_patch(Circle((1.80, 0.38), 0.10, facecolor=TEXT_MAIN, edgecolor="none"))

    return save_and_verify(fig, out_dir / "figura_05.png")


# ============================================================================
# FIGURA 06: Diagrama de Actividad de Sincronización con Savepoints y Snapshot
# ============================================================================
def generate_figura_06(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 6: Diagrama de actividad UML del ciclo de sincronización transaccional
    por lotes con Savepoints y regeneración de Snapshot canónico.
    """
    fig, ax = plt.subplots(figsize=(6.5, 6.4), dpi=300)
    fig.patch.set_facecolor(BG_WHITE)
    ax.set_facecolor(BG_WHITE)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 10)
    ax.axis("off")

    outer = FancyBboxPatch(
        (0.15, 0.15), 9.70, 9.70,
        boxstyle="round,pad=0.03,rounding_size=0.10",
        facecolor=BG_WHITE,
        edgecolor="#C9DED2",
        linewidth=1.3,
    )
    ax.add_patch(outer)

    # 4 Columnas
    # Col 1: Cliente Movil (0.2 a 2.6)
    # Col 2: Canal de Red (2.6 a 5.0)
    # Col 3: Backend VPS Hono (5.0 a 7.4)
    # Col 4: PostgreSQL 17 (7.4 a 9.8)
    ax.plot([2.60, 2.60], [0.30, 9.30], color="#D2D8D2", lw=1.1, ls="--")
    ax.plot([5.00, 5.00], [0.30, 9.30], color="#D2D8D2", lw=1.1, ls="--")
    ax.plot([7.40, 7.40], [0.30, 9.30], color="#D2D8D2", lw=1.1, ls="--")

    # Cabeceras
    def draw_col_hdr(x1, x2, title, bg_col, tcol):
        assert_clean_text(title)
        pill = FancyBboxPatch(
            (x1 + 0.08, 9.30), (x2 - x1) - 0.16, 0.45,
            boxstyle="round,pad=0.02,rounding_size=0.08",
            facecolor=bg_col,
            edgecolor=tcol,
            linewidth=1.2,
        )
        ax.add_patch(pill)
        ax.text((x1 + x2) / 2, 9.52, title, ha="center", va="center",
                fontsize=6.8, fontweight="bold", color=tcol)

    draw_col_hdr(0.20, 2.60, "Cliente Movil (Outbox)", PASTEL_GREEN, GREEN_DARK)
    draw_col_hdr(2.60, 5.00, "Canal de Red (HTTP)", PASTEL_AMBER, "#7C2D12")
    draw_col_hdr(5.00, 7.40, "Backend VPS (Hono)", PASTEL_BLUE, NAVY_INSTITUTIONAL)
    draw_col_hdr(7.40, 9.80, "PostgreSQL 17 (Transaccion)", PASTEL_PURPLE, "#4A148C")

    # Helper actividad
    def draw_node(cx: float, cy: float, w: float, h: float, text: str, bg_col: str, stroke: str, tcol: str):
        assert_clean_text(text)
        b = FancyBboxPatch(
            (cx - w / 2, cy - h / 2), w, h,
            boxstyle="round,pad=0.02,rounding_size=0.08",
            facecolor=bg_col,
            edgecolor=stroke,
            linewidth=1.1,
        )
        ax.add_patch(b)
        ax.text(cx, cy, text, ha="center", va="center", fontsize=5.8, color=tcol, linespacing=1.2)

    # Helper rombo
    def draw_dm(cx: float, cy: float, w: float, h: float, text: str):
        assert_clean_text(text)
        pts = [[cx, cy + h / 2], [cx + w / 2, cy], [cx, cy - h / 2], [cx - w / 2, cy]]
        p = Polygon(pts, closed=True, facecolor=PASTEL_AMBER, edgecolor=BORDER_AMBER, lw=1.1)
        ax.add_patch(p)
        ax.text(cx, cy, text, ha="center", va="center", fontsize=5.6, fontweight="bold", color="#7C2D12")

    # FLUJO
    # Inicio en Col 1
    ax.add_patch(Circle((1.40, 8.95), 0.14, facecolor="#232B25", edgecolor="none"))

    # Deteccion de red
    ax.annotate("", xy=(1.40, 8.45), xytext=(1.40, 8.80),
                arrowprops=dict(arrowstyle="-|>", color=TEXT_MAIN, lw=1.2, mutation_scale=9))
    draw_node(1.40, 8.20, 2.15, 0.45, "Detector de conectividad\nidentifica red online", PASTEL_GREEN, BORDER_GREEN, GREEN_DARK)

    # Rombo: ¿outbox > 0?
    ax.annotate("", xy=(1.40, 7.60), xytext=(1.40, 7.95),
                arrowprops=dict(arrowstyle="-|>", color=TEXT_MAIN, lw=1.2, mutation_scale=9))
    draw_dm(1.40, 7.35, 1.80, 0.50, "outbox.length > 0?")

    # Rama No: Fin
    ax.plot([2.30, 2.45, 2.45], [7.35, 7.35, 6.95], color=TEXT_MUTED, lw=1.1)
    ax.annotate("", xy=(2.45, 6.85), xytext=(2.45, 6.95),
                arrowprops=dict(arrowstyle="-|>", color=TEXT_MUTED, lw=1.1, mutation_scale=8))
    ax.text(2.35, 7.45, "No", fontsize=5.4, color=TEXT_MUTED)
    ax.add_patch(Circle((2.45, 6.75), 0.12, facecolor=BG_WHITE, edgecolor=TEXT_MAIN, lw=1.2))
    ax.add_patch(Circle((2.45, 6.75), 0.07, facecolor=TEXT_MAIN, edgecolor="none"))

    # Rama Si: Empaquetar
    ax.annotate("", xy=(1.40, 6.70), xytext=(1.40, 7.10),
                arrowprops=dict(arrowstyle="-|>", color=TEXT_MAIN, lw=1.2, mutation_scale=9))
    ax.text(1.50, 6.92, "Si", fontsize=5.6, fontweight="bold", color=BORDER_GREEN)
    draw_node(1.40, 6.45, 2.15, 0.45, "Empaquetar lote de acciones:\n{ actions: ClientAction[] }", PASTEL_GREEN, BORDER_GREEN, GREEN_DARK)

    # Col 2: Envio POST /api/sync
    ax.annotate("", xy=(3.80, 6.45), xytext=(2.50, 6.45),
                arrowprops=dict(arrowstyle="-|>", color=HARVEST_OCHRE, lw=1.3, mutation_scale=10))
    draw_node(3.80, 6.45, 2.15, 0.45, "POST /api/sync\n(Bearer JWT + payload)", PASTEL_AMBER, BORDER_AMBER, "#7C2D12")

    # Col 3: Hono valida JWT y Zod
    ax.annotate("", xy=(6.20, 6.45), xytext=(4.90, 6.45),
                arrowprops=dict(arrowstyle="-|>", color=NAVY_INSTITUTIONAL, lw=1.3, mutation_scale=10))
    draw_node(6.20, 6.45, 2.15, 0.45, "Validar token JWT\ny contrato Zod del lote", PASTEL_BLUE, BORDER_BLUE, NAVY_INSTITUTIONAL)

    # Col 4: withTx abre transaccion
    ax.annotate("", xy=(8.60, 6.45), xytext=(7.30, 6.45),
                arrowprops=dict(arrowstyle="-|>", color=PURPLE_PRUNING, lw=1.3, mutation_scale=10))
    draw_node(8.60, 6.45, 2.15, 0.45, "Abrir transaccion atomica:\nwithTx(async client => ...)", PASTEL_PURPLE, BORDER_PURPLE, "#4A148C")

    # CAJA GRUPAL: Loop por cada accion con Savepoint (Col 4)
    loop_box = FancyBboxPatch(
        (7.45, 3.10), 2.30, 2.95,
        boxstyle="round,pad=0.02,rounding_size=0.06",
        facecolor="#FCF8FE",
        edgecolor=BORDER_PURPLE,
        linewidth=1.1,
        linestyle="--",
    )
    ax.add_patch(loop_box)
    ax.text(8.60, 5.92, "Para cada action[i] en lote:", ha="center", va="center",
            fontsize=5.8, fontweight="bold", color="#4A148C")

    # Savepoint
    draw_node(8.60, 5.55, 2.05, 0.40, "SAVEPOINT action_sp_{i}", PASTEL_PURPLE, BORDER_PURPLE, "#4A148C")

    # Deduplicacion check
    draw_dm(8.60, 4.90, 1.95, 0.45, "Existe action.id en\napplied_actions?")
    ax.annotate("", xy=(8.60, 5.15), xytext=(8.60, 5.35),
                arrowprops=dict(arrowstyle="-|>", color=TEXT_MAIN, lw=1.1, mutation_scale=8))

    # Rama Si (Deduplicada): Registra ok: true sin insertar
    ax.plot([7.60, 6.20], [4.90, 4.90], color=BORDER_GREEN, lw=1.2)
    ax.annotate("", xy=(6.20, 4.90), xytext=(6.50, 4.90),
                arrowprops=dict(arrowstyle="-|>", color=BORDER_GREEN, lw=1.2, mutation_scale=8))
    ax.text(7.35, 5.02, "Si", fontsize=5.4, fontweight="bold", color=BORDER_GREEN)
    draw_node(6.20, 4.90, 2.15, 0.40, "Registrar ok: true\n(Deduplicada, no re-insertar)", PASTEL_GREEN, BORDER_GREEN, GREEN_DARK)

    # Rama No (Inedita): Ejecutar mutacion
    ax.annotate("", xy=(8.60, 4.25), xytext=(8.60, 4.65),
                arrowprops=dict(arrowstyle="-|>", color=TEXT_MAIN, lw=1.1, mutation_scale=8))
    ax.text(8.70, 4.48, "No", fontsize=5.4, fontweight="bold", color=TEXT_MUTED)
    draw_node(8.60, 4.05, 2.05, 0.40, "Ejecutar mutacion SQL\n(INSERT / UPDATE)", PASTEL_PURPLE, BORDER_PURPLE, "#4A148C")

    # Insercion en applied_actions
    draw_node(8.60, 3.35, 2.05, 0.38, "INSERT applied_actions\ny confirmar ok: true", PASTEL_GREEN, BORDER_GREEN, GREEN_DARK)
    ax.annotate("", xy=(8.60, 3.55), xytext=(8.60, 3.85),
                arrowprops=dict(arrowstyle="-|>", color=TEXT_MAIN, lw=1.1, mutation_scale=8))

    # Salida del loop: Regenerar Snapshot y COMMIT
    draw_node(8.60, 2.45, 2.15, 0.45, "Regenerar Snapshot canónico\ny COMMIT TRANSACTION", PASTEL_PURPLE, BORDER_PURPLE, "#4A148C")
    ax.annotate("", xy=(8.60, 2.70), xytext=(8.60, 3.10),
                arrowprops=dict(arrowstyle="-|>", color=PURPLE_PRUNING, lw=1.2, mutation_scale=9))

    # Retorno HTTP 200 OK
    ax.plot([8.60, 3.80], [2.20, 2.20], color=HARVEST_OCHRE, lw=1.2)
    ax.annotate("", xy=(3.80, 2.20), xytext=(4.20, 2.20),
                arrowprops=dict(arrowstyle="-|>", color=HARVEST_OCHRE, lw=1.2, mutation_scale=9))
    draw_node(3.80, 2.20, 2.15, 0.45, "HTTP 200 OK con\n{ results, snapshot }", PASTEL_AMBER, BORDER_AMBER, "#7C2D12")

    # Cliente purga outbox
    ax.annotate("", xy=(1.40, 2.20), xytext=(2.70, 2.20),
                arrowprops=dict(arrowstyle="-|>", color=GREEN_BOTANICAL, lw=1.2, mutation_scale=9))
    draw_node(1.40, 2.20, 2.15, 0.45, "Purgar de outbox solo las\nacciones con ok: true", PASTEL_GREEN, BORDER_GREEN, GREEN_DARK)

    # Cliente actualiza AsyncStorage
    ax.annotate("", xy=(1.40, 1.45), xytext=(1.40, 1.95),
                arrowprops=dict(arrowstyle="-|>", color=GREEN_BOTANICAL, lw=1.2, mutation_scale=9))
    draw_node(1.40, 1.25, 2.15, 0.45, "Guardar nuevo Snapshot en\nAsyncStorage (agro_snap_v1_{dni})", PASTEL_GREEN, BORDER_GREEN, GREEN_DARK)

    # Cliente reconcilia vista
    ax.annotate("", xy=(1.40, 0.65), xytext=(1.40, 1.00),
                arrowprops=dict(arrowstyle="-|>", color=GREEN_BOTANICAL, lw=1.2, mutation_scale=9))
    draw_node(1.40, 0.50, 2.15, 0.36, "Reconciliar vista optimista", PASTEL_GREEN, BORDER_GREEN, GREEN_DARK)

    # Final
    ax.add_patch(Circle((1.40, 0.22), 0.12, facecolor=BG_WHITE, edgecolor=TEXT_MAIN, lw=1.2))
    ax.add_patch(Circle((1.40, 0.22), 0.07, facecolor=TEXT_MAIN, edgecolor="none"))

    return save_and_verify(fig, out_dir / "figura_06.png")


# ============================================================================
# FIGURA 07: Diagrama de Secuencia de Autenticación y Snapshot Particionado
# ============================================================================
def generate_figura_07(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 7: Diagrama de secuencia UML de autenticación JWT y carga de Snapshot.
    5 Lifelines: Productor, login.tsx, Hono Auth, PostgreSQL 17, AsyncStorage.
    """
    fig, ax = plt.subplots(figsize=(6.5, 5.0), dpi=300)
    fig.patch.set_facecolor(BG_WHITE)
    ax.set_facecolor(BG_WHITE)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 10)
    ax.axis("off")

    outer = FancyBboxPatch(
        (0.12, 0.12), 9.76, 9.76,
        boxstyle="round,pad=0.03,rounding_size=0.10",
        facecolor="#FCFDFD",
        edgecolor="#C9DED2",
        linewidth=1.3,
    )
    ax.add_patch(outer)

    # 5 Lifelines
    lifelines = [
        (0.95, "Productor\n(Usuario)", PASTEL_GREEN, BORDER_GREEN, GREEN_DARK),
        (2.80, "Cliente Movil\n(login.tsx)", PASTEL_BLUE, BORDER_BLUE, NAVY_INSTITUTIONAL),
        (5.00, "Hono Auth\nController", PASTEL_AMBER, BORDER_AMBER, "#7C2D12"),
        (7.30, "Base de Datos\nPostgreSQL 17", PASTEL_PURPLE, BORDER_PURPLE, "#4A148C"),
        (9.15, "AsyncStorage\n(agro_snap_v1)", PASTEL_GRAY, BORDER_GRAY, TEXT_MAIN),
    ]

    for (lx, name, bg_col, stroke, tcol) in lifelines:
        assert_clean_text(name)
        # Cabecera de Lifeline
        box = FancyBboxPatch(
            (lx - 0.70, 9.15), 1.40, 0.58,
            boxstyle="round,pad=0.02,rounding_size=0.06",
            facecolor=bg_col,
            edgecolor=stroke,
            linewidth=1.2,
        )
        ax.add_patch(box)
        ax.text(lx, 9.44, name, ha="center", va="center", fontsize=6.2, fontweight="bold", color=tcol)

        # Linea de vida vertical discontinua
        ax.plot([lx, lx], [0.45, 9.15], color="#B0BEC5", lw=1.1, ls="--")

    # Helper para mensaje sincrono (solido con flecha llena)
    def msg_sync(x1: float, x2: float, y: float, num_text: str, col: str = NAVY_INSTITUTIONAL):
        assert_clean_text(num_text)
        ax.annotate(
            "",
            xy=(x2, y), xytext=(x1, y),
            arrowprops=dict(arrowstyle="-|>", color=col, lw=1.2, mutation_scale=10),
        )
        ax.text((x1 + x2) / 2, y + 0.12, num_text, ha="center", va="bottom",
                fontsize=5.8, fontweight="bold", color=col)

    # Helper para respuesta asincrona / retorno (discontinuo)
    def msg_ret(x1: float, x2: float, y: float, num_text: str, col: str = "#455A64"):
        assert_clean_text(num_text)
        ax.annotate(
            "",
            xy=(x2, y), xytext=(x1, y),
            arrowprops=dict(arrowstyle="-|>", color=col, lw=1.1, ls="--", mutation_scale=9),
        )
        ax.text((x1 + x2) / 2, y + 0.12, num_text, ha="center", va="bottom",
                fontsize=5.6, style="italic", color=col)

    # Helper para auto-llamada (self-message)
    def msg_self(x: float, y: float, num_text: str, col: str = "#7C2D12"):
        assert_clean_text(num_text)
        ax.plot([x, x + 0.50, x + 0.50, x], [y, y, y - 0.35, y - 0.35], color=col, lw=1.1)
        ax.annotate(
            "",
            xy=(x, y - 0.35), xytext=(x + 0.10, y - 0.35),
            arrowprops=dict(arrowstyle="-|>", color=col, lw=1.1, mutation_scale=8),
        )
        ax.text(x + 0.58, y - 0.18, num_text, ha="left", va="center",
                fontsize=5.6, fontweight="bold", color=col)

    # Barra de activacion
    def draw_activation(x: float, y1: float, y2: float, col: str):
        ax.add_patch(Rectangle((x - 0.06, y2), 0.12, y1 - y2, facecolor=BG_WHITE, edgecolor=col, lw=0.9))

    draw_activation(0.95, 8.80, 0.60, BORDER_GREEN)
    draw_activation(2.80, 8.65, 0.70, BORDER_BLUE)
    draw_activation(5.00, 8.10, 2.30, BORDER_AMBER)
    draw_activation(7.30, 7.60, 3.60, BORDER_PURPLE)
    draw_activation(9.15, 2.10, 1.20, BORDER_GRAY)

    # PASOS DE LA SECUENCIA
    # 1. Productor ingresa DNI y pass
    msg_sync(0.95, 2.80, 8.65, "1: Ingresar DNI (8 digitos) y contrasena", GREEN_DARK)

    # 2. Cliente envia login
    msg_sync(2.80, 5.00, 8.05, "2: POST /api/auth/login { dni, password }", NAVY_INSTITUTIONAL)

    # 3. Hono busca usuario por DNI
    msg_sync(5.00, 7.30, 7.45, "3: SELECT * FROM users WHERE dni = $1", NAVY_INSTITUTIONAL)

    # 4. PostgreSQL responde registro
    msg_ret(7.30, 5.00, 6.85, "4: Devuelve usuario con password_hash y rol", PURPLE_PRUNING)

    # 5. Hono compara bcrypt
    msg_self(5.00, 6.45, "5: bcrypt.compare(pass, hash) (>= 10 rondas)", "#7C2D12")

    # 6. Hono firma JWT
    msg_self(5.00, 5.75, "6: Firmar JWT { sub, role, dni, producer_id }", "#7C2D12")

    # 7. Hono consulta parcelas y lotes del productor
    msg_sync(5.00, 7.30, 4.95, "7: SELECT parcelas, lotes WHERE producer_id = $1", NAVY_INSTITUTIONAL)

    # 8. PostgreSQL devuelve datos de dominio
    msg_ret(7.30, 5.00, 4.35, "8: Retorna entidades particionadas", PURPLE_PRUNING)

    # 9. Hono ensambla Snapshot canónico
    msg_self(5.00, 3.95, "9: Ensamblar Snapshot canónico inicial", "#7C2D12")

    # 10. Hono responde 200 OK con token y snapshot
    msg_ret(5.00, 2.80, 3.10, "10: HTTP 200 OK { token, user, snapshot }", GREEN_BOTANICAL)

    # 11. Cliente persiste JWT
    msg_sync(2.80, 9.15, 2.45, "11: setItem('agro_jwt_token', token)", STEEL_BLUE)

    # 12. Cliente persiste Snapshot particionado
    msg_sync(2.80, 9.15, 1.85, "12: setItem('agro_snap_v1_' + dni, JSON.stringify(snapshot))", STEEL_BLUE)

    # 13. AsyncStorage confirma persistencia
    msg_ret(9.15, 2.80, 1.35, "13: Confirmacion de persistencia en disco", "#546E7A")

    # 14. Cliente redirige y muestra datos en 0 ms
    msg_ret(2.80, 0.95, 0.85, "14: Redirigir a consola: renderizado instantaneo en 0 ms", GREEN_DARK)

    return save_and_verify(fig, out_dir / "figura_07.png")


# ============================================================================
# FIGURA 08: Diagrama de Secuencia de Sincronización con Deduplicación
# ============================================================================
def generate_figura_08(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 8: Diagrama de secuencia UML de sincronización por lotes con deduplicación
    idempotente en applied_actions y Savepoints transaccionales.
    """
    fig, ax = plt.subplots(figsize=(6.5, 5.4), dpi=300)
    fig.patch.set_facecolor(BG_WHITE)
    ax.set_facecolor(BG_WHITE)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 10)
    ax.axis("off")

    outer = FancyBboxPatch(
        (0.12, 0.12), 9.76, 9.76,
        boxstyle="round,pad=0.03,rounding_size=0.10",
        facecolor="#FCFDFD",
        edgecolor="#C9DED2",
        linewidth=1.3,
    )
    ax.add_patch(outer)

    # 5 Lifelines
    lifelines = [
        (0.95, "Cliente Movil\n(Outbox Engine)", PASTEL_GREEN, BORDER_GREEN, GREEN_DARK),
        (2.80, "Sync Router\n(Hono VPS)", PASTEL_BLUE, BORDER_BLUE, NAVY_INSTITUTIONAL),
        (5.00, "Transactor\n(withTx Pool)", PASTEL_AMBER, BORDER_AMBER, "#7C2D12"),
        (7.30, "Tabla\napplied_actions", PASTEL_PURPLE, BORDER_PURPLE, "#4A148C"),
        (9.15, "Tablas Dominio\n(activities/lots)", PASTEL_TEAL, BORDER_TEAL, "#004D40"),
    ]

    for (lx, name, bg_col, stroke, tcol) in lifelines:
        assert_clean_text(name)
        box = FancyBboxPatch(
            (lx - 0.70, 9.15), 1.40, 0.58,
            boxstyle="round,pad=0.02,rounding_size=0.06",
            facecolor=bg_col,
            edgecolor=stroke,
            linewidth=1.2,
        )
        ax.add_patch(box)
        ax.text(lx, 9.44, name, ha="center", va="center", fontsize=6.2, fontweight="bold", color=tcol)
        ax.plot([lx, lx], [0.35, 9.15], color="#B0BEC5", lw=1.1, ls="--")

    # Helpers
    def msg_sync(x1: float, x2: float, y: float, num_text: str, col: str = NAVY_INSTITUTIONAL):
        assert_clean_text(num_text)
        ax.annotate(
            "",
            xy=(x2, y), xytext=(x1, y),
            arrowprops=dict(arrowstyle="-|>", color=col, lw=1.2, mutation_scale=10),
        )
        ax.text((x1 + x2) / 2, y + 0.11, num_text, ha="center", va="bottom",
                fontsize=5.8, fontweight="bold", color=col)

    def msg_ret(x1: float, x2: float, y: float, num_text: str, col: str = "#455A64"):
        assert_clean_text(num_text)
        ax.annotate(
            "",
            xy=(x2, y), xytext=(x1, y),
            arrowprops=dict(arrowstyle="-|>", color=col, lw=1.1, ls="--", mutation_scale=9),
        )
        ax.text((x1 + x2) / 2, y + 0.11, num_text, ha="center", va="bottom",
                fontsize=5.6, style="italic", color=col)

    def msg_self(x: float, y: float, num_text: str, col: str = "#7C2D12"):
        assert_clean_text(num_text)
        ax.plot([x, x + 0.45, x + 0.45, x], [y, y, y - 0.30, y - 0.30], color=col, lw=1.1)
        ax.annotate(
            "",
            xy=(x, y - 0.30), xytext=(x + 0.10, y - 0.30),
            arrowprops=dict(arrowstyle="-|>", color=col, lw=1.1, mutation_scale=8),
        )
        ax.text(x + 0.52, y - 0.15, num_text, ha="left", va="center",
                fontsize=5.6, fontweight="bold", color=col)

    # PASOS
    # 1. Cliente envia POST /api/sync con lote [A1, A2]
    msg_sync(0.95, 2.80, 8.65, "1: POST /api/sync { actions: [A1, A2] } (Bearer JWT)", GREEN_DARK)

    # 2. Hono valida JWT y Zod
    msg_self(2.80, 8.35, "2: Validar JWT y esquema Zod", NAVY_INSTITUTIONAL)

    # 3. Hono delega a withTx
    msg_sync(2.80, 5.00, 7.80, "3: Ejecutar transaccion withTx(async client => ...)", NAVY_INSTITUTIONAL)

    # 4. Transactor abre transaccion
    msg_self(5.00, 7.45, "4: BEGIN TRANSACTION", "#7C2D12")

    # FRAGMENTO 1: Accion A1 (Inedita)
    alt1 = FancyBboxPatch(
        (4.30, 5.15), 5.30, 2.05,
        boxstyle="round,pad=0.02,rounding_size=0.06",
        facecolor="#F6FCF8",
        edgecolor=BORDER_GREEN,
        linewidth=1.1,
        linestyle="--",
    )
    ax.add_patch(alt1)
    ax.text(4.45, 7.02, "Accion A1: Nueva labor agronomica (Inedita)",
            fontsize=6.0, fontweight="bold", color=GREEN_DARK)

    msg_self(5.00, 6.70, "5: SAVEPOINT action_sp_0", BORDER_PURPLE)
    msg_sync(5.00, 7.30, 6.25, "6: SELECT id FROM applied_actions WHERE id = 'A1'", NAVY_INSTITUTIONAL)
    msg_ret(7.30, 5.00, 5.80, "7: 0 filas (Accion no aplicada)", "#546E7A")
    msg_sync(5.00, 9.15, 5.35, "8: INSERT INTO activities (...) VALUES (...)", GREEN_DARK)

    # Registro de A1 en applied_actions
    msg_sync(5.00, 7.30, 4.80, "9: INSERT INTO applied_actions (id, type)", BORDER_PURPLE)

    # FRAGMENTO 2: Accion A2 (Duplicada por reintento)
    alt2 = FancyBboxPatch(
        (4.30, 2.85), 5.30, 1.70,
        boxstyle="round,pad=0.02,rounding_size=0.06",
        facecolor="#FFFDF7",
        edgecolor=BORDER_AMBER,
        linewidth=1.1,
        linestyle="--",
    )
    ax.add_patch(alt2)
    ax.text(4.45, 4.38, "Accion A2: Mutacion duplicada por reintento (Deduplicacion)",
            fontsize=6.0, fontweight="bold", color="#7C2D12")

    msg_self(5.00, 4.10, "10: SAVEPOINT action_sp_1", BORDER_PURPLE)
    msg_sync(5.00, 7.30, 3.65, "11: SELECT id FROM applied_actions WHERE id = 'A2'", NAVY_INSTITUTIONAL)
    msg_ret(7.30, 5.00, 3.20, "12: 1 fila encontrada (Ya fue procesada con anterioridad)", BORDER_AMBER)
    msg_self(5.00, 2.80, "13: Omitir re-ejecucion (Idempotencia garantizada: ok: true)", GREEN_DARK)

    # Cierre de transaccion y respuesta
    msg_self(5.00, 2.15, "14: Regenerar Snapshot canónico y COMMIT", "#7C2D12")
    msg_ret(5.00, 2.80, 1.65, "15: Retornar { results: [ok, ok], snapshot }", GREEN_BOTANICAL)
    msg_ret(2.80, 0.95, 1.15, "16: HTTP 200 OK con { results, snapshot }", GREEN_DARK)

    # Cliente purga outbox
    msg_self(0.95, 0.75, "17: Purgar A1 y A2 de outbox y guardar Snapshot", GREEN_DARK)

    return save_and_verify(fig, out_dir / "figura_08.png")


# ============================================================================
# FIGURA 28: Diagrama de Despliegue de Infraestructura UML
# ============================================================================
def generate_figura_28(out_dir: Path) -> Dict[str, Any]:
    """
    Figura 28: Diagrama de despliegue UML de la infraestructura de AGRONEX.
    Nodos: Dispositivo Móvil/Web, Edge Cloudflare, Servidor VPS Ubuntu Docker (Traefik, Bun/Hono, PostgreSQL 17).
    """
    fig, ax = plt.subplots(figsize=(6.5, 4.8), dpi=300)
    fig.patch.set_facecolor(BG_WHITE)
    ax.set_facecolor(BG_WHITE)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 10)
    ax.axis("off")

    # Helper para dibujar nodo UML con efecto de profundidad 3D
    def draw_uml_node(x: float, y: float, w: float, h: float, stereotype: str, name: str, fill: str, border: str, text_col: str, d: float = 0.18):
        assert_clean_text(stereotype)
        assert_clean_text(name)
        # Cara frontal
        front = FancyBboxPatch(
            (x, y), w, h,
            boxstyle="round,pad=0.02,rounding_size=0.06",
            facecolor=fill,
            edgecolor=border,
            linewidth=1.2,
        )
        ax.add_patch(front)
        # Techo 3D
        top_pts = [[x, y + h], [x + d, y + h + d], [x + w + d, y + h + d], [x + w, y + h]]
        ax.add_patch(Polygon(top_pts, closed=True, facecolor=fill, edgecolor=border, lw=0.9))
        # Lateral derecho 3D
        side_pts = [[x + w, y], [x + w + d, y + d], [x + w + d, y + h + d], [x + w, y + h]]
        ax.add_patch(Polygon(side_pts, closed=True, facecolor=fill, edgecolor=border, lw=0.9))

        # Etiquetas
        ax.text(x + w / 2, y + h - 0.20, stereotype, ha="center", va="center", fontsize=5.8, color="#546E7A")
        ax.text(x + w / 2, y + h - 0.44, name, ha="center", va="center", fontsize=7.0, fontweight="bold", color=text_col)

    # 1. NODO DISPOSITIVO DE CAMPO (Izquierda)
    draw_uml_node(0.25, 1.80, 3.40, 7.30, "«device»", "Dispositivo de Campo (Andarapa)", "#F4F8FB", STEEL_BLUE, NAVY_INSTITUTIONAL)

    # Artefactos dentro del dispositivo
    def draw_artifact(x: float, y: float, w: float, h: float, title: str, subtitle: str, bg_col: str, stroke: str):
        assert_clean_text(title)
        assert_clean_text(subtitle)
        b = FancyBboxPatch(
            (x, y), w, h,
            boxstyle="round,pad=0.02,rounding_size=0.05",
            facecolor=bg_col,
            edgecolor=stroke,
            linewidth=1.1,
        )
        ax.add_patch(b)
        ax.text(x + w / 2, y + h - 0.18, title, ha="center", va="center", fontsize=6.2, fontweight="bold", color=NAVY_INSTITUTIONAL)
        ax.text(x + w / 2, y + 0.24, subtitle, ha="center", va="center", fontsize=5.5, color=TEXT_MAIN, linespacing=1.2)

    draw_artifact(0.40, 6.80, 3.05, 1.40, "«artifact» AGRONEX Mobile App", "Compilado nativo Android APK\nExpo SDK 54 / React Native 0.81.5\nDiseno Andino Cero Emojis", PASTEL_GREEN, BORDER_GREEN)
    draw_artifact(0.40, 5.15, 3.05, 1.40, "«artifact» AGRONEX Web SPA", "Navegador Chrome / Edge\nExpo Router v6 / TypeScript 5.8\nSoporte Responsive Escritorio", PASTEL_BLUE, BORDER_BLUE)
    draw_artifact(0.40, 3.50, 3.05, 1.40, "«artifact» Almacenamiento Local", "AsyncStorage Particionado\nCaché Snapshot (agro_snap_v1_{dni})\nCola Outbox Idempotente", PASTEL_AMBER, BORDER_AMBER)
    draw_artifact(0.40, 2.05, 3.05, 1.25, "«environment» Hardware Rural", "Smartphone Android 11+\nGeorreferenciacion GPS de parcelas\nConectividad 3G/4G y Wi-Fi intermitente", PASTEL_GRAY, BORDER_GRAY)

    # 2. NODO CLOUDFLARE EDGE (Superior Derecha)
    draw_uml_node(4.80, 6.80, 4.80, 2.50, "«edge»", "Cloudflare Global Edge Infrastructure", "#FFFBF2", HARVEST_OCHRE, "#7C2D12")

    draw_artifact(4.95, 7.60, 4.45, 0.85, "«actor» AgronexStore Durable Object", "Micro-sincronizacion y coordinacion de presencia en tiempo real", PASTEL_AMBER, BORDER_AMBER)
    draw_artifact(4.95, 6.95, 4.45, 0.55, "«service» Cloudflare R2 Bucket (Evidencias)", "Almacenamiento de fotos de campo georreferenciadas", PASTEL_TEAL, BORDER_TEAL)

    # 3. NODO SERVIDOR VPS (Inferior Derecha)
    draw_uml_node(4.80, 0.40, 4.80, 5.75, "«server»", "Servidor VPS en la Nube (Ubuntu 24.04 LTS)", "#F3F9F5", GREEN_BOTANICAL, GREEN_DARK)

    # Contenedor Docker interior
    dock = FancyBboxPatch(
        (4.95, 0.55), 4.48, 4.85,
        boxstyle="round,pad=0.02,rounding_size=0.06",
        facecolor=BG_WHITE,
        edgecolor="#81C784",
        linewidth=1.2,
        linestyle="--",
    )
    ax.add_patch(dock)
    ax.text(5.10, 5.22, "«executionEnvironment» Docker Engine 27.x", fontsize=6.2, fontweight="bold", color=GREEN_DARK)

    # Contenedor 1: Traefik Proxy
    draw_artifact(5.10, 4.25, 4.18, 0.85, "«node» Contenedor Traefik v3 (Reverse Proxy)", "Terminacion SSL Let's Encrypt / TLS 1.3 / Puerto 443", PASTEL_BLUE, BORDER_BLUE)

    # Red Docker Interna
    bridge_box = FancyBboxPatch(
        (5.10, 0.70), 4.18, 3.40,
        boxstyle="round,pad=0.02,rounding_size=0.05",
        facecolor="#FBF8FE",
        edgecolor=BORDER_PURPLE,
        linewidth=1.0,
    )
    ax.add_patch(bridge_box)
    ax.text(5.25, 3.92, "Red Interna Docker (agronex_bridge_net)", fontsize=5.8, fontweight="bold", color="#4A148C")

    # Contenedor 2: Backend Bun / Hono
    draw_artifact(5.22, 2.30, 3.92, 1.45, "«node» Contenedor Backend API (Bun v1.2+ / Hono v4)", "Puerto interno: 3000\nREST API unificada / Transactor withTx / Savepoints\nGenerador de matrices cientificas SPSS y Excel", PASTEL_GREEN, BORDER_GREEN)

    # Contenedor 3: Base de Datos PostgreSQL 17
    draw_artifact(5.22, 0.85, 3.92, 1.35, "«node» Contenedor PostgreSQL 17 (Database)", "Puerto interno: 5432 / 11 tablas relacionales 3FN\nVolumen montado: /var/lib/postgresql/data (NVMe)\nCHECK constraints (RN-03, RN-04) e indices B-Tree", PASTEL_PURPLE, BORDER_PURPLE)

    # CONECTORES DE RED Y DESPLIEGUE
    # Dispositivo -> Cloudflare (WSS)
    ax.plot([3.65, 4.30, 4.30, 4.80], [7.50, 7.50, 8.10, 8.10], color=HARVEST_OCHRE, lw=1.3, ls="--")
    ax.annotate("", xy=(4.80, 8.10), xytext=(4.60, 8.10),
                arrowprops=dict(arrowstyle="-|>", color=HARVEST_OCHRE, lw=1.3, mutation_scale=9))
    ax.text(4.05, 7.82, "WSS / HTTPS", ha="center", va="center", fontsize=5.6, fontweight="bold", color=HARVEST_OCHRE)

    # Dispositivo -> Traefik (HTTPS 443)
    ax.plot([3.65, 4.40, 4.40, 5.10], [5.80, 5.80, 4.65, 4.65], color=NAVY_INSTITUTIONAL, lw=1.4)
    ax.annotate("", xy=(5.10, 4.65), xytext=(4.85, 4.65),
                arrowprops=dict(arrowstyle="-|>", color=NAVY_INSTITUTIONAL, lw=1.4, mutation_scale=10))
    ax.text(4.25, 5.25, "HTTPS (TLS 1.3)\nPuerto 443", ha="center", va="center",
            fontsize=5.6, fontweight="bold", color=NAVY_INSTITUTIONAL)

    # Traefik -> Backend (HTTP interno 3000)
    ax.annotate(
        "",
        xy=(7.18, 3.75), xytext=(7.18, 4.25),
        arrowprops=dict(arrowstyle="-|>", color=GREEN_BOTANICAL, lw=1.2, mutation_scale=8),
    )
    ax.text(7.35, 4.02, "HTTP 3000", ha="left", va="center", fontsize=5.4, fontweight="bold", color=GREEN_BOTANICAL)

    # Backend -> PostgreSQL (TCP 5432)
    ax.annotate(
        "",
        xy=(7.18, 2.20), xytext=(7.18, 2.30),
        arrowprops=dict(arrowstyle="-|>", color=PURPLE_PRUNING, lw=1.2, mutation_scale=8),
    )
    ax.text(7.35, 2.25, "TCP 5432", ha="left", va="center", fontsize=5.4, fontweight="bold", color=PURPLE_PRUNING)

    # Backend -> Cloudflare R2 (S3 API)
    ax.plot([9.14, 9.45, 9.45, 8.80], [3.00, 3.00, 6.95, 6.95], color=BORDER_TEAL, lw=1.1, ls=":")
    ax.annotate("", xy=(8.80, 6.95), xytext=(8.95, 6.95),
                arrowprops=dict(arrowstyle="-|>", color=BORDER_TEAL, lw=1.1, mutation_scale=8))
    ax.text(9.50, 4.80, "S3 API (Evidencias)", ha="center", va="center", rotation=90,
            fontsize=5.4, color=BORDER_TEAL)

    return save_and_verify(fig, out_dir / "figura_28.png")


# ============================================================================
# Registro de generadores y despachador CLI
# ============================================================================
try:
    from scripts.database_and_code_figures import (
        generate_figura_09,
        generate_figura_10,
        generate_figura_11,
        generate_figura_12,
        generate_figura_13,
        generate_figura_14,
        generate_figura_15,
        generate_figura_16,
        generate_figura_17,
        generate_figura_27,
    )
    from scripts.ui_screenshot_figures import (
        generate_figura_18,
        generate_figura_19,
        generate_figura_20,
        generate_figura_21,
        generate_figura_22,
        generate_figura_23,
        generate_figura_24,
        generate_figura_25,
        generate_figura_26,
        generate_vertical_mobile_screens,
    )
except ImportError:
    from database_and_code_figures import (
        generate_figura_09,
        generate_figura_10,
        generate_figura_11,
        generate_figura_12,
        generate_figura_13,
        generate_figura_14,
        generate_figura_15,
        generate_figura_16,
        generate_figura_17,
        generate_figura_27,
    )
    from ui_screenshot_figures import (
        generate_figura_18,
        generate_figura_19,
        generate_figura_20,
        generate_figura_21,
        generate_figura_22,
        generate_figura_23,
        generate_figura_24,
        generate_figura_25,
        generate_figura_26,
        generate_vertical_mobile_screens,
    )

# Importar motor moderno Chromium si esta disponible
try:
    from scripts.render_modern_figures import MODERN_FIGURE_DISPATCHER
except ImportError:
    try:
        from render_modern_figures import MODERN_FIGURE_DISPATCHER
    except ImportError:
        MODERN_FIGURE_DISPATCHER = {}

GENERATORS = {
    1: generate_figura_01,
    2: generate_figura_02,
    3: generate_figura_03,
    4: generate_figura_04,
    5: generate_figura_05,
    6: generate_figura_06,
    7: generate_figura_07,
    8: generate_figura_08,
    9: generate_figura_09,
    10: generate_figura_10,
    11: generate_figura_11,
    12: generate_figura_12,
    13: generate_figura_13,
    14: generate_figura_14,
    15: generate_figura_15,
    16: generate_figura_16,
    17: generate_figura_17,
    18: generate_figura_18,
    19: generate_figura_19,
    20: generate_figura_20,
    21: generate_figura_21,
    22: generate_figura_22,
    23: generate_figura_23,
    24: generate_figura_24,
    25: generate_figura_25,
    26: generate_figura_26,
    27: generate_figura_27,
    28: generate_figura_28,
}

# Sobrescribir con generadores modernos Chromium para figuras 1-11 y 28
for fig_num, modern_fn in MODERN_FIGURE_DISPATCHER.items():
    GENERATORS[fig_num] = modern_fn


def main():
    parser = argparse.ArgumentParser(description="Generador de figuras técnicas para documentación AGRONEX.")
    parser.add_argument(
        "--figures",
        type=str,
        default="1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28",
        help="Lista de números de figuras separados por comas a generar (ej. 1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28).",
    )
    parser.add_argument(
        "--out-dir",
        type=str,
        default="docs/figures",
        help="Directorio de destino para las figuras PNG generadas.",
    )
    args = parser.parse_args()

    out_dir = Path(args.out_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)

    fig_nums = [int(x.strip()) for x in args.figures.split(",") if x.strip()]
    results = []

    print(f"=== Generando {len(fig_nums)} figuras en {out_dir} ===")
    for num in fig_nums:
        if num in GENERATORS:
            gen_fn = GENERATORS[num]
            try:
                res = gen_fn(out_dir)
                results.append(res)
                print(f"[OK] Figura {num:02d}: {res['file']} -> {res['size']} @ {res['dpi']} DPI (std={res['std_rgb']})")
            except Exception as e:
                print(f"[ERROR] Figura {num:02d}: Falló la generación: {e}", file=sys.stderr)
                sys.exit(1)
        else:
            print(f"[SKIP] Figura {num:02d}: No implementada en esta fase", file=sys.stderr)

    print(f"\nExito total: {len(results)} figuras generadas y validadas con Pillow a 300 DPI.")

    # Generar automaticamente capturas verticales de UI si se generaron las figuras de UI
    ui_figures_requested = any(n in fig_nums for n in range(18, 27))
    if ui_figures_requested:
        print("\n--- Generando capturas móviles verticales (1082x2423 px a 300 DPI) para maquetación DOCX ---")
        vert_res = generate_vertical_mobile_screens(out_dir)
        print(f"[OK] {len(vert_res)} capturas móviles individuales generadas exitosamente en {out_dir}")


if __name__ == "__main__":
    main()
