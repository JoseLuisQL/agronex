# PRD FRONTEND — AGRONEX

## Aplicación Android, aplicación web y panel de administración

| Campo | Valor |
|---|---|
| Documento | Product Requirements Document del frontend y contrato de implementación de interfaz |
| Versión | 1.0 |
| Estado | Propuesta implementable, subordinada al PRD general de AGRONEX v1.0 |
| Producto | AGRONEX — Gestión agronómica y trazabilidad digital del palto Hass |
| Alcance de este documento | Cliente React Native + Expo SDK 54: app Android (APK), app web responsive (React Native Web) y panel de administración web |
| Documento padre | `docs/PRD_AGRONEX.md` (PRD general: dominio, API, base de datos, reglas de negocio) |
| Idioma de interfaz | Español (Perú) |
| Zona horaria | America/Lima |
| Destinatarios | Responsable del producto, desarrolladores frontend, diseñador UI y agente Claude Code |

---

## 0. Instrucciones de interpretación

### 0.1. Relación con el PRD general

Este documento **no sustituye** al PRD general de AGRONEX. Lo especializa para el frontend.

Regla de precedencia:

1. Las reglas de negocio, permisos, contratos de API y modelo de datos se definen en el PRD general. Si este documento los contradice, prevalece el PRD general.
2. Todo lo relativo a experiencia de usuario, diseño visual, navegación, componentes, estados de pantalla, arquitectura del cliente, persistencia local, empaquetado y pruebas de interfaz se define aquí.
3. Las decisiones de frontend se numeran `DF-xx` y se registran en `docs/decisions.md` junto con las `D-xx` del PRD general.

### 0.2. Qué se espera como resultado

Un único código base Expo que produce **tres experiencias**:

| Experiencia | Plataforma de entrega | Usuario principal |
|---|---|---|
| App del productor | Android (APK) y web responsive | PRODUCTOR |
| Panel de administración | Web (escritorio y tablet); usable en Android como respaldo | ADMIN |
| Portal público de trazabilidad | Web, sin sesión, abierto desde cualquier navegador al escanear el QR | PÚBLICO |

No se aceptan como resultado:

- Pantallas con datos simulados en flujos de producción.
- Un panel admin construido con otra tecnología no compartida (por ejemplo, un segundo proyecto React DOM independiente) salvo decisión documentada.
- Una app que dependa de conexión permanente para registrar labores.
- Permisos implementados únicamente ocultando botones.

### 0.3. Prioridad

- **P0:** indispensable para el funcionamiento principal.
- **P1:** necesario para completar la versión 1.
- **P2:** mejora posterior.

### 0.4. Regla para el agente de desarrollo

Ante una duda de interfaz:

1. Consultar este PRD y luego el PRD general.
2. Aplicar la alternativa más simple que conserve claridad para el agricultor, integridad offline y seguridad.
3. Documentar la decisión como `DF-xx`.
4. Consultar al responsable si afecta la metodología científica, la publicación de datos personales o la compatibilidad de dispositivos.

---

## 1. Resumen del frontend

AGRONEX Frontend es una aplicación **offline-first** construida con **React Native + Expo SDK 54** y **Expo Router v6**, que corre en Android y en navegadores web desde un mismo código base.

El productor registra labores con formularios grandes, guiados por pasos, con teclado numérico y fotografías; todo se guarda primero en el dispositivo y luego se sincroniza. El administrador gestiona el padrón, parcelas, lotes, publicación, evaluaciones de investigación y exportaciones desde un panel de escritorio con navegación lateral. El comprador abre una ficha pública limpia y rápida al escanear el QR.

### 1.1. Principios de diseño

| Principio | Aplicación concreta |
|---|---|
| **Minimalismo funcional** | Una acción principal por pantalla. Superficies blancas, bordes sutiles, poca sombra, mucho espacio en blanco. Sin decoración que no informe. |
| **Legible en campo** | Texto base 16 sp, títulos ≥ 22 sp, botones de 48–56 dp, alto contraste, uso a pleno sol. |
| **Confianza en el guardado** | Cada registro muestra siempre su estado: guardado en el teléfono, pendiente, sincronizado, necesita revisión. |
| **Nunca perder trabajo** | Formularios conservan datos ante errores; salida con cambios pide confirmación; borradores persistentes. |
| **Un solo idioma, claro** | Español de Perú, sin tecnicismos frente al agricultor. Los términos técnicos aparecen solo en el panel admin. |
| **Profesional y sobrio** | El panel admin usa densidad media, tablas claras, tipografía tabular para números y jerarquía tipográfica en lugar de color. |
| **Una fuente de verdad visual** | Tokens de diseño compartidos entre Android y web. Sin estilos ad hoc fuera del sistema de diseño. |

### 1.2. Límites de lo que muestra la interfaz

La interfaz **no debe** presentar:

- Sellos de certificación BPA, orgánica o de exportación.
- Afirmaciones de “libre de residuos”.
- Datos privados en el portal público (DNI, teléfono, comprador, observaciones privadas, responsable de labor).
- Un registro pendiente como si estuviera en el servidor.
- Una fecha exacta de plantación cuando solo existe el año.

---

## 2. Plataformas objetivo y compatibilidad

### 2.1. Android

| Aspecto | Requisito |
|---|---|
| Entrega | APK instalable (EAS Build con `buildType: "apk"` o build local con Gradle) |
| Android mínimo objetivo | Android 8.0 (API 26) según PRD general. Expo SDK 54 / RN 0.81 tiene `minSdkVersion` 24, por lo que el objetivo es alcanzable; debe verificarse en dispositivo real y registrarse en `docs/compatibility.md` |
| Android target | API 36 (Android 16), fijado por SDK 54 |
| Edge-to-edge | Siempre activo en SDK 54. Toda pantalla usa `SafeAreaView`/insets de `react-native-safe-area-context` |
| Gesto de retroceso predictivo | Opt-in; activar y probar que no interrumpa formularios con cambios sin guardar |
| Arquitectura | New Architecture (por defecto en SDK 54). No depender de librerías que solo funcionen en la arquitectura legada |
| Orientación | Portrait bloqueado en teléfonos; libre en tablets |
| Ancho mínimo soportado | 360 dp |
| Expo Go | Solo para desarrollo rápido. La validación oficial se hace con development build y con el APK |

### 2.2. Web (app del productor y panel admin)

| Aspecto | Requisito |
|---|---|
| Motor | React Native Web incluido en Expo SDK 54 |
| Exportación | `npx expo export --platform web` con `web.output: "single"` (SPA). El proxy sirve `index.html` como fallback para navegación directa y recarga |
| Navegadores | Chrome, Edge y Safari en versiones verificadas y documentadas |
| Ancho | Móvil desde 360 px; escritorio desde 1280 px; tablet 768–1279 px |
| Offline | Service worker propio (Workbox `injectManifest` sobre la salida de `expo export`) + IndexedDB (Dexie) |
| Portal público | Accesible sin sesión, sin service worker obligatorio, sin redirección al login |

Decisión `DF-01`: la salida web es SPA (`single`) en V1. La renderización en servidor (`web.output: "server"`) para SEO del portal público queda como P2, porque el QR ya lleva al usuario a la URL exacta y no depende de indexación.

### 2.3. Panel de administración

El panel es una **sección del mismo proyecto Expo** (grupo de rutas `/admin`) optimizada para escritorio:

- Navegación lateral fija a partir de 1024 px; menú desplegable por debajo.
- Tablas con paginación, filtros y ordenamiento del lado servidor.
- Utilizable en tablet Android en horizontal como respaldo, no como objetivo principal.

Decisión `DF-02`: no se crea un segundo proyecto web para el panel. Compartir tokens, componentes, cliente HTTP, contratos Zod y sesión reduce inconsistencias y trabajo duplicado.

---

## 3. Stack del frontend y versiones

### 3.1. Base

| Componente | Selección | Nota |
|---|---|---|
| Expo SDK | **54** | Fijado. No usar canary |
| React Native | 0.81.x | La que instala SDK 54 |
| React | 19.1.x | La que instala SDK 54 |
| Lenguaje | TypeScript 5.x estricto | `strict: true`, `noUncheckedIndexedAccess: true` |
| Node | 20.19.4 o superior (LTS 20/22) | Requisito de SDK 54 |
| Gestor de paquetes | pnpm workspaces | Coherente con el monorepo del PRD general |
| Navegación | Expo Router v6 (`expo-router`) | File-based routing, deep links, URLs web reales |
| Compilador | React Compiler activado (plantilla SDK 54) | Reduce memoización manual; no usar patrones incompatibles |

Todas las dependencias Expo se instalan con `npx expo install <paquete>` para obtener la versión compatible con SDK 54, y se fijan en el lockfile. `npx expo-doctor` debe pasar sin errores antes de cada build.

### 3.2. Paquetes por responsabilidad

| Responsabilidad | Paquete | Plataforma |
|---|---|---|
| Rutas y navegación | `expo-router`, `react-native-screens`, `react-native-safe-area-context` | Android + web |
| Gestos y animación | `react-native-gesture-handler`, `react-native-reanimated` v4 + `react-native-worklets` | Android + web |
| Formularios | `react-hook-form` + `@hookform/resolvers` | Android + web |
| Validación y contratos | `zod` desde `packages/contracts` | Compartido con API |
| Estado remoto | `@tanstack/react-query` v5 | Android + web |
| Persistencia estructurada | `expo-sqlite` | Android |
| Persistencia estructurada | `dexie` (IndexedDB) | Web |
| Preferencias no sensibles | `expo-sqlite/kv-store` | Android; en web `localStorage` solo para preferencias de UI |
| Secretos de sesión | `expo-secure-store` | Android. En web: cookie HttpOnly gestionada por la API |
| Conectividad | `@react-native-community/netinfo` + sondeo de `/health/ready` | Android + web |
| Cámara y escáner QR | `expo-camera` (`CameraView` con `barcodeScannerSettings`) | Android + web (escáner web P2) |
| Selección de fotos | `expo-image-picker` | Android + web |
| Procesamiento de imágenes | `expo-image-manipulator` (redimensionar, recomprimir, corregir orientación, sin EXIF) | Android + web |
| Archivos | `expo-file-system` (API `File`/`Directory` de SDK 54; `expo-file-system/legacy` solo si una librería lo exige) | Android |
| Visualización de imágenes | `expo-image` | Android + web |
| QR vectorial | `react-native-qrcode-svg` + `react-native-svg` | Android + web |
| Etiqueta PNG | `react-native-view-shot` (Android) y `qrcode` + canvas (web) | Según plataforma |
| Compartir / guardar | `expo-sharing`, `expo-media-library` (permiso solo al guardar) | Android |
| Tipografía | `expo-font` + `@expo-google-fonts/inter` | Android + web |
| Iconos | `lucide-react-native` | Android + web |
| Listas largas | `@shopify/flash-list` v2 | Android + web |
| Fecha/hora | `date-fns` + `date-fns-tz` (America/Lima) | Android + web |
| UUID | `expo-crypto` (`randomUUID`) | Android + web |
| Estado de app | `expo-application`, `expo-device` (device_id estable, versión de app) | Android + web |
| Splash e iconos | `expo-splash-screen`, config de `app.json` | Android + web |

