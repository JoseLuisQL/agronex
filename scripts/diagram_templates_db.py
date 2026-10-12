"""
scripts/diagram_templates_db.py
Plantillas HTML5, CSS3 y SVG vectorial con estetica realista de Microsoft SQL Server (SSMS)
para los diagramas de base de datos de AGRONEX:
- Figura 09: Modelo conceptual entidad-relacion (ER) del dominio agronomico
- Figura 10: Modelo logico relacional normalizado en Tercera Forma Normal (3FN)
- Figura 11: Modelo fisico en PostgreSQL 17 con tipos nativos, constraints CHECK e indices

Estandares de estetica SQL Server Management Studio (SSMS):
- Cabeceras de tabla sobrias con degradado azul institucional (#3C6E9E a #295078) y nombre de entidad
- Grilla tabular estandarizada con columnas de Column Name, Data Type y Allow Nulls / Constraints
- Icono de llave dorada para claves primarias (PK)
- Conectores ortogonales de relacion con llave dorada en extremo 1 (PK) e infinito (inf) en extremo N (FK)
- Lienzo blanco puro (#FFFFFF) sin cajas exteriores coloreadas ni marcos decorativos
- Politica estricta de CERO EMOJIS y CERO EM-DASHES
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
    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    color: #1A1A1A;
    -webkit-font-smoothing: antialiased;
    overflow: hidden;
  }
</style>
"""

SSMS_STYLES = """
  .canvas-container {
    width: 975px;
    height: 740px;
    background: #FFFFFF;
    border: none;
    box-shadow: none;
    display: flex;
    flex-direction: column;
    padding: 8px 10px 4px 10px;
    position: relative;
  }
  .header {
    text-align: center;
    margin-bottom: 6px;
  }
  .title {
    font-size: 12px;
    font-weight: 700;
    color: #1F3A5F;
    letter-spacing: 0.3px;
    text-transform: uppercase;
  }
  .subtitle {
    font-size: 8.5px;
    font-style: italic;
    color: #38433A;
  }
  .diagram-area {
    width: 955px;
    height: 670px;
    position: relative;
    background: #FFFFFF;
  }
  .ssms-table {
    position: absolute;
    background: #FFFFFF;
    border: 1px solid #7F9DB9;
    box-shadow: 2px 2px 4px rgba(0, 0, 0, 0.12);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    z-index: 10;
  }
  .ssms-titlebar {
    background: linear-gradient(180deg, #3C6E9E 0%, #295078 100%);
    color: #FFFFFF;
    font-size: 7.8px;
    font-weight: 700;
    padding: 2.5px 5px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    letter-spacing: 0.2px;
    border-bottom: 1px solid #1F3A5F;
  }
  .ssms-titlebar-left {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .ssms-tbl-icon {
    width: 9px;
    height: 7px;
    border: 1px solid #FFFFFF;
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-template-rows: 1fr 1fr;
    gap: 1px;
    padding: 0.5px;
  }
  .ssms-tbl-cell {
    background: #FFFFFF;
  }
  .ssms-schema-badge {
    font-size: 6px;
    background: rgba(255, 255, 255, 0.22);
    padding: 0.5px 3px;
    border-radius: 2px;
    font-weight: 600;
  }
  .ssms-grid {
    width: 100%;
    border-collapse: collapse;
    background: #FFFFFF;
  }
  .ssms-grid th {
    background: #EAEAEA;
    color: #222222;
    font-size: 6.4px;
    font-weight: 700;
    padding: 1.8px 3px;
    text-align: left;
    border-right: 1px solid #B0B0B0;
    border-bottom: 1px solid #999999;
    white-space: nowrap;
  }
  .ssms-grid th:last-child {
    border-right: none;
  }
  .ssms-grid td {
    padding: 1.6px 3px;
    font-size: 6.4px;
    color: #1E293B;
    border-right: 1px solid #E0E0E0;
    border-bottom: 1px solid #E0E0E0;
    white-space: nowrap;
    vertical-align: middle;
  }
  .ssms-grid td:last-child {
    border-right: none;
  }
  .ssms-grid tr:last-child td {
    border-bottom: none;
  }
  .col-k {
    width: 13px;
    text-align: center;
    padding: 1px 1px !important;
  }
  .col-n {
    font-weight: 500;
    color: #1A1A1A;
  }
  .col-n.pk {
    font-weight: 700;
    color: #000000;
  }
  .col-t {
    font-family: 'Consolas', monospace;
    font-size: 6.1px;
    color: #4A5568;
  }
  .col-null {
    text-align: center;
    width: 22px;
  }
  .chk {
    display: inline-block;
    width: 7.5px;
    height: 7.5px;
    border: 1px solid #707070;
    background: #FFFFFF;
    border-radius: 1px;
    vertical-align: middle;
  }
  .chk.null {
    background: #F0F0F0;
    position: relative;
  }
  .chk.null::after {
    content: '';
    position: absolute;
    left: 2px;
    top: 0px;
    width: 2px;
    height: 4px;
    border: solid #1F6B43;
    border-width: 0 1.2px 1.2px 0;
    transform: rotate(45deg);
  }
  .fk-tag {
    font-size: 5.6px;
    font-weight: 700;
    color: #1D5C7A;
    background: #E0F2FE;
    border: 0.8px solid #7DD3FC;
    border-radius: 2px;
    padding: 0 2px;
    margin-left: 2px;
  }
  .rn-tag {
    font-size: 5.6px;
    font-weight: 700;
    color: #15803D;
    background: #DCFCE7;
    border: 0.8px solid #86EFAC;
    border-radius: 2px;
    padding: 0 2px;
    margin-left: 2px;
  }
  .legend-bar {
    position: absolute;
    bottom: 2px;
    left: 10px;
    right: 10px;
    background: #F8FAFC;
    border: 1px solid #CBD5E1;
    border-radius: 3px;
    padding: 2.5px 8px;
    font-size: 6.6px;
    color: #475569;
    display: flex;
    justify-content: space-between;
    align-items: center;
    z-index: 20;
  }
  .svg-overlay {
    position: absolute;
    top: 0;
    left: 0;
    width: 955px;
    height: 670px;
    pointer-events: none;
    z-index: 5;
  }
"""

SVG_DEFS = """
      <defs>
        <!-- Simbolo Llave Dorada SSMS para Relacion (Extremo 1 / PK) -->
        <g id="ssms-key-icon">
          <circle cx="3.2" cy="4" r="2.6" fill="#DAA520" stroke="#8B6508" stroke-width="0.7"/>
          <circle cx="3.2" cy="4" r="1" fill="#FFFFFF"/>
          <path d="M 5.8 4 L 11.5 4 L 11.5 6.4 L 10 6.4 L 10 4 L 8.6 4 L 8.6 6.4 L 7.3 6.4 L 7.3 4" fill="none" stroke="#8B6508" stroke-width="1.1" stroke-linecap="square"/>
          <path d="M 5.8 4 L 11.3 4 L 11.3 6.2 L 10.2 6.2 L 10.2 4 L 8.8 4 L 8.8 6.2 L 7.5 6.2 L 7.5 4" fill="none" stroke="#DAA520" stroke-width="0.7"/>
        </g>
        <!-- Simbolo Infinito SSMS para Relacion (Extremo N / FK) -->
        <g id="ssms-inf-icon">
          <path d="M -4.5 0 C -4.5 -2.4, -1.6 -2.4, 0 0 C 1.6 2.4, 4.5 2.4, 4.5 0 C 4.5 -2.4, 1.6 -2.4, 0 0 C -1.6 2.4, -4.5 2.4, -4.5 0 Z" fill="none" stroke="#1F3A5F" stroke-width="1.4"/>
        </g>
      </defs>
"""

