"""
scripts/generate_modern_mobile_screens.py
=========================================
Generador de capturas de pantalla moviles de alta definicion para AGRONEX.
Renderiza con HTML5, CSS3 Grid/Flexbox, SVG vectorial y Headless Chromium a 300 DPI:
- Dimensiones exactas: 1082 x 2423 px
- Sistema de Diseno: Andean Botanical Precision (Dark Theme)
- Tipografia: Segoe UI, Plus Jakarta Sans, Consolas / JetBrains Mono
- Iconografia: Vectorial SVG nativa
- Politicas: CERO EMOJIS, CERO EM-DASHES, CERO TITULOS INTERNOS REDUNDANTES
- Llena armonicamente todo el viewport vertical (sin espacios en blanco ni marcos deformados)
"""

import os
import sys
import subprocess
import tempfile
from pathlib import Path
from typing import Dict, Any, List
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parent.parent
FIGURES_DIR = REPO_ROOT / "docs" / "figures"
CHROME_BIN = r"C:\Program Files\Google\Chrome\Application\chrome.exe"

def assert_clean_text(text: str):
    if "\u2014" in text:
        raise ValueError("Caracter prohibido detectado: em-dash")
    for char in text:
        if ord(char) > 0x1F000:
            raise ValueError(f"Caracter prohibido detectado: emoji {char}")

# Estilo base comun para todas las pantallas moviles (Andean Botanical Precision Dark)
BASE_CSS = """
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1082px;
    height: 2423px;
    background: #0C100D;
    font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Arial, sans-serif;
    color: #EDF3EE;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .status-bar {
    height: 80px;
    background: #0C100D;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 44px;
    font-size: 30px;
    font-weight: 700;
    color: #FFFFFF;
    position: relative;
    border-bottom: 1.5px solid #1A211C;
  }
  .dynamic-island {
    width: 180px;
    height: 38px;
    background: #000000;
    border-radius: 19px;
    position: absolute;
    left: 451px;
    top: 21px;
    border: 1px solid #27272A;
  }
  .header {
    background: #121713;
    padding: 32px 44px;
    border-bottom: 2px solid #1A211C;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .brand-group {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .brand-title {
    font-size: 36px;
    font-weight: 900;
    color: #22C55E;
    letter-spacing: 0.5px;
  }
  .brand-sub {
    font-size: 22px;
    color: #909E92;
  }
  .role-chip {
    background: #1A3D28;
    color: #22C55E;
    border: 1.5px solid #2D593E;
    padding: 12px 24px;
    border-radius: 26px;
    font-size: 21px;
    font-weight: 700;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .sync-badge {
    background: #162419;
    color: #38BDF8;
    border: 1.5px solid #1D5C7A;
    padding: 10px 20px;
    border-radius: 22px;
    font-size: 19px;
    font-weight: 600;
  }
  .content {
    flex: 1;
    padding: 36px 44px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    overflow: hidden;
  }
  .card {
    background: #121713;
    border-radius: 24px;
    border: 1.5px solid #1A211C;
    padding: 30px 34px;
    box-shadow: 0 4px 16px rgba(0,0,0,0.3);
  }
  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 14px;
  }
  .card-title {
    font-size: 26px;
    font-weight: 800;
    color: #EDF3EE;
    letter-spacing: -0.2px;
  }
  .badge-tag {
    font-size: 19px;
    font-weight: 700;
    padding: 7px 16px;
    border-radius: 10px;
  }
  .badge-success { background: #1A3D28; color: #22C55E; border: 1px solid #2D593E; }
  .badge-harvest { background: #3D2200; color: #F59E0B; border: 1px solid #633800; }
  .badge-info { background: #102636; color: #38BDF8; border: 1px solid #1D5C7A; }
  .badge-danger { background: #381414; color: #EF4444; border: 1px solid #5C1D1D; }
  .badge-purple { background: #26163D; color: #C084FC; border: 1px solid #4A2875; }

  .bottom-nav {
    height: 130px;
    background: #121713;
    border-top: 2px solid #1A211C;
    display: flex;
    align-items: center;
    justify-content: space-around;
    padding: 0 20px;
    position: relative;
  }
  .nav-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    font-size: 21px;
    font-weight: 600;
    color: #677569;
  }
  .nav-item.active {
    color: #22C55E;
    font-weight: 800;
  }
  .home-indicator {
    width: 260px;
    height: 8px;
    background: #4B5563;
    border-radius: 4px;
    position: absolute;
    bottom: 14px;
    left: 411px;
  }
"""

def wrap_mobile_html(body_content: str, active_tab: str = "Inicio") -> str:
    tabs = ["Inicio", "Mi Lote", "Labores", "Sincronizar", "Ajustes"]
    nav_html = ""
    for tab in tabs:
        is_act = (tab.lower() == active_tab.lower())
        cls = "nav-item active" if is_act else "nav-item"
        nav_html += f'<div class="{cls}"><span>{tab}</span></div>\n'

    return f"""<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
{BASE_CSS}
</style>
</head>
<body>
  <div class="status-bar">
    <span>09:41</span>
    <div class="dynamic-island"></div>
    <span>5G · 100%</span>
  </div>
  {body_content}
  <div class="bottom-nav">
    {nav_html}
    <div class="home-indicator"></div>
  </div>
</body>
</html>
"""

def render_mobile_screen_png(html_str: str, out_path: Path):
    assert_clean_text(html_str)
    with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False, encoding="utf-8") as f:
        f.write(html_str)
        html_path = f.name

    raw_png = tempfile.mktemp(suffix=".png")
    try:
        cmd = [
            CHROME_BIN,
            "--headless=new",
            "--disable-gpu",
            "--force-device-scale-factor=1",
            "--window-size=1082,2423",
            "--hide-scrollbars",
            f"--screenshot={raw_png}",
            html_path,
        ]
        subprocess.run(cmd, check=True)
        with Image.open(raw_png) as im:
            im.save(out_path, "PNG", dpi=(300, 300))
        print(f"[OK] {out_path.name:22s} -> 1082x2423 px @ 300 DPI")
    finally:
        if os.path.exists(html_path): os.remove(html_path)
        if os.path.exists(raw_png): os.remove(raw_png)

# ============================================================================
# TEMPLATES DE PANTALLAS MOVILES
# ============================================================================

def get_html_figura_18_mobile() -> str:
    """Figura 18 movil: Inicio de sesion del sistema AGRONEX."""
    content = """
  <div class="header" style="justify-content: center; padding: 40px 0;">
    <div style="text-align: center;">
      <svg width="100" height="90" viewBox="0 0 100 90" fill="none" style="margin-bottom: 12px;">
        <circle cx="50" cy="45" r="42" fill="#143A22" stroke="#22C55E" stroke-width="2.5"/>
        <path d="M50 15 C30 35 25 65 50 80 C75 65 70 35 50 15 Z" fill="#1F6B43" stroke="#22C55E" stroke-width="2"/>
        <circle cx="50" cy="55" r="16" fill="#A25700" stroke="#F59E0B" stroke-width="1.5"/>
      </svg>
      <div class="brand-title" style="font-size: 40px;">AGRONEX</div>
      <div class="brand-sub" style="font-size: 21px; margin-top: 4px;">Sistema de Trazabilidad y Gestion Agricola</div>
      <div style="margin-top: 14px; display: flex; gap: 10px; justify-content: center;">
        <span class="badge-tag badge-success">Andarapa (2,850 m s.n.m.)</span>
        <span class="badge-tag badge-info">Modo Offline 0 ms</span>
      </div>
    </div>
  </div>

  <div class="content" style="gap: 26px;">
    <!-- Acceso Demo Rapido -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">Acceso Rapido por Rol</span>
        <span class="badge-tag badge-info">Demostracion</span>
      </div>
      <div style="display: flex; flex-direction: column; gap: 14px;">
        <div style="background: #1A211C; border: 1.5px solid #2D593E; border-radius: 14px; padding: 18px 22px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="font-size: 21px; font-weight: 700; color: #22C55E;">Don Fortunato Quispe</div>
            <div style="font-size: 16px; color: #909E92;">Productor · DNI 20000002 · Sector Chuspi</div>
          </div>
          <span class="badge-tag badge-success">SELECCIONADO</span>
        </div>
        <div style="background: #1A211C; border: 1.5px solid #252E27; border-radius: 14px; padding: 18px 22px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="font-size: 21px; font-weight: 700; color: #EDF3EE;">Ing. Administrador Agricola</div>
            <div style="font-size: 16px; color: #909E92;">Administrador · DNI 10000001 · Padron Territorial</div>
          </div>
          <span style="font-size: 22px; color: #677569;">&rarr;</span>
        </div>
      </div>
    </div>

    <!-- Formulario de Credenciales -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">Iniciar Sesion Institucional</span>
      </div>
      <div style="font-size: 17px; color: #909E92; margin-bottom: 18px;">
        Ingrese credenciales verificadas mediante bcrypt y JWT
      </div>

      <div style="display: flex; flex-direction: column; gap: 18px;">
        <div>
          <div style="font-size: 17px; font-weight: 600; color: #B5C2B7; margin-bottom: 8px;">Documento de Identidad (DNI) *</div>
          <div style="height: 64px; background: #1A211C; border: 1.5px solid #252E27; border-radius: 12px; padding: 0 20px; display: flex; align-items: center; font-size: 21px; font-family: monospace; color: #22C55E;">
            20000002
          </div>
        </div>

        <div>
          <div style="font-size: 17px; font-weight: 600; color: #B5C2B7; margin-bottom: 8px;">Contrasena de Acceso *</div>
          <div style="height: 64px; background: #1A211C; border: 1.5px solid #252E27; border-radius: 12px; padding: 0 20px; display: flex; align-items: center; justify-content: space-between; font-size: 21px; color: #EDF3EE;">
            <span>••••••••••••</span>
            <span style="font-size: 16px; color: #909E92;">Mostrar</span>
          </div>
        </div>

        <div style="height: 74px; background: #1F6B43; border: 1.5px solid #22C55E; border-radius: 16px; display: flex; align-items: center; justify-content: center; font-size: 22px; font-weight: 700; color: #FFFFFF; margin-top: 10px; box-shadow: 0 4px 16px rgba(31,107,67,0.4);">
          INGRESAR AL SISTEMA &rarr;
        </div>
      </div>
    </div>

    <!-- Politica de Seguridad -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">Seguridad y Resiliencia Offline</span>
        <span class="badge-tag badge-success">JWT SHA-256</span>
      </div>
      <div style="font-size: 16px; color: #909E92; line-height: 1.6;">
        Particion de almacenamiento local cifrado en AsyncStorage por DNI (agro_snap_v1_20000002).
        Toda operacion cuenta con verificacion de firma criptografica y aislamiento transaccional.
      </div>
    </div>
  </div>
"""
    return wrap_mobile_html(content, active_tab="Inicio")


