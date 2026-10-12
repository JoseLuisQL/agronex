"""
scripts/diagram_templates_db.py
Plantillas HTML5, CSS3 y SVG vectorial en formato tarjeta DBeaver / MySQL Workbench
para los modelos de base de datos de AGRONEX:
- Figura 09: Modelo conceptual entidad-relacion (ER) del dominio agronomico
- Figura 10: Modelo logico relacional normalizado en Tercera Forma Normal (3FN)
- Figura 11: Modelo fisico en PostgreSQL 17 con tipos nativos, constraints CHECK e indices

Normas estrictas aplicadas:
- Formato tarjeta DBeaver / Workbench con cabecera oscura y tipos legibles
- Cero emojis y cero em-dashes
- Paleta semantica: Azul Marino (#1F3A5F), Verde (#1F6B43), Ambar (#D97706), Azul (#2563EB), Purpura (#7C3AED)
"""

def assert_clean_text(text: str) -> None:
    """Verifica que el texto no contenga emojis ni em-dashes."""
    if "\u2014" in text:
        raise ValueError(f"Violacion de politica: em-dash encontrado en '{text}'")
    for char in text:
        if ord(char) > 0x1F000:
            raise ValueError(f"Violacion de politica: emoji encontrado ({char}) en '{text}'")


COMMON_HEAD = """
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: #FFFFFF;
    font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Arial, sans-serif;
    color: #232B25;
    -webkit-font-smoothing: antialiased;
    overflow: hidden;
  }
</style>
"""