Se **excluyen** en V1: `@react-native-async-storage/async-storage` para credenciales, librerías de UI pesadas con temas propios (Paper, NativeBase, Tamagui) y navegadores nativos alternativos. Decisión `DF-03`: el sistema de diseño es propio, ligero y basado en `StyleSheet` con tokens; se evita añadir un framework de UI para no pelear contra su tema.

### 3.3. Verificación de compatibilidad (Fase 0 del frontend)

Antes de construir funcionalidades, ejecutar y documentar en `docs/compatibility.md`:

1. `npx create-expo-app` con SDK 54 dentro de `apps/client`.
2. Development build Android instalado en un dispositivo Android 8.x real o emulador API 26.
3. Prueba técnica de: SQLite (crear tabla, insertar, leer tras reiniciar), SecureStore, cámara, image picker, manipulación de imagen, QR SVG, captura a PNG, compartir.
4. `expo export --platform web` servido tras un proxy con fallback SPA; navegar directamente a `/admin/lots` y `/trace/demo` y recargar.
5. Registro de versiones exactas del lockfile.

Si algún módulo no funciona en API 26, **no elevar silenciosamente el mínimo**: documentar y solicitar decisión.

---

## 4. Arquitectura del cliente

### 4.1. Estructura de carpetas

```text
apps/client/
├── app/                                  # Rutas Expo Router (solo composición de pantallas)
│   ├── _layout.tsx                       # Providers globales, fuentes, tema, sesión, QueryClient
│   ├── index.tsx                         # Redirección por rol / estado de sesión
│   ├── +not-found.tsx
│   ├── login.tsx
│   ├── change-password.tsx               # Cambio obligatorio en primer ingreso
│   ├── trace/
│   │   └── [token].tsx                   # Portal público (sin guard de sesión)
│   ├── app/                              # Prefijo /app → PRODUCTOR
│   │   ├── _layout.tsx                   # Guard PRODUCTOR + Stack raíz
│   │   ├── (tabs)/
│   │   │   ├── _layout.tsx               # Tabs: Mis lotes · Registrar · Mis QR · Más
│   │   │   ├── lots/index.tsx
│   │   │   ├── register/index.tsx
│   │   │   ├── qr/index.tsx
│   │   │   └── more/index.tsx
│   │   ├── lots/[id]/index.tsx           # Detalle del lote
│   │   ├── lots/[id]/history.tsx
│   │   ├── lots/[id]/harvest-summary.tsx
│   │   ├── lots/new.tsx                  # Crear lote en parcela propia (online)
│   │   ├── activities/new.tsx            # Asistente de registro (?lotId&type)
│   │   ├── activities/[id].tsx           # Detalle de labor
│   │   ├── activities/[id]/edit.tsx      # Corrección online
│   │   ├── qr/[lotId].tsx                # Etiqueta del lote
│   │   ├── qr/scan.tsx                   # Escáner
│   │   ├── sync.tsx
│   │   ├── profile.tsx
│   │   ├── password.tsx
│   │   └── help.tsx
│   └── admin/                            # Prefijo /admin → ADMIN
│       ├── _layout.tsx                   # Guard ADMIN + Sidebar/Drawer responsive
│       ├── index.tsx                     # Dashboard
│       ├── producers/{index,new,[id]}.tsx
│       ├── parcels/{index,new,[id]}.tsx
│       ├── lots/{index,new,[id]}.tsx
│       ├── lots/[id]/publication.tsx
│       ├── activities/{index,[id]}.tsx
│       ├── activities/new.tsx
│       ├── evidence-review.tsx
│       ├── research/index.tsx
│       ├── research/studies/[id].tsx
│       ├── research/assessments/{new,[id]}.tsx
│       ├── research/sus.tsx
│       ├── reports/index.tsx
│       ├── audit/index.tsx
│       └── settings/index.tsx
├── src/
│   ├── design-system/
│   │   ├── tokens/ (colors.ts, typography.ts, spacing.ts, radii.ts, shadows.ts, breakpoints.ts)
│   │   ├── theme/ (ThemeProvider, useTheme, useBreakpoint)
│   │   └── components/ (Button, TextField, ... ver §6)
│   ├── features/
│   │   ├── auth/            # login, sesión, cambio de contraseña, guards
│   │   ├── producers/
│   │   ├── parcels/
│   │   ├── lots/
│   │   ├── activities/      # 7 formularios, historial, detalle, corrección
│   │   ├── evidence/        # captura, normalización, galería, aprobación
│   │   ├── qr/              # generación, etiqueta, escáner
│   │   ├── sync/            # UI de sincronización
│   │   ├── research/        # estudios, participantes, evaluaciones, SUS
│   │   ├── reports/
│   │   ├── audit/
│   │   └── public-trace/    # portal público
│   ├── offline/
│   │   ├── db/ (schema.ts, migrations.ts, adapter.ts, adapter.native.ts, adapter.web.ts)
│   │   ├── outbox/ (repository.ts, states.ts)
│   │   ├── sync-engine/ (engine.ts, scheduler.ts, dependencies.ts, backoff.ts, lock.ts)
│   │   └── bootstrap/ (descarga inicial de perfil, parcelas, lotes, historial)
│   ├── api/
│   │   ├── http.ts          # fetch con base URL, request_id, refresh automático
│   │   ├── endpoints/       # funciones tipadas por recurso, usan contratos Zod
│   │   └── errors.ts        # mapeo de errores de API a mensajes de UI
│   ├── session/             # store en memoria, SecureStore/cookie, expiración offline
│   ├── lib/ (dates.ts, numbers.ts, dni.ts, connectivity.ts, device.ts, logger.ts)
│   └── i18n/es-PE.ts        # todos los textos de interfaz
├── assets/ (icon.png, adaptive-icon.png, splash.png, fonts/)
├── app.json / app.config.ts
├── eas.json
├── metro.config.js
├── babel.config.js
├── jest.config.js
└── maestro/                 # flujos E2E Android
```

Reglas:

- Los archivos en `app/` solo componen pantallas a partir de `features/`; no contienen lógica de negocio ni llamadas directas a la API.
- Cada `feature` expone `screens/`, `components/`, `hooks/`, `api.ts`, `model.ts`.
- `packages/contracts` es la única fuente de esquemas Zod y tipos de DTO. El cliente no redefine tipos de API.
- Archivos con sufijo `.native.tsx` / `.web.tsx` solo para diferencias inevitables de plataforma (persistencia, captura PNG, escáner).

### 4.2. Capas

```text
Pantalla (app/*)
→ Componentes de feature
→ Hooks de datos (TanStack Query / repositorio local)
→ Servicios (api/endpoints, offline/outbox, sync-engine)
→ Adaptadores de plataforma (SQLite | Dexie, SecureStore | cookie, FileSystem | Blob)
```

La UI **nunca** decide permisos definitivos: oculta o deshabilita según `auth/me`, pero trata siempre `403`/`404` como estados válidos de pantalla.

### 4.3. Providers globales (`app/_layout.tsx`)

Orden:

1. `GestureHandlerRootView`.
2. `SafeAreaProvider`.
3. `ThemeProvider` (tokens, breakpoint).
4. `SessionProvider` (carga de sesión, refresh, guard).
5. `QueryClientProvider` con persistencia **solo** de consultas no sensibles (metadatos de lotes) y `gcTime` controlado.
6. `OfflineProvider` (estado de red, motor de sincronización, contador de pendientes).
7. `ToastProvider` y `DialogProvider`.
8. `Stack` raíz de Expo Router.

Splash visible hasta que fuentes, sesión y base local estén listas (`SplashScreen.preventAutoHideAsync`).

---

## 5. Sistema de diseño

### 5.1. Identidad visual

Marca **AGRONEX**: sobria, agrícola, tecnológica. Logotipo en texto (wordmark) con la “O” sustituida por un anillo verde que evoca la sección de un palto; símbolo de app: hoja estilizada dentro de un cuadrado redondeado verde. Los assets se generan en Fase 0 y se guardan en `assets/`.

### 5.2. Color

Paleta clara única en V1 (modo oscuro P2). Todo color se consume desde tokens; no se usan hex en componentes.

| Token | Hex | Uso |
|---|---|---|
| `brand.50` | `#EEF7F1` | Fondos suaves de estado activo |
| `brand.100` | `#D5ECDC` | Chips, hover |
| `brand.500` | `#1F8A4C` | Iconos activos, enlaces |
| `brand.600` | `#187A41` | **Color primario**: botones, tab activa, foco |
| `brand.700` | `#126334` | Pressed |
| `brand.900` | `#0B3A1F` | Texto sobre fondos brand claros |
| `neutral.0` | `#FFFFFF` | Superficies |
| `neutral.50` | `#F7F9F8` | Fondo de app |
| `neutral.100` | `#F0F3F1` | Fondos secundarios, filas alternas |
| `neutral.200` | `#E2E7E4` | Bordes, divisores |
| `neutral.300` | `#C7CFCA` | Bordes de campos |
| `neutral.500` | `#697570` | Texto secundario (contraste ≥ 4.5:1 sobre blanco) |
| `neutral.700` | `#3B4540` | Texto de apoyo fuerte |
| `neutral.900` | `#151A17` | Texto principal |
| `warning.600` | `#B45309` | Pendiente de enviar, advertencias |
| `warning.50` | `#FFF7E8` | Fondo de advertencia |
| `danger.600` | `#B42318` | Errores, anulaciones, necesita revisión |
| `danger.50` | `#FEF0EE` | Fondo de error |
| `info.600` | `#1D4ED8` | Información, enlaces del portal |
| `info.50` | `#EAF0FF` | Fondo informativo |
| `harvest.600` | `#9A5B1A` | Acento de cosecha (KPIs de kilos) |

Estados de sincronización (siempre con icono + texto, nunca solo color):

| Estado UI | Color | Icono (lucide) | Texto |
|---|---|---|---|
| Guardado en este teléfono | `neutral.700` | `smartphone` | “Guardado en este teléfono” |
| Pendiente de enviar | `warning.600` | `clock` | “Pendiente de enviar” |
| Enviado, faltan fotos | `warning.600` | `image-off` | “Registro enviado; faltan fotografías” |
| Sincronizado | `brand.600` | `check-circle-2` | “Sincronizado” |
| Necesita revisión | `danger.600` | `alert-triangle` | “Necesita revisión” |

### 5.3. Tipografía

Familia **Inter** (400, 500, 600, 700) cargada con `expo-font`. Números con `fontVariant: ['tabular-nums']` en tablas y KPIs.