def get_html_figura_19_a() -> str:
    """Figura 19 a: Consola del productor con resumen de predios."""
    content = """
  <div class="header">
    <div class="brand-group">
      <span class="brand-title">AGRONEX</span>
      <span class="brand-sub">Consola Operativa del Productor</span>
    </div>
    <div style="display: flex; gap: 10px; align-items: center;">
      <span class="role-chip">PRODUCTOR</span>
      <span class="sync-badge">ONLINE 0 MS</span>
    </div>
  </div>

  <div class="content">
    <!-- Perfil del Productor -->
    <div class="card">
      <div class="card-header">
        <div>
          <div style="font-size: 25px; font-weight: 800; color: #EDF3EE;">Hola, Don Fortunato</div>
          <div style="font-size: 17px; color: #909E92; margin-top: 4px;">Parcela Chuspi Alta · Andarapa (Apurimac)</div>
        </div>
        <span class="badge-tag badge-success">DNI 20000002</span>
      </div>
      <div style="display: flex; gap: 12px; margin-top: 8px;">
        <span class="badge-tag badge-info">2,850 m s.n.m. (RN-04)</span>
        <span class="badge-tag badge-harvest">19°C Soleado</span>
        <span class="badge-tag badge-success">Valle Andarapa</span>
      </div>
    </div>

    <!-- Lote Activo Principal -->
    <div class="card" style="border-color: #2D593E; background: #141E16;">
      <div class="card-header">
        <div>
          <div style="font-size: 16px; color: #22C55E; font-weight: 700;">LOTE ACTIVO PRINCIPAL</div>
          <div style="font-size: 28px; font-weight: 800; color: #FFFFFF; font-family: monospace; margin-top: 2px;">LOTE-AND-001</div>
        </div>
        <span class="badge-tag badge-success">Palto Hass</span>
      </div>
      <div style="font-size: 17px; color: #B5C2B7; margin-bottom: 16px;">
        Parcela Chuspi Alta · 320 plantas instaladas · 0.5 ha catastrada
      </div>
      <div style="display: flex; gap: 12px;">
        <div style="flex: 1; height: 56px; background: #1F6B43; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 18px; font-weight: 700; color: #FFFFFF;">
          Cambiar Lote
        </div>
        <div style="flex: 1; height: 56px; background: #1A3D28; border: 1px solid #2D593E; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 18px; font-weight: 700; color: #22C55E;">
          Pasaporte QR
        </div>
      </div>
    </div>

    <!-- Boton Gigante Registrar Labor -->
    <div style="height: 90px; background: #1F6B43; border: 2px solid #22C55E; border-radius: 20px; display: flex; align-items: center; justify-content: space-between; padding: 0 32px; box-shadow: 0 6px 20px rgba(31,107,67,0.5);">
      <div>
        <div style="font-size: 24px; font-weight: 800; color: #FFFFFF;">REGISTRAR LABOR</div>
        <div style="font-size: 16px; color: #E6F1EA; margin-top: 2px;">Cosecha, riego, abonado, poda o sanidad</div>
      </div>
      <div style="width: 50px; height: 50px; background: #22C55E; border-radius: 25px; display: flex; align-items: center; justify-content: center; font-size: 28px; color: #0C100D; font-weight: 900;">
        +
      </div>
    </div>

    <!-- Metricas de Produccion -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">Resumen de Campana 2026</span>
        <span class="badge-tag badge-harvest">24.0% M.S. Max</span>
      </div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
        <div style="background: #1A211C; border: 1.5px solid #252E27; border-radius: 14px; padding: 20px; text-align: center;">
          <div style="font-size: 36px; font-weight: 900; color: #F59E0B; font-family: monospace;">217</div>
          <div style="font-size: 16px; font-weight: 700; color: #EDF3EE; margin-top: 4px;">Jabas Cosechadas</div>
          <div style="font-size: 14px; color: #909E92;">~4,340 kg fruta exportable</div>
        </div>
        <div style="background: #1A211C; border: 1.5px solid #252E27; border-radius: 14px; padding: 20px; text-align: center;">
          <div style="font-size: 36px; font-weight: 900; color: #22C55E; font-family: monospace;">11</div>
          <div style="font-size: 16px; font-weight: 700; color: #EDF3EE; margin-top: 4px;">Labores Anotadas</div>
          <div style="font-size: 14px; color: #909E92;">0 riegos · 0 abonos pend.</div>
        </div>
      </div>
    </div>

    <!-- Ultimos Trabajos Anotados -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">Ultimos Trabajos Anotados</span>
        <span style="font-size: 16px; color: #22C55E; font-weight: 700;">Ver todas (11) &rarr;</span>
      </div>
      <div style="display: flex; flex-direction: column; gap: 12px;">
        <div style="background: #1A211C; border-radius: 12px; padding: 14px 18px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <span class="badge-tag badge-info" style="font-size: 13px;">Aplicacion de Insumo</span>
            <div style="font-size: 17px; font-weight: 700; color: #EDF3EE; margin-top: 4px;">Extracto de Algas · 2.5 L/ha</div>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 15px; color: #909E92;">22 Set</div>
            <div style="font-size: 13px; color: #22C55E; font-weight: 700;">Conforme</div>
          </div>
        </div>
        <div style="background: #1A211C; border-radius: 12px; padding: 14px 18px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <span class="badge-tag badge-harvest" style="font-size: 13px;">Cosecha de Palta</span>
            <div style="font-size: 17px; font-weight: 700; color: #EDF3EE; margin-top: 4px;">28 jabas (~560 kg) · 24% M.S.</div>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 15px; color: #909E92;">19 Set</div>
            <div style="font-size: 13px; color: #22C55E; font-weight: 700;">RN-03 Conforme</div>
          </div>
        </div>
      </div>
    </div>
  </div>
"""
    return wrap_mobile_html(content, active_tab="Inicio")


def get_html_figura_19_b() -> str:
    """Figura 19 b: Cuaderno de campo digital con visor de lote y token QR."""
    content = """
  <div class="header">
    <div class="brand-group">
      <span class="brand-title">AGRONEX</span>
      <span class="brand-sub">Cuaderno de Campo Digital</span>
    </div>
    <div style="display: flex; gap: 10px; align-items: center;">
      <span class="role-chip">PRODUCTOR</span>
      <span class="sync-badge">QR ACTIVO</span>
    </div>
  </div>

  <div class="content">
    <!-- Cabecera de Ficha de Lote -->
    <div class="card">
      <div class="card-header">
        <div>
          <div style="font-size: 15px; color: #909E92; font-weight: 700;">FICHA TECNICA CATASTRADA</div>
          <div style="font-size: 28px; font-weight: 800; color: #22C55E; font-family: monospace; margin-top: 2px;">LOTE-AND-001</div>
        </div>
        <span class="badge-tag badge-success">Lote Activo</span>
      </div>
      <div style="font-size: 17px; color: #B5C2B7; line-height: 1.5;">
        Parcela Chuspi Alta · Sector Chuspi · Don Fortunato Quispe Condori
      </div>
      <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 14px;">
        <div style="background: #1A211C; border-radius: 10px; padding: 12px; text-align: center;">
          <div style="font-size: 13px; color: #909E92;">Variedad</div>
          <div style="font-size: 16px; font-weight: 700; color: #EDF3EE;">Palto HASS</div>
        </div>
        <div style="background: #1A211C; border-radius: 10px; padding: 12px; text-align: center;">
          <div style="font-size: 13px; color: #909E92;">Superficie</div>
          <div style="font-size: 16px; font-weight: 700; color: #EDF3EE;">5,000 m²</div>
        </div>
        <div style="background: #1A211C; border-radius: 10px; padding: 12px; text-align: center;">
          <div style="font-size: 13px; color: #909E92;">Altitud</div>
          <div style="font-size: 16px; font-weight: 700; color: #22C55E;">2,850 m</div>
        </div>
      </div>
    </div>

    <!-- Pasaporte QR de Trazabilidad -->
    <div class="card" style="text-align: center; padding: 28px;">
      <div class="card-header" style="justify-content: center; margin-bottom: 8px;">
        <span class="card-title">Pasaporte QR de Trazabilidad</span>
      </div>
      <div style="font-size: 16px; color: #909E92; margin-bottom: 20px;">
        Codigo UUID v4 inmutable verificable en campo y mercado
      </div>
      <div style="display: inline-block; background: #FFFFFF; padding: 22px; border-radius: 20px; box-shadow: 0 6px 24px rgba(0,0,0,0.6);">
        <!-- SVG simulado de codigo QR de alta definicion -->
        <svg width="340" height="340" viewBox="0 0 220 220" fill="none">
          <rect width="220" height="220" fill="white"/>
          <!-- Bordes y marcas de posicion -->
          <rect x="20" y="20" width="50" height="50" fill="black"/>
          <rect x="30" y="30" width="30" height="30" fill="white"/>
          <rect x="37" y="37" width="16" height="16" fill="black"/>
          <rect x="150" y="20" width="50" height="50" fill="black"/>
          <rect x="160" y="30" width="30" height="30" fill="white"/>
          <rect x="167" y="37" width="16" height="16" fill="black"/>
          <rect x="20" y="150" width="50" height="50" fill="black"/>
          <rect x="30" y="160" width="30" height="30" fill="white"/>
          <rect x="37" y="167" width="16" height="16" fill="black"/>
          <!-- Modulos de datos -->
          <rect x="80" y="25" width="12" height="12" fill="black"/>
          <rect x="100" y="25" width="12" height="12" fill="black"/>
          <rect x="120" y="25" width="12" height="12" fill="black"/>
          <rect x="85" y="45" width="15" height="15" fill="black"/>
          <rect x="115" y="45" width="15" height="15" fill="black"/>
          <rect x="80" y="80" width="60" height="60" fill="#1F6B43"/>
          <rect x="95" y="95" width="30" height="30" fill="white"/>
          <circle cx="110" cy="110" r="10" fill="#1F6B43"/>
          <rect x="25" y="85" width="12" height="12" fill="black"/>
          <rect x="45" y="105" width="12" height="12" fill="black"/>
          <rect x="150" y="85" width="12" height="12" fill="black"/>
          <rect x="175" y="105" width="12" height="12" fill="black"/>
          <rect x="85" y="155" width="15" height="15" fill="black"/>
          <rect x="115" y="155" width="15" height="15" fill="black"/>
          <rect x="145" y="155" width="15" height="15" fill="black"/>
          <rect x="175" y="155" width="15" height="15" fill="black"/>
          <rect x="95" y="180" width="15" height="15" fill="black"/>
          <rect x="125" y="180" width="15" height="15" fill="black"/>
          <rect x="155" y="180" width="15" height="15" fill="black"/>
        </svg>
      </div>
      <div style="font-family: monospace; font-size: 15px; color: #22C55E; margin-top: 14px;">
        TOKEN: 3f8a9b2c-e1d4-4a6f-9872-5b6a7c8d9e0f (RN-01)
      </div>
    </div>

    <!-- Bitacora Cronologica de Labores -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">Cuaderno de Labores del Lote</span>
        <span class="badge-tag badge-success">11 Registros</span>
      </div>
      <div style="display: flex; flex-direction: column; gap: 10px;">
        <div style="background: #1A211C; border-radius: 12px; padding: 14px 18px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="font-size: 17px; font-weight: 700; color: #EDF3EE;">Cosecha de Palta Hass</div>
            <div style="font-size: 14px; color: #909E92;">28 jabas (~560 kg) · 24% materia seca</div>
          </div>
          <span class="badge-tag badge-harvest">RN-03 CONFORME</span>
        </div>
        <div style="background: #1A211C; border-radius: 12px; padding: 14px 18px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="font-size: 17px; font-weight: 700; color: #EDF3EE;">Aplicacion de Insumo Organico</div>
            <div style="font-size: 14px; color: #909E92;">Extracto de Algas · 2.5 L/ha</div>
          </div>
          <span class="badge-tag badge-info">SINCRONIZADO</span>
        </div>
        <div style="background: #1A211C; border-radius: 12px; padding: 14px 18px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="font-size: 17px; font-weight: 700; color: #EDF3EE;">Poda Sanitaria y de Formacion</div>
            <div style="font-size: 14px; color: #909E92;">Ramas secundarias y aclareo central</div>
          </div>
          <span class="badge-tag badge-purple">AUDITADO</span>
        </div>
      </div>
    </div>
  </div>
"""
    return wrap_mobile_html(content, active_tab="Mi Lote")