GOLD_KEY_TD = '<svg width="11" height="7" viewBox="0 0 13 9" style="vertical-align:middle;display:block;margin:0 auto;"><circle cx="3.2" cy="4.5" r="2.6" fill="#DAA520" stroke="#8B6508" stroke-width="0.7"/><circle cx="3.2" cy="4.5" r="1" fill="#FFFFFF"/><path d="M 5.8 4.5 L 11.5 4.5 L 11.5 7 L 10 7 L 10 4.5 L 8.6 4.5 L 8.6 7 L 7.3 7 L 7.3 4.5" fill="none" stroke="#8B6508" stroke-width="1.1"/><path d="M 5.8 4.5 L 11.3 4.5 L 11.3 6.8 L 10.2 6.8 L 10.2 4.5 L 8.8 4.5 L 8.8 6.8 L 7.5 6.8 L 7.5 4.5" fill="none" stroke="#DAA520" stroke-width="0.7"/></svg>'


# ============================================================================
# FIGURA 09: MODELO CONCEPTUAL ENTIDAD-RELACION (ER) - ESTETICA SSMS
# ============================================================================
def get_html_figura_09() -> str:
    html = f"""<!DOCTYPE html>
<html>
<head>
{COMMON_HEAD}
<style>
  body {{
    width: 975px;
    height: 740px;
    padding: 0;
    margin: 0;
    background: #FFFFFF;
  }}
{SSMS_STYLES}
</style>
</head>
<body>
  <div class="canvas-container">
    <div class="header">
      <div class="title">Modelo Conceptual Entidad-Relacion (ER) - Sistema AGRONEX</div>
      <div class="subtitle">Diagrama de Base de Datos SSMS · Entidades del Dominio Agronomico, Cuaderno de Campo y Trazabilidad QR en Andarapa</div>
    </div>
    
    <div class="diagram-area">
      <!-- FILA 1 -->
      <!-- USUARIO -->
      <div class="ssms-table" style="left: 15px; top: 35px; width: 220px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>USUARIO</span>
          </div>
          <span class="ssms-schema-badge">ENTIDAD</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Atributo Conceptual</th><th>Dominio / Tipo</th><th>Regla</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td>PK</td></tr>
          <tr><td class="col-k"></td><td class="col-n">dni</td><td class="col-t">VARCHAR(8)</td><td>UNICO</td></tr>
          <tr><td class="col-k"></td><td class="col-n">nombre_completo</td><td class="col-t">VARCHAR(128)</td><td>NOT NULL</td></tr>
          <tr><td class="col-k"></td><td class="col-n">telefono</td><td class="col-t">VARCHAR(15)</td><td>NULL</td></tr>
          <tr><td class="col-k"></td><td class="col-n">rol</td><td class="col-t">VARCHAR(16)</td><td>admin | prod</td></tr>
          <tr><td class="col-k"></td><td class="col-n">estado_activo</td><td class="col-t">BOOLEAN</td><td>TRUE</td></tr>
        </table>
      </div>

      <!-- PRODUCTOR -->
      <div class="ssms-table" style="left: 260px; top: 35px; width: 215px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>PRODUCTOR</span>
          </div>
          <span class="ssms-schema-badge">ENTIDAD</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Atributo Conceptual</th><th>Dominio / Tipo</th><th>Regla</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td>PK</td></tr>
          <tr><td class="col-k"></td><td class="col-n">usuario_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>UNICO</td></tr>
          <tr><td class="col-k"></td><td class="col-n">comunidad</td><td class="col-t">VARCHAR(64)</td><td>Huancas/Chuspi</td></tr>
          <tr><td class="col-k"></td><td class="col-n">sector</td><td class="col-t">VARCHAR(64)</td><td>Andarapa</td></tr>
          <tr><td class="col-k"></td><td class="col-n">estado</td><td class="col-t">VARCHAR(16)</td><td>ACTIVO</td></tr>
        </table>
      </div>

      <!-- EVALUACION_CIENTIFICA -->
      <div class="ssms-table" style="left: 500px; top: 35px; width: 220px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>EVALUACION_CIENTIFICA</span>
          </div>
          <span class="ssms-schema-badge">ENTIDAD</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Atributo Conceptual</th><th>Dominio / Tipo</th><th>Regla</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td>PK</td></tr>
          <tr><td class="col-k"></td><td class="col-n">productor_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>Muestra N=14</td></tr>
          <tr><td class="col-k"></td><td class="col-n">instrumento_tipo</td><td class="col-t">VARCHAR(32)</td><td>Tesis</td></tr>
          <tr><td class="col-k"></td><td class="col-n">fase</td><td class="col-t">VARCHAR(16)</td><td>PRE / POST</td></tr>
          <tr><td class="col-k"></td><td class="col-n">puntaje_total</td><td class="col-t">NUMERIC(6,2)</td><td>SPSS</td></tr>
        </table>
      </div>

      <!-- APPLIED_ACTIONS -->
      <div class="ssms-table" style="left: 740px; top: 35px; width: 205px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>APPLIED_ACTIONS</span>
          </div>
          <span class="ssms-schema-badge">ENTIDAD</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Atributo Conceptual</th><th>Dominio / Tipo</th><th>Regla</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td>PK (Mutacion)</td></tr>
          <tr><td class="col-k"></td><td class="col-n">user_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>Operador</td></tr>
          <tr><td class="col-k"></td><td class="col-n">action_type</td><td class="col-t">VARCHAR(64)</td><td>ClientAction</td></tr>
          <tr><td class="col-k"></td><td class="col-n">applied_at</td><td class="col-t">TIMESTAMP</td><td>Deduplicacion</td></tr>
        </table>
      </div>

      <!-- FILA 2 -->
      <!-- AUDITORIA_SISTEMA -->
      <div class="ssms-table" style="left: 15px; top: 235px; width: 220px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>AUDITORIA_SISTEMA</span>
          </div>
          <span class="ssms-schema-badge">ENTIDAD</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Atributo Conceptual</th><th>Dominio / Tipo</th><th>Regla</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">VARCHAR(64)</td><td>PK</td></tr>
          <tr><td class="col-k"></td><td class="col-n">action</td><td class="col-t">VARCHAR(64)</td><td>Operacion</td></tr>
          <tr><td class="col-k"></td><td class="col-n">previous_mode</td><td class="col-t">VARCHAR(32)</td><td>NULL</td></tr>
          <tr><td class="col-k"></td><td class="col-n">new_mode</td><td class="col-t">VARCHAR(32)</td><td>Pruebas/Prod</td></tr>
          <tr><td class="col-k"></td><td class="col-n">executed_by</td><td class="col-t">VARCHAR(128)</td><td>DNI Admin</td></tr>
        </table>
      </div>

      <!-- PARCELA -->
      <div class="ssms-table" style="left: 260px; top: 235px; width: 215px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>PARCELA</span>
          </div>
          <span class="ssms-schema-badge">ENTIDAD</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Atributo Conceptual</th><th>Dominio / Tipo</th><th>Regla</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td>PK</td></tr>
          <tr><td class="col-k"></td><td class="col-n">producer_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>Propietario</td></tr>
          <tr><td class="col-k"></td><td class="col-n">name</td><td class="col-t">VARCHAR(64)</td><td>Predio</td></tr>
          <tr><td class="col-k"></td><td class="col-n">latitude / longitude</td><td class="col-t">NUMERIC(10,7)</td><td>WGS84 GPS</td></tr>
          <tr><td class="col-k"></td><td class="col-n">altitude_msnm<span class="rn-tag">RN-04</span></td><td class="col-t">INTEGER</td><td>2000-3800</td></tr>
          <tr><td class="col-k"></td><td class="col-n">total_area_m2</td><td class="col-t">NUMERIC(12,2)</td><td>Metros2</td></tr>
        </table>
      </div>

      <!-- ACTIVIDAD -->
      <div class="ssms-table" style="left: 500px; top: 235px; width: 220px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>ACTIVIDAD</span>
          </div>
          <span class="ssms-schema-badge">ENTIDAD</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Atributo Conceptual</th><th>Dominio / Tipo</th><th>Regla</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td>PK</td></tr>
          <tr><td class="col-k"></td><td class="col-n">lot_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>Lote Hass</td></tr>
          <tr><td class="col-k"></td><td class="col-n">producer_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>Productor</td></tr>
          <tr><td class="col-k"></td><td class="col-n">type</td><td class="col-t">VARCHAR(32)</td><td>7 Labores</td></tr>
          <tr><td class="col-k"></td><td class="col-n">date<span class="rn-tag">RN-02</span></td><td class="col-t">DATE</td><td>No futura</td></tr>
          <tr><td class="col-k"></td><td class="col-n">specific_data<span class="rn-tag">RN-03</span></td><td class="col-t">JSONB</td><td>MS &gt;= 21.5%</td></tr>
        </table>
      </div>

      <!-- EVIDENCIA -->
      <div class="ssms-table" style="left: 740px; top: 235px; width: 205px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>EVIDENCIA</span>
          </div>
          <span class="ssms-schema-badge">ENTIDAD</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Atributo Conceptual</th><th>Dominio / Tipo</th><th>Regla</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td>PK</td></tr>
          <tr><td class="col-k"></td><td class="col-n">activity_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>Labor foto</td></tr>
          <tr><td class="col-k"></td><td class="col-n">lot_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>QR trazable</td></tr>
          <tr><td class="col-k"></td><td class="col-n">remote_url</td><td class="col-t">TEXT</td><td>Limpia URL</td></tr>
          <tr><td class="col-k"></td><td class="col-n">upload_status</td><td class="col-t">VARCHAR(16)</td><td>UPLOADED</td></tr>
        </table>
      </div>

      <!-- FILA 3 -->
      <!-- CONFIGURACION_SISTEMA -->
      <div class="ssms-table" style="left: 15px; top: 460px; width: 220px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>CONFIGURACION_SISTEMA</span>
          </div>
          <span class="ssms-schema-badge">ENTIDAD</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Atributo Conceptual</th><th>Dominio / Tipo</th><th>Regla</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">VARCHAR(32)</td><td>PK (default)</td></tr>
          <tr><td class="col-k"></td><td class="col-n">maintenance_mode</td><td class="col-t">BOOLEAN</td><td>HTTP 503</td></tr>
          <tr><td class="col-k"></td><td class="col-n">maintenance_message</td><td class="col-t">TEXT</td><td>Aviso</td></tr>
          <tr><td class="col-k"></td><td class="col-n">updated_at</td><td class="col-t">TIMESTAMP</td><td>Auditoria</td></tr>
        </table>
      </div>

      <!-- LOTE -->
      <div class="ssms-table" style="left: 260px; top: 460px; width: 215px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>LOTE</span>
          </div>
          <span class="ssms-schema-badge">ENTIDAD</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Atributo Conceptual</th><th>Dominio / Tipo</th><th>Regla</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td>PK</td></tr>
          <tr><td class="col-k"></td><td class="col-n">parcel_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>Parcela</td></tr>
          <tr><td class="col-k"></td><td class="col-n">code<span class="rn-tag">RN-01</span></td><td class="col-t">VARCHAR(32)</td><td>Inmutable</td></tr>
          <tr><td class="col-k"></td><td class="col-n">variety / rootstock</td><td class="col-t">VARCHAR(32)</td><td>Hass / Injerto</td></tr>
          <tr><td class="col-k"></td><td class="col-n">qr_token<span class="rn-tag">RN-01</span></td><td class="col-t">UUID</td><td>Token QR</td></tr>
          <tr><td class="col-k"></td><td class="col-n">status<span class="rn-tag">RN-05</span></td><td class="col-t">VARCHAR(16)</td><td>ACTIVO / LOG</td></tr>
        </table>
      </div>

      <!-- FEEDBACK_CONSUMIDOR -->
      <div class="ssms-table" style="left: 500px; top: 460px; width: 220px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>FEEDBACK_CONSUMIDOR</span>
          </div>
          <span class="ssms-schema-badge">ENTIDAD</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Atributo Conceptual</th><th>Dominio / Tipo</th><th>Regla</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td>PK</td></tr>
          <tr><td class="col-k"></td><td class="col-n">lot_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>Lote trazable</td></tr>
          <tr><td class="col-k"></td><td class="col-n">qr_token</td><td class="col-t">UUID</td><td>Token escaneado</td></tr>
          <tr><td class="col-k"></td><td class="col-n">message</td><td class="col-t">TEXT</td><td>Opinion</td></tr>
          <tr><td class="col-k"></td><td class="col-n">created_at</td><td class="col-t">TIMESTAMP</td><td>Fecha recepcion</td></tr>
        </table>
      </div>

      <!-- BARRA DE LEYENDA INFERIOR -->
      <div class="legend-bar">
        <span><b>Notacion de Relaciones SSMS:</b> [Llave Dorada] Tabla Primaria (1) &nbsp;·&nbsp; [Infinito] Tabla Dependiente (N) &nbsp;·&nbsp; Llaves primarias y foraneas ortogonales</span>
        <span><b>Reglas Agronomicas:</b> RN-01 (Inmutabilidad QR) | RN-02 (Fecha no futura) | RN-03 (Materia seca &gt;= 21.5%) | RN-04 (Altitud 2000-3800) | RN-05 (Anulacion logica)</span>
      </div>

      <!-- SVG OVERLAY CONECTORES DE RELACION SSMS (LLAVE A INFINITO) -->
      <svg class="svg-overlay" viewBox="0 0 955 670">
{SVG_DEFS}

        <!-- 1. USUARIO -> PRODUCTOR (1:1 / 1:N) -->
        <path d="M 235 56 L 260 56" fill="none" stroke="#1F3A5F" stroke-width="1.3"/>
        <use href="#ssms-key-icon" x="223" y="52"/>
        <use href="#ssms-inf-icon" x="256" y="56"/>
        <text x="248" y="50" font-size="6.5" font-weight="700" fill="#1F3A5F" text-anchor="middle">1:N</text>

        <!-- 2. PRODUCTOR -> PARCELA (1:N) -->
        <path d="M 365 155 L 365 235" fill="none" stroke="#1F3A5F" stroke-width="1.3"/>
        <g transform="translate(360, 150) rotate(-90 4 4)"><use href="#ssms-key-icon"/></g>
        <use href="#ssms-inf-icon" x="365" y="231"/>
        <text x="375" y="198" font-size="6.5" font-weight="700" fill="#1F3A5F">1:N</text>

        <!-- 3. PARCELA -> LOTE (1:N) -->
        <path d="M 365 375 L 365 460" fill="none" stroke="#1F3A5F" stroke-width="1.3"/>
        <g transform="translate(360, 370) rotate(-90 4 4)"><use href="#ssms-key-icon"/></g>
        <use href="#ssms-inf-icon" x="365" y="456"/>
        <text x="375" y="420" font-size="6.5" font-weight="700" fill="#1F3A5F">1:N</text>

        <!-- 4. LOTE -> ACTIVIDAD (1:N) (Ruta limpia entre columnas) -->
        <path d="M 475 480 L 488 480 L 488 290 L 500 290" fill="none" stroke="#1F3A5F" stroke-width="1.3"/>
        <use href="#ssms-key-icon" x="463" y="476"/>
        <use href="#ssms-inf-icon" x="496" y="290"/>
        <text x="493" y="380" font-size="6.5" font-weight="700" fill="#1F3A5F">1:N</text>

        <!-- 5. LOTE -> FEEDBACK (1:N) -->
        <path d="M 475 515 L 500 515" fill="none" stroke="#1F3A5F" stroke-width="1.3"/>
        <use href="#ssms-key-icon" x="463" y="511"/>
        <use href="#ssms-inf-icon" x="496" y="515"/>
        <text x="488" y="509" font-size="6.5" font-weight="700" fill="#1F3A5F" text-anchor="middle">1:N</text>

        <!-- 6. ACTIVIDAD -> EVIDENCIA (1:N) -->
        <path d="M 720 280 L 740 280" fill="none" stroke="#1F3A5F" stroke-width="1.3"/>
        <use href="#ssms-key-icon" x="708" y="276"/>
        <use href="#ssms-inf-icon" x="736" y="280"/>
        <text x="730" y="274" font-size="6.5" font-weight="700" fill="#1F3A5F" text-anchor="middle">1:N</text>

        <!-- 7. PRODUCTOR -> EVALUACION CIENTIFICA (1:N) -->
        <path d="M 475 75 L 500 75" fill="none" stroke="#1F3A5F" stroke-width="1.3"/>
        <use href="#ssms-key-icon" x="463" y="71"/>
        <use href="#ssms-inf-icon" x="496" y="75"/>
        <text x="488" y="69" font-size="6.5" font-weight="700" fill="#1F3A5F" text-anchor="middle">1:N</text>

        <!-- 8. USUARIO -> APPLIED ACTIONS (1:N) (Ruta superior limpia) -->
        <path d="M 125 35 L 125 18 L 840 18 L 840 35" fill="none" stroke="#1F3A5F" stroke-width="1.2" stroke-dasharray="3,2"/>
        <g transform="translate(120, 30) rotate(-90 4 4)"><use href="#ssms-key-icon"/></g>
        <g transform="translate(840, 31) rotate(90 0 0)"><use href="#ssms-inf-icon"/></g>
        <text x="480" y="14" font-size="6.5" font-weight="700" fill="#1F3A5F" text-anchor="middle">1:N sincroniza mutaciones</text>

        <!-- 9. USUARIO -> AUDITORIA SISTEMA (1:N) -->
        <path d="M 125 175 L 125 235" fill="none" stroke="#1F3A5F" stroke-width="1.2"/>
        <g transform="translate(120, 170) rotate(-90 4 4)"><use href="#ssms-key-icon"/></g>
        <use href="#ssms-inf-icon" x="125" y="231"/>
        <text x="135" y="208" font-size="6.5" font-weight="700" fill="#1F3A5F">1:N</text>

        <!-- 10. LOTE -> EVIDENCIAS (1:N) (Ruta trazabilidad QR) -->
        <path d="M 475 540 L 730 540 L 730 315 L 740 315" fill="none" stroke="#1F6B43" stroke-width="1.2" stroke-dasharray="3,2"/>
        <use href="#ssms-key-icon" x="463" y="536"/>
        <use href="#ssms-inf-icon" x="736" y="315"/>
        <text x="605" y="534" font-size="6.5" font-weight="700" fill="#1F6B43">1:N trazabilidad lote-evidencia</text>
      </svg>
    </div>
  </div>
</body>
</html>"""
    assert_clean_text(html)
    return html


