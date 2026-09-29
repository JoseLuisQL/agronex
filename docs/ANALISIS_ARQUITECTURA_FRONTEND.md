# Análisis de Arquitectura y Evaluación Vista por Vista del Frontend — AGRONEX V2
**Sistema Multiplataforma de Trazabilidad y Gestión Agrícola para Palto Hass (Andarapa, Apurímac, Perú)**

---

## 1. Resumen Ejecutivo de la Arquitectura del Frontend

El frontend de **AGRONEX V2** está implementado sobre **Expo SDK 54** y **React Native 0.81.5**, con enrutamiento basado en archivos mediante **Expo Router v6** (`expo/app/`). Funciona de manera simétrica como **Android APK nativo** y **Web SPA de escritorio**, compartiendo el 100% de la lógica de negocio, contratos Zod (`packages/contracts`) y motor de sincronización offline.

### 1.1 Pilares Fundamentales

| Pilar | Implementación Técnica | Garantía Operativa |
|---|---|---|
| **Offline-First Radical** | Reductor `applyOutbox(snapshot, outbox, user)` + `AsyncStorage` | **0 ms de latencia visual**; captura continua de labores en valles sin cobertura celular |
| **Canal Único de Mutaciones** | `POST /api/sync` (`actions: ClientAction[]`) | Cero llamadas REST de mutación granulares; idempotencia y deduplicación transaccional |
| **Particionamiento por DNI** | Claves `agro_snap_v1_{dni}`, `agro_outbox_v1_{dni}`, `agro_rejected_v1_{dni}`, `agro_uploads_v1_{dni}` | Aislamiento estricto multi-productor en un mismo dispositivo móvil |
| **Separación Binarios / Metadatos** | `enqueueUploads` + `processUploadQueue` asíncrono hacia `POST /api/upload` | El envío de labores es inmediato y ultraligero (JSON); las fotos se transfieren en segundo plano |
| **Estricto Cumplimiento Visual** | **100% libre de emojis**; iconografía vectorial con `MaterialIcons` | Estética corporativa Enterprise Agritech y alto contraste solar andino |

---

## 2. Mapa y Análisis Exhaustivo de las 15 Vistas del Sistema

### Estructura de Rutas (`expo/app/`)

```
expo/app/
├── index.tsx                  (0) Despachador Raíz y Route Guard Canónico
├── (auth)/
│   └── login.tsx              (1) Portal de Acceso Institucional y Demo Roles
├── (admin)/
│   ├── _layout.tsx            (2) Shell Administrativo y DesktopSidebar
│   ├── index.tsx              (3) Consola Territorial / Dashboard General
│   ├── producers.tsx          (4) Padrón Oficial de Productores (Muestra N=14)
│   ├── users.tsx              (5) Gestión de Usuarios y Roles RBAC
│   ├── parcels.tsx            (6) Catastro de Parcelas Georreferenciadas (RN-04)
│   ├── lots.tsx               (7) Lotes Hass y Emisión de Pasaportes QR (RN-01, RN-05)
│   └── research.tsx           (8) Módulo Científico SPSS / Tesis Andarapa
├── (productor)/
│   ├── _layout.tsx            (9) Shell del Productor y Barra de 5 Tabs (64 px)
│   ├── index.tsx              (10) Panel de Campo del Productor
│   ├── lot/[id].tsx           (11) Ficha Técnica y Pasaporte Digital de Lote
│   ├── register-activity.tsx  (12) Cuaderno de Campo Offline (7 Labores, RN-02, RN-03)
│   └── offline-queue.tsx      (13) Bandeja de Sincronización Outbox y Diagnóstico
└── trace/
    └── [token].tsx            (14) Portal Público de Trazabilidad QR (Acceso Libre)
```

---

### Vista 0: Despachador Raíz y Route Guard (`expo/app/index.tsx`)
- **Propósito**: Resolver el estado inicial del dispositivo y redirigir al módulo correspondiente según la autenticación y rol RBAC.
- **Lógica**: Si la sesión está cargando desde `AsyncStorage`, muestra splash temático con spinner. Si no hay usuario activo, redirige a `/(auth)/login`. Si el rol es `admin`, redirige a `/(admin)`. Si es `productor`, a `/(productor)`.
- **Garantía**: Impide destellos de pantallas no autorizadas o saltos visuales en recargas web.