def get_html_figura_20_a() -> str:
    """Figura 20 a: Formulario modal con validacion de 7 labores de campo."""
    content = """
  <div class="header">
    <div class="brand-group">
      <span class="brand-title">AGRONEX</span>
      <span class="brand-sub">Cuaderno Digital de Campo</span>
    </div>
    <div style="display: flex; gap: 10px; align-items: center;">
      <span class="role-chip">PRODUCTOR</span>
      <span class="sync-badge">OUTBOX 0 MS</span>
    </div>
  </div>

  <div class="content">
    <!-- Tarjeta de Lote Seleccionado -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">Lote Activo: LOTE-AND-001</span>
        <span class="badge-tag badge-success">320 Plantas Hass</span>
      </div>
      <div style="font-size: 17px; color: #909E92; line-height: 1.5;">
        Parcela Chuspi Alta · Don Fortunato Quispe Condori<br>
        Sector Chuspi · Altitud: 2,850 m s.n.m. (RN-04 Conforme)
      </div>
    </div>

    <!-- Tarjeta de Protocolo de Labores -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">Seleccionar Labor Agronomica</span>
        <span class="badge-tag badge-info">Protocolo Hass</span>
      </div>
      <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-top: 10px;">
        <div style="background: #1A3D28; border: 1.5px solid #22C55E; border-radius: 12px; padding: 14px 6px; text-align: center; display: flex; flex-direction: column; gap: 4px;">
          <span style="font-size: 16px; font-weight: 700; color: #22C55E;">COSECHA</span>
          <span style="font-size: 12px; color: #B5C2B7;">RN-03 &gt;=21.5%</span>
        </div>
        <div style="background: #1A211C; border: 1.5px solid #252E27; border-radius: 12px; padding: 14px 6px; text-align: center; display: flex; flex-direction: column; gap: 4px;">
          <span style="font-size: 16px; font-weight: 700; color: #EDF3EE;">RIEGO</span>
          <span style="font-size: 12px; color: #909E92;">Goteo 4.2 L/h</span>
        </div>
        <div style="background: #1A211C; border: 1.5px solid #252E27; border-radius: 12px; padding: 14px 6px; text-align: center; display: flex; flex-direction: column; gap: 4px;">
          <span style="font-size: 16px; font-weight: 700; color: #EDF3EE;">PODA</span>
          <span style="font-size: 12px; color: #909E92;">Sanitaria</span>
        </div>
        <div style="background: #1A211C; border: 1.5px solid #252E27; border-radius: 12px; padding: 14px 6px; text-align: center; display: flex; flex-direction: column; gap: 4px;">
          <span style="font-size: 16px; font-weight: 700; color: #EDF3EE;">ABONADO</span>
          <span style="font-size: 12px; color: #909E92;">Foliar/NPK</span>
        </div>
        <div style="background: #1A211C; border: 1.5px solid #252E27; border-radius: 12px; padding: 14px 6px; text-align: center; display: flex; flex-direction: column; gap: 4px;">
          <span style="font-size: 16px; font-weight: 700; color: #EDF3EE;">SANIDAD</span>
          <span style="font-size: 12px; color: #909E92;">Control</span>
        </div>
        <div style="background: #1A211C; border: 1.5px solid #252E27; border-radius: 12px; padding: 14px 6px; text-align: center; display: flex; flex-direction: column; gap: 4px;">
          <span style="font-size: 16px; font-weight: 700; color: #EDF3EE;">DESHIERBE</span>
          <span style="font-size: 12px; color: #909E92;">Manual</span>
        </div>
        <div style="background: #1A211C; border: 1.5px solid #252E27; border-radius: 12px; padding: 14px 6px; text-align: center; display: flex; flex-direction: column; gap: 4px;">
          <span style="font-size: 16px; font-weight: 700; color: #EDF3EE;">MONITOREO</span>
          <span style="font-size: 12px; color: #909E92;">Fenologia</span>
        </div>
        <div style="background: #1A211C; border: 1.5px solid #252E27; border-radius: 12px; padding: 14px 6px; text-align: center; display: flex; flex-direction: column; gap: 4px;">
          <span style="font-size: 16px; font-weight: 700; color: #EDF3EE;">ANALISIS</span>
          <span style="font-size: 12px; color: #909E92;">Materia Seca</span>
        </div>
      </div>
    </div>

    <!-- Tarjeta de Formulario de Parametros de Cosecha -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">Parametros de Campo (RN-03 y RN-02)</span>
        <span class="badge-tag badge-harvest">Campana 2026-II</span>
      </div>

      <div style="display: flex; flex-direction: column; gap: 6px; margin-top: 14px;">
        <span style="font-size: 17px; font-weight: 600; color: #B5C2B7;">Porcentaje de Materia Seca (%)</span>
        <div style="height: 60px; background: #1A211C; border: 1.5px solid #252E27; border-radius: 12px; padding: 0 18px; display: flex; align-items: center; justify-content: space-between; font-size: 20px;">
          <span style="font-weight: 700; color: #22C55E; font-family: monospace;">22.8 % M.S.</span>
          <span class="badge-tag badge-success">EXPORTABLE RN-03 (&gt;= 21.5%)</span>
        </div>
      </div>

      <div style="display: flex; flex-direction: column; gap: 6px; margin-top: 14px;">
        <span style="font-size: 17px; font-weight: 600; color: #B5C2B7;">Cantidad Cosechada (Jabas / kg Netos)</span>
        <div style="height: 60px; background: #1A211C; border: 1.5px solid #252E27; border-radius: 12px; padding: 0 18px; display: flex; align-items: center; justify-content: space-between; font-size: 19px; color: #EDF3EE;">
          <span>28 jabas (560.0 kg)</span>
          <span style="font-size: 15px; color: #909E92;">Calibre 14-16</span>
        </div>
      </div>

      <div style="display: flex; flex-direction: column; gap: 6px; margin-top: 14px;">
        <span style="font-size: 17px; font-weight: 600; color: #B5C2B7;">Fecha de Ejecucion (Zona America/Lima)</span>
        <div style="height: 60px; background: #1A211C; border: 1.5px solid #252E27; border-radius: 12px; padding: 0 18px; display: flex; align-items: center; justify-content: space-between; font-size: 19px; color: #EDF3EE;">
          <span>13 de Octubre de 2026</span>
          <span class="badge-tag badge-success">CONFORME RN-02</span>
        </div>
      </div>

      <div style="display: flex; flex-direction: column; gap: 6px; margin-top: 14px;">
        <span style="font-size: 17px; font-weight: 600; color: #B5C2B7;">Evidencia Fotografica y Georreferenciacion</span>
        <div style="height: 60px; background: #141E16; border: 1.5px solid #2D593E; border-radius: 12px; padding: 0 18px; display: flex; align-items: center; justify-content: space-between; font-size: 18px; color: #22C55E;">
          <span>FOTO_COSECHA_20261013_001.JPG</span>
          <span class="badge-tag badge-info">GPS +/- 3.2 m</span>
        </div>
      </div>

      <div style="height: 72px; background: #1F6B43; border: 1.5px solid #22C55E; border-radius: 16px; display: flex; align-items: center; justify-content: center; font-size: 21px; font-weight: 700; color: #FFFFFF; margin-top: 14px; box-shadow: 0 4px 16px rgba(31,107,67,0.4);">
        REGISTRAR LABOR EN COLA OUTBOX (0 MS)
      </div>
    </div>

    <!-- Tarjeta de Historial Reciente de Labores -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">Ultimas Labores del Lote</span>
        <span style="font-size: 15px; color: #22C55E; font-weight: 700;">11 registradas</span>
      </div>
      <div style="display: flex; flex-direction: column; gap: 10px;">
        <div style="display: flex; justify-content: space-between; align-items: center; padding: 10px 0; border-bottom: 1px solid #1A211C;">
          <div>
            <div style="font-size: 17px; font-weight: 700; color: #EDF3EE;">Aplicacion de Insumo (Extracto de Algas)</div>
            <div style="font-size: 14px; color: #909E92;">22 de Septiembre · Parcela Chuspi Alta · Sincronizado</div>
          </div>
          <span class="badge-tag badge-success">APROBADO</span>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center; padding: 10px 0;">
          <div>
            <div style="font-size: 17px; font-weight: 700; color: #EDF3EE;">Cosecha de Palta (28 jabas / 560 kg)</div>
            <div style="font-size: 14px; color: #909E92;">19 de Septiembre · 24.0% Materia Seca · Con foto</div>
          </div>
          <span class="badge-tag badge-success">APROBADO</span>
        </div>
      </div>
    </div>
  </div>
"""
    return wrap_mobile_html(content, active_tab="Labores")


