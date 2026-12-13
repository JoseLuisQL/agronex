# DESIGN.md - AGRONEX Enterprise Agritech Design System (Andean Clarity System)

Este documento es la especificación canónica del sistema visual **Andean Clarity System** de **AGRONEX**. Reemplaza la calibración anterior de Andean Botanical Precision y gobierna las pantallas del productor, la consola administrativa y el portal público de trazabilidad.

---

## 1. Tesis y Dirección Visual

AGRONEX convierte el folio de campo andino en un sistema operativo de trabajo agrícola. Cada labor, estado y evidencia se representa como una **placa visual clara**, nunca como decoración ni como una tarjeta genérica de SaaS.

La dirección aprobada es **Equilibrio General**:

- pictogramas grandes y consistentes para usuarios con baja alfabetización;
- lenguaje simple y acciones dominantes inequívocas en campo;
- densidad informativa suficiente para administradores y lectores técnicos;
- superficies planas y precisas, bordes hairline, sombras casi nulas;
- numeración tabular para kilos, jabas, altitud, materia seca, fechas y sincronización;
- simetría estricta entre modo claro y modo oscuro.

---

## 2. Reglas Inmutables de Interfaz

1. **Cero emojis**: prohibidos en pantallas, botones, badges, modales, mensajes, estados vacíos y documentación visual de producto.
2. **Cero guiones largos**: prohibido el carácter em-dash en textos de interfaz. Usar guion normal, dos puntos o paréntesis.
3. **Iconografía vectorial**: usar el componente `Icon` basado en Lucide con `strokeWidth: 1.5` y las placas semánticas del sistema.
4. **Cero colores ad-hoc**: todo color proviene de `useTheme()` y `src/theme/colors.ts`; no escribir hexadecimales en pantallas ni componentes.
5. **Accesibilidad de campo**: objetivos táctiles mínimos de 44 px, preferentemente 56 a 72 px para acciones primarias agrícolas.
6. **Alto contraste solar**: texto principal y acciones deben mantener contraste WCAG AA o AAA según su jerarquía.
7. **Motion con intención**: micro-interacciones en el hilo de UI con Reanimated. Si `useReducedMotion()` está activo, las transiciones se colapsan a cambios instantáneos.
8. **Verdad operativa**: no fabricar evidencias, certificaciones, sellos oficiales, métricas ni estados de sincronización.

---

## 3. Tokens del Sistema (`expo/src/theme/`)

### 3.1 Neutros Andean Clarity

| Token | Hex | Uso principal |
|---|---:|---|
| `NeutralPalette[50]` | `#F5F7F4` | canvas claro y texto principal oscuro invertido |
| `NeutralPalette[100]` | `#F9FAF8` | superficie sutil clara |
| `NeutralPalette[200]` | `#E0E5DE` | borde hairline claro |
| `NeutralPalette[300]` | `#C7D0C6` | borde fuerte claro |
| `NeutralPalette[400]` | `#C8D1CB` | texto secundario oscuro |
| `NeutralPalette[500]` | `#9AA69F` | texto auxiliar oscuro |
| `NeutralPalette[600]` | `#5B675F` | texto atenuado claro |
| `NeutralPalette[700]` | `#34413A` | texto secundario claro |
| `NeutralPalette[800]` | `#26312B` | borde oscuro |
| `NeutralPalette[900]` | `#15201A` | texto principal claro y superficie oscura |
| `NeutralPalette[950]` | `#0E1411` | canvas oscuro |

### 3.2 Superficies

| Token | Light | Dark |
|---|---:|---:|
| `background` | `#F5F7F4` | `#0E1411` |
| `surface` | `#FFFFFF` | `#151D18` |
| `surfaceSubtle` | `#F9FAF8` | `#19221D` |
| `surfaceSunk` | `#ECF0EA` | `#0A0F0C` |
| `border` | `#E0E5DE` | `#26312B` |
| `borderStrong` | `#C7D0C6` | `#36433B` |

### 3.3 Tipografía de color

| Token | Light | Dark |
|---|---:|---:|
| `text` | `#15201A` | `#E8EDE9` |
| `textSecondary` | `#34413A` | `#C8D1CB` |
| `textMuted` | `#5B675F` | `#9AA69F` |
| `textInverse` | `#FFFFFF` | `#0B1A12` |

### 3.4 Primarios

| Token | Light | Dark |
|---|---:|---:|
| `primary` | `#1E5B3B` | `#6CC394` |
| `primaryDark` | `#164A2F` | `#86D2A9` |
| `primarySoft` | `#E3EEE6` | `#1C3226` |
| `primaryBorder` | `#C9DED2` | `#36433B` |
| `onPrimary` | `#FFFFFF` | `#0B1A12` |

### 3.5 Semánticos agronómicos y de sincronización

| Token | Light | Dark | Significado operativo |
|---|---:|---:|---|
| `harvest` | `#8F5B00` | `#E9B45A` | cosecha, jabas, maduración |
| `irrigation` | `#1A6193` | `#79B7E6` | riego y agua |
| `pruning` | `#66469A` | `#B9A1E6` | poda |
| `danger` | `#A6322A` | `#F09B90` | sanidad, plagas, error crítico |
| `warning` | `#875700` | `#EBBE62` | atención, materia seca insuficiente |
| `success` | `#1D7543` | `#7FD3A0` | conforme y exportable |
| `fertilizacion` | `#5F5512` | `#D3C77A` | nutrición y abono |
| `postcosecha` | `#2C5B61` | `#8CC6CC` | postcosecha y almacén |
| `sync` | `#0B6F7B` | `#6FD3DD` | sincronización y cola outbox |

