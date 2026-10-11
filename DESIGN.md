# DESIGN.md - AGRONEX Enterprise Agritech Design System (Andean Botanical Precision)

Este documento es la especificación canónica del sistema de diseño **Andean Botanical Precision** de **AGRONEX**. Todas las pantallas, componentes y modificaciones de interfaz de usuario deben regirse estrictamente por los principios, tokens y primitivas documentados aquí.

---

## 1. Visión y Principios de Diseño

### 1.1 Personalidad y Concepto
Inspirado en la sobriedad, utilidad y precisión de sistemas de clase mundial como **Linear** y **Things 3**, el sistema traduce la tierra, el cultivo y el follaje del palto Hass en Andarapa (Apurímac, Perú) a una interfaz técnica, silenciosa y altamente funcional.

### 1.2 Reglas Inmutables de Interfaz
1. **PROHIBICIÓN ESTRICTA DE EMOJIS**: Queda terminantemente prohibido el uso de caracteres emoji en cualquier parte de la interfaz de usuario, títulos, botones, badges, modales o logs visibles.
2. **PROHIBICIÓN DE EM-DASHES**: Se prohíbe el uso de guiones largos (`—`) en los textos de interfaz. Emplear guiones normales (`-`), dos puntos o paréntesis.
3. **ICONOGRAFÍA VECTORIAL UNIFICADA**: Toda simbología visual debe implementarse exclusivamente a través del componente `Icon` (`lucide-react-native`) con grosor de línea constante (`strokeWidth: 1.5`).
4. **CERO COLORES SUELTOS O MÁGICOS**: Todo color debe provenir de `tokens.colors` a través de `useTheme()`. Prohibido escribir códigos hexadecimales ad-hoc en `StyleSheet`.
5. **CONTRASTE SOLAR ANDINO (WCAG AAA/AA)**: Diseñado para visibilidad en campo bajo alta radiación solar a 2,850 m s.n.m., con ratios de contraste superiores a 7:1 en textos principales.
6. **MOTION CON INTENCIÓN Y RESPETO A REDUCED MOTION**: Micro-interacciones ejecutadas exclusivamente en el hilo de UI con Reanimated (`worklets`). Si `useReducedMotion()` está activo, las animaciones se sustituyen por transiciones instantáneas.

---

## 2. Tokens del Sistema (`src/theme/`)

### 2.1 Paleta de Colores (`src/theme/colors.ts`)

#### Neutros de 11 Pasos (Light & Dark)
| Token | Modo Claro (Light) | Modo Oscuro (Dark) | Uso Semántico |
|---|---|---|---|
| `neutral-50` | `#F8FAF8` | `#0C100D` | Fondo principal de la aplicación (`background`) |
| `neutral-100` | `#F1F4F1` | `#121713` | Superficie secundaria, inputs y hover (`surfaceSubtle`) |
| `neutral-200` | `#E4E8E4` | `#1A211C` | Micro-bordes sutiles de tarjetas (`border`) |
| `neutral-300` | `#D2D8D2` | `#252E27` | Bordes interactivos y de inputs en reposo |
| `neutral-400` | `#A1ACA2` | `#37433A` | Bordes enfocados y líneas divisorias |
| `neutral-500` | `#6F7D71` | `#677569` | Iconografía neutra y etiquetas inactivas (`textMuted`) |
| `neutral-600` | `#515E53` | `#909E92` | Texto secundario y subtítulos técnicos (`textSecondary`) |
| `neutral-700` | `#38433A` | `#B5C2B7` | Texto de lectura y etiquetas de campo |
| `neutral-800` | `#232B25` | `#D8E2DA` | Texto principal de alto contraste (`text`) |
| `neutral-900` | `#141A15` | `#EDF3EE` | Títulos ejecutivos y énfasis máximo |
| `neutral-950` | `#0B0F0C` | `#F8FAF8` | Carbón andino profundo / Blanco puro |