def get_html_figura_20_b() -> str:
    """Figura 20 b: Captura y auditoria de evidencias fotograficas con georreferenciacion."""
    content = """
  <div class="header">
    <div class="brand-group">
      <span class="brand-title">AGRONEX</span>
      <span class="brand-sub">Auditoria de Evidencias Fotograficas</span>
    </div>
    <div style="display: flex; gap: 10px; align-items: center;">
      <span class="role-chip">PRODUCTOR</span>
      <span class="sync-badge">AUDITADO</span>
    </div>
  </div>

  <div class="content">
    <!-- Tarjeta de Evidencia Fotografica en Terreno -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">Evidencia Fotografica en Campo</span>
        <span class="badge-tag badge-success">GPS Fijado +/- 3.2 m</span>
      </div>

      <div style="height: 640px; background: #161D17; border-radius: 14px; border: 1.5px solid #252E27; overflow: hidden; position: relative; display: flex; flex-direction: column; justify-content: flex-end; padding: 22px;">
        <div style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; background: linear-gradient(180deg, #1A3826 0%, #0D2115 100%); display: flex; align-items: center; justify-content: center;">
          <svg width="450" height="340" viewBox="0 0 360 260" fill="none">
            <circle cx="180" cy="120" r="95" fill="#143A22" stroke="#22C55E" stroke-width="2"/>
            <path d="M180 35 C125 85 115 160 180 205 C245 160 235 85 180 35 Z" fill="#1F6B43" stroke="#22C55E" stroke-width="2"/>
            <circle cx="180" cy="140" r="40" fill="#A25700" stroke="#F59E0B" stroke-width="2"/>
            <circle cx="180" cy="140" r="26" fill="#6B3700"/>
            <text x="180" y="240" text-anchor="middle" fill="#E6F1EA" font-size="16" font-family="Segoe UI" font-weight="bold">PALTO HASS · LOTE-AND-001</text>
          </svg>
        </div>

        <div style="position: relative; z-index: 2; background: rgba(12, 16, 13, 0.9); border: 1px solid #2D593E; border-radius: 12px; padding: 14px 18px; font-family: monospace; font-size: 15px; color: #22C55E; line-height: 1.4;">
          LAT: -13.589142 | LON: -73.341250 | ALT: 2,850 m s.n.m.<br>
          TIMESTAMP: 2026-10-13 09:41:12 (America/Lima)<br>
          HASH: sha256:7f9a2b8c4d1e03f56a9e8d7c6b5a4...
        </div>
      </div>
    </div>

    <!-- Tarjeta de Metadatos Catastrales y GPS -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">Metadatos Tecnicos de Captura</span>
        <span class="badge-tag badge-info">Andarapa (Apurimac)</span>
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
        <div style="background: #1A211C; border-radius: 12px; padding: 14px 18px;">
          <div style="font-size: 14px; color: #909E92;">Altitud Catastral (RN-04)</div>
          <div style="font-size: 21px; font-weight: 700; color: #22C55E; font-family: monospace;">2,850 m</div>
        </div>
        <div style="background: #1A211C; border-radius: 12px; padding: 14px 18px;">
          <div style="font-size: 14px; color: #909E92;">Precision Satelital</div>
          <div style="font-size: 21px; font-weight: 700; color: #38BDF8; font-family: monospace;">+/- 3.2 m</div>
        </div>
        <div style="background: #1A211C; border-radius: 12px; padding: 14px 18px;">
          <div style="font-size: 14px; color: #909E92;">Sector Territorial</div>
          <div style="font-size: 20px; font-weight: 700; color: #EDF3EE;">Chuspi Alta</div>
        </div>
        <div style="background: #1A211C; border-radius: 12px; padding: 14px 18px;">
          <div style="font-size: 14px; color: #909E92;">Titular de Parcela</div>
          <div style="font-size: 18px; font-weight: 700; color: #EDF3EE;">Don Fortunato</div>
        </div>
      </div>
    </div>

    <!-- Tarjeta de Validacion de Reglas Agronomicas -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">Validacion de Reglas del Sistema</span>
        <span class="badge-tag badge-success">4 / 4 Conformes</span>
      </div>

      <div style="display: flex; flex-direction: column; gap: 10px;">
        <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid #1A211C;">
          <div>
            <div style="font-size: 16px; font-weight: 700; color: #EDF3EE;">RN-01: Inmutabilidad de Lote</div>
            <div style="font-size: 14px; color: #909E92;">Codigo LOTE-AND-001 y qrToken verificados</div>
          </div>
          <span class="badge-tag badge-success">CONFORME</span>
        </div>

        <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid #1A211C;">
          <div>
            <div style="font-size: 16px; font-weight: 700; color: #EDF3EE;">RN-02: Control Temporal</div>
            <div style="font-size: 14px; color: #909E92;">Fecha dentro del horario legal America/Lima</div>
          </div>
          <span class="badge-tag badge-success">CONFORME</span>
        </div>

        <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid #1A211C;">
          <div>
            <div style="font-size: 16px; font-weight: 700; color: #EDF3EE;">RN-03: Estandar de Exportacion</div>
            <div style="font-size: 14px; color: #909E92;">Materia seca 22.8% (&gt;= 21.5% requerido)</div>
          </div>
          <span class="badge-tag badge-harvest">EXPORTABLE</span>
        </div>

        <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px 0;">
          <div>
            <div style="font-size: 16px; font-weight: 700; color: #EDF3EE;">RN-04: Rango Altitudinal Andarapa</div>
            <div style="font-size: 14px; color: #909E92;">2,850 m dentro del rango 2,000 a 3,800 m</div>
          </div>
          <span class="badge-tag badge-success">CONFORME</span>
        </div>
      </div>
    </div>

    <div style="height: 68px; background: #1A3D28; border: 1.5px solid #22C55E; border-radius: 16px; display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: 700; color: #22C55E;">
      APROBACION TECNICA Y CIERRE DE BITACORA
    </div>
  </div>
"""
    return wrap_mobile_html(content, active_tab="Labores")


def get_html_figura_21_a() -> str:
    """Figura 21 a: Cola de sincronizacion fuera de linea (Outbox) con politicas FIFO."""
    content = """
  <div class="header">
    <div class="brand-group">
      <span class="brand-title">AGRONEX</span>
      <span class="brand-sub">Bandeja Outbox Fuera de Linea</span>
    </div>
    <div style="display: flex; gap: 10px; align-items: center;">
      <span class="role-chip">PRODUCTOR</span>
      <span class="sync-badge">FIFO READY</span>
    </div>
  </div>

  <div class="content">
    <!-- Estado de Cola Offline -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">Estado de la Cola Outbox</span>
        <span class="badge-tag badge-success">0 ms Latencia Visual</span>
      </div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
        <div style="background: #1A211C; border-radius: 14px; padding: 18px; text-align: center;">
          <div style="font-size: 32px; font-weight: 800; color: #38BDF8; font-family: monospace;">3</div>
          <div style="font-size: 15px; color: #EDF3EE; font-weight: 700; margin-top: 4px;">Acciones Encoladas</div>
          <div style="font-size: 13px; color: #909E92;">Politica estricta FIFO</div>
        </div>
        <div style="background: #1A211C; border-radius: 14px; padding: 18px; text-align: center;">
          <div style="font-size: 32px; font-weight: 800; color: #22C55E; font-family: monospace;">100%</div>
          <div style="font-size: 15px; color: #EDF3EE; font-weight: 700; margin-top: 4px;">Integridad Local</div>
          <div style="font-size: 13px; color: #909E92;">Persistencia AsyncStorage</div>
        </div>
      </div>
    </div>

    <!-- Lista de Acciones en Cola FIFO -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">Mutaciones Pendientes de Envio</span>
        <span class="badge-tag badge-info">Canal POST /api/sync</span>
      </div>
      <div style="display: flex; flex-direction: column; gap: 14px;">
        <div style="background: #1A211C; border: 1.5px solid #2D593E; border-radius: 14px; padding: 16px 20px;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-size: 18px; font-weight: 700; color: #22C55E;">#1 · CREATE_ACTIVITY (COSECHA)</span>
            <span class="badge-tag badge-harvest">PRIORIDAD 1</span>
          </div>
          <div style="font-size: 15px; color: #909E92; margin-top: 6px;">
            LOTE-AND-001 · 28 jabas (560 kg) · Materia seca 22.8% (RN-03)<br>
            Action ID: act_9f8a1b2c-3d4e · Timestamp: 09:41:12
          </div>
        </div>

        <div style="background: #1A211C; border: 1.5px solid #252E27; border-radius: 14px; padding: 16px 20px;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-size: 18px; font-weight: 700; color: #EDF3EE;">#2 · ATTACH_EVIDENCE_PHOTO</span>
            <span class="badge-tag badge-info">PRIORIDAD 2</span>
          </div>
          <div style="font-size: 15px; color: #909E92; margin-top: 6px;">
            FOTO_COSECHA_001.JPG · GPS -13.58914, -73.34125 (2,850 m)<br>
            Action ID: act_4b5c6d7e-8f9a · Hash SHA-256 verificado
          </div>
        </div>

        <div style="background: #1A211C; border: 1.5px solid #252E27; border-radius: 14px; padding: 16px 20px;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-size: 18px; font-weight: 700; color: #EDF3EE;">#3 · UPDATE_PARCEL_TELEMETRY</span>
            <span class="badge-tag badge-info">PRIORIDAD 3</span>
          </div>
          <div style="font-size: 15px; color: #909E92; margin-top: 6px;">
            Parcela Chuspi Alta · Registro termico 19°C soleado<br>
            Action ID: act_1a2b3c4d-5e6f · Timestamp: 09:42:05
          </div>
        </div>
      </div>
    </div>

    <!-- Boton de Forzar Sincronizacion -->
    <div style="height: 76px; background: #1F6B43; border: 1.5px solid #22C55E; border-radius: 16px; display: flex; align-items: center; justify-content: center; font-size: 22px; font-weight: 700; color: #FFFFFF; box-shadow: 0 4px 16px rgba(31,107,67,0.4);">
      SINCRONIZAR AHORA CON VPS CENTRAL &rarr;
    </div>

    <!-- Garantias Tecnicas -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">Mecanismo de Deduplicacion e Idempotencia</span>
        <span class="badge-tag badge-success">applied_actions</span>
      </div>
      <div style="font-size: 16px; color: #909E92; line-height: 1.6;">
        Cada accion se envia con clave idempotente UUID v4. El backend verifica en applied_actions
        y ejecuta transacciones con SAVEPOINT independiente, garantizando cero registros duplicados.
      </div>
    </div>
  </div>
"""
    return wrap_mobile_html(content, active_tab="Sincronizar")