# ============================================================================
# FIGURA 10: MODELO LOGICO RELACIONAL EN 3FN - ESTETICA SSMS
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
    padding: 0;
    margin: 0;
    background: #FFFFFF;
  }}
{SSMS_STYLES}
  .canvas-container {{
    height: 780px;
  }}
  .diagram-area {{
    height: 710px;
  }}
</style>
</head>
<body>
  <div class="canvas-container">
    <div class="header">
      <div class="title">Modelo Logico Relacional en 3FN - Sistema AGRONEX</div>
      <div class="subtitle">Diagrama de Base de Datos SSMS · Normalizacion en Tercera Forma Normal (3FN), Claves Primarias/Foraneas e Integridad Referencial</div>
    </div>
    
    <div class="diagram-area">
      <!-- FILA 1 -->
      <!-- users -->
      <div class="ssms-table" style="left: 15px; top: 30px; width: 220px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>dbo.users</span>
          </div>
          <span class="ssms-schema-badge">TABLE</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th class="col-null">Allow Nulls</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">dni</td><td class="col-t">VARCHAR(8)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">password_hash</td><td class="col-t">VARCHAR(255)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">name</td><td class="col-t">VARCHAR(128)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">phone</td><td class="col-t">VARCHAR(15)</td><td class="col-null"><span class="chk null"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">role</td><td class="col-t">VARCHAR(16)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">is_active</td><td class="col-t">BOOLEAN</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">created_at</td><td class="col-t">TIMESTAMP</td><td class="col-null"><span class="chk"></span></td></tr>
        </table>
      </div>

      <!-- producers -->
      <div class="ssms-table" style="left: 260px; top: 30px; width: 215px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>dbo.producers</span>
          </div>
          <span class="ssms-schema-badge">TABLE</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th class="col-null">Allow Nulls</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">user_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">community</td><td class="col-t">VARCHAR(64)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">sector</td><td class="col-t">VARCHAR(64)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">status</td><td class="col-t">VARCHAR(16)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">created_at</td><td class="col-t">TIMESTAMP</td><td class="col-null"><span class="chk"></span></td></tr>
        </table>
      </div>

      <!-- research_assessments -->
      <div class="ssms-table" style="left: 500px; top: 30px; width: 220px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>dbo.research_assessments</span>
          </div>
          <span class="ssms-schema-badge">TABLE</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th class="col-null">Allow Nulls</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">producer_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">instrument_type</td><td class="col-t">VARCHAR(32)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">phase</td><td class="col-t">VARCHAR(16)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">responses</td><td class="col-t">JSONB</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">total_score</td><td class="col-t">NUMERIC(6,2)</td><td class="col-null"><span class="chk"></span></td></tr>
        </table>
      </div>

      <!-- applied_actions -->
      <div class="ssms-table" style="left: 740px; top: 30px; width: 205px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>dbo.applied_actions</span>
          </div>
          <span class="ssms-schema-badge">TABLE</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th class="col-null">Allow Nulls</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">user_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">action_type</td><td class="col-t">VARCHAR(64)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">applied_at</td><td class="col-t">TIMESTAMP</td><td class="col-null"><span class="chk"></span></td></tr>
        </table>
      </div>

      <!-- FILA 2 -->
      <!-- system_audit_logs -->
      <div class="ssms-table" style="left: 15px; top: 250px; width: 220px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>dbo.system_audit_logs</span>
          </div>
          <span class="ssms-schema-badge">TABLE</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th class="col-null">Allow Nulls</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">VARCHAR(64)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">action</td><td class="col-t">VARCHAR(64)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">previous_mode</td><td class="col-t">VARCHAR(32)</td><td class="col-null"><span class="chk null"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">new_mode</td><td class="col-t">VARCHAR(32)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">executed_by</td><td class="col-t">VARCHAR(128)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">created_at</td><td class="col-t">TIMESTAMP</td><td class="col-null"><span class="chk"></span></td></tr>
        </table>
      </div>

      <!-- parcels -->
      <div class="ssms-table" style="left: 260px; top: 250px; width: 215px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>dbo.parcels</span>
          </div>
          <span class="ssms-schema-badge">TABLE</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th class="col-null">Allow Nulls</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">producer_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">name</td><td class="col-t">VARCHAR(64)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">latitude</td><td class="col-t">NUMERIC(10,7)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">longitude</td><td class="col-t">NUMERIC(10,7)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">altitude_msnm<span class="rn-tag">RN-04</span></td><td class="col-t">INTEGER</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">total_area_m2</td><td class="col-t">NUMERIC(12,2)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">irrigation_type</td><td class="col-t">VARCHAR(32)</td><td class="col-null"><span class="chk"></span></td></tr>
        </table>
      </div>

      <!-- activities -->
      <div class="ssms-table" style="left: 500px; top: 250px; width: 220px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>dbo.activities</span>
          </div>
          <span class="ssms-schema-badge">TABLE</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th class="col-null">Allow Nulls</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">lot_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">producer_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">type</td><td class="col-t">VARCHAR(32)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">date<span class="rn-tag">RN-02</span></td><td class="col-t">DATE</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">description</td><td class="col-t">TEXT</td><td class="col-null"><span class="chk null"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">specific_data<span class="rn-tag">RN-03</span></td><td class="col-t">JSONB</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">is_audited</td><td class="col-t">BOOLEAN</td><td class="col-null"><span class="chk"></span></td></tr>
        </table>
      </div>

      <!-- evidences -->
      <div class="ssms-table" style="left: 740px; top: 250px; width: 205px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>dbo.evidences</span>
          </div>
          <span class="ssms-schema-badge">TABLE</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th class="col-null">Allow Nulls</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">activity_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">lot_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">remote_url</td><td class="col-t">TEXT</td><td class="col-null"><span class="chk null"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">upload_status</td><td class="col-t">VARCHAR(16)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">captured_at</td><td class="col-t">TIMESTAMP</td><td class="col-null"><span class="chk"></span></td></tr>
        </table>
      </div>

      <!-- FILA 3 -->
      <!-- system_settings -->
      <div class="ssms-table" style="left: 15px; top: 495px; width: 220px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>dbo.system_settings</span>
          </div>
          <span class="ssms-schema-badge">TABLE</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th class="col-null">Allow Nulls</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">VARCHAR(32)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">maintenance_mode</td><td class="col-t">BOOLEAN</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">maintenance_message</td><td class="col-t">TEXT</td><td class="col-null"><span class="chk null"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">updated_at</td><td class="col-t">TIMESTAMP</td><td class="col-null"><span class="chk"></span></td></tr>
        </table>
      </div>

      <!-- lots -->
      <div class="ssms-table" style="left: 260px; top: 495px; width: 215px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>dbo.lots</span>
          </div>
          <span class="ssms-schema-badge">TABLE</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th class="col-null">Allow Nulls</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">parcel_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">code<span class="rn-tag">RN-01</span></td><td class="col-t">VARCHAR(32)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">variety</td><td class="col-t">VARCHAR(16)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">tree_count</td><td class="col-t">INTEGER</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">qr_token<span class="rn-tag">RN-01</span></td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">status<span class="rn-tag">RN-05</span></td><td class="col-t">VARCHAR(16)</td><td class="col-null"><span class="chk"></span></td></tr>
        </table>
      </div>

      <!-- consumer_feedback -->
      <div class="ssms-table" style="left: 500px; top: 495px; width: 220px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>dbo.consumer_feedback</span>
          </div>
          <span class="ssms-schema-badge">TABLE</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th class="col-null">Allow Nulls</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">lot_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td class="col-null"><span class="chk null"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">qr_token</td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">message</td><td class="col-t">TEXT</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">created_at</td><td class="col-t">TIMESTAMP</td><td class="col-null"><span class="chk"></span></td></tr>
        </table>
      </div>

      <!-- BARRA DE LEYENDA INFERIOR -->
      <div class="legend-bar">
        <span><b>Estandar Relacional 3FN:</b> Tablas en 3ra Forma Normal sin dependencias transitivas · [Llave Dorada] Clave Primaria (PK) · Casillas en Allow Nulls indican nulabilidad SQL</span>
        <span><b>Integridad Referencial:</b> ON DELETE RESTRICT en entidades maestras (users, producers, parcels, lots, activities) · ON DELETE CASCADE en evidencias y feedback</span>
      </div>

      <!-- SVG OVERLAY CONECTORES DE RELACION SSMS (LLAVE A INFINITO) -->
      <svg class="svg-overlay" viewBox="0 0 955 710">
{SVG_DEFS}

        <!-- 1. users -> producers (1:N) -->
        <path d="M 235 52 L 260 52" fill="none" stroke="#1F3A5F" stroke-width="1.3"/>
        <use href="#ssms-key-icon" x="223" y="48"/>
        <use href="#ssms-inf-icon" x="256" y="52"/>
        <text x="248" y="46" font-size="6.5" font-weight="700" fill="#1F3A5F" text-anchor="middle">1:N</text>

        <!-- 2. producers -> parcels (1:N) -->
        <path d="M 365 170 L 365 250" fill="none" stroke="#1F3A5F" stroke-width="1.3"/>
        <g transform="translate(360, 165) rotate(-90 4 4)"><use href="#ssms-key-icon"/></g>
        <use href="#ssms-inf-icon" x="365" y="246"/>
        <text x="375" y="210" font-size="6.5" font-weight="700" fill="#1F3A5F">1:N</text>

        <!-- 3. parcels -> lots (1:N) -->
        <path d="M 365 410 L 365 495" fill="none" stroke="#1F3A5F" stroke-width="1.3"/>
        <g transform="translate(360, 405) rotate(-90 4 4)"><use href="#ssms-key-icon"/></g>
        <use href="#ssms-inf-icon" x="365" y="491"/>
        <text x="375" y="452" font-size="6.5" font-weight="700" fill="#1F3A5F">1:N</text>

        <!-- 4. lots -> activities (1:N) -->
        <path d="M 475 515 L 488 515 L 488 288 L 500 288" fill="none" stroke="#1F3A5F" stroke-width="1.3"/>
        <use href="#ssms-key-icon" x="463" y="511"/>
        <use href="#ssms-inf-icon" x="496" y="288"/>
        <text x="493" y="400" font-size="6.5" font-weight="700" fill="#1F3A5F">1:N</text>

        <!-- 5. lots -> consumer_feedback (1:N) -->
        <path d="M 475 550 L 500 550" fill="none" stroke="#1F3A5F" stroke-width="1.3"/>
        <use href="#ssms-key-icon" x="463" y="546"/>
        <use href="#ssms-inf-icon" x="496" y="550"/>
        <text x="488" y="544" font-size="6.5" font-weight="700" fill="#1F3A5F" text-anchor="middle">1:N</text>

        <!-- 6. activities -> evidences (1:N) -->
        <path d="M 720 288 L 740 288" fill="none" stroke="#1F3A5F" stroke-width="1.3"/>
        <use href="#ssms-key-icon" x="708" y="284"/>
        <use href="#ssms-inf-icon" x="736" y="288"/>
        <text x="730" y="282" font-size="6.5" font-weight="700" fill="#1F3A5F" text-anchor="middle">1:N</text>

        <!-- 7. producers -> research_assessments (1:N) -->
        <path d="M 475 68 L 500 68" fill="none" stroke="#1F3A5F" stroke-width="1.3"/>
        <use href="#ssms-key-icon" x="463" y="64"/>
        <use href="#ssms-inf-icon" x="496" y="68"/>
        <text x="488" y="62" font-size="6.5" font-weight="700" fill="#1F3A5F" text-anchor="middle">1:N</text>

        <!-- 8. users -> applied_actions (1:N) -->
        <path d="M 125 30 L 125 15 L 840 15 L 840 30" fill="none" stroke="#1F3A5F" stroke-width="1.2" stroke-dasharray="3,2"/>
        <g transform="translate(120, 25) rotate(-90 4 4)"><use href="#ssms-key-icon"/></g>
        <g transform="translate(840, 26) rotate(90 0 0)"><use href="#ssms-inf-icon"/></g>
        <text x="480" y="11" font-size="6.5" font-weight="700" fill="#1F3A5F" text-anchor="middle">1:N fk_applied_actions_user</text>

        <!-- 9. users -> system_audit_logs (1:N) -->
        <path d="M 125 190 L 125 250" fill="none" stroke="#1F3A5F" stroke-width="1.2"/>
        <g transform="translate(120, 185) rotate(-90 4 4)"><use href="#ssms-key-icon"/></g>
        <use href="#ssms-inf-icon" x="125" y="246"/>
        <text x="135" y="220" font-size="6.5" font-weight="700" fill="#1F3A5F">1:N</text>

        <!-- 10. lots -> evidences (1:N) -->
        <path d="M 475 580 L 730 580 L 730 315 L 740 315" fill="none" stroke="#1F6B43" stroke-width="1.2" stroke-dasharray="3,2"/>
        <use href="#ssms-key-icon" x="463" y="576"/>
        <use href="#ssms-inf-icon" x="736" y="315"/>
        <text x="605" y="574" font-size="6.5" font-weight="700" fill="#1F6B43">1:N fk_evidences_lot</text>
      </svg>
    </div>
  </div>