# ============================================================================
# FIGURA 09: MODELO CONCEPTUAL ENTIDAD-RELACION (ER) (975x720 px -> 1950x1440 px)
# ============================================================================
def get_html_figura_09() -> str:
    html = f"""<!DOCTYPE html>
<html>
<head>
{COMMON_HEAD}
<style>
  body {{
    width: 975px;
    height: 720px;
    padding: 10px;
  }}
  .card-container {{
    width: 955px;
    height: 700px;
    border: 1.5px solid #C9DED2;
    border-radius: 10px;
    background: #FAFBFD;
    display: flex;
    flex-direction: column;
    padding: 10px;
    position: relative;
  }}
  .header {{
    text-align: center;
    margin-bottom: 8px;
  }}
  .title {{
    font-size: 13px;
    font-weight: 700;
    color: #1F3A5F;
    letter-spacing: 0.3px;
    text-transform: uppercase;
  }}
  .subtitle {{
    font-size: 9px;
    font-style: italic;
    color: #38433A;
  }}
  .er-area {{
    width: 935px;
    height: 635px;
    position: relative;
  }}
  .dbeaver-card {{
    position: absolute;
    border-radius: 6px;
    border: 1.2px solid #CBD5E1;
    background: #FFFFFF;
    box-shadow: 0 2px 5px rgba(0,0,0,0.06);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    z-index: 10;
  }}
  .dbeaver-header {{
    padding: 3.5px 8px;
    color: #FFFFFF;
    font-size: 8px;
    font-weight: 700;
    display: flex;
    align-items: center;
    gap: 5px;
    letter-spacing: 0.2px;
  }}
  .tbl-icon {{
    width: 10px;
    height: 9px;
    border: 1px solid rgba(255,255,255,0.7);
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-template-rows: 1fr 1fr;
    gap: 1px;
    padding: 1px;
  }}
  .tbl-cell {{
    background: rgba(255,255,255,0.7);
  }}
  .dbeaver-body {{
    display: flex;
    flex-direction: column;
  }}
  .attr-row {{
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 2.2px 8px;
    font-size: 7.2px;
    border-bottom: 1px solid #F1F5F9;
  }}
  .attr-row:nth-child(even) {{
    background: #F8FAFC;
  }}
  .attr-row:last-child {{
    border-bottom: none;
  }}
  .attr-name {{
    font-weight: 600;
    color: #1E293B;
  }}
  .attr-name.pk {{
    color: #B45309;
    font-weight: 700;
  }}
  .attr-name.rn {{
    color: #15803D;
    font-weight: 700;
  }}
  .attr-type {{
    font-family: 'Consolas', monospace;
    font-size: 6.8px;
    color: #64748B;
  }}
  .legend-bar {{
    position: absolute;
    bottom: 2px;
    left: 10px;
    right: 10px;
    background: #F1F5F9;
    border: 1px solid #CBD5E1;
    border-radius: 4px;
    padding: 3px 10px;
    font-size: 7px;
    color: #475569;
    display: flex;
    justify-content: space-between;
    align-items: center;
    z-index: 20;
  }}
  .svg-overlay {{
    position: absolute;
    top: 0;
    left: 0;
    width: 935px;
    height: 635px;
    pointer-events: none;
    z-index: 5;
  }}
</style>
</head>
<body>
  <div class="card-container">
    <div class="header">
      <div class="title">Modelo Conceptual Entidad-Relacion (ER) - Sistema AGRONEX</div>
      <div class="subtitle">Entidades del Dominio Agronomico, Cuaderno de Campo, Trazabilidad QR y Actores en Andarapa</div>
    </div>
    
    <div class="er-area">
      <!-- FILA 1 -->
      <!-- USUARIO -->
      <div class="dbeaver-card" style="left: 15px; top: 15px; width: 210px;">
        <div class="dbeaver-header" style="background: #1F3A5F;">
          <div class="tbl-icon"><div class="tbl-cell"></div><div class="tbl-cell"></div><div class="tbl-cell"></div><div class="tbl-cell"></div></div>
          <span>USUARIO</span>
        </div>
        <div class="dbeaver-body">
          <div class="attr-row"><span class="attr-name pk">id (Identificador UUID)</span><span class="attr-type">UUID</span></div>
          <div class="attr-row"><span class="attr-name">dni (8 digitos numericos)</span><span class="attr-type">VARCHAR(8)</span></div>
          <div class="attr-row"><span class="attr-name">nombre / telefono</span><span class="attr-type">VARCHAR</span></div>
          <div class="attr-row"><span class="attr-name">rol (admin | productor)</span><span class="attr-type">VARCHAR</span></div>
          <div class="attr-row"><span class="attr-name">estado_activo (Booleano)</span><span class="attr-type">BOOLEAN</span></div>
        </div>
      </div>

      <!-- PRODUCTOR -->
      <div class="dbeaver-card" style="left: 245px; top: 15px; width: 215px;">
        <div class="dbeaver-header" style="background: #1F6B43;">
          <div class="tbl-icon"><div class="tbl-cell"></div><div class="tbl-cell"></div><div class="tbl-cell"></div><div class="tbl-cell"></div></div>
          <span>PRODUCTOR</span>
        </div>
        <div class="dbeaver-body">
          <div class="attr-row"><span class="attr-name pk">id (Identificador UUID)</span><span class="attr-type">UUID</span></div>
          <div class="attr-row"><span class="attr-name">usuario_id (Perfil)</span><span class="attr-type">UUID</span></div>
          <div class="attr-row"><span class="attr-name">comunidad (Huancas/Chuspi)</span><span class="attr-type">VARCHAR</span></div>
          <div class="attr-row"><span class="attr-name">sector (Andarapa)</span><span class="attr-type">VARCHAR</span></div>
          <div class="attr-row"><span class="attr-name">total_parcelas (Entero)</span><span class="attr-type">INTEGER</span></div>
        </div>
      </div>

      <!-- EVALUACION CIENTIFICA -->
      <div class="dbeaver-card" style="left: 480px; top: 15px; width: 215px;">
        <div class="dbeaver-header" style="background: #6B3FA0;">
          <div class="tbl-icon"><div class="tbl-cell"></div><div class="tbl-cell"></div><div class="tbl-cell"></div><div class="tbl-cell"></div></div>
          <span>EVALUACION_CIENTIFICA</span>
        </div>
        <div class="dbeaver-body">
          <div class="attr-row"><span class="attr-name pk">id (Identificador UUID)</span><span class="attr-type">UUID</span></div>
          <div class="attr-row"><span class="attr-name">productor_id (Muestra N=14)</span><span class="attr-type">UUID</span></div>
          <div class="attr-row"><span class="attr-name">instrumento_tipo (Tesis)</span><span class="attr-type">VARCHAR</span></div>
          <div class="attr-row"><span class="attr-name">fase (PRETEST | POSTEST)</span><span class="attr-type">VARCHAR</span></div>
          <div class="attr-row"><span class="attr-name">puntaje_total (SPSS)</span><span class="attr-type">NUMERIC</span></div>
        </div>
      </div>

      <!-- APPLIED ACTIONS -->
      <div class="dbeaver-card" style="left: 715px; top: 15px; width: 205px;">
        <div class="dbeaver-header" style="background: #334155;">
          <div class="tbl-icon"><div class="tbl-cell"></div><div class="tbl-cell"></div><div class="tbl-cell"></div><div class="tbl-cell"></div></div>
          <span>APPLIED_ACTIONS</span>
        </div>
        <div class="dbeaver-body">
          <div class="attr-row"><span class="attr-name pk">id (UUID mutacion)</span><span class="attr-type">UUID</span></div>
          <div class="attr-row"><span class="attr-name">usuario_id (Operador)</span><span class="attr-type">UUID</span></div>
          <div class="attr-row"><span class="attr-name">tipo_accion (ClientAction)</span><span class="attr-type">VARCHAR</span></div>
          <div class="attr-row"><span class="attr-name">fecha_aplicacion</span><span class="attr-type">TIMESTAMP</span></div>
          <div class="attr-row"><span class="attr-name">deduplicacion (Offline-First)</span><span class="attr-type">BOOLEAN</span></div>
        </div>
      </div>

      <!-- FILA 2 -->
      <!-- AUDITORIA SISTEMA -->
      <div class="dbeaver-card" style="left: 15px; top: 185px; width: 210px;">
        <div class="dbeaver-header" style="background: #1F3A5F;">
          <div class="tbl-icon"><div class="tbl-cell"></div><div class="tbl-cell"></div><div class="tbl-cell"></div><div class="tbl-cell"></div></div>
          <span>AUDITORIA_SISTEMA</span>
        </div>
        <div class="dbeaver-body">
          <div class="attr-row"><span class="attr-name pk">id (Identificador)</span><span class="attr-type">UUID</span></div>
          <div class="attr-row"><span class="attr-name">accion_ejecutada</span><span class="attr-type">VARCHAR</span></div>
          <div class="attr-row"><span class="attr-name">modo_previo / nuevo</span><span class="attr-type">VARCHAR</span></div>
          <div class="attr-row"><span class="attr-name">ejecutado_por (DNI)</span><span class="attr-type">VARCHAR</span></div>
          <div class="attr-row"><span class="attr-name">fecha_registro (Timestamp)</span><span class="attr-type">TIMESTAMP</span></div>
        </div>
      </div>

      <!-- PARCELA -->
      <div class="dbeaver-card" style="left: 245px; top: 185px; width: 215px;">
        <div class="dbeaver-header" style="background: #1F6B43;">
          <div class="tbl-icon"><div class="tbl-cell"></div><div class="tbl-cell"></div><div class="tbl-cell"></div><div class="tbl-cell"></div></div>
          <span>PARCELA</span>
        </div>
        <div class="dbeaver-body">
          <div class="attr-row"><span class="attr-name pk">id (Identificador UUID)</span><span class="attr-type">UUID</span></div>
          <div class="attr-row"><span class="attr-name">productor_id (Propietario)</span><span class="attr-type">UUID</span></div>
          <div class="attr-row"><span class="attr-name">nombre_predio</span><span class="attr-type">VARCHAR</span></div>
          <div class="attr-row"><span class="attr-name">latitud / longitud (GPS)</span><span class="attr-type">NUMERIC</span></div>
          <div class="attr-row"><span class="attr-name rn">altitud_msnm (RN-04)</span><span class="attr-type">2000-3800</span></div>
          <div class="attr-row"><span class="attr-name">area_total_m2 / tipo_riego</span><span class="attr-type">NUMERIC</span></div>
        </div>
      </div>

      <!-- ACTIVIDAD -->
      <div class="dbeaver-card" style="left: 480px; top: 185px; width: 215px;">
        <div class="dbeaver-header" style="background: #A25700;">
          <div class="tbl-icon"><div class="tbl-cell"></div><div class="tbl-cell"></div><div class="tbl-cell"></div><div class="tbl-cell"></div></div>
          <span>ACTIVIDAD</span>
        </div>
        <div class="dbeaver-body">
          <div class="attr-row"><span class="attr-name pk">id (Identificador UUID)</span><span class="attr-type">UUID</span></div>
          <div class="attr-row"><span class="attr-name">lote_id / productor_id</span><span class="attr-type">UUID</span></div>
          <div class="attr-row"><span class="attr-name">tipo_labor (7 Labores Hass)</span><span class="attr-type">VARCHAR</span></div>
          <div class="attr-row"><span class="attr-name rn">fecha_labor (RN-02: No futura)</span><span class="attr-type">DATE</span></div>
          <div class="attr-row"><span class="attr-name rn">materia_seca_pct (RN-03)</span><span class="attr-type">&gt;=21.5%</span></div>
          <div class="attr-row"><span class="attr-name">datos_especificos (JSON)</span><span class="attr-type">JSONB</span></div>
        </div>
      </div>

      <!-- EVIDENCIA -->
      <div class="dbeaver-card" style="left: 715px; top: 185px; width: 205px;">
        <div class="dbeaver-header" style="background: #00796B;">
          <div class="tbl-icon"><div class="tbl-cell"></div><div class="tbl-cell"></div><div class="tbl-cell"></div><div class="tbl-cell"></div></div>
          <span>EVIDENCIA</span>
        </div>
        <div class="dbeaver-body">
          <div class="attr-row"><span class="attr-name pk">id (Identificador UUID)</span><span class="attr-type">UUID</span></div>
          <div class="attr-row"><span class="attr-name">actividad_id (Labor vinculada)</span><span class="attr-type">UUID</span></div>
          <div class="attr-row"><span class="attr-name">lote_id (Trazabilidad QR)</span><span class="attr-type">UUID</span></div>
          <div class="attr-row"><span class="attr-name">url_remota (Limpia no data:)</span><span class="attr-type">VARCHAR</span></div>
          <div class="attr-row"><span class="attr-name">estado_subida (PENDING/OK)</span><span class="attr-type">VARCHAR</span></div>
        </div>
      </div>

      <!-- FILA 3 -->
      <!-- LOTE -->
      <div class="dbeaver-card" style="left: 245px; top: 380px; width: 215px;">
        <div class="dbeaver-header" style="background: #1F6B43;">
          <div class="tbl-icon"><div class="tbl-cell"></div><div class="tbl-cell"></div><div class="tbl-cell"></div><div class="tbl-cell"></div></div>
          <span>LOTE</span>
        </div>
        <div class="dbeaver-body">
          <div class="attr-row"><span class="attr-name pk">id (Identificador UUID)</span><span class="attr-type">UUID</span></div>
          <div class="attr-row"><span class="attr-name">parcela_id / productor_id</span><span class="attr-type">UUID</span></div>
          <div class="attr-row"><span class="attr-name rn">codigo_lote (RN-01: Inmutable)</span><span class="attr-type">VARCHAR(32)</span></div>
          <div class="attr-row"><span class="attr-name">variedad (Hass) / portainjerto</span><span class="attr-type">VARCHAR</span></div>
          <div class="attr-row"><span class="attr-name rn">token_qr (RN-01: UUID v4)</span><span class="attr-type">UUID</span></div>
          <div class="attr-row"><span class="attr-name rn">estado_lote (RN-05: Logico)</span><span class="attr-type">VARCHAR</span></div>
        </div>
      </div>

      <!-- FEEDBACK CONSUMIDOR -->
      <div class="dbeaver-card" style="left: 480px; top: 380px; width: 215px;">
        <div class="dbeaver-header" style="background: #2E6CB5;">
          <div class="tbl-icon"><div class="tbl-cell"></div><div class="tbl-cell"></div><div class="tbl-cell"></div><div class="tbl-cell"></div></div>
          <span>FEEDBACK_CONSUMIDOR</span>
        </div>
        <div class="dbeaver-body">
          <div class="attr-row"><span class="attr-name pk">id (Identificador UUID)</span><span class="attr-type">UUID</span></div>
          <div class="attr-row"><span class="attr-name">lote_id (Vinculacion trazable)</span><span class="attr-type">UUID</span></div>
          <div class="attr-row"><span class="attr-name">token_qr_escaneado</span><span class="attr-type">UUID</span></div>
          <div class="attr-row"><span class="attr-name">mensaje_consumidor</span><span class="attr-type">TEXT</span></div>
          <div class="attr-row"><span class="attr-name">fecha_recepcion</span><span class="attr-type">TIMESTAMP</span></div>
        </div>
      </div>

      <!-- BARRA DE LEYENDA INFERIOR -->
      <div class="legend-bar">
        <span><b>Notacion ER:</b> [1:1] Uno a Uno  |  [1:N] Uno a Muchos  |  Identificadores primarios destacados en marron</span>
        <span><b>Reglas Agronomicas:</b> RN-01 (Inmutabilidad QR) | RN-02 (Fecha no futura) | RN-03 (Materia seca exportable &gt;= 21.5%) | RN-04 (Altitud 2000-3800) | RN-05 (Anulacion logica)</span>
      </div>

      <!-- SVG OVERLAY RELACIONES -->
      <svg class="svg-overlay" viewBox="0 0 935 635">
        <!-- Usuario -> Productor (1:1) -->
        <line x1="225" y1="65" x2="245" y2="65" stroke="#2563EB" stroke-width="1.3"/>
        <text x="235" y="60" font-size="6.5" font-weight="700" fill="#2563EB" text-anchor="middle">1:1</text>

        <!-- Usuario -> Auditoria (1:N) -->
        <line x1="120" y1="140" x2="120" y2="185" stroke="#2563EB" stroke-width="1.3"/>
        <text x="128" y="165" font-size="6.5" font-weight="700" fill="#2563EB">1:N</text>

        <!-- Productor -> Parcela (1:N) -->
        <line x1="352" y1="140" x2="352" y2="185" stroke="#2563EB" stroke-width="1.3"/>
        <text x="360" y="165" font-size="6.5" font-weight="700" fill="#2563EB">1:N</text>

        <!-- Parcela -> Lote (1:N) -->
        <line x1="352" y1="330" x2="352" y2="380" stroke="#2563EB" stroke-width="1.3"/>
        <text x="360" y="355" font-size="6.5" font-weight="700" fill="#2563EB">1:N</text>

        <!-- Lote -> Actividad (1:N) (Ruta limpia entre tarjetas) -->
        <path d="M 460 410 L 470 410 L 470 270 L 480 270" fill="none" stroke="#2563EB" stroke-width="1.3"/>
        <text x="465" y="335" font-size="6.5" font-weight="700" fill="#2563EB">1:N</text>

        <!-- Lote -> Feedback (1:N) -->
        <line x1="460" y1="440" x2="480" y2="440" stroke="#2563EB" stroke-width="1.3"/>
        <text x="470" y="435" font-size="6.5" font-weight="700" fill="#2563EB" text-anchor="middle">1:N</text>

        <!-- Actividad -> Evidencia (1:N) -->
        <line x1="695" y1="240" x2="715" y2="240" stroke="#2563EB" stroke-width="1.3"/>
        <text x="705" y="235" font-size="6.5" font-weight="700" fill="#2563EB" text-anchor="middle">1:N</text>

        <!-- Productor -> Evaluacion Cientifica (1:N) -->
        <line x1="460" y1="65" x2="480" y2="65" stroke="#6B3FA0" stroke-width="1.3"/>
        <text x="470" y="60" font-size="6.5" font-weight="700" fill="#6B3FA0" text-anchor="middle">1:N</text>

        <!-- Usuario -> Applied Actions (1:N) (Ruta superior limpia) -->
        <path d="M 120 15 L 120 5 L 817 5 L 817 15" fill="none" stroke="#334155" stroke-width="1.2" stroke-dasharray="3,3"/>
        <text x="470" y="12" font-size="6.5" font-weight="700" fill="#334155" text-anchor="middle">1:N sincroniza</text>
      </svg>
    </div>
  </div>
</body>
</html>"""
    assert_clean_text(html)
    return html