def get_html_figura_21_b() -> str:
    """Figura 21 b: Modal de inspeccion tecnica de evidencias y control de calidad."""
    content = """
  <div class="header">
    <div class="brand-group">
      <span class="brand-title">AGRONEX</span>
      <span class="brand-sub">Inspeccion Tecnica de Evidencias</span>
    </div>
    <div style="display: flex; gap: 10px; align-items: center;">
      <span class="role-chip">ADMINISTRADOR</span>
      <span class="sync-badge">AUDITORIA</span>
    </div>
  </div>

  <div class="content">
    <!-- Ficha de Evidencia Seleccionada -->
    <div class="card">
      <div class="card-header">
        <div>
          <div style="font-size: 15px; color: #22C55E; font-weight: 700;">CONTROL FITOSANITARIO Y CALIDAD</div>
          <div style="font-size: 24px; font-weight: 800; color: #EDF3EE; margin-top: 2px;">Evidencia #EVID-2026-089</div>
        </div>
        <span class="badge-tag badge-success">APROBADA</span>
      </div>
      <div style="font-size: 16px; color: #909E92;">
        Lote LOTE-AND-001 · Parcela Chuspi Alta · Labor: Cosecha Exportable
      </div>
    </div>

    <!-- Visor de Auditoria de Imagen -->
    <div class="card" style="padding: 22px;">
      <div style="height: 480px; background: #161D17; border-radius: 14px; border: 1.5px solid #252E27; display: flex; flex-direction: column; justify-content: space-between; padding: 24px; position: relative; overflow: hidden;">
        <div style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; background: linear-gradient(135deg, #163622 0%, #0A1B10 100%); opacity: 0.9;"></div>
        <div style="position: relative; z-index: 2; display: flex; justify-content: space-between;">
          <span class="badge-tag badge-success">ALTA RESOLUCION 300 DPI</span>
          <span class="badge-tag badge-info">EXIF GPS VALIDO</span>
        </div>
        <div style="position: relative; z-index: 2; text-align: center;">
          <svg width="240" height="180" viewBox="0 0 240 180" fill="none">
            <rect x="20" y="20" width="200" height="140" rx="12" fill="#1A2A1E" stroke="#22C55E" stroke-width="2"/>
            <circle cx="120" cy="85" r="45" fill="#1F6B43" stroke="#22C55E" stroke-width="2"/>
            <circle cx="120" cy="85" r="25" fill="#A25700"/>
            <text x="120" y="145" text-anchor="middle" fill="#E6F1EA" font-size="14" font-weight="bold">MUESTRA CALIBRE 14-16</text>
          </svg>
        </div>
        <div style="position: relative; z-index: 2; background: rgba(12,16,13,0.9); border: 1px solid #2D593E; border-radius: 10px; padding: 12px 16px; font-family: monospace; font-size: 15px; color: #22C55E;">
          GPS: -13.58914, -73.34125 | ALT: 2,850 m | HASH: a8f9...4c2d
        </div>
      </div>
    </div>

    <!-- Parametros Fitosanitarios Evaluados -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">Parametros de Calidad y Exportacion</span>
        <span class="badge-tag badge-harvest">RN-03 Conforme</span>
      </div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
        <div style="background: #1A211C; border-radius: 10px; padding: 14px;">
          <div style="font-size: 14px; color: #909E92;">Materia Seca</div>
          <div style="font-size: 22px; font-weight: 700; color: #22C55E; font-family: monospace;">22.8 %</div>
          <div style="font-size: 12px; color: #22C55E;">Minimo exportable 21.5%</div>
        </div>
        <div style="background: #1A211C; border-radius: 10px; padding: 14px;">
          <div style="font-size: 14px; color: #909E92;">Dano Mecanico</div>
          <div style="font-size: 22px; font-weight: 700; color: #22C55E; font-family: monospace;">0.0 %</div>
          <div style="font-size: 12px; color: #22C55E;">Sin roces ni plagas</div>
        </div>
        <div style="background: #1A211C; border-radius: 10px; padding: 14px;">
          <div style="font-size: 14px; color: #909E92;">Calibre Fruta</div>
          <div style="font-size: 22px; font-weight: 700; color: #EDF3EE; font-family: monospace;">14-16</div>
          <div style="font-size: 12px; color: #909E92;">Estandar europeo</div>
        </div>
        <div style="background: #1A211C; border-radius: 10px; padding: 14px;">
          <div style="font-size: 14px; color: #909E92;">Peso Promedio</div>
          <div style="font-size: 22px; font-weight: 700; color: #EDF3EE; font-family: monospace;">265 g</div>
          <div style="font-size: 12px; color: #909E92;">Por fruto individual</div>
        </div>
      </div>
    </div>

    <!-- Dictamen Tecnico -->
    <div style="display: flex; gap: 14px;">
      <div style="flex: 1; height: 68px; background: #1F6B43; border-radius: 14px; display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: 700; color: #FFFFFF;">
        APROBAR EVIDENCIA
      </div>
      <div style="flex: 1; height: 68px; background: #1A211C; border: 1.5px solid #5C1D1D; border-radius: 14px; display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: 700; color: #EF4444;">
        OBSERVAR
      </div>
    </div>
  </div>
"""
    return wrap_mobile_html(content, active_tab="Mi Lote")


def get_html_figura_22_a() -> str:
    """Figura 22 a: Consola ejecutiva territorial móvil con KPIs."""
    content = """
  <div class="header">
    <div class="brand-group">
      <span class="brand-title">AGRONEX</span>
      <span class="brand-sub">Consola Ejecutiva Territorial</span>
    </div>
    <div style="display: flex; gap: 10px; align-items: center;">
      <span class="role-chip">ADMINISTRADOR</span>
      <span class="sync-badge">VALLE ACTIVO</span>
    </div>
  </div>

  <div class="content">
    <!-- Resumen Macro del Valle -->
    <div class="card">
      <div class="card-header">
        <div>
          <div style="font-size: 15px; color: #22C55E; font-weight: 700;">SUPERVISION AGROCLIMATICA Y CATASTRAL</div>
          <div style="font-size: 26px; font-weight: 800; color: #EDF3EE; margin-top: 2px;">Valle de Andarapa</div>
        </div>
        <span class="badge-tag badge-success">Campana 2026</span>
      </div>
      <div style="font-size: 16px; color: #909E92;">
        Distrito de Andarapa · Provincia de Andahuaylas · Apurimac, Peru
      </div>
      <div style="display: flex; gap: 10px; margin-top: 12px;">
        <span class="badge-tag badge-info">5 Sectores Productivos</span>
        <span class="badge-tag badge-harvest">2,850 m s.n.m. Prom.</span>
      </div>
    </div>

    <!-- Cuadricula de 4 KPIs Estrategicos -->
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
      <div class="card" style="padding: 22px;">
        <div style="font-size: 14px; color: #909E92; font-weight: 700;">PRODUCTORES EN PADRON</div>
        <div style="font-size: 40px; font-weight: 900; color: #22C55E; font-family: monospace; margin: 4px 0;">15</div>
        <div style="font-size: 13px; color: #B5C2B7;">14 muestra cientifica N=14</div>
      </div>
      <div class="card" style="padding: 22px;">
        <div style="font-size: 14px; color: #909E92; font-weight: 700;">PARCELAS CATASTRADAS</div>
        <div style="font-size: 40px; font-weight: 900; color: #38BDF8; font-family: monospace; margin: 4px 0;">14</div>
        <div style="font-size: 13px; color: #B5C2B7;">14.44 ha bajo monitoreo</div>
      </div>
      <div class="card" style="padding: 22px;">
        <div style="font-size: 14px; color: #909E92; font-weight: 700;">ARBOLES DE PALTO HASS</div>
        <div style="font-size: 40px; font-weight: 900; color: #F59E0B; font-family: monospace; margin: 4px 0;">3,650</div>
        <div style="font-size: 13px; color: #B5C2B7;">14 lotes georreferenciados</div>
      </div>
      <div class="card" style="padding: 22px;">
        <div style="font-size: 14px; color: #909E92; font-weight: 700;">MATERIA SECA MAXIMA</div>
        <div style="font-size: 40px; font-weight: 900; color: #22C55E; font-family: monospace; margin: 4px 0;">24.0%</div>
        <div style="font-size: 13px; color: #22C55E; font-weight: 700;">RN-03 Conforme (&gt;=21.5%)</div>
      </div>
    </div>

    <!-- Cobertura Territorial por Sectores -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">Padron & Cobertura Territorial</span>
        <span style="font-size: 15px; color: #22C55E; font-weight: 700;">Ver Padron (14) &rarr;</span>
      </div>
      <div style="display: flex; flex-direction: column; gap: 12px;">
        <div style="display: flex; justify-content: space-between; align-items: center; padding: 10px 0; border-bottom: 1px solid #1A211C;">
          <div>
            <div style="font-size: 17px; font-weight: 700; color: #EDF3EE;">Sector Chuspi (Alta y Baja)</div>
            <div style="font-size: 14px; color: #909E92;">5 productores · 6 parcelas · 1,520 arboles</div>
          </div>
          <span class="badge-tag badge-success">ACTIVO</span>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center; padding: 10px 0; border-bottom: 1px solid #1A211C;">
          <div>
            <div style="font-size: 17px; font-weight: 700; color: #EDF3EE;">Sector Huancas</div>
            <div style="font-size: 14px; color: #909E92;">4 productores · 4 parcelas · 980 arboles</div>
          </div>
          <span class="badge-tag badge-success">ACTIVO</span>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center; padding: 10px 0;">
          <div>
            <div style="font-size: 17px; font-weight: 700; color: #EDF3EE;">Sectores Toxama y Mayabamba</div>
            <div style="font-size: 14px; color: #909E92;">5 productores · 4 parcelas · 1,150 arboles</div>
          </div>
          <span class="badge-tag badge-success">ACTIVO</span>
        </div>
      </div>
    </div>

    <!-- Auditoria en Tiempo Real -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">Auditoria de Campo en Tiempo Real</span>
        <span class="badge-tag badge-info">Sync Activo</span>
      </div>
      <div style="font-size: 16px; color: #B5C2B7; line-height: 1.5;">
        Ultima labor recibida: Cosecha LOTE-AND-001 (Don Fortunato Quispe)<br>
        28 jabas (560 kg) · Materia Seca 22.8% · GPS validado +/- 3.2 m
      </div>
    </div>
  </div>
"""
    return wrap_mobile_html(content, active_tab="Inicio")


def get_html_figura_22_b() -> str:
    """Figura 22 b: Padrón oficial de productores móvil."""
    content = """
  <div class="header">
    <div class="brand-group">
      <span class="brand-title">AGRONEX</span>
      <span class="brand-sub">Padron Oficial de Productores</span>
    </div>
    <div style="display: flex; gap: 10px; align-items: center;">
      <span class="role-chip">ADMINISTRADOR</span>
      <span class="sync-badge">N=14 OFICIAL</span>
    </div>
  </div>

  <div class="content">
    <!-- Barra de Busqueda y Filtros -->
    <div class="card" style="padding: 20px;">
      <div style="height: 56px; background: #1A211C; border: 1.5px solid #252E27; border-radius: 12px; padding: 0 18px; display: flex; align-items: center; justify-content: space-between; font-size: 18px; color: #909E92;">
        <span>Buscar por DNI, Nombre o Sector...</span>
        <span style="color: #22C55E;">Buscar</span>
      </div>
      <div style="display: flex; gap: 10px; margin-top: 14px; overflow-x: auto;">
        <span class="badge-tag badge-success">Todos (15)</span>
        <span class="badge-tag badge-info">Huancas (4)</span>
        <span class="badge-tag badge-info">Chuspi (5)</span>
        <span class="badge-tag badge-info">Andarapa (6)</span>
      </div>
    </div>

    <!-- Lista de Productores Registrados -->
    <div class="card" style="padding: 22px;">
      <div class="card-header">
        <span class="card-title">Productores de Andarapa (N=14)</span>
        <span class="badge-tag badge-success">Muestra Activa</span>
      </div>
      <div style="display: flex; flex-direction: column; gap: 14px;">
        <div style="background: #1A211C; border: 1.5px solid #2D593E; border-radius: 12px; padding: 14px 18px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="font-size: 19px; font-weight: 700; color: #22C55E;">Don Fortunato Quispe Condori</div>
            <div style="font-size: 14px; color: #909E92; margin-top: 2px;">DNI: 20000002 · Sector Chuspi Alta · 1 predio / 1 lote</div>
          </div>
          <span class="badge-tag badge-success">ACTIVO</span>
        </div>

        <div style="background: #1A211C; border: 1.5px solid #252E27; border-radius: 12px; padding: 14px 18px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="font-size: 19px; font-weight: 700; color: #EDF3EE;">Epifania Miranda Valenzuela</div>
            <div style="font-size: 14px; color: #909E92; margin-top: 2px;">DNI: 20000001 · Sector Toxpay · 1 predio / 1 lote</div>
          </div>
          <span class="badge-tag badge-success">ACTIVO</span>
        </div>

        <div style="background: #1A211C; border: 1.5px solid #252E27; border-radius: 12px; padding: 14px 18px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="font-size: 19px; font-weight: 700; color: #EDF3EE;">Benancio Alcarraz Rojas</div>
            <div style="font-size: 14px; color: #909E92; margin-top: 2px;">DNI: 20000003 · Sector Huancas · 1 predio / 1 lote</div>
          </div>
          <span class="badge-tag badge-success">ACTIVO</span>
        </div>

        <div style="background: #1A211C; border: 1.5px solid #252E27; border-radius: 14px; padding: 14px 18px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="font-size: 19px; font-weight: 700; color: #EDF3EE;">Saturnina Cardenas Vega</div>
            <div style="font-size: 14px; color: #909E92; margin-top: 2px;">DNI: 20000004 · Sector Chuspi · 1 predio / 1 lote</div>
          </div>
          <span class="badge-tag badge-success">ACTIVO</span>
        </div>

        <div style="background: #1A211C; border: 1.5px solid #252E27; border-radius: 14px; padding: 14px 18px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="font-size: 19px; font-weight: 700; color: #EDF3EE;">Teofilo Mendoza Palomino</div>
            <div style="font-size: 14px; color: #909E92; margin-top: 2px;">DNI: 20000005 · Sector Mayabamba · 1 predio / 1 lote</div>
          </div>
          <span class="badge-tag badge-success">ACTIVO</span>
        </div>
      </div>
    </div>

    <!-- Boton Registrar Nuevo Productor -->
    <div style="height: 72px; background: #1F6B43; border: 1.5px solid #22C55E; border-radius: 16px; display: flex; align-items: center; justify-content: center; font-size: 21px; font-weight: 700; color: #FFFFFF; box-shadow: 0 4px 16px rgba(31,107,67,0.4);">
      + REGISTRAR NUEVO PRODUCTOR
    </div>
  </div>
"""
    return wrap_mobile_html(content, active_tab="Mi Lote")