| Token | Tamaño / interlineado | Peso | Uso |
|---|---|---|---|
| `display` | 32 / 40 | 700 | Dashboard, cabecera del portal |
| `h1` | 26 / 34 | 700 | Título de pantalla |
| `h2` | 22 / 30 | 600 | Secciones |
| `h3` | 18 / 26 | 600 | Tarjetas, ítems destacados |
| `bodyLg` | 18 / 28 | 400 | Texto de formularios del productor |
| `body` | 16 / 24 | 400 | Texto base (mínimo para contenido) |
| `label` | 14 / 20 | 500 | Etiquetas de campo, chips |
| `caption` | 12 / 16 | 500 | Metadatos en panel admin únicamente |

Regla: en pantallas del productor no se usa `caption` para información necesaria; el mínimo es `label` para etiquetas y `body` para contenido.

### 5.4. Espaciado, radios y elevación

- Escala de 4 pt: `4, 8, 12, 16, 20, 24, 32, 40, 48, 64`.
- Márgenes de pantalla: 16 (móvil), 24 (tablet), 32 (escritorio).
- Radios: `sm 8`, `md 12`, `lg 16`, `xl 24`, `pill 999`.
- Elevación: se prefiere borde `neutral.200` de 1 px. Sombra suave solo en modales, hojas inferiores y botón flotante (`shadowOpacity 0.08`, `radius 16`, `offset 0/8`).
- Áreas táctiles mínimas: 48 × 48 dp; botones principales 56 dp en la app del productor.

### 5.5. Iconografía

`lucide-react-native`, trazo 2 px, tamaño 24 (20 en panel denso). Todo icono interactivo lleva texto visible o `accessibilityLabel`. Iconos por tipo de labor:

| Tipo | Icono | Etiqueta |
|---|---|---|
| RIEGO | `droplets` | Riego |
| FERTILIZACION | `sprout` | Fertilización |
| PODA_LABORES | `scissors` | Poda y labores |
| SANIDAD | `bug` | Plagas y enfermedades |
| COSECHA | `package` | Cosecha |
| POSTCOSECHA | `truck` | Postcosecha y embalaje |
| OTROS_INSUMOS | `flask-conical` | Otros insumos |

### 5.6. Movimiento

Animaciones breves (150–250 ms), `easing` estándar, respetando “reducir movimiento” del sistema. Sin animaciones decorativas en flujos de registro. Transiciones de Stack nativas en Android; en web, fundido corto.

### 5.7. Responsive

| Breakpoint | Rango | Comportamiento |
|---|---|---|
| `compact` | < 600 px | Una columna, tabs inferiores, hojas inferiores |
| `medium` | 600–1023 px | Dos columnas donde aplique, diálogos centrados |
| `expanded` | ≥ 1024 px | Sidebar fija en admin; app productor con contenido centrado máx. 720 px |
| `wide` | ≥ 1440 px | Panel admin con paneles laterales de detalle |

`useBreakpoint()` devuelve el rango; los componentes no leen `Dimensions` directamente.

---

## 6. Biblioteca de componentes

Todos en `src/design-system/components`, con historias de ejemplo en una pantalla interna `/dev/ui` (solo en builds de desarrollo) y pruebas con React Native Testing Library.

### 6.1. Fundamentos

| Componente | Variantes / props clave | Notas |
|---|---|---|
| `Text` | `variant` (tokens tipográficos), `tone` (primary, secondary, danger, brand) | Único punto de acceso a tipografía |
| `Screen` | `scroll`, `padded`, `keyboardAware`, `header` | Aplica insets edge-to-edge y fondo `neutral.50` |
| `Stack` / `Row` | `gap`, `align`, `wrap` | Layout con tokens |
| `Card` | `padding`, `interactive` | Borde 1 px, radio `lg`, fondo blanco |
| `Divider` | — | `neutral.200` |
| `Skeleton` | `lines`, `shape` | Estado cargando |

### 6.2. Acciones

| Componente | Variantes | Reglas |
|---|---|---|
| `Button` | `primary`, `secondary`, `ghost`, `danger`; `size: lg (56) | md (48)`; `loading`, `icon`, `fullWidth` | Un solo `primary` visible por pantalla. `loading` deshabilita y evita doble toque |
| `IconButton` | `size 48`, `label` obligatorio | Nunca sin `accessibilityLabel` |
| `FAB` | Solo en “Mis lotes” para “Registrar labor” en compact | Texto + icono (extended FAB) |
| `Link` | Web y nativo (`expo-router` `Link`) | Subrayado en web al enfocar |

### 6.3. Entradas

| Componente | Comportamiento |
|---|---|
| `TextField` | Etiqueta arriba, ayuda debajo, error en `danger.600` con icono, altura 56, borde `neutral.300` → `brand.600` en foco (2 px) |
| `NumberField` | Teclado `decimal-pad`/`number-pad`; acepta coma y punto; normaliza a número antes de enviar; muestra unidad como sufijo fijo; `min`, `step`, `integer` |
| `DniField` | 8 dígitos, `keyboardType numeric`, conserva ceros, `maxLength 8`, sin autocorrección |
| `PasswordField` | Botón “Mostrar/Ocultar” de 48 dp |
| `SelectField` | En compact abre `BottomSheet` con opciones de 56 dp; en expanded abre popover; búsqueda si > 8 opciones |
| `DateField` | `DateTimePicker` nativo en Android; `<input type="date">` en web; default hoy (America/Lima); bloquea fechas futuras y anteriores al año de plantación |
| `SegmentedControl` | 2–4 opciones excluyentes visibles (p. ej. Goteo / Gravedad / Otro) |
| `ChoiceCardGroup` | Tarjetas grandes con icono y texto para elegir tipo de labor o método |
| `Checkbox`, `RadioGroup` | Tamaño 24 con área 48; etiqueta clicable |
| `TextArea` | Auto-crecimiento hasta 6 líneas; contador si hay límite |
| `UnitField` | Compuesto: `NumberField` + `SelectField` de unidades |
| `SearchField` | Debounce 300 ms, botón limpiar |

Todos exponen `error`, `helperText`, `required`, `testID` y se integran con `react-hook-form` mediante `Controller`.

### 6.4. Feedback y estados

| Componente | Uso |
|---|---|
| `StatusPill` | Estados de sincronización, publicación, actividad (vigente/anulada/corregida) |
| `Banner` | `offline`, `warning`, `info`, `danger`; persistente en la parte superior |
| `OfflineBanner` | “Sin conexión. Puedes seguir registrando; se enviará al reconectar.” |
| `Toast` | Confirmaciones breves (3 s), no para errores que requieren acción |
| `Dialog` | Confirmaciones destructivas: título, consecuencia, botón peligro a la derecha |
| `BottomSheet` | Selecciones y acciones contextuales en compact |
| `EmptyState` | Ilustración lineal simple + título + descripción + acción |
| `ErrorState` | Mensaje comprensible + “Reintentar” + código `request_id` plegable |
| `AccessDeniedState` | “No tienes acceso a esta información” + volver |
| `SessionExpiredSheet` | Reautenticación in situ conservando la pantalla y la cola |
| `ProgressSteps` | Indicador de pasos del asistente de registro |

### 6.5. Datos y listas

| Componente | Uso |
|---|---|
| `ListItem` | Título, subtítulo, meta derecha, chevron; 64 dp mínimo |
| `LotCard` | Código grande, parcela, árboles/ha, estado de publicación, último registro, pendientes |
| `ActivityRow` | Icono del tipo, título, fecha, resumen técnico, `StatusPill` |
| `Timeline` | Línea vertical con nodos por fecha; usado en historial y portal público |
| `KpiCard` | Valor grande tabular, etiqueta, nota de contexto (periodo/área usada) |
| `DataTable` (web admin) | Columnas configurables, orden servidor, selección de fila, paginación 25/50/100, sticky header, densidad media |
| `FilterBar` | Filtros persistentes en URL (`useLocalSearchParams`) |
| `PhotoGrid` | Miniaturas 96 dp, badge de estado de subida, botón quitar |
| `PhotoViewer` | Pantalla completa con zoom, estado público/privado |
| `QRCard` | QR SVG con margen de silencio ≥ 4 módulos, código de lote y acciones |
| `LabelPreview` | Vista de etiqueta a escala con datos autorizados |

### 6.6. Navegación

| Componente | Uso |
|---|---|
| `TopBar` | Título, atrás, acciones (máx. 2); en web muestra migas en admin |
| `BottomTabs` | 4 tabs con icono + texto siempre visible, 64 dp de alto + insets |
| `Sidebar` | Admin ≥ 1024 px: logo, grupos, ítem activo con fondo `brand.50` y barra izquierda `brand.600` |
| `Drawer` | Admin < 1024 px |
| `PageHeader` | Admin: título, descripción, acciones primarias, filtros |

---

## 7. Navegación y rutas

### 7.1. Mapa de rutas

| Ruta | Pantalla | Acceso |
|---|---|---|
| `/` | Redirección por sesión y rol | Todos |
| `/login` | Acceso | Sin sesión |
| `/change-password` | Cambio obligatorio de contraseña temporal | Autenticado con `must_change_password` |
| `/app` (tabs) | Mis lotes | PRODUCTOR |
| `/app/register` | Registrar (selección de lote) | PRODUCTOR |
| `/app/qr` | Mis QR | PRODUCTOR |
| `/app/more` | Más | PRODUCTOR |
| `/app/lots/new` | Crear lote | PRODUCTOR (online) |
| `/app/lots/:id` | Detalle del lote | PRODUCTOR propietario |
| `/app/lots/:id/history` | Historial | PRODUCTOR propietario |
| `/app/lots/:id/harvest-summary` | Resumen de cosecha | PRODUCTOR propietario |
| `/app/activities/new?lotId&type` | Asistente de registro | PRODUCTOR |
| `/app/activities/:id` | Detalle de labor | PRODUCTOR propietario |
| `/app/activities/:id/edit` | Corrección (online) | PRODUCTOR propietario |
| `/app/qr/:lotId` | Etiqueta del lote | PRODUCTOR propietario |
| `/app/qr/scan` | Escáner | PRODUCTOR |
| `/app/sync` | Sincronización | PRODUCTOR |
| `/app/profile`, `/app/password`, `/app/help` | Perfil, contraseña, ayuda | PRODUCTOR |
| `/admin` | Dashboard | ADMIN |
| `/admin/producers`, `/admin/producers/new`, `/admin/producers/:id` | Padrón | ADMIN |
| `/admin/parcels`, `/admin/parcels/new`, `/admin/parcels/:id` | Parcelas | ADMIN |
| `/admin/lots`, `/admin/lots/new`, `/admin/lots/:id`, `/admin/lots/:id/publication` | Lotes y publicación | ADMIN |
| `/admin/activities`, `/admin/activities/new`, `/admin/activities/:id` | Consolidado de labores | ADMIN |
| `/admin/evidence-review` | Revisión de fotografías para publicación | ADMIN |
| `/admin/research`, `/admin/research/studies/:id`, `/admin/research/assessments/new`, `/admin/research/assessments/:id`, `/admin/research/sus` | Investigación | ADMIN |
| `/admin/reports` | Reportes y exportaciones | ADMIN |
| `/admin/audit` | Auditoría | ADMIN |
| `/admin/settings` | Configuración y estado del sistema | ADMIN |
| `/trace/:token` | Portal público | PÚBLICO |

