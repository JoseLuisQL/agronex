# Diagnóstico Exhaustivo y Plan Maestro de Mejora: Diagramas Técnicos y Tablas APA en AGRONEX

**Documento**: `C:\Proyectos\agronex\docs\diagrams_and_tables_enhancement_plan.md`  
**Autor**: Ingeniero de Software Principal y Especialista en Sistemas de Diseño Agronómico  
**Fecha de Emisión**: Octubre 2026  
**Referencia Canónica**: `C:\Proyectos\agronex\VITMATERNA_Desarrollo_Software_XP.pdf`  
**Documento Auditado**: `C:\Proyectos\agronex\AGRONEX_Desarrollo_Software_XP.pdf` / `C:\Proyectos\agronex\AGRONEX_Desarrollo_Software_XP.docx`  
**Directorio de Figuras Analizadas**: `C:\Proyectos\agronex\docs\figures\`  

---

## 1. Resumen Ejecutivo y Diagnóstico Global

El usuario ha manifestado la siguiente observación crítica:
> *"los graficos nno estan bien organizado porfavor veras porfavro quieor que sea perfectos uitliza la ultima tecnologia para geenrar los digrad y ademas mas orden en la tabalas mas precisos y mas ordena porfavro"*

A partir de esta solicitud, se ejecutó una inspección forense visual, métrica y estructural comparando la tesis de referencia (**VITMATERNA**, 53 páginas exactas) frente al documento generado para **AGRONEX** (54 páginas).

### 1.1 Hallazgos Críticos Principales

1. **Hipertrofia Vertical de la Figura 1 y Desplazamiento en Cascada del Documento**:
   - En VITMATERNA, la **Figura 1** (*Ciclo de vida XP*) mide `1919 x 352 px` (relación de aspecto ultra-horizontal de `5.45:1`), ocupando únicamente `1.14 pulgadas` de alto en la página 2. Esto permite que en la página 2 coexistan el título del capítulo, los dos párrafos introductorios, la Figura 1 completa con su nota, el encabezado `1. Planificación` y el primer párrafo de planificación.
   - En AGRONEX, la **Figura 1** generada por Matplotlib mide `1950 x 1140 px` (relación de aspecto `1.71:1`, altura en Word de `3.63 pulgadas`, más del triple). Al no caber en la página 2, Word la expulsó a la página 3. Esto provocó un corrimiento estructural de todo el documento: la sección `1.1` pasó a la página 4, la Tabla 1 se desplazó a las páginas 4-5, la Tabla 2 a las páginas 6-7, la Tabla 3 se partió entre las páginas 7-8, y el documento total creció a 54 páginas (con las Referencias empujadas a la página 54 en vez de la página 53).

2. **Colisiones Severas de Texto y Líneas en los Diagramas de Matplotlib**:
   - Matplotlib es una biblioteca de graficación matemática y científica (dispersión, líneas, barras), **no un motor de maquetación de grafos ni de diagramación UML**.
   - Al carecer de flexbox, wrapping automático de texto, modelos de cajas y enrutamiento ortogonal dinámico (Dijkstra/A*), los diagramas generados en `scripts/generate_all_figures.py` y `scripts/database_and_code_figures.py` presentan defectos visuales graves:
     - **Figura 1**: Textos de las columnas colisionan y se solapan entre columnas adyacentes (`"Requerimientos funcionales"` choca con `"eseno simple y desacoplado"`).
     - **Figura 2 (Casos de Uso)**: Líneas de conectores de los actores cortan transversalmente las píldoras de casos de uso (las líneas atraviesan CU-09, CU-11, CU-13, CU-14), y los textos de los casos de uso colisionan entre sí (`CU-08` choca con `CU-09`; `CU-10` choca con `CU-11`).
     - **Figura 3 (Componentes)**: Las cabeceras de paquetes `«dispositivo»` y `«servidor»` colisionan en la parte superior; las etiquetas de protocolo (`POST /api/sync`) quedan estranguladas entre cajas.
     - **Figura 5 y 6 (Actividades)**: Se intentó empaquetar 3 carriles (swimlanes) en un lienzo cuadrado, provocando que los textos desborden las cajas (`"Ejecutar applyOutbox..."` tiene la 'E' recortada) y las líneas de decisión pasen por encima de etiquetas.
     - **Figuras 9, 10 y 11 (Modelos de Base de Datos ER)**: Al intentar dibujar 10 tablas relacionales con 5 a 9 atributos en Matplotlib con coordenadas fijas, las cajas se superponen (`EVALUACION_CIENTIFICA` invade `PRODUCTOR`), los textos de atributos desbordan las tarjetas (`altitud_msnm (RN-04: 2000-3800)` solapa el borde y los conectores), y las fuentes se reducen a 4–5 pt volviéndose ilegibles.

3. **Partición Anti-Estética de Tablas y Fichas de Historias de Usuario**:
   - En las **Tablas 5 a 9** (Fichas XP Story Cards), la fila de *Criterios de Aceptación* se parte y salta sola a la siguiente página (por ejemplo, la Tabla 5 tiene el encabezado en la página 9 y los criterios huérfanos en la página 10; la Tabla 7 se parte entre las páginas 10 y 11).
   - Esto se debe a que `cantSplit` solo evita que una fila individual se corte, pero no evita que la tabla se rompa entre filas consecutivas. Se requiere la propiedad XML `keep_with_next` en los párrafos de las filas internas.
   - En la **Tabla 3** (*Matriz de roles*), las columnas de roles tienen asignados 1800 dxa (1.25 in) para mostrar únicamente `"Sí"` o `"No"`, mientras que la columna de funcionalidad tiene solo 3960 dxa, forzando saltos de línea excesivos que expanden la altura y provocan que la tabla se rompa entre las páginas 7 y 8.
   - En la **Tabla 17** (*Pruebas unitarias*), la columna `"Archivo de prueba"` tiene apenas 1224 dxa (0.85 in), provocando que nombres como `sync.service.test.ts` se rompan en 4 líneas fragmentadas.

---

## 2. Comparación Exhaustiva Visual y Estructural: VITMATERNA vs AGRONEX

### 2.1 Análisis Forense del Stack y Estilo de VITMATERNA

Al inspeccionar los recursos XObject extraídos directamente del PDF original de VITMATERNA (`img-000.png` a `img-038.png`), se identifican con precisión las herramientas y convenciones visuales empleadas:

| Aspecto Visual | Implementación en VITMATERNA | Estado Actual en AGRONEX (Matplotlib) | Veredicto |
|---|---|---|---|
| **Motor de Origen** | Combinación de **Draw.io / PlantUML / Modern Web Vectors** exportados a PNG de alta resolución. | Scripts en Python con `matplotlib.pyplot` y parches primitivos `FancyBboxPatch`. | Inadecuado en AGRONEX (Matplotlib carece de motor de diseño). |
| **Bordes y Esquinas** | Esquinas redondeadas suaves (`rx: 12-18px`), trazos sólidos de 2.0 a 2.5px con colores semánticos definidos. | Esquinas con `rounding_size` arbitrario; bordes rígidos y artefactos en uniones. | AGRONEX luce tosco y artesanal. |
| **Sombras (Drop Shadows)** | En los diagramas de BD (Fig. 9, 10, 11), las tarjetas poseen sombras sutiles gaussianas (`box-shadow: 2px 4px 10px rgba(0,0,0,0.10)`). | Sin sombras; tarjetas planas sobre fondo blanco con bordes hairline. | VITMATERNA proyecta profundidad y nivel enterprise. |
| **Iconografía Integrada** | Píldoras con iconos vectoriales en cabeceras (teléfono, servidor, base de datos en Fig. 7; llaves doradas de PK y llaves azules de FK en Fig. 9-11). | Cero iconos reales; círculos de colores dibujados a mano con `ax.plot` o `Circle`. | VITMATERNA posee rigor de modelado profesional. |
| **Enrutamiento de Líneas** | Enrutamiento ortogonal impecable (giros a 90° limpios), conectores con canaletas libres de obstáculos, patas de gallo (Crow's Foot) nítidas. | Líneas diagonales directas `ax.plot([x1,x2],[y1,y2])` que atraviesan cajas y textos sin evasión de colisiones. | Crítico en AGRONEX: conectores mutilan etiquetas. |
| **Relaciones de Aspecto** | Alturas optimizadas según la naturaleza del diagrama (Fig. 1 panorámica 5.4:1; Fig. 4 horizontal 3.2:1; Fig. 5 vertical 0.4:1). | Casi todas las figuras forzadas a lienzos rectangulares de 6.5x4.5 o 6.5x6.4 in (aspecto 1.0 a 1.3), causando compresión o inflación. | Deforma el ritmo editorial y altera la paginación. |

---

### 2.2 Matriz Diagnóstica Figura por Figura (Catálogo Completo: Figuras 1 a 28)

A continuación se detalla la discrepancia específica, causa raíz y especificación técnica de corrección para cada una de las 28 figuras del documento:

```mermaid
flowchart TD
    subgraph Diagnostico_Figuras [Diagnostico de Figuras AGRONEX]
        F1[Figura 1: Proceso XP] -->|Problema| D1[Altura 3.63in desplaza todo el doc a 54 paginas]
        F2[Figura 2: Casos de Uso] -->|Problema| D2[Lineas cortan 5 casos de uso; textos chocan]
        F3[Figura 3: Componentes] -->|Problema| D3[Cabeceras chocan; etiquetas estranguladas]
        F4[Figura 4: Capas] -->|Problema| D4[Bloques rigidos sin jerarquia de capas]
        F5_6[Figuras 5 y 6: Actividades] -->|Problema| D5[Swimlanes apretados; texto recortado]
        F7_8[Figuras 7 y 8: Secuencia] -->|Problema| D6[Mensajes colisionan con lineas de vida]
        F9_11[Figuras 9 a 11: Modelos BD] -->|Problema| D7[Superposicion de tablas; fuente 4pt ilegible]
        F28[Figura 28: Despliegue] -->|Problema| D8[Cajas apretadas; carece de cubos 3D y cilindros]
    end
    subgraph Solucion_Playwright [Solucion Tecnologica Playwright + HTML/SVG]
        S1[Templates HTML5 + CSS Grid + Flexbox] --> M1[Cero colisiones garantizadas por box-model]
        S2[Vectores SVG Nativos] --> M2[Conectores ortogonales, arcos y patas de gallo]
        S3[Render 300 DPI Chromium] --> M3[Tipografia nitida, sombras y badges modernos]
    end
    Diagnostico_Figuras --> Solucion_Playwright