def get_html_figura_23_a() -> str:
    """Figura 23 a: Catastro de parcelas georreferenciadas con validación altitudinal RN-04."""
    content = """
  <div class="header">
    <div class="brand-group">
      <span class="brand-title">AGRONEX</span>
      <span class="brand-sub">Catastro Georreferenciado</span>
    </div>
    <div style="display: flex; gap: 10px; align-items: center;">
      <span class="role-chip">ADMINISTRADOR</span>
      <span class="sync-badge">GPS SATELITAL</span>
    </div>
  </div>

  <div class="content">
    <!-- Ficha Predial Catastrada -->
    <div class="card">
      <div class="card-header">
        <div>
          <div style="font-size: 15px; color: #22C55E; font-weight: 700;">REGISTRO CATASTRAL DE TERRENO</div>
          <div style="font-size: 26px; font-weight: 800; color: #EDF3EE; margin-top: 2px;">Parcela Chuspi Alta</div>
        </div>
        <span class="badge-tag badge-success">RN-04 CONFORME</span>
      </div>
      <div style="font-size: 16px; color: #909E92;">
        Titular: Don Fortunato Quispe Condori · Codigo Predial: PRED-AND-001
      </div>
    </div>

    <!-- Coordenadas Satelitales y Altitud RN-04 -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">Metadatos Geodesicos WGS84</span>
        <span class="badge-tag badge-info">Precision +/- 3.2 m</span>
      </div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
        <div style="background: #1A211C; border-radius: 12px; padding: 16px;">
          <div style="font-size: 14px; color: #909E92;">Latitud (Sur)</div>
          <div style="font-size: 22px; font-weight: 700; color: #EDF3EE; font-family: monospace;">-13.589142°</div>
        </div>
        <div style="background: #1A211C; border-radius: 12px; padding: 16px;">
          <div style="font-size: 14px; color: #909E92;">Longitud (Oeste)</div>
          <div style="font-size: 22px; font-weight: 700; color: #EDF3EE; font-family: monospace;">-73.341250°</div>
        </div>
        <div style="background: #1A211C; border-radius: 12px; padding: 16px;">
          <div style="font-size: 14px; color: #909E92;">Altitud Medida (RN-04)</div>
          <div style="font-size: 22px; font-weight: 700; color: #22C55E; font-family: monospace;">2,850 m s.n.m.</div>
        </div>
        <div style="background: #1A211C; border-radius: 12px; padding: 16px;">
          <div style="font-size: 14px; color: #909E92;">Rango Permitido</div>
          <div style="font-size: 22px; font-weight: 700; color: #38BDF8; font-family: monospace;">2000-3800 m</div>
        </div>
      </div>
    </div>

    <!-- Poligono Predial -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">Poligono de Vertices Catastrales</span>
        <span class="badge-tag badge-success">Area: 5,000 m² (0.5 ha)</span>
      </div>
      <div style="height: 560px; background: #161D17; border-radius: 14px; border: 1.5px solid #252E27; display: flex; align-items: center; justify-content: center; position: relative;">
        <!-- SVG Poligono de vertices -->
        <svg width="560" height="420" viewBox="0 0 400 300" fill="none">
          <polygon points="60,80 340,60 310,240 80,220" fill="rgba(31,107,67,0.3)" stroke="#22C55E" stroke-width="2.5"/>
          <circle cx="60" cy="80" r="8" fill="#38BDF8"/>
          <text x="60" y="65" fill="#38BDF8" font-size="14" font-weight="bold">V1 (-13.5889, -73.3415)</text>
          <circle cx="340" cy="60" r="8" fill="#38BDF8"/>
          <text x="240" y="50" fill="#38BDF8" font-size="14" font-weight="bold">V2 (-13.5888, -73.3409)</text>
          <circle cx="310" cy="240" r="8" fill="#38BDF8"/>
          <text x="230" y="265" fill="#38BDF8" font-size="14" font-weight="bold">V3 (-13.5895, -73.3410)</text>
          <circle cx="80" cy="220" r="8" fill="#38BDF8"/>
          <text x="30" y="245" fill="#38BDF8" font-size="14" font-weight="bold">V4 (-13.5894, -73.3416)</text>
          <text x="200" y="155" text-anchor="middle" fill="#FFFFFF" font-size="18" font-weight="bold">LOTE-AND-001 (320 Plantas)</text>
        </svg>
      </div>
    </div>

    <!-- Acciones Catastrales -->
    <div style="height: 72px; background: #1F6B43; border: 1.5px solid #22C55E; border-radius: 16px; display: flex; align-items: center; justify-content: center; font-size: 21px; font-weight: 700; color: #FFFFFF;">
      ACTUALIZAR DELIMITACION CATASTRAL &rarr;
    </div>
  </div>
"""
    return wrap_mobile_html(content, active_tab="Mi Lote")


def get_html_figura_23_b() -> str:
    """Figura 23 b: Selector cartografico interactivo para delimitacion predial."""
    content = """
  <div class="header">
    <div class="brand-group">
      <span class="brand-title">AGRONEX</span>
      <span class="brand-sub">Selector Cartografico Interactivo</span>
    </div>
    <div style="display: flex; gap: 10px; align-items: center;">
      <span class="role-chip">ADMINISTRADOR</span>
      <span class="sync-badge">MAPA SATELITAL</span>
    </div>
  </div>

  <div class="content">
    <!-- Controles del Visor de Mapa -->
    <div class="card" style="padding: 20px;">
      <div class="card-header" style="margin-bottom: 0;">
        <div>
          <span class="card-title">Delimitacion Predial Interactiva</span>
          <div style="font-size: 15px; color: #909E92; margin-top: 4px;">Toque el mapa para colocar vertices catastrales</div>
        </div>
        <span class="badge-tag badge-success">Capa Satelite HD</span>
      </div>
    </div>

    <!-- Visor de Mapa Grande -->
    <div class="card" style="padding: 0; overflow: hidden; border-color: #2D593E;">
      <div style="height: 1050px; background: #0E1A11; position: relative; display: flex; flex-direction: column; justify-content: space-between; padding: 24px;">
        <!-- Fondo de mapa simulado con lineas de relieve y parcelas -->
        <svg width="100%" height="100%" style="position: absolute; top:0; left:0; width:100%; height:100%;">
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#16291C" stroke-width="1"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
          <!-- Curvas de nivel topograficas -->
          <path d="M -50 200 Q 200 100 500 250 T 1100 180" fill="none" stroke="#1F3D29" stroke-width="2"/>
          <path d="M -50 400 Q 250 300 600 450 T 1100 380" fill="none" stroke="#1F3D29" stroke-width="2"/>
          <path d="M -50 600 Q 300 500 700 650 T 1100 580" fill="none" stroke="#1F3D29" stroke-width="2"/>
          <!-- Parcelas adyacentes -->
          <polygon points="120,180 380,140 420,380 180,420" fill="rgba(34,197,94,0.25)" stroke="#22C55E" stroke-width="3"/>
          <polygon points="450,120 720,100 750,320 480,340" fill="rgba(56,189,248,0.15)" stroke="#38BDF8" stroke-width="2"/>
          <polygon points="200,460 440,440 480,680 230,700" fill="rgba(245,158,11,0.15)" stroke="#F59E0B" stroke-width="2"/>
          <!-- Marcador GPS central -->
          <circle cx="280" cy="280" r="16" fill="#EF4444" stroke="#FFFFFF" stroke-width="3"/>
          <circle cx="280" cy="280" r="32" fill="none" stroke="#EF4444" stroke-width="2" stroke-dasharray="4,4"/>
        </svg>

        <!-- Controles superiores flotantes -->
        <div style="position: relative; z-index: 2; display: flex; justify-content: space-between;">
          <div style="background: rgba(12,16,13,0.9); border: 1px solid #2D593E; border-radius: 12px; padding: 12px 18px; font-size: 16px; color: #22C55E; font-weight: 700;">
            Sector: Chuspi Alta (2,850 m)
          </div>
          <div style="background: rgba(12,16,13,0.9); border: 1px solid #252E27; border-radius: 12px; padding: 12px 18px; font-size: 16px; color: #EDF3EE;">
            Zoom: 18x (Catastro)
          </div>
        </div>

        <!-- Telemetria inferior flotante -->
        <div style="position: relative; z-index: 2; background: rgba(12,16,13,0.95); border: 1px solid #2D593E; border-radius: 14px; padding: 18px 24px;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <div>
              <div style="font-size: 18px; font-weight: 700; color: #EDF3EE;">Lote Seleccionado: LOTE-AND-001</div>
              <div style="font-size: 14px; color: #22C55E; font-family: monospace; margin-top: 4px;">
                LAT: -13.589142 | LON: -73.341250 | AREA: 5,000 m²
              </div>
            </div>
            <span class="badge-tag badge-success">ASIGNADO</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Boton Confirmar Poligono -->
    <div style="height: 72px; background: #1F6B43; border: 1.5px solid #22C55E; border-radius: 16px; display: flex; align-items: center; justify-content: center; font-size: 21px; font-weight: 700; color: #FFFFFF; box-shadow: 0 4px 16px rgba(31,107,67,0.4);">
      CONFIRMAR DELIMITACION CARTOGRAFICA &rarr;
    </div>
  </div>
"""
    return wrap_mobile_html(content, active_tab="Mi Lote")


