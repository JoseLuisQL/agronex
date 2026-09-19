# ARQUITECTURA GENERAL Y PLANTILLA DE SISTEMA: VITMATERNA
> **Guía Técnica de Referencia y Blueprint Arquitectónico para Nuevos Proyectos**  
> *Plataforma de Salud Digital / Aplicaciones de Misión Crítica con Arquitectura Offline-First, Dual-Backend (Edge + VPS/PostgreSQL) y Control de Acceso Basado en Roles (RBAC).*

---

## ÍNDICE GENERAL

1. [Resumen Ejecutivo y Filosofía del Sistema](#1-resumen-ejecutivo-y-filosofía-del-sistema)
2. [Stack Tecnológico Detallado](#2-stack-tecnológico-detallado)
3. [Arquitectura Global del Sistema](#3-arquitectura-global-del-sistema)
4. [Estructura Exhaustiva de Directorios y Archivos](#4-estructura-exhaustiva-de-directorios-y-archivos)
5. [Arquitectura Frontend en Detalle (`expo/`)](#5-arquitectura-frontend-en-detalle-expo)
6. [Sistema de Diseño, UI/UX y Accesibilidad](#6-sistema-de-diseño-uiux-y-accesibilidad)
7. [Arquitectura Backend Autoalojado (`server/`)](#7-arquitectura-backend-autoalojado-server)
8. [Arquitectura Backend Serverless (`functions/`) y Comparativa Dual-Backend](#8-arquitectura-backend-serverless-functions-y-comparativa-dual-backend)
9. [Dominio Clínico y Reglas de Negocio (Normativa MINSA)](#9-dominio-clínico-y-reglas-de-negocio-normativa-minsa)
10. [Estrategia Offline-First y Protocolo de Sincronización](#10-estrategia-offline-first-y-protocolo-de-sincronización)
11. [DevOps, Contenedores y Despliegue](#11-devops-contenedores-y-despliegue)
12. [Guía Maestra: Cómo Usar Este Proyecto como Plantilla para Nuevos Sistemas](#12-guía-maestra-cómo-usar-este-proyecto-como-plantilla-para-nuevos-sistemas)

---

## 1. RESUMEN EJECUTIVO Y FILOSOFÍA DEL SISTEMA

### 1.1 Misión y Contexto Operativo
VitMaterna es una solución HealthTech diseñada específicamente para entornos de vulnerabilidad geográfica y brecha digital, contextualizada operativamente en el Centro de Salud Talavera (Andahuaylas, Apurímac, Perú) a 2 926 m.s.n.m. Resuelve dos desafíos críticos:
1. Deserción en el control prenatal periódico.
2. Baja adherencia al tratamiento preventivo de anemia mediante suplementación con sulfato ferroso y ácido fólico.

### 1.2 Principios Rectores de Diseño
- **Offline-First Radical**: La pérdida de conectividad no degrada la interfaz ni bloquea las operaciones. Las gestantes y obstetras en campo continúan registrando acciones de forma ininterrumpida.
- **Servidor como Única Fuente de Verdad Clínica**: Ningún cálculo normativo (edad gestacional, fecha probable de parto, corrección de hemoglobina, estratificación de riesgo) se computa en el cliente móvil. El servidor valida y calcula de manera determinista; el cliente sólo proyecta optimísticamente y reconcilia.
- **Arquitectura Dual-Backend Intercambiable**: El cliente móvil desconoce la infraestructura subyacente gracias a un contrato API unificado (`/api/*`). Puede conectarse indistintamente a una instancia Cloudflare Workers + Durable Objects en el Edge o a un clúster autoalojado Bun + Hono + PostgreSQL 17 en VPS propio.
- **Micro-interacciones Guiadas (1-2 Toques)**: Diseñado para usuarias con baja alfabetización digital, eliminando formularios complejos en favor de casillas aumentadas, confirmaciones directas, botones de pánico georreferenciados y retroalimentación multimodal (háptica, visual y auditiva).
- **Control de Acceso Basado en Roles Estricto (RBAC)**: Segregación vertical y horizontal de datos en 3 niveles:
  - `gestante`: Vista restringida exclusivamente a su propia información de salud (`ownPatientId`), chat directo con obstetra asignada y reporte de signos de alarma.
  - `obstetra`: Monitor de alertas, semáforo de riesgo de su cohorte, agenda de citas sin colisión horaria y administración de suplementos y visitas domiciliarias.
  - `admin`: Supervisión de indicadores MINSA, gestión de personal sanitario, control del ciclo de vida de usuarios y configuración del entorno del sistema.

---

---

## 2. STACK TECNOLÓGICO DETALLADO

### 2.1 Frontend Móvil y Web (Monorepo `expo/`)
- **Runtime y Framework Base**: React Native 0.81.5 sobre Expo SDK 54 con soporte multiplataforma unificado (Android APK, iOS, Web SPA).
- **Enrutamiento**: Expo Router v6 basado en el sistema de archivos (`expo/app/`), navegación por grupos de rol con rutas protegidas (`(gestante)`, `(obstetra)`, `(admin)`).
- **Lenguaje**: TypeScript 5.3+ configurado en modo estricto (`strict: true`).
- **Gestión de Estado y Servidor**:
  - `@tanstack/react-query` v5: Orquestador del ciclo de sincronización periódica (`useQuery` con polling adaptativo de 2s en chat y 4s en reposo).
  - `@nkzw/create-context-hook`: Inyección de dependencias modular y ligera para el contexto global (`AppProvider`).
- **Persistencia Local**: `@react-native-async-storage/async-storage` con almacenamiento particionado por DNI (`vm_snap_v3_{dni}`, `vm_outbox_v3_{dni}`).
- **Detección de Red**: `@react-native-community/netinfo` para invalidación automática de consultas al restablecer conectividad física.
- **UI, Estilos e Iconografía**: StyleSheet nativo normalizado con tokens semánticos, `lucide-react-native` y `expo-symbols`.
- **Multimedia y Retroalimentación**: `expo-audio` (reproducción con ducking), `expo-haptics` (vibraciones táctiles de confirmación y advertencia), `expo-location` (coordenadas GPS para SOS).
- **Notificaciones**: `expo-notifications` para recordatorios locales basados en calendario y recepción de notificaciones remotas vía Expo Push Service.
- **Web Serving**: Nginx Alpine multi-stage en contenedor Docker (`expo/Dockerfile.web` y `expo/nginx.conf`).

### 2.2 Backend Nube Serverless (`functions/`)
- **Plataforma**: Cloudflare Workers + Durable Objects (`VitmaternaStore`).
- **Patrón de Persistencia**: Durable Object Storage transaccional en memoria y disco persistente replicado en el Edge de Cloudflare.
- **Enrutador**: Enrutador HTTP nativo en TypeScript dentro del Worker (`functions/index.ts` y `functions/store.ts`).

### 2.3 Backend Autoalojado VPS (`server/`)
- **Runtime**: Bun v1.2+ (ejecución de alta velocidad con soporte nativo de TypeScript y Web APIs).
- **Framework HTTP**: Hono v4 (enrutador minimalista de alto rendimiento con middleware CORS, compresión y manejo de errores tipado).
- **Motor de Base de Datos**: PostgreSQL 17 oficial con configuración optimizada y transacciones ACID completas.
- **Cliente de Base de Datos**: Controlador nativo `pg` (Pool de conexiones con transacciones por cliente dedicado para el proceso de sincronización).
- **Seguridad**: `bcryptjs` para hash de credenciales y generación criptográfica de tokens con UUID v4.
- **Tareas Asíncronas**: Scheduler interno (`setInterval`) para barrido de recordatorios cada 15 minutos sin cronjobs externos.
- **Integraciones Externas**:
  - Despachador de WhatsApp (`server/src/whatsapp/`) compatible con pasarelas OpenWA / Baileys REST.
  - Notificaciones Push HTTP hacia `https://exp.host/--/api/v2/push/send`.

---

---

## 3. ARQUITECTURA GLOBAL DEL SISTEMA

### 3.1 Diagrama de Capas y Componentes
```
┌────────────────────────────────────────────────────────────────────────┐
│                        CAPA DE PRESENTACIÓN                            │
│   Expo App (Android / Web) · AppProvider · Enrutamiento por Roles      │
│   ┌─────────────────────┐  ┌─────────────────────┐  ┌───────────────┐ │
│   │  (gestante) UI      │  │   (obstetra) UI     │  │  (admin) UI   │ │
│   │  - Home 1-2 toques  │  │   - Semáforo Riesgo │  │  - Métricas   │ │
│   │  - Pastillero       │  │   - Agenda Slots    │  │  - Usuarios   │ │
│   │  - SOS / Alarmas    │  │   - Ficha Gestante  │  │  - Auditoría  │ │
│   └─────────────────────┘  └─────────────────────┘  └───────────────┘ │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ Estado local optimista
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                     MOTOR CLIENTE OFFLINE-FIRST                        │
│   ┌───────────────────────────┐     ┌──────────────────────────────┐   │
│   │ Outbox Queue (AsyncStorage)│◄───►│ Reductor Optimista           │   │
│   │ - Operaciones con UUID    │     │ applyOutbox(Snapshot, Queue) │   │
│   └─────────────┬─────────────┘     └──────────────┬───────────────┘   │
└─────────────────┼──────────────────────────────────┼───────────────────┘
                  │                                  │
                  │ HTTPS POST /api/sync             │ Proyección
                  │ { actions: [...], presence }     │ en pantalla
                  ▼                                  │
┌────────────────────────────────────────────────────┴───────────────────┐
│                    PUERTA DE ENLACE / PROXY NGINX                      │
│   HTTP :8080 ──► "/" -> Web Static SPA  |  "/api" -> Hono Backend API   │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
       ┌────────────────────────────┴─────────────────────────────┐
       ▼                                                          ▼
┌──────────────────────────────┐           ┌─────────────────────────────┐
│ BACKEND VPS (Hono + Bun)     │           │ BACKEND EDGE (Cloudflare DO)│
│ - PoolClient PostgreSQL 17   │           │ - Durable Object Instance   │
│ - Transacción ACID por Sync  │           │ - Storage Key-Value API     │
│ - Engine Acciones Idempotente│           │ - Persistencia en Edge      │
│ - presence.ts (Memoria RAM)  │           │ - In-Memory Presence State  │
│ - Scheduler & WhatsApp Disp. │           │                             │
└──────────────┬───────────────┘           └──────────────┬──────────────┘
               │                                          │
               ▼                                          ▼
┌──────────────────────────────┐           ┌─────────────────────────────┐
│ BASE DE DATOS RELACIONAL     │           │ MOTOR CLÍNICO (clinical.ts) │
│ PostgreSQL 17                │           │ - Regla Naegele (FPP)       │
│ - app_config, users, patients│◄─────────►│ - Edad Gestacional (FUM)    │
│ - appointments, supplements  │           │ - Hb Corregida (-1.8 g/dL)  │
│ - intakes, messages, alerts  │           │ - Semáforo Riesgo (Puntaje) │
│ - applied_actions (dedup)    │           │ - Esquema MINSA 8 Controles │
│ - push_tokens, whatsapp_logs │           │                             │
└──────────────────────────────┘           └─────────────────────────────┘
```

### 3.2 Flujo de Datos y Modelo de Snapshot
1. **Autenticación Inicial**: Se envían DNI y contraseña a `/api/login`. El servidor responde con token `X-VM-Token`, perfil de usuario y el `Snapshot` inicial completo.
2. **Ciclo de Operación Normal**:
   - Toda interacción del usuario que modifica datos dispara `dispatch(action)`.
   - La acción recibe un ID determinista (`uuid` o `crypto.randomUUID()`) y timestamp ISO.
   - La acción se almacena en la cola local `outbox` en `AsyncStorage`.
   - `applyOutbox` computa inmediatamente la nueva vista proyectada de la interfaz (Optimistic UI).
3. **Ciclo de Reconciliación**:
   - `useQuery` ejecuta periódicamente el envío hacia `/api/sync`.
   - Si la red está inactiva, la consulta falla silenciosamente; la UI sigue operando con el último snapshot más la cola local.
   - Al volver la conectividad, se despacha el arreglo de `actions` pendientes junto con la información de presencia.
   - El servidor abre una transacción de base de datos, descarta las acciones ya ejecutadas consultando `applied_actions` (idempotencia estricta), procesa las restantes, actualiza la base de datos y retorna el nuevo `Snapshot` canónico consolidado.
   - El cliente recibe el `Snapshot`, elimina de la cola `outbox` las acciones confirmadas (`results[i].ok === true`), persiste el nuevo snapshot y renderiza la realidad del servidor.

---

---

## 4. ESTRUCTURA DE DIRECTORIOS EXHAUSTIVA

La jerarquía completa del repositorio y la función arquitectónica de cada módulo se detalla a continuación:

```
C:\Proyectos\rork-vit-matern-app-sync\
├── README.md                              # Documentación general y contratos del sistema
├── rork.json                              # Manifiesto de configuración de workspace Rork
├── .gitmodules                            # Configuración de submódulos Git (si aplica)
│
├── expo/                                  # APLICACIÓN FRONTEND (EXPO SDK 54 / REACT NATIVE)
│   ├── app/                               # Enrutamiento basado en archivos (Expo Router v6)
│   │   ├── _layout.tsx                    # Layout raíz: carga de fuentes, AppProvider, Toasts
│   │   ├── index.tsx                      # Guardia de navegación: redirección por rol o login
│   │   ├── login.tsx                      # Pantalla de autenticación con accesos demo de un toque
│   │   ├── +not-found.tsx                 # Manejador visual de rutas inexistentes (404)
│   │   ├── +native-intent.tsx             # Enrutamiento de deep-links nativos
│   │   │
│   │   ├── (gestante)/                    # RUTA PROTEGIDA: ROL GESTANTE
│   │   │   ├── _layout.tsx                # Contenedor y guardias de seguridad del rol gestante
│   │   │   ├── alarmas.tsx                # Reporte interactivo de signos de alarma obstétricos
│   │   │   ├── perfil.tsx                 # Configuración de perfil, audio y notificaciones
│   │   │   ├── (tabs)/                    # Navegación por pestañas inferiores (Gestante)
│   │   │   │   ├── _layout.tsx            # Configuración de barra de pestañas cálida
│   │   │   │   ├── inicio.tsx             # Home: semana gestacional, próxima cita, pastillero
│   │   │   │   ├── citas.tsx              # Historial y confirmación de citas MINSA
│   │   │   │   ├── tratamiento.tsx        # Pastillero interactivo de sulfato ferroso y ácido fólico
│   │   │   │   └── chat.tsx               # Chat clínico directo con la obstetra asignada
│   │   │   └── educacion/                 # Módulo de contenidos educativos offline
│   │   │       ├── index.tsx              # Biblioteca de artículos asignados y generales
│   │   │       └── [id].tsx               # Lector de artículo individual optimizado para lectura
│   │   │
│   │   ├── (obstetra)/                    # RUTA PROTEGIDA: ROL OBSTETRA
│   │   │   ├── _layout.tsx                # Contenedor y guardias de seguridad del rol obstetra
│   │   │   ├── programar.tsx              # Programador de citas con selector de slots libres
│   │   │   ├── medicamento.tsx            # Formulario de prescripción de medicamentos
│   │   │   ├── actualizar-datos.tsx       # Actualización de constantes vitales y FUM
│   │   │   ├── nueva-gestante.tsx         # Registro clínico de nueva gestante en padrón
│   │   │   ├── perfil.tsx                 # Perfil profesional y preferencias de la obstetra
│   │   │   ├── gestante/[id].tsx          # Ficha clínica integral y cálculo de riesgo
│   │   │   ├── chat/[id].tsx              # Hilo de mensajería con paciente específica
│   │   │   └── (tabs)/                    # Pestañas de trabajo operativo (Obstetra)
│   │   │       ├── _layout.tsx            # Configuración de tabs con insignias numéricas
│   │   │       ├── inicio.tsx             # Tablero de control: citas hoy, alertas, pendientes
│   │   │       ├── gestantes.tsx          # Padrón nominal con semáforo de riesgo y filtros
│   │   │       ├── agenda.tsx             # Calendario diario con control de cruces
│   │   │       ├── alertas.tsx            # Bandeja de emergencias SOS y signos de alarma
│   │   │       └── chat.tsx               # Bandeja de entrada de mensajes de pacientes
│   │   │
│   │   └── (admin)/                       # RUTA PROTEGIDA: ROL ADMINISTRACIÓN
│   │       ├── _layout.tsx                # Contenedor y guardias del panel institucional
│   │       ├── nuevo-usuario.tsx          # Creación de obstetras, gestantes o administradores
│   │       └── (tabs)/                    # Pestañas del panel administrativo
│   │           ├── _layout.tsx            # Configuración de tabs con acento ciruela
│   │           ├── inicio.tsx             # Resumen ejecutivo de población y coberturas
│   │           ├── reportes.tsx           # Generador de reportes consolidados (PDF e imprimible)
│   │           ├── usuarios.tsx           # Gestión de cuentas, activación y asignación
│   │           ├── educacion.tsx          # Gestor de contenidos y artículos educativos
│   │           ├── sistema.tsx            # Conmutador demo/producción y parámetros
│   │           └── perfil.tsx             # Configuración de la cuenta administrativa
│   │
│   ├── components/                        # COMPONENTES DE UI REUTILIZABLES
│   │   ├── AppButton.tsx                  # Botón normalizado con touch target >= 44pt
│   │   ├── Avatar.tsx                     # Renderizado de avatar con soporte de fotos y fallback
│   │   ├── Badges.tsx                     # Insignias de riesgo (verde, amarillo, rojo) y estado
│   │   ├── Card.tsx                       # Tarjeta clínica con borde fino y superficie plana
│   │   ├── ChatThread.tsx                 # Hilo de chat genérico con globos y marcas temporales
│   │   ├── ConfirmDialog.tsx              # Modal de confirmación para acciones destructivas
│   │   ├── DatePickerField.tsx            # Selector de fecha accesible con soporte web y nativo
│   │   ├── DayStrip.tsx                   # Tira horizontal de selección de días de la semana
│   │   ├── EditProfileModal.tsx           # Modal de edición rápida de datos de usuario
│   │   ├── EmptyState.tsx                 # Estado vacío ilustrado con mensaje empático
│   │   ├── Field.tsx                      # Campo de entrada con etiqueta accesible y validación
│   │   ├── HomeHeader.tsx                 # Encabezado estándar con foto de perfil y conexión
│   │   ├── LocationChip.tsx               # Botón interactivo para abrir GPS en mapas nativos
│   │   ├── MaintenanceGate.tsx            # Pantalla de bloqueo durante ventana de mantenimiento
│   │   ├── ModuleGrid.tsx                 # Cuadrícula modular para accesos directos
│   │   ├── OfflineBanner.tsx              # Barra persistente de estado sin conexión
│   │   ├── PresenceStatus.tsx             # Indicador en línea / última conexión / escribiendo
│   │   ├── PressableScale.tsx             # Envoltorio táctil con micro-animación de escala
│   │   ├── ProfilePhoto.tsx               # Componente interactivo para carga de foto de perfil
│   │   ├── ProgressRing.tsx               # Anillo SVG de porcentaje de adherencia y metas
│   │   ├── SectionHeader.tsx              # Cabecera de sección con títulos y subtítulos
│   │   ├── Segmented.tsx                  # Selector de segmentos horizontal accesible
│   │   ├── SlotGrid.tsx                   # Cuadrícula de horarios (08:00–16:30) para citas
│   │   ├── StatGroup.tsx                  # Grupo de métricas numéricas con etiquetas
│   │   ├── Stepper.tsx                    # Control incremental numérico de 1 toque
│   │   ├── Toast.tsx                      # Notificaciones flotantes tipo snackbar
│   │   ├── TypingDots.tsx                 # Animación de tres puntos pulsantes de escritura
│   │   │
│   │   ├── gestante/                      # Componentes exclusivos de la experiencia gestante
│   │   │   ├── AnimatedBar.tsx            # Barra de progreso suave para semanas de gestación
│   │   │   ├── BigCheckRow.tsx            # Fila de verificación gigante para registro de pastillas
│   │   │   ├── BlockTitle.tsx             # Título con estilo cálido tipo cuaderno
│   │   │   ├── Celebration.tsx            # Animación de felicitación al completar suplementos
│   │   │   ├── CitaProxima.tsx            # Tarjeta de alerta prioritaria de próxima cita
│   │   │   ├── GChatThread.tsx            # Hilo de chat adaptado visualmente para gestante
│   │   │   ├── GHeader.tsx                # Encabezado personalizado de gestante
│   │   │   ├── Illustration.tsx           # Gráficos e ilustraciones amigables
│   │   │   ├── PopIn.tsx                  # Transición de entrada suave
│   │   │   └── SoftCard.tsx               # Tarjeta con fondo crema y sombra suave
│   │   │
│   │   ├── obstetra/                      # Componentes específicos de obstetra
│   │   │   ├── AssignArticlesModal.tsx    # Modal para prescribir lecturas a pacientes
│   │   │   └── RiskExplanationModal.tsx   # Desglose explicativo de factores de riesgo clínico
│   │   │
│   │   ├── admin/                         # Componentes específicos de administración
│   │   │   ├── ArticleEditorModal.tsx     # Editor de artículos y guías de salud
│   │   │   └── ReportPreviewModal.tsx     # Visor preliminar de reportes epidemiológicos
│   │   │
│   │   └── web/                           # Adaptaciones de diseño responsivo de escritorio
│   │       ├── WebContainer.tsx           # Contenedor centrado con max-width para pantallas anchas
│   │       ├── WebGrid.tsx                # Cuadrícula flexible para dashboard de escritorio
│   │       ├── WebShell.tsx               # Contenedor principal con soporte de layout web
│   │       └── WebSidebar.tsx             # Barra lateral de navegación para obstetra/admin en web
│   │
│   ├── constants/                         # CONSTANTES GLOBALES Y CONFIGURACIÓN
│   │   ├── content.ts                     # Artículos de educación prenatal en caché estático
│   │   ├── illustrations.ts               # Mapeo de ilustraciones temáticas
│   │   ├── labels.ts                      # Diccionario de textos normativos y glosario MINSA
│   │   └── theme.ts                       # Tokens de diseño: tipografía, colores por rol, espaciado
│   │
│   ├── lib/                               # BIBLIOTECA DE UTILIDADES Y SERVICIOS CLIENTE
│   │   ├── api.ts                         # Cliente HTTP con inyección de X-VM-Token y timeout
│   │   ├── calendar.ts                    # Integración con el calendario nativo del dispositivo
│   │   ├── confirm.ts                     # Abstracción unificada de diálogos de confirmación
│   │   ├── doses.ts                       # Lógica de cálculo y partición de dosis de medicamentos
│   │   ├── format.ts                      # Formateo de fechas en español (UTC-5), horas y DNI
│   │   ├── maps.ts                        # Utilidad para abrir coordenadas en Apple/Google Maps
│   │   ├── medIllustration.ts             # Selección de iconos según tipo de fármaco
│   │   ├── notifications.ts               # Programación de alertas locales y Push Tokens
│   │   ├── optimistic.ts                  # Proyecciones locales temporales para la UI
│   │   ├── outbox.ts                      # Reductor funcional de la cola de acciones pendientes
│   │   ├── photo.ts                       # Procesamiento, recorte y compresión base64 de fotos
│   │   ├── reportExport.ts                # Generador de HTML para exportación/impresión de reportes
│   │   ├── sounds.ts                      # Sistema de alertas auditivas contextuales
│   │   └── warnings.ts                    # Detección y advertencias clínicas en cliente
│   │
│   ├── providers/                         # CONTEXTOS Y PROVEEDORES GLOBALES
│   │   └── AppProvider.tsx                # Proveedor único de sesión, sincronización y estado
│   │
│   ├── types/                             # DEFINICIONES DE TIPOS DE DOMINIO FRONTEND
│   │   └── index.ts                       # Tipos de usuario, paciente, citas, alertas y snapshot
│   │
│   ├── assets/                            # RECURSOS ESTÁTICOS
│   │   ├── images/                        # Iconos adaptativos, favicon, splash y logos
│   │   └── sounds/                        # Archivos de audio nativos (mensaje.wav, aviso.wav, sos.wav)
│   │
│   ├── Dockerfile.web                     # Construcción multi-stage de la versión web SPA
│   ├── nginx.conf                         # Configuración de Nginx con compresión gzip y fallback SPA
│   ├── metro.config.js                    # Configuración de empaquetador Metro
│   ├── babel.config.js                    # Configuración de plugins Babel (Expo Router)
│   └── eslint.config.js                   # Reglas de linting de código
│
├── functions/                             # BACKEND SERVERLESS (CLOUDFLARE WORKERS)
│   ├── index.ts                           # Enrutador principal de Cloudflare Worker y CORS
│   ├── store.ts                           # Durable Object VitmaternaStore: persistencia en Edge
│   ├── clinical.ts                        # Motor clínico normativo compartido
│   ├── seed.ts                            # Datos iniciales para entorno de demostración
│   ├── types.ts                           # Contratos y tipos de datos del backend nube
│   └── package.json                       # Manifiesto de dependencias del Worker
│
└── server/                                # BACKEND AUTOALOJADO (BUN + HONO + POSTGRESQL 17)
    ├── docker-compose.yml                 # Definición de servicios: web, api y db (PostgreSQL 17)
    ├── Dockerfile                         # Contenedor de producción para API en Bun
    ├── README.md                          # Manual de despliegue, operaciones y respaldos
    ├── .env.example                       # Plantilla de variables de entorno requeridas
    │
    └── src/                               # CÓDIGO FUENTE DEL SERVIDOR HONO
        ├── index.ts                       # Inicialización del servidor Hono, CORS y scheduler
        ├── db.ts                          # Pool de conexiones PostgreSQL y ejecutor SQL
        ├── schema.ts                      # Definición de tablas y migraciones idempotentes (1 a 5)
        ├── rows.ts                        # Mapeadores de registros relacionales a tipos de dominio
        ├── types.ts                       # Tipos TypeScript del dominio backend y contratos API
        ├── handlers.ts                    # Controladores HTTP (/login, /sync, /schedule, etc.)
        ├── actions.ts                     # Ejecutor transaccional de acciones de la cola outbox
        ├── domain.ts                      # Lógica de cálculo de agregados, métricas y sanitización
        ├── clinical.ts                    # Motor clínico oficial (Naegele, Hb, Semáforo MINSA)
        ├── scheduler.ts                   # Planificador de tareas periódicas en segundo plano
        ├── presence.ts                    # Gestor en memoria de presencia y estado de escritura
        ├── push.ts                        # Cliente de despacho de notificaciones Expo Push
        ├── seed.ts                        # Poblador de datos de demostración o producción limpia
        │
        └── whatsapp/                      # SUBSISTEMA DE INTEGRACIÓN CON WHATSAPP
            ├── index.ts                   # Exportaciones del módulo de WhatsApp
            ├── types.ts                   # Tipos de configuración y payloads de WhatsApp
            ├── client.ts                  # Cliente HTTP para pasarelas REST (OpenWA / Baileys)
            ├── templates.ts               # Plantillas textuales de alertas, citas y medicamentos
            ├── formatter.ts               # Normalización de números telefónicos y fechas
            ├── dispatcher.ts              # Despachador asíncrono no bloqueante con auditoría
            └── reminders.ts               # Consultas y procesamiento de recordatorios automáticos
```

---

---

## 5. ARQUITECTURA FRONTEND EN DETALLE (`expo/`)

# Análisis de Arquitectura Frontend de VitMaterna (`expo/`)

### 5.1 Configuración Base del Proyecto

### `package.json`
- **Ruta absoluta**: `C:\Proyectos\rork-vit-matern-app-sync\expo\package.json`
- **Core Runtime & Framework**:
  - `expo`: `~54.0.27` con `react`: `19.1.0`, `react-dom`: `19.1.0` y `react-native`: `0.81.5`.
  - `expo-router`: `~6.0.17` (enrutamiento declarativo basado en sistema de archivos).
  - `entry`: `"expo-router/entry"` especificado en el campo `"main"`.
- **Dependencias de Estado y Sincronización**:
  - `@tanstack/react-query`: `^5.83.0` (gestor de polling continuo, invalidación de queries y ciclo de vida de peticiones).
  - `@nkzw/create-context-hook`: `^1.1.0` (factoría de React Context con selectores y hooks tipados).
  - `@react-native-async-storage/async-storage`: `2.2.0` (persistencia local no volátil para sesión, snapshot y outbox).
  - `@react-native-community/netinfo`: `11.4.1` (detector de conectividad de red).
  - `zustand`: `^5.0.2` (almacenamiento de estado auxiliar).
- **Soporte Multiplataforma (Mobile + Web)**:
  - `react-native-web`: `^0.21.0` y `metro` como bundler web.
  - `react-native-screens`: `~4.16.0` y `react-native-safe-area-context`: `~5.6.0`.
  - `react-native-gesture-handler`: `~2.28.0` y `react-native-worklets`: `0.5.1`.
- **Multimedia y Sistema**:
  - `expo-notifications`, `expo-audio`, `expo-image`, `expo-image-picker`, `expo-location`, `expo-print`, `expo-sharing`.
  - Tipografía: `@expo-google-fonts/inter`, `@expo-google-fonts/patrick-hand`, `@expo-google-fonts/delius`.
  - Iconografía: `lucide-react-native` y `@expo/vector-icons`.

### `app.json`
- **Ruta absoluta**: `C:\Proyectos\rork-vit-matern-app-sync\expo\app.json`
- **Configuración de Expo y Nueva Arquitectura**:
  - `newArchEnabled: true`: Habilita la nueva arquitectura de React Native (Fabric / TurboModules).
  - `userInterfaceStyle: "automatic"`.
  - `scheme: "rork-app"`.
- **Plataformas**:
  - `web.bundler: "metro"`, `web.output: "single"`.
  - `android`: Package `app.rork.ztb4shx7jxkj17tpuz62u`, `googleServicesFile: "./google-services.json"`. Permisos para `RECORD_AUDIO`, `POST_NOTIFICATIONS`, `VIBRATE`, `RECEIVE_BOOT_COMPLETED`, `WAKE_LOCK`.
  - `ios`: `bundleIdentifier: "app.rork.ztb4shx7jxkj17tpuz62u"`, `supportsTablet: false`.
- **Plugins**:
  - `expo-router`: Configuración con origin base.
  - `expo-notifications`: Color de acento `#0D9488`, canal `default`, y registro de sonidos empaquetados (`mensaje.wav`, `aviso.wav`, `sos.wav`).
  - `expo-image-picker`, `expo-audio`, `expo-font`, `expo-web-browser`.
- **Experimentos**:
  - `typedRoutes: true`: Habilita la generación automática de tipos para rutas de Expo Router en `.expo/types/router.d.ts`.

### `metro.config.js`
- **Ruta absoluta**: `C:\Proyectos\rork-vit-matern-app-sync\expo\metro.config.js`
- **Función**:
  ```javascript
  const { getDefaultConfig } = require("expo/metro-config");
  const { withRorkMetro } = require("@rork-ai/toolkit-sdk/metro");

  const config = getDefaultConfig(__dirname);
  module.exports = withRorkMetro(config);
  ```
  Envuelve la configuración estándar de Metro con el SDK de Rork para soportar inyección de variables de entorno, túneles de desarrollo y compilación web unificada.

### `tsconfig.json`
- **Ruta absoluta**: `C:\Proyectos\rork-vit-matern-app-sync\expo\tsconfig.json`
- **Estructura**:
  - Extiende de `expo/tsconfig.base`.
  - `compilerOptions.strict: true`: Tipado estricto en todo el codebase.
  - `paths`: Alias `@/*` mapeado a `./*` para resolución limpia de módulos (`@/components/...`, `@/lib/...`, `@/types`).
  - Inclusiones: `["**/*.ts", "**/*.tsx", ".expo/types/**/*.ts", "expo-env.d.ts"]`.

### `babel.config.js`
- **Ruta absoluta**: `C:\Proyectos\rork-vit-matern-app-sync\expo\babel.config.js`
- **Configuración**:
  - Presets: `[["babel-preset-expo", { unstable_transformImportMeta: true }]]`.
  - `unstable_transformImportMeta: true`: Permite interpretar `import.meta` en bundles empaquetados por Metro tanto para web como para mobile.

---

### 5.2 Expo Router (File-Based Routing) y Layouts Raíz

### Jerarquía del Sistema de Archivos en `expo/app/`
```
expo/app/
├── _layout.tsx           # Layout raíz global: fuentes, providers, listeners de notificación
├── +native-intent.tsx    # Manejador de deep linking e intents entrantes del SO
├── +not-found.tsx        # Pantalla 404 de respaldo
├── index.tsx             # Pantalla splash y despachador de redirección por rol
├── login.tsx             # Pantalla de autenticación y acceso demo
├── (admin)/              # Grupo de rutas: Administrador
├── (gestante)/           # Grupo de rutas: Gestante
└── (obstetra)/           # Grupo de rutas: Obstetra
```

### `expo/app/_layout.tsx`
- **Ruta absoluta**: `C:\Proyectos\rork-vit-matern-app-sync\expo\app\_layout.tsx`
- **Responsabilidades**:
  1. **Control del Splash Screen**: Invoca `SplashScreen.preventAutoHideAsync()` al iniciar y `SplashScreen.hideAsync()` una vez cargadas las fuentes tipográficas (`useFonts`).
  2. **Árbol Jerárquico de Context Providers**:
     ```tsx
     <QueryClientProvider client={queryClient}>
       <ToastProvider>
         <ConfirmProvider>
           <AppProvider>
             <NotificationResponder />
             <GestureHandlerRootView style={{ flex: 1 }}>
               <StatusBar style="dark" />
               <RootLayoutNav />
               <MaintenanceGate />
               <ToastHost />
               <ConfirmHost />
             </GestureHandlerRootView>
           </AppProvider>
         </ConfirmProvider>
       </ToastProvider>
     </QueryClientProvider>
     ```
  3. **Gestión de Notificaciones**: Inicializa el sistema de notificaciones (`initNotifications()`) e implementa el componente interno `NotificationResponder`, el cual se suscribe mediante `setupNotificationListeners` y despacha `router.push(route)` ante clics en avisos.
  4. **Navegación Base (`RootLayoutNav`)**: Define un `Stack` sin cabeceras visibles (`headerShown: false`) que encapsula las rutas principales (`index`, `login`) y los grupos por rol (`(gestante)`, `(obstetra)`, `(admin)`).

### `expo/app/+native-intent.tsx`
- **Ruta absoluta**: `C:\Proyectos\rork-vit-matern-app-sync\expo\app\+native-intent.tsx`
- **Función**: Controla la redirección de rutas del sistema operativo:
  ```typescript
  export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }) {
    return "/";
  }
  ```
  Garantiza que cualquier deep link o intent externo aterrice primero en la raíz `/` (`index.tsx`) para validar el estado de hidratación y sesión antes de permitir el acceso a rutas protegidas.

### `expo/app/+not-found.tsx`
- **Ruta absoluta**: `C:\Proyectos\rork-vit-matern-app-sync\expo\app\+not-found.tsx`
- **Función**: Pantalla 404 personalizada con enlace de retorno hacia `/` y estética visual alineada al sistema de diseño.

### `expo/app/index.tsx`
- **Ruta absoluta**: `C:\Proyectos\rork-vit-matern-app-sync\expo\app\index.tsx`
- **Función**: Splash screen con animación de opacidad (`Animated.Value`) y enrutador condicional.
  - Verifica si `hydrated` es `true` desde `useApp()`.
  - Evalúa `user?.role`:
    - `"gestante"` -> `router.replace("/(gestante)/(tabs)/inicio")`
    - `"obstetra"` -> `router.replace("/(obstetra)/(tabs)/inicio")`
    - `"admin"` -> `router.replace("/(admin)/(tabs)/inicio")`
    - Sin sesión / no autenticado -> `router.replace("/login")`

### `expo/app/login.tsx`
- **Ruta absoluta**: `C:\Proyectos\rork-vit-matern-app-sync\expo\app\login.tsx`
- **Función**:
  - Manejo de inicio de sesión con DNI (8 dígitos) y contraseña vía `login(cleanDni, cleanPassword)`.
  - Detección de errores de red (`ApiError.status === 0`) para avisar al usuario de la necesidad de conexión inicial.
  - Carga de configuración pública en tiempo real (`useQuery` hacia `/api/config`) para mostrar avisos de mantenimiento y cuentas demo según el entorno (`demo` vs `produccion`).
  - Renderizado adaptativo (`useResponsive`):
    - Desktop / Tablet: Layout horizontal 50/50 (`WebContainer`, hero ilustrado a la izquierda, formulario a la derecha).
    - Móvil: Pila vertical optimizada con `KeyboardAvoidingView` y componentes animados `PopIn`.

---

### 5.3 Grupos de Rutas por Rol, Aislamiento, Tabs y Modales

### Mecanismo de Aislamiento de Roles
Cada subdirectorio de rol (`(gestante)`, `(obstetra)`, `(admin)`) implementa un **Layout Guard** en su archivo `_layout.tsx` de nivel superior. Si el usuario no está hidratado, no está autenticado o su rol no coincide, se interrumpe el renderizado y se redirige declarativamente usando `<Redirect />`.

### 1. Rol Gestante: `app/(gestante)/`
- **Guard en `C:\Proyectos\rork-vit-matern-app-sync\expo\app\(gestante)\_layout.tsx`**:
  ```tsx
  const { hydrated, user } = useApp();
  if (!hydrated) return null;
  if (!user) return <Redirect href="/login" />;
  if (user.role !== "gestante") return <Redirect href="/" />;
  ```
- **Estructura de Pantallas y Modales**:
  - `(tabs)`: Pantallas de navegación principal.
  - `alarmas.tsx`: Modal nativo (`options={{ presentation: "modal" }}`) para reportar signos de alarma o activar pánico.
  - `perfil.tsx`: Pantalla de configuración de perfil y recordatorios locales.
  - `educacion/[id].tsx` y `educacion/index.tsx`: Contenido educativo dinámico.
- **Tabs en `app/(gestante)/(tabs)/_layout.tsx`**:
  - Pestañas: `inicio`, `citas`, `tratamiento`, `chat`.
  - Integración con `WebShell`: En pantallas desktop (`isDesktop`), el `tabBarStyle` se oculta (`display: "none"`) y el contenedor `WebShell` renderiza una barra lateral persistente (`WebSidebar`) con `navItems`.
  - Indicadores en tiempo real: La pestaña `chat` muestra una insignia numérica con el conteo de mensajes no leídos calculado por `useUnreadCount()`.

### 2. Rol Obstetra: `app/(obstetra)/`
- **Guard en `C:\Proyectos\rork-vit-matern-app-sync\expo\app\(obstetra)\_layout.tsx`**:
  Verifica `user.role === "obstetra"`, redirigiendo a `/login` o `/` si no cumple.
- **Estructura de Pantallas y Modales**:
  - `(tabs)`: `inicio`, `gestantes`, `agenda`, `alertas`, `chat`.
  - Modales declarados con `presentation: "modal"`:
    - `programar.tsx`: Agendamiento y reprogramación de citas o visitas domiciliarias.
    - `nueva-gestante.tsx`: Formulario de alta clínica y cálculo inicial.
    - `actualizar-datos.tsx`: Edición de variables clínicas (Hb, PA, FUM, etc.).
    - `medicamento.tsx`: Asignación y prescripción de suplementos.
  - Pantallas apiladas: `gestante/[id].tsx` (ficha integral), `chat/[id].tsx` (mensajería por paciente), `perfil.tsx`.
- **Tabs en `app/(obstetra)/(tabs)/_layout.tsx`**:
  - Insignia dinámica en `alertas` según alertas abiertas: `view.alerts.filter(a => a.status === "abierta").length`.
  - Insignia dinámica en `chat` con `useUnreadCount()`.
  - Integración con `WebShell` para visualización responsive en escritorio.

### 3. Rol Administrador: `app/(admin)/`
- **Guard en `C:\Proyectos\rork-vit-matern-app-sync\expo\app\(admin)\_layout.tsx`**:
  Verifica `user.role === "admin"`.
- **Estructura de Pantallas y Modales**:
  - `(tabs)`: `inicio`, `usuarios`, `educacion`, `reportes`, `sistema`, `perfil`.
  - Modal: `nuevo-usuario.tsx` (`presentation: "modal"`).
- **Tabs en `app/(admin)/(tabs)/_layout.tsx`**:
  - 6 pestañas adaptables que conmutan a `WebSidebar` en navegadores de escritorio mediante `WebShell`.

---

### 5.4 Estado Global y Context (`expo/providers/AppProvider.tsx`)

### Arquitectura del Provider
`AppProvider.tsx` (`C:\Proyectos\rork-vit-matern-app-sync\expo\providers\AppProvider.tsx`) es el núcleo del cliente. Centraliza el ciclo de vida de la sesión, la persistencia, la conectividad y el árbol de datos del usuario.

### 1. Manejo de Sesión y Autenticación
- **Claves de almacenamiento en AsyncStorage**:
  - `SESSION_KEY = "vm_session_v3"`: Almacena `{ token, user }`.
  - `snapKey(dni) = "vm_snap_v3_${dni}"`: Almacena el último `Snapshot` del servidor para ese usuario.
  - `outKey(dni) = "vm_outbox_v3_${dni}"`: Almacena la cola `ClientAction[]` pendiente de sincronización.
- **Login (`login`)**:
  1. Ejecuta `POST /api/login` con `{ dni, password }`.
  2. Obtiene `LoginResponse`: `{ token, user, snapshot }`.
  3. Almacena en estado (`session`, `cached`) y en `AsyncStorage` en una sola operación atómica con `AsyncStorage.multiSet`.
  4. Reinicia la cola outbox local a vacía `[]`.
  5. Registra el token de notificaciones push (`registerForPushNotificationsAsync(res.token)`).
- **Logout (`performLogout`)**:
  1. Da de baja el push token en el backend (`unregisterPushTokenAsync(token)`).
  2. Limpia estados en memoria (`session`, `cached`, `outbox`, `syncOk`).
  3. Cancela recordatorios locales programados (`cancelAllReminders()`).
  4. Remueve las claves de `AsyncStorage` correspondientes a la sesión y el DNI actual (`AsyncStorage.multiRemove`).

### 2. Manejo de Conectividad (`NetInfo`)
- Se suscribe a los cambios del estado de red mediante `@react-native-community/netinfo`:
  ```typescript
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      const ok = state.isConnected !== false;
      setNetOnline(ok);
      if (ok) {
        void queryClient.invalidateQueries({ queryKey: ["sync"] });
      }
    });
    return () => unsubscribe();
  }, [queryClient]);
  ```
- Define `online = netOnline && syncOk`.
- Al detectar el regreso de la red (`ok === true`), dispara inmediatamente una invalidación de la query `["sync"]`, provocando el vaciado del outbox hacia el servidor sin esperar el siguiente tick del temporizador.

### 3. Snapshot del Servidor y Polling Adaptativo
- Emplea `useQuery` de TanStack Query:
  - `queryKey: ["sync", session?.token ?? "none"]`.
  - `enabled: hydrated && session !== null`.
  - `refetchInterval`: Polling dinámico adaptativo.
    - Con conversación de chat abierta (`activeConvId !== null`): **2 000 ms (2 s)** para presencia y escritura en vivo.
    - En reposo: **4 000 ms (4 s)**.
  - `retry: false`: El fallo se maneja internamente en el bloque `catch` para alternar el indicador de sincronización sin desbordar reintentos no controlados.
- **Presencia en Tiempo Real**:
  A través de `setChatPresence(convId, typing)`, el cliente actualiza `chatPresenceRef`. Al comenzar a escribir (`typing: true`), fuerza la invalidación inmediata de `["sync"]` para que el destinatario reciba el estado de escritura en tiempo casi real.

---

### 5.5 Motor Offline-First y Sincronización

### Componentes Clave
1. `C:\Proyectos\rork-vit-matern-app-sync\expo\lib\api.ts`: Capa de transporte y abstracción HTTP.
2. `C:\Proyectos\rork-vit-matern-app-sync\expo\lib\outbox.ts`: Reductor optimista que proyecta acciones locales sobre el snapshot.
3. `C:\Proyectos\rork-vit-matern-app-sync\expo\lib\optimistic.ts`: Espejo local de reglas clínicas (anemia, semanas de gestación, FPP).

### Ciclo de Vida de una Acción Offline

```
1. Creación
   Usuario ejecuta acción en UI (ej. marcar toma de sulfato ferroso, enviar mensaje, reportar alarma)
       │
       ▼
2. Despacho Local (`dispatch`)
   - Genera ID único: `a-${Date.now()}-${random}`
   - Asigna timestamp ISO: `atISO: new Date().toISOString()`
   - Persiste en outbox (`AsyncStorage` + `outboxRef` + React State)
       │
       ▼
3. Aplicación Optimista Inmediata (`applyOutbox`)
   - `view = useMemo(() => applyOutbox(cached, outbox, session.user), [cached, outbox, session])`
   - Clona el Snapshot en memoria y muta según el tipo de acción.
   - La interfaz de usuario refleja el cambio en 0 ms con flag `pending: true`.
       │
       ▼
4. Encolado y Disparo de Sincronización
   - Se invoca `queryClient.invalidateQueries({ queryKey: ["sync"] })`.
   - Si no hay señal (offline): La acción permanece en `outbox` en `AsyncStorage`. La UI sigue funcionando.
       │
       ▼
5. Transmisión al Servidor (`/api/sync`)
   - Se envía payload: `{ actions: pendingActions, presence: chatPresence }`.
   - Header de autenticación: `X-VM-Token: <token>`.
   - Timeout de red: 12 segundos con `AbortController`.
       │
       ▼
6. Reconciliación con Snapshot del Servidor
   - El servidor procesa las acciones de forma idempotente por su `id`.
   - Retorna: `{ results: ActionResult[], snapshot: Snapshot }`.
   - Se identifican acciones confirmadas: `acked = Set(results.map(r => r.id))`.
   - Se purga el outbox: `outbox = outbox.filter(a => !acked.has(a.id))`.
   - Se persiste el nuevo `Snapshot` canónico del servidor en `AsyncStorage`.
   - `view` se recalcula sobre la verdad definitiva del servidor.
```

### Detalle de Implementación de los Módulos

#### A. `expo/lib/api.ts`
- **Resolución de URL (`resolveBaseUrl`)**:
  Prioriza en orden:
  1. `process.env.EXPO_PUBLIC_RORK_FUNCTIONS_URL`.
  2. Detección de `localhost:8080` si se ejecuta en navegador web en desarrollo local.
  3. `process.env.EXPO_PUBLIC_API_URL` (backend autoalojado / VPS PostgreSQL).
  4. Origen del navegador en producción web (`window.location.origin`).
  5. URL cloud fija de fallback: `"https://vit-matern-app-sync-backend.rork.app"`.
- **Manejo de Errores y Detección Offline**:
  - `ApiError`: Clase de error extendida con atributos `status` y `freeSlots`.
  - Cuando `fetch` falla por pérdida de señal, DNS o aborto del temporizador (12 segundos), captura la excepción y arroja:
    ```typescript
    throw new ApiError("No hay conexión con el servidor", 0);
    ```
  - `isOfflineError(e)` valida si `status === 0`.

#### B. `expo/lib/outbox.ts`
- **Reductor `applyOutbox(snapshot, actions, user)`**:
  - Realiza un clon profundo selectivo (`cloneForMutation`) de colecciones clave (`patients`, `appointments`, `supplements`, `messages`, `alerts`, `visits`, `articles`, `articleAssignments`, `intakes`).
  - Aplica cada `ClientAction` secuencialmente:
    - `toggle_intake` / `set_intake_count`: Modifica el mapa `intakes[patientId][dayKey]` agregando o removiendo el identificador del suplemento.
    - `confirm_appointment` / `request_reschedule`: Actualiza `appt.estado` a `"confirmada"` o `"solicitud_reprogramacion"`.
    - `send_message`: Agrega un mensaje sintetizado con `id: "m-" + action.id`, `pending: true`, y banderas de lectura ajustadas según el rol del emisor.
    - `report_alarm` / `panic`: Inserta la alerta en `s.alerts` con coordenadas GPS opcionales y genera un mensaje vinculado en el chat clínico del paciente.
    - `update_patient`: Aplica cambios inmediatos en edad, comunidad, teléfono, antecedentes obstétricos y recalcula localmente valores clínicos provisionales con `optimistic.ts`.

#### C. `expo/lib/optimistic.ts`
- Espejo clínico simplificado para proyecciones en caliente sin señal:
  - `correctedHbLocal(observed, hbFactor)`: Suma el factor de corrección por altitud reportado por el centro de salud en el snapshot.
  - `anemiaClassLocal(hbCorrected)`: Clasifica en `"normal"`, `"leve"`, `"moderada"`, o `"severa"` según umbrales del MINSA.
  - `weeksLocal(fumKey, todayKey)`: Calcula semanas de gestación transcurridas desde la FUM.
  - `fppKeyLocal(fumKey)`: Calcula la Fecha Probable de Parto aplicando la regla de Naegele (+7 días, -3 meses, +1 año).

---

### 5.6 Interrelación de Módulos, Ejemplos de Código y Contratos de Tipos

### Contratos de Tipos (`expo/types/index.ts`)
- **Ruta absoluta**: `C:\Proyectos\rork-vit-matern-app-sync\expo\types\index.ts`
- **Modelos Principales**:
  - `User`: `{ dni, role, firstName, lastName, active, patientId?, phone?, avatarVersion?, autoControls? }`.
  - `PatientView` (extiende `Patient`): Incluye los cálculos derivados del servidor (`weeks`, `trimester`, `fppKey`, `hbCorrected`, `anemia`, `riskLevel`, `riskScore`, `riskFactors`, `adherence30`, `streak`, `nextAppointment`).
  - `Snapshot`: Estructura raíz que contiene todas las entidades del usuario autenticado:
    ```typescript
    export interface Snapshot {
      serverTimeISO: string;
      todayKey: string;
      me: User;
      center: { name: string; altitudeMsnm: number; hbFactor: number };
      patients: PatientView[];
      appointments: Appointment[];
      supplements: Supplement[];
      intakes: IntakeMap;
      messages: Message[];
      alerts: Alert[];
      visits: Visit[];
      articles?: Article[];
      articleAssignments?: ArticleAssignment[];
      presence?: Record<string, PresenceView>;
      obstetrician?: User;
      users?: User[];
      reports?: { d30: ReportBlock; total: ReportBlock };
      config?: SystemConfig;
      whatsappConfig?: WhatsAppConfig;
    }
    ```
  - `ClientAction`: Unión discriminada exhaustiva de todas las acciones encolables offline:
    - `confirm_appointment`, `request_reschedule`, `set_appointment_status`.
    - `toggle_intake`, `set_intake_count`.
    - `add_supplement`, `update_supplement`, `remove_supplement`.
    - `send_message`, `mark_read`.
    - `report_alarm`, `panic`, `attend_alert`.
    - `complete_visit`, `update_patient`.
    - `assign_article`, `assign_all_articles`.
  - `ActionInput`: Tipo auxiliar inferido que extrae los parámetros de `ClientAction` omitiendo `id` y `atISO` para simplificar la invocación desde los componentes.

### Diagrama de Relación entre Módulos

```
                   ┌───────────────────────────────┐
                   │    expo/app/_layout.tsx       │
                   │ (Root Providers & Navigation) │
                   └───────────────┬───────────────┘
                                   │
                                   ▼
                   ┌───────────────────────────────┐
                   │  expo/providers/AppProvider   │◄──────────────┐
                   │  - session (AsyncStorage)     │               │
                   │  - cached (Snapshot)          │               │
                   │  - outbox (ClientAction[])    │               │
                   └───────┬───────────────┬───────┘               │
                           │               │                       │
             dispatch(act) │               │ polling               │ NetInfo
                           ▼               ▼ ['sync']              │ (reconexión)
                   ┌──────────────┐ ┌──────────────┐               │
                   │lib/outbox.ts │ │ lib/api.ts   │               │
                   │ applyOutbox  │ │ fetch /sync  │               │
                   └───────┬──────┘ └──────┬───────┘               │
                           │               │ (HTTP POST /sync)     │
                           ▼               ▼                       │
                     view optimista   Servidor Central ────────────┘
                           │          (PostgreSQL / Rork Functions)
                           ▼
          ┌───────────────────────────────────┐
          │     Pantallas y Componentes       │
          │  app/(gestante)/*                 │
          │  app/(obstetra)/*                 │
          │  app/(admin)/*                    │
          │  useApp(), usePatients(), etc.    │
          └───────────────────────────────────┘
```

### Ejemplo de Flujo de Código Real

#### 1. Consumo en Pantalla: Registro de Toma de Medicamento
En una pantalla de gestante (`app/(gestante)/(tabs)/tratamiento.tsx`), el usuario presiona el botón para registrar su suplemento:
```tsx
import { useApp } from "@/providers/AppProvider";

function SupplementButton({ patientId, supplementId, dayKey, isTaken }) {
  const { dispatch } = useApp();

  const handleToggle = () => {
    // Se despacha ActionInput sin preocuparse por red, id o timestamp
    dispatch({
      type: "toggle_intake",
      patientId,
      supplementId,
      dayKey,
      taken: !isTaken,
    });
  };

  return <Pressable onPress={handleToggle}>...</Pressable>;
}
```

#### 2. Procesamiento en `AppProvider.tsx`:
```tsx
const dispatch = useCallback(
  (input: ActionInput) => {
    const s = sessionRef.current;
    if (!s) return;
    const action = {
      ...input,
      id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      atISO: new Date().toISOString(),
    } as ClientAction;
    persistOutbox(s.user.dni, [...outboxRef.current, action]);
    void queryClient.invalidateQueries({ queryKey: ["sync"] });
  },
  [persistOutbox, queryClient],
);
```

#### 3. Proyección en `view` (`useMemo` reactivo):
```tsx
const view = useMemo(() => {
  if (!cached || !session) return null;
  return applyOutbox(cached, outbox, session.user);
}, [cached, outbox, session]);
```

#### 4. Sincronización en Segundo Plano con Reconciliación:
```tsx
const res = await api<SyncResponse>("/api/sync", {
  token: s.token,
  body: { actions: pending, presence: chatPresenceRef.current },
});

const acked = new Set(res.results.map((r) => r.id));
persistOutbox(s.user.dni, outboxRef.current.filter((a) => !acked.has(a.id)));
persistSnapshot(s.user.dni, res.snapshot);
```

Este diseño garantiza una experiencia de usuario instantánea, inmunidad ante caídas de red frecuentes en zonas rurales o de baja cobertura (como Andahuaylas / Talavera), resolución determinista de conflictos centrada en el servidor y una separación estricta de responsabilidades por rol en el frontend.

---

## 6. SISTEMA DE DISEÑO, UI/UX Y ACCESIBILIDAD

# Análisis Exhaustivo de Diseño Visual, Estilos, UX y Componentes de VitMaterna

Archivos clave analizados:
- `C:\Proyectos\rork-vit-matern-app-sync\expo\constants\theme.ts`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\constants\illustrations.ts`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\constants\labels.ts`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\app\_layout.tsx`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\hooks\useResponsive.ts`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\lib\sounds.ts`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\lib\notifications.ts`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\components\PressableScale.tsx`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\components\AppButton.tsx`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\components\Card.tsx`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\components\Badges.tsx`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\components\Field.tsx`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\components\StatGroup.tsx`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\components\ProgressRing.tsx`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\components\Stepper.tsx`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\components\gestante\BigCheckRow.tsx`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\components\gestante\SoftCard.tsx`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\components\gestante\PopIn.tsx`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\components\gestante\Celebration.tsx`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\components\gestante\AnimatedBar.tsx`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\components\gestante\CitaProxima.tsx`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\components\gestante\GHeader.tsx`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\components\gestante\BlockTitle.tsx`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\components\gestante\Illustration.tsx`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\components\web\WebShell.tsx`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\components\web\WebSidebar.tsx`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\components\web\WebContainer.tsx`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\components\web\WebGrid.tsx`

---

### 6.1 Sistema de Diseño y Tokens (`expo/constants/theme.ts`)

VitMaterna implementa un paradigma estético dual:
1. **"Clínico Minimalista" general**: Fondos claros casi blancos, superficies blancas con borde fino de 1px sin degradados recargados, y acento de salud diferenciado por rol.
2. **"Cuaderno de Cuidado" (Warm Palette)**: Diseñado para las gestantes (y adoptado transversalmente en la interfaz unificada): simula papel crema (`#FAF4EA`), tinta cálida (`#33302A`) y acentos de tierra/vegetación (teal, terracota, ocre, ciruela). Elimina la frialdad hospitalaria para generar tranquilidad y familiaridad en usuarias rurales.

### Paleta de Colores y Tokens

#### Superficies y Textos Comunes (`common`)
- `background`: `#F7F9F9`
- `surface`: `#FFFFFF`
- `surfaceAlt`: `#F1F4F5`
- `surfaceHover`: `#E9EEEF`
- `text`: `#17242B`
- `textSecondary`: `#57696F`
- `textTertiary`: `#596A75` (calibrado para superar ratio WCAG AA >= 4.5:1 sobre fondo claro)
- `border`: `#E5EAEC`
- `borderStrong`: `#D3DCDF`
- `disabled`: `#C4CFD3`
- `overlay`: `rgba(16,36,43,0.45)`

#### Paleta Cálida "Cuaderno de Cuidado" (`gwarm`)
- Fondos y Superficies:
  - `bg`: `#FAF4EA` (papel crema)
  - `surface`: `#FFFFFF`
  - `surfaceSoft`: `#FFFDF7` (marfil suave para inputs y contenedores secundarios)
  - `border`: `#F0E6D4`
  - `borderStrong`: `#DFD1B8`
- Tintas Tipográficas:
  - `ink`: `#33302A` (tinta oscura principal, ratio > 11:1)
  - `inkSoft`: `#6E6557` (tinta secundaria)
  - `inkFaint`: `#6B604A` (tinta terciaria ajustada para WCAG AA >= 4.5:1)
- Tonos Semánticos / Culturales:
  - `teal`: `#0C8174` (esmeralda salud / gestante)
  - `tealDeep`: `#0A6B60`
  - `tealSoft`: `#E3F1EE`
  - `tealMid`: `#BFE0DA`
  - `terracotta`: `#C05F33` (tiempo / hora / énfasis cálido)
  - `terracottaSoft`: `#FAEDE4`
  - `amber`: `#A97613` (ámbar oscurecido para contraste >= 4.5:1 en advertencias y sol)
  - `amberSoft`: `#FBF1DC`
  - `amberMid`: `#F0DFB6`
  - `rose`: `#C25B6A`
  - `roseSoft`: `#FAECEA`
  - `redSoft`: `#FCEDE8`
  - `redMid`: `#F2CDBF`

#### Acentos por Rol (`roleAccent` y `warmAccent`)
- **Gestante**: `primary` / `main`: `#0C8174` (Teal esmeralda de salud y vida).
- **Obstetra**: `primary` / `main`: `#2E6C96` / `#2C6EA8` (Azul clínico sereno y profesional).
- **Administrador**: `primary` / `main`: `#5B2A5E` (Ciruela institucional / identidad de marca).

#### Semáforo de Riesgo Gestacional (`risk`)
El semáforo nunca se presenta de forma cromática aislada (cumpliendo la pauta WCAG 1.4.1 "Uso del color"): siempre va asociado a una etiqueta textual explícita (`RISK_LABEL`: "Bajo", "Medio", "Alto"):
- **Verde (Bajo)**:
  - `solid`: `#1F9D6B`
  - `mid`: `#BBEAD3`
  - `light`: `#EAF7F0`
- **Amarillo (Medio)**:
  - `solid`: `#A97613` (marrón-ámbar de alto contraste sobre fondos claros, evitando el amarillo limón inaccesible)
  - `mid`: `#F3E0B4`
  - `light`: `#FBF4E3`
- **Rojo (Alto)**:
  - `solid`: `#D64545`
  - `mid`: `#F2C4C4`
  - `light`: `#FBEDED`

### Espaciados y Cuícula de 8pt (`spacing`)
- `xs2`: 2px
- `xs`: 4px
- `sm`: 8px (base)
- `sm2`: 12px
- `md`: 16px
- `md2`: 20px
- `lg`: 24px
- `xl`: 32px
- `xxl`: 48px

### Radios de Borde (`radius`)
- `xs`: 6px
- `sm`: 8px
- `md`: 12px
- `lg`: 16px
- `xl`: 20px
- `pill`: 999px (cápsulas completas)
- Tarjetas y Contenedores Suaves: 18px a 24px para conferir apariencia amigable, no punzante.

### Sistema de Sombras (`shadows` y `gShadow`)
Se diferencian sombras nativas de sombras CSS web mediante `Platform.select`:
- `gShadow`: Sombra cálida difusa con tinte ocre-marrón (`#947C5A` con opacidad 0.13, radio 14, elevación 3 en Android; `boxShadow: 0 10px 26px rgba(148,124,90,0.10)` en Web).
- `shadows.raised`: Elevación destacada para modales y elementos flotantes (`#16242B` con opacidad 0.14, radio 16, elevación 6).
- `shadows.bar`: Sombra negativa para barras de navegación inferiores (`offset: { width: 0, height: -2 }`, elevación 8).

### Touch Targets (Objetivos Táctiles)
Conforme a los estándares WCAG 2.5.5 / 2.5.8 y directrices de Apple HIG / Google Material:
- Todos los elementos interactivos primarios cumplen un área de toque mínima de **44 x 44 pt** (o superior).
- Botones `AppButton`: Altura mínima estándar de 50pt, versión grande de 58pt, y versión pequeña de 42pt complementada con padding horizontal de 20pt.
- Fichas interactivas `BigCheckRow`: `minHeight: 74pt` con círculo selector de `52 x 52pt`.
- Botones de navegación y cierre `GHeader`: `44 x 44pt` con radio de 22pt.
- Stepper numérico: Aunque el contenedor visible mide 38x38pt, se define `hitSlop={8}`, otorgando una zona de captura táctil efectiva de 54 x 54pt.

---

### 6.2 Tipografía e Iconografía

### Tipografía Dual Intencional
VitMaterna carga sus fuentes en el layout raíz (`expo/app/_layout.tsx`) combinando fuentes de Google mediante Expo Fonts:

1. **Fuentes Manuscritas Humanizadas para Gestantes (`gfonts`)**:
   - `PatrickHand_400Regular`: Fuente manuscrita tipo trazo de plumón o tiza. Se utiliza para títulos principales (`display`, `h1`), números grandes (`StatGroup`, `ProgressRing`, `CitaProxima`), botones (`AppButton`) y encabezados. Comunica afecto, cercanía y desmitifica la rigidez técnica.
   - `Delius_400Regular`: Letra a mano redondeada, con excelente legibilidad y separación de trazo. Utilizada para textos de cuerpo (`body`), descripciones, instrucciones y etiquetas. Facilita la comprensión en usuarias rurales con baja alfabetización convencional, recordando la escritura manual en cuadernos escolares.

2. **Fuentes Técnicas para Personal de Salud y Administración (`fonts`)**:
   - Familia `Inter` (`Inter_400Regular`, `Inter_500Medium`, `Inter_600SemiBold`, `Inter_700Bold`).
   - Se utiliza en los paneles de obstetricia y administración clínica para tablas de datos, fichas técnicas, trazabilidad de síntomas y reportes epidemiológicos, donde la neutralidad, densidad de información y precisión geométrica son prioritarias.

### Escala Tipográfica (`type`)
- `displayXl`: 32px / lineHeight 40px
- `display`: 28px / lineHeight 36px
- `h1`: 24px / lineHeight 32px
- `h2`: 20px / lineHeight 28px
- `h3`: 17px / lineHeight 24px
- `bodyXl`: 17px / lineHeight 26px
- `body`: 15px / lineHeight 24px (cuerpo mínimo de 15px para evitar fatiga visual)
- `bodySm`: 13px / lineHeight 20px
- `numeric`: 32px / lineHeight 38px

### Iconografía Unificada
- **Biblioteca Base**: `lucide-react-native` (versión 0.475.0), empleada en 53+ archivos del proyecto.
- **Ventajas Arquitectónicas**: Íconos basados en trazos SVG escalables (`strokeWidth: 2` a `2.8`), permitiendo tintes dinámicos por props (`color`, `size`) perfectamente alineados con los tokens del tema.
- **Expo Symbols**: Declarado en `package.json` para potenciales símbolos SF en iOS, pero el sistema mantiene `lucide-react-native` como estándar único y multiplataforma para garantizar paridad idéntica en Android, iOS y Web.
- **Ilustraciones con Textura Andina (`ILU`, `GICON`, `MEDILU`, `TOASTILU`)**:
  - En `expo/constants/illustrations.ts`, el sistema define una suite de ilustraciones digitales con textura de crayola y gouache granulado.
  - Diseñadas a medida con motivos culturales andinos: sol sonriente, cantutas, mate caliente, carnet perinatal, manta andina.
  - Almacenadas en CDN Cloudflare R2 y consumidas mediante `expo-image` con política `cachePolicy="memory-disk"`, lo que permite que una vez descargadas estén disponibles en modo offline en zonas rurales sin cobertura celular.

---

### 6.3 Componentes Atómicos y Generales (`expo/components/`)

### `PressableScale` (`expo/components/PressableScale.tsx`)
- Componente base de interacción táctil. Envuelve `Pressable` con `Animated.spring`.
- Microinteracción: Al presionar (`onPressIn`) escala a `0.97`; al soltar (`onPressOut`) regresa elásticamente a `1.0` con `speed: 40, bounciness: 5`.
- Haptics integrado: Ejecuta `Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)` en plataformas móviles nativas.

### `AppButton` (`expo/components/AppButton.tsx`)
- Botón principal de acción con soporte para variantes: `solid`, `outline`, `soft` y `danger`.
- Utiliza la fuente manuscrita `PatrickHand_400Regular`.
- Soporta estados `loading` (con `ActivityIndicator` proporcional) y `disabled` con reducción de opacidad a 0.6.
- Admite íconos de Lucide integrados a la izquierda del texto.

### `Card` (`expo/components/Card.tsx`)
- Contenedor base de información. Superficie blanca, radio de 24px, borde `gwarm.border` (1px) y sombra cálida `gShadow`.
- Si recibe la prop `onPress`, se convierte automáticamente en un elemento interactivo envuelto en `PressableScale`.

### `Badges` (`expo/components/Badges.tsx`)
- `StatusWord`: Indicador de estado de cita en una sola palabra tipográfica acompañada por un punto de color semántico de 8px (ej. Programada: azul; Confirmada: verde; No asistida: rojo; Reprogramación: ámbar).
- `RiskDot`: Círculo de semáforo puro para vistas densas (12px por defecto).
- `RiskBadge`: Chip redondeado con fondo claro, borde intermedio y punto sólido + texto de riesgo ("Bajo", "Medio", "Alto").
- `AlertTypeWord`: Indicador de alerta clínica que empareja ícono temático (Sirena para emergencia, Triángulo para alarma, Píldora para adherencia, Gota para anemia) con tipografía manuscrita.

### `Field` (`expo/components/Field.tsx`)
- Campo de formulario con etiqueta flotante clara, placeholder accesible en `gwarm.inkFaint` y contenedor de 48pt de altura mínima.
- Estado de foco visual: Se activa con borde del color de acento del rol (`focused && { borderColor: accent }`).
- Manejo de errores: Si `error` está presente, cambia el borde a `gwarm.rose` y despliega el mensaje explicativo inferior con color rosado oscuro legible.

### `StatGroup` (`expo/components/StatGroup.tsx`)
- Cuadrícula horizontal de métricas o indicadores clave (KPIs).
- Cada celda presenta un número grande manuscrito (`fontSize: 30`, línea 37px) y una etiqueta secundaria debajo.
- Divisores verticales de 1px en color crema (`gwarm.border`).

### `ProgressRing` (`expo/components/ProgressRing.tsx`)
- Gráfico circular de porcentaje de avance (adherencia a suplementos de hierro/ácido fólico).
- Construido con `react-native-svg` (`Circle` y `AnimatedCircle`).
- Animación de llenado suave de 900ms con cálculo trigonométrico de circunferencia (`2 * PI * r`) y ajuste de `strokeDashoffset`.
- Soporta inyección de contenido en el centro (texto de porcentaje, ícono o cantidad).

### `Stepper` (`expo/components/Stepper.tsx`)
- Selector numérico discreto para variables clínicas (número de gestas, partos, cesáreas, semanas).
- Botones de resta (`Minus`) y suma (`Plus`) con bordes suaves.
- Deshabilita visualmente los botones al alcanzar cotas `min` o `max`.

---

### 6.4 Componentes Especializados de Gestante (`expo/components/gestante/`)

### Filosofía UX de "1-2 Toques" para Gestantes Rurales
Las usuarias gestantes en entornos rurales de Perú (p. ej. zona de cobertura de C.S. Talavera) frecuentemente presentan barreras de alfabetización convencional y digital, pantallas de gama baja y conectividad intermitente. La arquitectura de VitMaterna resuelve esto mediante:
1. **Comprensión visual inmediata**: Las opciones no requieren lectura obligatoria; se reconocen por el dibujo a color de la pastilla, el vaso de agua o el síntoma.
2. **Registro en 1 toque**: Marcar una toma de sulfato ferroso o reportar dolor de cabeza es una acción directa de un solo tap sobre una superficie amplia.
3. **Confirmación multisensorial**: Al tocar, la interfaz ofrece respuesta visual (crecimiento elástico), auditiva (pop/campana) y táctil (haptic feedback).

### Componentes Especializados

#### `BigCheckRow` (`expo/components/gestante/BigCheckRow.tsx`)
- Ficha táctil completa con altura mínima de 74pt.
- Círculo de selección de 52x52pt que contiene el ícono de Lucide o una ilustración personalizada `MEDILU` cuando está desmarcada.
- Al marcarse:
  - El fondo de toda la fila muta a `softColor` (`gwarm.tealSoft`).
  - El círculo se llena de color sólido con un tilde blanco.
  - Ejecuta un rebote elástico mediante `Animated.spring` (`speed: 22, bounciness: 14`).
  - Dispara `Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)`.

#### `SoftCard` (`expo/components/gestante/SoftCard.tsx`)
- Tarjeta de superficie cálida con esquinas redondeadas de 24px, borde crema y sombra `gShadow`.

#### `PopIn` (`expo/components/gestante/PopIn.tsx`)
- Wrapper de animación de entrada con subida vertical de 18px a 0px y opacidad de 0 a 1.
- Acepta propiedad `delay` para generar efectos escalonados (stagger) en listas de tareas o fichas de control prenatal.

#### `Celebration` (`expo/components/gestante/Celebration.tsx`)
- Banner de refuerzo positivo que se despliega cuando la gestante completa sus tomas del día o asiste a sus controles.
- Incorpora la ilustración del **Sol Andino** (`ILU.sol`) de 56x56pt con animación de escala elástica (`bounciness: 11`).
- Fondo cálido `gwarm.amberSoft` con tipografía de felicitación en `gwarm.amber`.

#### `AnimatedBar` (`expo/components/gestante/AnimatedBar.tsx`)
- Barra de progreso horizontal con bordes completamente redondeados (`borderRadius: height / 2`).
- Animación de llenado suave con interpolación de ancho ("0%" a "100%") y curva `Easing.out(Easing.cubic)` durante 900ms.

#### `CitaProxima` (`expo/components/gestante/CitaProxima.tsx`)
- Tarjeta destacada de recordatorio de control prenatal:
  - **Hoja de calendario gráfica (`dateLeaf`)**: Rectángulo teal suave de 70x78pt con mes abreviado arriba y número de día gigante (36px).
  - **Tiempo relativo humanizado**: "Faltan 2 días", "Es mañana", "Es hoy".
  - **Hora en lenguaje natural**: "9:00 de la mañana" (función `horaAmigable`).
  - **Acción en un toque**: Botón de confirmación gigante "Sí, iré" con ícono `Check`.
  - **Alternativa sin fricción**: Enlace textual accesible `minHeight: 44` con la frase "No puedo ese día" que redirige al flujo de reprogramación.

#### `GHeader` (`expo/components/gestante/GHeader.tsx`)
- Cabecera cálida sin barra blanca divisoria; el título se imprime directamente sobre el papel crema `gwarm.bg`.
- Botón de retroceso circular de 44x44pt con sombra suave y gestión automática del historial de navegación (`router.back()` con fallback).
- Integra el banner de conectividad `OfflineBanner` de manera orgánica.

#### `BlockTitle` (`expo/components/gestante/BlockTitle.tsx`)
- Encabezado de sección que antepone una pastilla cuadrada redondeada de 38x38pt con dibujo a crayola (`illu`) o ícono representativo.

#### `Illustration` (`expo/components/gestante/Illustration.tsx`)
- Renderizador de imágenes vectoriales y rasterizadas optimizadas con `expo-image`.
- Configura `contentFit="contain"`, transición de fundido de 250ms y `cachePolicy="memory-disk"`.

---

### 6.5 Componentes Web y Adaptabilidad Responsive

VitMaterna opera tanto en aplicaciones móviles nativas (Android/iOS) como en navegadores web de escritorio y tabletas para consultorios de obstetricia y salas de administración.

### Hook `useResponsive` (`expo/hooks/useResponsive.ts`)
Calcula las dimensiones de la ventana y clasifica el dispositivo en tiempo de ejecución:
- `isWeb`: `Platform.OS === "web"`
- `isDesktop`: `isWeb && width >= 1024`
- `isTablet`: `isWeb && width >= 768 && width < 1024`
- `isMobile`: `!isWeb || width < 768` (los dispositivos nativos iOS/Android siempre fuerzan la experiencia móvil)
- `isWide`: `isWeb && width >= 1280`

### Componentes de Disposición Web (`expo/components/web/`)

#### `WebShell` (`expo/components/web/WebShell.tsx`)
- Estructura maestra de la aplicación en escritorio:
  - En móviles y pantallas menores a 1024px: Se desactiva y retorna directamente `children`, permitiendo que la navegación ocurra mediante las pestañas inferiores nativas (`BottomTabs`).
  - En escritorio (>= 1024px): Dispone una vista en fila (`flexDirection: "row"`) con una barra lateral fija a la izquierda (`WebSidebar`) y un área de trabajo fluida con scroll independiente a la derecha.

#### `WebSidebar` (`expo/components/web/WebSidebar.tsx`)
- Barra lateral fija de 260px de ancho con estilo `position: sticky; top: 0; height: 100vh` en web.
- Presenta el imagotipo de VitMaterna ("Vit" en ciruela de marca, "Materna" en tinta cálida), nombre del centro de salud ("C.S. Talavera") y chip de estado de conexión (En línea / Sin conexión con `WifiOff`).
- Menú con ítems interactivos, insignias de conteo de alertas pendientes (`badge`), indicador visual de ruta activa con franja lateral del color de acento del rol, y tarjeta de usuario inferior con botón de cierre de sesión con diálogo de confirmación.

#### `WebContainer` (`expo/components/web/WebContainer.tsx`)
- Contenedor que centra el contenido y evita la sobre-extensión en monitores anchos (ultrawide).
- En móvil: 100% de ancho transparente.
- En escritorio/tableta: Aplica anchos máximos armonizados según el tipo de pantalla:
  - `compact`: 520px
  - `reading`: 720px (artículos educativos y consejos)
  - `form`: 880px (fichas clínicas y registro de gestantes)
  - `dashboard`: 1240px (paneles de control y agendas)
  - `full`: 100%

#### `WebGrid` (`expo/components/web/WebGrid.tsx`)
- `WebRow`: Alterna dinámicamente entre `flexDirection: "row"` en escritorio/tableta y `flexDirection: "column"` en móvil, ajustando la separación (`gap`) proporcionalmente.
- `WebCol`: Permite especificar columnas con proporciones de ancho porcentual (ej. 60% / 40%, 50% / 50%) o valores `flex`, garantizando apilamiento vertical al 100% en pantallas móviles.

---

### 6.6 Feedback Sensorial: Haptics y Audio

VitMaterna implementa una capa de retroalimentación sensorial diseñada para salvar barreras comunicativas y alertar eficazmente sobre emergencias obstétricas.

### Retroalimentación Háptica (`expo-haptics`)
Se distribuye sistemáticamente según la criticidad de la interacción:
1. **Interacción Ligera (`ImpactFeedbackStyle.Light`)**:
   - `PressableScale`: En cada pulsación de botón, tarjeta o pestaña.
2. **Selección Discreta (`selectionAsync`)**:
   - `DatePickerField`: Al cambiar de día en el selector de fecha de última regla o cita.
   - `Segmented`: Al alternar filtros o pestañas de visualización.
3. **Confirmación Exitosa (`NotificationFeedbackType.Success`)**:
   - `BigCheckRow`: Al marcar la toma de una pastilla o el registro de un síntoma.
   - `Toast`: Al recibir una confirmación positiva del sistema.
4. **Advertencia y Peligro (`NotificationFeedbackType.Warning` / `Error`)**:
   - `ConfirmDialog`: Al abrir diálogos destructivos (eliminar cita, descartar cambios).
   - `lib/sounds.ts`: Al activarse un evento de SOS o signo de alarma.

### Sistema de Audio (`expo-audio` y `expo/lib/sounds.ts`)

#### Archivos de Sonido (`assets/sounds/`)
La aplicación incluye tres sonidos acústicos propios en formato `.wav`:
1. **`mensaje` (`mensaje.wav`)**: Pop cálido y sutil cuando entra un mensaje en el chat entre gestante y obstetra (Volumen: 0.85).
2. **`aviso` (`aviso.wav`)**: Campanita amable para recordatorios de medicamentos, citas del día siguiente y avisos del sistema (Volumen: 0.90).
3. **`sos` (`sos.wav`)**: Tono acústico urgente y penetrante para emergencias obstétricas o signos de alarma críticos (sangrado vaginal, dolor de cabeza severo, pérdida de líquido) (Volumen: 1.00).

#### Modo y Comportamiento de Audio (`ensureAudioMode`)
- Configurado con `setAudioModeAsync`:
  - `playsInSilentMode`: `false` (respeta el modo silencio general del teléfono).
  - `shouldPlayInBackground`: `false` (en segundo plano delega el sonido al subsistema nativo de notificaciones).
  - `interruptionMode`: `"mixWithOthers"` en iOS y `"duckOthers"` en Android (atenúa la música del usuario brevemente sin cortarla).

#### Gestión de Preferencias y Falla Segura
- **Preferencia de Usuario**: La función `setSoundsPreference(enabled)` permite silenciar los efectos desde el perfil.
- **Regla Inmutable de Emergencia**: Si la usuaria desactiva los sonidos, el audio se silencia, **pero la vibración háptica del SOS se mantiene activa obligatoriamente**:
  ```typescript
  if (kind === "sos" && Platform.OS !== "web") {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
  }
  ```
- **Priorización de Notificaciones por Snapshot (`playSnapshotSounds`)**:
  Al sincronizar datos con el backend en tiempo real, para evitar saturar a la usuaria con múltiples sonidos superpuestos, la función evalúa el delta de cambios y ejecuta **únicamente el sonido de mayor jerarquía**:
  $$\text{SOS} > \text{Mensaje} > \text{Aviso}$$

#### Canales Nativos de Notificación en Android (`expo/lib/notifications.ts`)
En la aplicación instalada (`Standalone`), se crean canales de notificación en Android que replican esta taxonomía acústica:
- Canal `"mensajes"` $\rightarrow$ `mensaje.wav`
- Canal `"avisos"` $\rightarrow$ `aviso.wav`
- Canal `"emergencias"` $\rightarrow$ `sos.wav` con importancia máxima (`AndroidImportance.MAX`) y patrón de vibración reforzado.

---

## 7. ARQUITECTURA BACKEND AUTOALOJADO (`server/`)

### 7.1 Pila Tecnológica y Decisiones de Diseño
El backend autoalojado de VitMaterna está diseñado para garantizar soberanía de datos, baja latencia y alta concurrencia en entornos con infraestructura propia (VPS o servidores locales en centros de salud):
- **Runtime Bun**: Motor JavaScript/TypeScript ultra rápido con soporte nativo para TypeScript, APIs de red optimizadas y tiempos de arranque casi instantáneos.
- **Framework Web Hono (`^4.13.0`)**: Framework HTTP minimalista y tipado que proporciona un enrutamiento de alto rendimiento, middlewares composables (`cors`, error handling) y compatibilidad multi-runtime.
- **Base de Datos PostgreSQL 17**: Sistema gestor de base de datos relacional robusto, utilizando el driver oficial `pg` (`^8.22.0`) con pooling de conexiones (`Pool`).
- **Seguridad**: Hashing de contraseñas con `bcryptjs` (`^3.0.3`) y sesiones stateless identificadas por tokens criptográficos UUID v4 enviados en el encabezado HTTP `X-VM-Token`.

### 7.2 Arquitectura en Capas y Estructura de Módulos (`server/src/`)
El código del servidor sigue una arquitectura desacoplada y orientada a dominio:

```
server/src/
├── index.ts           # Entrypoint HTTP, configuración de CORS, rutas y ciclo de vida
├── db.ts              # Pool de conexiones PostgreSQL, helper withTx() y runner de migraciones
├── schema.ts          # Definición de migraciones DDL idempotentes y tipos de esquema
├── handlers.ts        # Controladores de peticiones HTTP (/api/login, /api/sync, /api/schedule, etc.)
├── actions.ts         # Motor de ejecución de acciones offline (cola outbox del cliente)
├── domain.ts          # Lógica de negocio pura, cálculo de estados clínicos y sanitización
├── rows.ts            # Mapeo de filas SQL a objetos TypeScript tipados y carga de datos
├── clinical.ts        # Fórmulas clínicas MINSA (Naegele, Hb corregida, riesgo obstétrico)
├── presence.ts        # Monitor en memoria de presencia de usuarios (online/offline)
├── push.ts            # Despachador de notificaciones push móviles mediante Expo Push Service
├── scheduler.ts       # Tareas programadas periódicas (alertas automáticas y recordatorios)
├── seed.ts            # Carga inicial de datos de demostración o producción
├── types.ts           # Contratos de datos, tipos de dominio e interfaces de API
└── whatsapp/          # Subsistema de integración con WhatsApp Business / OpenWA
    ├── client.ts      # Cliente HTTP para envío de mensajes hacia el gateway de WhatsApp
    ├── dispatcher.ts  # Despachador de eventos (citas, tomas, alarmas, emergencias SOS)
    ├── formatter.ts   # Formateo de números de teléfono a estándar E.164 (+51 para Perú)
    ├── reminders.ts   # Generación de recordatorios proactivos de citas y suplementos
    ├── templates.ts   # Plantillas de texto predefinidas en español con variables dinámicas
    └── types.ts       # Tipos de configuración y logs del servicio de WhatsApp
```

### 7.3 Esquema Completo de Base de Datos (PostgreSQL 17)
El archivo `server/src/schema.ts` define 5 migraciones secuenciales aplicadas al arrancar con bloqueo de nivel de aplicación (`pg_advisory_xact_lock`) para evitar colisiones:

#### 1. Tabla `app_config`
Control global del entorno y compuerta de mantenimiento:
```sql
CREATE TABLE IF NOT EXISTS app_config (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  seed_version INTEGER NOT NULL,
  maintenance BOOLEAN NOT NULL DEFAULT FALSE,
  maintenance_message TEXT NOT NULL,
  environment TEXT NOT NULL CHECK (environment IN ('demo', 'produccion')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

#### 2. Tabla `patients` (Gestantes)
Ficha clínica principal y variables obstétricas normativas:
```sql
CREATE TABLE IF NOT EXISTS patients (
  seq BIGINT GENERATED ALWAYS AS IDENTITY UNIQUE,
  id TEXT PRIMARY KEY,
  dni TEXT NOT NULL UNIQUE,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  age INTEGER NOT NULL,
  community TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  fum_key DATE NOT NULL,
  gestas INTEGER NOT NULL DEFAULT 1 CHECK (gestas >= 0),
  cesareas INTEGER NOT NULL DEFAULT 0 CHECK (cesareas >= 0),
  abortos INTEGER NOT NULL DEFAULT 0 CHECK (abortos >= 0),
  obito_fetal BOOLEAN NOT NULL DEFAULT FALSE,
  rh_sensibilizado BOOLEAN NOT NULL DEFAULT FALSE,
  antecedentes TEXT[] NOT NULL DEFAULT '{}',
  hb_observed NUMERIC(4,1) NOT NULL,
  bp_sys INTEGER NOT NULL,
  bp_dia INTEGER NOT NULL,
  imc NUMERIC(4,1) NOT NULL,
  adherence_base INTEGER NOT NULL DEFAULT 0
);
```

#### 3. Tabla `users` (Usuarios del Sistema)
Cuentas con control de acceso por rol (RBAC):
```sql
CREATE TABLE IF NOT EXISTS users (
  seq BIGINT GENERATED ALWAYS AS IDENTITY UNIQUE,
  dni TEXT PRIMARY KEY CHECK (dni ~ '^[0-9]{8}$'),
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('gestante', 'obstetra', 'admin')),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  patient_id TEXT REFERENCES patients(id) ON DELETE SET NULL,
  phone TEXT,
  avatar_version INTEGER,
  auto_controls BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

#### 4. Tablas Clínicas y de Interacción
- **`appointments`**: Citas prenatales con campos `patient_id`, `control` (1-8), `week`, `date_key` (DATE), `time` (HH:mm), `motivo`, `estado` ('programada', 'confirmada', 'asistida', 'no_asistida', 'solicitud_reprogramacion') y `lugar`. Índices en `patient_id` y `date_key`.
- **`supplements`**: Medicamentos prescritos (`patient_id`, `name`, `dose`, `schedule`, `times_per_day`, `start_key`).
- **`intakes`**: Registro diario de tomas (`patient_id`, `day_key`, `supplement_id`, `count`). Clave primaria compuesta `(patient_id, day_key, supplement_id)`.
- **`messages`**: Mensajes de chat bidireccional entre gestante y obstetra (`conv_id` que apunta a `patients(id)`, `sender` ('gestante' | 'obstetra'), `kind` ('text' | 'emergencia' | 'alarma'), `text`, `at_iso`, flags de lectura y coordenadas opcionales `lat`, `lng`).
- **`alerts`**: Alertas tempranas (`emergencia`, `alarma`, `inasistencia`, `adherencia`, `anemia`, `sin_control`), estado ('abierta' | 'atendida') y geolocalización.
- **`visits`**: Visitas domiciliarias programadas y realizadas con resultados.
- **`sessions`**: Tokens activos (`token` PK, `dni` FK, `at_iso`).
- **`applied_actions`**: Registro de acciones ejecutadas (`id` PK, `applied_at`) para garantizar estricta idempotencia.
- **`push_tokens`**: Tokens Expo Push por DNI y plataforma.
- **`whatsapp_config`**, **`sent_reminders`**, **`whatsapp_logs`**: Configuración y auditoría de mensajería externa.
- **`articles`** y **`article_assignments`**: Catálogo de contenidos educativos y prescripción personalizada a pacientes.

### 7.4 Motor de Sincronización y Acciones Offline (`actions.ts`)
El endpoint `POST /api/sync` recibe la lista de mutaciones acumuladas en la outbox del cliente. El procesamiento se ejecuta en una transacción única (`withTx`) mediante la función `applyAction`:

1. **Idempotencia Absoluta**: Antes de procesar una acción, se consulta `applied_actions` por su ID. Si ya fue procesada, se retorna éxito inmediato sin re-ejecutar efectos secundarios.
2. **Autorización y RBAC a Nivel de Acción**:
   - Una gestante solo puede modificar registros asociados a su propio `ownPatientId`.
   - Acciones como `set_appointment_status`, `add_supplement`, `record_visit` y `resolve_alert` son de acceso exclusivo para `obstetra` y `admin`.
3. **Acciones Soportadas**:
   - `confirm_appointment` / `request_reschedule`: Actualiza el estado de la cita y notifica a las obstetras activas.
   - `toggle_intake` / `set_intake_count`: Registra o elimina tomas de suplementos en la tabla `intakes`.
   - `send_message`: Inserta mensaje en `messages`, poda la conversación a los 300 más recientes y despacha notificación push al destinatario.
   - `report_alarm`: Crea una alerta clínica de tipo `alarma`, envía un mensaje destacado en el chat y despacha alerta push prioritaria.
   - `sos_emergency`: Crea alerta crítica de tipo `emergencia` con coordenadas GPS (`lat`, `lng`), envía mensaje SOS y dispara notificación sonora de emergencia (`sos.wav`).
   - `resolve_alert`: Marca la alerta como atendida registrando nota clínica y fecha/hora.
   - `record_visit`: Registra el resultado de una visita domiciliaria.
   - `update_patient` / `create_patient`: Actualiza o registra parámetros clínicos (FUM, Hb observada, presión, IMC) recalculando automáticamente las métricas derivadas.

### 7.5 Servicios Auxiliares en Background
- **Presencia en Tiempo Real (`presence.ts`)**: Gestiona en memoria un mapa de actividad (`lastSeen`, `role`, `name`, `currentScreen`) actualizado en cada llamada a la API (`presence.touch()`). Permite a las obstetras saber si una gestante está actualmente conectada o en qué pantalla se encuentra.
- **Notificaciones Push (`push.ts`)**: Integra el SDK de Expo Push para enviar alertas en segundo plano cuando el teléfono está bloqueado o la app cerrada, con canales específicos (`avisos`, `mensajes`, `emergencias`) y sonidos personalizados (`aviso.wav`, `mensaje.wav`, `sos.wav`).
- **Integración WhatsApp (`server/src/whatsapp/`)**: Módulo opcional que conecta con gateways OpenWA / Baileys. Cuando está activo, envía recordatorios automáticos de citas (24h antes), recordatorios de pastillas matutinos y avisos de emergencia a familiares registrados.
- **Planificador de Tareas (`scheduler.ts`)**: Ejecuta un loop en background cada 15 minutos para:
  1. Detectar citas pasadas sin asistencia y generar automáticamente alertas de inasistencia.
  2. Evaluar la adherencia a suplementos de los últimos 7 días y crear alertas si cae por debajo del 70%.
  3. Despachar recordatorios de WhatsApp programados.

---

## 8. ARQUITECTURA BACKEND SERVERLESS (`functions/`) Y COMPARATIVA DUAL-BACKEND

### 1. Arquitectura del Backend Serverless en `functions/`

El backend serverless está concebido bajo el modelo Edge Serverless con estado fuertemente consistente provisto por Cloudflare Workers y Durable Objects:

- **Enrutador Edge (`functions/index.ts`)**:
  - Actúa como la puerta de entrada HTTP distribuida globalmente (`ExportedHandler<Env>`).
  - Gestiona CORS centralizado (`Access-Control-Allow-Origin: *`, métodos `GET, POST, OPTIONS`, cabeceras `Content-Type, X-VM-Token`, y `Max-Age: 86400`).
  - Atiende `OPTIONS` con código 204 y responde al endpoint de diagnóstico `GET /ping` de inmediato sin invocar al Durable Object.
  - Para cualquier ruta que inicie con `/api/`, envuelve la petición inyectando las cabeceras `X-Rork-DO-Class: VitmaternaStore` y `X-Rork-DO-Id: main`, reenviándola a través del binding `env.DO.fetch(wrapped)`.
  - Despacha todas las operaciones a una instancia única nombrada (`id: "main"`), lo que garantiza el patrón Actor de instancia única (Single-Writer).

- **Durable Object central (`functions/store.ts` - `VitmaternaStore`)**:
  - **Patrón Actor y Concurrencia**: Al converger todo el tráfico a la instancia `main`, todas las solicitudes se ejecutan de manera secuencial en un único hilo de ejecución. Esto elimina condiciones de carrera (race conditions) y la necesidad de bloqueos distribuidos (locks) para operaciones concurrentes (como reservar un turno de cita o evitar conflictos de horarios).
  - **Almacenamiento Transaccional (`this.ctx.storage`)**:
    - El estado completo del dominio (`DBState`) se almacena bajo una clave principal `state` mediante `this.ctx.storage.get<DBState>("state")` y `this.ctx.storage.put("state", this.db)`.
    - Las fotos de perfil binarias se aíslan bajo claves independientes con prefijo `avatar:<dni>` (`MAX_AVATAR_DATA_URL_LENGTH = 150_000`), evitando saturar el límite de tamaño por registro y optimizando la serialización/deserialización del estado general.
  - **Presencia en Memoria (Efímera)**:
    - La presencia de chat y telemetría (`online`, `typing`) se mantiene en un mapa en memoria volatil: `private presence = new Map<string, PresenceRecord>()`.
    - No se persiste en disco: si el contenedor del Durable Object se recicla por inactividad, los usuarios figuran temporalmente desconectados y se auto-recuperan en el siguiente ciclo de sincronización (heartbeat de 2 a 4 segundos).
  - **Idempotencia de Acciones**:
    - Mantiene una lista de IDs de acciones aplicadas (`appliedActionIds: string[]`), garantizando que si el cliente móvil reintenta una acción tras una desconexión intermitente, no se produzcan duplicaciones (por ejemplo, registrar dos veces la misma toma de medicamento o duplicar un mensaje).

---

### 2. Contratos de API e Intercambiabilidad (Paridad 100%)

Comparación detallada entre `functions/types.ts` y `server/src/types.ts`:

- **Estructura de Modelos Idéntica**:
  - Ambos contratos definen exactamente los mismos tipos e interfaces para:
    - Roles y Entorno: `Role` (`"gestante" | "obstetra" | "admin"`), `AppEnvironment` (`"demo" | "produccion"`).
    - Estado Clínico: `Patient`, `PatientView`, `Appointment`, `AppointmentStatus`, `Supplement`, `SupplementFields`, `IntakeMap`, `Message`, `Alert`, `Visit`, `Article`, `ArticleAssignment`.
    - Cálculos Clínicos: `RiskLevel`, `AnemiaClass`, `ReportBlock`, `CommunityReport`, `WeeklyAttendance`.
    - Sincronización y Configuración: `Snapshot`, `SystemConfig`, `WhatsAppConfig`, `PublicConfig`, `DemoAccount`, `ClientAction`, `ActionResult`.
- **Divergencias Internas de Persistencia (Transparentes al Cliente)**:
  - En `functions/types.ts`, el usuario interno es `StoredUser` con `password: string` (almacenamiento plano en JSON dentro del DO).
  - En `server/src/types.ts`, el usuario en base de datos es `UserRecord` con `passwordHash: string` (almacenamiento en PostgreSQL 17 con hash bcrypt).
  - Hacia el cliente móvil, ambos exponen la misma proyección `PublicUser = Omit<StoredUser, "password">` (o campos sanitizados en `server`), omitiendo cualquier credencial sensible.
- **Mecanismo de Garantía de Intercambiabilidad**:
  - En el cliente móvil (`expo/lib/api.ts`), la función `api<T>(path, options)` centraliza todas las llamadas HTTP.
  - El cliente utiliza una única variable de entorno o fallback para resolver la URL base (`resolveBaseUrl`):
    - `EXPO_PUBLIC_RORK_FUNCTIONS_URL` para Cloudflare Edge Serverless.
    - `EXPO_PUBLIC_API_URL` para el servidor VPS autoalojado con Bun + PostgreSQL.
  - La semántica de comunicación es idéntica:
    - Todas las operaciones de mutación y lectura autenticada se envían por método `POST` con cuerpo JSON y la cabecera `X-VM-Token`.
    - Los formatos de error son equivalentes: `{ error: string, freeSlots?: string[] }`.
    - La carga del estado inicial y las actualizaciones continuas operan bajo el mismo contrato de `Snapshot` y el array polimórfico de `ClientAction`.

---

### 3. Endpoints Expuestos y Protocolo de Comunicación

A diferencia de las APIs REST tradicionales con endpoints granulares (`/api/snapshot`, `/api/action`, `/api/reportes`), este sistema adopta una arquitectura de sincronización reactiva offline-first centrada en `POST /api/sync`:

1. **Diagnóstico e Infraestructura**:
   - `GET /ping`: Verifica disponibilidad y desfase horario (`{ ok: true, now: string }`).
   - `GET /health` (específico de `server`): Valida conexión a PostgreSQL ejecutando `SELECT 1`.
2. **Autenticación y Configuración Pública**:
   - `POST /api/login`: Recibe `{ dni, password }`, valida credenciales, genera token de sesión (`crypto.randomUUID()`), registra presencia y retorna `{ token, user, snapshot }`.
   - `POST /api/config`: Retorna `PublicConfig` con el estado de mantenimiento y cuentas demo sin requerir token.
   - `GET /api/avatar/:dni`: Retorna la imagen binaria con cabeceras de caché HTTP (`Cache-Control: public, max-age=...`).
3. **Sincronización Central (Snapshot + Acciones + Presencia + Reportes)**:
   - `POST /api/sync`:
     - El cliente envía `{ actions?: ClientAction[], presence?: { convId?, typing? } }`.
     - El backend procesa de forma atómica e idempotente cada acción pendiente en cola.
     - Actualiza la presencia del remitente.
     - Devuelve `{ ok: true, results: ActionResult[], snapshot: Snapshot }`.
     - El objeto `Snapshot` devuelto contiene todo el estado relevante para el rol: pacientes evaluados (`patients`), citas (`appointments`), medicamentos (`supplements`), tomas (`intakes`), mensajes podados (`messages`), alertas activas (`alerts`), visitas (`visits`), presencia en tiempo real (`presence`), artículos educativos (`articles`) y bloques estadísticos completos (`reports.d30`, `reports.total`).
4. **Operaciones Clínicas y de Agenda**:
   - `POST /api/schedule`: Agenda o reprograma citas validando solapamientos con las franjas horarias predefinidas (`AGENDA_SLOTS: 08:30 a 16:30`). En caso de conflicto, responde HTTP 409 con `{ error, freeSlots }`.
   - `POST /api/user/avatar`: Guarda foto de perfil en base64.
   - `POST /api/user/profile`: Actualiza teléfono o contraseña del usuario activo.
   - `POST /api/user/auto-controls`: Alterna la generación automática de los 8 controles según la FUM.
   - `POST /api/obstetra/assign-article`: Asigna o desasigna artículos educativos a una paciente.
5. **Administración del Sistema**:
   - `POST /api/admin/create-user`: Crea usuarios y genera fichas clínicas vinculadas si el rol es gestante.
   - `POST /api/admin/set-active`: Activa o desactiva usuarios (revocando sesiones activas).
   - `POST /api/admin/delete-user`: Elimina usuarios y ajusta citas huérfanas a estado `no_asistida`.
   - `POST /api/admin/config`: Modifica modo mantenimiento, mensaje global y entorno (`demo` vs `produccion`).
   - `POST /api/admin/reset`: Restaura la base de datos al estado inicial de demostración.
   - `POST /api/admin/article/save`, `/toggle-active`, `/delete`: Gestión del catálogo de artículos educativos.
6. **Extensiones del Servidor (`server/`)**:
   - `POST /api/push-token` y `/push-token/delete`: Registro de tokens Expo Push para notificaciones push en segundo plano.
   - `POST /api/admin/whatsapp/config`, `/test-connection`, `/send-test`: Gestión de la pasarela WhatsApp Open-WA.

---

### 4. Datos Iniciales y Fixtures: `functions/seed.ts` vs `server/src/seed.ts`

- **Semejanzas en la Lógica de Dominio**:
  - Ambos utilizan `SEED_VERSION = 4` y centro de salud de referencia `"C.S. Talavera"` (2 820 msnm).
  - Ambos generan fechas clínicas de forma dinámica y relativa a la fecha actual en Perú (`peruDayKey()`), asegurando que las semanas gestacionales (`MINSA_WEEKS: [8, 14, 20, 24, 28, 32, 36, 38]`), citas pasadas/futuras, alertas de inasistencia y cálculo de adherencia se mantengan vigentes en cualquier fecha de prueba.
  - Cuentan con los mismos casos clínicos de demostración:
    - `p-ana`: Riesgo bajo (verde), 26 semanas, alta adherencia (90%).
    - `p-lucia`: Riesgo alto (rojo), 33 semanas, antecedentes de preeclampsia, hipertensa (145/95), anemia leve en altura, inasistencia provocada y alerta de emergencia abierta con coordenadas GPS.
    - `p-maria`: Adolescente (17 años), primer trimestre, control fijado para hoy.
    - `p-rosa`: Riesgo medio (amarillo), 20 semanas.
    - `p-yolanda`: 34 semanas, control 6 abandonado para forzar alerta "sin control".
    - `p-silvia`: Primer trimestre, apertura de historia clínica.
  - Incluyen el mismo catálogo educativo con 6 artículos (`DEFAULT_ARTICLES`): alimentación andina, signos de alarma, suplementos de hierro/ácido fólico, plan de parto, lactancia materna y salud mental.
- **Diferencias Técnicas de Implementación**:
  - **Manejo de Contraseñas**:
    - `functions/seed.ts`: Inserta contraseñas en texto plano (`password: "Test@1234"`) dentro del objeto `StoredUser`.
    - `server/src/seed.ts`: Emplea `bcryptjs` con salt rounds de 10 (`hashPassword`) y caché en memoria (`hashCache: Map<string, string>`) para optimizar el tiempo de inicialización de los fixtures en PostgreSQL.
  - **Mecanismo de Persistencia**:
    - `functions/seed.ts`: Devuelve un objeto en memoria `DBState` que se guarda como un único blob JSON con `await this.ctx.storage.put("state", this.db)`.
    - `server/src/seed.ts`: Realiza inserciones relacionales normalizadas dentro de transacciones SQL (`withTx`): tablas `patients`, `users`, `appointments`, `supplements`, `intakes`, `messages`, `alerts`, `visits`, `articles`, `article_assignments`, y `app_config`.
  - **Arranque en Producción**:
    - `functions/seed.ts`: Dispone de `buildProductionSeed()`, que genera un `DBState` limpio conservando únicamente un administrador.
    - `server/src/seed.ts`: Evalúa la variable de entorno `SEED_MODE`. Si es `produccion`, verifica variables de entorno (`ADMIN_DNI`, `ADMIN_PASSWORD`, `ADMIN_FIRST_NAME`, `ADMIN_LAST_NAME`) e inicializa la tabla `app_config` con `environment = 'produccion'`, evitando explícitamente reescribir o borrar datos reales en arranques posteriores.

---

### 5. Comparativa Técnica y Criterios de Selección

| Criterio | Cloudflare Edge Serverless (`functions/`) | VPS con Docker + Bun + PostgreSQL (`server/`) |
| :--- | :--- | :--- |
| **Infraestructura** | Cloudflare Workers + Durable Objects. Sin servidores que mantener. | Servidor Linux (VPS), contenedor Docker con Bun runtime y contenedor PostgreSQL 17. |
| **Modelo de Concurrencia** | Actor Model (instancia única `main`). Serialización total en memoria. Cero condiciones de carrera. | Modelo multi-hilo/multi-conexión con pool de conexiones PostgreSQL (`pg.Pool`) y transacciones ACID (`BEGIN ... COMMIT`). |
| **Seguridad de Datos** | Contraseñas en texto plano dentro del objeto JSON del DO. | Hashing robusto con `bcryptjs` (salt 10). Aislamiento relacional por tabla. |
| **Capacidades en Segundo Plano** | Limitado al ciclo de vida de la petición HTTP o Cron Triggers de Cloudflare Workers. Sin WebSockets activos en esta implementación. | Scheduler interno (`node-cron`/`setInterval`) para recordatorios automáticos de citas y medicamentos vía WhatsApp (Open-WA) y notificaciones Push (Expo). |
| **Costos y Mantenimiento** | Nivel gratuito generoso en Cloudflare; escalado a pago por petición y almacenamiento DO. Mantenimiento de DevOps prácticamente nulo. | Costo mensual fijo del VPS (e.g., $4–$10/mes). Requiere mantenimiento de parches del OS, backups de Postgres y monitorización de Docker. |
| **Soberanía y Privacidad** | Datos almacenados en la infraestructura global de Cloudflare. | Control total sobre la base de datos física, idóneo para cumplimiento normativo local de datos de salud (MINSA/HIPAA). |

#### Cuándo usar cada opción en una plantilla de proyecto:

1. **Usar `functions/` (Cloudflare Serverless)**:
   - En fases de prototipado rápido, pruebas de concepto (PoC), entornos de demostración y despliegues preliminares para validación con usuarios o jurados.
   - Cuando no se cuente con presupuesto ni personal para administración de servidores Linux, configuración de firewalls, certificados SSL o backups de bases de datos.
   - Cuando la aplicación tenga un volumen moderado de usuarios donde la instancia única de Durable Object ofrezca una consistencia estricta sin costos fijos mensuales.

2. **Usar `server/` (VPS con Docker y PostgreSQL)**:
   - Para despliegues definitivos en producción en centros de salud, clínicas o instituciones públicas donde se exija soberanía de datos y almacenamiento relacional auditable.
   - Cuando se requieran tareas programadas continuas en segundo plano (workers/schedulers), como el envío automatizado de alertas a familiares y pacientes por WhatsApp o notificaciones push móviles cuando la app está cerrada.
   - Cuando la seguridad de autenticación requiera cumplimiento estricto mediante funciones criptográficas lentas (bcrypt/Argon2) y separación relacional de permisos.

---

## 9. DOMINIO CLÍNICO Y REGLAS DE NEGOCIO (NORMATIVA MINSA)

### 1. Dominio Clínico

Archivos fuente de referencia:
- `C:\Proyectos\rork-vit-matern-app-sync\functions\clinical.ts`
- `C:\Proyectos\rork-vit-matern-app-sync\server\src\clinical.ts`
- `C:\Proyectos\rork-vit-matern-app-sync\server\src\handlers.ts`
- `C:\Proyectos\rork-vit-matern-app-sync\server\src\clinical.test.ts`

#### A. Regla de Naegele para Fecha Probable de Parto (FPP)
- Fórmula implementada: `FUM + 7 días - 3 meses + 1 año`.
- Función: `fppKeyFromFum(fumKey: string): string`.
- Lógica temporal: La fecha de última menstruación (FUM) en formato `YYYY-MM-DD` se parsea a medianoche UTC para neutralizar desfasajes de zona horaria (`dateFromKey`). Se le suman 7 días al día UTC (`base.setUTCDate(base.getUTCDate() + 7)`) y luego se crea un objeto Date con `año + 1`, `mes - 3` y el día calculado. Se formatea de vuelta a clave ISO `YYYY-MM-DD`.

#### B. Cálculo de Edad Gestacional y Trimestre
- Diferencia de días: `diffDaysKeys(todayKey, fumKey)` calcula la diferencia entera en milisegundos dividida entre `86,400,000` (24 h).
- Semanas gestacionales (`gestationalWeeks`): `Math.min(42, Math.floor(diff / 7))`. Si `diff < 0`, retorna 0; está acotado en un máximo de 42 semanas.
- Días adicionales (`gestationalDays`): `diff % 7` (días residuales dentro de la semana actual).
- Trimestre (`trimester(weeks: number): 1 | 2 | 3`):
  - Trimestre 1: `weeks <= 13`
  - Trimestre 2: `14 <= weeks <= 27`
  - Trimestre 3: `weeks >= 28`

#### C. Corrección de Hemoglobina por Altitud (Norma MINSA)
- Constante de altitud: `ALTITUDE_MSNM = 2926` (Centro de Salud Talavera, Andahuaylas, Apurímac).
- Factor de corrección: `HB_CORRECTION_FACTOR = -1.8` g/dL (factor oficial MINSA para altitudes entre 2,900 y 3,000 msnm).
- Cálculo: `correctedHb(observed: number): number = Math.round((observed + HB_CORRECTION_FACTOR) * 10) / 10`. Se redondea con precisión a 1 decimal.

#### D. Clasificación de Anemia
Evaluada sobre la hemoglobina corregida (`anemiaClass(hbCorrected: number): AnemiaClass`):
- `normal`: `hbCorrected >= 11.0` g/dL
- `leve`: `10.0 <= hbCorrected < 11.0` g/dL
- `moderada`: `7.0 <= hbCorrected < 10.0` g/dL
- `severa`: `hbCorrected < 7.0` g/dL

#### E. Semáforo de Riesgo Obstétrico
Función: `assessRisk(p: Patient): RiskAssessment`, retorna `{ score, level: "verde" | "amarillo" | "rojo", factors: string[] }`.

Reglas de puntuación clínica y sociodemográfica:
1. Edad materna:
   - `< 15` o `> 40` años: +3 puntos ("Edad de alto riesgo")
   - `15-17` o `36-40` años: +2 puntos ("Edad de riesgo")
2. Índice de Masa Corporal (IMC):
   - `< 18.5`: +2 puntos ("Bajo peso")
   - `>= 35.0`: +3 puntos ("Obesidad II")
   - `30.0 <= IMC < 35.0`: +2 puntos ("Obesidad")
3. Anemia (sobre Hb corregida):
   - Severa: +4 puntos
   - Moderada: +2 puntos
   - Leve: +1 punto
4. Presión arterial (Sistólica / Diastólica):
   - `bpSys >= 160` o `bpDia >= 110`: +4 puntos ("Presión muy alta")
   - `bpSys >= 140` o `bpDia >= 90`: +3 puntos ("Presión alta")
5. Antecedentes obstétricos:
   - Cesáreas previas: `>= 2` (+3 puntos); `= 1` (+1 punto)
   - Aborto habitual: `abortos >= 3` (+3 puntos)
   - Óbito fetal previo: `obitoFetal === true` (+3 puntos)
   - Gran multigesta: `gestas > 5` (+2 puntos)
   - Isoinmunización: `rhSensibilizado === true` (+3 puntos)
   - Antecedentes mórbidos personales/familiares (`p.antecedentes`): +3 puntos por cada antecedente registrado (diabetes gestacional previa, preeclampsia, cardiopatías, etc.).

Umbrales del semáforo:
- `score >= 4`: Nivel `rojo` (Alto riesgo obstétrico)
- `score >= 2`: Nivel `amarillo` (Riesgo obstétrico moderado)
- `score < 2`: Nivel `verde` (Bajo riesgo / control habitual)

#### F. Motor de Agenda y Citas
- Constante MINSA: `MINSA_WEEKS = [12, 18, 23, 27, 31, 34, 37, 39] as const` (cronograma normativo de 8 controles prenatales).
- Franjas de atención: `AGENDA_SLOTS` genera 18 intervalos de 30 minutos entre las 08:00 y las 16:30 (`08:00`, `08:30`, ..., `16:30`).
- Manejo horario: `peruDayKey()` y `peruTime()` aplican `PERU_OFFSET_MS = -5 * 3600000` (UTC-5 fijo, sin DST).
- Detección de colisiones (`takenSlots` en `server/src/handlers.ts`): Realiza un `UNION` SQL entre `appointments` (estados `'programada'`, `'confirmada'`, `'solicitud_reprogramacion'`) y `visits` (estado `'programada'`) para la fecha solicitada, excluyendo opcionalmente la cita en reprogramación.
- Generación de disponibilidad (`freeSlotsFor`): Filtra `AGENDA_SLOTS` contra el `Set` retornado por `takenSlots`.
- Generación automática de controles (`handleCreateUser` en `server/src/handlers.ts`):
  - Al registrar una gestante, si el obstetra tiene `autoControls !== false`, itera `MINSA_WEEKS`.
  - Calcula la fecha exacta: `dateKey = addDaysToKey(fumKey, week * 7)`.
  - Si `dateKey < todayKey`, se descarta por extemporánea.
  - Alterna horarios sugeridos `["09:00", "10:30", "11:30", "15:00"][i % 4]`. Si está ocupado, asigna el primer slot libre disponible del día.
  - Inserta citas con IDs correlativos `${patientId}-c${i + 1}` y motivo `Control prenatal ${i + 1} de 8`.
  - Despacha notificación por WhatsApp y Push a la paciente.

---

### 2. DevOps, Docker y Despliegue

Archivos fuente de referencia:
- `C:\Proyectos\rork-vit-matern-app-sync\expo\Dockerfile.web`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\nginx.conf`
- `C:\Proyectos\rork-vit-matern-app-sync\server\Dockerfile`
- `C:\Proyectos\rork-vit-matern-app-sync\server\docker-compose.yml`
- `C:\Proyectos\rork-vit-matern-app-sync\docker-compose.prod.yml`
- `C:\Proyectos\rork-vit-matern-app-sync\deploy.sh`
- `C:\Proyectos\rork-vit-matern-app-sync\.env.prod.example`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\eas.json`
- `C:\Proyectos\rork-vit-matern-app-sync\rork.json`

#### A. Dockerfile.web y expo/nginx.conf
- `expo/Dockerfile.web`:
  - Multi-stage build para export estático de Expo Router y servidor web Nginx.
  - Etapa 1 (`build`): Base `node:20-bookworm-slim`, instala `bun@1`, ejecuta `bun install` usando `package.json` y `bun.lock`.
  - Argumento `EXPO_PUBLIC_API_URL` inyectable (por defecto vacío para consumir en relativo `/api`).
  - Ejecuta `rm -f .env && ./node_modules/.bin/expo export --platform web` aislando variables locales/Rork y optimizando memoria con `NODE_OPTIONS=--max-old-space-size=2048`.
  - Etapa 2 (`final`): Base `nginx:1.27-alpine`, copia `/app/dist` a `/usr/share/nginx/html` y `nginx.conf` a `/etc/nginx/conf.d/default.conf`. Expone puerto 80.
- `expo/nginx.conf`:
  - Enrutamiento SPA y Reverse Proxy unificado (mismo origen, previene CORS).
  - Proxy hacia backend: upstream dinámico `set $api_upstream http://api:8080` usando resolver Docker `resolver 127.0.0.11 valid=10s ipv6=off`.
  - Proxies a API: `/api/`, `/ping` y `/health` redirigidos a `$api_upstream` preservando encabezados `Host`, `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto` y `proxy_read_timeout 75s`.
  - `client_max_body_size 25m` para soportar imágenes de perfil codificadas en base64.
  - Caché inmutable: Rutas `/_expo/` y `/assets/` con `Cache-Control: "public, max-age=31536000, immutable"`.
  - Rutas de aplicación: Fallback SPA con `try_files $uri /index.html` y `Cache-Control: "no-cache"`.
  - Compresión `gzip` activada para CSS, JS, JSON, SVG y texto.

#### B. server/Dockerfile y server/docker-compose.yml (Autoalojado local/monolítico)
- `server/Dockerfile`:
  - Imagen base `oven/bun:1`.
  - Etapa `deps`: `bun install --production`.
  - Etapa runtime: Copia `node_modules`, `tsconfig.json` y `src/`.
  - Seguridad: Ejecuta bajo el usuario sin privilegios `bun` (`USER bun`), expone el puerto 8080 y arranca con `bun src/index.ts`.
- `server/docker-compose.yml`:
  - Stack unificado de 3 servicios bajo la red interna `vitmaterna`:
    1. `db`: `postgres:17-alpine`, persistencia en volumen `pgdata`, healthcheck con `pg_isready -U ${POSTGRES_USER} -d ${POSTGRES_DB}` (intervalo 5s, 12 reintentos).
    2. `api`: Construye `server/Dockerfile`, depende de `db` con `condition: service_healthy`. Variables `DATABASE_URL`, `PORT=8080`, `SEED_MODE` (`demo` o `produccion`) y credenciales administrativas. Sin puertos expuestos al exterior.
    3. `web`: Construye `expo/Dockerfile.web`, mapea puerto `${WEB_PORT:-8080}:80`, depende de `api`. Actúa como punto único de entrada HTTP para la aplicación web y la API.

#### C. docker-compose.prod.yml, deploy.sh y .env.prod (Producción con Traefik)
- `docker-compose.prod.yml`:
  - Integración con arquitectura VPS bajo proxy inverso Traefik.
  - Redes: `internal` (bridge privada para comunicación `db` <-> `api` <-> `web`) y `proxy` (`external: true, name: sivac_net` para Traefik).
  - `db` (`vitmaterna-db`): Solo en red `internal`. Sin puertos públicos. Healthcheck con arranque diferido (`start_period: 15s`). Rotación de logs a 10m/3 archivos.
  - `api` (`vitmaterna-api`): Redes `internal` y `proxy`. Healthcheck con script bun que consulta `http://localhost:8080/health`. Traefik labels:
    - Enruta `/api`, `/health`, `/ping` con `Host(${APP_DOMAIN})` y prioridad 100 (`priority=100`).
    - Redirección automática HTTP a HTTPS (`entrypoints=web` -> `entrypoints=websecure`).
    - Certificados SSL automáticos vía Let's Encrypt (`certresolver=${TRAEFIK_CERTRESOLVER}`).
  - `web` (`vitmaterna-web`): Redes `internal` y `proxy`. Traefik labels con prioridad base 10 (`priority=10`) para atrapar todo el tráfico restante hacia la SPA.
- `deploy.sh`:
  - Script POSIX Bash ejecutable con `set -e`.
  - Paso 1: Verifica existencia de `.env.prod`; si falta, copia `.env.prod.example` e instruye configuración antes de continuar.
  - Paso 2: Comprueba existencia de la red Docker externa `sivac_net`; si no existe, la crea con `docker network create sivac_net`.
  - Paso 3: Despliega con `docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build --remove-orphans`.
  - Paso 4: Muestra el estado operativo de los contenedores (`docker compose ps`).
- `.env.prod`:
  - Configura `APP_DOMAIN=vitmaterna.qware.me`, `TRAEFIK_CERTRESOLVER=letsencrypt`.
  - Credenciales PostgreSQL 17 (`POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`).
  - Flag de siembra inicial: `SEED_MODE=produccion` (evita cuentas mock y asegura base de datos limpia) o `demo`.
  - Cuenta de arranque: `ADMIN_DNI`, `ADMIN_PASSWORD`, `ADMIN_FIRST_NAME`, `ADMIN_LAST_NAME`.

#### D. Expo Application Services (eas.json) y rork.json
- `expo/eas.json`:
  - CLI target: `>= 14.0.0`, control de versión local (`appVersionSource: "local"`).
  - Perfil `development`: `developmentClient: true`, distribución interna para depuración con Metro.
  - Perfil `preview`: Distribución interna, compilación Android tipo APK autónomo (`"buildType": "apk"`), inyección estática de `EXPO_PUBLIC_API_URL: "https://vitmaterna.qware.me"`.
  - Perfil `production`: Compilación Android tipo APK autónomo (`"buildType": "apk"`), inyección de variable `EXPO_PUBLIC_API_URL: "https://vitmaterna.qware.me"`.
- `rork.json`:
  - Esquema `https://rork.com/schema/rork.json` configurando la arquitectura dual del monorepo:
    1. Aplicación cliente móvil/web: Nombre `VitMaterna`, ruta `expo`, framework `react-native`.
    2. Backend serverless de funciones: Nombre `Functions`, ruta `functions`, framework `cloudflare` (Cloudflare Workers + Durable Objects `VitmaternaStore` para entornos cloud/edge).

---

## 10. ESTRATEGIA OFFLINE-FIRST Y RECONCILIACIÓN

### 9.1 Ciclo de Vida de una Acción
```
[ Usuario interactúa ]
        │
        ▼
[ Crear ClientAction ] ──► id: "a-" + UUID v4, atISO: UTC Now
        │
        ├───────────────────────────────────────────────────────┐
        ▼                                                       ▼
[ Persistir en Outbox ]                                 [ Reductor Optimista ]
AsyncStorage: "vm_outbox_v3_{dni}"                      applyOutbox(snapshot, outbox)
        │                                                       │
        ▼                                                       ▼
[ Disparar invalidación ]                               [ Actualizar UI ]
queryClient.invalidateQueries(["sync"])                 Render sin latencia
        │
        ▼ (Red disponible)
[ POST /api/sync ]
Payload: { actions: [...], presence: { convId, typing } }
        │
        ▼
[ Servidor procesa en Transacción SQL ]
        │
        ├─► SELECT 1 FROM applied_actions WHERE id = $1
        │   └─ Si ya existe: ignorar (idempotencia)
        ├─► Aplicar cambios en tablas relacionales
        ├─► INSERT INTO applied_actions (id) VALUES ($1)
        └─► Generar nuevo Snapshot canónico
        │
        ▼
[ Respuesta 200 OK ]
Payload: { ok: true, snapshot: {...}, results: [{ id, ok, error }] }
        │
        ▼
[ Reconciliación en Cliente ]
        ├─► Remover de Outbox las acciones con id presente en results
        ├─► Guardar nuevo Snapshot en AsyncStorage: "vm_snap_v3_{dni}"
        └─► Reemplazar estado en memoria y notificar deltas acústicos
```

---

---

## 11. DEVOPS, CONTENEDORES Y DESPLIEGUE

### 10.1 Arquitectura de Contenedores (`server/docker-compose.yml`)
El entorno autoalojado utiliza Docker Compose con 3 servicios acoplados en una red interna privada:
1. **`db`**: Imagen `postgres:17-alpine`, almacenamiento en volumen con nombre `pgdata` montado en `/var/lib/postgresql/data`, comprobación de salud periódica (`pg_isready`).
2. **`api`**: Imagen construida con `server/Dockerfile` sobre runtime Bun Alpine. Depende del estado saludable de `db`.
3. **`web`**: Servidor Nginx Alpine construido mediante compilación multi-stage (`expo/Dockerfile.web`) que compila la exportación estática de Expo y expone el puerto público único (por defecto `8080`).

### 10.2 Configuración del Proxy Inverso Nginx (`expo/nginx.conf`)
Nginx resuelve los problemas de CORS sirviendo en un único origen:
- `/` -> Archivos estáticos de la aplicación web SPA (`try_files $uri $uri/ /index.html;`).
- `/api/` -> Proxy reverso hacia `http://api:3000/api/` con reenvío de encabezados `Host`, `X-Real-IP`, `X-Forwarded-For` y `X-Forwarded-Proto`.
- `/ping` y `/health` -> Derivados directamente hacia la API backend.

### 10.3 Configuración de Entorno (`server/.env`)
Variables requeridas:
```bash
POSTGRES_PASSWORD=ClaveRobustaYUnica2026!
POSTGRES_DB=vitmaterna
POSTGRES_USER=vitmaterna
WEB_PORT=8080
SEED_MODE=demo  # O 'produccion' para arranque limpio
ADMIN_DNI=22222222
ADMIN_PASSWORD=ClaveAdminSegura123!
ADMIN_FIRST_NAME=Patricia
ADMIN_LAST_NAME=Salas
```

---

---

## 12. GUÍA MAESTRA: CÓMO USAR ESTE PROYECTO COMO PLANTILLA PARA NUEVOS SISTEMAS

Para reutilizar esta arquitectura como plantilla base para un nuevo desarrollo, seguir estos pasos:

### Paso 1: Clonación y Limpieza del Proyecto
1. Clonar el repositorio y renombrar los directorios de trabajo:
   ```bash
   git clone <repo-url> mi-nuevo-proyecto
   cd mi-nuevo-proyecto
   ```
2. Actualizar nombres en `expo/package.json`, `server/package.json` y `rork.json`.

### Paso 2: Redefinición del Dominio y Tipos
1. Modificar `expo/types/index.ts` y `server/src/types.ts` para reflejar las nuevas entidades del negocio.
2. Adaptar la definición del objeto `Snapshot`:
   ```typescript
   export interface Snapshot {
     config: SystemConfig;
     todayKey: string;
     me: User;
     entidadA: EntidadA[];
     entidadB: EntidadB[];
     // ...
   }
   ```

### Paso 3: Adaptación del Esquema de Base de Datos
1. Editar `server/src/schema.ts` y definir la migración inicial ajustada a las nuevas entidades.
2. Mantener obligatoriamente las tablas estructurales:
   - `app_config`: Control de mantenimiento y entorno.
   - `users` y `sessions`: Autenticación y RBAC.
   - `applied_actions`: Idempotencia de la sincronización offline.
   - `push_tokens`: Notificaciones móviles.

### Paso 4: Configuración de Acciones de la Cola Outbox
1. Definir los nuevos tipos de acción en `ClientAction`.
2. Actualizar el reductor optimista en `expo/lib/outbox.ts` para proyectar los cambios en el cliente.
3. Implementar la ejecución SQL de cada acción en `server/src/actions.ts` garantizando transaccionalidad con `PoolClient`.

### Paso 5: Personalización del Sistema de Diseño
1. En `expo/constants/theme.ts`, configurar los colores primarios y secundarios de los nuevos roles en `roleAccent`.
2. Conservar los tokens de accesibilidad (espaciado de 8pt, radios y altura mínima de 44pt).

### Paso 6: Despliegue del Entorno
1. Levantar la infraestructura local o en VPS:
   ```bash
   cd server
   cp .env.example .env
   docker compose up -d --build
   ```
2. Verificar el funcionamiento del sistema:
   ```bash
   curl http://localhost:8080/health
   ```
3. Compilar la aplicación móvil conectándola a la URL del nuevo servidor configurando `EXPO_PUBLIC_API_URL` en `expo/.env`.

---

## ARCHIVOS RELEVANTES DEL SISTEMA ANALIZADO

- `C:\Proyectos\rork-vit-matern-app-sync\README.md`
- `C:\Proyectos\rork-vit-matern-app-sync\server\README.md`
- `C:\Proyectos\rork-vit-matern-app-sync\server\docker-compose.yml`
- `C:\Proyectos\rork-vit-matern-app-sync\server\src\schema.ts`
- `C:\Proyectos\rork-vit-matern-app-sync\server\src\actions.ts`
- `C:\Proyectos\rork-vit-matern-app-sync\server\src\clinical.ts`
- `C:\Proyectos\rork-vit-matern-app-sync\server\src\handlers.ts`
- `C:\Proyectos\rork-vit-matern-app-sync\server\src\presence.ts`
- `C:\Proyectos\rork-vit-matern-app-sync\server\src\scheduler.ts`
- `C:\Proyectos\rork-vit-matern-app-sync\server\src\whatsapp\dispatcher.ts`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\providers\AppProvider.tsx`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\lib\outbox.ts`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\lib\optimistic.ts`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\lib\sounds.ts`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\constants\theme.ts`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\Dockerfile.web`
- `C:\Proyectos\rork-vit-matern-app-sync\expo\nginx.conf`
- `C:\Proyectos\rork-vit-matern-app-sync\functions\clinical.ts`
- `C:\Proyectos\rork-vit-matern-app-sync\functions\store.ts`