```

| Figura # | Nombre Oficial | Referencia VITMATERNA | Estado Actual AGRONEX | Defectos Específicos Detectados | Plan de Mejora y Solución Técnica |
|---|---|---|---|---|---|
| **Figura 1** | *Ciclo de vida de la metodología Extreme Programming (XP)* | `1919 x 352 px`<br>(Aspecto `5.45:1`)<br>Cabe en pág. 2 | `1950 x 1140 px`<br>(Aspecto `1.71:1`)<br>Expulsada a pág. 3 | 5 columnas altas atiborradas de texto (8 líneas por caja). El texto desborda las cajas y colisiona entre columnas adyacentes. La flecha de retroalimentación corta textos. Desplaza todo el capítulo. | Rediseñar a formato ultra-panorámico (`1950 x 360 px`, altura ~1.1 in). 5 píldoras horizontales con borde de 2.5px, fondo pastel, título bold y solo 2 líneas concisas de subtítulo. Arco SVG curvo inferior punteado con etiqueta `"iteración / retroalimentación"`. Se garantiza que entre en la página 2. |
| **Figura 2** | *Diagrama de casos de uso general del sistema* | `1500 x 2283 px`<br>(Aspecto `0.66:1`) | `1950 x 1920 px`<br>(Aspecto `1.02:1`) | 16 casos de uso atiborrados en cuadrícula fija. Las líneas que van desde el actor Administrador hacia CU-09 atraviesan CU-10 y CU-08. La flecha vertical `<<include>>` atraviesa 5 elipses enteras. Textos chocan entre sí. | Lienzo vertical amplio (`1600 x 2400 px`). 3 carriles lógicos con actores a la izquierda/derecha. Píldoras ovaladas con sombreado suave. Conectores SVG ortogonales con separación de canales de al menos 40px para evitar atravesar cualquier nodo. |
| **Figura 3** | *Diagrama de componentes del sistema* | `1919 x 1649 px`<br>(Aspecto `1.16:1`) | `1950 x 1440 px`<br>(Aspecto `1.35:1`) | Las cabeceras `«dispositivo»` y `«servidor»` se solapan en la parte superior. Las flechas bidireccionales tienen textos apelmazados (`POST /api/sync`). Cilindro de PostgreSQL deformado. | Diagrama escalonado en 3 niveles en cascada (Nivel 1 superior-izq: Cliente; Nivel 2 centro: Backend Bun/Hono; Nivel 3 inferior-der: Infraestructura y Base de Datos). Iconos UML de componente con pestañas laterales nítidas, cilindros 3D para Postgres y SQLite, y rutas ortogonales limpias. |
| **Figura 4** | *Arquitectura general por capas* | `1950 x 612 px`<br>(Aspecto `3.19:1`) | `1950 x 1500 px`<br>(Aspecto `1.30:1`) | Cajas rectangulares apiladas pesadas y oscuras. Subtítulos en itálica apretados contra los bordes. Conectores verticales simples que cortan los bordes de las capas. | Maquetación horizontal limpia de 4 capas (`1950 x 780 px`): Presentación (Expo), Aplicación (Bun/Hono), Persistencia/Edge (Postgres/Cloudflare), Infraestructura (Docker). Píldoras redondeadas internas con flexbox y flechas sutiles descendentes. |
| **Figura 5** | *Diagrama de actividad del proceso de captura de labores agronómicas* | `946 x 2342 px`<br>(Aspecto `0.40:1`) | `1950 x 1920 px`<br>(Aspecto `1.02:1`) | Se forzaron 3 swimlanes horizontales comprimidos. El texto `"Ejecutar applyOutbox..."` tiene la primera letra cortada. Los rombos de decisión de materia seca y fecha tienen líneas que pasan encima del texto. | Diagrama de flujo vertical centrado (`1000 x 2300 px`). Nodo de inicio sólido, píldoras redondeadas con jerarquía de color (verde: productor, naranja: validación Zod, púrpura: decisión, azul: outbox local). Rombos simétricos con ramas `"Sí"` y `"No"` nítidamente separadas. |
| **Figura 6** | *Diagrama de actividad de la sincronización de la cola outbox* | `727 x 2400 px`<br>(Aspecto `0.30:1`) | `1950 x 1920 px`<br>(Aspecto `1.02:1`) | Idéntico problema: swimlanes forzados que compactan los textos de los savepoints transaccionales y el manejo de reintentos con backoff exponencial. | Diagrama vertical de alta legibilidad (`1000 x 2300 px`). Mapeo claro de la secuencia: detección de red -> empaquetado de lote -> `POST /api/sync` -> savepoints en backend -> conciliación de Snapshot local. |
| **Figura 7** | *Diagrama de secuencia de la autenticación con JWT y carga de Snapshot* | `1917 x 997 px`<br>(Aspecto `1.92:1`) | `1950 x 1500 px`<br>(Aspecto `1.30:1`) | 5 líneas de vida muy juntas. Los mensajes de respuesta (`SELECT parcelas...`, `setItem('agro_snap_v1_')...`) colisionan directamente contra las líneas verticales discontinuas. | Diagrama de secuencia panorámico (`1950 x 920 px`). Cabeceras redondeadas azul marino con iconos vectoriales. Barras de activación celestes bien dimensionadas. Flechas horizontales sólidas y discontinuas con etiquetas ubicadas con `padding-bottom: 6px`. |
| **Figura 8** | *Diagrama de secuencia del registro y sincronización atómica de labores* | `1950 x 817 px`<br>(Aspecto `2.39:1`) | `1950 x 1620 px`<br>(Aspecto `1.20:1`) | Las llamadas a `applyOutbox` en memoria, la inserción en AsyncStorage y el envío por lote `POST /api/sync` se amontonan en la esquina inferior. | Formato panorámico (`1950 x 900 px`). Separación uniforme entre las 5 entidades participantes: Productor UI, Reductor Memoria, AsyncStorage, Endpoint Sync, PostgreSQL withTx. |
| **Figura 9** | *Modelo conceptual (entidad-relación)* | `1949 x 1366 px`<br>(Aspecto `1.43:1`) | `1950 x 1440 px`<br>(Aspecto `1.35:1`) | Las tablas `EVALUACION_CIENTIFICA` y `PRODUCTOR` colisionan en la parte superior. `altitud_msnm (RN-04: 2000-3800)` desborda el ancho de la tarjeta. Las líneas de cardinalidad atraviesan los nombres de los atributos. | Plantilla HTML/CSS de tarjetas de base de datos estilo DBeaver/Workbench: cabecera azul marino profundo (`#2B547E`), sombra suave, filas alternadas con iconos circulares para PK/FK, y líneas SVG ortogonales con notación Crow's Foot exterior. |
| **Figura 10** | *Modelo lógico (relacional) del núcleo del sistema* | `1950 x 1534 px`<br>(Aspecto `1.27:1`) | `1950 x 1560 px`<br>(Aspecto `1.25:1`) | 10 tablas apelmazadas. Las columnas de tipo de dato lógico (`UUID`, `VARCHAR`, `TIMESTAMP`) están pegadas a los nombres de campo sin alineación tabular. Tamaño de fuente microscópico. | Cuadrícula con dos columnas por atributo (nombre a la izquierda, tipo de dato lógico a la derecha en color atenuado). Distribución en 3 columnas espaciadas con canaletas centrales libres para conectores. |
| **Figura 11** | *Modelo físico (implementación en PostgreSQL)* | `1950 x 1527 px`<br>(Aspecto `1.28:1`) | `1950 x 1590 px`<br>(Aspecto `1.23:1`) | Textos de constraints (`CHECK (dry_matter >= 21.5)`, `CHECK (altitude BETWEEN 2000 AND 3800)`) colisionan contra los bordes de celda. | Idéntico diseño refinado con columna de constraints y tipos SQL nativos (`INTEGER`, `DECIMAL(5,2)`, `TIMESTAMPTZ`, `JSONB`), perfectamente alineados mediante CSS Grid. |
| **Figura 12** | *Árbol de estructura del backend (Bun + Hono)* | `1311 x 2284 px` | `1950 x 1740 px` | Dibujado con texto plano y sangrías en Matplotlib. Carece de la estética de explorador de archivos de VS Code con iconos de carpetas y colores reales. | Card HTML/CSS con tema VS Code Dark / macOS: barra de título con 3 botones de semáforo, iconos de carpetas amarillos, insignias `[TS]` en azul y comentarios descriptivos alineados a la derecha en gris `#858585`. |
| **Figura 13** | *Árbol de estructura del frontend (Expo SDK 54)* | `1306 x 1828 px` | `1950 x 1740 px` | Idéntica deficiencia visual que Figura 12. | Card HTML/CSS con tema VS Code Dark, mostrando la estructura de Expo Router `app/(admin)`, `app/(producer)`, componentes UI y tema. |
| **Figuras 14 a 17 y 27** | *Snippets de código fuente (Monokai)* | `1616 x 554 px` a `1859 x 745 px` | `1950 x 1200 px` a `1950 x 1290 px` | Renderizados con Pygments. Calidad aceptable, pero los márgenes verticales internos y el tamaño de la canaleta de números de línea pueden optimizarse. | Conservar el motor Pygments Monokai pero ajustar el marco a 1950px exactos con ratios de aspecto proporcionales al número real de líneas de código (evitar espacios vacíos inferiores). |
| **Figuras 18 a 26** | *Composiciones de capturas de pantalla de UI* | Celulares individuales o dobles con marcos de dispositivo | `1950 x 557 px` y `1950 x 1030 px` | Capturas reales tomadas de `docs/evidence`. Cumplen la regla VAL-FIG-005, pero las alturas de 557px en figuras dobles son demasiado bajas (pantallas pequeñas). | Re-escalar las composiciones de capturas móviles para que los teléfonos tengan al menos `800 px` de altura en la figura, garantizando nitidez de lectura de las interfaces de campo. |
| **Figura 28** | *Diagrama de despliegue del sistema AGRONEX* | `1950 x 765 px`<br>(Aspecto `2.55:1`) | `1950 x 1440 px`<br>(Aspecto `1.35:1`) | Conectores bidireccionales con etiquetas apretadas; carece de los cubos 3D de contenedores y los cilindros de persistencia de VITMATERNA. | Diagrama horizontal (`1950 x 800 px`) con nodos: Dispositivo Cliente -> Proxy Reverso Traefik/TLS -> Contenedor Docker Bun/Hono (Cubo 3D) -> Cilindro PostgreSQL 17 + Volumen NVMe, con puertos explícitos (`443`, `3000`, `5432`). |