Decisión `DF-04`: las rutas web del PRD general (`/app/lots`, `/admin/...`, `/trace/:token`) se implementan literalmente mediante carpetas `app/app/` y `app/admin/`. La tab “Mis lotes” vive en `/app` y `/app/lots` redirige a `/app`.

### 7.2. Guards

- `app/app/_layout.tsx`: si no hay sesión → `/login?next=...`; si rol ≠ PRODUCTOR → `/admin` o `AccessDeniedState`; si `must_change_password` → `/change-password`.
- `app/admin/_layout.tsx`: igual para ADMIN.
- `app/trace/[token].tsx`: **sin guard**. Nunca redirige al login. No requiere sesión ni base local.
- La sesión offline válida (≤ 30 días desde el último login online) permite entrar a `/app` sin red.

### 7.3. Deep links y esquema

- Esquema nativo: `agronex://`.
- Dominios asociados (App Links) configurados con `PUBLIC_TRACE_BASE_URL` cuando se confirme el dominio; hasta entonces el escáner abre el portal en navegador o vista interna.
- `Linking` con URL de trazabilidad abre `/trace/:token` dentro de la app (P1) y ofrece “Abrir en el navegador”.

### 7.4. Retroceso y salida de formularios

- Formularios con cambios interceptan el retroceso (botón físico, gesto predictivo, navegación web) y muestran “¿Salir sin guardar?” con opción “Guardar borrador”.
- En web se usa `beforeunload` durante la edición de un formulario.

---

## 8. Pantallas de acceso

### FE-AUTH-01 — Login (`/login`) — P0

**Diseño:** pantalla centrada, wordmark AGRONEX arriba, tarjeta blanca máx. 420 px en web; en móvil a ancho completo con márgenes 16.

**Campos:** `DniField` (“DNI”), `PasswordField` (“Contraseña”). Botón `primary lg` “Ingresar”.

**Comportamiento:**

- Validación local: 8 dígitos; contraseña no vacía.
- Error de credenciales: mensaje genérico “DNI o contraseña incorrectos” bajo el botón; no indicar cuál falla.
- `429`: “Demasiados intentos. Espera unos minutos.” con cuenta regresiva si hay `Retry-After`.
- Sin conexión: si existe sesión offline válida para el DNI ingresado, mostrar opción “Continuar sin conexión” **sin validar contraseña nueva** (no hay validación local de contraseñas); si no, banner “Necesitas conexión para tu primer ingreso”.
- Tras login: si `must_change_password` → `/change-password`; si rol PRODUCTOR y sin bootstrap local → pantalla “Preparando tu cuaderno” (descarga de parcelas, lotes e historial) → `/app`; si ADMIN → `/admin`.
- Enlace “¿Olvidaste tu contraseña? Comunícate con el administrador.” (sin flujo de autoservicio).

**Estados:** normal, cargando, error de credenciales, bloqueado por intentos, sin conexión, servidor no disponible.

### FE-AUTH-02 — Cambio de contraseña obligatorio (`/change-password`) — P0

- Campos: contraseña actual (temporal), nueva, repetir. Indicador de requisitos (mínimo 10 caracteres) en lista con iconos, no barra de “fuerza” subjetiva.
- No se puede navegar a otra ruta hasta completarlo.
- Éxito → flujo normal de entrada.

### FE-AUTH-03 — Sesión vencida — P0

`SessionExpiredSheet` se muestra sobre la pantalla actual cuando el refresh falla con `401` estando online. Pide solo la contraseña (DNI prellenado, no editable), conserva formularios abiertos y la cola. Botón secundario “Cerrar sesión”.

---

## 9. App del productor

### 9.1. Estructura de tabs

Cuatro tabs inferiores, texto siempre visible:

1. **Mis lotes** (`layers`)
2. **Registrar** (`plus-circle`, resaltado)
3. **Mis QR** (`qr-code`)
4. **Más** (`menu`)

Encima de las tabs, cuando corresponda, el `OfflineBanner` o un `Banner` warning “N registros pendientes de enviar · Sincronizar”.

### FE-PROD-01 — Mis lotes (`/app`) — P0

**Contenido:**

- Cabecera: saludo por nombre, sector; chip de estado de red y pendientes.
- Agrupación por parcela (`h2` con nombre del predio, área total, densidad global con nota “según área total de la parcela”).
- Lista de `LotCard` por parcela: código (`h3`), año de plantación, árboles, área, densidad del lote, última labor registrada (tipo y fecha), `StatusPill` de publicación (Privado / Publicado / Archivado) y contador de pendientes locales.
- Búsqueda por código de lote si > 6 lotes.
- Botón “Nuevo lote” por parcela activa (requiere conexión; deshabilitado offline con explicación).
- FAB “Registrar labor” en compact.

**Estados:** cargando (skeleton de tarjetas), sin parcelas (“Aún no tienes parcelas asignadas. Comunícate con el administrador.”), sin lotes en parcela (“Crea tu primer lote”), datos, error, offline (datos locales con nota “Mostrando datos descargados el {fecha}”).

### FE-PROD-02 — Detalle del lote (`/app/lots/:id`) — P0

**Secciones:**

1. Cabecera: código grande, parcela, `StatusPill` publicación, botón “Ver QR”.
2. Datos del cultivo: especie, variedad, portainjerto (mostrar “No registrado” cuando corresponda; nunca un valor por defecto), año de plantación, área, árboles, distancias, densidad del lote (“árboles/ha, calculado con el área del lote”).
3. Acciones: “Registrar labor” (primary), “Historial”, “Resumen de cosecha”, “Editar datos” (campos permitidos: portainjerto, distancias, árboles, área con validación de superficie; requiere conexión).
4. Últimas 5 labores (`ActivityRow`) con enlace “Ver todo”.
5. Nota de sincronización si hay pendientes del lote.

Lote archivado: banner “Este lote está archivado. Se conserva el historial, pero no admite nuevas labores.” y sin botón de registrar.

### FE-PROD-03 — Historial (`/app/lots/:id/history`) — P0

- `FilterBar`: tipo (chips multi), rango de fechas (presets: últimos 30 días, campaña actual, personalizado), estado (vigentes / incluir anuladas).
- `Timeline` agrupada por mes; cada `ActivityRow` muestra icono, título (p. ej. “Fertilización · Orgánico”), fecha, resumen técnico corto (“2,5 kg/planta · Suelo”), fotos (contador), `StatusPill` de sync, marca “Corregida v3” o “Anulada”.
- Paginación por scroll infinito con `FlashList`; offline muestra lo descargado + borradores pendientes al inicio con separador “Pendientes en este teléfono”.
- Orden cronológico descendente por defecto; alternar ascendente.

### FE-PROD-04 — Resumen de cosecha (`/app/lots/:id/harvest-summary`) — P1

- Selector de periodo obligatorio y visible (por defecto: campaña actual = últimos 12 meses; editable).
- `KpiCard`: kilos cosechados, cantidad de envases (cajas y jabas por separado, nunca sumadas entre sí), número de cosechas, kilos por hectárea con nota “sobre {área} ha del lote, periodo {inicio}–{fin}, según kilos registrados”.
- Lista de cosechas del periodo. Anuladas excluidas y contadas aparte (“2 registros anulados no incluidos”).
- Aclaración: “Los pesos de postcosecha no se suman a los kilos cosechados.”

### FE-PROD-05 — Crear lote (`/app/lots/new`) — P0 (online)

Formulario en dos pasos:

1. **Parcela y plantación:** parcela (solo activas propias), año de plantación (`NumberField integer`, 2000–actual), portainjerto (`ChoiceCardGroup`: Duke 7, Topa Topa, Otro → campo descripción, No registrado). Especie y variedad se muestran fijas (“Persea americana · Hass”).
2. **Superficie y densidad:** área (ha), número de árboles, distancia entre filas (m), distancia entre plantas (m). Cálculo en vivo de densidad y de área disponible en la parcela (“Quedan 1,20 ha disponibles de 3,50 ha”). Error inline si excede.

Confirmación: “Se creó el lote **LOTE-AND-015**. Su código QR es permanente.” con botones “Ver QR” y “Registrar primera labor”. El código y QR llegan del servidor; la UI no los inventa.

Offline: la pantalla muestra `Banner` “Crear lotes requiere conexión” y el formulario deshabilitado.

### FE-PROD-06 — Registrar (`/app/register`) — P0

Paso 0 del asistente: selección de lote como lista de `LotCard` compactas (recientes primero) con búsqueda. Si viene desde el detalle del lote, se salta. Lotes archivados no aparecen.

### FE-PROD-07 — Asistente de registro (`/app/activities/new`) — P0

Pasos con `ProgressSteps`:

1. **Lote** (si no viene preseleccionado).
2. **Tipo de labor:** `ChoiceCardGroup` con los siete tipos, icono grande, texto en español.
3. **Datos de la labor:** formulario del tipo (ver §10). Campos comunes al inicio: fecha (default hoy), responsable (prellenado con el nombre del productor, editable), y al final observaciones privadas (`TextArea`, con nota “No se publican”).
4. **Fotografías:** `PhotoGrid` con “Tomar foto” y “Elegir de la galería”, máximo 5. En fertilización y sanidad se muestra tarjeta informativa “Se recomienda adjuntar una fotografía del producto o de la labor”; no bloquea.
5. **Revisión:** resumen legible de todos los campos con enlaces “Editar” por sección; botón `primary lg` “Guardar labor”.

Reglas UX:

- El botón Guardar entra en `loading` y se deshabilita al primer toque; la escritura local es transaccional (actividad + evidencias + outbox).
- Confirmación: pantalla completa con icono y texto según red: “Guardado en este teléfono. Se enviará cuando haya conexión.” o “Guardado y enviado.” cuando la sincronización inmediata tuvo éxito. Botones: “Registrar otra labor en este lote”, “Ver historial”, “Ir a Mis lotes”.
- Borrador automático cada cambio de paso; se recupera al volver (“Tienes un registro sin terminar del {fecha}. ¿Continuar?”).
- Nunca se envía directo a la API saltando la cola local; el camino es siempre local → outbox → sync (garantiza idempotencia y comportamiento igual online/offline).

### FE-PROD-08 — Detalle de labor (`/app/activities/:id`) — P0

- Cabecera: tipo con icono, fecha, lote, `StatusPill` de sync y estado (Vigente / Corregida vN / Anulada con motivo visible solo para el propio productor y admin).
- Ficha técnica en pares etiqueta–valor con unidades.
- Galería de evidencias con estado individual (Local / Subiendo / Subida / Reintentar / Necesita revisión) y botón “Reintentar foto” que reintenta solo esa foto.
- Acciones: “Corregir” (solo si sincronizada y online), “Editar” (si aún es pendiente local: se edita el borrador local y se reemplaza la operación pendiente **antes** de enviarla; si ya está en `SYNCING` no se permite).
- Si la operación está en `ACTION_REQUIRED`: tarjeta `danger` con el motivo en lenguaje claro (“El lote fue archivado”, “La fecha no es válida”) y acciones: “Corregir y reenviar” (crea una nueva operación) o “Descartar este registro” (confirmación explícita).