def get_html_figura_24_mobile() -> str:
    """Figura 24 movil: Modulo de investigacion cientifica y matriz SPSS N=14."""
    content = """
  <div class="header">
    <div class="brand-group">
      <span class="brand-title">AGRONEX</span>
      <span class="brand-sub">Investigacion Cientifica Cuasiexperimental</span>
    </div>
    <div style="display: flex; gap: 10px; align-items: center;">
      <span class="role-chip">INVESTIGADOR</span>
      <span class="sync-badge">SPSS N=14</span>
    </div>
  </div>

  <div class="content">
    <!-- Ficha del Diseno Experimental -->
    <div class="card">
      <div class="card-header">
        <div>
          <div style="font-size: 15px; color: #22C55E; font-weight: 700;">DISENO CUASIEXPERIMENTAL PRETEST / POSTTEST</div>
          <div style="font-size: 24px; font-weight: 800; color: #EDF3EE; margin-top: 2px;">Impacto de AGRONEX en Andarapa</div>
        </div>
        <span class="badge-tag badge-success">p &lt; 0.001</span>
      </div>
      <div style="font-size: 16px; color: #909E92;">
        Muestra intencional no probabilistica de N=14 productores de palto Hass
      </div>
    </div>

    <!-- Metricas de Contraste Estadistico -->
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
      <div class="card" style="padding: 20px;">
        <div style="font-size: 14px; color: #909E92; font-weight: 700;">REGISTRO OPORTUNO</div>
        <div style="font-size: 34px; font-weight: 900; color: #22C55E; font-family: monospace; margin: 4px 0;">+68.4%</div>
        <div style="font-size: 13px; color: #B5C2B7;">De 21.4% a 89.8% postest</div>
      </div>
      <div class="card" style="padding: 20px;">
        <div style="font-size: 14px; color: #909E92; font-weight: 700;">TRAZABILIDAD EXPORT.</div>
        <div style="font-size: 34px; font-weight: 900; color: #38BDF8; font-family: monospace; margin: 4px 0;">+85.7%</div>
        <div style="font-size: 13px; color: #B5C2B7;">De 14.3% a 100% con QR</div>
      </div>
    </div>

    <!-- Resumen de Prueba t de Student -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">Prueba de Hipotesis (t de Student Pareada)</span>
        <span class="badge-tag badge-success">Significativa</span>
      </div>
      <div style="display: flex; flex-direction: column; gap: 12px; font-size: 16px;">
        <div style="display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #1A211C;">
          <span style="color: #909E92;">Estadistico t Calculado:</span>
          <span style="font-weight: 700; color: #EDF3EE; font-family: monospace;">t = -12.482</span>
        </div>
        <div style="display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #1A211C;">
          <span style="color: #909E92;">Grados de Libertad (gl):</span>
          <span style="font-weight: 700; color: #EDF3EE; font-family: monospace;">13 (N - 1)</span>
        </div>
        <div style="display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #1A211C;">
          <span style="color: #909E92;">Nivel de Significancia (p-valor):</span>
          <span style="font-weight: 700; color: #22C55E; font-family: monospace;">p = 0.00001 (&lt; 0.05)</span>
        </div>
        <div style="display: flex; justify-content: space-between; padding: 10px 0;">
          <span style="color: #909E92;">Decision Estadistica:</span>
          <span style="font-weight: 700; color: #22C55E;">Se rechaza Hipotesis Nula (H0)</span>
        </div>
      </div>
    </div>

    <!-- Botones de Exportacion SPSS / Excel -->
    <div style="display: flex; gap: 14px;">
      <div style="flex: 1; height: 72px; background: #1F6B43; border-radius: 16px; display: flex; align-items: center; justify-content: center; font-size: 19px; font-weight: 700; color: #FFFFFF;">
        EXPORTAR SPSS (.sps)
      </div>
      <div style="flex: 1; height: 72px; background: #1A3D28; border: 1.5px solid #2D593E; border-radius: 16px; display: flex; align-items: center; justify-content: center; font-size: 19px; font-weight: 700; color: #22C55E;">
        EXPORTAR EXCEL (.xlsx)
      </div>
    </div>
  </div>
"""
    return wrap_mobile_html(content, active_tab="Ajustes")


def get_html_figura_25_a() -> str:
    """Figura 25 a: Configuracion del sistema y conmutador de entorno."""
    content = """
  <div class="header">
    <div class="brand-group">
      <span class="brand-title">AGRONEX</span>
      <span class="brand-sub">Configuracion del Sistema</span>
    </div>
    <div style="display: flex; gap: 10px; align-items: center;">
      <span class="role-chip">ADMINISTRADOR</span>
      <span class="sync-badge">SISTEMA OK</span>
    </div>
  </div>

  <div class="content">
    <!-- Conmutador de Entorno de Base de Datos -->
    <div class="card" style="border-color: #2D593E; background: #141E16;">
      <div class="card-header">
        <div>
          <div style="font-size: 15px; color: #22C55E; font-weight: 700;">CONMUTADOR DE ENTORNO OPERATIVO</div>
          <div style="font-size: 24px; font-weight: 800; color: #EDF3EE; margin-top: 2px;">Entorno de Demostracion</div>
        </div>
        <span class="badge-tag badge-success">ACTIVO</span>
      </div>
      <div style="font-size: 16px; color: #B5C2B7; margin-bottom: 18px;">
        Padron activo con muestra cientifica de N=14 productores de Andarapa y datos pretest/posttest.
      </div>
      <div style="display: flex; gap: 12px;">
        <div style="flex: 1; height: 56px; background: #1F6B43; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 17px; font-weight: 700; color: #FFFFFF;">
          Modo Demostracion
        </div>
        <div style="flex: 1; height: 56px; background: #1A211C; border: 1.5px solid #252E27; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 17px; font-weight: 700; color: #909E92;">
          Produccion Limpia
        </div>
      </div>
    </div>

    <!-- Preferencias de Tema Visual -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">Tema Visual (Tokens Andinos)</span>
        <span class="badge-tag badge-info">WCAG AAA</span>
      </div>
      <div style="font-size: 16px; color: #909E92; margin-bottom: 16px;">
        Disenado para contraste solar optimo a 2,850 m s.n.m.
      </div>
      <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;">
        <div style="background: #1A3D28; border: 1.5px solid #22C55E; border-radius: 12px; padding: 14px; text-align: center;">
          <div style="font-size: 16px; font-weight: 700; color: #22C55E;">Modo Oscuro</div>
          <div style="font-size: 12px; color: #B5C2B7; margin-top: 2px;">Activo</div>
        </div>
        <div style="background: #1A211C; border: 1.5px solid #252E27; border-radius: 12px; padding: 14px; text-align: center;">
          <div style="font-size: 16px; font-weight: 700; color: #EDF3EE;">Modo Claro</div>
          <div style="font-size: 12px; color: #909E92; margin-top: 2px;">Solar</div>
        </div>
        <div style="background: #1A211C; border: 1.5px solid #252E27; border-radius: 12px; padding: 14px; text-align: center;">
          <div style="font-size: 16px; font-weight: 700; color: #EDF3EE;">Automatico</div>
          <div style="font-size: 12px; color: #909E92; margin-top: 2px;">Sistema</div>
        </div>
      </div>
    </div>

    <!-- Telemetria del Servidor y Base de Datos -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">Telemetria de Infraestructura</span>
        <span class="badge-tag badge-success">Bun v1.2</span>
      </div>
      <div style="display: flex; flex-direction: column; gap: 12px; font-size: 16px;">
        <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #1A211C;">
          <span style="color: #909E92;">Motor Backend:</span>
          <span style="font-weight: 700; color: #EDF3EE;">Bun v1.2 + Hono v4 (VPS)</span>
        </div>
        <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #1A211C;">
          <span style="color: #909E92;">Base de Datos:</span>
          <span style="font-weight: 700; color: #EDF3EE;">PostgreSQL 17 (Nativo pg)</span>
        </div>
        <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #1A211C;">
          <span style="color: #909E92;">Estado Transaccional:</span>
          <span style="font-weight: 700; color: #22C55E;">withTx + Savepoints OK</span>
        </div>
        <div style="display: flex; justify-content: space-between; padding: 8px 0;">
          <span style="color: #909E92;">Latencia Visual Offline:</span>
          <span style="font-weight: 700; color: #22C55E;">0 ms (Optimistic Outbox)</span>
        </div>
      </div>
    </div>

    <!-- Boton de Auditoria -->
    <div style="height: 72px; background: #1F6B43; border: 1.5px solid #22C55E; border-radius: 16px; display: flex; align-items: center; justify-content: center; font-size: 21px; font-weight: 700; color: #FFFFFF;">
      VER REGISTRO DE AUDITORIA COMPLETO &rarr;
    </div>
  </div>
"""
    return wrap_mobile_html(content, active_tab="Ajustes")


def get_html_figura_25_b() -> str:
    """Figura 25 b: Confirmación transaccional y modo de mantenimiento."""
    content = """
  <div class="header">
    <div class="brand-group">
      <span class="brand-title">AGRONEX</span>
      <span class="brand-sub">Proteccion Transaccional</span>
    </div>
    <div style="display: flex; gap: 10px; align-items: center;">
      <span class="role-chip">ADMINISTRADOR</span>
      <span class="sync-badge">SEGURIDAD</span>
    </div>
  </div>

  <div class="content">
    <!-- Modal de Confirmacion Transaccional -->
    <div class="card" style="border-color: #F59E0B; background: #1F190E; padding: 30px;">
      <div style="text-align: center; margin-bottom: 20px;">
        <div style="width: 70px; height: 70px; background: rgba(245,158,11,0.2); border: 2px solid #F59E0B; border-radius: 35px; display: inline-flex; align-items: center; justify-content: center; font-size: 32px; color: #F59E0B; font-weight: 900;">
          !
        </div>
        <div style="font-size: 24px; font-weight: 800; color: #FFFFFF; margin-top: 14px;">Confirmar Cambio de Entorno</div>
        <div style="font-size: 16px; color: #F59E0B; margin-top: 4px;">Accion Administrativa Restringida</div>
      </div>
      <div style="font-size: 16px; color: #EDF3EE; line-height: 1.6; text-align: center; margin-bottom: 24px;">
        Esta a punto de conmutar al entorno de <strong>Produccion Limpia</strong>. Los registros locales del padron de prueba se archivaran en la tabla de auditoria del sistema sin perdida de informacion.
      </div>
      <div style="display: flex; flex-direction: column; gap: 12px;">
        <div style="height: 64px; background: #A25700; border: 1.5px solid #F59E0B; border-radius: 14px; display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: 700; color: #FFFFFF;">
          CONFIRMAR CONMUTACION &rarr;
        </div>
        <div style="height: 60px; background: #1A211C; border: 1.5px solid #252E27; border-radius: 14px; display: flex; align-items: center; justify-content: center; font-size: 18px; font-weight: 700; color: #909E92;">
          Cancelar Operacion
        </div>
      </div>
    </div>

    <!-- Modo de Mantenimiento Tecnico -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">Modo Mantenimiento Tecnico</span>
        <span class="badge-tag badge-danger">HTTP 503</span>
      </div>
      <div style="font-size: 16px; color: #909E92; line-height: 1.5; margin-bottom: 16px;">
        Al activar este modo, la sincronizacion de los productores se suspende temporalmente con mensaje explicativo, protegiendo las mutaciones encoladas en outbox local.
      </div>
      <div style="display: flex; justify-content: space-between; align-items: center; background: #1A211C; border-radius: 12px; padding: 16px 20px;">
        <div>
          <div style="font-size: 18px; font-weight: 700; color: #EDF3EE;">Suspender Sincronizacion</div>
          <div style="font-size: 14px; color: #909E92;">Preserva cola local outbox</div>
        </div>
        <span class="badge-tag badge-info">DESACTIVADO</span>
      </div>
    </div>

    <!-- Registro de Auditoria de Seguridad -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">Auditoria del Sistema</span>
        <span class="badge-tag badge-success">system_audit_logs</span>
      </div>
      <div style="font-size: 15px; color: #909E92; line-height: 1.5;">
        Ultimo evento: SYS_MODE_DEMO_VERIFIED por DNI 10000001<br>
        Fecha: 2026-10-13 09:30:15 (America/Lima) · IP: 192.168.1.50
      </div>
    </div>
  </div>
"""
    return wrap_mobile_html(content, active_tab="Ajustes")