#### Colores Primarios y Semánticos Agronómicos
| Nombre Semántico | Valor Light | Valor Dark | Aplicación en Campo |
|---|---|---|---|
| `primary` | `#1F6B43` | `#22C55E` | Verde botánico institucional palto Hass |
| `primaryDark` | `#0C3B24` | `#16A34A` | Verde carbón bosque profundo |
| `primarySoft` | `#E6F1EA` | `#1A3D28` | Fondos de chips activos y badges de éxito |
| `primaryBorder` | `#C9DED2` | `#2D593E` | Micro-bordes primarios |
| `harvest` | `#A25700` | `#D97706` | Cosecha, maduración y acopio mineral |
| `irrigation` | `#1D5C7A` | `#38BDF8` | Riego tecnificado por goteo o aspersión |
| `pruning` | `#6B3FA0` | `#A855F7` | Poda sanitaria y formación de ramas |
| `danger` / `sanidad` | `#B42318` | `#EF4444` | Control fitosanitario, plagas y errores críticos |
| `warning` | `#8A5A12` | `#F59E0B` | Alertas de desconexión y acciones pendientes |
| `success` | `#1F6B43` | `#22C55E` | Conformidad fitosanitaria y exportación RN-03 |

### 2.2 Escala de Espaciado (Base 4)
- `0`: 0px
- `xs`: 4px
- `sm`: 8px
- `md`: 12px
- `base`: 16px (gutter oficial)
- `lg`: 20px
- `xl`: 24px
- `2xl`: 32px
- `3xl`: 40px
- `4xl`: 48px
- `5xl`: 64px

### 2.3 Radios de Curvatura (`Radius`)
- `none`: 0px (elementos rectos técnicos)
- `xs`: 4px (badges micro, tags)
- `sm`: 8px (botones secundarios, inputs de texto)
- `md`: 12px (botones principales, tarjetas estándar)
- `lg`: 16px (modales, hojas inferiores, tarjetas destacadas)
- `full`: 9999px (pills de estado y avatares circulares)

### 2.4 Tipografía Modular (`Typography`)
- **Familia Primaria (`fontDisplay` / `fontBody`)**: `"Plus Jakarta Sans"` (sans-serif geométrica humanista de alta legibilidad para interfaces operativas de campo).
- **Familia Monoespaciada (`fontMono`)**: `"JetBrains Mono"` con `tabular-nums` (para códigos catastrales, UUIDs, materia seca, coordenadas GPS y altitudes).
- `display`: 32px / lineHeight 38px / tracking -0.5
- `h1`: 24px / lineHeight 30px / tracking -0.3
- `h2`: 20px / lineHeight 26px / tracking -0.2
- `h3`: 18px / lineHeight 24px
- `bodyLg`: 16px / lineHeight 24px
- `body`: 14px / lineHeight 20px
- `bodySm`: 13px / lineHeight 18px
- `caption`: 12px / lineHeight 16px
- `mono`: 13px / tabular-nums (para coordenadas GPS, porcentajes y altitudes)

### 2.5 Breakpoints Responsivos (`Breakpoints`)
- `sm`: 640px (móvil horizontal)
- `md`: 768px (tablets verticales)
- `lg`: 1024px (escritorio / activación de `DesktopSidebar`)
- `xl`: 1280px (widescreen / contenedor centrado `max-w-7xl`)

### 2.6 Presets de Motion (`src/theme/motion.ts`)
- **Duraciones**: `fast`: 150ms, `base`: 220ms, `slow`: 320ms.
- **Física de Resorte**:
  - `press`: `{ damping: 18, stiffness: 240 }` (escala `0.97` en pulsación).
  - `sheet`: `{ damping: 24, stiffness: 200 }` (apertura de modales).
- **Accesibilidad**: `getSpringConfig()` desactiva automáticamente resortes si `useReducedMotion()` está habilitado.

---

## 3. Primitivas UI Reutilizables (`src/components/ui/`)

### 3.1 `Text`
Primitiva tipográfica modular con variante semántica, color integrado al tema y límite `maxFontSizeMultiplier={1.3}` para evitar desbordes visuales en dispositivos con tipografía ampliada.

### 3.2 `Box`, `Stack`, `HStack`, `VStack`
Contenedores con resolución automática de tokens de espaciado (`gap`, `padding`, `margin`).