### FE-PROD-09 — Corrección (`/app/activities/:id/edit`) — P0 (online)

- Formulario del tipo prellenado, campo obligatorio “Motivo de la corrección”.
- Envía `base_version`; ante `409`, mostrar “Este registro fue modificado desde otro dispositivo” con opción de recargar y comparar (mostrar valores actuales frente a los editados).
- Éxito: “Corrección guardada (versión N)”.

### FE-PROD-10 — Mis QR (`/app/qr`) — P1

- Lista de lotes con miniatura QR SVG generada localmente a partir de `trace_url` almacenada (nunca recalculada con otro dominio), código de lote, estado de publicación.
- Botón “Escanear” en la cabecera.
- Nota informativa: “El QR es permanente. Publicar o retirar la ficha no lo cambia.”

### FE-PROD-11 — Etiqueta del lote (`/app/qr/:lotId`) — P1

- `LabelPreview` a escala: marca AGRONEX, código de lote, “Palto Hass”, “Andarapa · Apurímac · Perú”, nombre público autorizado o código público, QR con margen. Sin DNI, teléfono ni sellos.
- Acciones: “Guardar PNG” (Android: `view-shot` a 1200 px de ancho mínimo → `expo-media-library` o `expo-sharing`; web: canvas → descarga), “Compartir”, “Abrir ficha pública” (si publicada), “Copiar enlace”.
- Funciona offline para lotes descargados.

### FE-PROD-12 — Escáner (`/app/qr/scan`) — P1

- Solicita permiso; si se deniega, `EmptyState` con “Abrir ajustes”.
- `CameraView` con recuadro guía, linterna, y detección con debounce: una misma URL no se procesa dos veces en 3 s.
- Solo acepta URLs `https` cuyo host coincida con `PUBLIC_TRACE_BASE_URL` (o dominios de redirección configurados). Otros códigos: hoja “Este código no es de AGRONEX” con el texto plano visible, sin navegar.
- Online: abre `/trace/:token` en vista interna. Offline: si el token corresponde a un lote local propio, abre su detalle local con aviso; si no, “Esta consulta requiere conexión”.

### FE-PROD-13 — Sincronización (`/app/sync`) — P0

- Cabecera: estado (Todo sincronizado / N pendientes / Sincronizando… / Sin conexión), última sincronización correcta, botón “Sincronizar ahora”.
- Lista de operaciones pendientes con lote, tipo, fecha, estado, intentos, próximo intento y error legible.
- Sección “Fotografías pendientes” separada.
- Sección “Necesitan revisión” arriba, en `danger.50`.
- Enlace “¿Qué significa cada estado?” → ayuda.
- Aviso permanente pequeño: “Los registros pendientes existen solo en este teléfono hasta que se envían. No desinstales la app ni borres sus datos si tienes pendientes.”

### FE-PROD-14 — Más (`/app/more`) — P0

Lista: Perfil, Sincronización (con contador), Cambiar contraseña, Ayuda, Acerca de (versión de app, SDK, `device_id` parcial), Cerrar sesión.

**Cerrar sesión con pendientes:** diálogo “Tienes N registros sin enviar. Si cierras sesión, quedarán guardados y bloqueados para tu usuario hasta que vuelvas a ingresar.” Opciones: “Cancelar”, “Cerrar sesión y conservar”, y en un segundo paso explícito “Descartar pendientes” (requiere escribir “DESCARTAR” o confirmación doble). Nunca se reasignan pendientes a otro usuario.

### FE-PROD-15 — Perfil (`/app/profile`) — P1

Solo lectura: nombres, sector, teléfono, DNI enmascarado (`****1234`), estado de autorizaciones de publicación (texto informativo; los cambios los registra el administrador).

### FE-PROD-16 — Ayuda (`/app/help`) — P1

Contenido estático offline: cómo registrar una labor, qué significa cada estado de sincronización, cómo imprimir la etiqueta, qué información se publica, contacto del administrador.

---

## 10. Formularios de labores (especificación UX)

Todos comparten: fecha (`DateField`, hoy por defecto, sin futuro, ≥ año de plantación), responsable (`TextField`), observaciones privadas (`TextArea`). Los esquemas Zod de `technical_details` vienen de `packages/contracts`; el frontend solo los consume.

Números: `NumberField` acepta “2,5” y “2.5”; se normaliza a `2.5`. Cero no se acepta donde la regla exige > 0; los campos opcionales desconocidos se dejan vacíos (nunca 0).

### 10.1. Riego — P0

| Campo | Componente | Regla |
|---|---|---|
| Método | `SegmentedControl` Goteo / Gravedad / Otro | Obligatorio; “Otro” despliega descripción |
| Horas de riego | `NumberField` decimal, sufijo “h” | > 0 |
| Volumen estimado | `NumberField` decimal, sufijo “m³”, ayuda “Déjalo vacío si no lo conoces” | Opcional; si se informa > 0 |

### 10.2. Fertilización — P0

| Campo | Componente | Regla |
|---|---|---|
| Tipo | `SegmentedControl` Orgánico / Químico | Obligatorio |
| Producto | `TextField` con sugerencias de productos usados antes por el productor (locales) | Obligatorio |
| Dosis | `UnitField` (kg/planta, g/planta, kg/ha, L/ha, mL/planta, g/L, mL/L, Otra → nombre) | > 0; unidad obligatoria |
| Método | `ChoiceCardGroup` Suelo / Fertirriego / Foliar / Otro | Obligatorio; “Otro” pide descripción |
| Fotografía | Recomendada | Tarjeta informativa, no bloqueante |

No se muestran totales calculados (kg totales) sin datos suficientes.

### 10.3. Poda y labores culturales — P0

| Campo | Componente | Regla |
|---|---|---|
| Subtipo | `SegmentedControl` Poda / Deshierbe | Obligatorio |
| Tipo de poda | `ChoiceCardGroup` Formación / Producción / Sanitaria | Solo visible si Subtipo = Poda |
| Descripción | `TextArea` | Opcional |

### 10.4. Control de plagas y enfermedades — P0

| Campo | Componente | Regla |
|---|---|---|
| Plaga o enfermedad | `TextField` con sugerencias locales | Obligatorio |
| Producto aplicado | `TextField` | Obligatorio |
| Ingrediente activo | `TextField` | Opcional |
| Dosis | `UnitField` | > 0 |
| Periodo de carencia | `NumberField integer`, sufijo “días”, ayuda “Según la etiqueta del producto” | ≥ 0, ingresado por el usuario; nunca sugerido automáticamente |
| Observaciones | `TextArea` | Opcional; nota “Si solo hiciste monitoreo sin aplicar, descríbelo aquí” |

Texto legal breve al pie: “Este registro documenta lo aplicado; no es una recomendación.”

### 10.5. Cosecha — P0

| Campo | Componente | Regla |
|---|---|---|
| Tipo de envase | `SegmentedControl` Caja / Jaba | Obligatorio |
| Cantidad de envases | `NumberField integer` | > 0 |
| Peso neto | `NumberField` decimal, sufijo “kg” | > 0 |
| Observaciones de calidad | `TextArea` | Opcional |

No se calcula ni sugiere peso a partir del número de envases.

### 10.6. Postcosecha y embalaje — P1

| Campo | Componente | Regla |
|---|---|---|
| Cosecha de referencia | `SelectField` con cosechas del mismo lote (remotas + pendientes locales, marcadas) | Obligatorio; muestra fecha y kilos |
| Fecha | `DateField` | ≥ fecha de la cosecha elegida |
| Descripción de selección | `TextArea` | Opcional |
| Peso final | `NumberField` decimal “kg” | > 0 |
| Comprador | `TextField` | Al menos uno de comprador o destino |
| Destino comercial | `TextField` | Al menos uno de comprador o destino |
| Código de lote de acopio | `TextField` | Opcional |

Nota visible: “Comprador y destino son privados y no se publican.”

Si la cosecha de referencia es un borrador local, la UI registra la dependencia en el outbox para enviar primero la cosecha.

### 10.7. Aplicación de otros insumos — P1

| Campo | Componente | Regla |
|---|---|---|
| Producto | `TextField` | Obligatorio |
| Finalidad | `TextField` | Obligatorio |
| Dosis | `UnitField` | > 0 |
| Método de aplicación | `TextField` / sugerencias | Obligatorio |
| Observaciones | `TextArea` | Opcional |

Aviso: “Si es un fertilizante o un tratamiento sanitario, regístralo en su propia labor.”

---

## 11. Panel de administración

### 11.1. Layout

- **Sidebar** (≥ 1024 px) de 264 px: logo, grupos “Operación” (Dashboard, Productores, Parcelas, Lotes, Labores, Revisión de fotos), “Investigación” (Estudios y evaluaciones, SUS), “Análisis” (Reportes, Auditoría), “Sistema” (Configuración). Pie con usuario y “Cerrar sesión”.
- **Contenido**: `PageHeader` + área con ancho máximo 1440 px, márgenes 32.
- **Drawer** debajo de 1024 px con el mismo menú.
- Patrón maestro-detalle en `wide`: tabla a la izquierda, panel de detalle a la derecha.
- Filtros y paginación siempre reflejados en la URL para compartir y recargar.

### FE-ADM-01 — Dashboard (`/admin`) — P1

- `KpiCard`: productores activos, parcelas activas, lotes activos, labores últimos 30 días, kilos cosechados en el periodo (con área y periodo), registros con evidencia (%), evaluaciones completas/incompletas.
- Selector de periodo global.
- Listas: últimas labores recibidas, fotografías pendientes de revisión, lotes con publicación pendiente, operaciones rechazadas recientes (`ACTION_REQUIRED` reportadas por la API si existe endpoint; si no, omitir en V1).
- Estado del sistema: `/health/ready`, versión de API.

### FE-ADM-02 — Productores (`/admin/producers`) — P0

- `DataTable`: DNI, nombres, apellidos, sector, teléfono, estado, autorizaciones (iconos con tooltip), última labor, acciones.
- Búsqueda por DNI/nombre; filtros de estado y sector.
- **Nuevo productor** (`/admin/producers/new`): DNI, nombres, apellidos, teléfono, sector (lista de sectores de Andarapa editable en Configuración), nombre público opcional. Al guardar, la API devuelve una contraseña temporal que se muestra **una sola vez** en un diálogo con botón copiar y advertencia; nunca se vuelve a mostrar.
- **Detalle** (`/admin/producers/:id`): pestañas Datos, Parcelas y lotes, Autorizaciones de publicación (registrar alcance: publicación del lote, nombre público, fotografías; con fecha, quien registra y referencia de evidencia), Credenciales (Restablecer contraseña → muestra temporal una vez; Desactivar con motivo).

### FE-ADM-03 — Parcelas (`/admin/parcels`) — P0