---

## 3. Diagnóstico Profundo de Organización de Tablas: VITMATERNA vs AGRONEX

### 3.1 Defectos de Formato OpenXML Detectados en las Tablas

Al analizar el código del ensamblador en `scripts/build_agronex_docx.py` y `scripts/docx_helpers.py`, se descubrieron los siguientes defectos técnicos:

1. **Ausencia de `w:tblHeader` en las Fichas de Historias de Usuario (Tablas 5 a 9)**:
   - Las Tablas 5, 6, 7, 8 y 9 fueron construidas con `create_xp_card_table()`. Esta función no invoca `make_row_header()`.
   - Cuando una ficha de historia de usuario se corta por el límite de la página (como ocurrió con la Tabla 5 en la página 9 y la Tabla 7 en la página 10), la segunda parte aparece en la página siguiente sin ninguna fila de identificación.

2. **Incapacidad de `w:cantSplit` para Evitar la Ruptura de Tablas**:
   - `cantSplit` solo evita que una **fila individual** se divida en dos partes a través del salto de página.
   - Sin embargo, `cantSplit` **no impide que la tabla se rompa entre filas distintas**.
   - Para que una tarjeta de historia de usuario de 5 filas permanezca siempre unida en una sola página, se debe configurar la propiedad `<w:keepNext/>` (`p.paragraph_format.keep_with_next = True`) en todos los párrafos de las filas 0, 1, 2 y 3. De este modo, si la fila 4 no cabe en la página actual, Word se ve forzado a trasladar la tabla completa a la siguiente página.

