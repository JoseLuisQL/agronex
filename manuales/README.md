# Modulo de Manuales Oficiales de Usuario de AGRONEX

Documentacion tecnica y operativa del modulo de generacion, anotacion, compilacion y aseguramiento de la calidad de los manuales oficiales de usuario del sistema AGRONEX para palto Hass en el distrito de Andarapa (Andahuaylas, Apurimac, Peru).

---

## 1. Descripcion de los Documentos Generados

El modulo compila dos manuales independientes y completos, orientados especificamente a los dos perfiles de usuario del sistema bajo la metodologia de diseno Andean Botanical Precision:

### 1.1 Manual de Usuario del Productor Agricola (Plataforma Movil)
- **Archivos**:
  - `manuales/Manual_Usuario_Productor.docx` (Documento nativo editable en Microsoft Word OpenXML)
  - `manuales/Manual_Usuario_Productor.pdf` (Documento final exportado via Word COM Automation)
- **Perfil de Usuario**: Productor agricola de palto Hass en comunidades campesinas de Andarapa (Huancas, Chuspi, Tullpay, Illanya, Andarapa Centro).
- **Plataforma y Resolucion de Capturas**: 100% movil (smartphone vertical en viewport estandar de 390 x 844 px, Android / Web PWA).
- **Extension y Metricas**:
  - 23 paginas continuas sin paginas en blanco.
  - 14 capturas de pantalla reales anotadas con 4 llamadas tecnicas por imagen (56 llamadas en total).
  - 3 tablas formales y 4,591 palabras de redaccion tecnica y operativa.
- **Contenido Tematico**:
  1. Portada formal y control de versiones del documento.
  2. Indice general (TOC) y lista de figuras (TOF) generados mediante campos dinamicos.
  3. Introduccion y proposito del cuaderno de campo digital en zonas de conectividad nula o intermitente.
  4. Acceso y autenticacion con DNI y contrasena (con soporte de boton de acceso rapido demo).
  5. Navegacion del panel principal, tarjeta de lote activo, telemetria meteorologica en tiempo real de Andarapa y barra inferior fija de navegacion (5 pestanas).
  6. Ficha tecnica del lote, georreferenciacion WGS84, altitud reglamentaria RN-04 y pasaporte QR inmutable RN-01.
  7. Procedimiento guiado paso a paso para el registro de las 7 labores agronomicas (cosecha, riego, abonamiento, poda, control fitosanitario, deshierbe y analisis foliar), validacion de fecha no futura (RN-02) y validacion estricta de materia seca minima de 21.5% para destino de exportacion (RN-03).
  8. Funcionamiento de la cola local sin conexion (Outbox), persistencia en AsyncStorage particionada por DNI y sincronizacion con cero latencia visual (0 ms).
  9. Gestion del perfil de usuario, configuracion y procedimiento de cierre seguro de sesion.
  10. Catalogo de mensajes del sistema, preguntas frecuentes (FAQ) y glosario agronomico.

### 1.2 Manual de Usuario del Administrador (Consola Territorial y Cientifica)
- **Archivos**:
  - `manuales/Manual_Usuario_Administrador.docx` (Documento nativo editable en Microsoft Word OpenXML)
  - `manuales/Manual_Usuario_Administrador.pdf` (Documento final exportado via Word COM Automation)
- **Perfil de Usuario**: Administrador de la Consola Territorial, ingeniero agronomo directivo o investigador cientifico.
- **Plataforma y Resolucion de Capturas**: Escritorio / Web Widescreen (viewport estandar de 1440 x 900 px).
- **Extension y Metricas**:
  - 36 paginas continuas sin paginas en blanco.
  - 13 capturas de pantalla reales anotadas con 4 llamadas tecnicas por imagen (52 llamadas en total).
  - 26 tablas tecnicas y 6,958 palabras de redaccion tecnica y operativa.