---

### Vista 1: Portal de Autenticación Institucional (`expo/app/(auth)/login.tsx`)
- **Propósito**: Entrada segura mediante DNI de 8 dígitos y contraseña con soporte offline radical.
- **Diseño Responsivo**:
  - *Desktop ($\ge 1024\text{px}$)*: Pantalla dividida. Panel izquierdo con fotografía de huertos de palto en terrazas andinas, ficha técnica de Andarapa (2,850 m.s.n.m.) y validación de materia seca. Panel derecho con consola institucional.
  - *Mobile ($< 1024\text{px}$)*: Tarjeta vertical sobria con barra técnica superior (SENASA/INIA, Online/Offline pip).
- **Seguridad**: Autenticación remota con `bcrypt` en backend y fallback a sesión particionada previa únicamente ante falla de red real. Accesos demo controlados por variable de entorno `EXPO_PUBLIC_ENABLE_DEMO_ACCESS=1`.

---

### Vista 2: Shell y Layout Administrativo (`expo/app/(admin)/_layout.tsx`)
- **Propósito**: Estructura base para ingenieros y administradores.
- **Guardias**: Valida `user.role === 'admin'`. Si un productor intenta acceder, es desviado automáticamente a `/(productor)`.
- **Diseño**:
  - *Desktop*: Renderiza `DesktopSidebar` fijo (280 px) con navegación institucional y telemetría de cola.
  - *Mobile*: Barra superior técnica con badge de red y scroll horizontal con chips para alternar entre los 6 submódulos administrativos.

---

### Vista 3: Consola Territorial / Dashboard Admin (`expo/app/(admin)/index.tsx`)
- **Propósito**: Supervisión ejecutiva y agronómica de todo el valle de Andarapa.
- **Métricas Derivadas**: Productores activos/totales, hectáreas georreferenciadas sumando $m^2 / 10000$, total de árboles en producción y comunidades del valle.
- **Componentes**: Bento Grid ejecutivo, tarjetas `StatCard`, bitácora de labores recientes con miniaturas `LaborThumbnail` y modales de emisión rápida de parcelas/lotes.

---

### Vista 4: Padrón Oficial de Productores N=14 (`expo/app/(admin)/producers.tsx`)
- **Propósito**: Gestión de la muestra experimental cuasi-experimental de 14 agricultores de Andarapa.
- **Funcionalidades**: Búsqueda en vivo por DNI, nombre, sector y comunidad. Filtrado por comunidades (Huancas, Chuspi, Andarapa Centro, Tullpay, Illanya) y estado (Activos/Inactivos). Enlace directo a marcación telefónica nativa (`tel:`), edición de datos con `ProducerFormModal` y habilitación/deshabilitación de accesos con confirmación modal.

---

### Vista 5: Gestión de Usuarios y Roles RBAC (`expo/app/(admin)/users.tsx`)
- **Propósito**: Administración de credenciales, roles institucionales y seguridad.
- **Funcionalidades**: Creación y edición de usuarios con `UserFormModal`, reseteo seguro de contraseña con `PasswordResetModal` e inhabilitación inmediata con actualización coordinada en el padrón de productores.

---

### Vista 6: Catastro de Parcelas Georreferenciadas (`expo/app/(admin)/parcels.tsx`)
- **Propósito**: Georreferenciación y catastro físico de huertos de palto Hass.
- **Regla Agronómica RN-04**: Valida estrictamente el rango altitudinal de **2,000 a 3,800 m s.n.m.** correspondiente al piso ecológico de Andarapa.
- **Componentes**: Desglose por tipo de riego (Goteo tecnificado, Gravedad, Aspersión), coordenadas GPS y generación integrada de Códigos QR vectoriales ISO/IEC 18004.

---