# ============================================================================
# FIGURA 10: MODELO LOGICO RELACIONAL EN 3FN (975x780 px -> 1950x1560 px)
# ============================================================================
def get_html_figura_10() -> str:
    html = f"""<!DOCTYPE html>
<html>
<head>
{COMMON_HEAD}
<style>
  body {{
    width: 975px;
    height: 780px;
    padding: 10px;
  }}
  .card-container {{
    width: 955px;
    height: 760px;
    border: 1.5px solid #C9DED2;
    border-radius: 10px;
    background: #FAFBFD;
    display: flex;
    flex-direction: column;
    padding: 10px;
    position: relative;
  }}
  .header {{
    text-align: center;
    margin-bottom: 8px;
  }}
  .title {{
    font-size: 13px;
    font-weight: 700;
    color: #1F3A5F;
    letter-spacing: 0.3px;
    text-transform: uppercase;
  }}
  .subtitle {{
    font-size: 9px;
    font-style: italic;
    color: #38433A;
  }}
  .model-grid {{
    display: grid;
    grid-template-columns: 295px 305px 315px;
    gap: 10px;
    width: 935px;
    height: 695px;
    position: relative;
  }}
  .tbl-card {{
    border-radius: 6px;
    border: 1.2px solid #CBD5E1;
    background: #FFFFFF;
    box-shadow: 0 1px 4px rgba(0,0,0,0.05);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    margin-bottom: 8px;
  }}
  .tbl-header {{
    padding: 3px 8px;
    color: #FFFFFF;
    font-size: 8px;
    font-weight: 700;
    display: flex;
    justify-content: space-between;
    align-items: center;
    letter-spacing: 0.2px;
  }}
  .tbl-badge {{
    font-size: 6.8px;
    background: rgba(255,255,255,0.25);
    padding: 1px 4px;
    border-radius: 3px;
  }}
  .tbl-rows {{
    display: flex;
    flex-direction: column;
  }}
  .col-row {{
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1.8px 6px;
    font-size: 7px;
    border-bottom: 1px solid #F1F5F9;
  }}
  .col-row:nth-child(even) {{
    background: #F8FAFC;
  }}
  .col-left {{
    display: flex;
    align-items: center;
    gap: 4px;
  }}
  .key-tag {{
    font-size: 6px;
    font-weight: 700;
    padding: 0.5px 3px;
    border-radius: 2px;
    color: #FFFFFF;
    line-height: 1.1;
  }}
  .col-name {{
    font-weight: 600;
    color: #1E293B;
  }}
  .col-name.bold {{
    font-weight: 700;
  }}
  .col-type {{
    font-family: 'Consolas', monospace;
    font-size: 6.5px;
    color: #64748B;
  }}
</style>
</head>
<body>
  <div class="card-container">
    <div class="header">
      <div class="title">Modelo Logico Relacional en 3FN - Sistema AGRONEX</div>
      <div class="subtitle">Normalizacion en Tercera Forma Normal (3FN), Claves Primarias/Foraneas e Integridad Referencial</div>
    </div>
    
    <div class="model-grid">
      <!-- COLUMNA 1: IDENTIDAD Y TERRITORIO -->
      <div style="display: flex; flex-direction: column;">
        <!-- users -->
        <div class="tbl-card">
          <div class="tbl-header" style="background: #1F3A5F;">
            <span>users</span>
            <span class="tbl-badge">[3FN]</span>
          </div>
          <div class="tbl-rows">
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #D97706;">PK</span><span class="col-name bold">id</span></div><span class="col-type">UUID</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #16A34A;">UNQ</span><span class="col-name">dni</span></div><span class="col-type">VARCHAR(8)</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">password_hash</span></div><span class="col-type">VARCHAR(255)</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">name / phone</span></div><span class="col-type">VARCHAR(128)</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">role</span></div><span class="col-type">VARCHAR(16)</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">is_active / created_at</span></div><span class="col-type">BOOLEAN / TS</span></div>
          </div>
        </div>

        <!-- producers -->
        <div class="tbl-card">
          <div class="tbl-header" style="background: #1F6B43;">
            <span>producers</span>
            <span class="tbl-badge">[3FN]</span>
          </div>
          <div class="tbl-rows">
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #D97706;">PK</span><span class="col-name bold">id</span></div><span class="col-type">UUID</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #2563EB;">FK</span><span class="col-name">user_id</span></div><span class="col-type">UUID -&gt; users</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">community</span></div><span class="col-type">VARCHAR(64)</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">sector</span></div><span class="col-type">VARCHAR(64)</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">status / created_at</span></div><span class="col-type">VARCHAR / TS</span></div>
          </div>
        </div>

        <!-- parcels -->
        <div class="tbl-card">
          <div class="tbl-header" style="background: #1F6B43;">
            <span>parcels</span>
            <span class="tbl-badge">[3FN]</span>
          </div>
          <div class="tbl-rows">
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #D97706;">PK</span><span class="col-name bold">id</span></div><span class="col-type">UUID</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #2563EB;">FK</span><span class="col-name">producer_id</span></div><span class="col-type">UUID -&gt; producers</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">name</span></div><span class="col-type">VARCHAR(64)</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">latitude / longitude</span></div><span class="col-type">DECIMAL(10,7)</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">altitude_msnm (RN-04)</span></div><span class="col-type">INT (2000-3800)</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">total_area_m2 / riego</span></div><span class="col-type">DECIMAL / STR</span></div>
          </div>
        </div>

        <!-- system_settings -->
        <div class="tbl-card">
          <div class="tbl-header" style="background: #334155;">
            <span>system_settings</span>
            <span class="tbl-badge">[3FN]</span>
          </div>
          <div class="tbl-rows">
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #D97706;">PK</span><span class="col-name bold">id</span></div><span class="col-type">VARCHAR(32)</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">maintenance_mode</span></div><span class="col-type">BOOLEAN [503]</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">updated_at</span></div><span class="col-type">TIMESTAMPTZ</span></div>
          </div>
        </div>
      </div>

      <!-- COLUMNA 2: NUCLEO AGRONOMICO -->
      <div style="display: flex; flex-direction: column;">
        <!-- lots -->
        <div class="tbl-card">
          <div class="tbl-header" style="background: #1F6B43;">
            <span>lots</span>
            <span class="tbl-badge">[3FN]</span>
          </div>
          <div class="tbl-rows">
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #D97706;">PK</span><span class="col-name bold">id</span></div><span class="col-type">UUID</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #2563EB;">FK</span><span class="col-name">parcel_id</span></div><span class="col-type">UUID -&gt; parcels</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #2563EB;">FK</span><span class="col-name">producer_id</span></div><span class="col-type">UUID -&gt; producers</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #16A34A;">UNQ</span><span class="col-name">code (RN-01)</span></div><span class="col-type">VARCHAR(32)</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">variety / rootstock</span></div><span class="col-type">VARCHAR(16/32)</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">tree_count / year</span></div><span class="col-type">INT / INT</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #16A34A;">UNQ</span><span class="col-name">qr_token (RN-01)</span></div><span class="col-type">UUID v4</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">status (RN-05)</span></div><span class="col-type">VARCHAR(16)</span></div>
          </div>
        </div>

        <!-- activities -->
        <div class="tbl-card">
          <div class="tbl-header" style="background: #A25700;">
            <span>activities</span>
            <span class="tbl-badge">[3FN]</span>
          </div>
          <div class="tbl-rows">
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #D97706;">PK</span><span class="col-name bold">id</span></div><span class="col-type">UUID</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #2563EB;">FK</span><span class="col-name">lot_id</span></div><span class="col-type">UUID -&gt; lots</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #2563EB;">FK</span><span class="col-name">producer_id</span></div><span class="col-type">UUID -&gt; producers</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">type (7 Labores)</span></div><span class="col-type">VARCHAR(32)</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">activity_date (RN-02)</span></div><span class="col-type">DATE</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">details</span></div><span class="col-type">JSONB</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">dry_matter_pct (RN-03)</span></div><span class="col-type">DECIMAL (&gt;=21.5%)</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">is_audited / created_at</span></div><span class="col-type">BOOLEAN / TS</span></div>
          </div>
        </div>

        <!-- consumer_feedback -->
        <div class="tbl-card">
          <div class="tbl-header" style="background: #2E6CB5;">
            <span>consumer_feedback</span>
            <span class="tbl-badge">[3FN]</span>
          </div>
          <div class="tbl-rows">
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #D97706;">PK</span><span class="col-name bold">id</span></div><span class="col-type">UUID</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #2563EB;">FK</span><span class="col-name">lot_id</span></div><span class="col-type">UUID -&gt; lots</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">scanned_qr_token</span></div><span class="col-type">UUID</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">consumer_message</span></div><span class="col-type">TEXT</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">received_at</span></div><span class="col-type">TIMESTAMPTZ</span></div>
          </div>
        </div>
      </div>

      <!-- COLUMNA 3: AUDITORIA Y CIENCIA -->
      <div style="display: flex; flex-direction: column;">
        <!-- applied_actions -->
        <div class="tbl-card">
          <div class="tbl-header" style="background: #334155;">
            <span>applied_actions</span>
            <span class="tbl-badge">[3FN]</span>
          </div>
          <div class="tbl-rows">
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #D97706;">PK</span><span class="col-name bold">id</span></div><span class="col-type">UUID</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #2563EB;">FK</span><span class="col-name">user_id</span></div><span class="col-type">UUID -&gt; users</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">action_type</span></div><span class="col-type">VARCHAR(64)</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">applied_at</span></div><span class="col-type">TIMESTAMPTZ</span></div>
          </div>
        </div>

        <!-- activity_evidences -->
        <div class="tbl-card">
          <div class="tbl-header" style="background: #00796B;">
            <span>activity_evidences</span>
            <span class="tbl-badge">[3FN]</span>
          </div>
          <div class="tbl-rows">
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #D97706;">PK</span><span class="col-name bold">id</span></div><span class="col-type">UUID</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #2563EB;">FK</span><span class="col-name">activity_id</span></div><span class="col-type">UUID -&gt; activities</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #2563EB;">FK</span><span class="col-name">lot_id</span></div><span class="col-type">UUID -&gt; lots</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">remote_url</span></div><span class="col-type">VARCHAR(512)</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">upload_status / desc</span></div><span class="col-type">VARCHAR(16) / TEXT</span></div>
          </div>
        </div>

        <!-- scientific_evaluations -->
        <div class="tbl-card">
          <div class="tbl-header" style="background: #6B3FA0;">
            <span>scientific_evaluations</span>
            <span class="tbl-badge">[3FN]</span>
          </div>
          <div class="tbl-rows">
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #D97706;">PK</span><span class="col-name bold">id</span></div><span class="col-type">UUID</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #2563EB;">FK</span><span class="col-name">producer_id</span></div><span class="col-type">UUID -&gt; producers</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">instrument_type</span></div><span class="col-type">VARCHAR(32)</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">phase (PRETEST | POSTEST)</span></div><span class="col-type">VARCHAR(16)</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">total_score</span></div><span class="col-type">NUMERIC(5,2)</span></div>
          </div>
        </div>

        <!-- system_audit_logs -->
        <div class="tbl-card">
          <div class="tbl-header" style="background: #334155;">
            <span>system_audit_logs</span>
            <span class="tbl-badge">[3FN]</span>
          </div>
          <div class="tbl-rows">
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #D97706;">PK</span><span class="col-name bold">id</span></div><span class="col-type">UUID</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #2563EB;">FK</span><span class="col-name">user_id</span></div><span class="col-type">UUID -&gt; users</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">action_performed</span></div><span class="col-type">VARCHAR(64)</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">previous_mode / new_mode</span></div><span class="col-type">VARCHAR(32)</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">logged_at</span></div><span class="col-type">TIMESTAMPTZ</span></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>"""
    assert_clean_text(html)
    return html