- **Contenido Tematico**:
  1. Portada formal, control de versiones y aprobaciones institucionales.
  2. Indice general y lista de figuras con actualizacion automatica de campos OpenXML.
  3. Introduccion a la Consola Territorial y gobernanza de datos agricolas.
  4. Acceso y autenticacion administrativa con cifrado y politicas de seguridad.
  5. Consola Territorial y Panel General: KPIs ejecutivos, distribucion territorial y modulo de auditoria de campo en tiempo real.
  6. Gestion integral del Padron de Productores Agricolas (alta, edicion, busqueda textual y filtros por comunidad).
  7. Catastro y georreferenciacion de parcelas con validacion altitudinal obligatoria de 2,000 a 3,800 m s.n.m. (RN-04).
  8. Administracion de lotes agronomicos y pasaportes digitales con codigo QR bidimensional ISO/IEC 18004 inmutable (RN-01).
  9. Control de usuarios del sistema y gobernanza de roles (RBAC: admin vs productor).
  10. Modulo de Investigacion Cientifica: Instrumentos de evaluacion Pretest y Postest (muestra N=14), matrices de datos SPSS y exportacion XLSX.
  11. Configuracion del Sistema: Conmutacion de entorno (Pruebas vs Produccion Limpia), modo mantenimiento tecnico (HTTP 503 con resguardo de outbox) y telemetria en tiempo real (PostgreSQL 17, Bun 1.3.6).
  12. Trazabilidad publica (`/trace/[token]`) y auditoria de evidencias fotograficas en campo.
  13. Seguridad, cierre de sesion seguro, catalogo de mensajes del sistema, preguntas frecuentes (FAQ) y glosario integral de terminos.

---

## 2. Estructura del Directorio

```
manuales/
├── Manual_Usuario_Productor.docx          # Manual editable del Productor (Word OpenXML)
├── Manual_Usuario_Productor.pdf           # Manual final del Productor (PDF 23 paginas)
├── Manual_Usuario_Administrador.docx      # Manual editable del Administrador (Word OpenXML)
├── Manual_Usuario_Administrador.pdf       # Manual final del Administrador (PDF 36 paginas)
├── README.md                              # Documentacion tecnica y operativa del modulo
├── capturas/                              # Repositorio de capturas organizadas por rol
│   ├── admin/
│   │   ├── annotations.json               # Coordenadas y etiquetas de llamadas de escritorio
│   │   ├── raw/                           # 13 capturas originales a 1440x900 px
│   │   └── annotated/                     # 13 capturas procesadas con recuadros y llamadas
│   └── productor/
│       ├── annotations.json               # Coordenadas y etiquetas de llamadas moviles
│       ├── raw/                           # 14 capturas originales a 390x844 px
│       └── annotated/                     # 14 capturas procesadas con recuadros y llamadas
├── rendered/                              # Renderizado de paginas PDF para control de calidad
│   ├── admin/                             # page-01.png a page-36.png (150 DPI)
│   └── productor/                         # page-01.png a page-23.png (150 DPI)
└── scripts/                               # Herramientas de captura, anotacion, ensamble y test
    ├── annotate.py                        # Motor de dibujo de recuadros y marcadores tecnicos
    ├── build_admin.py                     # Compilador DOCX del manual de administrador
    ├── build_productor.py                 # Compilador DOCX del manual de productor
    ├── capture_admin.py                   # Automatizacion Playwright de capturas de escritorio
    ├── check_callouts.py                  # Verificador de coherencia de llamadas
    ├── check_layout_quality.py            # Inspector de paginas en blanco y maquetacion
    ├── check_styles.py                    # Verificador de estilos OpenXML
    ├── comprehensive_test.py              # Suite integral de aserciones de validacion
    ├── dump_headings.py                   # Extractor de jerarquia de titulos
    ├── inspect_fields.py                  # Analizador de campos dinamicos TOC/TOF/PAGE
    ├── inspect_pages_1_to_4.py            # Inspeccion de portadas e indices
    ├── inspect_pdf.py                     # Analizador de paginas y texto en PDF
    ├── inspect_rendered_pages_deep.py     # Inspeccion profunda de pixeles renderizados
    ├── render_pdf.py                      # Conversor Word COM a PDF y renderizador PNG
    ├── verify_annotated_pixels.py         # Verificador visual de trazos de anotacion
    ├── verify_manuals.py                  # Test de higiene (sin emojis, em-dash, ni secretos)
    └── verify_terminology_and_hygiene.py  # Auditoria de terminologia agronomica y ortotipografia
```

---

