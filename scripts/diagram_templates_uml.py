"""
scripts/diagram_templates_uml.py
Plantillas HTML5, CSS3 y SVG vectorial para diagramas de ingenieria y UML de AGRONEX:
- Figura 01: Ciclo de vida de Extreme Programming (XP) en formato ultra-panoramico (1950x360 px, 5.45:1)
- Figura 02: Diagrama de casos de uso general UML con canales dedicados sin cruce de nodos
- Figura 03: Diagrama de componentes UML con CSS Grid y cajas redondeadas profesionales
- Figura 04: Arquitectura general por capas con CSS Grid y cajas redondeadas profesionales
- Figura 05: Diagrama de actividad UML del registro de labores de campo offline
- Figura 06: Diagrama de actividad UML del ciclo de sincronizacion con Savepoints y Snapshot
- Figura 07: Diagrama de secuencia UML de autenticacion JWT y carga de Snapshot particionado
- Figura 08: Diagrama de secuencia UML de sincronizacion transaccional con deduplicacion en applied_actions
- Figura 28: Diagrama de despliegue de infraestructura UML con nodos fisicos y logicos

Normas estrictas aplicadas:
- Cero emojis y cero em-dashes
- Paleta semantica: Azul Marino (#1F3A5F), Verde Botánico (#1F6B43), Azul Acero (#2E6CB5),
  Cosecha (#A25700), Purpura (#6B3FA0), Peligro (#B42318), Neutros (#232B25, #38433A)
- Tipografia sans-serif tecnica Segoe UI / Arial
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
# FIGURA 01: CICLO DE VIDA XP ULTRA-PANORAMICO (1950x360 px a 2x => 975x180 px)
# ============================================================================
def get_html_figura_01() -> str:
    html = f"""<!DOCTYPE html>
<html>
<head>
{COMMON_HEAD}
<style>
  body {{
    width: 975px;
    height: 180px;
    padding: 0;
    margin: 0;
    background: #FFFFFF;
  }}
  .card-container {{
    width: 975px;
    height: 180px;
    border: none;
    border-radius: 0;
    background: #FFFFFF;
    box-shadow: none;
    display: flex;
    flex-direction: column;
    padding: 5px 8px 3px 8px;
    position: relative;
  }}
  .header {{
    text-align: center;
    margin-bottom: 4px;
  }}
  .title {{
    font-size: 10.5px;
    font-weight: 700;
    color: #1F3A5F;
    letter-spacing: 0.3px;
    text-transform: uppercase;
  }}
  .subtitle {{
    font-size: 8px;
    font-style: italic;
    color: #38433A;
  }}
  .phases-row {{
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
    height: 136px;
    position: relative;
  }}
  .phase-box {{
    width: 172px;
    height: 132px;
    border-radius: 6px;
    border: 1.2px solid;
    padding: 3px 5px;
    display: flex;
    flex-direction: column;
    background: #FFFFFF;
    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
    z-index: 2;
  }}
  .phase-pill {{
    font-size: 9.5px;
    font-weight: 700;
    text-align: center;
    padding: 3.5px 6px;
    border-radius: 4px;
    color: #FFFFFF;
    margin-bottom: 3px;
    letter-spacing: 0.2px;
  }}
  .phase-content {{
    display: flex;
    flex-direction: column;
    gap: 1.5px;
  }}
  .bullet-item {{
    font-size: 8.5px;
    color: #232B25;
    line-height: 1.15;
    display: flex;
    align-items: center;
  }}
  .bullet-item.parenthesis {{
    font-size: 7.8px;
    color: #515E53;
    padding-left: 6px;
  }}
  .bullet-dot {{
    width: 3px;
    height: 3px;
    border-radius: 50%;
    margin-right: 3px;
    flex-shrink: 0;
  }}
  .arrow-sep {{
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 2;
  }}
  .footer-loop {{
    display: flex;
    align-items: center;
    justify-content: center;
    margin-top: 3px;
    gap: 8px;
    font-size: 8.5px;
    font-style: italic;
    font-weight: 600;
    color: #1F6B43;
  }}
</style>
</head>
<body>
  <div class="card-container">
    <div class="phases-row">
      <!-- FASE 1 -->
      <div class="phase-box" style="border-color: #1976D2; background: #F4F9FD;">
        <div class="phase-pill" style="background: #1976D2;">1. PLANIFICACION</div>
        <div class="phase-content">
          <div class="bullet-item"><span class="bullet-dot" style="background: #1976D2;"></span>Requerimientos funcionales</div>
          <div class="bullet-item parenthesis">(RF-001 a RF-016)</div>
          <div class="bullet-item"><span class="bullet-dot" style="background: #1976D2;"></span>Historias de usuario (HU-01 a 12)</div>
          <div class="bullet-item"><span class="bullet-dot" style="background: #1976D2;"></span>Reglas agronomicas (RN-01 a 05)</div>
          <div class="bullet-item"><span class="bullet-dot" style="background: #1976D2;"></span>Plan de 5 iteraciones (Sprints)</div>
        </div>
      </div>

      <div class="arrow-sep">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1F3A5F" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="9 18 15 12 9 6"></polyline>
        </svg>
      </div>

      <!-- FASE 2 -->
      <div class="phase-box" style="border-color: #2E7D32; background: #F3FAF4;">
        <div class="phase-pill" style="background: #2E7D32;">2. DISENO</div>
        <div class="phase-content">
          <div class="bullet-item"><span class="bullet-dot" style="background: #2E7D32;"></span>Diseno simple y desacoplado</div>
          <div class="bullet-item"><span class="bullet-dot" style="background: #2E7D32;"></span>Metafora: Cuaderno Digital</div>
          <div class="bullet-item"><span class="bullet-dot" style="background: #2E7D32;"></span>Arquitectura Dual-Backend</div>
          <div class="bullet-item"><span class="bullet-dot" style="background: #2E7D32;"></span>Patron Offline-First radical</div>
          <div class="bullet-item"><span class="bullet-dot" style="background: #2E7D32;"></span>Modelo relacional 3FN (PG 17)</div>
        </div>
      </div>

      <div class="arrow-sep">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1F3A5F" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="9 18 15 12 9 6"></polyline>
        </svg>
      </div>

      <!-- FASE 3 -->
      <div class="phase-box" style="border-color: #E65100; background: #FFF9F3;">
        <div class="phase-pill" style="background: #E65100;">3. CODIFICACION</div>
        <div class="phase-content">
          <div class="bullet-item"><span class="bullet-dot" style="background: #E65100;"></span>Estandares TypeScript y Zod</div>
          <div class="bullet-item"><span class="bullet-dot" style="background: #E65100;"></span>Programacion en parejas</div>
          <div class="bullet-item"><span class="bullet-dot" style="background: #E65100;"></span>Reductor applyOutbox (0 ms)</div>
          <div class="bullet-item"><span class="bullet-dot" style="background: #E65100;"></span>Integracion continua Git</div>
          <div class="bullet-item"><span class="bullet-dot" style="background: #E65100;"></span>Cero emojis y cero em-dashes</div>
        </div>
      </div>

      <div class="arrow-sep">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1F3A5F" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="9 18 15 12 9 6"></polyline>
        </svg>
      </div>

      <!-- FASE 4 -->
      <div class="phase-box" style="border-color: #7B1FA2; background: #FAF4FB;">
        <div class="phase-pill" style="background: #7B1FA2;">4. PRUEBAS</div>
        <div class="phase-content">
          <div class="bullet-item"><span class="bullet-dot" style="background: #7B1FA2;"></span>TDD: Pruebas unitarias primero</div>
          <div class="bullet-item"><span class="bullet-dot" style="background: #7B1FA2;"></span>Suite Bun Test (623 pruebas)</div>
          <div class="bullet-item"><span class="bullet-dot" style="background: #7B1FA2;"></span>Pruebas de API REST y sync</div>
          <div class="bullet-item"><span class="bullet-dot" style="background: #7B1FA2;"></span>Simulacion de red intermitente</div>
          <div class="bullet-item"><span class="bullet-dot" style="background: #7B1FA2;"></span>Aceptacion en campo (Andarapa)</div>
        </div>
      </div>

      <div class="arrow-sep">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1F3A5F" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="9 18 15 12 9 6"></polyline>
        </svg>
      </div>

      <!-- FASE 5 -->
      <div class="phase-box" style="border-color: #00796B; background: #F2FAF9;">
        <div class="phase-pill" style="background: #00796B;">5. DESPLIEGUE</div>
        <div class="phase-content">
          <div class="bullet-item"><span class="bullet-dot" style="background: #00796B;"></span>Lanzamiento iterativo</div>
          <div class="bullet-item"><span class="bullet-dot" style="background: #00796B;"></span>Contenedores Docker VPS</div>
          <div class="bullet-item"><span class="bullet-dot" style="background: #00796B;"></span>Proxy Traefik con SSL auto</div>
          <div class="bullet-item"><span class="bullet-dot" style="background: #00796B;"></span>Cloudflare Workers Edge</div>
          <div class="bullet-item"><span class="bullet-dot" style="background: #00796B;"></span>APK Android y Web SPA</div>
        </div>
      </div>
    </div>

    <!-- Retroalimentacion continua -->
    <div class="footer-loop">
      <svg width="14" height="10" viewBox="0 0 24 16" fill="none" stroke="#1F6B43" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M19 12H5M12 5l-7 7 7 7"/>
      </svg>
      <span>Retroalimentacion continua y validacion agronomica de productores en campo (Sprints iterativos de 2 semanas)</span>
      <svg width="14" height="10" viewBox="0 0 24 16" fill="none" stroke="#1F6B43" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M5 12h14M12 5l7 7-7 7"/>
      </svg>
    </div>
  </div>
</body>
</html>"""
    assert_clean_text(html)
    return html


# ============================================================================
# FIGURA 02: CASOS DE USO GENERAL UML (CANALES DEDICADOS SIN CRUCE DE NODOS)
# ============================================================================
def get_html_figura_02() -> str:
    html = f"""<!DOCTYPE html>