- Tabla: nombre, productor, sector, área total, lotes activos, área asignada / disponible, densidad global, estado.
- Formulario: productor (buscador), nombre del predio, sector, área total (ha > 0). Edición no permite cambiar productor (campo bloqueado con nota “La titularidad no se transfiere desde aquí”). Validación inline: no reducir área por debajo de la suma de lotes activos.
- Archivar: diálogo con consecuencia (“Los lotes de esta parcela no admitirán nuevas labores”).

### FE-ADM-04 — Lotes (`/admin/lots`) — P0

- Tabla: código, productor, parcela, año, área, árboles, densidad, estado, publicación, última labor.
- Crear lote (mismo formulario que productor, con selector de productor y parcela).
- Detalle: datos, historial, QR/etiqueta, y pestaña **Publicación** (`/admin/lots/:id/publication`):
  - Checklist de requisitos: autorización de publicación registrada, autorización de nombre público (opcional), lote activo o archivado con ficha histórica.
  - Vista previa exacta de la ficha pública con el DTO público (lo que ve el comprador).
  - Interruptor Publicar / Retirar con motivo; texto “El QR y la URL no cambian”.
  - Selección de nombre a mostrar: nombre público autorizado o código público.

### FE-ADM-05 — Labores (`/admin/activities`) — P0

- Tabla consolidada con filtros: productor, parcela, lote, tipo, rango de fechas, estado (vigente/anulada), con/sin evidencia.
- Detalle: ficha técnica, evidencias con estado de publicación, historial de versiones (antes/después de cada corrección, motivo, autor, fecha), auditoría relacionada.
- Acciones: Corregir (con motivo), **Anular** (diálogo con motivo obligatorio; si la API responde `409` por dependencias, mostrar cuál —p. ej. postcosecha vinculada— y no ofrecer cascada), Registrar labor en nombre de un productor (`/admin/activities/new`, mismo asistente con selector de productor/lote; online).

### FE-ADM-06 — Revisión de evidencias (`/admin/evidence-review`) — P1

- Cola de fotografías privadas con filtros (productor, lote, tipo, fecha). Vista de tarjeta grande con contexto de la labor.
- Acciones: Aprobar para publicación (requiere autorización de fotografías del productor; si falta, botón deshabilitado con motivo), Rechazar/Mantener privada, Retirar publicación.
- Recordatorio fijo: “No publiques comprobantes, rostros ni documentos con datos personales.”

### FE-ADM-07 — Investigación (`/admin/research`) — P1

- **Estudios:** lista y ficha (código, nombre, año, población de referencia, muestra objetivo, periodos pretest/postest, versión metodológica, estado de aprobación de codificación).
- **Participantes:** tabla con código seudonimizado, productor (visible solo aquí, nunca en exportaciones), estado, fecha de inclusión, completitud por fase e instrumento (VI pre, VI post, VD pre, VD post) con `StatusPill` Final / Borrador / Sin registrar.
- **Nueva evaluación** (`/admin/research/assessments/new`): pasos Estudio → Participante → Fase (PRETEST/POSTEST) → Instrumento (VI/VD, versión mostrada) → Fecha de aplicación y periodo observado → Respuestas.
  - Cada ítem: enunciado, dimensión, `RadioGroup` con las opciones de la versión del instrumento, y alternativa “Sin respuesta” que exige motivo (`NOT_MEASURED`, `NOT_APPLICABLE`, `NOT_AVAILABLE`) con etiquetas en español y notas opcionales.
  - Nunca hay valor preseleccionado.
  - Barra de completitud “12 de 16 respondidos · 1 no aplicable”.
  - “Guardar borrador” y “Finalizar” (diálogo: “Una evaluación finalizada solo puede modificarse mediante una rectificación auditada”).
- **Detalle de evaluación:** respuestas, estado, revisiones (`supersedes`), botón “Rectificar” con motivo.
- **Aprobación de codificación** en la ficha del estudio: formulario con responsable, fecha, versión del instrumento, tabla de codificación mostrada (solo lectura), reglas de aplicabilidad, referencia al protocolo. Hasta que exista, todas las salidas se marcan “PROVISIONAL”.
- **SUS** (`/admin/research/sus`): participante, fecha, puntaje 0–100, referencia del instrumento, evaluador, evidencia privada opcional.

### FE-ADM-08 — Reportes y exportaciones (`/admin/reports`) — P1

- Pestañas: **Resumen** (KPIs con filtros), **Labores** (tabla con los mismos filtros), **Exportar**.
- Exportar: tarjetas “Excel operativo (.xlsx)”, “CSV operativo”, “Paquete SPSS (.zip: CSV largo, CSV pareado, diccionario, sintaxis .sps)”. Cada una muestra los filtros aplicados, el conteo estimado y un aviso de privacidad. El paquete SPSS muestra el estado de aprobación de codificación y, si falta, la etiqueta “PROVISIONAL — no usar como dataset definitivo”.
- Descarga: en web mediante `blob` y `<a download>`; en Android mediante `expo-file-system` + `expo-sharing`.
- Registro visible de exportaciones recientes (quién, cuándo, filtros).

### FE-ADM-09 — Auditoría (`/admin/audit`) — P1

- Tabla: fecha, actor, acción, tipo de entidad, entidad (enlace), motivo, `request_id`.
- Filtros por rango, actor, acción y entidad.
- Detalle lateral con `before/after` en vista de diferencias legible (sin JSON crudo por defecto; opción “Ver JSON”).

### FE-ADM-10 — Configuración (`/admin/settings`) — P2 en V1 salvo lo indicado

- Catálogo de sectores de Andarapa (P1, si la API lo expone; si no, lista fija en contratos).
- Información del sistema: versión web/API, `PUBLIC_TRACE_BASE_URL` efectiva, estado de salud.
- Nada de secretos.

---

## 12. Portal público (`/trace/:token`)

### FE-PUB-01 — Ficha de trazabilidad — P0

**Diseño:** una columna, ancho máximo 720 px, fondo blanco, tipografía grande, sin navegación de la app, sin login. Tiempo a contenido principal ≤ 2 s en red 3G rápida: sin fuentes bloqueantes (usar `font-display: swap` en web), imágenes con `expo-image` y carga diferida, sin librerías pesadas en esta ruta (división de código por ruta en web).

**Estructura:**

1. Cabecera: wordmark AGRONEX, “Trazabilidad del lote”, código de lote en `display`.
2. Resumen: Palto Hass · Persea americana; Origen: Andarapa, Andahuaylas, Apurímac, Perú; Año de plantación (solo el año); Productor: nombre público autorizado o código; “Última actualización: {fecha y hora}”.
3. Texto fijo: “Trazabilidad registrada en AGRONEX. Información declarada por sus usuarios.”
4. Filtros: tipo (chips), rango de fechas.
5. `Timeline` de actividades vigentes: fecha, tipo, resumen técnico permitido por el DTO público, fotografías aprobadas (miniaturas → visor).
6. Pie: “¿Qué es AGRONEX?” breve, sin enlaces a login.

**Prohibido:** DNI, teléfono, responsable, observaciones privadas, comprador/destino, motivos de anulación, cualquier sello o palabra “certificado”, JSON técnico.

**Estados:**

- Publicado: contenido.
- No disponible (token inexistente, privado o retirado; misma respuesta): “Esta información no está disponible” + texto neutro; sin distinguir causa.
- Sin conexión: “No se pudo cargar. Revisa tu conexión.” + Reintentar.
- Error del servidor: “Servicio temporalmente no disponible.” + `request_id`.

Ficha histórica de lote archivado: banda “Lote archivado — ficha histórica”.

---

## 13. Offline-first en el cliente

### 13.1. Persistencia local

Android (`expo-sqlite`, base `agronex.db`, WAL activado) y web (Dexie, base `agronex-{userId}`), con el **mismo contrato de repositorio** (`offline/db/adapter.ts`):

Tablas/colecciones: `local_profile`, `local_parcels`, `local_lots`, `local_activities`, `local_evidence`, `outbox`, `sync_metadata`, `drafts`, `suggestions` (productos/plagas usados por el usuario).

Todas las filas llevan `owner_user_id`; toda consulta filtra por el usuario de la sesión. Al cambiar de usuario nunca se leen filas ajenas.

Migraciones locales versionadas (`PRAGMA user_version` / Dexie `version()`), aditivas; una migración jamás borra `outbox` ni `local_evidence` con estado distinto de `UPLOADED`.

### 13.2. Archivos de evidencia

- Android: copiar la imagen normalizada a `Paths.document/evidence/{userId}/{evidenceId}.jpg` (API `File` de SDK 54). No depender del URI temporal de la cámara.
- Web: guardar `Blob` en Dexie (`local_evidence.blob`). Verificar `navigator.storage.estimate()`; si la cuota es insuficiente, informar antes de adjuntar.
- Normalización con `expo-image-manipulator`: lado mayor ≤ 1600 px, JPEG calidad 0,8, orientación corregida; la reexportación elimina EXIF (verificar en prueba técnica).
- Límite 5 MB tras normalizar; si se excede, recomprimir a 0,7 y avisar.

### 13.3. Outbox

Cada guardado crea, en una transacción local: fila en `local_activities` (estado `LOCAL`), filas en `local_evidence`, y una operación `CREATE_LABOR` en `outbox` con `operation_id` UUID, `entity_id`, `payload` inmutable (JSON validado por Zod), `depends_on` (UUID de cosecha si aplica), `schema_version`, `status = PENDING`, `attempts = 0`.

Estados: `PENDING`, `SYNCING`, `SYNCED`, `RETRY_WAIT`, `ACTION_REQUIRED`. Al iniciar la app, toda operación en `SYNCING` vuelve a `PENDING` (recuperación tras cierre forzado).

### 13.4. Motor de sincronización

- Disparadores: apertura de app, `AppState` a `active`, NetInfo a conectado, botón “Sincronizar ahora”, tras guardar una labor.
- Antes de enviar: sondeo `GET /health/ready` con timeout 5 s.
- Exclusión mutua: bandera en memoria + fila `sync_metadata.lock` con TTL; en web además `Web Locks API` (`navigator.locks`) o canal `BroadcastChannel` para elegir una sola pestaña.
- Algoritmo según PRD general §16.5: ordenar por dependencias, lotes de hasta 50 operaciones a `POST /labors/sync`, aplicar resultados individualmente (`ACCEPTED`/`ALREADY_APPLIED` → `SYNCED`; `RETRYABLE_ERROR` → `RETRY_WAIT` con backoff exponencial con jitter hasta 5 min; `REJECTED` → `ACTION_REQUIRED` con código y mensaje), luego subir evidencias de actividades sincronizadas con `PUT /labors/:id/evidence/:evidenceId` (una por una, reintentos independientes), luego refrescar bootstrap/historial e invalidar consultas de TanStack Query.
- `429`: respetar `Retry-After`. `401`: intentar refresh; si falla, pausar y mostrar `SessionExpiredSheet`; la cola no se toca.
- Una actividad se marca “Sincronizado” en la UI solo cuando su operación está `SYNCED` **y** todas sus evidencias `UPLOADED`.
- La sincronización en segundo plano (app cerrada) no se promete; `expo-background-task` queda como P2 oportunista.