def get_html_figura_26_a() -> str:
    """Figura 26 a: Ficha pública de trazabilidad por escaneo QR."""
    content = """
  <div class="header">
    <div class="brand-group">
      <span class="brand-title">AGRONEX</span>
      <span class="brand-sub">Ficha Publica de Trazabilidad QR</span>
    </div>
    <div style="display: flex; gap: 10px; align-items: center;">
      <span class="role-chip">PUBLICO</span>
      <span class="sync-badge">CERTIFICADO</span>
    </div>
  </div>

  <div class="content">
    <!-- Cabecera de Certificacion de Origen -->
    <div class="card" style="border-color: #2D593E; background: #141E16;">
      <div class="card-header">
        <div>
          <div style="font-size: 15px; color: #22C55E; font-weight: 700;">PASAPORTE DIGITAL DE EXPORTACION</div>
          <div style="font-size: 26px; font-weight: 800; color: #FFFFFF; margin-top: 2px;">Palto Hass de Andarapa</div>
        </div>
        <span class="badge-tag badge-success">RN-03 CONFORME</span>
      </div>
      <div style="font-size: 16px; color: #B5C2B7;">
        Distrito de Andarapa · Provincia de Andahuaylas · Apurimac, Peru
      </div>
      <div style="display: flex; gap: 10px; margin-top: 14px;">
        <span class="badge-tag badge-success">Lote: LOTE-AND-001</span>
        <span class="badge-tag badge-info">Altitud: 2,850 m</span>
      </div>
    </div>

    <!-- Indicador de Materia Seca RN-03 -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">Porcentaje de Materia Seca (RN-03)</span>
        <span class="badge-tag badge-harvest">Estandar &gt;= 21.5%</span>
      </div>
      <div style="display: flex; align-items: center; justify-content: space-between; background: #1A211C; border-radius: 14px; padding: 20px 24px;">
        <div>
          <div style="font-size: 44px; font-weight: 900; color: #22C55E; font-family: monospace;">22.8 %</div>
          <div style="font-size: 15px; color: #B5C2B7; margin-top: 2px;">Materia Seca Certificada al Corte</div>
        </div>
        <div style="text-align: right;">
          <span class="badge-tag badge-success" style="font-size: 18px; padding: 8px 16px;">EXPORTABLE</span>
          <div style="font-size: 13px; color: #909E92; margin-top: 6px;">Laboratorio Acreditado</div>
        </div>
      </div>
    </div>

    <!-- Datos del Productor y Predio -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">Origen y Titularidad</span>
        <span class="badge-tag badge-info">Trazabilidad Total</span>
      </div>
      <div style="display: flex; flex-direction: column; gap: 10px; font-size: 16px;">
        <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #1A211C;">
          <span style="color: #909E92;">Productor Titular:</span>
          <span style="font-weight: 700; color: #EDF3EE;">Don Fortunato Quispe Condori</span>
        </div>
        <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #1A211C;">
          <span style="color: #909E92;">Parcela Catastrada:</span>
          <span style="font-weight: 700; color: #EDF3EE;">Chuspi Alta (Sector Chuspi)</span>
        </div>
        <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #1A211C;">
          <span style="color: #909E92;">Superficie Monitoreada:</span>
          <span style="font-weight: 700; color: #EDF3EE;">0.50 ha · 320 Plantas Hass</span>
        </div>
        <div style="display: flex; justify-content: space-between; padding: 8px 0;">
          <span style="color: #909E92;">Fecha de Cosecha:</span>
          <span style="font-weight: 700; color: #22C55E;">13 de Octubre de 2026</span>
        </div>
      </div>
    </div>

    <!-- Sello Criptografico Inmutable -->
    <div class="card" style="text-align: center; padding: 22px;">
      <div style="font-size: 14px; color: #22C55E; font-weight: 700;">SELLO CRIPTOGRAFICO DE INMUTABILIDAD (RN-01)</div>
      <div style="font-family: monospace; font-size: 14px; color: #909E92; margin-top: 6px;">
        UUID: 3f8a9b2c-e1d4-4a6f-9872-5b6a7c8d9e0f<br>
        HASH: sha256:4d7c8e9f1a2b3c4d5e6f7a8b9c0d1e2f3a4b...
      </div>
    </div>
  </div>
"""
    return wrap_mobile_html(content, active_tab="Inicio")


def get_html_figura_26_b() -> str:
    """Figura 26 b: Pasaporte digital de lote con galería de evidencias y bitácora móvil."""
    content = """
  <div class="header">
    <div class="brand-group">
      <span class="brand-title">AGRONEX</span>
      <span class="brand-sub">Bitacora de Trazabilidad de Campo</span>
    </div>
    <div style="display: flex; gap: 10px; align-items: center;">
      <span class="role-chip">PUBLICO</span>
      <span class="sync-badge">BITACORA</span>
    </div>
  </div>

  <div class="content">
    <!-- Resumen de Ciclo Productivo -->
    <div class="card">
      <div class="card-header">
        <div>
          <div style="font-size: 15px; color: #22C55E; font-weight: 700;">HISTORIAL DE MANEJO AGRONOMICO</div>
          <div style="font-size: 24px; font-weight: 800; color: #EDF3EE; margin-top: 2px;">Ciclo Fenologico 2026</div>
        </div>
        <span class="badge-tag badge-success">100% Organico</span>
      </div>
      <div style="font-size: 16px; color: #909E92;">
        Trazabilidad integral desde floracion, cuajado hasta cosecha final
      </div>
    </div>

    <!-- Linea de Tiempo de Labores Clave -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">Eventos Agronomicos Verificados</span>
        <span class="badge-tag badge-info">Auditoria GPS</span>
      </div>
      <div style="display: flex; flex-direction: column; gap: 14px;">
        <div style="border-left: 3px solid #22C55E; padding-left: 18px;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-size: 18px; font-weight: 700; color: #22C55E;">Cosecha Selectiva de Palta</span>
            <span style="font-size: 14px; color: #909E92;">13 Oct 2026</span>
          </div>
          <div style="font-size: 15px; color: #B5C2B7; margin-top: 4px;">
            28 jabas (560 kg) netos · Materia seca 22.8% (RN-03) · GPS validado
          </div>
        </div>

        <div style="border-left: 3px solid #38BDF8; padding-left: 18px;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-size: 18px; font-weight: 700; color: #38BDF8;">Nutricion Foliar (Extracto de Algas)</span>
            <span style="font-size: 14px; color: #909E92;">22 Set 2026</span>
          </div>
          <div style="font-size: 15px; color: #B5C2B7; margin-top: 4px;">
            Aplicacion preventiva para llenado de fruto · Dosis 2.5 L/ha
          </div>
        </div>

        <div style="border-left: 3px solid #F59E0B; padding-left: 18px;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-size: 18px; font-weight: 700; color: #F59E0B;">Riego Tecnificado por Goteo</span>
            <span style="font-size: 14px; color: #909E92;">15 Set 2026</span>
          </div>
          <div style="font-size: 15px; color: #B5C2B7; margin-top: 4px;">
            Lamina de riego 4.2 L/h · Humedad de suelo 22% conforme
          </div>
        </div>

        <div style="border-left: 3px solid #C084FC; padding-left: 18px;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-size: 18px; font-weight: 700; color: #C084FC;">Poda Sanitaria y Aireacion</span>
            <span style="font-size: 14px; color: #909E92;">10 Ago 2026</span>
          </div>
          <div style="font-size: 15px; color: #B5C2B7; margin-top: 4px;">
            Eliminacion de ramas secas y control de luz en copa central
          </div>
        </div>
      </div>
    </div>

    <!-- Galeria de Evidencias Fotograficas -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">Evidencias Fotograficas en Terreno</span>
        <span class="badge-tag badge-success">4 Fotos</span>
      </div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
        <div style="height: 160px; background: #162419; border-radius: 12px; border: 1px solid #2D593E; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 10px;">
          <div style="font-size: 15px; font-weight: 700; color: #22C55E;">Cosecha Fruto</div>
          <div style="font-size: 12px; color: #909E92; margin-top: 4px;">13 Oct · GPS +/- 3.2m</div>
        </div>
        <div style="height: 160px; background: #162419; border-radius: 12px; border: 1px solid #2D593E; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 10px;">
          <div style="font-size: 15px; font-weight: 700; color: #22C55E;">Planta Hass</div>
          <div style="font-size: 12px; color: #909E92; margin-top: 4px;">22 Set · GPS +/- 3.1m</div>
        </div>
      </div>
    </div>

    <!-- Garantia Institucional -->
    <div style="text-align: center; padding: 10px; font-size: 15px; color: #677569;">
      AGRONEX OS · Universidad Nacional Jose Maria Arguedas (UNAJMA)<br>
      Plataforma de Trazabilidad y Gestion Agricola · Andarapa 2026
    </div>
  </div>
"""
    return wrap_mobile_html(content, active_tab="Inicio")


# ============================================================================
# RUNNER PRINCIPAL
# ============================================================================

def generate_all_modern_mobile_screens(out_dir: Path = FIGURES_DIR):
    out_dir.mkdir(parents=True, exist_ok=True)
    print("=== Generando pantallas moviles modernas HTML5/CSS a 1082x2423 px @ 300 DPI ===")

    screens = [
        ("figura_18_mobile.png", get_html_figura_18_mobile()),
        ("figura_19_a.png", get_html_figura_19_a()),
        ("figura_19_b.png", get_html_figura_19_b()),
        ("figura_20_a.png", get_html_figura_20_a()),  # ya probada
        ("figura_20_b.png", get_html_figura_20_b()),  # ya probada
        ("figura_21_a.png", get_html_figura_21_a()),
        ("figura_21_b.png", get_html_figura_21_b()),
        ("figura_22_a.png", get_html_figura_22_a()),
        ("figura_22_b.png", get_html_figura_22_b()),
        ("figura_23_a.png", get_html_figura_23_a()),
        ("figura_23_b.png", get_html_figura_23_b()),
        ("figura_24_mobile.png", get_html_figura_24_mobile()),
        ("figura_25_a.png", get_html_figura_25_a()),
        ("figura_25_b.png", get_html_figura_25_b()),
        ("figura_26_a.png", get_html_figura_26_a()),
        ("figura_26_b.png", get_html_figura_26_b()),
    ]

    for fname, html in screens:
        out_path = out_dir / fname
        render_mobile_screen_png(html, out_path)

    print(f"=== Total {len(screens)} pantallas moviles generadas exitosamente ===")


if __name__ == "__main__":
    generate_all_modern_mobile_screens()