<html>
<head>
{COMMON_HEAD}
<style>
  body {{
    width: 975px;
    height: 960px;
    padding: 0;
    margin: 0;
    background: #FFFFFF;
  }}
  .card-container {{
    width: 975px;
    height: 960px;
    border: none;
    border-radius: 0;
    background: #FFFFFF;
    box-shadow: none;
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
  .diagram-area {{
    width: 935px;
    height: 935px;
    position: relative;
  }}
  .system-boundary {{
    position: absolute;
    left: 175px;
    top: 5px;
    width: 615px;
    height: 920px;
    border: 1.8px solid #2E6CB5;
    border-radius: 12px;
    background: #FCFDFD;
    box-shadow: inset 0 0 10px rgba(46, 108, 181, 0.03);
  }}
  .boundary-title {{
    position: absolute;
    top: -10px;
    left: 20px;
    background: #2E6CB5;
    color: #FFFFFF;
    font-size: 9.5px;
    font-weight: 700;
    padding: 2px 10px;
    border-radius: 4px;
    letter-spacing: 0.3px;
  }}
  .actor-card {{
    position: absolute;
    width: 155px;
    background: #FFFFFF;
    border-radius: 8px;
    border: 1.4px solid;
    padding: 8px 6px;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    box-shadow: 0 2px 6px rgba(0,0,0,0.06);
    z-index: 10;
  }}
  .actor-title {{
    font-size: 11px;
    font-weight: 700;
    margin-top: 5px;
  }}
  .actor-badge {{
    font-size: 8.5px;
    padding: 2px 6px;
    border-radius: 3px;
    color: #FFFFFF;
    margin-top: 3px;
    font-weight: 600;
  }}
  .actor-desc {{
    font-size: 7px;
    color: #515E53;
    margin-top: 2px;
    line-height: 1.15;
  }}
  .uc-pill {{
    position: absolute;
    border-radius: 20px;
    border: 1.3px solid;
    padding: 4px 10px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    background: #FFFFFF;
    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
    z-index: 8;
  }}
  .uc-code {{
    font-size: 8.8px;
    font-weight: 700;
    letter-spacing: 0.2px;
  }}
  .uc-name {{
    font-size: 9.8px;
    color: #232B25;
    line-height: 1.15;
  }}
  .svg-overlay {{
    position: absolute;
    top: 0;
    left: 0;
    width: 935px;
    height: 875px;
    pointer-events: none;
    z-index: 5;
  }}
</style>
</head>
<body>
  <div class="card-container">
    <div class="diagram-area">
      <div class="system-boundary">
        <div class="boundary-title">Sistema Multiplataforma AGRONEX</div>
      </div>

      <!-- ACTOR 1: PRODUCTOR -->
      <div class="actor-card" style="left: 10px; top: 120px; border-color: #1F6B43;">
        <svg width="34" height="42" viewBox="0 0 24 32" fill="none" stroke="#1F6B43" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="7" r="4.5"/>
          <line x1="12" y1="11.5" x2="12" y2="21"/>
          <line x1="4.5" y1="16" x2="19.5" y2="16"/>
          <line x1="12" y1="21" x2="6.5" y2="30"/>
          <line x1="12" y1="21" x2="17.5" y2="30"/>
        </svg>
        <div class="actor-title" style="color: #1F6B43;">Productor Agricola</div>
        <div class="actor-badge" style="background: #1F6B43;">Rol: productor</div>
        <div class="actor-desc">Cuaderno de campo y captura offline en Andarapa</div>
      </div>

      <!-- ACTOR 2: ADMINISTRADOR -->
      <div class="actor-card" style="left: 10px; top: 570px; border-color: #1F3A5F;">
        <svg width="34" height="42" viewBox="0 0 24 32" fill="none" stroke="#1F3A5F" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="7" r="4.5"/>
          <line x1="12" y1="11.5" x2="12" y2="21"/>
          <line x1="4.5" y1="16" x2="19.5" y2="16"/>
          <line x1="12" y1="21" x2="6.5" y2="30"/>
          <line x1="12" y1="21" x2="17.5" y2="30"/>
        </svg>
        <div class="actor-title" style="color: #1F3A5F;">Administrador</div>
        <div class="actor-badge" style="background: #1F3A5F;">Rol: admin</div>
        <div class="actor-desc">Gestion territorial, padron y auditoria cientifica</div>
      </div>

      <!-- ACTOR 3: CONSUMIDOR -->
      <div class="actor-card" style="left: 800px; top: 380px; border-color: #A25700;">
        <svg width="34" height="42" viewBox="0 0 24 32" fill="none" stroke="#A25700" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="7" r="4.5"/>
          <line x1="12" y1="11.5" x2="12" y2="21"/>
          <line x1="4.5" y1="16" x2="19.5" y2="16"/>
          <line x1="12" y1="21" x2="6.5" y2="30"/>
          <line x1="12" y1="21" x2="17.5" y2="30"/>
        </svg>
        <div class="actor-title" style="color: #A25700;">Consumidor / Publico</div>
        <div class="actor-badge" style="background: #A25700;">Rol: publico</div>
        <div class="actor-desc">Trazabilidad por QR y pasaporte digital del lote</div>
      </div>

      <!-- CASOS DE USO (16 CASOS) -->
      <!-- CU-01: Compartido superior -->
      <div class="uc-pill" style="left: 310px; top: 25px; width: 340px; height: 38px; border-color: #607D8B; background: #ECEFF1;">
        <div class="uc-code" style="color: #37474F;">CU-01</div>
        <div class="uc-name" style="font-weight: 600;">Iniciar sesion y autenticar credenciales seguras</div>
      </div>

      <!-- PRODUCTOR: COLUMNA IZQUIERDA -->
      <div class="uc-pill" style="left: 200px; top: 90px; width: 260px; height: 40px; border-color: #2E7D32; background: #E8F5E9;">
        <div class="uc-code" style="color: #1B5E20;">CU-02</div>
        <div class="uc-name">Consultar parcelas y lotes asignados (RN-04)</div>
      </div>

      <div class="uc-pill" style="left: 200px; top: 155px; width: 260px; height: 40px; border-color: #2E7D32; background: #E8F5E9;">
        <div class="uc-code" style="color: #1B5E20;">CU-03</div>
        <div class="uc-name">Registrar labor agronomica offline en campo</div>
      </div>

      <div class="uc-pill" style="left: 200px; top: 220px; width: 260px; height: 40px; border-color: #2E7D32; background: #E8F5E9;">
        <div class="uc-code" style="color: #1B5E20;">CU-05</div>
        <div class="uc-name">Capturar evidencias fotograficas de campo</div>
      </div>

      <div class="uc-pill" style="left: 200px; top: 285px; width: 260px; height: 40px; border-color: #2E7D32; background: #E8F5E9;">
        <div class="uc-code" style="color: #1B5E20;">CU-07</div>
        <div class="uc-name">Consultar historial de labores y estado del lote</div>
      </div>

      <!-- PRODUCTOR: COLUMNA DERECHA -->
      <div class="uc-pill" style="left: 505px; top: 155px; width: 260px; height: 40px; border-color: #2E7D32; background: #E8F5E9;">
        <div class="uc-code" style="color: #1B5E20;">CU-04</div>
        <div class="uc-name">Validar reglas agronomicas (RN-02 y RN-04)</div>
      </div>

      <div class="uc-pill" style="left: 505px; top: 220px; width: 260px; height: 40px; border-color: #2E7D32; background: #E8F5E9;">
        <div class="uc-code" style="color: #1B5E20;">CU-06</div>
        <div class="uc-name">Sincronizar cola outbox por lotes (POST /api/sync)</div>
      </div>

      <div class="uc-pill" style="left: 505px; top: 285px; width: 260px; height: 40px; border-color: #E65100; background: #FFF3E0;">
        <div class="uc-code" style="color: #BF360C;">CU-16</div>
        <div class="uc-name">Verificar materia seca de cosecha (RN-03 >= 21.5%)</div>
      </div>

      <!-- ADMINISTRADOR: COLUMNA IZQUIERDA -->
      <div class="uc-pill" style="left: 200px; top: 400px; width: 260px; height: 40px; border-color: #1565C0; background: #E3F2FD;">
        <div class="uc-code" style="color: #0D47A1;">CU-08</div>
        <div class="uc-name">Gestionar padron oficial de productores</div>
      </div>

      <div class="uc-pill" style="left: 200px; top: 465px; width: 260px; height: 40px; border-color: #1565C0; background: #E3F2FD;">
        <div class="uc-code" style="color: #0D47A1;">CU-10</div>
        <div class="uc-name">Asignar codigos de lote y tokens QR (RN-01)</div>
      </div>

      <div class="uc-pill" style="left: 200px; top: 530px; width: 260px; height: 40px; border-color: #1565C0; background: #E3F2FD;">
        <div class="uc-code" style="color: #0D47A1;">CU-12</div>
        <div class="uc-name">Monitorear indicadores y telemetria de campo</div>
      </div>

      <div class="uc-pill" style="left: 200px; top: 595px; width: 260px; height: 40px; border-color: #1565C0; background: #E3F2FD;">
        <div class="uc-code" style="color: #0D47A1;">CU-14</div>
        <div class="uc-name">Configurar entorno y modo mantenimiento</div>
      </div>

      <!-- ADMINISTRADOR: COLUMNA DERECHA -->
      <div class="uc-pill" style="left: 505px; top: 400px; width: 260px; height: 40px; border-color: #1565C0; background: #E3F2FD;">
        <div class="uc-code" style="color: #0D47A1;">CU-09</div>
        <div class="uc-name">Administrar catastro georreferenciado (GPS)</div>
      </div>

      <div class="uc-pill" style="left: 505px; top: 465px; width: 260px; height: 40px; border-color: #1565C0; background: #E3F2FD;">
        <div class="uc-code" style="color: #0D47A1;">CU-11</div>
        <div class="uc-name">Auditar labores y evidencias registradas</div>
      </div>

      <div class="uc-pill" style="left: 505px; top: 530px; width: 260px; height: 40px; border-color: #1565C0; background: #E3F2FD;">
        <div class="uc-code" style="color: #0D47A1;">CU-13</div>
        <div class="uc-name">Exportar matrices cientificas SPSS y XLSX</div>
      </div>

      <!-- CONSUMIDOR: INFERIOR -->
      <div class="uc-pill" style="left: 505px; top: 595px; width: 260px; height: 40px; border-color: #E65100; background: #FFF3E0;">
        <div class="uc-code" style="color: #BF360C;">CU-15</div>
        <div class="uc-name">Escanear QR y consultar trazabilidad publica</div>
      </div>

      <!-- CONEXIONES Y CANALES VECTORIALES SVG -->
      <svg class="svg-overlay" viewBox="0 0 935 875">
        <defs>
          <marker id="arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#2E7D32"/>
          </marker>
          <marker id="arrow-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#1565C0"/>
          </marker>
          <marker id="arrow-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#E65100"/>
          </marker>
        </defs>

        <!-- CANAL PRODUCTOR A CU-01 (Vertical por canal x=185) -->
        <path d="M 165 130 L 185 130 L 185 45 L 310 45" fill="none" stroke="#607D8B" stroke-width="1.2"/>

        <!-- CONEXIONES PRODUCTOR A COLUMNA IZQUIERDA -->
        <line x1="165" y1="140" x2="200" y2="110" stroke="#2E7D32" stroke-width="1.3"/>
        <line x1="165" y1="155" x2="200" y2="175" stroke="#2E7D32" stroke-width="1.3"/>
        <line x1="165" y1="170" x2="200" y2="240" stroke="#2E7D32" stroke-width="1.3"/>
        <line x1="165" y1="185" x2="200" y2="305" stroke="#2E7D32" stroke-width="1.3"/>

        <!-- PRODUCTOR A CU-06 (Ruta por canal horizontal limpio entre filas 4 y 5) -->
        <path d="M 165 195 L 185 195 L 185 270 L 485 270 L 485 240 L 505 240" fill="none" stroke="#2E7D32" stroke-width="1.2" stroke-dasharray="3,3"/>

        <!-- RELACIONES INCLUDE / EXTEND PRODUCTOR -->
        <!-- CU-03 include CU-04 -->
        <line x1="460" y1="175" x2="505" y2="175" stroke="#2E7D32" stroke-width="1.3" stroke-dasharray="4,3" marker-end="url(#arrow-green)"/>
        <text x="482" y="170" font-size="6.5" font-style="italic" fill="#2E7D32" text-anchor="middle" font-weight="600">&lt;&lt;include&gt;&gt;</text>

        <!-- CU-05 extend CU-03 -->
        <line x1="330" y1="220" x2="330" y2="195" stroke="#2E7D32" stroke-width="1.3" stroke-dasharray="4,3" marker-end="url(#arrow-green)"/>
        <text x="348" y="210" font-size="6.5" font-style="italic" fill="#2E7D32" text-anchor="start" font-weight="600">&lt;&lt;extend&gt;&gt;</text>

        <!-- CANAL ADMINISTRADOR A CU-01 (Canal vertical izquierdo en x=180) -->
        <path d="M 165 600 L 180 600 L 180 45 L 310 45" fill="none" stroke="#607D8B" stroke-width="1.2"/>

        <!-- CONEXIONES ADMINISTRADOR A COLUMNA IZQUIERDA -->
        <line x1="165" y1="610" x2="200" y2="420" stroke="#1565C0" stroke-width="1.3"/>
        <line x1="165" y1="620" x2="200" y2="485" stroke="#1565C0" stroke-width="1.3"/>
        <line x1="165" y1="630" x2="200" y2="550" stroke="#1565C0" stroke-width="1.3"/>
        <line x1="165" y1="640" x2="200" y2="615" stroke="#1565C0" stroke-width="1.3"/>

        <!-- CONEXIONES ADMINISTRADOR A COLUMNA DERECHA (Canales dedicados entre filas) -->
        <!-- Admin -> CU-09 (Canal por encima de CU-08 en y=375) -->
        <path d="M 165 590 L 185 590 L 185 375 L 490 375 L 490 410 L 505 410" fill="none" stroke="#1565C0" stroke-width="1.2"/>

        <!-- Admin -> CU-11 (Canal entre fila 7 y 8 en y=445) -->
        <path d="M 165 650 L 190 650 L 190 445 L 490 445 L 490 475 L 505 475" fill="none" stroke="#1565C0" stroke-width="1.2"/>

        <!-- Admin -> CU-13 (Canal entre fila 8 y 9 en y=510) -->
        <path d="M 165 660 L 190 660 L 190 510 L 490 510 L 490 540 L 505 540" fill="none" stroke="#1565C0" stroke-width="1.2"/>

        <!-- CONEXIONES CONSUMIDOR -->
        <!-- Consumidor -> CU-15 -->
        <line x1="800" y1="440" x2="765" y2="610" stroke="#E65100" stroke-width="1.3"/>

        <!-- CU-15 include CU-16 (Canal vertical derecho en x=780) -->
        <path d="M 765 600 L 780 600 L 780 305 L 765 305" fill="none" stroke="#E65100" stroke-width="1.3" stroke-dasharray="4,3" marker-end="url(#arrow-amber)"/>
        <text x="788" y="450" font-size="6.5" font-style="italic" fill="#E65100" text-anchor="start" font-weight="600">&lt;&lt;include&gt;&gt;</text>
      </svg>
    </div>
  </div>
</body>
</html>"""
    assert_clean_text(html)
    return html


# ============================================================================
# FIGURA 03: COMPONENTES UML (CSS GRID Y CAJAS REDONDEADAS)
# ============================================================================
def get_html_figura_03() -> str:
    html = f"""<!DOCTYPE html>
<html>
<head>
{COMMON_HEAD}
<style>
  body {{
    width: 975px;
    height: 720px;
    padding: 0;
    margin: 0;
    background: #FFFFFF;
  }}
  .card-container {{
    width: 975px;
    height: 720px;
    border: none;
    border-radius: 0;
    background: #FFFFFF;
    box-shadow: none;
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
  .grid-layout {{
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-template-rows: 1fr 1fr;
    gap: 16px;
    width: 935px;
    height: 635px;
    position: relative;
  }}
  .subsystem-card {{
    border-radius: 10px;
    border: 1.5px solid;
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    box-shadow: 0 2px 6px rgba(0,0,0,0.04);
    position: relative;
  }}
  .subsystem-title {{
    font-size: 12.5px;
    font-weight: 700;
    margin-bottom: 8px;
    display: flex;
    align-items: center;
    gap: 6px;
  }}
  .comp-list {{
    display: flex;
    flex-direction: column;
    gap: 6px;
    flex: 1;
  }}
  .comp-box {{
    border-radius: 6px;
    border: 1.1px solid;
    background: #FFFFFF;
    padding: 5px 8px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    box-shadow: 0 1px 3px rgba(0,0,0,0.03);
  }}
  .comp-info {{
    display: flex;
    flex-direction: column;
  }}
  .comp-stereotype {{
    font-size: 6.8px;
    color: #546E7A;
    font-weight: 600;
  }}
  .comp-name {{
    font-size: 10px;
    font-weight: 700;
    color: #232B25;
  }}
  .comp-desc {{
    font-size: 7px;
    color: #515E53;
  }}
  .comp-icon {{
    width: 18px;
    height: 14px;
    border: 1px solid;
    position: relative;
    border-radius: 2px;
    background: #FFFFFF;
    flex-shrink: 0;
  }}
  .comp-tab {{
    position: absolute;
    left: -4px;
    width: 5px;
    height: 3px;
    border: 1px solid;
    background: #FFFFFF;
  }}
  .connector-badge {{
    position: absolute;
    padding: 3px 8px;
    background: #FFFFFF;
    border: 1.2px solid;
    border-radius: 4px;
    font-size: 7.2px;
    font-weight: 700;
    box-shadow: 0 2px 4px rgba(0,0,0,0.08);
    z-index: 20;
    text-align: center;
  }}
</style>
</head>
<body>
  <div class="card-container">
    <div class="grid-layout">
      <!-- 1. SUBSISTEMA FRONTEND (TOP-LEFT) -->
      <div class="subsystem-card" style="border-color: #2E6CB5; background: #F4F8FB;">
        <div class="subsystem-title" style="color: #1F3A5F;">
          <span>&laquo;dispositivo&raquo; Aplicacion Multiplataforma (Expo SDK 54 / React Native)</span>
        </div>
        <div class="comp-list">
          <div class="comp-box" style="border-color: #90CAF9;">
            <div class="comp-info">
              <span class="comp-stereotype">&laquo;component&raquo;</span>
              <span class="comp-name">UI Primitives (Andean Botanical Precision)</span>
              <span class="comp-desc">Diseño accesible, contraste solar, 0 emojis, 0 em-dashes</span>
            </div>
            <div class="comp-icon" style="border-color: #2E6CB5;">
              <div class="comp-tab" style="top: 2px; border-color: #2E6CB5;"></div>
              <div class="comp-tab" style="bottom: 2px; border-color: #2E6CB5;"></div>
            </div>
          </div>

          <div class="comp-box" style="border-color: #A5D6A7;">
            <div class="comp-info">
              <span class="comp-stereotype">&laquo;component&raquo;</span>
              <span class="comp-name">Reductor Optimista (applyOutbox 0 ms)</span>
              <span class="comp-desc">Funcion pura con mutaciones locales instantaneas</span>
            </div>
            <div class="comp-icon" style="border-color: #2E7D32;">
              <div class="comp-tab" style="top: 2px; border-color: #2E7D32;"></div>
              <div class="comp-tab" style="bottom: 2px; border-color: #2E7D32;"></div>
            </div>
          </div>

          <div class="comp-box" style="border-color: #FFCC80;">
            <div class="comp-info">
              <span class="comp-stereotype">&laquo;component&raquo;</span>
              <span class="comp-name">Motor de Cola Local (Outbox Engine)</span>
              <span class="comp-desc">Array outbox[] de ClientAction con UUID v4</span>
            </div>
            <div class="comp-icon" style="border-color: #E65100;">
              <div class="comp-tab" style="top: 2px; border-color: #E65100;"></div>
              <div class="comp-tab" style="bottom: 2px; border-color: #E65100;"></div>
            </div>
          </div>

          <div class="comp-box" style="border-color: #CFD8DC;">
            <div class="comp-info">
              <span class="comp-stereotype">&laquo;component&raquo;</span>
              <span class="comp-name">Persistencia AsyncStorage (agro_snap_v1_{{dni}})</span>
              <span class="comp-desc">Almacenamiento offline seguro particionado por DNI</span>
            </div>
            <div class="comp-icon" style="border-color: #607D8B;">
              <div class="comp-tab" style="top: 2px; border-color: #607D8B;"></div>
              <div class="comp-tab" style="bottom: 2px; border-color: #607D8B;"></div>
            </div>
          </div>

          <div class="comp-box" style="border-color: #CE93D8;">
            <div class="comp-info">
              <span class="comp-stereotype">&laquo;component&raquo;</span>
              <span class="comp-name">Gestor de Estado (TanStack Query Cache)</span>
              <span class="comp-desc">Cache invalidation reactiva y reconexion automatica</span>
            </div>
            <div class="comp-icon" style="border-color: #7B1FA2;">
              <div class="comp-tab" style="top: 2px; border-color: #7B1FA2;"></div>
              <div class="comp-tab" style="bottom: 2px; border-color: #7B1FA2;"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- 2. SUBSISTEMA BACKEND VPS (TOP-RIGHT) -->
      <div class="subsystem-card" style="border-color: #1F6B43; background: #F3F9F5;">
        <div class="subsystem-title" style="color: #0C3B24;">
          <span>&laquo;servidor&raquo; Backend VPS Principal (Bun v1.2+ / Hono v4)</span>
        </div>
        <div class="comp-list">
          <div class="comp-box" style="border-color: #A5D6A7;">
            <div class="comp-info">
              <span class="comp-stereotype">&laquo;component&raquo;</span>
              <span class="comp-name">Hono Router y Middlewares (JWT / RBAC / Zod)</span>
              <span class="comp-desc">Autenticacion simetrica, roles y esquemas en TypeScript</span>
            </div>
            <div class="comp-icon" style="border-color: #2E7D32;">
              <div class="comp-tab" style="top: 2px; border-color: #2E7D32;"></div>
              <div class="comp-tab" style="bottom: 2px; border-color: #2E7D32;"></div>
            </div>
          </div>

          <div class="comp-box" style="border-color: #FFCC80;">
            <div class="comp-info">
              <span class="comp-stereotype">&laquo;component&raquo;</span>
              <span class="comp-name">Transactor de Sincronizacion (POST /api/sync)</span>
              <span class="comp-desc">Procesamiento por lotes atómico con savepoints</span>
            </div>
            <div class="comp-icon" style="border-color: #E65100;">
              <div class="comp-tab" style="top: 2px; border-color: #E65100;"></div>
              <div class="comp-tab" style="bottom: 2px; border-color: #E65100;"></div>
            </div>
          </div>

          <div class="comp-box" style="border-color: #90CAF9;">
            <div class="comp-info">
              <span class="comp-stereotype">&laquo;component&raquo;</span>
              <span class="comp-name">Motor de Deduplicacion (applied_actions)</span>
              <span class="comp-desc">Filtro de idempotencia estricto para evitar duplicados</span>
            </div>
            <div class="comp-icon" style="border-color: #1565C0;">
              <div class="comp-tab" style="top: 2px; border-color: #1565C0;"></div>
              <div class="comp-tab" style="bottom: 2px; border-color: #1565C0;"></div>
            </div>
          </div>

          <div class="comp-box" style="border-color: #CE93D8;">
            <div class="comp-info">
              <span class="comp-stereotype">&laquo;component&raquo;</span>
              <span class="comp-name">Acceso a Datos Nativo (withTx Pool pg)</span>
              <span class="comp-desc">Pool de alto rendimiento sin sobrecarga de ORM</span>
            </div>
            <div class="comp-icon" style="border-color: #7B1FA2;">
              <div class="comp-tab" style="top: 2px; border-color: #7B1FA2;"></div>
              <div class="comp-tab" style="bottom: 2px; border-color: #7B1FA2;"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- 3. SUBSISTEMA SERVERLESS EDGE (BOTTOM-LEFT) -->
      <div class="subsystem-card" style="border-color: #A25700; background: #FFFBF2;">
        <div class="subsystem-title" style="color: #7C2D12;">
          <span>&laquo;edge&raquo; Servidor Serverless Edge (Cloudflare)</span>
        </div>
        <div class="comp-list">
          <div class="comp-box" style="border-color: #FFCC80;">
            <div class="comp-info">
              <span class="comp-stereotype">&laquo;component&raquo;</span>
              <span class="comp-name">AgronexStore (Durable Object Actor)</span>
              <span class="comp-desc">Coordinador de estado distribuido y persistencia ultra-rapida</span>
            </div>
            <div class="comp-icon" style="border-color: #E65100;">
              <div class="comp-tab" style="top: 2px; border-color: #E65100;"></div>
              <div class="comp-tab" style="bottom: 2px; border-color: #E65100;"></div>
            </div>
          </div>

          <div class="comp-box" style="border-color: #80CBC4;">
            <div class="comp-info">
              <span class="comp-stereotype">&laquo;component&raquo;</span>
              <span class="comp-name">Coordinador de Presencia y Micro-Sync</span>
              <span class="comp-desc">Deteccion de productores activos en campo via WebSockets</span>
            </div>
            <div class="comp-icon" style="border-color: #00796B;">
              <div class="comp-tab" style="top: 2px; border-color: #00796B;"></div>
              <div class="comp-tab" style="bottom: 2px; border-color: #00796B;"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- 4. SUBSISTEMA BASE DE DATOS RELACIONAL (BOTTOM-RIGHT) -->
      <div class="subsystem-card" style="border-color: #6B3FA0; background: #FBF5FC;">
        <div class="subsystem-title" style="color: #4A148C;">
          <span>&laquo;infraestructura&raquo; Base de Datos Relacional</span>
        </div>
        <div class="comp-list">
          <div class="comp-box" style="border-color: #CE93D8; background: #FFFFFF;">
            <div class="comp-info">
              <span class="comp-stereotype">&laquo;database&raquo;</span>
              <span class="comp-name">PostgreSQL 17 (11 tablas 3FN, JSONB)</span>
              <span class="comp-desc">Motor relacional ACID con extensiones UUID e indices B-Tree</span>
            </div>
            <div class="comp-icon" style="border-color: #7B1FA2;">
              <div class="comp-tab" style="top: 2px; border-color: #7B1FA2;"></div>
              <div class="comp-tab" style="bottom: 2px; border-color: #7B1FA2;"></div>
            </div>
          </div>
          <div style="font-size: 7.2px; color: #232B25; padding: 4px 6px; line-height: 1.35; background: #F3E5F5; border-radius: 6px;">
            <div>- Integridad referencial con CHECK constraints (RN-03 materia seca, RN-04 altitud)</div>
            <div>- Tabla applied_actions para deduplicacion transaccional e idempotencia</div>
            <div>- Indices B-Tree parciales para consultas analiticas de alta velocidad</div>
          </div>
        </div>
      </div>

      <!-- CONECTOR HORIZONTAL ENTRE FRONTEND Y BACKEND -->
      <div class="connector-badge" style="left: 410px; top: 120px; border-color: #1F3A5F; color: #1F3A5F;">
        <div>HTTPS / TLS 1.3</div>
        <div style="font-size: 6.5px; color: #515E53;">(POST /api/sync)</div>
      </div>

      <!-- CONECTOR VERTICAL ENTRE FRONTEND Y EDGE -->
      <div class="connector-badge" style="left: 175px; top: 295px; border-color: #A25700; color: #A25700;">
        <div>WSS Seguro</div>
        <div style="font-size: 6.5px; color: #515E53;">(Presencia)</div>
      </div>

      <!-- CONECTOR VERTICAL ENTRE BACKEND Y POSTGRESQL -->
      <div class="connector-badge" style="left: 650px; top: 295px; border-color: #6B3FA0; color: #6B3FA0;">
        <div>TCP 5432 withTx</div>
        <div style="font-size: 6.5px; color: #515E53;">(Pool pg nativo)</div>
      </div>
    </div>
  </div>
</body>
</html>"""
    assert_clean_text(html)
    return html


# ============================================================================
# FIGURA 04: ARQUITECTURA GENERAL POR CAPAS (CSS GRID Y CAJAS REDONDEADAS)
# ============================================================================
def get_html_figura_04() -> str:
    html = f"""<!DOCTYPE html>
<html>
<head>
{COMMON_HEAD}
<style>
  body {{
    width: 975px;
    height: 750px;
    padding: 0;
    margin: 0;
    background: #FFFFFF;
  }}
  .card-container {{
    width: 975px;
    height: 750px;
    border: none;
    border-radius: 0;
    background: #FFFFFF;
    box-shadow: none;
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
  .layers-stack {{
    display: flex;
    flex-direction: column;
    gap: 12px;
    width: 935px;
    height: 665px;
    position: relative;
  }}
  .layer-card {{
    border-radius: 8px;
    border: 1.3px solid;
    padding: 7px 10px;
    display: flex;
    flex-direction: column;
    box-shadow: 0 1px 4px rgba(0,0,0,0.04);
    position: relative;
    flex: 1;
  }}
  .layer-header {{
    font-size: 12px;
    font-weight: 700;
    margin-bottom: 6px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }}
  .sub-grid {{
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 10px;
    margin-bottom: 5px;
  }}
  .sub-card {{
    background: #FFFFFF;
    border-radius: 6px;
    border: 1.1px solid;
    padding: 6px 8px;
    display: flex;
    flex-direction: column;
    box-shadow: 0 1px 2px rgba(0,0,0,0.03);
  }}
  .sub-title {{
    font-size: 8.2px;
    font-weight: 700;
    margin-bottom: 2px;
  }}
  .sub-desc {{
    font-size: 8.5px;
    color: #232B25;
    line-height: 1.2;
  }}
  .layer-note {{
    font-size: 9px;
    font-style: italic;
    font-weight: 600;
  }}
  .flow-indicator {{
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 15px;
    padding: 1px 0;
  }}
  .flow-badge {{
    background: #FFFFFF;
    border: 1px solid #1F3A5F;
    border-radius: 4px;
    font-size: 6.8px;
    font-weight: 700;
    color: #1F3A5F;
    padding: 1px 8px;
    box-shadow: 0 1px 2px rgba(0,0,0,0.06);
  }}
</style>
</head>
<body>
  <div class="card-container">
    <div class="layers-stack">
      <!-- CAPA 1: PRESENTACION -->
      <div class="layer-card" style="border-color: #1976D2; background: #F4F9FD;">
        <div class="layer-header" style="color: #0D47A1;">
          <span>CAPA 1: PRESENTACION (FRONTEND MULTIPLATAFORMA - EXPO SDK 54)</span>
          <span style="font-size: 7.5px; font-weight: 600;">React Native 0.81.5 / Expo Router v6</span>
        </div>
        <div class="sub-grid">
          <div class="sub-card" style="border-color: #90CAF9;">
            <div class="sub-title" style="color: #0D47A1;">Cliente Movil Android</div>
            <div class="sub-desc">Android APK optimizado para campo, cuaderno digital agronomico y captura offline sin senal de red.</div>
          </div>
          <div class="sub-card" style="border-color: #90CAF9;">
            <div class="sub-title" style="color: #0D47A1;">Cliente Web Escritorio</div>
            <div class="sub-desc">Expo Router SPA para gestion central, administracion de padron territorial e investigacion cientifica.</div>
          </div>
          <div class="sub-card" style="border-color: #FFB74D;">
            <div class="sub-title" style="color: #E65100;">Portal Publico de Trazabilidad</div>
            <div class="sub-desc">Ruta publica /trace/[token] para escaneo QR de lotes, pasaporte digital y recepcion de feedback.</div>
          </div>
        </div>
        <div class="layer-note" style="color: #1565C0;">
          Andean Botanical Precision UI: Tokens semanticos, contraste solar andino y cumplimiento estricto de cero emojis y cero em-dashes.
        </div>
      </div>

      <!-- INTERFAZ 1 <-> 2 -->
      <div class="flow-indicator">
        <span class="flow-badge">Invocacion pura en memoria (0 ms de latencia visual) / Despacho de mutaciones optimistas</span>
      </div>

      <!-- CAPA 2: DOMINIO Y OFFLINE-FIRST -->
      <div class="layer-card" style="border-color: #2E7D32; background: #F3FAF4;">
        <div class="layer-header" style="color: #1B5E20;">
          <span>CAPA 2: DOMINIO Y OFFLINE-FIRST RADICAL (CLIENT-SIDE)</span>
          <span style="font-size: 7.5px; font-weight: 600;">Motor Funcional Snapshot + Outbox</span>
        </div>
        <div class="sub-grid">
          <div class="sub-card" style="border-color: #A5D6A7;">
            <div class="sub-title" style="color: #1B5E20;">Snapshot Canonico</div>
            <div class="sub-desc">cachedSnapshot en memoria ram particionado por DNI (clave local agro_snap_v1_{{dni}}).</div>
          </div>
          <div class="sub-card" style="border-color: #FFB74D;">
            <div class="sub-title" style="color: #E65100;">Cola Outbox Local</div>
            <div class="sub-desc">Array outbox[] de ClientAction con UUID v4 y sellos de tiempo para mutaciones pendientes.</div>
          </div>
          <div class="sub-card" style="border-color: #A5D6A7;">
            <div class="sub-title" style="color: #1B5E20;">Reductor applyOutbox</div>
            <div class="sub-desc">Funcion pura con proyeccion optimista que garantiza respuesta de 0 ms en cuaderno de campo.</div>
          </div>
        </div>
        <div class="layer-note" style="color: #2E7D32;">
          Reglas agronomicas de Andarapa: RN-01 (QR inmutable), RN-02 (fecha no futura), RN-03 (materia seca), RN-04 (altitud 2000-3800).
        </div>
      </div>

      <!-- INTERFAZ 2 <-> 3 -->
      <div class="flow-indicator">
        <span class="flow-badge">Canal Unico de Sincronizacion HTTPS POST /api/sync (Lote ClientAction[]) / Token Bearer JWT</span>
      </div>

      <!-- CAPA 3: SERVICIOS DUAL-BACKEND -->
      <div class="layer-card" style="border-color: #E65100; background: #FFF9F3;">
        <div class="layer-header" style="color: #BF360C;">
          <span>CAPA 3: SERVICIOS E INTEGRACION DUAL-BACKEND</span>
          <span style="font-size: 7.5px; font-weight: 600;">Bun v1.2+ / Hono v4 + Cloudflare Edge DO</span>
        </div>
        <div class="sub-grid">
          <div class="sub-card" style="border-color: #FFB74D;">
            <div class="sub-title" style="color: #E65100;">Backend VPS (Bun / Hono)</div>
            <div class="sub-desc">API REST unificada, canal POST /api/sync y transacciones atomicas en pool con helper withTx.</div>
          </div>
          <div class="sub-card" style="border-color: #90CAF9;">
            <div class="sub-title" style="color: #0D47A1;">Seguridad y Middlewares</div>
            <div class="sub-desc">Validacion simetrica JWT, RBAC estricto (productor/admin/publico) y contratos Zod unificados.</div>
          </div>
          <div class="sub-card" style="border-color: #80CBC4;">
            <div class="sub-title" style="color: #004D40;">Edge Serverless (Cloudflare)</div>
            <div class="sub-desc">Workers + Durable Objects (actor AgronexStore) para telemetria y presencia activa en campo.</div>
          </div>
        </div>
        <div class="layer-note" style="color: #E65100;">
          Aislamiento transaccional con Savepoints: SAVEPOINT action_sp_{{i}} y rollback selectivo sin abortar el lote.
        </div>
      </div>

      <!-- INTERFAZ 3 <-> 4 -->
      <div class="flow-indicator">
        <span class="flow-badge">Conexiones nativas TCP pg con withTx / Persistencia SQL transaccional ACID</span>
      </div>

      <!-- CAPA 4: PERSISTENCIA SQL -->
      <div class="layer-card" style="border-color: #7B1FA2; background: #FAF4FB;">
        <div class="layer-header" style="color: #4A148C;">
          <span>CAPA 4: PERSISTENCIA E INFRAESTRUCTURA DE DATOS</span>
          <span style="font-size: 7.5px; font-weight: 600;">PostgreSQL 17 Relacional + AsyncStorage</span>
        </div>
        <div class="sub-grid">
          <div class="sub-card" style="border-color: #CE93D8;">
            <div class="sub-title" style="color: #4A148C;">PostgreSQL 17 (VPS)</div>
            <div class="sub-desc">11 tablas relacionales normalizadas en 3FN, columnas JSONB e indices B-Tree optimizados.</div>
          </div>
          <div class="sub-card" style="border-color: #A5D6A7;">
            <div class="sub-title" style="color: #1B5E20;">Deduplicacion Idempotente</div>
            <div class="sub-desc">Tabla applied_actions para verificacion de unicidad y respuesta idempotente ante reintentos.</div>
          </div>
          <div class="sub-card" style="border-color: #CFD8DC;">
            <div class="sub-title" style="color: #37474F;">Almacenamiento Local</div>
            <div class="sub-desc">AsyncStorage particionado seguro en dispositivo movil para respaldo permanente del Snapshot.</div>
          </div>
        </div>
        <div class="layer-note" style="color: #7B1FA2;">
          Persistencia fisica garantizada con volumenes Docker NVMe, copias de seguridad y constraints de dominio SQL.
        </div>
      </div>
    </div>
  </div>
</body>
</html>"""
    assert_clean_text(html)
    return html


# ============================================================================
# FIGURA 05: ACTIVIDAD REGISTRO DE LABORES OFFLINE
# ============================================================================
def get_html_figura_05() -> str:
    html = f"""<!DOCTYPE html>
<html>
<head>
{COMMON_HEAD}
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  body {{
    width: 1950px;
    height: 1600px;
    background: #FFFFFF;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  }}
  .canvas {{
    width: 1950px;
    height: 1600px;
    background: #FFFFFF;
    padding: 24px;
    display: flex;
    flex-direction: column;
  }}
  .lanes-container {{
    width: 1902px;
    height: 1552px;
    display: flex;
    border: 2px solid #CBD5E1;
    border-radius: 12px;
    position: relative;
    background: #FFFFFF;
  }}
  .lane {{
    height: 100%;
    position: relative;
    border-right: 2px dashed #CBD5E1;
  }}
  .lane:last-child {{
    border-right: none;
  }}
  .lane-header {{
    height: 56px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 23px;
    font-weight: 800;
    letter-spacing: 0.4px;
    border-bottom: 2px solid #CBD5E1;
  }}
  .lane-prod {{ width: 630px; }}
  .lane-prod .lane-header {{ background: #F0FDF4; color: #166534; }}
  .lane-app {{ width: 660px; }}
  .lane-app .lane-header {{ background: #F0F9FF; color: #075985; }}
  .lane-storage {{ width: 612px; }}
  .lane-storage .lane-header {{ background: #FAF5FF; color: #6B21A8; }}

  .act-card {{
    position: absolute;
    border-radius: 10px;
    border: 2.2px solid;
    padding: 12px 18px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    z-index: 10;
    box-shadow: 0 3px 8px rgba(0,0,0,0.06);
    background: #FFFFFF;
  }}
  .act-title {{
    font-size: 21px;
    font-weight: 800;
    line-height: 1.25;
  }}
  .act-sub {{
    font-size: 15px;
    font-weight: 500;
    color: #475569;
    margin-top: 4px;
    line-height: 1.2;
  }}
  .card-prod {{
    border-color: #22C55E;
  }}
  .card-prod .act-title {{ color: #15803D; }}
  .card-app {{
    border-color: #0284C7;
  }}
  .card-app .act-title {{ color: #0369A1; }}
  .card-storage {{
    border-color: #A855F7;
  }}
  .card-storage .act-title {{ color: #7E22CE; }}

  .decision-node {{
    position: absolute;
    width: 140px;
    height: 140px;
    background: #FEF3C7;
    border: 2.5px solid #D97706;
    transform: rotate(45deg);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 10;
    box-shadow: 0 4px 10px rgba(217, 119, 6, 0.15);
  }}
  .decision-inner {{
    transform: rotate(-45deg);
    text-align: center;
    font-size: 16px;
    font-weight: 800;
    color: #92400E;
    line-height: 1.25;
    width: 120px;
  }}

  .node-start {{
    position: absolute;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: #1E293B;
    z-index: 10;
  }}
  .node-end {{
    position: absolute;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    border: 3.5px solid #1E293B;
    background: #FFFFFF;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 10;
  }}
  .node-end-inner {{
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: #1E293B;
  }}
  .svg-lines {{
    position: absolute;
    top: 0;
    left: 0;
    width: 1902px;
    height: 1552px;
    z-index: 5;
    pointer-events: none;
  }}
</style>
</head>
<body>
  <div class="canvas">
    <div class="lanes-container">
      <div class="lane lane-prod">
        <div class="lane-header">Productor Agricola (Campo Andarapa)</div>
      </div>
      <div class="lane lane-app">
        <div class="lane-header">Aplicacion Movil (Expo SDK 54 / React Native)</div>
      </div>
      <div class="lane lane-storage">
        <div class="lane-header">Almacenamiento Local (AsyncStorage Offline)</div>
      </div>

      <!-- NODO INICIO -->
      <div class="node-start" style="left: 297px; top: 75px;"></div>

      <!-- PASO 1 (Productor) -->
      <div class="act-card card-prod" style="left: 90px; top: 135px; width: 450px; height: 80px;">
        <span class="act-title">1. Seleccionar parcela y lote</span>
        <span class="act-sub">Lote georreferenciado (LOTE-AND-001) - 2,850 m s.n.m. (RN-04)</span>
      </div>

      <!-- PASO 2 (App) -->
      <div class="act-card card-app" style="left: 710px; top: 135px; width: 500px; height: 80px;">
        <span class="act-title">2. Cargar ficha tecnica y protocolo</span>
        <span class="act-sub">Recuperar snapshot local: 7 labores habilitadas para palto Hass</span>
      </div>

      <!-- PASO 3 (Productor) -->
      <div class="act-card card-prod" style="left: 90px; top: 255px; width: 450px; height: 80px;">
        <span class="act-title">3. Elegir labor y registrar parametros</span>
        <span class="act-sub">Fecha de ejecucion, cantidad cosechada, dosis de riego/abono</span>
      </div>

      <!-- ROMBO: ES COSECHA? (App) -->
      <div class="decision-node" style="left: 890px; top: 225px;">
        <div class="decision-inner">Es labor COSECHA?</div>
      </div>

      <!-- RAMA SI COSECHA: MATERIA SECA (Productor) -->
      <div class="act-card card-prod" style="left: 90px; top: 405px; width: 450px; height: 80px; border-color: #D97706; background: #FFFBEB;">
        <span class="act-title" style="color: #B45309;">4. Ingresar porcentaje de materia seca</span>
        <span class="act-sub">Analisis de laboratorio / calibres 14-16 para exportacion</span>
      </div>

      <!-- ROMBO: VALIDACION RN-03 Y RN-02 (App) -->
      <div class="decision-node" style="left: 890px; top: 495px;">
        <div class="decision-inner">RN-03: MS &gt;= 21.5%<br>y RN-02: Fecha legal?</div>
      </div>

      <!-- ADVERTENCIA ERROR (App) -->
      <div class="act-card card-app" style="left: 710px; top: 685px; width: 500px; height: 80px; border-color: #DC2626; background: #FEF2F2;">
        <span class="act-title" style="color: #B91C1C;">Notificar advertencia en pantalla</span>
        <span class="act-sub">Rechazo: Fruta inmadura (&lt; 21.5%) o fecha futura en America/Lima</span>
      </div>

      <!-- PASO 5 (Productor) -->
      <div class="act-card card-prod" style="left: 90px; top: 795px; width: 450px; height: 80px;">
        <span class="act-title">5. Capturar fotografia y geolocalizacion</span>
        <span class="act-sub">Evidencia con metadatos EXIF, precision satelital +/- 3.2 m</span>
      </div>

      <!-- PASO 6 (App) -->
      <div class="act-card card-app" style="left: 710px; top: 795px; width: 500px; height: 80px;">
        <span class="act-title">6. Generar ClientAction con UUID v4</span>
        <span class="act-sub">Empaquetar payload, hash criptografico SHA-256 e idempotencia</span>
      </div>

      <!-- PASO 7 (App) -->
      <div class="act-card card-app" style="left: 710px; top: 935px; width: 500px; height: 80px; border-color: #16A34A; background: #F0FDF4;">
        <span class="act-title" style="color: #15803D;">7. Ejecutar reductor applyOutbox()</span>
        <span class="act-sub">Actualizacion optimista instantanea en memoria (0 ms latencia)</span>
      </div>

      <!-- PASO 8 (Storage) -->
      <div class="act-card card-storage" style="left: 1340px; top: 935px; width: 500px; height: 80px;">
        <span class="act-title">8. Persistir mutacion en cola outbox</span>
        <span class="act-sub">AsyncStorage particionado por DNI (agro_snap_v1_{{dni}})</span>
      </div>

      <!-- PASO 9 (App) -->
      <div class="act-card card-app" style="left: 710px; top: 1075px; width: 500px; height: 80px;">
        <span class="act-title">9. Reflejar estado en interfaz movil</span>
        <span class="act-sub">Insignia "Pendiente de Sincronizar" en bitacora del lote</span>
      </div>

      <!-- PASO 10 (Productor) -->
      <div class="act-card card-prod" style="left: 90px; top: 1215px; width: 450px; height: 80px; border-color: #16A34A; background: #F0FDF4;">
        <span class="act-title" style="color: #15803D;">10. Continuar labores sin conexion</span>
        <span class="act-sub">Garantia transaccional local lista para sincronizacion en lote</span>
      </div>

      <!-- NODO FIN -->
      <div class="node-end" style="left: 295px; top: 1345px;">
        <div class="node-end-inner"></div>
      </div>

      <!-- SVG CONECTORES VECTORIALES -->
      <svg class="svg-lines" viewBox="0 0 1902 1552">
        <defs>
          <marker id="arr-gray" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#334155"/>
          </marker>
          <marker id="arr-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#DC2626"/>
          </marker>
          <marker id="arr-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#16A34A"/>
          </marker>
          <marker id="arr-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#D97706"/>
          </marker>
          <marker id="arr-purple" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#9333EA"/>
          </marker>
        </defs>

        <!-- Inicio -> Paso 1 -->
        <line x1="315" y1="111" x2="315" y2="135" stroke="#334155" stroke-width="2.6" marker-end="url(#arr-gray)"/>

        <!-- Paso 1 -> Paso 2 (Productor -> App) -->
        <line x1="540" y1="175" x2="710" y2="175" stroke="#334155" stroke-width="2.6" marker-end="url(#arr-gray)"/>

        <!-- Paso 2 -> Paso 3 (App -> Productor) -->
        <path d="M 710 200 L 610 200 L 610 275 L 540 275" fill="none" stroke="#334155" stroke-width="2.6" marker-end="url(#arr-gray)"/>

        <!-- Paso 3 -> Rombo Cosecha -->
        <line x1="540" y1="295" x2="890" y2="295" stroke="#334155" stroke-width="2.6" marker-end="url(#arr-gray)"/>

        <!-- Rombo Cosecha -> Si (baja a Paso 4 Productor) -->
        <path d="M 960 365 L 960 445 L 540 445" fill="none" stroke="#D97706" stroke-width="2.6" marker-end="url(#arr-amber)"/>
        <text x="975" y="415" font-size="18" font-weight="bold" fill="#D97706">Si (Cosecha)</text>

        <!-- Rombo Cosecha -> No (Otras labores: baja directo a Paso 5) -->
        <path d="M 1030 295 L 1260 295 L 1260 760 L 315 760 L 315 795" fill="none" stroke="#64748B" stroke-width="2.6" marker-end="url(#arr-gray)"/>
        <text x="1050" y="280" font-size="17" font-weight="bold" fill="#64748B">No (Riego/Poda/Abono)</text>

        <!-- Paso 4 -> Rombo Validacion RN-03/RN-02 -->
        <path d="M 540 465 L 610 465 L 610 565 L 890 565" fill="none" stroke="#D97706" stroke-width="2.6" marker-end="url(#arr-amber)"/>

        <!-- Rombo Validacion -> No Conforme (Alerta en pantalla) -->
        <line x1="960" y1="635" x2="960" y2="685" stroke="#DC2626" stroke-width="2.6" marker-end="url(#arr-red)"/>
        <text x="975" y="662" font-size="18" font-weight="bold" fill="#DC2626">No Conforme</text>

        <!-- Alerta -> Retorno a Paso 3 (Reingresar) -->
        <path d="M 710 725 L 30 725 L 30 295 L 90 295" fill="none" stroke="#DC2626" stroke-width="2.4" stroke-dasharray="7,7" marker-end="url(#arr-red)"/>
        <text x="62" y="540" font-size="16" font-weight="bold" fill="#DC2626" transform="rotate(-90 62 540)">Reingresar parametros corregidos</text>

        <!-- Rombo Validacion -> Conforme (Avanza y une flujo a Paso 5) -->
        <line x1="1030" y1="565" x2="1260" y2="565" stroke="#16A34A" stroke-width="2.6" marker-end="url(#arr-green)"/>
        <text x="1050" y="550" font-size="18" font-weight="bold" fill="#16A34A">Conforme (Exportable)</text>

        <!-- Paso 5 -> Paso 6 (Productor -> App) -->
        <line x1="540" y1="835" x2="710" y2="835" stroke="#334155" stroke-width="2.6" marker-end="url(#arr-gray)"/>

        <!-- Paso 6 -> Paso 7 (App reductor) -->
        <line x1="960" y1="875" x2="960" y2="935" stroke="#334155" stroke-width="2.6" marker-end="url(#arr-gray)"/>

        <!-- Paso 7 -> Paso 8 (App -> Storage AsyncStorage) -->
        <line x1="1210" y1="975" x2="1340" y2="975" stroke="#9333EA" stroke-width="2.8" marker-end="url(#arr-purple)"/>
        <text x="1225" y="960" font-size="17" font-weight="bold" fill="#9333EA">AsyncStorage</text>

        <!-- Paso 7 -> Paso 9 (App UI) -->
        <line x1="960" y1="1015" x2="960" y2="1075" stroke="#334155" stroke-width="2.6" marker-end="url(#arr-gray)"/>

        <!-- Paso 9 -> Paso 10 (App -> Productor) -->
        <path d="M 710 1115 L 610 1115 L 610 1255 L 540 1255" fill="none" stroke="#16A34A" stroke-width="2.6" marker-end="url(#arr-green)"/>

        <!-- Paso 10 -> Fin -->
        <line x1="315" y1="1295" x2="315" y2="1345" stroke="#334155" stroke-width="2.6" marker-end="url(#arr-gray)"/>
      </svg>
    </div>
  </div>
</body>
</html>"""
    assert_clean_text(html)
    return html


# ============================================================================
# FIGURA 06: ACTIVIDAD CICLO SYNC CON SAVEPOINTS Y SNAPSHOT
# ============================================================================
def get_html_figura_06() -> str:
    html = f"""<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  body {{
    width: 1950px;
    height: 1350px;
    background: #FFFFFF;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  }}
  .canvas {{
    width: 1950px;
    height: 1350px;
    background: #FFFFFF;
    padding: 24px;
    display: flex;
    flex-direction: column;
  }}
  .lanes-container {{
    width: 1902px;
    height: 1302px;
    display: flex;
    border: 2px solid #CBD5E1;
    border-radius: 12px;
    position: relative;
    background: #FFFFFF;
  }}
  .lane {{
    height: 100%;
    position: relative;
    border-right: 2px dashed #CBD5E1;
  }}
  .lane:last-child {{
    border-right: none;
  }}
  .lane-header {{
    height: 56px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 21px;
    font-weight: 800;
    letter-spacing: 0.3px;
    border-bottom: 2px solid #CBD5E1;
  }}
  .lane-client {{ width: 475px; }}
  .lane-client .lane-header {{ background: #F0FDF4; color: #166534; }}
  .lane-net {{ width: 450px; }}
  .lane-net .lane-header {{ background: #FFFBEB; color: #B45309; }}
  .lane-vps {{ width: 475px; }}
  .lane-vps .lane-header {{ background: #F0F9FF; color: #0369A1; }}
  .lane-db {{ width: 502px; }}
  .lane-db .lane-header {{ background: #FAF5FF; color: #6B21A8; }}

  .act-card {{
    position: absolute;
    border-radius: 10px;
    border: 2.2px solid;
    padding: 10px 16px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    z-index: 10;
    box-shadow: 0 3px 8px rgba(0,0,0,0.06);
    background: #FFFFFF;
  }}
  .act-title {{
    font-size: 19px;
    font-weight: 800;
    line-height: 1.25;
  }}
  .act-sub {{
    font-size: 14px;
    font-weight: 500;
    color: #475569;
    margin-top: 3px;
    line-height: 1.2;
  }}

  .card-client {{ border-color: #22C55E; }}
  .card-client .act-title {{ color: #15803D; }}

  .card-net {{ border-color: #F59E0B; background: #FFFBEB; }}
  .card-net .act-title {{ color: #B45309; }}

  .card-vps {{ border-color: #0284C7; background: #F0F9FF; }}
  .card-vps .act-title {{ color: #0369A1; }}

  .card-db {{ border-color: #A855F7; background: #FAF5FF; }}
  .card-db .act-title {{ color: #7E22CE; }}

  .decision-node {{
    position: absolute;
    width: 130px;
    height: 130px;
    background: #FEF3C7;
    border: 2.5px solid #D97706;
    transform: rotate(45deg);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 10;
    box-shadow: 0 4px 10px rgba(217, 119, 6, 0.15);
  }}
  .decision-inner {{
    transform: rotate(-45deg);
    text-align: center;
    font-size: 15px;
    font-weight: 800;
    color: #92400E;
    line-height: 1.2;
    width: 110px;
  }}

  .node-start {{
    position: absolute;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background: #1E293B;
    z-index: 10;
  }}
  .node-end {{
    position: absolute;
    width: 38px;
    height: 38px;
    border-radius: 50%;
    border: 3.5px solid #1E293B;
    background: #FFFFFF;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 10;
  }}
  .node-end-inner {{
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: #1E293B;
  }}
  .svg-lines {{
    position: absolute;
    top: 0;
    left: 0;
    width: 1902px;
    height: 1302px;
    z-index: 5;
    pointer-events: none;
  }}
</style>
</head>
<body>
  <div class="canvas">
    <div class="lanes-container">
      <div class="lane lane-client">
        <div class="lane-header">Cliente Movil (Outbox Offline)</div>
      </div>
      <div class="lane lane-net">
        <div class="lane-header">Canal de Red (HTTP / TLS)</div>
      </div>
      <div class="lane lane-vps">
        <div class="lane-header">Backend VPS (Hono v4 + Pool)</div>
      </div>
      <div class="lane lane-db">
        <div class="lane-header">Base de Datos (PostgreSQL 17)</div>
      </div>

      <!-- CARRIL 1: CLIENTE MOVIL -->
      <div class="node-start" style="left: 220px; top: 75px;"></div>

      <div class="act-card card-client" style="left: 47px; top: 130px; width: 380px; height: 75px;">
        <span class="act-title">1. Detector de conectividad</span>
        <span class="act-sub">Identifica transicion a conexion online activa</span>
      </div>

      <div class="decision-node" style="left: 172px; top: 235px;">
        <div class="decision-inner">outbox.length &gt; 0?</div>
      </div>

      <!-- FIN CUANDO COLA ESTA VACIA -->
      <div class="node-end" style="left: 410px; top: 281px;">
        <div class="node-end-inner"></div>
      </div>

      <div class="act-card card-client" style="left: 47px; top: 405px; width: 380px; height: 75px;">
        <span class="act-title">2. Empaquetar lote de acciones</span>
        <span class="act-sub">Array {{ actions: ClientAction[], presence }}</span>
      </div>

      <!-- CARRIL 2: CANAL DE RED -->
      <div class="act-card card-net" style="left: 515px; top: 405px; width: 370px; height: 75px;">
        <span class="act-title">3. POST /api/sync (HTTPS)</span>
        <span class="act-sub">Bearer JWT en cabecera Authorization</span>
      </div>

      <!-- CARRIL 3: BACKEND VPS HONO -->
      <div class="act-card card-vps" style="left: 967px; top: 405px; width: 390px; height: 75px;">
        <span class="act-title">4. Validar JWT y esquema Zod</span>
        <span class="act-sub">Verificacion de firma y tipado estricto</span>
      </div>

      <div class="act-card card-vps" style="left: 967px; top: 525px; width: 390px; height: 75px;">
        <span class="act-title">5. Iniciar transaccion withTx()</span>
        <span class="act-sub">client = await pool.connect()</span>
      </div>

      <!-- CARRIL 4: POSTGRESQL 17 -->
      <div class="act-card card-db" style="left: 1451px; top: 525px; width: 400px; height: 75px;">
        <span class="act-title">6. BEGIN TRANSACTION</span>
        <span class="act-sub">Apertura de bloque atomico ACID</span>
      </div>

      <div class="act-card card-db" style="left: 1451px; top: 645px; width: 400px; height: 75px;">
        <span class="act-title">7. SAVEPOINT action_sp_i</span>
        <span class="act-sub">Aislamiento individual por mutacion</span>
      </div>

      <div class="decision-node" style="left: 1586px; top: 745px;">
        <div class="decision-inner">Existe en applied_actions?</div>
      </div>

      <!-- RAMA DEDUPLICADA (SI) -->
      <div class="act-card card-net" style="left: 1690px; top: 905px; width: 185px; height: 75px;">
        <span class="act-title" style="font-size: 17px;">Omitir SQL</span>
        <span class="act-sub" style="font-size: 13px;">ok: true deduplicado</span>
      </div>

      <!-- RAMA INEDITA (NO) -->
      <div class="act-card card-client" style="left: 1435px; top: 905px; width: 215px; height: 75px;">
        <span class="act-title" style="font-size: 17px;">Ejecutar mutacion</span>
        <span class="act-sub" style="font-size: 13px;">INSERT applied_actions</span>
      </div>

      <div class="act-card card-db" style="left: 1451px; top: 1025px; width: 400px; height: 75px;">
        <span class="act-title">8. COMMIT TRANSACTION</span>
        <span class="act-sub">Confirmacion de lote y liberacion de Savepoints</span>
      </div>

      <!-- CARRIL 3: SNAPSHOT HONO -->
      <div class="act-card card-vps" style="left: 967px; top: 1025px; width: 390px; height: 75px;">
        <span class="act-title">9. Regenerar Snapshot canonico</span>
        <span class="act-sub">Consolidar entidades actualizadas</span>
      </div>

      <!-- CARRIL 2: RESPUESTA HTTP 200 -->
      <div class="act-card card-net" style="left: 515px; top: 1025px; width: 370px; height: 75px;">
        <span class="act-title">10. HTTP 200 OK</span>
        <span class="act-sub">Payload: {{ results, snapshot }}</span>
      </div>

      <!-- CARRIL 1: PURGA OUTBOX -->
      <div class="act-card card-client" style="left: 47px; top: 1025px; width: 380px; height: 75px; border-color: #16A34A; background: #F0FDF4;">
        <span class="act-title" style="color: #15803D;">11. Purgar outbox confirmada</span>
        <span class="act-sub">Guardar nuevo Snapshot en AsyncStorage</span>
      </div>

      <!-- FIN CLIENTE -->
      <div class="node-end" style="left: 218px; top: 1145px;">
        <div class="node-end-inner"></div>
      </div>

      <!-- SVG CONECTORES VECTORIALES -->
      <svg class="svg-lines" viewBox="0 0 1902 1302">
        <defs>
          <marker id="arr-gray" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#334155"/>
          </marker>
          <marker id="arr-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#16A34A"/>
          </marker>
          <marker id="arr-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#D97706"/>
          </marker>
          <marker id="arr-purple" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#9333EA"/>
          </marker>
          <marker id="arr-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#0284C7"/>
          </marker>
        </defs>

        <!-- Inicio -> Paso 1 -->
        <line x1="237" y1="109" x2="237" y2="130" stroke="#334155" stroke-width="2.6" marker-end="url(#arr-gray)"/>

        <!-- Paso 1 -> Rombo outbox -->
        <line x1="237" y1="205" x2="237" y2="235" stroke="#334155" stroke-width="2.6" marker-end="url(#arr-gray)"/>

        <!-- Rombo -> No (Vacia -> Fin) -->
        <line x1="302" y1="300" x2="410" y2="300" stroke="#64748B" stroke-width="2.6" marker-end="url(#arr-gray)"/>
        <text x="310" y="285" font-size="15" font-weight="bold" fill="#64748B">No (Vacia)</text>

        <!-- Rombo -> Si (Tiene acciones -> Paso 2) -->
        <line x1="237" y1="365" x2="237" y2="405" stroke="#16A34A" stroke-width="2.6" marker-end="url(#arr-green)"/>
        <text x="247" y="388" font-size="16" font-weight="bold" fill="#16A34A">Si</text>

        <!-- Paso 2 -> Paso 3 (Cliente -> Canal HTTP) -->
        <line x1="427" y1="442" x2="515" y2="442" stroke="#334155" stroke-width="2.6" marker-end="url(#arr-gray)"/>

        <!-- Paso 3 -> Paso 4 (Canal HTTP -> Hono VPS) -->
        <line x1="885" y1="442" x2="967" y2="442" stroke="#334155" stroke-width="2.6" marker-end="url(#arr-gray)"/>

        <!-- Paso 4 -> Paso 5 (Hono valida -> Iniciar transaccion) -->
        <line x1="1162" y1="480" x2="1162" y2="525" stroke="#334155" stroke-width="2.6" marker-end="url(#arr-gray)"/>

        <!-- Paso 5 -> Paso 6 (Hono -> PostgreSQL BEGIN) -->
        <line x1="1357" y1="562" x2="1451" y2="562" stroke="#9333EA" stroke-width="2.6" marker-end="url(#arr-purple)"/>

        <!-- Paso 6 -> Paso 7 (BEGIN -> SAVEPOINT) -->
        <line x1="1651" y1="600" x2="1651" y2="645" stroke="#9333EA" stroke-width="2.6" marker-end="url(#arr-purple)"/>

        <!-- Paso 7 -> Rombo Existe? -->
        <line x1="1651" y1="720" x2="1651" y2="745" stroke="#9333EA" stroke-width="2.6" marker-end="url(#arr-purple)"/>

        <!-- Rombo -> Si (Deduplicada -> 8a) -->
        <path d="M 1716 810 L 1782 810 L 1782 905" fill="none" stroke="#D97706" stroke-width="2.6" marker-end="url(#arr-amber)"/>
        <text x="1725" y="795" font-size="16" font-weight="bold" fill="#D97706">Si (Deduplicada)</text>

        <!-- Rombo -> No (Inedita -> 8b) -->
        <path d="M 1586 810 L 1542 810 L 1542 905" fill="none" stroke="#16A34A" stroke-width="2.6" marker-end="url(#arr-green)"/>
        <text x="1455" y="795" font-size="16" font-weight="bold" fill="#16A34A">No (Inedita)</text>

        <!-- 8a y 8b -> Union hacia Paso 8 (COMMIT) -->
        <path d="M 1782 980 L 1782 1010 L 1651 1010 L 1651 1025" fill="none" stroke="#9333EA" stroke-width="2.4" marker-end="url(#arr-purple)"/>
        <path d="M 1542 980 L 1542 1010 L 1651 1010" fill="none" stroke="#9333EA" stroke-width="2.4"/>

        <!-- Paso 8 -> Paso 9 (COMMIT -> Hono Regenerar Snapshot) -->
        <line x1="1451" y1="1062" x2="1357" y2="1062" stroke="#0284C7" stroke-width="2.6" marker-end="url(#arr-blue)"/>

        <!-- Paso 9 -> Paso 10 (Hono -> HTTP 200) -->
        <line x1="967" y1="1062" x2="885" y2="1062" stroke="#D97706" stroke-width="2.6" marker-end="url(#arr-amber)"/>

        <!-- Paso 10 -> Paso 11 (HTTP 200 -> Cliente Purgar) -->
        <line x1="515" y1="1062" x2="427" y2="1062" stroke="#16A34A" stroke-width="2.6" marker-end="url(#arr-green)"/>

        <!-- Paso 11 -> Fin -->
        <line x1="237" y1="1100" x2="237" y2="1145" stroke="#334155" stroke-width="2.6" marker-end="url(#arr-gray)"/>
      </svg>
    </div>
  </div>
</body>
</html>
"""
    assert_clean_text(html)
    return html


# ============================================================================
# FIGURA 07: SECUENCIA AUTENTICACION JWT Y CARGA DE SNAPSHOT
# ============================================================================
def get_html_figura_07() -> str:
    html = f"""<!DOCTYPE html>
<html>
<head>
{COMMON_HEAD}
<style>
  body {{
    width: 975px;
    height: 750px;
    padding: 0;
    margin: 0;
    background: #FFFFFF;
  }}
  .card-container {{
    width: 975px;
    height: 750px;
    border: none;
    border-radius: 0;
    background: #FFFFFF;
    box-shadow: none;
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
  .seq-area {{
    width: 935px;
    height: 665px;
    position: relative;
  }}
  .lifeline-header {{
    position: absolute;
    top: 5px;
    width: 140px;
    height: 38px;
    background: #1F3A5F;
    border: 1.5px solid #0F2942;
    border-radius: 6px;
    color: #FFFFFF;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    z-index: 10;
  }}
  .lf-title {{
    font-size: 8.2px;
    font-weight: 700;
  }}
  .lf-sub {{
    font-size: 6.8px;
    color: #C9DED2;
  }}
  .lifeline-line {{
    position: absolute;
    top: 45px;
    width: 2px;
    height: 615px;
    border-left: 1.5px dashed #90A4AE;
    z-index: 1;
  }}
  .activation-bar {{
    position: absolute;
    width: 10px;
    background: #FFFFFF;
    border: 1.2px solid #1F3A5F;
    border-radius: 2px;
    z-index: 4;
  }}
  .svg-overlay {{
    position: absolute;
    top: 0;
    left: 0;
    width: 935px;
    height: 665px;
    pointer-events: none;
    z-index: 6;
  }}
</style>
</head>
<body>
  <div class="card-container">
    <div class="seq-area">
      <!-- 5 LIFELINES (Centros: 85, 275, 470, 680, 865) -->
      <!-- LF 1 -->
      <div class="lifeline-header" style="left: 15px;">
        <div class="lf-title">Productor</div>
        <div class="lf-sub">Usuario de Campo</div>
      </div>
      <div class="lifeline-line" style="left: 84px;"></div>

      <!-- LF 2 -->
      <div class="lifeline-header" style="left: 205px;">
        <div class="lf-title">Cliente Movil</div>
        <div class="lf-sub">login.tsx / AuthContext</div>
      </div>
      <div class="lifeline-line" style="left: 274px;"></div>

      <!-- LF 3 -->
      <div class="lifeline-header" style="left: 400px;">
        <div class="lf-title">Hono Auth Controller</div>
        <div class="lf-sub">POST /api/auth/login</div>
      </div>
      <div class="lifeline-line" style="left: 469px;"></div>

      <!-- LF 4 -->
      <div class="lifeline-header" style="left: 610px;">
        <div class="lf-title">PostgreSQL 17</div>
        <div class="lf-sub">Base de Datos VPS</div>
      </div>
      <div class="lifeline-line" style="left: 679px;"></div>

      <!-- LF 5 -->
      <div class="lifeline-header" style="left: 795px;">
        <div class="lf-title">AsyncStorage</div>
        <div class="lf-sub">agro_snap_v1_{{dni}}</div>
      </div>
      <div class="lifeline-line" style="left: 864px;"></div>

      <!-- BARRAS DE ACTIVACION -->
      <div class="activation-bar" style="left: 80px; top: 60px; height: 575px;"></div>
      <div class="activation-bar" style="left: 270px; top: 65px; height: 565px;"></div>
      <div class="activation-bar" style="left: 465px; top: 105px; height: 350px;"></div>
      <div class="activation-bar" style="left: 675px; top: 145px; height: 80px;"></div>
      <div class="activation-bar" style="left: 675px; top: 320px; height: 60px;"></div>
      <div class="activation-bar" style="left: 860px; top: 490px; height: 95px;"></div>

      <!-- SVG MENSAJES Y FLECHAS -->
      <svg class="svg-overlay" viewBox="0 0 935 665">
        <defs>
          <marker id="arr-navy" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#1F3A5F"/>
          </marker>
          <marker id="arr-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#1F6B43"/>
          </marker>
          <marker id="arr-gray" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#546E7A"/>
          </marker>
        </defs>

        <!-- 1: Productor -> Movil -->
        <line x1="90" y1="80" x2="270" y2="80" stroke="#1F6B43" stroke-width="1.3" marker-end="url(#arr-green)"/>
        <text x="180" y="74" font-size="7.2" font-weight="700" fill="#1F6B43" text-anchor="middle">1: Ingresar DNI (8 digitos) y contrasena</text>

        <!-- 2: Movil -> Hono -->
        <line x1="280" y1="120" x2="465" y2="120" stroke="#1F3A5F" stroke-width="1.3" marker-end="url(#arr-navy)"/>
        <text x="372" y="114" font-size="7.2" font-weight="700" fill="#1F3A5F" text-anchor="middle">2: POST /api/auth/login {{ dni, password }}</text>

        <!-- 3: Hono -> PG -->
        <line x1="475" y1="160" x2="675" y2="160" stroke="#1F3A5F" stroke-width="1.3" marker-end="url(#arr-navy)"/>
        <text x="575" y="154" font-size="7.2" font-weight="700" fill="#1F3A5F" text-anchor="middle">3: SELECT * FROM users WHERE dni = $1</text>

        <!-- 4: PG --> Hono -->
        <line x1="675" y1="200" x2="475" y2="200" stroke="#546E7A" stroke-width="1.3" stroke-dasharray="4,3" marker-end="url(#arr-gray)"/>
        <text x="575" y="194" font-size="7" font-style="italic" fill="#546E7A" text-anchor="middle">4: Retorna registro con password_hash y role</text>

        <!-- 5: Hono Self (bcrypt) -->
        <path d="M 475 225 L 515 225 L 515 250 L 475 250" fill="none" stroke="#7C2D12" stroke-width="1.2" marker-end="url(#arr-navy)"/>
        <text x="522" y="240" font-size="7" font-weight="700" fill="#7C2D12">5: bcrypt.compare(pass, hash) (&gt;= 10 rondas)</text>

        <!-- 6: Hono Self (sign JWT) -->
        <path d="M 475 270 L 515 270 L 515 295 L 475 295" fill="none" stroke="#7C2D12" stroke-width="1.2" marker-end="url(#arr-navy)"/>
        <text x="522" y="285" font-size="7" font-weight="700" fill="#7C2D12">6: Firmar JWT {{ sub, role, dni, producer_id }}</text>

        <!-- 7: Hono -> PG (select domain) -->
        <line x1="475" y1="330" x2="675" y2="330" stroke="#1F3A5F" stroke-width="1.3" marker-end="url(#arr-navy)"/>
        <text x="575" y="324" font-size="7.2" font-weight="700" fill="#1F3A5F" text-anchor="middle">7: SELECT parcelas, lotes WHERE producer_id = $1</text>

        <!-- 8: PG --> Hono -->
        <line x1="675" y1="365" x2="475" y2="365" stroke="#546E7A" stroke-width="1.3" stroke-dasharray="4,3" marker-end="url(#arr-gray)"/>
        <text x="575" y="359" font-size="7" font-style="italic" fill="#546E7A" text-anchor="middle">8: Retorna entidades particionadas del productor</text>

        <!-- 9: Hono Self (assemble snapshot) -->
        <path d="M 475 395 L 515 395 L 515 420 L 475 420" fill="none" stroke="#7C2D12" stroke-width="1.2" marker-end="url(#arr-navy)"/>
        <text x="522" y="410" font-size="7" font-weight="700" fill="#7C2D12">9: Ensamblar Snapshot canonico inicial</text>

        <!-- 10: Hono --> Movil -->
        <line x1="465" y1="445" x2="280" y2="445" stroke="#1F6B43" stroke-width="1.3" stroke-dasharray="4,3" marker-end="url(#arr-green)"/>
        <text x="372" y="439" font-size="7.2" font-weight="700" fill="#1F6B43" text-anchor="middle">10: HTTP 200 OK {{ token, user, snapshot }}</text>

        <!-- 11: Movil -> Storage (token) -->
        <line x1="280" y1="490" x2="860" y2="490" stroke="#2E6CB5" stroke-width="1.3" marker-end="url(#arr-navy)"/>
        <text x="570" y="484" font-size="7.2" font-weight="700" fill="#2E6CB5" text-anchor="middle">11: AsyncStorage.setItem('agro_jwt_token', token)</text>

        <!-- 12: Movil -> Storage (snapshot) -->
        <line x1="280" y1="525" x2="860" y2="525" stroke="#2E6CB5" stroke-width="1.3" marker-end="url(#arr-navy)"/>
        <text x="570" y="519" font-size="7.2" font-weight="700" fill="#2E6CB5" text-anchor="middle">12: AsyncStorage.setItem('agro_snap_v1_' + dni, JSON.stringify(snapshot))</text>

        <!-- 13: Storage --> Movil -->
        <line x1="860" y1="560" x2="280" y2="560" stroke="#546E7A" stroke-width="1.3" stroke-dasharray="4,3" marker-end="url(#arr-gray)"/>
        <text x="570" y="554" font-size="7" font-style="italic" fill="#546E7A" text-anchor="middle">13: Confirmacion de persistencia en disco movil</text>

        <!-- 14: Movil --> Productor -->
        <line x1="270" y1="605" x2="90" y2="605" stroke="#1F6B43" stroke-width="1.3" stroke-dasharray="4,3" marker-end="url(#arr-green)"/>
        <text x="180" y="599" font-size="7.2" font-weight="700" fill="#1F6B43" text-anchor="middle">14: Redirigir a consola: renderizado instantaneo en 0 ms</text>
      </svg>
    </div>
  </div>
</body>
</html>"""
    assert_clean_text(html)
    return html


# ============================================================================
# FIGURA 08: SECUENCIA SINCRONIZACION TRANSACCIONAL CON DEDUPLICACION
# ============================================================================
def get_html_figura_08() -> str:
    html = f"""<!DOCTYPE html>
<html>
<head>
{COMMON_HEAD}
<style>
  body {{
    width: 975px;
    height: 810px;
    padding: 0;
    margin: 0;
    background: #FFFFFF;
  }}
  .card-container {{
    width: 975px;
    height: 810px;
    border: none;
    border-radius: 0;
    background: #FFFFFF;
    box-shadow: none;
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
  .seq-area {{
    width: 935px;
    height: 725px;
    position: relative;
  }}
  .lifeline-header {{
    position: absolute;
    top: 5px;
    width: 140px;
    height: 38px;
    background: #1F3A5F;
    border: 1.5px solid #0F2942;
    border-radius: 6px;
    color: #FFFFFF;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    z-index: 10;
  }}
  .lf-title {{
    font-size: 8.2px;
    font-weight: 700;
  }}
  .lf-sub {{
    font-size: 6.8px;
    color: #C9DED2;
  }}
  .lifeline-line {{
    position: absolute;
    top: 45px;
    width: 2px;
    height: 675px;
    border-left: 1.5px dashed #90A4AE;
    z-index: 1;
  }}
  .activation-bar {{
    position: absolute;
    width: 10px;
    background: #FFFFFF;
    border: 1.2px solid #1F3A5F;
    border-radius: 2px;
    z-index: 4;
  }}
  .alt-frame {{
    position: absolute;
    border: 1.2px dashed;
    border-radius: 6px;
    z-index: 2;
  }}
  .alt-label {{
    position: absolute;
    top: -9px;
    left: 10px;
    padding: 1px 6px;
    border-radius: 3px;
    font-size: 6.8px;
    font-weight: 700;
    color: #FFFFFF;
  }}
  .svg-overlay {{
    position: absolute;
    top: 0;
    left: 0;
    width: 935px;
    height: 725px;
    pointer-events: none;
    z-index: 6;
  }}
</style>
</head>
<body>
  <div class="card-container">
    <div class="seq-area">
      <!-- 5 LIFELINES (Centros: 85, 275, 470, 680, 865) -->
      <div class="lifeline-header" style="left: 15px;">
        <div class="lf-title">Cliente Movil</div>
        <div class="lf-sub">Outbox Engine</div>
      </div>
      <div class="lifeline-line" style="left: 84px;"></div>

      <div class="lifeline-header" style="left: 205px;">
        <div class="lf-title">Sync Router</div>
        <div class="lf-sub">Hono VPS</div>
      </div>
      <div class="lifeline-line" style="left: 274px;"></div>

      <div class="lifeline-header" style="left: 400px;">
        <div class="lf-title">Transactor</div>
        <div class="lf-sub">withTx Pool pg</div>
      </div>
      <div class="lifeline-line" style="left: 469px;"></div>

      <div class="lifeline-header" style="left: 610px;">
        <div class="lf-title">applied_actions</div>
        <div class="lf-sub">Tabla Deduplicacion</div>
      </div>
      <div class="lifeline-line" style="left: 679px;"></div>

      <div class="lifeline-header" style="left: 795px;">
        <div class="lf-title">Tablas Dominio</div>
        <div class="lf-sub">activities / lots</div>
      </div>
      <div class="lifeline-line" style="left: 864px;"></div>

      <!-- BARRAS DE ACTIVACION -->
      <div class="activation-bar" style="left: 80px; top: 60px; height: 640px;"></div>
      <div class="activation-bar" style="left: 270px; top: 65px; height: 620px;"></div>
      <div class="activation-bar" style="left: 465px; top: 130px; height: 520px;"></div>
      <div class="activation-bar" style="left: 675px; top: 220px; height: 60px;"></div>
      <div class="activation-bar" style="left: 860px; top: 290px; height: 35px;"></div>
      <div class="activation-bar" style="left: 675px; top: 335px; height: 35px;"></div>
      <div class="activation-bar" style="left: 675px; top: 440px; height: 50px;"></div>

      <!-- MARCO ALT 1: ACCION A1 INEDITA -->
      <div class="alt-frame" style="left: 360px; top: 190px; width: 555px; height: 195px; border-color: #2E7D32; background: rgba(232, 245, 233, 0.35);">
        <div class="alt-label" style="background: #2E7D32;">Accion A1: Nueva labor agronomica (Inedita en base de datos)</div>
      </div>

      <!-- MARCO ALT 2: ACCION A2 DUPLICADA -->
      <div class="alt-frame" style="left: 360px; top: 405px; width: 555px; height: 165px; border-color: #E65100; background: rgba(255, 243, 224, 0.35);">
        <div class="alt-label" style="background: #E65100;">Accion A2: Mutacion duplicada por reintento de red (Deduplicacion)</div>
      </div>

      <!-- SVG MENSAJES Y FLECHAS -->
      <svg class="svg-overlay" viewBox="0 0 935 725">
        <defs>
          <marker id="arr3-navy" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#1F3A5F"/>
          </marker>
          <marker id="arr3-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#1F6B43"/>
          </marker>
          <marker id="arr3-gray" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#546E7A"/>
          </marker>
        </defs>

        <!-- 1: Movil -> Sync Router -->
        <line x1="90" y1="80" x2="270" y2="80" stroke="#1F6B43" stroke-width="1.3" marker-end="url(#arr3-green)"/>
        <text x="180" y="74" font-size="7.2" font-weight="700" fill="#1F6B43" text-anchor="middle">1: POST /api/sync {{ actions: [A1, A2] }} (Bearer JWT)</text>

        <!-- 2: Sync Router Self (validate) -->
        <path d="M 280 95 L 315 95 L 315 115 L 280 115" fill="none" stroke="#1F3A5F" stroke-width="1.2" marker-end="url(#arr3-navy)"/>
        <text x="322" y="108" font-size="7" font-weight="700" fill="#1F3A5F">2: Validar JWT y esquema Zod de acciones</text>

        <!-- 3: Sync Router -> Transactor -->
        <line x1="280" y1="135" x2="465" y2="135" stroke="#1F3A5F" stroke-width="1.3" marker-end="url(#arr3-navy)"/>
        <text x="372" y="129" font-size="7.2" font-weight="700" fill="#1F3A5F" text-anchor="middle">3: Ejecutar transaccion withTx(async client =&gt; ...)</text>

        <!-- 4: Transactor Self (BEGIN) -->
        <path d="M 475 145 L 510 145 L 510 165 L 475 165" fill="none" stroke="#7C2D12" stroke-width="1.2" marker-end="url(#arr3-navy)"/>
        <text x="517" y="158" font-size="7" font-weight="700" fill="#7C2D12">4: BEGIN TRANSACTION</text>

        <!-- BLOQUE A1: INEDITA -->
        <!-- 5: Transactor Self (SAVEPOINT 0) -->
        <path d="M 475 205 L 510 205 L 510 220 L 475 220" fill="none" stroke="#7B1FA2" stroke-width="1.2" marker-end="url(#arr3-navy)"/>
        <text x="517" y="215" font-size="6.8" font-weight="700" fill="#7B1FA2">5: SAVEPOINT action_sp_0</text>

        <!-- 6: Transactor -> applied_actions -->
        <line x1="475" y1="235" x2="675" y2="235" stroke="#1F3A5F" stroke-width="1.3" marker-end="url(#arr3-navy)"/>
        <text x="575" y="229" font-size="7.2" font-weight="700" fill="#1F3A5F" text-anchor="middle">6: SELECT id FROM applied_actions WHERE id = 'A1'</text>

        <!-- 7: applied_actions --> Transactor -->
        <line x1="675" y1="265" x2="475" y2="265" stroke="#546E7A" stroke-width="1.3" stroke-dasharray="4,3" marker-end="url(#arr3-gray)"/>
        <text x="575" y="259" font-size="7" font-style="italic" fill="#546E7A" text-anchor="middle">7: 0 filas encontradas (Accion inédita)</text>

        <!-- 8: Transactor -> Dominio -->
        <line x1="475" y1="300" x2="860" y2="300" stroke="#1F6B43" stroke-width="1.3" marker-end="url(#arr3-green)"/>
        <text x="667" y="294" font-size="7.2" font-weight="700" fill="#1F6B43" text-anchor="middle">8: INSERT INTO activities (...) VALUES (...)</text>

        <!-- 9: Transactor -> applied_actions -->
        <line x1="475" y1="345" x2="675" y2="345" stroke="#7B1FA2" stroke-width="1.3" marker-end="url(#arr3-navy)"/>
        <text x="575" y="339" font-size="7.2" font-weight="700" fill="#7B1FA2" text-anchor="middle">9: INSERT INTO applied_actions (id, type) VALUES ('A1', ...)</text>

        <!-- BLOQUE A2: DUPLICADA -->
        <!-- 10: Transactor Self (SAVEPOINT 1) -->
        <path d="M 475 420 L 510 420 L 510 435 L 475 435" fill="none" stroke="#7B1FA2" stroke-width="1.2" marker-end="url(#arr3-navy)"/>
        <text x="517" y="430" font-size="6.8" font-weight="700" fill="#7B1FA2">10: SAVEPOINT action_sp_1</text>

        <!-- 11: Transactor -> applied_actions -->
        <line x1="475" y1="450" x2="675" y2="450" stroke="#1F3A5F" stroke-width="1.3" marker-end="url(#arr3-navy)"/>
        <text x="575" y="444" font-size="7.2" font-weight="700" fill="#1F3A5F" text-anchor="middle">11: SELECT id FROM applied_actions WHERE id = 'A2'</text>

        <!-- 12: applied_actions --> Transactor -->
        <line x1="675" y1="480" x2="475" y2="480" stroke="#E65100" stroke-width="1.3" stroke-dasharray="4,3" marker-end="url(#arr3-navy)"/>
        <text x="575" y="474" font-size="7" font-weight="700" fill="#E65100" text-anchor="middle">12: 1 fila encontrada (Ya aplicada con anterioridad)</text>

        <!-- 13: Transactor Self (skip) -->
        <path d="M 475 510 L 515 510 L 515 530 L 475 530" fill="none" stroke="#2E7D32" stroke-width="1.2" marker-end="url(#arr3-green)"/>
        <text x="522" y="523" font-size="7" font-weight="700" fill="#2E7D32">13: Omitir re-ejecucion (Idempotencia: ok: true)</text>

        <!-- CIERRE DE TRANSACCION -->
        <!-- 14: Transactor Self (snapshot & commit) -->
        <path d="M 475 580 L 515 580 L 515 600 L 475 600" fill="none" stroke="#7C2D12" stroke-width="1.2" marker-end="url(#arr3-navy)"/>
        <text x="522" y="593" font-size="7" font-weight="700" fill="#7C2D12">14: Regenerar Snapshot canónico y COMMIT</text>

        <!-- 15: Transactor --> Sync Router -->
        <line x1="465" y1="620" x2="280" y2="620" stroke="#1F6B43" stroke-width="1.3" stroke-dasharray="4,3" marker-end="url(#arr3-green)"/>
        <text x="372" y="614" font-size="7.2" font-weight="700" fill="#1F6B43" text-anchor="middle">15: Retornar {{ results: [ok, ok], snapshot }}</text>

        <!-- 16: Sync Router --> Movil -->
        <line x1="270" y1="650" x2="90" y2="650" stroke="#1F6B43" stroke-width="1.3" stroke-dasharray="4,3" marker-end="url(#arr3-green)"/>
        <text x="180" y="644" font-size="7.2" font-weight="700" fill="#1F6B43" text-anchor="middle">16: HTTP 200 OK con {{ results, snapshot }}</text>

        <!-- 17: Movil Self (purge) -->
        <path d="M 80 665 L 45 665 L 45 685 L 80 685" fill="none" stroke="#1F6B43" stroke-width="1.2" marker-end="url(#arr3-green)"/>
        <text x="40" y="698" font-size="7" font-weight="700" fill="#1F6B43" text-anchor="end">17: Purgar A1 y A2 de outbox y guardar Snapshot</text>
      </svg>
    </div>
  </div>
</body>
</html>"""
    assert_clean_text(html)
    return html


# ============================================================================
# FIGURA 28: DESPLIEGUE DE INFRAESTRUCTURA UML
# ============================================================================
def get_html_figura_28() -> str:
    html = f"""<!DOCTYPE html>
<html>
<head>
{COMMON_HEAD}
<style>
  body {{
    width: 975px;
    height: 720px;
    padding: 0;
    margin: 0;
    background: #FFFFFF;
  }}
  .card-container {{
    width: 975px;
    height: 720px;
    border: none;
    border-radius: 0;
    background: #FFFFFF;
    box-shadow: none;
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
  .deployment-grid {{
    display: grid;
    grid-template-columns: 285px 305px 325px;
    gap: 10px;
    width: 935px;
    height: 635px;
    position: relative;
  }}
  .node-box {{
    border-radius: 8px;
    border: 1.5px solid;
    padding: 8px 10px;
    display: flex;
    flex-direction: column;
    box-shadow: 0 2px 6px rgba(0,0,0,0.05);
    position: relative;
  }}
  .node-header {{
    font-size: 9.5px;
    font-weight: 700;
    margin-bottom: 8px;
    display: flex;
    flex-direction: column;
  }}
  .node-stereo {{
    font-size: 7px;
    color: #546E7A;
    font-weight: 600;
  }}
  .node-content {{
    display: flex;
    flex-direction: column;
    gap: 7px;
    flex: 1;
  }}
  .artifact-card {{
    background: #FFFFFF;
    border-radius: 6px;
    border: 1.1px solid;
    padding: 6px 8px;
    display: flex;
    flex-direction: column;
    box-shadow: 0 1px 3px rgba(0,0,0,0.03);
  }}
  .art-stereo {{
    font-size: 6.8px;
    color: #546E7A;
    font-weight: 600;
  }}
  .art-title {{
    font-size: 10px;
    font-weight: 700;
    margin-bottom: 1.5px;
  }}
  .art-desc {{
    font-size: 7px;
    color: #38433A;
    line-height: 1.2;
  }}
  .protocol-badge {{
    background: #FFFFFF;
    border: 1px solid;
    border-radius: 4px;
    font-size: 7px;
    font-weight: 700;
    padding: 2px 6px;
    box-shadow: 0 1px 3px rgba(0,0,0,0.06);
    text-align: center;
  }}
</style>
</head>
<body>
  <div class="card-container">
    <div class="deployment-grid">
      <!-- NODO 1: DISPOSITIVO DE CAMPO -->
      <div class="node-box" style="border-color: #2E6CB5; background: #F4F8FB;">
        <div class="node-header">
          <span class="node-stereo">&laquo;device&raquo;</span>
          <span style="color: #1F3A5F;">Dispositivo de Campo (Andarapa)</span>
        </div>
        <div class="node-content">
          <div class="artifact-card" style="border-color: #90CAF9;">
            <span class="art-stereo">&laquo;execution environment&raquo;</span>
            <span class="art-title" style="color: #0D47A1;">Android 14+ / Navegador Moderno</span>
            <span class="art-desc">Motor JavaScript Hermes v0.81 y WebView Chromium integrado.</span>
          </div>

          <div class="artifact-card" style="border-color: #A5D6A7;">
            <span class="art-stereo">&laquo;artifact&raquo;</span>
            <span class="art-title" style="color: #1B5E20;">agronex-mobile.apk (Expo SDK 54)</span>
            <span class="art-desc">Aplicacion movil de cuaderno digital de campo con motor de outbox.</span>
          </div>

          <div class="artifact-card" style="border-color: #90CAF9;">
            <span class="art-stereo">&laquo;artifact&raquo;</span>
            <span class="art-title" style="color: #0D47A1;">agronex-spa.bundle (Expo Router v6)</span>
            <span class="art-desc">Consola web para administracion territorial e investigacion cientifica.</span>
          </div>

          <div class="artifact-card" style="border-color: #CFD8DC;">
            <span class="art-stereo">&laquo;storage&raquo;</span>
            <span class="art-title" style="color: #37474F;">AsyncStorage Flash</span>
            <span class="art-desc">Persistencia local cifrada particionada por DNI (agro_snap_v1_{{dni}}).</span>
          </div>

          <div class="artifact-card" style="border-color: #CE93D8;">
            <span class="art-stereo">&laquo;hardware&raquo;</span>
            <span class="art-title" style="color: #4A148C;">Camara y Sensor GNSS / GPS</span>
            <span class="art-desc">Captura fotografica de evidencias y georreferenciacion (RN-04).</span>
          </div>
        </div>
      </div>

      <!-- NODO 2: RED PERIMETRAL Y EDGE -->
      <div class="node-box" style="border-color: #E65100; background: #FFF9F3;">
        <div class="node-header">
          <span class="node-stereo">&laquo;network&raquo;</span>
          <span style="color: #BF360C;">Red Perimetral y Edge Cloudflare</span>
        </div>
        <div class="node-content">
          <div class="artifact-card" style="border-color: #FFB74D;">
            <span class="art-stereo">&laquo;edge network&raquo;</span>
            <span class="art-title" style="color: #E65100;">Cloudflare Anycast CDN</span>
            <span class="art-desc">Terminacion TLS 1.3, proteccion contra ataques DDoS y cache estatica.</span>
          </div>

          <div class="artifact-card" style="border-color: #80CBC4;">
            <span class="art-stereo">&laquo;serverless actor&raquo;</span>
            <span class="art-title" style="color: #004D40;">AgronexStore (Durable Object)</span>
            <span class="art-desc">Gestion de presencia en tiempo real de productores y micro-sync Edge.</span>
          </div>

          <div class="artifact-card" style="border-color: #90CAF9;">
            <span class="art-stereo">&laquo;reverse proxy&raquo;</span>
            <span class="art-title" style="color: #0D47A1;">Traefik Proxy v3 (Docker)</span>
            <span class="art-desc">Enrutador inverso con emision y renovacion automatica Let's Encrypt SSL.</span>
          </div>

          <div style="margin-top: auto; display: flex; flex-direction: column; gap: 4px;">
            <div class="protocol-badge" style="border-color: #2E6CB5; color: #1F3A5F;">
              HTTPS / TLS 1.3 (Puerto 443 TCP)
            </div>
            <div class="protocol-badge" style="border-color: #E65100; color: #BF360C;">
              WSS Seguro (WebSockets Puerto 443)
            </div>
          </div>
        </div>
      </div>

      <!-- NODO 3: SERVIDOR VPS UBUNTU -->
      <div class="node-box" style="border-color: #1F6B43; background: #F3F9F5;">
        <div class="node-header">
          <span class="node-stereo">&laquo;execution environment&raquo;</span>
          <span style="color: #0C3B24;">Servidor VPS Ubuntu 24.04 LTS</span>
        </div>
        <div class="node-content">
          <div class="artifact-card" style="border-color: #A5D6A7;">
            <span class="art-stereo">&laquo;container&raquo;</span>
            <span class="art-title" style="color: #1B5E20;">agronex-backend-hono:latest</span>
            <span class="art-desc">Runtime Bun v1.2+, Hono v4 framework, canal POST /api/sync (Puerto interno 3000).</span>
          </div>

          <div class="artifact-card" style="border-color: #CE93D8;">
            <span class="art-stereo">&laquo;container&raquo;</span>
            <span class="art-title" style="color: #4A148C;">agronex-postgres-17:alpine</span>
            <span class="art-desc">PostgreSQL 17.2, 11 tablas relacionales 3FN, JSONB y indices B-Tree (Puerto interno 5432).</span>
          </div>

          <div class="artifact-card" style="border-color: #CFD8DC;">
            <span class="art-stereo">&laquo;volume&raquo;</span>
            <span class="art-title" style="color: #37474F;">Volumen Docker: /var/lib/postgresql/data</span>
            <span class="art-desc">Almacenamiento NVMe persistente con respaldo transaccional automatizado diario.</span>
          </div>

          <div class="artifact-card" style="border-color: #90CAF9;">
            <span class="art-stereo">&laquo;security&raquo;</span>
            <span class="art-title" style="color: #0D47A1;">Aislamiento de Red Docker</span>
            <span class="art-desc">Red interna puente (agronex-internal-net) sin exposicion publica directa de PostgreSQL.</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>"""
    assert_clean_text(html)
    return html