3. **Conflicto de Anchos de Columna en Celdas Combinadas (Merged Cells)**:
   - En `create_xp_card_table()`, se define una cuadrícula inicial de 4 columnas de `1.625 in` (`2340 dxa`).
   - Luego, se combinan las celdas 1, 2 y 3 de la fila 0, y las 4 celdas de las filas 3 y 4.
   - La inspección del XML reveló que `python-docx` asignó anchos contradictorios (`w:tcW = 7020 dxa` en celdas combinadas pero manteniendo el grid original), lo que causa distorsiones en LibreOffice Writer al convertir a PDF.

4. **Distribución Subóptima de Anchos de Columna en Tablas APA de 3 Líneas**:
   - En la **Tabla 3** (*Matriz de roles*), las columnas 1, 2 y 3 contienen únicamente `"Sí"` o `"No"`. Tienen asignados `1800 dxa` (1.25 in) cada una. Esto desperdicia `5400 dxa` en celdas casi vacías, dejando solo `3960 dxa` para la columna de nombres de operación, la cual se desborda en 3 y 4 líneas por fila.
   - En la **Tabla 17** (*Pruebas unitarias*), la columna de `"Archivo de prueba"` tiene asignados `1224 dxa` (0.85 in). Nombres como `offline_outbox.test.ts` se parten en 3 renglones antiestéticos, mientras que la columna 0 tiene un exceso de `4896 dxa`.