### Vista 7: Lotes Hass y Pasaporte QR (`expo/app/(admin)/lots.tsx`)
- **Propósito**: Registro de unidades productivas y emisión de identidades digitales inmutables.
- **Reglas RN-01 y RN-05**:
  - *RN-01*: Código correlativo inmutable `LOTE-AND-XXX` y UUID v4 como `qrToken` inmutable.
  - *RN-05*: Baja lógica obligatoria (`status = 'ELIMINADO_LOGICO'`), garantizando que ninguna labor histórica sea purgada de base de datos.
- **Parámetros**: Variedad (Hass/Fuerte), portainjerto (Topa Topa), densidad, año de siembra y área en $m^2$.

---

### Vista 8: Módulo Científico SPSS / Tesis Andarapa (`expo/app/(admin)/research.tsx`)
- **Propósito**: Soporte estadístico y contrastación de hipótesis para investigación de tesis en Andarapa.
- **Variables Evaluadas**:
  - *Variable Independiente (VI)*: Sistema de Trazabilidad QR.
  - *Variable Dependiente (VD)*: Gestión Agrícola y Costos.
  - *Escala de Usabilidad (SUS)*: Usabilidad y facilidad de adopción por el agricultor.
- **Motor Estadístico**: Cálculo nativo en TypeScript de la $t$ de Student para muestras emparejadas ($N=14$), medias, diferencias y valor $p$.
- **Exportación**: Descarga directa de archivo de sintaxis oficial IBM SPSS (`.sps`) y matriz de datos en CSV (`agronex_matriz_datos.csv`).

---

### Vista 9: Shell del Productor y Bottom Navigation (`expo/app/(productor)/_layout.tsx`)
- **Propósito**: Entorno táctil ergonómico de campo.
- **Ergonomía de Faena**: Barra de navegación inferior con **altura de 64 px** y 5 pestañas de gran tamaño, pensadas para interactuar con la pantalla usando **guantes de campo**:
  1. *Inicio*: Dashboard y clima.
  2. *Parcelas*: Ficha técnica y QR de lote.
  3. *Cuaderno*: Registro rápido de labores en 0 ms.
  4. *Alertas*: Cola outbox con contador dinámico de mutaciones pendientes.
  5. *Sesión*: Perfil y salida segura.

---

### Vista 10: Panel de Campo del Productor (`expo/app/(productor)/index.tsx`)
- **Propósito**: Panel operativo diario del agricultor.
- **Componentes**: `OfflineBanner` con estado de señal y conteo de acciones locales, `SelectLotModal` para cambio inmediato de lote, semáforo de materia seca, tarjetas de indicadores agronómicos y bitácora con miniaturas `LaborThumbnail`.
- **Optimización**: Compacta para lectura en $\le 1.5$ pantallas en móvil, reduciendo fatiga visual.

---

### Vista 11: Ficha Técnica y Pasaporte de Lote (`expo/app/(productor)/lot/[id].tsx`)
- **Propósito**: Cuaderno digital detallado y pasaporte agronómico del lote.
- **Regla RN-03**: Medidor visual del porcentaje de materia seca con meta de exportación $\ge 21.5\%$.
- **Funcionalidades**: Visualización del código QR oficial, botón para abrir el portal de trazabilidad pública y filtro de labores por labor agronómica.

---

### Vista 12: Cuaderno Digital de Campo (`expo/app/(productor)/register-activity.tsx`)
- **Propósito**: Formulario de captura rápida para las **7 labores agronómicas**:
  1. **Cosecha**: Materia seca (RN-03), conteo de jabas, calibre y destino de exportación.
  2. **Riego**: Método (Goteo/Gravedad/Aspersión), horas de riego, volumen en $m^3$ y fuente hídrica.
  3. **Fertilización**: Dosis en kg, abono orgánico/biol/químico y método de aplicación.
  4. **Poda**: Sanitaria, formación, mantenimiento o rejuvenecimiento, con desinfección de herramientas.
  5. **Sanidad**: Plaga objetivo (Trips/Queresas), ingrediente activo, dosis y período de carencia en días.
  6. **Postcosecha**: Lote de empaque, lavado, desinfección y temperatura de cámara de frío en °C.
  7. **Aplicación de Insumos**: Bioestimulantes, enmiendas y reguladores de crecimiento con finalidad técnica.