## 3. Requisitos y Dependencias del Entorno

Para compilar, anotar y validar los manuales se requiere un entorno Windows con Python 3.10+ y Microsoft Word:

### 3.1 Dependencias de Python
Instalar las dependencias requeridas en el entorno Python:
```bash
pip install python-docx Pillow PyMuPDF pywin32 playwright numpy
```

- **`python-docx`**: Creacion y estructuracion programatica de documentos Word OpenXML (`w:tcBorders`, `w:shd`, `w:fldSimple`, `w:instrText`).
- **`Pillow` (PIL)**: Carga y composicion grafica de recuadros tecnicos y marcadores circulares numerados de alto contraste.
- **`PyMuPDF` (`fitz`)**: Lectura estructural de documentos PDF y renderizado rapido de paginas a 150 DPI en imagenes PNG para control de calidad visual.
- **`pywin32` (`win32com.client`)**: Automatizacion de Microsoft Word COM para actualizacion de campos dinamicos (`TablesOfContents`, `TablesOfFigures`, `Fields.Update`) y exportacion nativa a PDF.
- **`playwright`**: Automatizacion del navegador Chromium para captura de pantallas a resoluciones estrictas (1440x900 px y 390x844 px).
- **`numpy`**: Procesamiento de matrices de pixeles en `check_layout_quality.py` para la deteccion de paginas en blanco.

### 3.2 Software del Sistema
- **Microsoft Word 2016 o superior** (o Microsoft 365) instalado localmente en Windows para permitir la automatizacion via interfaz COM (`win32com.client`).
- **Frontend y Backend de AGRONEX** en ejecucion local si se desea recapturar pantallas vivas (`capture_admin.py` requiere el frontend web activo en `http://localhost:3101` o el puerto configurado).

---

## 4. Instrucciones Paso a Paso del Flujo de Trabajo

El flujo de trabajo es completamente determinista y reproducible:

```
+------------------+     +------------------+     +------------------+
| 1. Captura       | --> | 2. Anotacion     | --> | 3. Compilacion   |
| (Playwright)     |     | (Pillow)         |     | (python-docx)    |
| capture_admin.py |     | annotate.py      |     | build_admin.py   |
|                  |     |                  |     | build_productor  |
+------------------+     +------------------+     +------------------+
                                                           |
                                                           v
+------------------+     +------------------+     +------------------+
| 5. Validacion    | <-- | 4b. Render PNG   | <-- | 4a. Word COM     |
| (Tests Calidad)  |     | (PyMuPDF)        |     | (Export PDF)     |
| verify_manuals   |     | render_pdf.py    |     | render_pdf.py    |
| check_layout     |     +------------------+     +------------------+
+------------------+
```

### Paso 1: Ejecutar Capturas de Pantalla
Para capturar de forma automatizada las vistas de la consola administrativa de escritorio:
```bash
read -s -p "Contrasena administrativa provisionada: " AGRONEX_ADMIN_PASSWORD; echo
export AGRONEX_ADMIN_PASSWORD
python manuales/scripts/capture_admin.py
```
Este script inicializa Playwright sobre Chromium, configura el viewport en 1440x900 px, inicia sesion con la contrasena administrativa explícitamente provisionada en `AGRONEX_ADMIN_PASSWORD`, descarta guias interactivas y almacena las 13 imagenes sin alterar en `manuales/capturas/admin/raw/`. No existe contrasena por defecto en el script.

### Paso 2: Anotar Imagenes con Recuadros Tecnicos y Marcadores
Aplica los recuadros de delimitacion y las insignias circulares numeradas sobre las imagenes crudas basandose en las coordenadas de `annotations.json`:
```bash
# Anotar todos los roles (Productor y Administrador)
python manuales/scripts/annotate.py all

# O anotar un rol especifico
python manuales/scripts/annotate.py admin
python manuales/scripts/annotate.py productor
```
Las imagenes anotadas se guardan en `manuales/capturas/<rol>/annotated/`.