# ============================================================================
# FIGURA 11: MODELO FISICO EN POSTGRESQL 17 (975x795 px -> 1950x1590 px)
# ============================================================================
def get_html_figura_11() -> str:
    html = f"""<!DOCTYPE html>
<html>
<head>
{COMMON_HEAD}
<style>
  body {{
    width: 975px;
    height: 795px;
    padding: 10px;
  }}
  .card-container {{
    width: 955px;
    height: 775px;
    border: 1.5px solid #C9DED2;
    border-radius: 10px;
    background: #FAFBFD;
    display: flex;
    flex-direction: column;
    padding: 10px;
    position: relative;
  }}
  .header {{
    text-align: center;
    margin-bottom: 8px;
  }}
  .title {{
    font-size: 13px;
    font-weight: 700;
    color: #1F3A5F;
    letter-spacing: 0.3px;
    text-transform: uppercase;
  }}
  .subtitle {{
    font-size: 9px;
    font-style: italic;
    color: #38433A;
  }}
  .model-grid {{
    display: grid;
    grid-template-columns: 295px 305px 315px;
    gap: 10px;
    width: 935px;
    height: 710px;
    position: relative;
  }}
  .tbl-card {{
    border-radius: 6px;
    border: 1.2px solid #CBD5E1;
    background: #FFFFFF;
    box-shadow: 0 1px 4px rgba(0,0,0,0.05);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    margin-bottom: 7px;
  }}
  .tbl-header {{
    padding: 3px 8px;
    color: #FFFFFF;
    font-size: 8px;
    font-weight: 700;
    display: flex;
    justify-content: space-between;
    align-items: center;
    letter-spacing: 0.2px;
  }}
  .tbl-badge {{
    font-size: 6.8px;
    background: rgba(255,255,255,0.25);
    padding: 1px 4px;
    border-radius: 3px;
  }}
  .tbl-rows {{
    display: flex;
    flex-direction: column;
  }}
  .col-row {{
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1.8px 6px;
    font-size: 6.8px;
    border-bottom: 1px solid #F1F5F9;
  }}
  .col-row:nth-child(even) {{
    background: #F8FAFC;
  }}
  .col-left {{
    display: flex;
    align-items: center;
    gap: 4px;
  }}
  .key-tag {{
    font-size: 5.8px;
    font-weight: 700;
    padding: 0.5px 3px;
    border-radius: 2px;
    color: #FFFFFF;
    line-height: 1.1;
  }}
  .col-name {{
    font-weight: 600;
    color: #1E293B;
  }}
  .col-name.bold {{
    font-weight: 700;
  }}
  .col-type {{
    font-family: 'Consolas', monospace;
    font-size: 6.4px;
    color: #334155;
  }}
</style>
</head>
<body>
  <div class="card-container">
    <div class="header">
      <div class="title">Modelo Fisico de Base de Datos en PostgreSQL 17 - AGRONEX</div>
      <div class="subtitle">Tipos Nativos UUID/JSONB, Restricciones CHECK de Dominio Agrotecnologico e Indices Parciales B-Tree</div>
    </div>
    
    <div class="model-grid">
      <!-- COLUMNA 1 -->
      <div style="display: flex; flex-direction: column;">
        <!-- users -->
        <div class="tbl-card">
          <div class="tbl-header" style="background: #0F2942;">
            <span>users</span>
            <span class="tbl-badge">[PostgreSQL 17]</span>
          </div>
          <div class="tbl-rows">
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #D97706;">PK</span><span class="col-name bold">id</span></div><span class="col-type">UUID DEFAULT gen_random_uuid()</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #16A34A;">UQ</span><span class="col-name">dni</span></div><span class="col-type">VARCHAR(8) UNIQUE NOT NULL</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">password_hash</span></div><span class="col-type">VARCHAR(255) NOT NULL</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">role</span></div><span class="col-type">VARCHAR(16) CHECK (...)</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">is_active</span></div><span class="col-type">BOOLEAN DEFAULT TRUE</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">created_at</span></div><span class="col-type">TIMESTAMPTZ DEFAULT NOW()</span></div>
          </div>
        </div>

        <!-- producers -->
        <div class="tbl-card">
          <div class="tbl-header" style="background: #0C3B24;">
            <span>producers</span>
            <span class="tbl-badge">[PostgreSQL 17]</span>
          </div>
          <div class="tbl-rows">
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #D97706;">PK</span><span class="col-name bold">id</span></div><span class="col-type">UUID PRIMARY KEY</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #2563EB;">FK</span><span class="col-name">user_id</span></div><span class="col-type">UUID UNIQUE REFERENCES users</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">community</span></div><span class="col-type">VARCHAR(64) NOT NULL</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">sector</span></div><span class="col-type">VARCHAR(64) NOT NULL</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">status</span></div><span class="col-type">VARCHAR(16) DEFAULT 'ACTIVO'</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">created_at</span></div><span class="col-type">TIMESTAMPTZ DEFAULT NOW()</span></div>
          </div>
        </div>

        <!-- parcels -->
        <div class="tbl-card">
          <div class="tbl-header" style="background: #0C3B24;">
            <span>parcels</span>
            <span class="tbl-badge">[PostgreSQL 17]</span>
          </div>
          <div class="tbl-rows">
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #D97706;">PK</span><span class="col-name bold">id</span></div><span class="col-type">UUID PRIMARY KEY</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #2563EB;">FK</span><span class="col-name">producer_id</span></div><span class="col-type">UUID REFERENCES producers</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">latitude / long</span></div><span class="col-type">NUMERIC(10,7) NOT NULL</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #7C3AED;">CK</span><span class="col-name">altitude_msnm</span></div><span class="col-type">INT CHECK (2000..3800) (RN-04)</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">total_area_m2</span></div><span class="col-type">NUMERIC(12,2) NOT NULL</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">irrigation_type</span></div><span class="col-type">VARCHAR(32) NOT NULL</span></div>
          </div>
        </div>

        <!-- system_settings -->
        <div class="tbl-card">
          <div class="tbl-header" style="background: #1E293B;">
            <span>system_settings</span>
            <span class="tbl-badge">[PostgreSQL 17]</span>
          </div>
          <div class="tbl-rows">
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #D97706;">PK</span><span class="col-name bold">id</span></div><span class="col-type">VARCHAR(32) PRIMARY KEY</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">maintenance_mode</span></div><span class="col-type">BOOLEAN DEFAULT FALSE</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">updated_at</span></div><span class="col-type">TIMESTAMPTZ DEFAULT NOW()</span></div>
          </div>
        </div>
      </div>

      <!-- COLUMNA 2 -->
      <div style="display: flex; flex-direction: column;">
        <!-- lots -->
        <div class="tbl-card">
          <div class="tbl-header" style="background: #0C3B24;">
            <span>lots</span>
            <span class="tbl-badge">[PostgreSQL 17]</span>
          </div>
          <div class="tbl-rows">
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #D97706;">PK</span><span class="col-name bold">id</span></div><span class="col-type">UUID PRIMARY KEY</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #2563EB;">FK</span><span class="col-name">parcel_id</span></div><span class="col-type">UUID REFERENCES parcels</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #16A34A;">UQ</span><span class="col-name">code (RN-01)</span></div><span class="col-type">VARCHAR(32) UNIQUE NOT NULL</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">tree_count</span></div><span class="col-type">INT CHECK (tree_count &gt; 0)</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #16A34A;">UQ</span><span class="col-name">qr_token (RN-01)</span></div><span class="col-type">UUID UNIQUE NOT NULL</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">status (RN-05)</span></div><span class="col-type">VARCHAR(16) DEFAULT 'ACTIVO'</span></div>
          </div>
        </div>

        <!-- activities -->
        <div class="tbl-card">
          <div class="tbl-header" style="background: #7C2D12;">
            <span>activities</span>
            <span class="tbl-badge">[PostgreSQL 17]</span>
          </div>
          <div class="tbl-rows">
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #D97706;">PK</span><span class="col-name bold">id</span></div><span class="col-type">UUID PRIMARY KEY</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #2563EB;">FK</span><span class="col-name">lot_id</span></div><span class="col-type">UUID REFERENCES lots</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">type</span></div><span class="col-type">VARCHAR(32) NOT NULL</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #7C3AED;">CK</span><span class="col-name">activity_date</span></div><span class="col-type">DATE (RN-02: &lt;= TODAY)</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">details</span></div><span class="col-type">JSONB NOT NULL DEFAULT '{{}}'</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #7C3AED;">CK</span><span class="col-name">dry_matter_pct</span></div><span class="col-type">NUMERIC(4,2) (RN-03: &gt;=21.5%)</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">is_audited</span></div><span class="col-type">BOOLEAN DEFAULT FALSE</span></div>
          </div>
        </div>

        <!-- consumer_feedback -->
        <div class="tbl-card">
          <div class="tbl-header" style="background: #1E3A8A;">
            <span>consumer_feedback</span>
            <span class="tbl-badge">[PostgreSQL 17]</span>
          </div>
          <div class="tbl-rows">
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #D97706;">PK</span><span class="col-name bold">id</span></div><span class="col-type">UUID PRIMARY KEY</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #2563EB;">FK</span><span class="col-name">lot_id</span></div><span class="col-type">UUID REFERENCES lots</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">scanned_qr_token</span></div><span class="col-type">UUID NOT NULL</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">consumer_message</span></div><span class="col-type">TEXT NOT NULL</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">received_at</span></div><span class="col-type">TIMESTAMPTZ DEFAULT NOW()</span></div>
          </div>
        </div>
      </div>

      <!-- COLUMNA 3 -->
      <div style="display: flex; flex-direction: column;">
        <!-- applied_actions -->
        <div class="tbl-card">
          <div class="tbl-header" style="background: #1E293B;">
            <span>applied_actions</span>
            <span class="tbl-badge">[PostgreSQL 17]</span>
          </div>
          <div class="tbl-rows">
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #D97706;">PK</span><span class="col-name bold">id</span></div><span class="col-type">UUID PRIMARY KEY</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #2563EB;">FK</span><span class="col-name">user_id</span></div><span class="col-type">UUID REFERENCES users</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">action_type</span></div><span class="col-type">VARCHAR(64) NOT NULL</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">applied_at</span></div><span class="col-type">TIMESTAMPTZ DEFAULT NOW()</span></div>
          </div>
        </div>

        <!-- activity_evidences -->
        <div class="tbl-card">
          <div class="tbl-header" style="background: #004D40;">
            <span>activity_evidences</span>
            <span class="tbl-badge">[PostgreSQL 17]</span>
          </div>
          <div class="tbl-rows">
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #D97706;">PK</span><span class="col-name bold">id</span></div><span class="col-type">UUID PRIMARY KEY</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #2563EB;">FK</span><span class="col-name">activity_id</span></div><span class="col-type">UUID REFERENCES activities</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #2563EB;">FK</span><span class="col-name">lot_id</span></div><span class="col-type">UUID REFERENCES lots</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">remote_url</span></div><span class="col-type">VARCHAR(512) NOT NULL</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">upload_status</span></div><span class="col-type">VARCHAR(16) DEFAULT 'OK'</span></div>
          </div>
        </div>

        <!-- scientific_evaluations -->
        <div class="tbl-card">
          <div class="tbl-header" style="background: #4A148C;">
            <span>scientific_evaluations</span>
            <span class="tbl-badge">[PostgreSQL 17]</span>
          </div>
          <div class="tbl-rows">
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #D97706;">PK</span><span class="col-name bold">id</span></div><span class="col-type">UUID PRIMARY KEY</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #2563EB;">FK</span><span class="col-name">producer_id</span></div><span class="col-type">UUID REFERENCES producers</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">phase</span></div><span class="col-type">VARCHAR(16) CHECK (PRE/POST)</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">total_score</span></div><span class="col-type">NUMERIC(5,2) NOT NULL</span></div>
          </div>
        </div>

        <!-- system_audit_logs -->
        <div class="tbl-card">
          <div class="tbl-header" style="background: #1E293B;">
            <span>system_audit_logs</span>
            <span class="tbl-badge">[PostgreSQL 17]</span>
          </div>
          <div class="tbl-rows">
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #D97706;">PK</span><span class="col-name bold">id</span></div><span class="col-type">UUID PRIMARY KEY</span></div>
            <div class="col-row"><div class="col-left"><span class="key-tag" style="background: #2563EB;">FK</span><span class="col-name">user_id</span></div><span class="col-type">UUID REFERENCES users</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">action_performed</span></div><span class="col-type">VARCHAR(64) NOT NULL</span></div>
            <div class="col-row"><div class="col-left"><span class="col-name">logged_at</span></div><span class="col-type">TIMESTAMPTZ DEFAULT NOW()</span></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>"""
    assert_clean_text(html)
    return html