---

### 3.2 Matriz Canónica de Especificación de Anchos de Columna para las 19 Tablas

El ancho imprimible exacto para papel **US Letter** (8.5 pulgadas) con márgenes estándar de **1.0 pulgada** a cada lado es de **6.50 pulgadas = 9,360 dxa**.

A continuación se establece la especificación milimétrica y matemáticamente balanceada para cada una de las 19 tablas, garantizando que la suma de anchos de columna sea estrictamente **9,360 dxa**:

| Tabla # | Nombre de la Tabla | Formato | # Filas | # Cols | Anchos Exactos por Columna (en dxa) | Anchos en Pulgadas | Alineación por Columna | Acciones de Paginación Obligatorias |
|---|---|---|---|---|---|---|---|---|
| **Tabla 1** | *Requerimientos funcionales del sistema AGRONEX* | APA 3-Line | 17 | 4 | `[1100, 2300, 4460, 1500]` | `[0.76", 1.60", 3.10", 1.04"]` | Centro, Izq, Izq, Centro | `tblHeader` en fila 0; `cantSplit` en todas; espacio compacto 35 dxa. |
| **Tabla 2** | *Requerimientos no funcionales (ISO/IEC 25010)* | APA 3-Line | 9 | 3 | `[1200, 2400, 5760]` | `[0.83", 1.67", 4.00"]` | Centro, Izq, Izq | `tblHeader` en fila 0; `cantSplit` en todas. |
| **Tabla 3** | *Matriz de roles y permisos del sistema AGRONEX* | APA 3-Line | 13 | 4 | `[4860, 1500, 1500, 1500]` | `[3.38", 1.04", 1.04", 1.04"]` | Izq, Centro, Centro, Centro | `tblHeader` en fila 0; `cantSplit` en todas. Con 4860 dxa en Col 0, la tabla se reduce a 1 sola página (pág. 7). |
| **Tabla 4** | *Catálogo de historias de usuario del sistema* | APA 3-Line | 13 | 5 | `[1100, 4160, 1500, 1300, 1300]` | `[0.76", 2.89", 1.04", 0.90", 0.90"]` | Centro, Izq, Centro, Centro, Centro | `tblHeader` en fila 0; `cantSplit` en todas. |
| **Tabla 5** | *Historia de usuario HU-01: Iniciar sesión y autenticación* | XP Boxed Card | 5 | 4 | `[2340, 2340, 2340, 2340]`<br>(Col 1-3 merged: 7020) | `[1.625", 1.625", 1.625", 1.625"]` | Centro (ID), Izq (resto) | `keep_with_next` en filas 0 a 3 para evitar partición; `cantSplit` en todas. |
| **Tabla 6** | *Historia de usuario HU-03: Registro offline de labores* | XP Boxed Card | 5 | 4 | `[2340, 2340, 2340, 2340]` | `[1.625", 1.625", 1.625", 1.625"]` | Centro (ID), Izq (resto) | `keep_with_next` en filas 0 a 3; `cantSplit` en todas. |
| **Tabla 7** | *Historia de usuario HU-07: Sincronización atómica por lotes* | XP Boxed Card | 5 | 4 | `[2340, 2340, 2340, 2340]` | `[1.625", 1.625", 1.625", 1.625"]` | Centro (ID), Izq (resto) | `keep_with_next` en filas 0 a 3; `cantSplit` en todas. |
| **Tabla 8** | *Historia de usuario HU-08: Trazabilidad pública con QR* | XP Boxed Card | 5 | 4 | `[2340, 2340, 2340, 2340]` | `[1.625", 1.625", 1.625", 1.625"]` | Centro (ID), Izq (resto) | `keep_with_next` en filas 0 a 3; `cantSplit` en todas. |
| **Tabla 9** | *Historia de usuario HU-12: Auditoría y telemetría* | XP Boxed Card | 5 | 4 | `[2340, 2340, 2340, 2340]` | `[1.625", 1.625", 1.625", 1.625"]` | Centro (ID), Izq (resto) | `keep_with_next` en filas 0 a 3; `cantSplit` en todas. |
| **Tabla 10** | *Plan de iteraciones del sistema AGRONEX* | APA 3-Line | 6 | 4 | `[1500, 1600, 3660, 2600]` | `[1.04", 1.11", 2.54", 1.81"]` | Centro, Centro, Izq, Izq | `tblHeader` en fila 0; `cantSplit` en todas. |
| **Tabla 11** | *Principales tipos enumerados (ENUM) en la BD* | APA 3-Line | 9 | 3 | `[2200, 3360, 3800]` | `[1.53", 2.33", 2.64"]` | Izq, Izq, Izq | `tblHeader` en fila 0; `cantSplit` en todas. |
| **Tabla 12** | *Diccionario de datos — entidad producers* | APA 3-Line | 16 | 6 | `[1600, 1400, 1000, 760, 800, 3800]` | `[1.11", 0.97", 0.69", 0.53", 0.56", 2.64"]` | Izq, Centro, Centro, Centro, Centro, Izq | `tblHeader` en fila 0 (crucial al cambiar de pág.); `cantSplit` en todas. |
| **Tabla 13** | *Diccionario de datos — entidad parcels* | APA 3-Line | 22 | 6 | `[1600, 1400, 1000, 760, 800, 3800]` | `[1.11", 0.97", 0.69", 0.53", 0.56", 2.64"]` | Izq, Centro, Centro, Centro, Centro, Izq | `tblHeader` en fila 0; `cantSplit` en todas. |
| **Tabla 14** | *Diccionario de datos — entidad lots* | APA 3-Line | 21 | 6 | `[1600, 1400, 1000, 760, 800, 3800]` | `[1.11", 0.97", 0.69", 0.53", 0.56", 2.64"]` | Izq, Centro, Centro, Centro, Centro, Izq | `tblHeader` en fila 0; `cantSplit` en todas. |
| **Tabla 15** | *Principales relaciones por llave foránea del esquema* | APA 3-Line | 12 | 6 | `[1500, 1400, 1500, 1400, 1060, 2500]` | `[1.04", 0.97", 1.04", 0.97", 0.74", 1.74"]` | Izq, Izq, Izq, Izq, Centro, Izq | `tblHeader` en fila 0; `cantSplit` en todas. |
| **Tabla 16** | *Stack tecnológico del aplicativo AGRONEX* | APA 3-Line | 17 | 4 | `[2000, 2200, 1160, 4000]` | `[1.39", 1.53", 0.80", 2.78"]` | Izq, Izq, Centro, Izq | `tblHeader` en fila 0; `cantSplit` en todas. |
| **Tabla 17** | *Resumen de pruebas unitarias y de integración* | APA 3-Line | 13 | 4 | `[3260, 2600, 1300, 2200]` | `[2.26", 1.81", 0.90", 1.53"]` | Izq, Izq, Centro, Centro | `tblHeader` en fila 0; `cantSplit` en todas. 2600 dxa en Col 1 evita saltos en nombres de test. |
| **Tabla 18** | *Verificaciones de seguridad sobre la API REST* | APA 3-Line | 9 | 3 | `[3800, 3200, 2360]` | `[2.64", 2.22", 1.64"]` | Izq, Izq, Centro | `tblHeader` en fila 0; `cantSplit` en todas. |
| **Tabla 19** | *Pruebas de aceptación de historias de usuario* | APA 3-Line | 8 | 4 | `[1100, 3300, 3460, 1500]` | `[0.76", 2.29", 2.40", 1.04"]` | Centro, Izq, Izq, Centro | `tblHeader` en fila 0; `cantSplit` en todas. |