Cada color semántico tiene su variante `Soft` y, cuando corresponde, `Border` para estados claros y oscuros.

### 3.6 Espaciado

Base 4 px: `0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64`.

- `base`: 16 px, gutter principal;
- `xl`: 24 px, padding amplio de tarjetas;
- `2xl`: 32 px, separación de secciones;
- `5xl`: 64 px, referencia de barras y áreas grandes.

### 3.7 Radios

| Token | Valor | Uso |
|---|---:|---|
| `none` | 0 | casos excepcionales |
| `xs` | 6 | badges compactos |
| `sm` | 10 | inputs y botones secundarios |
| `md` / `DEFAULT` | 14 | tarjetas y botones principales |
| `lg` | 18 | modales y tarjetas destacadas |
| `xl` | 24 | contenedores amplios |
| `full` / `pill` | 9999 | pills, cápsulas y avatares |

### 3.8 Tipografía

- **Display y encabezados**: Chivo.
- **Texto operativo**: Source Sans 3.
- **Datos técnicos y cifras**: JetBrains Mono con números tabulares.

Las fuentes están empaquetadas localmente en `expo/assets/fonts`; no depender de Google Fonts ni de una CDN para renderizar la interfaz.

| Variante | Tamaño / línea |
|---|---|
| `display` | 36 / 41 |
| `h1` | 28 / 32 |
| `h2` | 22 / 27 |
| `h3` | 18 / 24 |
| `bodyLg` | 16 / 24 |
| `body` | 14 / 20 |
| `bodySm` | 13 / 18 |
| `caption` | 12 / 16 |
| `mono` | 13 / 18 |

### 3.9 Breakpoints

- `sm`: 640 px;
- `md`: 768 px;
- `lg`: 1024 px, activa navegación desktop;
- `xl`: 1280 px, contenedor administrativo máximo.

### 3.10 Motion

- `fast`: 160 ms;
- `base`: 200 ms;
- `slow`: 260 ms;
- escala de presión de botones: `0.97`;
- escala de tarjetas: `0.985`;
- respeto obligatorio a `useReducedMotion()`.

---

## 4. Primitivas Andean Clarity

### 4.1 `LaborPictogram`

Pictograma semántico por tipo de labor. Usa color, forma e icono para que el usuario reconozca la labor aunque no lea el texto. Es obligatorio en selectores de labor, historiales, auditoría y resúmenes donde el tipo de labor sea el significado principal.

### 4.2 `IconPlate`

Placa vectorial de significado general. Soporta tonos `primary`, `success`, `harvest`, `irrigation`, `pruning`, `danger`, `warning`, `info`, `fertilizacion`, `postcosecha`, `sync` y `neutral`, con tamaños `sm`, `md`, `lg` y `xl`.

### 4.3 `SyncStatusPill`

Píldora de conectividad y sincronización. Debe comunicar estado mediante icono, color y texto simple: sincronizado, pendiente, sincronizando o sin conexión. Nunca afirmar envío cuando la acción sigue en outbox.

### 4.4 `ActionTile`

Acción grande pictográfica para flujos de campo. Se usa cuando la acción debe ser comprensible sin lectura prolongada.

### 4.5 `AdminKpiTile`

KPI administrativo compacto con pictograma, cifra tabular y etiqueta operativa. Usado en productores, parcelas, lotes y usuarios para mantener consistencia visual.

### 4.6 Primitivas base

`Text`, `Button`, `IconButton`, `Input`, `Card`, `Badge`, `Skeleton`, `EmptyState`, `Switch`, `Header`, `DesktopSidebar` y `AdminBottomNav` siguen siendo obligatorias antes de crear controles personalizados.

---

## 5. Patrones por Experiencia

### 5.1 Productor

- Una acción principal dominante: **Registrar labor**.
- Navegación móvil pictográfica: Inicio, Registrar, Enviar y Mi lote.
- Wizard de cuatro pasos: Lugar, Trabajo, Detalles y Guardar.
- Controles de cantidad grandes con incrementos rápidos y unidades visuales.
- Estados offline claros: guardado en el teléfono, pendiente de envío o sincronizado.
- Los datos operativos avanzados se ocultan bajo divulgación progresiva cuando no son obligatorios.

### 5.2 Administrador

- Sidebar desktop agrupada en Operación, Análisis y Sistema.
- Contenido centrado hasta 1280 px.
- KPI con pictogramas y números tabulares.
- Dashboard orientado a excepciones: evidencias pendientes, materia seca insuficiente, outbox y actividad semanal.
- Tablas densas pero respiradas; acciones críticas con confirmación.

### 5.3 Portal público

- Presentación tipo pasaporte: lote, origen, altitud, productor asociado sin datos privados, materia seca y evidencias aprobadas.
- Escala visual de materia seca de 15% a 29% con umbral exportable de 21.5%.
- Timeline con pictogramas de labores y fotos aprobadas únicamente.
- Código manual disponible cuando el QR no puede escanearse.
- Nunca publicar DNI, teléfono, dirección privada, responsables internos ni evidencias no aprobadas.

---

## 6. Verificación Obligatoria

Antes de entregar cambios de frontend:

```bash
bun x tsc --noEmit --project expo/tsconfig.json
bun test expo
```

Para validación de empaquetado web usar:

```bash
cd expo
bun x expo export --platform web
```

La interfaz debe además pasar revisión de: cero emojis, cero em-dashes, cero colores ad-hoc, contraste, touch targets, reduced motion, skeletons sin layout shift y preservación del patrón offline-first snapshot + outbox.