### 13.5. Descarga de datos (bootstrap)

- Tras login online: `GET /sync/bootstrap` (perfil, parcelas, lotes) y descarga paginada de historial por lote (últimos 12 meses por defecto; más bajo demanda).
- Al abrir un lote online: refresco del historial comparando `version` antes de sustituir; los borradores pendientes nunca se sobrescriben.
- `sync_metadata` guarda `last_bootstrap_at`, `last_successful_sync_at`, `offline_session_expires_at`.

### 13.6. Web offline

- Service worker (Workbox) que precachea el shell de la app (`index.html`, JS, fuentes, iconos) generado tras `expo export`, con estrategia `NetworkFirst` para navegación y **sin** cachear `/api/*` privado.
- El portal público puede usar `StaleWhileRevalidate` solo para sus propios assets, no para datos.
- Aviso en `/app/sync` (web): “Borrar los datos del navegador puede eliminar registros no enviados.”

### 13.7. Sesión offline

- Al hacer login online se guarda `offline_session_expires_at = ahora + 30 días`.
- Sin red y con sesión no vencida: acceso a `/app` con datos locales.
- Vencida: pantalla “Para seguir registrando necesitas volver a ingresar con conexión”; los pendientes se conservan.

---

## 14. Sesión y seguridad en el cliente

- Access token solo en memoria (`session/store.ts`); nunca en almacenamiento persistente.
- Refresh token: Android en `expo-secure-store` (`requireAuthentication: false`, `keychainAccessible` equivalente Android por defecto); web en cookie HttpOnly gestionada por la API; el cliente web envía `credentials: 'include'` y el encabezado CSRF que provea la API.
- `http.ts`: añade `Authorization`, `X-Request-Id` (UUID por solicitud), `X-Client-Platform` y `X-App-Version`; ante `401` ejecuta un único refresh concurrente (cola de solicitudes en espera) y reintenta una vez.
- Logs del cliente (`lib/logger.ts`) nunca imprimen tokens, contraseñas ni payloads completos en producción.
- Enlaces externos solo `https`; el escáner no navega a dominios no reconocidos.
- En web, el bundle no incluye variables que no sean `EXPO_PUBLIC_*`; ninguna es secreta.
- Captura de pantalla no bloqueada (no es un requisito), pero las evidencias privadas viven en el directorio privado de la app.
- Doble toque: todos los botones de envío usan estado `loading` y los repositorios locales son idempotentes por `entity_id`.

---

## 15. Estado y datos remotos

- `QueryClient` con `staleTime` 60 s para listados, 5 min para metadatos de lotes; `retry` 2 solo para `GET`; `networkMode: 'offlineFirst'`.
- Claves de consulta normalizadas: `['lots', { producerId }]`, `['lot', id]`, `['activities', { lotId, filters }]`, `['admin', 'producers', params]`, `['trace', token]`.
- Los hooks del productor leen **primero el repositorio local** y sincronizan con el remoto cuando hay red (patrón local-first: `useLocalFirstQuery`). El admin usa consultas remotas directas.
- Mutaciones del productor sobre labores no usan `useMutation` contra la API; usan `outbox`. Mutaciones de admin y de datos maestros sí van directas a la API con invalidación de claves.
- Persistencia de caché de TanStack Query desactivada para datos sensibles; los datos offline viven en el repositorio local propio.

---

## 16. Accesibilidad

- Contraste WCAG AA verificado para todos los pares de tokens (documentar tabla de contraste en `docs/design-system.md`).
- `accessibilityRole`, `accessibilityLabel` y `accessibilityState` en todos los controles; `accessibilityLiveRegion` para cambios de estado de sincronización.
- Orden de foco lógico; en web, `Tab` recorre formularios, `Enter` envía, `Esc` cierra hojas y diálogos; anillo de foco visible `brand.600` 2 px.
- Tamaño de fuente del sistema respetado hasta 130 % sin recortar texto crítico (probar con `allowFontScaling` activo).
- No transmitir información solo con color (siempre icono + texto).
- Objetivos táctiles ≥ 48 dp con separación ≥ 8 dp.
- Prueba con TalkBack en: login, registrar riego, ver historial, sincronizar.

---

## 17. Textos y microcopy

Todos los textos viven en `src/i18n/es-PE.ts` (sin librería de i18n en V1; estructura preparada para añadirla).

Guía:

| Evitar | Usar |
|---|---|
| “Error 422: validation failed” | “Revisa los campos marcados” |
| “Sync” / “Upload” | “Enviar” / “Sincronizar” |
| “Token inválido” | “Tu sesión terminó. Vuelve a ingresar” |
| “Backend no disponible” | “No pudimos conectar con el servidor. Tus datos están guardados en este teléfono” |
| “Submit” | “Guardar labor” |
| “Null” / “N/A” | “No registrado” |
| “Certificado” | “Trazabilidad registrada” |

Fechas en formato “15 abr 2026” en listas y “15 de abril de 2026” en detalles; horas en 24 h con zona de Lima. Números con coma decimal y separador de miles con punto (`es-PE`).

---

## 18. Rendimiento

| Métrica | Meta | Cómo se mide |
|---|---|---|
| Arranque en frío hasta “Mis lotes” con datos locales | ≤ 2,5 s en gama media (Android 8–10) | Maestro + marca de tiempo en logs de desarrollo |
| Guardado local de una labor sin fotos | p95 ≤ 300 ms | Instrumentación en `outbox.repository` |
| Normalización de una foto de 12 MP | ≤ 3 s, con indicador de progreso | Prueba manual documentada |
| Scroll de historial con 1 000 registros | Sin caídas perceptibles (60 fps objetivo) | `FlashList` + perfilado |
| Portal público (web) | LCP ≤ 2 s en 3G rápida; bundle inicial de la ruta ≤ 250 kB gzip | Lighthouse en CI |
| Panel admin, tabla de 100 filas | Render < 100 ms tras respuesta | Perfilado en Chrome |

Prácticas: imágenes con `expo-image` y `recyclingKey`; listas con `FlashList` y `estimatedItemSize`; carga diferida de módulos pesados (`react-native-view-shot`, escáner, exportación) con `React.lazy` en web y `require` diferido en nativo; sin re-render global por cambios de red (contexto dividido).

---

## 19. Pruebas del frontend

### 19.1. Unitarias e integración de componentes (Jest + `jest-expo` + RNTL)

- Tokens y utilidades: formato de números (coma/punto), fechas Lima, DNI con ceros, cálculo de densidad para visualización.
- Cada formulario de labor: validaciones, normalización, mensajes de error, campos condicionales.
- Repositorio local con SQLite en memoria (`expo-sqlite` en Jest mediante mock oficial o `better-sqlite3` tras el adaptador) y Dexie con `fake-indexeddb`.
- Motor de sincronización con servidor simulado (`msw`): aceptación, `ALREADY_APPLIED`, reintentos, `429`, `401` + refresh, dependencias cosecha → postcosecha, foto fallida sin recrear la actividad, recuperación de `SYNCING` → `PENDING`.
- Aislamiento por usuario: usuario B no ve outbox de A.
- Guards de rutas.
- Componentes del sistema de diseño: accesibilidad básica (`accessibilityRole`, etiquetas), estados `loading/disabled`.

### 19.2. E2E web (Playwright)

- Login admin → crear productor → crear parcela → crear lote → ver QR.
- Login productor (web) → registrar riego con `context.setOffline(true)` → recargar → registro persiste → `setOffline(false)` → sincroniza sin duplicar.
- Portal público sin sesión: publicado, no disponible, sin conexión.
- Navegación directa y recarga en `/admin/lots` y `/trace/:token`.
- Exportación XLSX descargable.
- Dos pestañas: una sola sincroniza.

### 19.3. E2E Android (Maestro)

- Flujo completo: login → bootstrap → modo avión → registrar fertilización con foto → cerrar app → reabrir → pendiente visible → desactivar modo avión → “Sincronizado”.
- Permiso de cámara denegado.
- Cierre de sesión con pendientes y entrada con otra cuenta (no aparecen).
- Escáner con QR de AGRONEX y con QR ajeno.
- Fuente del sistema al 130 %.

### 19.4. Visual y accesibilidad

- Capturas de referencia de pantallas clave (Playwright `toHaveScreenshot`) en 360, 768 y 1280 px.
- `axe` en rutas web principales sin violaciones críticas.

### 19.5. Matriz de pruebas de interrupción (manual, documentada en `docs/test-evidence.md`)

Modo avión, red sin internet, Wi-Fi ↔ datos, cierre forzado, reinicio, disco lleno, cuota web insuficiente, archivo corrupto, token revocado, lote archivado con pendientes, doble toque, dos dispositivos, actualización de app con pendientes.

---

## 20. Configuración, build y distribución

### 20.1. `app.config.ts`

- `name: "AGRONEX"`, `slug: "agronex"`, `scheme: "agronex"`, `version` semántica, `android.package: "pe.agronex.app"` (confirmar), `android.versionCode` incremental.
- `newArchEnabled: true`.
- `android.permissions`: `CAMERA`, `READ_MEDIA_IMAGES` (solo si `media-library`), sin ubicación.
- `plugins`: `expo-router`, `expo-camera` (texto de permiso en español), `expo-image-picker`, `expo-secure-store`, `expo-sqlite`, `expo-font`, `expo-splash-screen`, `expo-build-properties` (`minSdkVersion: 26` explícito para hacer visible el objetivo; `enableMinifyInReleaseBuilds: true`), `expo-media-library` (solo escritura).
- `web.output: "single"`, `web.bundler: "metro"`, `web.favicon`.
- `experiments.typedRoutes: true`.
- `extra.eas.projectId` solo si se usa EAS.

### 20.2. Variables de entorno

| Variable | Uso |
|---|---|
| `EXPO_PUBLIC_API_URL` | Base de la API (`https://.../api/v1`) |
| `EXPO_PUBLIC_TRACE_BASE_URL` | Para reconocer QR y construir enlaces de vista previa (la URL del lote siempre viene del servidor) |
| `EXPO_PUBLIC_ENV` | `development` / `staging` / `production`; habilita `/dev/ui` y logs |
| `EXPO_PUBLIC_APP_NAME_SUFFIX` | Etiqueta “DEMO” en builds no productivos |

No hay secretos en el cliente. Archivos `.env.development`, `.env.production` sin credenciales; `.env.example` documentado.

### 20.3. `eas.json`

```json
{
  "cli": { "version": ">= 16.0.0" },
  "build": {
    "development": { "developmentClient": true, "distribution": "internal", "android": { "buildType": "apk" } },
    "preview":     { "distribution": "internal", "android": { "buildType": "apk" }, "env": { "EXPO_PUBLIC_ENV": "staging" } },
    "production":  { "android": { "buildType": "apk" }, "env": { "EXPO_PUBLIC_ENV": "production" } }
  }
}
```