- **Regla RN-02**: Bloqueo absoluto de fechas futuras en la zona horaria `America/Lima` (`validateNonFutureDate`).
- **Fotografía**: Soporte para hasta 3 evidencias fotográficas mediante `expo-image-picker`.

---

### Vista 13: Bandeja de Sincronización y Diagnóstico (`expo/app/(productor)/offline-queue.tsx`)
- **Propósito**: Centro de control del outbox y diagnóstico de conectividad.
- **Organización en 3 Pestañas**:
  - *Pendientes*: Acciones retenidas en `AsyncStorage` en espera de red.
  - *Rechazadas*: Acciones rechazadas por el servidor, con modal de edición en campo para corregir datos inválidos y re-despachar con nuevo UUID determinista.
  - *Evidencias*: Cola de fotos pesadas con conteo de intentos de subida y botón de retransmisión forzada.
- **Telemetría**: Medición de latencia de ping en tiempo real hacia los servidores centrales.

---

### Vista 14: Portal Público de Trazabilidad QR (`expo/app/trace/[token].tsx`)
- **Propósito**: Pasaporte digital público para compradores internacionales, supermercados y consumidores finales.
- **Acceso**: 100% público sin credenciales ni sesión.
- **Características**: Cabecera fotográfica panorámica en alta resolución, sellos de cumplimiento SENASA/GlobalGAP, ficha del productor en Huancas (Andarapa), porcentaje de materia seca, línea de tiempo de labores certificadas, galería de evidencias fotográficas georreferenciadas y formulario interactivo bilingüe (ES/EN) de saludo al productor.

---

## 3. Catálogo de Componentes y Sistema de Diseño

### 3.1 Modales Especializados
- `AssessmentModal`: Evaluación cuantitativa Likert 1-5 para instrumentos VI, VD y SUS en fases Pretest/Postest.
- `EvidenceInspectModal`: Visor a pantalla completa de fotografías de campo con metadatos técnicos.
- `ParcelLotModal`: Formulario unificado de creación y configuración de parcelas y lotes.
- `PasswordResetModal`: Modificación segura de contraseñas de usuarios.
- `ProducerFormModal`: Registro y edición de productores agrícolas del padrón.
- `SelectLotModal`: Conmutador flotante de lotes para el productor.
- `UserFormModal`: Creación de usuarios del sistema con asignación de roles.
- `DeleteActivityModal`: Confirmación y justificación técnica para la eliminación de labores.

### 3.2 Tokens de Diseño (Andean Agritech Field OS / Stitch MCP)
- **Colores de Alto Contraste Solar**: Verde Bosque Primario (`#005F2F`), Verde Biológico (`#187A41`), Hoja de Palto (`#2F6A42`), Menta Andino (`#AFEEBC`), Ocre Tierra Mineral (`#7F4300`), Fondo Crema Orgánico (`#F7F9F8`), Texto Carbón Profundo (`#062011`, Contraste AAA $\ge 7:1$).
- **Tipografía**: Chivo para jerarquías y títulos; Source Sans 3 para formularios y lectura; JetBrains Mono para códigos, fechas, altitud, coordenadas y valores numéricos.
- **Cero Emojis**: Iconografía 100% vectorial con `MaterialIcons`.

---

## 4. Pruebas y Verificación

El frontend cuenta con un suite completo de **34 pruebas unitarias automatizadas** que se ejecutan exitosamente en menos de 500 ms con `bun test`:
- Pruebas de particionamiento estricto por DNI en `AsyncStorage`.
- Pruebas del reductor puro `applyOutbox` con 0 ms de latencia visual.
- Pruebas de diferenciación de errores `REJECTED` vs `RETRYABLE`.
- Pruebas de detección de conectividad NetInfo y reconexión automática.
- Pruebas de validación de reglas de negocio agronómicas (RN-01 a RN-05).
- Pruebas del motor estadístico $t$ de Student para investigación científica.
