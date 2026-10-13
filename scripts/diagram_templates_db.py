"""
scripts/diagram_templates_db.py
Plantillas HTML5, CSS3 y SVG vectorial con estetica exacta de Microsoft SQL Server (SSMS)
a resolucion ultra alta 5K (~5300x4100 px) para los diagramas de base de datos de AGRONEX:
- Figura 09: Modelo conceptual entidad-relacion (ER) del dominio agronomico
- Figura 10: Modelo logico relacional normalizado en Tercera Forma Normal (3FN)
- Figura 11: Modelo fisico en PostgreSQL 17 con tipos nativos, constraints CHECK e indices

Estandares de estetica SQL Server Management Studio (SSMS):
- Cabecera de tabla sobria en azul institucional #366092 con icono y nombre de entidad
- Grilla tabular con alternancia estricta de filas: #FFFFFF y #F4F8FC sobre lienzo #FFFFFF
- Icono de llave dorada para claves primarias (PK)
- Icono de llave azul para claves foraneas (FK)
- Conectores ortogonales #5A6E82 con tick en extremo PK (1) y flecha abierta en extremo FK (N)
- Resolucion nativa 5K (2650x2050 px renderizado con scale=2 a 5300x4100 px a 300 DPI)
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

GOLD_KEY_SVG = '<svg class="ssms-key-icon" width="20" height="13" viewBox="0 0 13 9" style="vertical-align:middle;display:inline-block;"><circle cx="3.2" cy="4.5" r="2.6" fill="#DAA520" stroke="#8B6508" stroke-width="0.7"/><circle cx="3.2" cy="4.5" r="1" fill="#FFFFFF"/><path d="M 5.8 4.5 L 11.5 4.5 L 11.5 7 L 10 7 L 10 4.5 L 8.6 4.5 L 8.6 7 L 7.3 7 L 7.3 4.5" fill="none" stroke="#8B6508" stroke-width="1.1"/><path d="M 5.8 4.5 L 11.3 4.5 L 11.3 6.8 L 10.2 6.8 L 10.2 4.5 L 8.8 4.5 L 8.8 6.8 L 7.5 6.8 L 7.5 4.5" fill="none" stroke="#DAA520" stroke-width="0.7"/></svg>'

BLUE_KEY_SVG = '<svg class="ssms-inf-icon" width="20" height="13" viewBox="0 0 13 9" style="vertical-align:middle;display:inline-block;"><circle cx="3.2" cy="4.5" r="2.6" fill="#366092" stroke="#1F3A5F" stroke-width="0.7"/><circle cx="3.2" cy="4.5" r="1" fill="#FFFFFF"/><path d="M 5.8 4.5 L 11.5 4.5 L 11.5 7 L 10 7 L 10 4.5 L 8.6 4.5 L 8.6 7 L 7.3 7 L 7.3 4.5" fill="none" stroke="#1F3A5F" stroke-width="1.1"/><path d="M 5.8 4.5 L 11.3 4.5 L 11.3 6.8 L 10.2 6.8 L 10.2 4.5 L 8.8 4.5 L 8.8 6.8 L 7.5 6.8 L 7.5 4.5" fill="none" stroke="#366092" stroke-width="0.7"/></svg>'

SSMS_STYLES = """
  .canvas-container {
    width: 2650px;
    height: 2050px;
    background: #FFFFFF;
    border: none;
    box-shadow: none;
    display: flex;
    flex-direction: column;
    padding: 24px 28px 16px 28px;
    position: relative;
  }
  .header {
    text-align: center;
    margin-bottom: 16px;
  }
  .title {
    font-size: 28px;
    font-weight: 700;
    color: #1F3A5F;
    letter-spacing: 0.5px;
    text-transform: uppercase;
  }
  .subtitle {
    font-size: 17px;
    font-style: italic;
    color: #38433A;
    margin-top: 4px;
  }
  .diagram-area {
    width: 2594px;
    height: 1910px;
    position: relative;
    background: #FFFFFF;
  }
  .ssms-table {
    position: absolute;
    background: #FFFFFF;
    border: 1.5px solid #95B3D7;
    box-shadow: 3px 3px 8px rgba(0, 0, 0, 0.12);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    z-index: 10;
  }
  .ssms-titlebar {
    background: #366092;
    color: #FFFFFF;
    font-size: 16.5px;
    font-weight: 700;
    padding: 6px 12px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    letter-spacing: 0.3px;
    border-bottom: 2px solid #1F3A5F;
  }
  .ssms-titlebar-left {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .ssms-tbl-icon {
    width: 14px;
    height: 11px;
    border: 1.5px solid #FFFFFF;
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-template-rows: 1fr 1fr;
    gap: 1.5px;
    padding: 1px;
  }
  .ssms-tbl-cell {
    background: #FFFFFF;
  }
  .ssms-schema-badge {
    font-size: 12px;
    background: rgba(255, 255, 255, 0.25);
    padding: 2px 7px;
    border-radius: 3px;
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
    font-size: 14px;
    font-weight: 700;
    padding: 5px 8px;
    text-align: left;
    border-right: 1px solid #B0B0B0;
    border-bottom: 1.5px solid #999999;
    white-space: nowrap;
  }
  .ssms-grid th:last-child {
    border-right: none;
  }
  .ssms-grid tr:nth-child(odd) td {
    background: #FFFFFF;
  }
  .ssms-grid tr:nth-child(even) td {
    background: #F4F8FC;
  }
  .ssms-grid td {
    padding: 4.5px 8px;
    font-size: 14px;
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
    width: 28px;
    text-align: center;
    padding: 2px 2px !important;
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
    font-size: 13.5px;
    color: #4A5568;
  }
  .col-null {
    text-align: center;
    width: 50px;
  }
  .chk {
    display: inline-block;
    width: 15px;
    height: 15px;
    border: 1.5px solid #707070;
    background: #FFFFFF;
    border-radius: 2px;
    vertical-align: middle;
  }
  .chk.null {
    background: #F0F0F0;
    position: relative;
  }
  .chk.null::after {
    content: '';
    position: absolute;
    left: 4px;
    top: 1px;
    width: 4px;
    height: 8px;
    border: solid #1F6B43;
    border-width: 0 2px 2px 0;
    transform: rotate(45deg);
  }
  .fk-tag {
    font-size: 11px;
    font-weight: 700;
    color: #1D5C7A;
    background: #E0F2FE;
    border: 1px solid #7DD3FC;
    border-radius: 3px;
    padding: 1px 4px;
    margin-left: 4px;
  }
  .rn-tag {
    font-size: 11px;
    font-weight: 700;
    color: #15803D;
    background: #DCFCE7;
    border: 1px solid #86EFAC;
    border-radius: 3px;
    padding: 1px 4px;
    margin-left: 4px;
  }
  .legend-bar {
    position: absolute;
    bottom: 8px;
    left: 20px;
    right: 20px;
    background: #FFFFFF;
    border: 1.5px solid #CBD5E1;
    border-radius: 6px;
    padding: 8px 18px;
    font-size: 14px;
    color: #475569;
    display: flex;
    justify-content: space-between;
    align-items: center;
    box-shadow: 0 2px 4px rgba(0,0,0,0.05);
    z-index: 20;
  }
  .svg-overlay {
    position: absolute;
    top: 0;
    left: 0;
    width: 2594px;
    height: 1910px;
    pointer-events: none;
    z-index: 5;
  }
"""

SVG_DEFS = """
      <defs>
        <!-- Marker Tick SSMS para Extremo PK (1) -->
        <marker id="tick-start" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <line x1="5" y1="0" x2="5" y2="10" stroke="#5A6E82" stroke-width="3" />
        </marker>
        <!-- Marker Flecha Abierta SSMS para Extremo FK (N) -->
        <marker id="arrow-end" viewBox="0 0 12 12" refX="9" refY="6" markerWidth="9" markerHeight="9" orient="auto">
          <polyline points="2,2 9,6 2,10" fill="none" stroke="#5A6E82" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
        </marker>
      </defs>
"""


# ============================================================================
# FIGURA 09: MODELO CONCEPTUAL ENTIDAD-RELACION (ER) - 5K SSMS
# ============================================================================
def get_html_figura_09() -> str:
    html = f"""<!DOCTYPE html>
<html>
<head>
{COMMON_HEAD}
<style>
  body {{
    width: 2650px;
    height: 2050px;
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
      <!-- COLUMNA 1 -->
      <!-- USUARIO -->
      <div class="ssms-table" style="left: 40px; top: 30px; width: 590px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>USUARIO</span>
          </div>
          <span class="ssms-schema-badge">ENTIDAD</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Atributo Conceptual</th><th>Dominio / Tipo</th><th>Regla de Negocio</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td>PK Identificador unico</td></tr>
          <tr><td class="col-k"></td><td class="col-n">dni</td><td class="col-t">VARCHAR(8)</td><td>UNICO Documento de identidad</td></tr>
          <tr><td class="col-k"></td><td class="col-n">nombre_completo</td><td class="col-t">VARCHAR(128)</td><td>NOT NULL Nombres y apellidos</td></tr>
          <tr><td class="col-k"></td><td class="col-n">telefono</td><td class="col-t">VARCHAR(15)</td><td>NULL Contacto telefonico</td></tr>
          <tr><td class="col-k"></td><td class="col-n">rol</td><td class="col-t">VARCHAR(16)</td><td>admin | productor</td></tr>
          <tr><td class="col-k"></td><td class="col-n">estado_activo</td><td class="col-t">BOOLEAN</td><td>TRUE Usuario habilitado</td></tr>
        </table>
      </div>

      <!-- SESION -->
      <div class="ssms-table" style="left: 40px; top: 430px; width: 590px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>SESION</span>
          </div>
          <span class="ssms-schema-badge">ENTIDAD</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Atributo Conceptual</th><th>Dominio / Tipo</th><th>Regla de Negocio</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">token</td><td class="col-t">UUID</td><td>PK Token de sesion X-AGRO</td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">usuario_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>FK Referencia a USUARIO</td></tr>
          <tr><td class="col-k"></td><td class="col-n">creado_el</td><td class="col-t">TIMESTAMP</td><td>Fecha creacion</td></tr>
          <tr><td class="col-k"></td><td class="col-n">expira_el</td><td class="col-t">TIMESTAMP</td><td>NOT NULL Expiracion JWT</td></tr>
        </table>
      </div>

      <!-- CONFIGURACION_SISTEMA -->
      <div class="ssms-table" style="left: 40px; top: 770px; width: 590px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>CONFIGURACION_SISTEMA</span>
          </div>
          <span class="ssms-schema-badge">ENTIDAD</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Atributo Conceptual</th><th>Dominio / Tipo</th><th>Regla de Negocio</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">VARCHAR(32)</td><td>PK Identificador singleton ('default')</td></tr>
          <tr><td class="col-k"></td><td class="col-n">modo_mantenimiento</td><td class="col-t">BOOLEAN</td><td>HTTP 503 Protege cola outbox</td></tr>
          <tr><td class="col-k"></td><td class="col-n">mensaje_mantenimiento</td><td class="col-t">TEXT</td><td>Mensaje explicativo a productores</td></tr>
          <tr><td class="col-k"></td><td class="col-n">actualizado_el</td><td class="col-t">TIMESTAMP</td><td>Auditoria de modificacion</td></tr>
        </table>
      </div>

      <!-- AUDITORIA_SISTEMA -->
      <div class="ssms-table" style="left: 40px; top: 1140px; width: 590px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>AUDITORIA_SISTEMA</span>
          </div>
          <span class="ssms-schema-badge">ENTIDAD</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Atributo Conceptual</th><th>Dominio / Tipo</th><th>Regla de Negocio</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">VARCHAR(64)</td><td>PK Identificador de evento</td></tr>
          <tr><td class="col-k"></td><td class="col-n">accion</td><td class="col-t">VARCHAR(64)</td><td>Operacion ejecutada</td></tr>
          <tr><td class="col-k"></td><td class="col-n">modo_previo</td><td class="col-t">VARCHAR(32)</td><td>NULL Modo anterior</td></tr>
          <tr><td class="col-k"></td><td class="col-n">modo_nuevo</td><td class="col-t">VARCHAR(32)</td><td>Pruebas / Produccion Limpia</td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">ejecutado_por<span class="fk-tag">FK</span></td><td class="col-t">VARCHAR(128)</td><td>DNI o identificador admin</td></tr>
          <tr><td class="col-k"></td><td class="col-n">registrado_el</td><td class="col-t">TIMESTAMP</td><td>Estampa temporal inmutable</td></tr>
        </table>
      </div>

      <!-- COLUMNA 2 -->
      <!-- PRODUCTOR -->
      <div class="ssms-table" style="left: 700px; top: 30px; width: 600px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>PRODUCTOR</span>
          </div>
          <span class="ssms-schema-badge">ENTIDAD</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Atributo Conceptual</th><th>Dominio / Tipo</th><th>Regla de Negocio</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td>PK Identificador del productor</td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">usuario_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>UNICO 1:1 con USUARIO</td></tr>
          <tr><td class="col-k"></td><td class="col-n">comunidad</td><td class="col-t">VARCHAR(64)</td><td>Huancas / Chuspi / Toxama</td></tr>
          <tr><td class="col-k"></td><td class="col-n">sector</td><td class="col-t">VARCHAR(64)</td><td>Valle Andarapa</td></tr>
          <tr><td class="col-k"></td><td class="col-n">estado</td><td class="col-t">VARCHAR(16)</td><td>ACTIVO en padron oficial</td></tr>
          <tr><td class="col-k"></td><td class="col-n">registrado_el</td><td class="col-t">TIMESTAMP</td><td>Alta en el sistema</td></tr>
        </table>
      </div>

      <!-- PARCELA -->
      <div class="ssms-table" style="left: 700px; top: 430px; width: 600px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>PARCELA</span>
          </div>
          <span class="ssms-schema-badge">ENTIDAD</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Atributo Conceptual</th><th>Dominio / Tipo</th><th>Regla de Negocio</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td>PK Predio agricola</td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">productor_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>FK Propietario en padron</td></tr>
          <tr><td class="col-k"></td><td class="col-n">nombre</td><td class="col-t">VARCHAR(64)</td><td>Denominacion predial</td></tr>
          <tr><td class="col-k"></td><td class="col-n">coordenadas_gps</td><td class="col-t">NUMERIC(10,7)</td><td>WGS84 Latitud / Longitud</td></tr>
          <tr><td class="col-k"></td><td class="col-n">altitud_msnm<span class="rn-tag">RN-04</span></td><td class="col-t">INTEGER</td><td>Rango 2000 a 3800 msnm</td></tr>
          <tr><td class="col-k"></td><td class="col-n">area_total_m2</td><td class="col-t">NUMERIC(12,2)</td><td>Superficie catastral m2</td></tr>
          <tr><td class="col-k"></td><td class="col-n">tipo_riego</td><td class="col-t">VARCHAR(32)</td><td>Goteo / Aspersion / Gravedad</td></tr>
        </table>
      </div>

      <!-- LOTE -->
      <div class="ssms-table" style="left: 700px; top: 980px; width: 600px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>LOTE</span>
          </div>
          <span class="ssms-schema-badge">ENTIDAD</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Atributo Conceptual</th><th>Dominio / Tipo</th><th>Regla de Negocio</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td>PK Lote agronomico</td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">parcela_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>FK Parcela contenedora</td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">productor_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>FK Productor responsable</td></tr>
          <tr><td class="col-k"></td><td class="col-n">codigo<span class="rn-tag">RN-01</span></td><td class="col-t">VARCHAR(32)</td><td>UNICO Inmutable (ej. LOTE-001)</td></tr>
          <tr><td class="col-k"></td><td class="col-n">variedad</td><td class="col-t">VARCHAR(16)</td><td>HASS (exportacion)</td></tr>
          <tr><td class="col-k"></td><td class="col-n">patron_injerto</td><td class="col-t">VARCHAR(32)</td><td>Zutano / Topa Topa / Duke 7</td></tr>
          <tr><td class="col-k"></td><td class="col-n">conteo_arboles</td><td class="col-t">INTEGER</td><td>&gt; 0 Arboles en produccion</td></tr>
          <tr><td class="col-k"></td><td class="col-n">ano_plantacion</td><td class="col-t">INTEGER</td><td>Ano de instalacion</td></tr>
          <tr><td class="col-k"></td><td class="col-n">qr_token<span class="rn-tag">RN-01</span></td><td class="col-t">UUID</td><td>UNICO Inmutable token QR</td></tr>
          <tr><td class="col-k"></td><td class="col-n">estado<span class="rn-tag">RN-05</span></td><td class="col-t">VARCHAR(16)</td><td>ACTIVO / ELIMINADO_LOGICO</td></tr>
        </table>
      </div>

      <!-- COLUMNA 3 -->
      <!-- EVALUACION_CIENTIFICA -->
      <div class="ssms-table" style="left: 1360px; top: 30px; width: 610px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>EVALUACION_CIENTIFICA</span>
          </div>
          <span class="ssms-schema-badge">ENTIDAD</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Atributo Conceptual</th><th>Dominio / Tipo</th><th>Regla de Negocio</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td>PK Instrumento cientifico</td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">productor_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>FK Productor muestra N=14</td></tr>
          <tr><td class="col-k"></td><td class="col-n">instrumento_tipo</td><td class="col-t">VARCHAR(32)</td><td>Tesis impacto Andarapa 2026</td></tr>
          <tr><td class="col-k"></td><td class="col-n">fase</td><td class="col-t">VARCHAR(16)</td><td>PRETEST / POSTEST</td></tr>
          <tr><td class="col-k"></td><td class="col-n">respuestas</td><td class="col-t">JSONB</td><td>Vector de items Likert</td></tr>
          <tr><td class="col-k"></td><td class="col-n">puntaje_total</td><td class="col-t">NUMERIC(6,2)</td><td>Puntaje exportable SPSS</td></tr>
        </table>
      </div>

      <!-- APPLIED_ACTIONS -->
      <div class="ssms-table" style="left: 1360px; top: 430px; width: 610px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>APPLIED_ACTIONS</span>
          </div>
          <span class="ssms-schema-badge">ENTIDAD</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Atributo Conceptual</th><th>Dominio / Tipo</th><th>Regla de Negocio</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td>PK Identificador de accion cliente</td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">user_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>FK Usuario que sincroniza</td></tr>
          <tr><td class="col-k"></td><td class="col-n">action_type</td><td class="col-t">VARCHAR(64)</td><td>ClientAction tipada Zod</td></tr>
          <tr><td class="col-k"></td><td class="col-n">applied_at</td><td class="col-t">TIMESTAMP</td><td>Deduplicacion transaccional</td></tr>
        </table>
      </div>

      <!-- ACTIVIDAD -->
      <div class="ssms-table" style="left: 1360px; top: 980px; width: 610px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>ACTIVIDAD</span>
          </div>
          <span class="ssms-schema-badge">ENTIDAD</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Atributo Conceptual</th><th>Dominio / Tipo</th><th>Regla de Negocio</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td>PK Labor de cuaderno de campo</td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">lot_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>FK Lote agronomico receptor</td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">producer_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>FK Productor ejecutor</td></tr>
          <tr><td class="col-k"></td><td class="col-n">tipo_labor</td><td class="col-t">VARCHAR(32)</td><td>7 Labores (Riego, Poda, Cosecha...)</td></tr>
          <tr><td class="col-k"></td><td class="col-n">fecha<span class="rn-tag">RN-02</span></td><td class="col-t">DATE</td><td>No futura (America/Lima)</td></tr>
          <tr><td class="col-k"></td><td class="col-n">datos_especificos<span class="rn-tag">RN-03</span></td><td class="col-t">JSONB</td><td>MS &gt;= 21.5% en COSECHA</td></tr>
          <tr><td class="col-k"></td><td class="col-n">auditado</td><td class="col-t">BOOLEAN</td><td>Revision tecnica admin</td></tr>
          <tr><td class="col-k"></td><td class="col-n">eliminado_el</td><td class="col-t">TIMESTAMP</td><td>NULL Borrado logico seguro</td></tr>
        </table>
      </div>

      <!-- COLUMNA 4 -->
      <!-- FEEDBACK_CONSUMIDOR -->
      <div class="ssms-table" style="left: 2030px; top: 30px; width: 530px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>FEEDBACK_CONSUMIDOR</span>
          </div>
          <span class="ssms-schema-badge">ENTIDAD</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Atributo Conceptual</th><th>Dominio / Tipo</th><th>Regla de Negocio</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td>PK Resena de consumidor</td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">lot_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>FK Lote trazable</td></tr>
          <tr><td class="col-k"></td><td class="col-n">qr_token</td><td class="col-t">UUID</td><td>Token escaneado en pasaporte</td></tr>
          <tr><td class="col-k"></td><td class="col-n">mensaje</td><td class="col-t">TEXT</td><td>Comentario de calidad palto</td></tr>
          <tr><td class="col-k"></td><td class="col-n">creado_el</td><td class="col-t">TIMESTAMP</td><td>Estampa de recepcion</td></tr>
        </table>
      </div>

      <!-- EVIDENCIA -->
      <div class="ssms-table" style="left: 2030px; top: 980px; width: 530px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>EVIDENCIA</span>
          </div>
          <span class="ssms-schema-badge">ENTIDAD</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Atributo Conceptual</th><th>Dominio / Tipo</th><th>Regla de Negocio</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td>PK Evidencia fotografica</td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">actividad_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>FK Labor asociada</td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">lote_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>FK Lote para galeria QR</td></tr>
          <tr><td class="col-k"></td><td class="col-n">url_remota</td><td class="col-t">TEXT</td><td>URL HTTPS limpia (sin data:)</td></tr>
          <tr><td class="col-k"></td><td class="col-n">estado_subida</td><td class="col-t">VARCHAR(16)</td><td>PENDING / UPLOADED / FAILED</td></tr>
          <tr><td class="col-k"></td><td class="col-n">capturado_el</td><td class="col-t">TIMESTAMP</td><td>Metadatos EXIF camara</td></tr>
          <tr><td class="col-k"></td><td class="col-n">estado_auditoria</td><td class="col-t">VARCHAR(16)</td><td>APROBADO para portal publico</td></tr>
        </table>
      </div>

      <!-- BARRA DE LEYENDA INFERIOR -->
      <div class="legend-bar">
        <span><b>Notacion de Relaciones SQL Server SSMS:</b> [Tick] Extremo Clave Primaria (1) &nbsp;·&nbsp; [Flecha] Extremo Clave Foranea (N) &nbsp;·&nbsp; Conectores ortogonales #5A6E82 &nbsp;·&nbsp; Filas alternadas (#FFFFFF / #F4F8FC)</span>
        <span><b>Reglas Agronomicas Andarapa:</b> RN-01 (Inmutabilidad QR) | RN-02 (Fecha no futura) | RN-03 (Materia seca &gt;= 21.5%) | RN-04 (Altitud 2000-3800 msnm) | RN-05 (Anulacion logica)</span>
      </div>

      <!-- SVG OVERLAY CONECTORES CON TICK Y FLECHA SSMS -->
      <svg class="svg-overlay" viewBox="0 0 2594 1910">
{SVG_DEFS}

        <!-- 1. USUARIO -> PRODUCTOR (1:1 / 1:N) -->
        <path d="M 630 115 L 700 115" fill="none" stroke="#5A6E82" stroke-width="2.5" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="665" y="105" font-size="13" font-weight="700" fill="#1F3A5F" text-anchor="middle">1:N</text>

        <!-- 2. PRODUCTOR -> PARCELA (1:N) -->
        <path d="M 1000 370 L 1000 430" fill="none" stroke="#5A6E82" stroke-width="2.5" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="1015" y="405" font-size="13" font-weight="700" fill="#1F3A5F">1:N</text>

        <!-- 3. PARCELA -> LOTE (1:N) -->
        <path d="M 1000 870 L 1000 980" fill="none" stroke="#5A6E82" stroke-width="2.5" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="1015" y="930" font-size="13" font-weight="700" fill="#1F3A5F">1:N</text>

        <!-- 4. LOTE -> ACTIVIDAD (1:N) -->
        <path d="M 1300 1150 L 1360 1150" fill="none" stroke="#5A6E82" stroke-width="2.5" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="1330" y="1140" font-size="13" font-weight="700" fill="#1F3A5F" text-anchor="middle">1:N</text>

        <!-- 5. ACTIVIDAD -> EVIDENCIA (1:N) -->
        <path d="M 1970 1150 L 2030 1150" fill="none" stroke="#5A6E82" stroke-width="2.5" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="2000" y="1140" font-size="13" font-weight="700" fill="#1F3A5F" text-anchor="middle">1:N</text>

        <!-- 6. PRODUCTOR -> EVALUACION CIENTIFICA (1:N) -->
        <path d="M 1300 115 L 1360 115" fill="none" stroke="#5A6E82" stroke-width="2.5" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="1330" y="105" font-size="13" font-weight="700" fill="#1F3A5F" text-anchor="middle">1:N</text>

        <!-- 7. USUARIO -> SESION (1:N) -->
        <path d="M 335 370 L 335 430" fill="none" stroke="#5A6E82" stroke-width="2.5" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="350" y="405" font-size="13" font-weight="700" fill="#1F3A5F">1:N</text>

        <!-- 8. USUARIO -> APPLIED ACTIONS (1:N) (Ruta limpia entre filas) -->
        <path d="M 630 180 L 665 180 L 665 470 L 1360 470" fill="none" stroke="#5A6E82" stroke-width="2.2" stroke-dasharray="6,4" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="1000" y="462" font-size="12" font-weight="700" fill="#1F3A5F">1:N sincroniza mutaciones</text>

        <!-- 9. USUARIO -> AUDITORIA SISTEMA (1:N) (Ruta lateral limpia) -->
        <path d="M 40 180 L 18 180 L 18 1200 L 40 1200" fill="none" stroke="#5A6E82" stroke-width="2.2" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="28" y="700" font-size="12" font-weight="700" fill="#1F3A5F" transform="rotate(-90 28 700)" text-anchor="middle">1:N auditoria</text>

        <!-- 10. LOTE -> FEEDBACK CONSUMIDOR (1:N) -->
        <path d="M 1300 1220 L 1330 1220 L 1330 750 L 2000 750 L 2000 120 L 2030 120" fill="none" stroke="#5A6E82" stroke-width="2.2" stroke-dasharray="6,4" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="1660" y="742" font-size="12" font-weight="700" fill="#1F3A5F">1:N escaneo QR feedback</text>

        <!-- 11. LOTE -> EVIDENCIA (1:N) (Ruta inferior directa) -->
        <path d="M 1000 1540 L 1000 1620 L 2295 1620 L 2295 1370" fill="none" stroke="#1F6B43" stroke-width="2.2" stroke-dasharray="6,4" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="1650" y="1612" font-size="12" font-weight="700" fill="#1F6B43">1:N trazabilidad lote-evidencia (RN-01)</text>
      </svg>
    </div>
  </div>
</body>
</html>
"""
    assert_clean_text(html)
    return html


# ============================================================================
# FIGURA 10: MODELO LOGICO RELACIONAL EN 3FN - 5K SSMS
# ============================================================================
def get_html_figura_10() -> str:
    html = f"""<!DOCTYPE html>
<html>
<head>
{COMMON_HEAD}
<style>
  body {{
    width: 2650px;
    height: 2050px;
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
      <div class="title">Modelo Logico Relacional en 3FN - Sistema AGRONEX</div>
      <div class="subtitle">Diagrama de Base de Datos SSMS · Normalizacion en Tercera Forma Normal (3FN), Claves Primarias/Foraneas e Integridad Referencial</div>
    </div>
    
    <div class="diagram-area">
      <!-- COLUMNA 1 -->
      <!-- dbo.users -->
      <div class="ssms-table" style="left: 40px; top: 30px; width: 590px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>dbo.users</span>
          </div>
          <span class="ssms-schema-badge">TABLE 3FN</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th class="col-null">Allow Nulls</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">dni</td><td class="col-t">VARCHAR(8)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">password_hash</td><td class="col-t">VARCHAR(255)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">name</td><td class="col-t">VARCHAR(128)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">phone</td><td class="col-t">VARCHAR(15)</td><td class="col-null"><span class="chk null"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">role</td><td class="col-t">VARCHAR(16)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">is_active</td><td class="col-t">BOOLEAN</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">must_change_password</td><td class="col-t">BOOLEAN</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">created_at</td><td class="col-t">TIMESTAMP</td><td class="col-null"><span class="chk"></span></td></tr>
        </table>
      </div>

      <!-- dbo.sessions -->
      <div class="ssms-table" style="left: 40px; top: 430px; width: 590px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>dbo.sessions</span>
          </div>
          <span class="ssms-schema-badge">TABLE 3FN</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th class="col-null">Allow Nulls</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">token</td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">user_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">created_at</td><td class="col-t">TIMESTAMP</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">expires_at</td><td class="col-t">TIMESTAMP</td><td class="col-null"><span class="chk"></span></td></tr>
        </table>
      </div>

      <!-- dbo.system_settings -->
      <div class="ssms-table" style="left: 40px; top: 740px; width: 590px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>dbo.system_settings</span>
          </div>
          <span class="ssms-schema-badge">TABLE 3FN</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th class="col-null">Allow Nulls</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">VARCHAR(32)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">maintenance_mode</td><td class="col-t">BOOLEAN</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">maintenance_message</td><td class="col-t">TEXT</td><td class="col-null"><span class="chk null"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">updated_at</td><td class="col-t">TIMESTAMP</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">updated_by</td><td class="col-t">VARCHAR(128)</td><td class="col-null"><span class="chk null"></span></td></tr>
        </table>
      </div>

      <!-- dbo.system_audit_logs -->
      <div class="ssms-table" style="left: 40px; top: 1110px; width: 590px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>dbo.system_audit_logs</span>
          </div>
          <span class="ssms-schema-badge">TABLE 3FN</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th class="col-null">Allow Nulls</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">VARCHAR(64)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">action</td><td class="col-t">VARCHAR(64)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">previous_mode</td><td class="col-t">VARCHAR(32)</td><td class="col-null"><span class="chk null"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">new_mode</td><td class="col-t">VARCHAR(32)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">executed_by<span class="fk-tag">FK</span></td><td class="col-t">VARCHAR(128)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">reason</td><td class="col-t">TEXT</td><td class="col-null"><span class="chk null"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">details</td><td class="col-t">TEXT</td><td class="col-null"><span class="chk null"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">created_at</td><td class="col-t">TIMESTAMP</td><td class="col-null"><span class="chk"></span></td></tr>
        </table>
      </div>

      <!-- COLUMNA 2 -->
      <!-- dbo.producers -->
      <div class="ssms-table" style="left: 700px; top: 30px; width: 600px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>dbo.producers</span>
          </div>
          <span class="ssms-schema-badge">TABLE 3FN</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th class="col-null">Allow Nulls</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">user_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">community</td><td class="col-t">VARCHAR(64)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">sector</td><td class="col-t">VARCHAR(64)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">status</td><td class="col-t">VARCHAR(16)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">created_at</td><td class="col-t">TIMESTAMP</td><td class="col-null"><span class="chk"></span></td></tr>
        </table>
      </div>

      <!-- dbo.parcels -->
      <div class="ssms-table" style="left: 700px; top: 430px; width: 600px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>dbo.parcels</span>
          </div>
          <span class="ssms-schema-badge">TABLE 3FN</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th class="col-null">Allow Nulls</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">producer_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">name</td><td class="col-t">VARCHAR(64)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">latitude</td><td class="col-t">NUMERIC(10,7)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">longitude</td><td class="col-t">NUMERIC(10,7)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">altitude_msnm<span class="rn-tag">RN-04</span></td><td class="col-t">INTEGER</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">total_area_m2</td><td class="col-t">NUMERIC(12,2)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">irrigation_type</td><td class="col-t">VARCHAR(32)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">status</td><td class="col-t">VARCHAR(16)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">created_at</td><td class="col-t">TIMESTAMP</td><td class="col-null"><span class="chk"></span></td></tr>
        </table>
      </div>

      <!-- dbo.lots -->
      <div class="ssms-table" style="left: 700px; top: 980px; width: 600px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>dbo.lots</span>
          </div>
          <span class="ssms-schema-badge">TABLE 3FN</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th class="col-null">Allow Nulls</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">parcel_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">producer_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">code<span class="rn-tag">RN-01</span></td><td class="col-t">VARCHAR(32)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">variety</td><td class="col-t">VARCHAR(16)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">rootstock</td><td class="col-t">VARCHAR(32)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">tree_count</td><td class="col-t">INTEGER</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">year_planted</td><td class="col-t">INTEGER</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">area_m2</td><td class="col-t">NUMERIC(12,2)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">qr_token<span class="rn-tag">RN-01</span></td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">is_public_trace_active</td><td class="col-t">BOOLEAN</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">status<span class="rn-tag">RN-05</span></td><td class="col-t">VARCHAR(16)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">created_at</td><td class="col-t">TIMESTAMP</td><td class="col-null"><span class="chk"></span></td></tr>
        </table>
      </div>

      <!-- COLUMNA 3 -->
      <!-- dbo.research_assessments -->
      <div class="ssms-table" style="left: 1360px; top: 30px; width: 610px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>dbo.research_assessments</span>
          </div>
          <span class="ssms-schema-badge">TABLE 3FN</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th class="col-null">Allow Nulls</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">producer_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">instrument_type</td><td class="col-t">VARCHAR(32)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">phase</td><td class="col-t">VARCHAR(16)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">responses</td><td class="col-t">JSONB</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">total_score</td><td class="col-t">NUMERIC(6,2)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">evaluated_at</td><td class="col-t">TIMESTAMP</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">evaluated_by<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
        </table>
      </div>

      <!-- dbo.applied_actions -->
      <div class="ssms-table" style="left: 1360px; top: 430px; width: 610px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>dbo.applied_actions</span>
          </div>
          <span class="ssms-schema-badge">TABLE 3FN</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th class="col-null">Allow Nulls</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">user_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">action_type</td><td class="col-t">VARCHAR(64)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">applied_at</td><td class="col-t">TIMESTAMP</td><td class="col-null"><span class="chk"></span></td></tr>
        </table>
      </div>

      <!-- dbo.activities -->
      <div class="ssms-table" style="left: 1360px; top: 980px; width: 610px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>dbo.activities</span>
          </div>
          <span class="ssms-schema-badge">TABLE 3FN</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th class="col-null">Allow Nulls</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">lot_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">producer_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">type</td><td class="col-t">VARCHAR(32)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">date<span class="rn-tag">RN-02</span></td><td class="col-t">DATE</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">description</td><td class="col-t">TEXT</td><td class="col-null"><span class="chk null"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">specific_data<span class="rn-tag">RN-03</span></td><td class="col-t">JSONB</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">is_audited</td><td class="col-t">BOOLEAN</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">audited_by<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td class="col-null"><span class="chk null"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">created_at</td><td class="col-t">TIMESTAMP</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">deleted_at</td><td class="col-t">TIMESTAMP</td><td class="col-null"><span class="chk null"></span></td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">deleted_by<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td class="col-null"><span class="chk null"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">delete_reason</td><td class="col-t">TEXT</td><td class="col-null"><span class="chk null"></span></td></tr>
        </table>
      </div>

      <!-- COLUMNA 4 -->
      <!-- dbo.consumer_feedback -->
      <div class="ssms-table" style="left: 2030px; top: 30px; width: 530px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>dbo.consumer_feedback</span>
          </div>
          <span class="ssms-schema-badge">TABLE 3FN</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th class="col-null">Allow Nulls</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">lot_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td class="col-null"><span class="chk null"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">qr_token</td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">message</td><td class="col-t">TEXT</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">created_at</td><td class="col-t">TIMESTAMP</td><td class="col-null"><span class="chk"></span></td></tr>
        </table>
      </div>

      <!-- dbo.evidences -->
      <div class="ssms-table" style="left: 2030px; top: 980px; width: 530px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>dbo.evidences</span>
          </div>
          <span class="ssms-schema-badge">TABLE 3FN</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th class="col-null">Allow Nulls</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">activity_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">lot_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">remote_url</td><td class="col-t">TEXT</td><td class="col-null"><span class="chk null"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">upload_status</td><td class="col-t">VARCHAR(16)</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">caption</td><td class="col-t">TEXT</td><td class="col-null"><span class="chk null"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">captured_at</td><td class="col-t">TIMESTAMP</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">uploaded_at</td><td class="col-t">TIMESTAMP</td><td class="col-null"><span class="chk"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">audit_status</td><td class="col-t">VARCHAR(16)</td><td class="col-null"><span class="chk null"></span></td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">audited_by<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td class="col-null"><span class="chk null"></span></td></tr>
          <tr><td class="col-k"></td><td class="col-n">audited_at</td><td class="col-t">TIMESTAMP</td><td class="col-null"><span class="chk null"></span></td></tr>
        </table>
      </div>

      <!-- BARRA DE LEYENDA INFERIOR -->
      <div class="legend-bar">
        <span><b>Estandar Relacional 3FN:</b> Tablas normalizadas sin dependencias transitivas · [Tick] Clave Primaria (1) · [Flecha] Clave Foranea (N) · Casillas en Allow Nulls indican nulabilidad SQL</span>
        <span><b>Integridad Referencial:</b> ON DELETE RESTRICT en entidades maestras (users, producers, parcels, lots, activities) · ON DELETE CASCADE en evidencias y feedback</span>
      </div>

      <!-- SVG OVERLAY CONECTORES CON TICK Y FLECHA SSMS -->
      <svg class="svg-overlay" viewBox="0 0 2594 1910">
{SVG_DEFS}

        <!-- 1. users -> producers (1:N) -->
        <path d="M 630 115 L 700 115" fill="none" stroke="#5A6E82" stroke-width="2.5" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="665" y="105" font-size="13" font-weight="700" fill="#1F3A5F" text-anchor="middle">1:N</text>

        <!-- 2. producers -> parcels (1:N) -->
        <path d="M 1000 370 L 1000 430" fill="none" stroke="#5A6E82" stroke-width="2.5" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="1015" y="405" font-size="13" font-weight="700" fill="#1F3A5F">1:N</text>

        <!-- 3. parcels -> lots (1:N) -->
        <path d="M 1000 870 L 1000 980" fill="none" stroke="#5A6E82" stroke-width="2.5" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="1015" y="930" font-size="13" font-weight="700" fill="#1F3A5F">1:N</text>

        <!-- 4. lots -> activities (1:N) -->
        <path d="M 1300 1150 L 1360 1150" fill="none" stroke="#5A6E82" stroke-width="2.5" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="1330" y="1140" font-size="13" font-weight="700" fill="#1F3A5F" text-anchor="middle">1:N</text>

        <!-- 5. activities -> evidences (1:N) -->
        <path d="M 1970 1150 L 2030 1150" fill="none" stroke="#5A6E82" stroke-width="2.5" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="2000" y="1140" font-size="13" font-weight="700" fill="#1F3A5F" text-anchor="middle">1:N</text>

        <!-- 6. producers -> research_assessments (1:N) -->
        <path d="M 1300 115 L 1360 115" fill="none" stroke="#5A6E82" stroke-width="2.5" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="1330" y="105" font-size="13" font-weight="700" fill="#1F3A5F" text-anchor="middle">1:N</text>

        <!-- 7. users -> sessions (1:N) -->
        <path d="M 335 370 L 335 430" fill="none" stroke="#5A6E82" stroke-width="2.5" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="350" y="405" font-size="13" font-weight="700" fill="#1F3A5F">1:N</text>

        <!-- 8. users -> applied_actions (1:N) -->
        <path d="M 630 180 L 665 180 L 665 470 L 1360 470" fill="none" stroke="#5A6E82" stroke-width="2.2" stroke-dasharray="6,4" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="1000" y="462" font-size="12" font-weight="700" fill="#1F3A5F">1:N deduplica mutaciones</text>

        <!-- 9. users -> system_audit_logs (1:N) -->
        <path d="M 40 180 L 18 180 L 18 1200 L 40 1200" fill="none" stroke="#5A6E82" stroke-width="2.2" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="28" y="700" font-size="12" font-weight="700" fill="#1F3A5F" transform="rotate(-90 28 700)" text-anchor="middle">1:N auditoria</text>

        <!-- 10. lots -> consumer_feedback (1:N) -->
        <path d="M 1300 1220 L 1330 1220 L 1330 750 L 2000 750 L 2000 120 L 2030 120" fill="none" stroke="#5A6E82" stroke-width="2.2" stroke-dasharray="6,4" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="1660" y="742" font-size="12" font-weight="700" fill="#1F3A5F">1:N escaneo feedback</text>

        <!-- 11. lots -> evidences (1:N) -->
        <path d="M 1000 1540 L 1000 1620 L 2295 1620 L 2295 1370" fill="none" stroke="#1F6B43" stroke-width="2.2" stroke-dasharray="6,4" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="1650" y="1612" font-size="12" font-weight="700" fill="#1F6B43">1:N trazabilidad lote-evidencia (RN-01)</text>
      </svg>
    </div>
  </div>
</body>
</html>
"""
    assert_clean_text(html)
    return html


# ============================================================================
# FIGURA 11: MODELO FISICO POSTGRESQL 17 - 5K SSMS
# ============================================================================
def get_html_figura_11() -> str:
    html = f"""<!DOCTYPE html>
<html>
<head>
{COMMON_HEAD}
<style>
  body {{
    width: 2650px;
    height: 2050px;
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
      <div class="title">Modelo Fisico Relacional (PostgreSQL 17) - Sistema AGRONEX</div>
      <div class="subtitle">Diagrama de Base de Datos SSMS · Implementacion Fisica en PostgreSQL 17, Tipos Nativos, Constraints CHECK e Indices B-tree</div>
    </div>
    
    <div class="diagram-area">
      <!-- COLUMNA 1 -->
      <!-- public.users -->
      <div class="ssms-table" style="left: 40px; top: 30px; width: 590px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>public.users</span>
          </div>
          <span class="ssms-schema-badge">POSTGRESQL 17</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th>Constraints / Indices</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td>PK DEFAULT uuid_generate_v4()</td></tr>
          <tr><td class="col-k"></td><td class="col-n">dni</td><td class="col-t">VARCHAR(8)</td><td>UNIQUE NOT NULL</td></tr>
          <tr><td class="col-k"></td><td class="col-n">password_hash</td><td class="col-t">VARCHAR(255)</td><td>NOT NULL (bcrypt salt=10)</td></tr>
          <tr><td class="col-k"></td><td class="col-n">name</td><td class="col-t">VARCHAR(128)</td><td>NOT NULL</td></tr>
          <tr><td class="col-k"></td><td class="col-n">phone</td><td class="col-t">VARCHAR(15)</td><td>NULL</td></tr>
          <tr><td class="col-k"></td><td class="col-n">role</td><td class="col-t">VARCHAR(16)</td><td>NOT NULL CHECK (role IN ('admin','productor'))</td></tr>
          <tr><td class="col-k"></td><td class="col-n">is_active</td><td class="col-t">BOOLEAN</td><td>DEFAULT TRUE</td></tr>
          <tr><td class="col-k"></td><td class="col-n">must_change_password</td><td class="col-t">BOOLEAN</td><td>DEFAULT FALSE</td></tr>
          <tr><td class="col-k"></td><td class="col-n">created_at</td><td class="col-t">TIMESTAMPTZ</td><td>DEFAULT CURRENT_TIMESTAMP</td></tr>
        </table>
      </div>

      <!-- public.sessions -->
      <div class="ssms-table" style="left: 40px; top: 430px; width: 590px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>public.sessions</span>
          </div>
          <span class="ssms-schema-badge">POSTGRESQL 17</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th>Constraints / Indices</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">token</td><td class="col-t">UUID</td><td>PK DEFAULT uuid_generate_v4()</td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">user_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>REFERENCES users(id) ON DELETE CASCADE</td></tr>
          <tr><td class="col-k"></td><td class="col-n">created_at</td><td class="col-t">TIMESTAMPTZ</td><td>DEFAULT CURRENT_TIMESTAMP</td></tr>
          <tr><td class="col-k"></td><td class="col-n">expires_at</td><td class="col-t">TIMESTAMPTZ</td><td>NOT NULL Expiracion de token</td></tr>
        </table>
      </div>

      <!-- public.system_settings -->
      <div class="ssms-table" style="left: 40px; top: 740px; width: 590px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>public.system_settings</span>
          </div>
          <span class="ssms-schema-badge">POSTGRESQL 17</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th>Constraints / Indices</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">VARCHAR(32)</td><td>PK DEFAULT 'default'</td></tr>
          <tr><td class="col-k"></td><td class="col-n">maintenance_mode</td><td class="col-t">BOOLEAN</td><td>DEFAULT FALSE</td></tr>
          <tr><td class="col-k"></td><td class="col-n">maintenance_message</td><td class="col-t">TEXT</td><td>DEFAULT ''</td></tr>
          <tr><td class="col-k"></td><td class="col-n">updated_at</td><td class="col-t">TIMESTAMPTZ</td><td>DEFAULT CURRENT_TIMESTAMP</td></tr>
          <tr><td class="col-k"></td><td class="col-n">updated_by</td><td class="col-t">VARCHAR(128)</td><td>NULL</td></tr>
        </table>
      </div>

      <!-- public.system_audit_logs -->
      <div class="ssms-table" style="left: 40px; top: 1110px; width: 590px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>public.system_audit_logs</span>
          </div>
          <span class="ssms-schema-badge">POSTGRESQL 17</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th>Constraints / Indices</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">VARCHAR(64)</td><td>PK (Timestamp + UUID)</td></tr>
          <tr><td class="col-k"></td><td class="col-n">action</td><td class="col-t">VARCHAR(64)</td><td>NOT NULL Evento de auditoria</td></tr>
          <tr><td class="col-k"></td><td class="col-n">previous_mode</td><td class="col-t">VARCHAR(32)</td><td>NULL</td></tr>
          <tr><td class="col-k"></td><td class="col-n">new_mode</td><td class="col-t">VARCHAR(32)</td><td>NOT NULL Modo activo</td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">executed_by<span class="fk-tag">FK</span></td><td class="col-t">VARCHAR(128)</td><td>NOT NULL DNI Operador</td></tr>
          <tr><td class="col-k"></td><td class="col-n">reason</td><td class="col-t">TEXT</td><td>NULL</td></tr>
          <tr><td class="col-k"></td><td class="col-n">details</td><td class="col-t">TEXT</td><td>NULL</td></tr>
          <tr><td class="col-k"></td><td class="col-n">created_at</td><td class="col-t">TIMESTAMPTZ</td><td>INDEX idx_system_audit_logs_created_at</td></tr>
        </table>
      </div>

      <!-- COLUMNA 2 -->
      <!-- public.producers -->
      <div class="ssms-table" style="left: 700px; top: 30px; width: 600px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>public.producers</span>
          </div>
          <span class="ssms-schema-badge">POSTGRESQL 17</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th>Constraints / Indices</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td>PK DEFAULT uuid_generate_v4()</td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">user_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>UNIQUE NOT NULL REFERENCES users(id) RESTRICT</td></tr>
          <tr><td class="col-k"></td><td class="col-n">community</td><td class="col-t">VARCHAR(64)</td><td>NOT NULL Huancas / Chuspi</td></tr>
          <tr><td class="col-k"></td><td class="col-n">sector</td><td class="col-t">VARCHAR(64)</td><td>NOT NULL Valle Andarapa</td></tr>
          <tr><td class="col-k"></td><td class="col-n">status</td><td class="col-t">VARCHAR(16)</td><td>DEFAULT 'ACTIVO'</td></tr>
          <tr><td class="col-k"></td><td class="col-n">created_at</td><td class="col-t">TIMESTAMPTZ</td><td>DEFAULT CURRENT_TIMESTAMP</td></tr>
        </table>
      </div>

      <!-- public.parcels -->
      <div class="ssms-table" style="left: 700px; top: 430px; width: 600px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>public.parcels</span>
          </div>
          <span class="ssms-schema-badge">POSTGRESQL 17</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th>Constraints / Indices</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td>PK DEFAULT uuid_generate_v4()</td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">producer_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>REFERENCES producers(id) RESTRICT</td></tr>
          <tr><td class="col-k"></td><td class="col-n">name</td><td class="col-t">VARCHAR(64)</td><td>NOT NULL Nombre del predio</td></tr>
          <tr><td class="col-k"></td><td class="col-n">latitude</td><td class="col-t">NUMERIC(10,7)</td><td>NOT NULL Coordenada WGS84</td></tr>
          <tr><td class="col-k"></td><td class="col-n">longitude</td><td class="col-t">NUMERIC(10,7)</td><td>NOT NULL Coordenada WGS84</td></tr>
          <tr><td class="col-k"></td><td class="col-n">altitude_msnm<span class="rn-tag">RN-04</span></td><td class="col-t">INTEGER</td><td>CHECK (altitude_msnm BETWEEN 2000 AND 3800)</td></tr>
          <tr><td class="col-k"></td><td class="col-n">total_area_m2</td><td class="col-t">NUMERIC(12,2)</td><td>NOT NULL Superficie catastral</td></tr>
          <tr><td class="col-k"></td><td class="col-n">irrigation_type</td><td class="col-t">VARCHAR(32)</td><td>NOT NULL Goteo / Aspersion</td></tr>
          <tr><td class="col-k"></td><td class="col-n">status</td><td class="col-t">VARCHAR(16)</td><td>DEFAULT 'ACTIVA'</td></tr>
          <tr><td class="col-k"></td><td class="col-n">created_at</td><td class="col-t">TIMESTAMPTZ</td><td>INDEX idx_parcels_producer (producer_id)</td></tr>
        </table>
      </div>

      <!-- public.lots -->
      <div class="ssms-table" style="left: 700px; top: 980px; width: 600px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>public.lots</span>
          </div>
          <span class="ssms-schema-badge">POSTGRESQL 17</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th>Constraints / Indices</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td>PK DEFAULT uuid_generate_v4()</td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">parcel_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>REFERENCES parcels(id) RESTRICT</td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">producer_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>REFERENCES producers(id) RESTRICT</td></tr>
          <tr><td class="col-k"></td><td class="col-n">code<span class="rn-tag">RN-01</span></td><td class="col-t">VARCHAR(32)</td><td>UNIQUE NOT NULL Inmutable</td></tr>
          <tr><td class="col-k"></td><td class="col-n">variety</td><td class="col-t">VARCHAR(16)</td><td>DEFAULT 'HASS'</td></tr>
          <tr><td class="col-k"></td><td class="col-n">rootstock</td><td class="col-t">VARCHAR(32)</td><td>NOT NULL Patron portainjerto</td></tr>
          <tr><td class="col-k"></td><td class="col-n">tree_count</td><td class="col-t">INTEGER</td><td>CHECK (tree_count &gt; 0)</td></tr>
          <tr><td class="col-k"></td><td class="col-n">year_planted</td><td class="col-t">INTEGER</td><td>NOT NULL Ano de instalacion</td></tr>
          <tr><td class="col-k"></td><td class="col-n">area_m2</td><td class="col-t">NUMERIC(12,2)</td><td>NOT NULL Area de lote</td></tr>
          <tr><td class="col-k"></td><td class="col-n">qr_token<span class="rn-tag">RN-01</span></td><td class="col-t">UUID</td><td>UNIQUE DEFAULT uuid_generate_v4() (INDEX)</td></tr>
          <tr><td class="col-k"></td><td class="col-n">is_public_trace_active</td><td class="col-t">BOOLEAN</td><td>DEFAULT TRUE</td></tr>
          <tr><td class="col-k"></td><td class="col-n">status<span class="rn-tag">RN-05</span></td><td class="col-t">VARCHAR(16)</td><td>DEFAULT 'ACTIVO' / 'ELIMINADO_LOGICO'</td></tr>
          <tr><td class="col-k"></td><td class="col-n">created_at</td><td class="col-t">TIMESTAMPTZ</td><td>INDEX idx_lots_producer (producer_id)</td></tr>
        </table>
      </div>

      <!-- COLUMNA 3 -->
      <!-- public.research_assessments -->
      <div class="ssms-table" style="left: 1360px; top: 30px; width: 610px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>public.research_assessments</span>
          </div>
          <span class="ssms-schema-badge">POSTGRESQL 17</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th>Constraints / Indices</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td>PK DEFAULT uuid_generate_v4()</td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">producer_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>REFERENCES producers(id) RESTRICT</td></tr>
          <tr><td class="col-k"></td><td class="col-n">instrument_type</td><td class="col-t">VARCHAR(32)</td><td>NOT NULL Tesis Andarapa</td></tr>
          <tr><td class="col-k"></td><td class="col-n">phase</td><td class="col-t">VARCHAR(16)</td><td>CHECK (phase IN ('PRETEST','POSTEST'))</td></tr>
          <tr><td class="col-k"></td><td class="col-n">responses</td><td class="col-t">JSONB</td><td>NOT NULL Bateria de items</td></tr>
          <tr><td class="col-k"></td><td class="col-n">total_score</td><td class="col-t">NUMERIC(6,2)</td><td>NOT NULL Puntaje SPSS</td></tr>
          <tr><td class="col-k"></td><td class="col-n">evaluated_at</td><td class="col-t">TIMESTAMPTZ</td><td>DEFAULT CURRENT_TIMESTAMP</td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">evaluated_by<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>REFERENCES users(id) RESTRICT</td></tr>
        </table>
      </div>

      <!-- public.applied_actions -->
      <div class="ssms-table" style="left: 1360px; top: 430px; width: 610px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>public.applied_actions</span>
          </div>
          <span class="ssms-schema-badge">POSTGRESQL 17</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th>Constraints / Indices</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td>PRIMARY KEY (Idempotencia)</td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">user_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>NOT NULL REFERENCES users(id)</td></tr>
          <tr><td class="col-k"></td><td class="col-n">action_type</td><td class="col-t">VARCHAR(64)</td><td>NOT NULL ClientAction</td></tr>
          <tr><td class="col-k"></td><td class="col-n">applied_at</td><td class="col-t">TIMESTAMPTZ</td><td>INDEX idx_applied_actions_user</td></tr>
        </table>
      </div>

      <!-- public.activities -->
      <div class="ssms-table" style="left: 1360px; top: 980px; width: 610px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>public.activities</span>
          </div>
          <span class="ssms-schema-badge">POSTGRESQL 17</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th>Constraints / Indices</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td>PK DEFAULT uuid_generate_v4()</td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">lot_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>REFERENCES lots(id) RESTRICT</td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">producer_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>REFERENCES producers(id) RESTRICT</td></tr>
          <tr><td class="col-k"></td><td class="col-n">type</td><td class="col-t">VARCHAR(32)</td><td>NOT NULL 7 Labores palto</td></tr>
          <tr><td class="col-k"></td><td class="col-n">date<span class="rn-tag">RN-02</span></td><td class="col-t">DATE</td><td>NOT NULL (America/Lima)</td></tr>
          <tr><td class="col-k"></td><td class="col-n">description</td><td class="col-t">TEXT</td><td>NULL Observaciones de campo</td></tr>
          <tr><td class="col-k"></td><td class="col-n">specific_data<span class="rn-tag">RN-03</span></td><td class="col-t">JSONB</td><td>NOT NULL (MS &gt;= 21.5% en COSECHA)</td></tr>
          <tr><td class="col-k"></td><td class="col-n">is_audited</td><td class="col-t">BOOLEAN</td><td>DEFAULT FALSE</td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">audited_by<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>REFERENCES users(id)</td></tr>
          <tr><td class="col-k"></td><td class="col-n">created_at</td><td class="col-t">TIMESTAMPTZ</td><td>INDEX idx_activities_lot_date (lot_id, date DESC)</td></tr>
          <tr><td class="col-k"></td><td class="col-n">deleted_at</td><td class="col-t">TIMESTAMPTZ</td><td>INDEX idx_activities_not_deleted (WHERE deleted_at IS NULL)</td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">deleted_by<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>REFERENCES users(id)</td></tr>
          <tr><td class="col-k"></td><td class="col-n">delete_reason</td><td class="col-t">TEXT</td><td>NULL Motivo de anulacion</td></tr>
        </table>
      </div>

      <!-- COLUMNA 4 -->
      <!-- public.consumer_feedback -->
      <div class="ssms-table" style="left: 2030px; top: 30px; width: 530px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>public.consumer_feedback</span>
          </div>
          <span class="ssms-schema-badge">POSTGRESQL 17</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th>Constraints / Indices</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td>PK DEFAULT uuid_generate_v4()</td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">lot_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>REFERENCES lots(id) ON DELETE CASCADE</td></tr>
          <tr><td class="col-k"></td><td class="col-n">qr_token</td><td class="col-t">UUID</td><td>NOT NULL INDEX idx_consumer_feedback_qr_token</td></tr>
          <tr><td class="col-k"></td><td class="col-n">message</td><td class="col-t">TEXT</td><td>NOT NULL Resena de consumidor</td></tr>
          <tr><td class="col-k"></td><td class="col-n">created_at</td><td class="col-t">TIMESTAMPTZ</td><td>DEFAULT CURRENT_TIMESTAMP</td></tr>
        </table>
      </div>

      <!-- public.evidences -->
      <div class="ssms-table" style="left: 2030px; top: 980px; width: 530px;">
        <div class="ssms-titlebar">
          <div class="ssms-titlebar-left">
            <div class="ssms-tbl-icon"><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div><div class="ssms-tbl-cell"></div></div>
            <span>public.evidences</span>
          </div>
          <span class="ssms-schema-badge">POSTGRESQL 17</span>
        </div>
        <table class="ssms-grid">
          <tr><th class="col-k"></th><th>Column Name</th><th>Data Type</th><th>Constraints / Indices</th></tr>
          <tr><td class="col-k">{GOLD_KEY_SVG}</td><td class="col-n pk">id</td><td class="col-t">UUID</td><td>PK DEFAULT uuid_generate_v4()</td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">activity_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>REFERENCES activities(id) RESTRICT</td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">lot_id<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>REFERENCES lots(id) ON DELETE CASCADE</td></tr>
          <tr><td class="col-k"></td><td class="col-n">remote_url</td><td class="col-t">TEXT</td><td>CONSTRAINT check_remote_url_clean</td></tr>
          <tr><td class="col-k"></td><td class="col-n">upload_status</td><td class="col-t">VARCHAR(16)</td><td>CHECK (upload_status IN ('PENDING','UPLOADED','FAILED'))</td></tr>
          <tr><td class="col-k"></td><td class="col-n">caption</td><td class="col-t">TEXT</td><td>NULL</td></tr>
          <tr><td class="col-k"></td><td class="col-n">captured_at</td><td class="col-t">TIMESTAMPTZ</td><td>NOT NULL Metadatos EXIF</td></tr>
          <tr><td class="col-k"></td><td class="col-n">uploaded_at</td><td class="col-t">TIMESTAMPTZ</td><td>INDEX idx_evidences_upload_status</td></tr>
          <tr><td class="col-k"></td><td class="col-n">audit_status</td><td class="col-t">VARCHAR(16)</td><td>CHECK (audit_status IN ('APROBADO','RECHAZADO'))</td></tr>
          <tr><td class="col-k">{BLUE_KEY_SVG}</td><td class="col-n">audited_by<span class="fk-tag">FK</span></td><td class="col-t">UUID</td><td>REFERENCES users(id)</td></tr>
          <tr><td class="col-k"></td><td class="col-n">audited_at</td><td class="col-t">TIMESTAMPTZ</td><td>INDEX idx_evidences_audit_status</td></tr>
        </table>
      </div>

      <!-- BARRA DE LEYENDA INFERIOR -->
      <div class="legend-bar">
        <span><b>Implementacion Fisica PostgreSQL 17:</b> Tipos nativos (UUID, TIMESTAMPTZ, JSONB) · Indices B-tree · [Tick] Clave Primaria (1) · [Flecha] Clave Foranea (N)</span>
        <span><b>Restricciones CHECK e Integridad:</b> RN-01 (Inmutabilidad QR) | RN-02 (Fecha no futura) | RN-03 (Materia seca &gt;= 21.5%) | RN-04 (Altitud 2000-3800) | RN-05 (Anulacion logica)</span>
      </div>

      <!-- SVG OVERLAY CONECTORES CON TICK Y FLECHA SSMS -->
      <svg class="svg-overlay" viewBox="0 0 2594 1910">
{SVG_DEFS}

        <!-- 1. users -> producers (1:N) -->
        <path d="M 630 115 L 700 115" fill="none" stroke="#5A6E82" stroke-width="2.5" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="665" y="105" font-size="13" font-weight="700" fill="#1F3A5F" text-anchor="middle">1:N</text>

        <!-- 2. producers -> parcels (1:N) -->
        <path d="M 1000 370 L 1000 430" fill="none" stroke="#5A6E82" stroke-width="2.5" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="1015" y="405" font-size="13" font-weight="700" fill="#1F3A5F">1:N</text>

        <!-- 3. parcels -> lots (1:N) -->
        <path d="M 1000 870 L 1000 980" fill="none" stroke="#5A6E82" stroke-width="2.5" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="1015" y="930" font-size="13" font-weight="700" fill="#1F3A5F">1:N</text>

        <!-- 4. lots -> activities (1:N) -->
        <path d="M 1300 1150 L 1360 1150" fill="none" stroke="#5A6E82" stroke-width="2.5" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="1330" y="1140" font-size="13" font-weight="700" fill="#1F3A5F" text-anchor="middle">1:N</text>

        <!-- 5. activities -> evidences (1:N) -->
        <path d="M 1970 1150 L 2030 1150" fill="none" stroke="#5A6E82" stroke-width="2.5" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="2000" y="1140" font-size="13" font-weight="700" fill="#1F3A5F" text-anchor="middle">1:N</text>

        <!-- 6. producers -> research_assessments (1:N) -->
        <path d="M 1300 115 L 1360 115" fill="none" stroke="#5A6E82" stroke-width="2.5" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="1330" y="105" font-size="13" font-weight="700" fill="#1F3A5F" text-anchor="middle">1:N</text>

        <!-- 7. users -> sessions (1:N) -->
        <path d="M 335 370 L 335 430" fill="none" stroke="#5A6E82" stroke-width="2.5" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="350" y="405" font-size="13" font-weight="700" fill="#1F3A5F">1:N</text>

        <!-- 8. users -> applied_actions (1:N) -->
        <path d="M 630 180 L 665 180 L 665 470 L 1360 470" fill="none" stroke="#5A6E82" stroke-width="2.2" stroke-dasharray="6,4" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="1000" y="462" font-size="12" font-weight="700" fill="#1F3A5F">1:N deduplica mutaciones</text>

        <!-- 9. users -> system_audit_logs (1:N) -->
        <path d="M 40 180 L 18 180 L 18 1200 L 40 1200" fill="none" stroke="#5A6E82" stroke-width="2.2" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="28" y="700" font-size="12" font-weight="700" fill="#1F3A5F" transform="rotate(-90 28 700)" text-anchor="middle">1:N auditoria</text>

        <!-- 10. lots -> consumer_feedback (1:N) -->
        <path d="M 1300 1220 L 1330 1220 L 1330 750 L 2000 750 L 2000 120 L 2030 120" fill="none" stroke="#5A6E82" stroke-width="2.2" stroke-dasharray="6,4" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="1660" y="742" font-size="12" font-weight="700" fill="#1F3A5F">1:N escaneo feedback</text>

        <!-- 11. lots -> evidences (1:N) -->
        <path d="M 1000 1540 L 1000 1620 L 2295 1620 L 2295 1370" fill="none" stroke="#1F6B43" stroke-width="2.2" stroke-dasharray="6,4" marker-start="url(#tick-start)" marker-end="url(#arrow-end)"/>
        <text x="1650" y="1612" font-size="12" font-weight="700" fill="#1F6B43">1:N trazabilidad lote-evidencia (RN-01)</text>
      </svg>
    </div>
  </div>
</body>
</html>
"""
    assert_clean_text(html)
    return html