Alternativa sin EAS (documentada): `npx expo prebuild --platform android` + `./gradlew assembleRelease` con keystore gestionado fuera del repositorio. Google Play no es criterio de aceptación.

### 20.4. Scripts (`apps/client/package.json`)

```bash
pnpm --filter client dev            # expo start
pnpm --filter client android        # expo run:android (development build)
pnpm --filter client web            # expo start --web
pnpm --filter client build:web      # expo export --platform web && workbox injectManifest
pnpm --filter client build:apk      # eas build -p android --profile preview (o script gradle)
pnpm --filter client lint
pnpm --filter client typecheck
pnpm --filter client test
pnpm --filter client test:e2e:web   # playwright
pnpm --filter client test:e2e:android # maestro test maestro/
pnpm --filter client doctor         # expo-doctor
```

### 20.5. Despliegue web

La salida de `build:web` se sirve desde el proxy HTTPS del PRD general con:

- Fallback SPA a `index.html` para cualquier ruta que no sea archivo.
- Cabeceras: CSP compatible con Metro web (sin `unsafe-eval` en producción), `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` (cámara solo mismo origen).
- Caché larga para assets con hash y `no-cache` para `index.html` y `sw.js`.

---

## 21. Plan de implementación del frontend

Alineado con las fases del PRD general.

### Fase 0 — Cimientos (1 semana)

- Proyecto Expo SDK 54 en `apps/client` dentro del monorepo pnpm.
- Prueba de compatibilidad (§3.3) y `docs/compatibility.md`.
- Sistema de diseño: tokens, `Text`, `Screen`, `Button`, `TextField`, `NumberField`, `SelectField`, `StatusPill`, `Banner`, `EmptyState`, `ErrorState`, `Skeleton`, `Dialog`, `BottomSheet`, `Toast`.
- Pantalla `/dev/ui`.
- Layout raíz, providers, `http.ts`, sesión, guards, login, cambio de contraseña.
- Esquema local y adaptadores SQLite/Dexie con migración v1.

**Salida:** login real contra API, redirección por rol, APK de desarrollo instalado, web servida con fallback SPA.

### Sprint 1 — Dominio maestro

- Admin: productores, parcelas, lotes (tablas, formularios, detalle), sidebar.
- Productor: Mis lotes, detalle, crear lote, bootstrap local.
- QR SVG y etiqueta (vista).

### Sprint 2 — Cuaderno y offline

- Asistente de registro y siete formularios.
- Fotos: captura, normalización, almacenamiento local.
- Outbox, motor de sincronización, pantalla de sincronización, estados en UI.
- Historial, detalle de labor, corrección online, edición de pendientes.
- Cierre de sesión con pendientes y aislamiento por usuario.

### Sprint 3 — QR, portal y publicación

- Etiqueta PNG, compartir, escáner.
- Portal público con DTO público y estados.
- Admin: publicación de lotes, autorizaciones, revisión de evidencias.
- Responsive completo y accesibilidad.

### Sprint 4 — Investigación, reportes y cierre

- Estudios, participantes, evaluaciones, SUS, aprobación de codificación.
- Reportes, exportaciones, auditoría, dashboard.
- Service worker web, pruebas E2E completas, matriz de interrupción, APK de producción, documentación de usuario.

---

## 22. Decisiones de frontend propuestas

| ID | Tema | Decisión |
|---|---|---|
| DF-01 | Salida web | SPA (`web.output: "single"`) con fallback en proxy; SSR del portal como P2 |
| DF-02 | Panel admin | Mismo proyecto Expo, rutas `/admin`, optimizado para escritorio |
| DF-03 | Librería UI | Sistema de diseño propio con `StyleSheet` y tokens; sin framework de UI de terceros |
| DF-04 | Rutas | Carpetas `app/app/` y `app/admin/` para reproducir las rutas web del PRD general |
| DF-05 | Tipografía | Inter en todas las plataformas para consistencia; números tabulares |
| DF-06 | Iconos | `lucide-react-native`, siempre con texto |
| DF-07 | Camino de escritura del productor | Toda labor pasa por outbox local aunque haya red |
| DF-08 | Edición de pendientes | Permitida solo mientras la operación esté `PENDING`/`RETRY_WAIT`; reemplaza el payload antes de enviar |
| DF-09 | Etiqueta PNG | `react-native-view-shot` en Android; canvas + `qrcode` en web |
| DF-10 | Escáner web | P2; en V1 el escáner es Android |
| DF-11 | Modo oscuro | P2; V1 solo tema claro con alto contraste |
| DF-12 | Sugerencias de productos/plagas | Locales por usuario, sin catálogo central en V1 |
| DF-13 | Historial descargado | Últimos 12 meses por lote por defecto; más bajo demanda |
| DF-14 | Sincronización en segundo plano | No prometida; `expo-background-task` como P2 oportunista |
| DF-15 | Estado global | React state + TanStack Query + repositorio local; sin Redux/Zustand salvo necesidad documentada |
| DF-16 | Coordinación de pestañas web | `navigator.locks` con fallback a `BroadcastChannel` |
| DF-17 | minSdk | `26` explícito en `expo-build-properties` para reflejar el objetivo; ajustar solo con decisión registrada |

---

## 23. Definition of Done del frontend

- [ ] `expo-doctor`, lint, typecheck y pruebas unitarias pasan en CI.
- [ ] APK instalado y probado en un dispositivo Android 8.x real o emulador API 26; resultado documentado.
- [ ] Web exportada, servida con fallback SPA; navegación directa y recarga funcionan en todas las rutas.
- [ ] Todas las pantallas implementan los estados obligatorios (cargando, vacío, datos, error, sin conexión, sesión vencida, acceso denegado cuando aplica).
- [ ] Los siete formularios validan con los esquemas de `packages/contracts`.
- [ ] Registro offline persiste tras cerrar y reabrir la app; fotos incluidas.
- [ ] Sincronización idempotente comprobada con servidor simulado y real.
- [ ] Estados de sincronización visibles y correctos (una labor con fotos pendientes no aparece como sincronizada).
- [ ] Pendientes aislados por usuario en el dispositivo.
- [ ] QR generado desde `trace_url` del servidor; etiqueta PNG impresa y leída con un teléfono externo.
- [ ] Portal público abre sin sesión y no muestra ningún campo privado (prueba automatizada contra la lista de §12).
- [ ] Ningún texto de certificación en la interfaz.
- [ ] Evaluaciones sin respuestas preseleccionadas; respuestas faltantes exigen motivo.
- [ ] Exportaciones descargables en web y Android.
- [ ] Contraste AA verificado; TalkBack probado en flujos principales; teclado web funcional.
- [ ] Sin secretos en el bundle; sin credenciales en `localStorage`/AsyncStorage.
- [ ] No hay botones principales sin funcionalidad ni datos simulados en producción.
- [ ] Decisiones `DF-xx` y desviaciones registradas en `docs/decisions.md`.

---

## 24. Validaciones externas pendientes del frontend

| Tema | Predeterminado | Validación necesaria |
|---|---|---|
| Android mínimo | API 26 objetivo, minSdk RN 24 | Prueba en dispositivos reales de los productores |
| Dominio del QR | `EXPO_PUBLIC_TRACE_BASE_URL` configurable | Confirmar dominio y App Links |
| `android.package` | `pe.agronex.app` | Confirmar identificador definitivo antes del primer APK de producción |
| Firma del APK | Keystore fuera del repositorio | Entregar/crear keystore de forma segura |
| Identidad visual | Wordmark e icono propuestos | Aprobación del responsable |
| Textos de ayuda y manuales | Borrador del equipo | Revisión con capacitadores de campo |
| Prueba SUS | Registro del puntaje | Aplicación real con el instrumento aprobado |
| Impresión de etiquetas | PNG 1200 px, fondo blanco | Prueba real de impresión y lectura en campo |
| Diseño con usuarios | Prototipo funcional | Sesión de prueba con al menos 3 productores antes del Sprint 3 |

---

## 25. Instrucciones para Claude Code (frontend)

1. Leer este documento y el PRD general antes de crear archivos.
2. Ejecutar la Fase 0 completa y detenerse si la compatibilidad crítica falla; documentar.
3. Construir por flujos verticales: pantalla → hook → repositorio local/API → prueba.
4. Consumir exclusivamente los contratos de `packages/contracts`; no duplicar tipos.
5. Usar solo componentes del sistema de diseño; si falta uno, crearlo en `design-system/components` con prueba y ejemplo en `/dev/ui`.
6. Toda pantalla nueva incluye sus estados obligatorios desde el primer commit.
7. Toda escritura del productor sobre labores pasa por el outbox; nunca llamar `POST /labors` directamente desde la UI del productor.
8. No introducir `AsyncStorage`/`localStorage` para credenciales ni datos privados.
9. Ejecutar `expo-doctor`, `typecheck`, `lint` y `test` antes de cerrar cada tarea; registrar resultados en `docs/implementation-status.md`.
10. Reportar al cerrar cada fase: pantallas completadas, componentes añadidos, pruebas ejecutadas, resultados en Android y web, riesgos, bloqueos y decisiones `DF-xx` nuevas.

Prohibido: pantallas con arrays mock en producción, ocultar botones como único control de permisos, cambiar el QR o su URL en el cliente, mostrar sellos de certificación, publicar fotos por defecto, borrar pendientes por errores de red, elevar el Android mínimo sin registrarlo, afirmar pruebas no ejecutadas.

---

## 26. Escenario de aceptación del frontend

1. ADMIN entra por web en escritorio, crea un productor y ve la contraseña temporal una sola vez.
2. Crea una parcela y comprueba en la tabla el área disponible.
3. El productor instala el APK en Android 8, ingresa, cambia su contraseña y espera “Preparando tu cuaderno”.
4. Crea un lote; ve su código y QR permanentes.
5. Activa modo avión; registra riego, fertilización con foto y cosecha desde el asistente; cada confirmación dice “Guardado en este teléfono”.
6. Cierra la app, la reabre: los tres registros y la foto siguen en el historial con “Pendiente de enviar”.
7. Desactiva modo avión; la pantalla de sincronización pasa a “Todo sincronizado”; ningún registro se duplica tras forzar un reintento.
8. ADMIN revisa las labores, registra autorizaciones, publica el lote y aprueba la foto viendo la vista previa pública.
9. Un tercero escanea la etiqueta impresa con su teléfono sin cuenta y ve la ficha en menos de 2 s.
10. El productor registra una postcosecha referenciando la cosecha; el comprador recarga el mismo QR y ve la actualización, sin comprador ni destino.
11. ADMIN registra evaluaciones pretest/postest sin valores preseleccionados y exporta el paquete SPSS marcado como provisional hasta aprobar la codificación.
12. Las pruebas automatizadas del frontend y la matriz de interrupción quedan documentadas con evidencia.

Si este escenario no puede completarse en Android y web con el mismo código base, el frontend de AGRONEX no está terminado.