</body>
</html>"""
    assert_clean_text(html)
    return html


# ============================================================================
# FIGURA 11: MODELO FISICO EN POSTGRESQL 17 - ESTETICA SSMS
# ============================================================================
def get_html_figura_11() -> str:
    html = f"""<!DOCTYPE html>
<html>
<head>
{COMMON_HEAD}
<style>
  body {{
    width: 975px;
    height: 800px;
    padding: 0;
    margin: 0;
    background: #FFFFFF;
  }}
{SSMS_STYLES}
  .canvas-container {{
    height: 800px;
  }}
  .diagram-area {{
    height: 730px;
  }}
  .idx-tag {{
    font-size: 5.5px;
    font-weight: 700;
    color: #4338CA;
    background: #EEF2FF;
    border: 0.8px solid #C7D2FE;
    border-radius: 2px;
    padding: 0 2px;
    margin-left: 2px;
  }}
</style>
</head>
<body>
  <div class="canvas-container">
    <div class="header">
      <div class="title">Modelo Fisico en PostgreSQL 17 - Sistema AGRONEX</div>
      <div class="subtitle">Diagrama Fisico SSMS · Tipos Nativos UUID, JSONB, Numeric, Indices B-tree, Constraints CHECK e Integridad Referencial</div>
    </div>
    
    <div class="diagram-area">
      <!-- FILA 1 -->
      <!-- users -->
      <div class="ssms-table" style="left: 15px; top: 25px; width: 220px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>public.users</span>
          </div>
          <span class="ssms-schema-badge">PG 17</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Native Type</th><th class="col-null">Null</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">UUID DEFAULT v4</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">dni<span class="idx-tag">UQ</span></td><td class="col-t">VARCHAR(8)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">password_hash</td><td class="col-t">VARCHAR(255)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">name</td><td class="col-t">VARCHAR(128)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">phone</td><td class="col-t">VARCHAR(15)</td><td class="col-null"><span class="chk null"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">role</td><td class="col-t">VARCHAR(16) CHECK</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">is_active</td><td class="col-t">BOOLEAN DEFAULT TRUE</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">created_at</td><td class="col-t">TIMESTAMPTZ DEFAULT NOW</td><td class="col-null"><span class="chk"></span></td></tr>
        </table>
      </div>

      <!-- producers -->
      <div class="ssms-table" style="left: 260px; top: 25px; width: 215px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>public.producers</span>
          </div>
          <span class="ssms-schema-badge">PG 17</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Native Type</th><th class="col-null">Null</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">UUID DEFAULT v4</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">user_id<span class="fk-tag">FK</span></td><td class="col-t">UUID REFERENCES users</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">community</td><td class="col-t">VARCHAR(64)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">sector</td><td class="col-t">VARCHAR(64)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">status</td><td class="col-t">VARCHAR(16) DEFAULT ACT</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">created_at</td><td class="col-t">TIMESTAMPTZ DEFAULT NOW</td><td class="col-null"><span class="chk"></span></td></tr>
        </table>
      </div>

      <!-- research_assessments -->
      <div class="ssms-table" style="left: 500px; top: 25px; width: 220px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>public.research_assessments</span>
          </div>
          <span class="ssms-schema-badge">PG 17</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Native Type</th><th class="col-null">Null</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">UUID DEFAULT v4</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">producer_id<span class="fk-tag">FK</span></td><td class="col-t">UUID REFERENCES prod</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">instrument_type</td><td class="col-t">VARCHAR(32)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">phase</td><td class="col-t">VARCHAR(16) CHECK</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">responses</td><td class="col-t">JSONB NOT NULL</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">total_score</td><td class="col-t">NUMERIC(6,2)</td><td class="col-null"><span class="chk"></span></td></tr>
        </table>
      </div>

      <!-- applied_actions -->
      <div class="ssms-table" style="left: 740px; top: 25px; width: 205px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>public.applied_actions</span>
          </div>
          <span class="ssms-schema-badge">PG 17</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Native Type</th><th class="col-null">Null</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">user_id<span class="fk-tag">FK</span><span class="idx-tag">IDX</span></td><td class="col-t">UUID REFERENCES users</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">action_type</td><td class="col-t">VARCHAR(64)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">applied_at</td><td class="col-t">TIMESTAMPTZ DEFAULT NOW</td><td class="col-null"><span class="chk"></span></td></tr>
        </table>
      </div>

      <!-- FILA 2 -->
      <!-- system_audit_logs -->
      <div class="ssms-table" style="left: 15px; top: 255px; width: 220px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>public.system_audit_logs</span>
          </div>
          <span class="ssms-schema-badge">PG 17</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Native Type</th><th class="col-null">Null</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">VARCHAR(64)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">action</td><td class="col-t">VARCHAR(64)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">previous_mode</td><td class="col-t">VARCHAR(32)</td><td class="col-null"><span class="chk null"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">new_mode</td><td class="col-t">VARCHAR(32)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">executed_by</td><td class="col-t">VARCHAR(128)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">created_at<span class="idx-tag">IDX</span></td><td class="col-t">TIMESTAMPTZ DESC</td><td class="col-null"><span class="chk"></span></td></tr>
        </table>
      </div>

      <!-- parcels -->
      <div class="ssms-table" style="left: 260px; top: 255px; width: 215px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>public.parcels</span>
          </div>
          <span class="ssms-schema-badge">PG 17</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Native Type</th><th class="col-null">Null</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">UUID DEFAULT v4</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">producer_id<span class="fk-tag">FK</span><span class="idx-tag">IDX</span></td><td class="col-t">UUID REFERENCES prod</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">name</td><td class="col-t">VARCHAR(64)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">latitude / longitude</td><td class="col-t">NUMERIC(10,7)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">altitude_msnm<span class="rn-tag">RN-04</span></td><td class="col-t">INT CHECK 2000-3800</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">total_area_m2</td><td class="col-t">NUMERIC(12,2)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">irrigation_type</td><td class="col-t">VARCHAR(32)</td><td class="col-null"><span class="chk"></span></td></tr>
        </table>
      </div>

      <!-- activities -->
      <div class="ssms-table" style="left: 500px; top: 255px; width: 220px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>public.activities</span>
          </div>
          <span class="ssms-schema-badge">PG 17</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Native Type</th><th class="col-null">Null</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">UUID DEFAULT v4</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">lot_id<span class="fk-tag">FK</span><span class="idx-tag">IDX</span></td><td class="col-t">UUID REFERENCES lots</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">producer_id<span class="fk-tag">FK</span></td><td class="col-t">UUID REFERENCES prod</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">type</td><td class="col-t">VARCHAR(32)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">date<span class="rn-tag">RN-02</span><span class="idx-tag">IDX</span></td><td class="col-t">DATE (No futura)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">specific_data<span class="rn-tag">RN-03</span></td><td class="col-t">JSONB (MS &gt;= 21.5%)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">deleted_at<span class="idx-tag">IDX</span></td><td class="col-t">TIMESTAMPTZ (Logico)</td><td class="col-null"><span class="chk null"></span></td></tr>
        </table>
      </div>

      <!-- evidences -->
      <div class="ssms-table" style="left: 740px; top: 255px; width: 205px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>public.evidences</span>
          </div>
          <span class="ssms-schema-badge">PG 17</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Native Type</th><th class="col-null">Null</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">UUID DEFAULT v4</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">activity_id<span class="fk-tag">FK</span><span class="idx-tag">IDX</span></td><td class="col-t">UUID RESTRICT</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">lot_id<span class="fk-tag">FK</span></td><td class="col-t">UUID CASCADE</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">remote_url</td><td class="col-t">TEXT CHECK clean</td><td class="col-null"><span class="chk null"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">upload_status<span class="idx-tag">IDX</span></td><td class="col-t">VARCHAR(16) CHECK</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">audit_status<span class="idx-tag">IDX</span></td><td class="col-t">VARCHAR(16) CHECK</td><td class="col-null"><span class="chk null"></span></td></tr>
        </table>
      </div>

      <!-- FILA 3 -->
      <!-- system_settings -->
      <div class="ssms-table" style="left: 15px; top: 510px; width: 220px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>public.system_settings</span>
          </div>
          <span class="ssms-schema-badge">PG 17</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Native Type</th><th class="col-null">Null</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">VARCHAR(32)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">maintenance_mode</td><td class="col-t">BOOLEAN DEFAULT F</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">maintenance_message</td><td class="col-t">TEXT DEFAULT ''</td><td class="col-null"><span class="chk null"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">updated_at</td><td class="col-t">TIMESTAMPTZ DEFAULT NOW</td><td class="col-null"><span class="chk"></span></td></tr>
        </table>
      </div>

      <!-- lots -->
      <div class="ssms-table" style="left: 260px; top: 510px; width: 215px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>public.lots</span>
          </div>
          <span class="ssms-schema-badge">PG 17</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Native Type</th><th class="col-null">Null</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">UUID DEFAULT v4</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">parcel_id<span class="fk-tag">FK</span></td><td class="col-t">UUID REFERENCES parc</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">code<span class="rn-tag">RN-01</span></td><td class="col-t">VARCHAR(32) UNIQUE</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">tree_count</td><td class="col-t">INT CHECK &gt; 0</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">qr_token<span class="rn-tag">RN-01</span><span class="idx-tag">IDX</span></td><td class="col-t">UUID UNIQUE v4</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">status<span class="rn-tag">RN-05</span></td><td class="col-t">VARCHAR(16) DEFAULT ACT</td><td class="col-null"><span class="chk"></span></td></tr>
        </table>
      </div>

      <!-- consumer_feedback -->
      <div class="ssms-table" style="left: 500px; top: 510px; width: 220px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>public.consumer_feedback</span>
          </div>
          <span class="ssms-schema-badge">PG 17</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Native Type</th><th class="col-null">Null</th></tr>
          <tr><td class="col-k">{GOLD_KEY_TD}</td><td class="col-n pk">id</td><td class="col-t">UUID DEFAULT v4</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">lot_id<span class="fk-tag">FK</span></td><td class="col-t">UUID ON DELETE CASCADE</td><td class="col-null"><span class="chk null"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">qr_token<span class="idx-tag">IDX</span></td><td class="col-t">UUID NOT NULL</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">message</td><td class="col-t">TEXT NOT NULL</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">created_at</td><td class="col-t">TIMESTAMPTZ DEFAULT NOW</td><td class="col-null"><span class="chk"></span></td></tr>
        </table>
      </div>

      <!-- BARRA DE LEYENDA INFERIOR -->
      <div class="legend-bar">
        <span><b>Indices Fisicos B-tree:</b> [IDX] Indice B-tree dedicado · [UQ] Restriccion Unique B-tree · Indice parcial en activities (deleted_at IS NULL) y evidences (audit_status)</span>
        <span><b>Constraints CHECK:</b> altitude_msnm (2000-3800), tree_count &gt; 0, role ('admin'|'productor'), upload_status ('PENDING'|'UPLOADED'|'FAILED'), check_remote_url_clean</span>
      </div>

      <!-- SVG OVERLAY CONECTORES DE RELACION SSMS (LLAVE A INFINITO) -->
      <svg class="svg-overlay" viewBox="0 0 955 730">
{SVG_DEFS}

        <!-- 1. users -> producers (1:N) -->
        <path d="M 235 48 L 260 48" fill="none" stroke="#1F3A5F" stroke-width="1.3"/>
        <use href="#ssms-key-icon" x="223" y="44"/>
        <use href="#ssms-inf-icon" x="256" y="48"/>
        <text x="248" y="42" font-size="6.5" font-weight="700" fill="#1F3A5F" text-anchor="middle">1:N</text>

        <!-- 2. producers -> parcels (1:N) -->
        <path d="M 365 165 L 365 255" fill="none" stroke="#1F3A5F" stroke-width="1.3"/>
        <g transform="translate(360, 160) rotate(-90 4 4)"><use href="#ssms-key-icon"/></g>
        <use href="#ssms-inf-icon" x="365" y="251"/>
        <text x="375" y="210" font-size="6.5" font-weight="700" fill="#1F3A5F">1:N</text>

        <!-- 3. parcels -> lots (1:N) -->
        <path d="M 365 415 L 365 510" fill="none" stroke="#1F3A5F" stroke-width="1.3"/>
        <g transform="translate(360, 410) rotate(-90 4 4)"><use href="#ssms-key-icon"/></g>
        <use href="#ssms-inf-icon" x="365" y="506"/>
        <text x="375" y="462" font-size="6.5" font-weight="700" fill="#1F3A5F">1:N</text>

        <!-- 4. lots -> activities (1:N) -->
        <path d="M 475 530 L 488 530 L 488 290 L 500 290" fill="none" stroke="#1F3A5F" stroke-width="1.3"/>
        <use href="#ssms-key-icon" x="463" y="526"/>
        <use href="#ssms-inf-icon" x="496" y="290"/>
        <text x="493" y="410" font-size="6.5" font-weight="700" fill="#1F3A5F">1:N</text>

        <!-- 5. lots -> consumer_feedback (1:N) -->
        <path d="M 475 565 L 500 565" fill="none" stroke="#1F3A5F" stroke-width="1.3"/>
        <use href="#ssms-key-icon" x="463" y="561"/>
        <use href="#ssms-inf-icon" x="496" y="565"/>
        <text x="488" y="559" font-size="6.5" font-weight="700" fill="#1F3A5F" text-anchor="middle">1:N</text>

        <!-- 6. activities -> evidences (1:N) -->
        <path d="M 720 290 L 740 290" fill="none" stroke="#1F3A5F" stroke-width="1.3"/>
        <use href="#ssms-key-icon" x="708" y="286"/>
        <use href="#ssms-inf-icon" x="736" y="290"/>
        <text x="730" y="284" font-size="6.5" font-weight="700" fill="#1F3A5F" text-anchor="middle">1:N</text>

        <!-- 7. producers -> research_assessments (1:N) -->
        <path d="M 475 62 L 500 62" fill="none" stroke="#1F3A5F" stroke-width="1.3"/>
        <use href="#ssms-key-icon" x="463" y="58"/>
        <use href="#ssms-inf-icon" x="496" y="62"/>
        <text x="488" y="56" font-size="6.5" font-weight="700" fill="#1F3A5F" text-anchor="middle">1:N</text>

        <!-- 8. users -> applied_actions (1:N) -->
        <path d="M 125 25 L 125 12 L 840 12 L 840 25" fill="none" stroke="#1F3A5F" stroke-width="1.2" stroke-dasharray="3,2"/>
        <g transform="translate(120, 20) rotate(-90 4 4)"><use href="#ssms-key-icon"/></g>
        <g transform="translate(840, 21) rotate(90 0 0)"><use href="#ssms-inf-icon"/></g>
        <text x="480" y="9" font-size="6.5" font-weight="700" fill="#1F3A5F" text-anchor="middle">1:N idx_applied_actions_user</text>

        <!-- 9. users -> system_audit_logs (1:N) -->
        <path d="M 125 195 L 125 255" fill="none" stroke="#1F3A5F" stroke-width="1.2"/>
        <g transform="translate(120, 190) rotate(-90 4 4)"><use href="#ssms-key-icon"/></g>
        <use href="#ssms-inf-icon" x="125" y="251"/>
        <text x="135" y="225" font-size="6.5" font-weight="700" fill="#1F3A5F">1:N</text>

        <!-- 10. lots -> evidences (1:N) -->
        <path d="M 475 595 L 730 595 L 730 315 L 740 315" fill="none" stroke="#1F6B43" stroke-width="1.2" stroke-dasharray="3,2"/>
        <use href="#ssms-key-icon" x="463" y="591"/>
        <use href="#ssms-inf-icon" x="736" y="315"/>
        <text x="605" y="589" font-size="6.5" font-weight="700" fill="#1F6B43">1:N idx_evidences_lot</text>
      </svg>
    </div>
  </div>
</body>
</html>"""
    assert_clean_text(html)
    return html