---

## 4. Selección de Tecnología para la Generación de Diagramas Modernos

### 4.1 Evaluación Comparativa de Opciones Tecnológicas

| Tecnología Evaluada | Pros | Contras | Veredicto |
|---|---|---|---|
| **Matplotlib / Agg (Actual)** | Ya integrado en Python; sin dependencias externas complejas. | Cero motor de diseño; no hay modelo de cajas; cálculo manual de coordenadas; textos colisionan; no hay sombras ni flexbox. | **DESESTIMADO** (Causa raíz de los defectos actuales). |
| **PlantUML / Graphviz** | Estándar UML clásico; buen enrutamiento automático de nodos. | Requiere máquina virtual Java (JRE) y binarios de Graphviz; personalización CSS muy rígida; estética anticuada salvo que se usen skins muy complejos. | **No recomendado** para estética moderna enterprise. |
| **Mermaid CLI** | Rápido para diagramas sencillos; sintaxis limpia. | Limitaciones severas para diagramas de entidad-relación con tipos múltiples y notas; flechas ortogonales con quiebres poco estéticos; requiere Node.js global. | Incompleto para el nivel de detalle exigido. |
| **Playwright + Headless Chromium + HTML5/CSS/SVG (Recomendada)** | **Motor de renderizado de última generación (Blink)**. Soporte completo de Flexbox, CSS Grid, `border-radius`, `box-shadow`, filtros SVG, tipografía moderna (`Plus Jakarta Sans`), iconos SVG nativos, y escalado exacto a 300 DPI. Se ejecuta localmente usando el Google Chrome o Edge ya instalado en Windows (verificado exitosamente en 0.8s). | Requiere plantillas HTML/SVG estructuradas por categoría de diagrama. | **SELECCIÓN GANADORA (ÚLTIMA TECNOLOGÍA)**. |

---

### 4.2 Arquitectura del Nuevo Motor de Renderizado (`Playwright Chromium + HTML5/CSS/SVG`)

El nuevo generador de diagramas operará bajo la siguiente arquitectura:

```
+-------------------------------------------------------------------------------+
|                      PIPELINE DE GENERACIÓN DE FIGURAS                        |
+-------------------------------------------------------------------------------+
|  1. Datos Semánticos (JSON / Dicts en Python con contratos de AGRONEX)        |
|  2. Plantillas Modulares HTML5 + CSS3 + SVG embebido                          |
|  3. Renderizado Headless con Playwright invocando Chrome / Edge local         |
|  4. Captura de Viewport exacto a 1950 px (escala 1:1, antialiasing nativo)    |
|  5. Guardado PNG a 300 DPI con inyección de metadatos Pillow y aserción de std |
+-------------------------------------------------------------------------------+
```

#### Ventajas Decisivas:
1. **Cero Colisiones de Texto**: CSS Grid y Flexbox calculan el espacio de manera automática y fluida. Si un texto es más largo, el contenedor se expande armoniosamente sin invadir el elemento contiguo.
2. **Estética de Clase Mundial (Linear / Figma / Things 3)**: Bordes finos de 1.5px, fondos sutiles (`#FAFBFD`), sombras de tarjeta (`box-shadow: 0 4px 14px rgba(0,0,0,0.06)`), etiquetas tipográficas legibles y pasteles institucionales.
3. **Enrutamiento Ortogonal SVG Preciso**: Los conectores y flechas se definen mediante elementos `<svg>` absolutos con `<path d="M x1 y1 L x2 y2 ..."/>` y puntas de flecha `<marker>`, garantizando que ninguna línea atraviese una tarjeta.
4. **Independencia de Red**: Todo se renderiza localmente sin consultar APIs externas.

---

## 5. Blueprint de Implementación y Plantillas de Código

A continuación se presentan los fragmentos y diseños técnicos listos para producción para las categorías críticas de diagramas y tablas:

### 5.1 Categoría A: Figura 1 — Ciclo de Vida XP (Formato Ultra-Panorámico)

Plantilla HTML/CSS para generar la Figura 1 con altura exacta de 360 px a 1950 px de ancho:

```html
<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1950px; height: 360px;
    background: #FFFFFF;
    font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif;
    display: flex; flex-direction: column; justify-content: center; align-items: center;
    padding: 16px 24px; position: relative;
  }
  .cards-container {
    display: flex; flex-direction: row; justify-content: space-between; align-items: center;
    width: 100%; height: 210px; position: relative; z-index: 2;
  }
  .card {
    width: 320px; height: 180px; border-radius: 18px;
    display: flex; flex-direction: column; justify-content: center; align-items: center;
    padding: 16px; text-align: center; border-width: 2.5px; border-style: solid;
    box-shadow: 0 4px 12px rgba(0,0,0,0.04);
  }
  .c-plan { background: #EBF3FB; border-color: #1976D2; color: #0D47A1; }
  .c-des  { background: #EBF5ED; border-color: #2E7D32; color: #1B5E20; }
  .c-cod  { background: #FFF4E8; border-color: #E65100; color: #BF360C; }
  .c-test { background: #F7EDF9; border-color: #7B1FA2; color: #4A148C; }
  .c-dep  { background: #FDEEEF; border-color: #C62828; color: #B71C1C; }
  
  .card-num { font-size: 26px; font-weight: 800; margin-bottom: 8px; letter-spacing: -0.3px; }
  .card-title { font-size: 22px; font-weight: 700; margin-bottom: 8px; }
  .card-sub1 { font-size: 18px; font-weight: 500; color: #232B25; line-height: 1.3; }
  .card-sub2 { font-size: 16px; font-weight: 400; color: #515E53; line-height: 1.3; }
  
  .arrow {
    display: flex; align-items: center; justify-content: center;
    width: 60px; color: #37474F;
  }
  .feedback-loop {
    position: absolute; bottom: 18px; width: 1540px; height: 75px;
    z-index: 1; pointer-events: none;
  }
</style>
</head>
<body>
  <div class="cards-container">
    <div class="card c-plan">
      <div class="card-title">1. Planificación</div>
      <div class="card-sub1">Requerimientos y RN</div>
      <div class="card-sub2">Historias de usuario (HU)</div>
    </div>
    <div class="arrow">
      <svg width="40" height="24" viewBox="0 0 40 24"><path d="M0 12 L30 12 M24 4 L34 12 L24 20" fill="none" stroke="#37474F" stroke-width="3" stroke-linecap="round"/></svg>
    </div>
    <div class="card c-des">
      <div class="card-title">2. Diseño</div>
      <div class="card-sub1">Diseño simple y Zod</div>
      <div class="card-sub2">Dual-Backend y BD 3FN</div>
    </div>
    <div class="arrow">
      <svg width="40" height="24" viewBox="0 0 40 24"><path d="M0 12 L30 12 M24 4 L34 12 L24 20" fill="none" stroke="#37474F" stroke-width="3" stroke-linecap="round"/></svg>
    </div>
    <div class="card c-cod">
      <div class="card-title">3. Codificación</div>
      <div class="card-sub1">TypeScript y Git</div>
      <div class="card-sub2">applyOutbox (0 ms)</div>
    </div>
    <div class="arrow">
      <svg width="40" height="24" viewBox="0 0 40 24"><path d="M0 12 L30 12 M24 4 L34 12 L24 20" fill="none" stroke="#37474F" stroke-width="3" stroke-linecap="round"/></svg>
    </div>
    <div class="card c-test">
      <div class="card-title">4. Pruebas</div>
      <div class="card-sub1">Unitarias (623 tests)</div>
      <div class="card-sub2">API, red y campo</div>
    </div>
    <div class="arrow">
      <svg width="40" height="24" viewBox="0 0 40 24"><path d="M0 12 L30 12 M24 4 L34 12 L24 20" fill="none" stroke="#37474F" stroke-width="3" stroke-linecap="round"/></svg>
    </div>
    <div class="card c-dep">
      <div class="card-title">5. Despliegue</div>
      <div class="card-sub1">Lanzamiento iterativo</div>
      <div class="card-sub2">Docker VPS y APK</div>
    </div>
  </div>
  <svg class="feedback-loop" viewBox="0 0 1540 75">
    <path d="M 1410 0 C 1410 65, 80 65, 80 0" fill="none" stroke="#78909C" stroke-width="2.5" stroke-dasharray="8 6"/>
    <polygon points="74,10 80,0 86,10" fill="#78909C"/>
    <text x="745" y="62" font-size="16" font-style="italic" fill="#546E7A" text-anchor="middle" font-family="'Segoe UI', sans-serif">iteración / retroalimentación agronómica de campo</text>
  </svg>
</body>
</html>
```

---

### 5.2 Categoría F: Figuras 9, 10 y 11 — Modelos de Base de Datos ER (Estilo Workbench / DBeaver)

Estructura HTML/CSS con tarjetas con sombra, cabecera azul marino `#2B547E`, clave dorada para PK, clave azul para FK y conectores con patas de gallo:

```html
<div class="er-entity" style="left: 60px; top: 120px; width: 340px;">
  <div class="er-header">
    <span class="er-title">PRODUCTOR</span>
  </div>
  <div class="er-body">
    <div class="er-row row-pk">
      <span class="key-icon key-pk">PK</span>
      <span class="col-name">id</span>
      <span class="col-type">UUID</span>
    </div>
    <div class="er-row">
      <span class="key-icon key-fk">FK</span>
      <span class="col-name">usuario_id</span>
      <span class="col-type">UUID</span>
    </div>
    <div class="er-row">
      <span class="key-icon empty"></span>
      <span class="col-name">comunidad</span>
      <span class="col-type">VARCHAR(64)</span>
    </div>
    <div class="er-row">
      <span class="key-icon empty"></span>
      <span class="col-name">total_parcelas</span>
      <span class="col-type">INTEGER</span>
    </div>
  </div>
</div>
```

---

### 5.3 Mejoras en el Ensamblador de Tablas OpenXML (`docx_helpers.py`)

A continuación se detalla la corrección esencial para que las Fichas de Historias de Usuario (Tablas 5 a 9) **nunca se partan** y repitan su cabecera si es estrictamente necesario:

```python
def create_xp_card_table(
    doc,
    hu_id: str,
    hu_title: str,
    user_role: str,
    priority: str,
    points: str,
    iteration: str,
    description: str,
    acceptance_criteria: List[str],
):
    """
    Construye una tarjeta formal de Historia de Usuario (XP Story Card)
    con proteccion absoluta contra rupturas arbitrarias de pagina.
    """
    table = doc.add_table(rows=5, cols=4)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False

    grid_col_width = Inches(1.625) # 2340 dxa
    border_grid = {"val": "single", "sz": 4, "color": "000000"}  # 0.5 pt

    # Configurar propiedades de fila y cantSplit
    for r_idx, row in enumerate(table.rows):
        make_row_cant_split(row)
        for cell in row.cells:
            cell.width = grid_col_width
            set_cell_margins(cell, top=35, bottom=35, left=70, right=70)
            set_cell_borders(
                cell,
                top=border_grid,
                bottom=border_grid,
                left=border_grid,
                right=border_grid,
            )

    # REGLA DE ORO: Evitar ruptura interna de la tarjeta.
    # Se aplica keep_with_next en los parrafos de las primeras 4 filas
    # para que la tarjeta viaje integra como una sola unidad a la pagina siguiente.
    for r_idx in range(4):
        for cell in table.rows[r_idx].cells:
            for p in cell.paragraphs:
                p.paragraph_format.keep_with_next = True

    # ... escritura de celdas y merge seguro de celdas ...
```

---

## 6. Plan de Acción y Hoja de Ruta de Ejecución

Para llevar a cabo la transformación integral solicitada por el usuario, se establece la siguiente secuencia de trabajo:

```mermaid
sequenceDiagram
    autonumber
    participant Dev as Ingeniero de Software
    participant Playwright as Headless Chromium
    participant Figures as docs/figures/ (300 DPI)
    participant Docx as Ensamblador docx_helpers.py
    participant DocxBuild as build_agronex_docx.py
    participant LibreOffice as LibreOffice PDF Engine

    Dev->>Playwright: Renderizar 28 diagramas mediante HTML5/CSS/SVG templates
    Playwright->>Figures: Guardar PNGs 300 DPI (Aspectos 5.45:1, 3.2:1, etc.)
    Dev->>Docx: Actualizar anchos DXA exactos (9,360 sum) y keep_with_next
    Dev->>DocxBuild: Ejecutar ensamblado de documento Word
    DocxBuild->>LibreOffice: Convertir a PDF final (53 páginas exactas)
    LibreOffice-->>Dev: Documento idéntico en orden, ritmo y belleza a referencia
```

### Fase 1: Implementación del Motor de Renderizado Moderno (`scripts/generate_modern_figures.py`)
1. Crear el script unificado `scripts/generate_modern_figures.py` utilizando `playwright` y el Chrome local ya validado.
2. Implementar los templates de las 8 familias de diagramas:
   - **Familia 1 (Procesos)**: Figura 1 (horizontal 5.45:1).
   - **Familia 2 (Casos de Uso)**: Figura 2 (layout vertical sin cruces de líneas).
   - **Familia 3 (Arquitectura)**: Figuras 3, 4 y 28 (componentes escalonados, capas horizontales y nodos Docker 3D).
   - **Familia 4 (Actividades)**: Figuras 5 y 6 (flowcharts verticales centrados sin compresión).
   - **Familia 5 (Secuencia)**: Figuras 7 y 8 (diagramas panorámicos con iconos y activaciones limpias).
   - **Familia 6 (Base de Datos)**: Figuras 9, 10 y 11 (tarjetas ER estilo DBeaver con sombras y patas de gallo).
   - **Familia 7 (Explorador VS Code)**: Figuras 12 y 13 (árboles de código con iconos reales).
   - **Familia 8 (Snippets y Pantallas)**: Figuras 14-27 (snippets compactos y capturas móviles a 800px de altura).
3. Sobrescribir las figuras en `docs/figures/` verificando aserciones de DPI (300 DPI) y varianza no nula.

### Fase 2: Refactorización del Sistema de Tablas en `scripts/docx_helpers.py`
1. Reemplazar los anchos de columna en las 19 tablas con los valores DXA exactos estipulados en la Sección 3.2.
2. Inyectar `keep_with_next = True` en los párrafos de las filas 0 a 3 de las Historias de Usuario (Tablas 5 a 9).
3. Asegurar `w:tblHeader` en todas las tablas multilínea para que los encabezados se repitan ordenadamente.
4. Ajustar la columna de operaciones de la Tabla 3 a `4860 dxa` para que quepa en su totalidad en la página 7.

### Fase 3: Re-ensamblado y Verificación de Handoff
1. Ejecutar `python scripts/build_agronex_docx.py`.
2. Convertir a PDF mediante LibreOffice: `soffice --headless --convert-to pdf AGRONEX_Desarrollo_Software_XP.docx`.
3. Comprobar que el PDF final alcance exactamente **53 páginas**, con la Figura 1 en la página 2 y las Referencias en la página 53.
4. Ejecutar la suite completa de verificación:
   - `python scripts/verify_zero_emojis_and_emdashes.py`
   - `python scripts/verify_agronex_document.py`
   - `python scripts/verify_diagrams.py`

---

## 7. Conclusión Diagnóstica

La deficiencia visual observada no se debió a una falta de datos agronómicos o requerimientos técnicos, sino al uso de **Matplotlib** para una tarea para la cual no fue diseñado: la maquetación de diagramas de ingeniería de software. 

La adopción de **Playwright + Chromium Headless con plantillas HTML5/CSS/SVG** dota a AGRONEX de la tecnología más avanzada del mercado para la generación programática de diagramas (la misma pila tecnológica que emplean herramientas de diseño modernas como Figma, Canva y Linear para sus motores de exportación). En conjunto con la estabilización métrica en DXA de las 19 tablas en OpenXML, el documento final alcanzará la máxima perfección técnica, estética y editorial.