### 3.3 `Button` & `IconButton`
- **Variantes**: `primary`, `secondary`, `harvest`, `danger`, `outline`, `ghost`.
- **Interacción**: Escala 0.97 con resorte Reanimated en `:active`, haptic ligero en nativo (`Platform.OS !== 'web'`), hover y `cursor: pointer` en web.
- **Accesibilidad**: Área táctil mínima de 44x44px garantizada.

### 3.4 `Input`
Campo de texto accesible con etiqueta superior, anillo de foco visible de 1px/2px, mensaje de error semántico y soporte para teclado numérico en campo.

### 3.5 `Card`
Tarjeta con borde hairline de 1px sólido (`border`), fondo blanco/carbón adaptativo y variantes `default`, `interactive`, `highlight`, `warning`.

### 3.6 `Badge`
Chip semántico para telemetría de campo (altitud, estado de red, certificación exportable RN-03).

### 3.7 `Skeleton`
Placeholder geométrico con efecto de shimmer animado en el hilo de UI mediante Reanimated worklets. Elimina al 100% el layout shift al cargar datos del Snapshot.

### 3.8 `Icon` (`src/theme/icons.ts`)
Wrapper único sobre `lucide-react-native` con mapeo semántico exhaustivo:
- `home`, `search`, `lot`, `harvest`, `irrigation`, `pruning`, `pest`, `sync`, `settings`, `user`, `chevronRight`, `calendar`, `mapPin`, `shieldCheck`, `sun`, `moon`, etc.
- Grosor de línea inmutable: `1.5`.

### 3.9 `Switch` (`src/components/ui/Switch.tsx`)
Primitiva accesible de interruptor con física de resorte Reanimated en el hilo de UI, área táctil mínima de 44x44px (`accessibilityRole="switch"`), soporte para `useReducedMotion()` y estados adaptativos de color primario en modo activo.

---

## 4. Estructura de Pantallas y Simetría Web / Móvil

```
+-----------------------------------------------------------------------------------+
|  Pantalla < 1024px (Móvil)                  Pantalla >= 1024px (Escritorio/Tablet)|
+-----------------------------------------------------------------------------------+
|  [Header Superior con Toggle de Tema]       +-------------+---------------------+ |
|  [Contenido Central con Scroll]             | Desktop-    | Header Superior     | |
|  [BottomNav Fijo de 5 Tabs (64px)]          | Sidebar     | Contenido Centrado  | |
|                                             | Fija (260px)| max-w-7xl (1280px)  | |
|                                             | [Theme Ctrl]| [Theme Toggle Button| |
|                                             +-------------+---------------------+ |
+-----------------------------------------------------------------------------------+
```

---

## 5. Módulo de Configuración del Sistema (`app/(admin)/settings.tsx`)

### 5.1 Conmutación de Tema
- La aplicación inicializa por defecto en Modo Claro (`light`), asegurando contraste solar óptimo.
- Botón accesible en `Header.tsx` (`sun` / `moon`) y tarjeta de control en el pie de `DesktopSidebar.tsx`.
- Selector dedicado en Configuración: Claro, Oscuro o Automático del Sistema.

### 5.2 Control de Entorno Operativo (Pruebas vs Producción Limpia)
- Permite alternar entre el padrón de demostración científica ($N=14$ productores, parcelas, evaluaciones pretest/posttest) y una base de datos limpia de producción.
- Exige confirmación explícita mediante diálogo modal y registra auditoría en `system_audit_logs`.

### 5.3 Modo de Mantenimiento Técnico
- Permite suspender temporalmente la sincronización de campo de los productores con un mensaje explicativo personalizado.
- El backend responde con código controlado `MAINTENANCE_MODE` (HTTP 503), protegiendo la cola local `outbox` sin pérdida de registros.
- Los administradores retienen acceso total para configuración, auditoría y pruebas.

---

## 6. Directivas de Código para Nuevas Pantallas

1. Importar `useTheme()` y `useResponsive()` desde `src/theme`.
2. Usar exclusivamente primitivas de `src/components/ui/` o `src/components/`.
3. Nunca añadir un emoji en textos, botones o estados vacíos.
4. Antes de hacer commit, ejecutar:
   - `bun x tsc --noEmit`
   - `bun test expo`