### Paso 3: Compilar los Manuales DOCX
Ejecuta la generacion de los archivos OpenXML con estilos formales, tablas tecnicas y referencias cruzadas:
```bash
# Compilar Manual del Productor (Plataforma Movil)
python manuales/scripts/build_productor.py

# Compilar Manual del Administrador (Consola Territorial)
python manuales/scripts/build_admin.py
```
Archivos generados:
- `manuales/Manual_Usuario_Productor.docx`
- `manuales/Manual_Usuario_Administrador.docx`

### Paso 4: Exportar a PDF y Renderizar Paginas
Abre Microsoft Word en segundo plano via interfaz COM, actualiza los campos de tabla de contenido, lista de figuras y paginacion, genera los archivos PDF y renderiza cada pagina a PNG a 150 DPI:
```bash
# Procesar ambos manuales
python manuales/scripts/render_pdf.py all

# O procesar un manual individual
python manuales/scripts/render_pdf.py admin
python manuales/scripts/render_pdf.py productor
```
Archivos generados:
- `manuales/Manual_Usuario_Productor.pdf` (23 paginas) y `manuales/rendered/productor/page-*.png`
- `manuales/Manual_Usuario_Administrador.pdf` (36 paginas) y `manuales/rendered/admin/page-*.png`

### Paso 5: Ejecutar los Tests de Calidad Editorial
Ejecutar la suite de auditoria y verificacion de calidad:

```bash
# 1. Verificacion de higiene textual (sin emojis, sin em-dashes, sin secretos) y estructura de secciones
python manuales/scripts/verify_manuals.py

# 2. Verificacion de maquetacion visual (ausencia de paginas en blanco y analisis de densidad)
python manuales/scripts/check_layout_quality.py

# 3. Bateria exhaustiva de aserciones tecnicas
python manuales/scripts/comprehensive_test.py
```

---

## 5. Resumen de Directivas de Diseno y Calidad Editorial Cumplidas

Los manuales de usuario han sido creados respetando de forma estricta las normas del proyecto:

1. **Politica Estricta de Cero Emojis (Norma 7 de AGENTS.md)**:
   - Prohibicion total de cualquier caracter emoji en textos, tablas, cabeceras, pies de pagina o descripciones de figuras.
   - La informacion se transmite exclusivamente mediante redaccion tecnica clara y simbologia vectorial formal en las capturas.

2. **Politica Estricta de Cero Em-Dashes**:
   - Prohibicion total del caracter de guion largo (em-dash, codigo Unicode U+2014).
   - Uso exclusivo de guiones normales (`-`), dos puntos o parentesis para incisos y aclaraciones tecnicas.

3. **Formato Nativo de Microsoft Word con Estilos Formales**:
   - Estructura basada en estilos tipograficos estandar (`Heading 1`, `Heading 2`, `Normal`, `Table Grid`).
   - Paleta cromatica Andean Botanical Precision: Verde institucional (`#1F6B43`), Verde bosque profundo (`#0C3B24`), Azul tecnico (`#2E6CB5`), Carbon andino (`#232B25`), Neutro suave (`#F1F4F1`) y Carmesi de llamada (`#DC2626`).
   - Tablas tecnicas con bordes hairline de 1px/0.5pt, sombreado sutil en cabeceras y margenes internos de celda (padding) para maxima legibilidad.

4. **Campos Dinamicos y Paginacion Oficial**:
   - Tabla de contenido dinamica (`TOC \o "1-3" \h \z \u`).
   - Lista de figuras dinamica (`TOC \c "Figura" \h \z \u`).
   - Numeracion de pagina dinamica con formato `Pagina X de Y` (`PAGE` / `NUMPAGES`).
   - Encabezados y pies de pagina diferenciados con advertencias de confidencialidad y control de revision.

5. **Anotaciones Tecnicas y Referenciacion en Texto**:
   - Cada figura cuenta con 4 llamadas numeradas correlativas `[1]`, `[2]`, `[3]`, `[4]` correspondientes a elementos clave de la interfaz.
   - Cada figura va acompanada de una tabla explicativa detallando el elemento, la accion del usuario y la regla del sistema asociada.

6. **Seguridad y Confidencialidad**:
   - Cero secretos expuestos: no se incluyen contrasenas reales de produccion, secretos JWT ni cadenas de conexion a base de datos.
   - Las contrasenas en capturas de pantalla de inicio de sesion se encuentran enmascaradas con caracteres bullet (`••••••••`).
