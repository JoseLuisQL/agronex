# PRD — AGRONEX

## Plataforma de gestión agronómica y trazabilidad digital del palto Hass

| Campo | Valor |
|---|---|
| Documento | Product Requirements Document y contrato de implementación |
| Versión | 1.0 |
| Estado | Propuesta implementable, pendiente de validación de las decisiones indicadas |
| Producto | AGRONEX |
| Contexto | Investigación 2026, Andarapa, Andahuaylas, Apurímac, Perú |
| Plataformas | Aplicación Android APK y aplicación web responsive |
| Usuarios iniciales | 14 productores de la muestra experimental |
| Población de referencia | 60 productores, según la documentación fuente |
| Idioma de interfaz | Español |
| Zona horaria de negocio | America/Lima |
| Fuente | Especificación técnica de AGRONEX proporcionada por el responsable del proyecto |
| Destinatarios | Responsable del producto, desarrolladores y agente Claude Code |

---

## 0. Instrucciones de interpretación

### 0.1. Propósito de este documento

Este PRD define qué debe construir el equipo y cómo se comprobará que el sistema funciona.

El resultado esperado es un sistema integrado y ejecutable, no solamente:

- Un prototipo visual.
- Pantallas con datos simulados.
- Un backend sin interfaz.
- Un esquema de base de datos sin flujos funcionales.
- Un exportador con datos inventados.
- Una aplicación que dependa de conexión permanente para registrar labores.

### 0.2. Procedencia de los requisitos

Se distinguen tres categorías:

1. **Requisito original:** procede de la documentación técnica suministrada.
2. **Decisión propuesta:** resuelve una contradicción o completa un comportamiento no definido.
3. **Validación externa:** requiere confirmación del investigador, una prueba de campo o una decisión operativa.

Las decisiones propuestas de este documento son los valores predeterminados para desarrollar y probar el sistema. Deben registrarse en `docs/decisions.md`.

No deben presentarse como decisiones previamente aprobadas por el usuario.

### 0.3. Prioridad

- **P0:** indispensable para integridad, seguridad o funcionamiento principal.
- **P1:** necesario para completar la versión 1.
- **P2:** mejora posterior; no bloquea la versión 1.

La versión 1 completa incluye todos los requisitos P0 y P1.

### 0.4. Regla para el agente de desarrollo

Cuando exista una duda:

1. Consultar este PRD.
2. Revisar las decisiones propuestas.
3. Aplicar la alternativa de menor complejidad que conserve seguridad e integridad.
4. Documentar la decisión.
5. Consultar al responsable si afecta metodología científica, publicación de datos personales, eliminación irreversible, costos externos o compatibilidad comprometida.

No omitir silenciosamente requisitos difíciles.

---

## 1. Resumen del producto

AGRONEX digitaliza el cuaderno de campo de los productores de palto Hass de Andarapa y permite consultar la trazabilidad de cada lote mediante un código QR permanente.

El productor registra labores y fotografías desde Android, incluso sin internet. Cuando existe conexión, la aplicación sincroniza los registros con una API REST y PostgreSQL.

El comprador consulta una página pública al escanear el QR, sin registrarse ni instalar una aplicación.

El administrador gestiona productores, parcelas, lotes, actividades, evaluaciones de investigación y exportaciones.

### 1.1. Problemas que resuelve

- Pérdida o dispersión de anotaciones agrícolas.
- Registros técnicos incompletos o inconsistentes.
- Dificultad para consultar el historial de un lote.
- Dependencia de cuadernos físicos.
- Falta de conectividad en campo.
- Trabajo manual para preparar datos de investigación.
- Dificultad para compartir información de origen con compradores.

### 1.2. Propuesta de valor

> Registrar una labor una sola vez, conservarla aun sin conexión y reutilizarla para gestión agrícola, trazabilidad pública y análisis de investigación.

### 1.3. Límites de lo que demuestra el sistema

AGRONEX conserva y presenta información registrada por sus usuarios.

Por sí mismo no demuestra:

- Certificación BPA.
- Certificación orgánica.
- Ausencia de residuos.
- Autenticidad material de una fotografía.
- Cumplimiento de requisitos de exportación.
- Mejora estadísticamente significativa de la gestión agrícola.
- Identidad de una fruta individual o de una jaba específica.

Estas conclusiones requieren evidencia o evaluación externa.

---

## 2. Objetivos y criterios de éxito

### 2.1. Objetivos del producto

1. Digitalizar el registro de labores agrícolas.
2. Mantener la relación productor → parcela → lote → actividades.
3. Permitir captura offline y sincronización sin duplicaciones.
4. Asignar un QR permanente a cada lote.
5. Publicar una ficha de trazabilidad con información autorizada.
6. Exportar datos operativos y evaluaciones pretest/postest.
7. Proporcionar evidencia verificable del funcionamiento del software.

### 2.2. Criterios de éxito técnicos

| Objetivo | Criterio |
|---|---|
| Integridad offline | Las pruebas de interrupción y reintento no pierden registros confirmados localmente |
| Idempotencia | Reenviar la misma operación no crea una segunda actividad |
| Aislamiento | Un productor no puede leer ni modificar recursos privados de otro |
| Permanencia QR | Nuevas actividades no modifican el token ni la URL asignada al lote |
| Exportación | Los archivos reflejan los registros almacenados y sus filtros |
| Investigación | Ninguna respuesta pretest/postest se genera a partir de suposiciones |
| Privacidad | La API pública no expone campos privados |
| Construcción | Existen builds reproducibles de web, API y Android |
| Recuperación | Se demuestra una restauración de base de datos y evidencias |

### 2.3. Indicadores de campo

- Productores participantes capacitados.
- Productores que registraron al menos una actividad en el periodo evaluado.
- Número de actividades por productor, lote y tipo.
- Porcentaje de registros con fotografía.
- Cantidad de operaciones pendientes de sincronizar.
- Tiempo necesario para registrar una labor.
- Resultado de usabilidad SUS, si el investigador aplica dicho instrumento.

La meta SUS ≥ 70 procede del documento original. Su cumplimiento depende de una evaluación real; no se considera satisfecho mediante pruebas automatizadas.

---

## 3. Decisiones propuestas que resuelven la documentación original

| ID | Tema | Decisión para esta versión |
|---|---|---|
| D-01 | Backend alternativo | Implementar Node.js + Express + TypeScript. No mantener un segundo backend FastAPI |
| D-02 | Creación de parcelas | Solo ADMIN crea y modifica parcelas. PRODUCTOR consulta sus parcelas y puede crear lotes dentro de ellas |
| D-03 | Eliminación contradictoria | Sustituir eliminación en cascada por restricciones. Usar archivado y anulación auditada |
| D-04 | Seis o siete labores | Implementar los siete tipos del DDL; aplicación de insumos será el requisito adicional RF-3.07 |
| D-05 | Cultivo como entidad | En V1, especie, variedad y portainjerto son atributos del lote; no se crea un módulo independiente de cultivos |
| D-06 | Identificadores | Usar UUID para entidades. Mantener un código humano secuencial separado para el lote |
| D-07 | Sesiones | Access token corto y refresh token rotativo de hasta 30 días, en lugar de un JWT de acceso de 30 días |
| D-08 | Almacenamiento de tokens | SecureStore en Android para refresh token; cookie HttpOnly en web. No usar AsyncStorage/localStorage para credenciales |
| D-09 | Datos de tesis | Añadir captura de instrumentos, participantes, fases, respuestas y diccionario de codificación |
| D-10 | BPA | Mostrar “Trazabilidad registrada”. No generar automáticamente un sello de certificación |
| D-11 | Evidencias | Fotografías opcionales para no impedir documentar una labor real. En fertilización y sanidad se recomienda adjuntarlas y se muestra su ausencia |
| D-12 | Offline de datos maestros | Altas y cambios de productores, parcelas y lotes requieren internet en V1 |
| D-13 | Offline de actividades | Captura y consulta descargada en Android; captura offline web mediante IndexedDB después de preparar la aplicación |
| D-14 | Cambios a actividades sincronizadas | Corrección online con control de versión y auditoría. No hay edición concurrente offline en V1 |
| D-15 | Almacenamiento de imágenes | Archivos privados en volumen persistente del servidor, servidos mediante endpoints autorizados |
| D-16 | Alcance QR | Un QR identifica al lote agronómico a lo largo del tiempo, no a una cosecha o embarque individual |
| D-17 | Capacidad | Los 14 productores son la muestra inicial, no un límite fijo del software |
| D-18 | Dominio público | Configurable. No asumir que el dominio mencionado en el documento está adquirido o disponible |
| D-19 | Publicación | Los lotes nacen privados. La publicación requiere una acción explícita y las autorizaciones registradas |
| D-20 | Versiones del stack | Seleccionar versiones compatibles y fijarlas en lockfile; no asumir que cualquier Expo SDK admite Android 8 |

Estas decisiones pueden modificarse antes de implementar, pero cualquier modificación debe mantener coherentes permisos, API, base de datos, interfaz y pruebas.

---

## 4. Alcance de la versión 1

### 4.1. Incluido

- Login mediante DNI y contraseña.
- Roles ADMIN y PRODUCTOR.
- Sesiones renovables, cierre de sesión y cambio de contraseña.
- Gestión del padrón.
- Gestión de parcelas.
- Gestión de lotes.
- Cálculo de densidad.
- Siete formularios de labores.
- Fotografías desde cámara y galería.
- Historial y correcciones auditadas.
- Captura offline.
- Cola persistente de sincronización.
- Sincronización de registros y fotografías.
- QR permanente por lote.
- Etiquetas PNG y visualización vectorial.
- Escáner QR.
- Portal público responsive.
- Publicación controlada de datos y fotografías.
- Reportes operativos.
- Exportación XLSX y CSV.
- Instrumentos de investigación.
- Registro pretest/postest.
- CSV para SPSS, diccionario de variables y archivo de sintaxis de importación.
- Auditoría.
- Backups y procedimiento de restauración.
- Pruebas automatizadas.
- Despliegue documentado.
- APK Android instalable.

### 4.2. Fuera de alcance

- Aplicación iOS.
- Marketplace.
- Pagos.
- Facturación.
- Inventario comercial de insumos.
- Contabilidad.
- Sensores IoT.
- Recomendaciones agronómicas automáticas.
- Diagnóstico de enfermedades mediante IA.
- Certificación BPA automática.
- Integraciones oficiales de validación de DNI.
- Integración directa con entidades certificadoras.
- QR individual por fruta, caja o embarque.
- Trazabilidad logística completa de mezclas en centros de acopio.
- Pruebas estadísticas de hipótesis ejecutadas automáticamente.
- Exportación nativa `.sav`.
- Roles adicionales con permisos configurables.
- Edición colaborativa offline.
- Creación offline de productores, parcelas o lotes.
- Distribución en Google Play como requisito de aceptación.

---

## 5. Usuarios y permisos

### 5.1. ADMIN

Representa al administrador, asesor o investigador en V1.

Puede:

- Gestionar productores.
- Crear credenciales y restablecerlas.
- Gestionar parcelas y lotes.
- Registrar y corregir labores.
- Anular registros con motivo.
- Gestionar publicación pública.
- Revisar fotografías para publicación.
- Registrar evaluaciones de investigación.
- Exportar información.
- Consultar auditoría.

La separación entre administrador, asesor e investigador queda fuera de V1.

### 5.2. PRODUCTOR

Puede:

- Iniciar sesión.
- Consultar su información.
- Consultar sus parcelas.
- Crear lotes en sus parcelas mientras estén activas.
- Modificar datos permitidos de sus lotes.
- Registrar actividades de sus lotes.
- Corregir actividades de sus lotes con trazabilidad de cambios.
- Adjuntar evidencias.
- Consultar historial.
- Descargar etiquetas QR.
- Consultar el estado de sincronización.

No puede modificar la titularidad de una parcela ni el identificador de un lote.

### 5.3. PÚBLICO

No es un registro de usuario.

Puede consultar una ficha de trazabilidad mediante un token válido y publicado.

### 5.4. Matriz de permisos

| Operación | ADMIN | PRODUCTOR | PÚBLICO |
|---|---:|---:|---:|
| Login | Sí | Sí | No aplica |
| Crear productor | Sí | No | No |
| Consultar padrón completo | Sí | No | No |
| Consultar perfil propio | Sí | Sí | No |
| Crear/modificar parcela | Sí | No | No |
| Consultar parcela | Todas | Propias | No |
| Crear lote | Sí | En parcela propia | No |
| Modificar lote | Todos | Propios, campos permitidos | No |
| Archivar productor/parcela/lote | Sí | No | No |
| Registrar labor | Todos | Lotes propios activos | No |
| Corregir labor | Todas | De lotes propios | No |
| Anular labor | Sí, con motivo | No | No |
| Descargar etiqueta | Todos | Propios | No |
| Autorizar publicación | Sí | No | No |
| Consultar trazabilidad publicada | Sí | Sí | Sí |
| Registrar evaluaciones | Sí | No | No |
| Exportar datasets | Sí | No | No |
| Consultar auditoría | Sí | No | No |

### 5.5. Autorización por propiedad

La API debe comprobar:

`actividad → lote → parcela → productor → usuario autenticado`

No basta con validar el rol.

La misma regla aplica a:

- Fotografías.
- Descargas.
- Sincronización.
- Detalles.
- Correcciones.
- Consultas paginadas.

Para un recurso privado ajeno, responder sin revelar su contenido ni confirmar información innecesaria sobre su existencia.

---

## 6. Modelo de dominio

### 6.1. Jerarquía

```text
Usuario PRODUCTOR
└── Perfil de productor
    └── Parcela
        └── Lote agronómico
            ├── Información del cultivo
            ├── Token QR y URL permanentes
            ├── Actividades
            │   └── Evidencias
            └── Configuración de publicación

Estudio
└── Participante
    ├── Evaluación pretest
    └── Evaluación postest
```

### 6.2. Definiciones

- **Productor:** persona responsable de una o más parcelas.
- **Parcela:** predio con nombre, sector y superficie total.
- **Lote:** subdivisión agronómica identificable y unidad principal de trazabilidad.
- **Actividad:** evento ejecutado en una fecha y asociado a un lote.
- **Evidencia:** fotografía vinculada a una actividad.
- **QR:** representación de una URL pública permanente del lote.
- **Evaluación:** aplicación de un instrumento a un participante en una fase del estudio.
- **Anulación:** declaración auditada de que un registro no debe computarse como válido; no equivale a borrarlo.

### 6.3. Reglas sobre campañas y cosechas

El QR permanece entre campañas.

Los reportes permiten seleccionar rangos de fechas para separar periodos agrícolas.

Una etiqueta del lote no identifica por sí sola qué cosecha concreta contiene una jaba. La interfaz y las etiquetas no deben afirmar esa precisión.

En V1 no se implementa un sistema de inventario ni de balance logístico de embarques.

---

## 7. Arquitectura y stack propuesto

### 7.1. Arquitectura

Monolito modular con tres capas:

1. Cliente web y Android.
2. API REST.
3. Persistencia en PostgreSQL y almacenamiento privado de imágenes.

No usar microservicios para esta versión.

### 7.2. Stack

| Componente | Tecnología propuesta |
|---|---|
| Lenguaje | TypeScript |
| Aplicación | React Native + Expo |
| Web | React Native Web |
| Navegación | React Navigation compatible con el SDK seleccionado |
| API | Node.js + Express |
| Base de datos | PostgreSQL 15 o superior compatible |
| ORM y migraciones | Prisma, con migraciones SQL complementarias cuando sean necesarias |
| Contratos y validación | Zod |
| Formularios | React Hook Form |
| Estado remoto | TanStack Query |
| Estado local de UI | Estado React; incorporar otra librería solo si existe necesidad concreta |
| Persistencia Android | expo-sqlite |
| Persistencia web | IndexedDB mediante Dexie |
| Secretos Android | expo-secure-store |
| Conectividad | NetInfo y verificación de disponibilidad real de la API |
| Cámara | expo-camera |
| Fotografías | expo-image-picker y herramientas compatibles de procesamiento |
| QR | qrcode y react-native-qrcode-svg |
| XLSX | ExcelJS |
| Pruebas API | Vitest + Supertest |
| Pruebas UI | React Native Testing Library |
| Pruebas web E2E | Playwright |
| Pruebas Android E2E | Maestro |
| Monorepo | pnpm workspaces |
| Infraestructura | Docker Compose + proxy HTTPS |
| Documentación API | OpenAPI |

Las librerías son decisiones propuestas, no una obligación de utilizar versiones antiguas.

### 7.3. Compatibilidad de versiones

Antes de implementar funcionalidades:

1. Seleccionar versiones mutuamente compatibles.
2. Validar build Android y web.
3. Verificar SQLite, cámara, SecureStore y generación de QR.
4. Verificar el Android mínimo real del build.
5. Fijar versiones en lockfile.
6. Registrar versiones y resultados en `docs/compatibility.md`.

Android 8.0 es el objetivo del documento fuente.

Si el stack elegido no lo soporta, no elevar silenciosamente el mínimo: documentar el bloqueo y solicitar decisión sobre el parque real de dispositivos o la alternativa técnica.

Expo Go no sustituye la validación del APK.

### 7.4. Estructura del repositorio

```text
agronex/
├── apps/
│   ├── client/
│   └── api/
├── packages/
│   ├── contracts/
│   └── config/
├── infra/
│   ├── docker/
│   └── proxy/
├── scripts/
├── docs/
│   ├── PRD_AGRONEX.md
│   ├── architecture.md
│   ├── decisions.md
│   ├── compatibility.md
│   ├── openapi.yaml
│   ├── data-dictionary.md
│   ├── deployment.md
│   ├── backup-restore.md
│   ├── test-evidence.md
│   ├── traceability-matrix.md
│   └── implementation-status.md
├── compose.yaml
├── .env.example
├── pnpm-workspace.yaml
└── README.md
```

### 7.5. Capas del backend

```text
Rutas y middleware
→ Controladores
→ Servicios de aplicación
→ Reglas de dominio
→ Repositorios
→ PostgreSQL / almacenamiento de archivos
```

Las reglas de permisos, integridad y validación no deben depender de la interfaz.

---

## 8. Experiencia de usuario y navegación

### 8.1. Principios

- Español claro.
- Botones con área táctil mínima de 48 × 48 dp.
- Texto base recomendado de 16 o más.
- Iconos acompañados de texto.
- Contraste suficiente.
- Formularios por pasos cuando corresponda.
- Teclado numérico para DNI, dosis, kilos y cantidades.
- Diferenciar guardado local de guardado en servidor.
- Evitar tecnicismos en mensajes dirigidos al agricultor.
- No depender únicamente del color.
- Confirmar operaciones destructivas o anulaciones.
- Conservar el formulario ante errores recuperables.

### 8.2. Estados obligatorios de pantalla

Toda pantalla que consulte datos debe contemplar:

- Cargando.
- Sin registros.
- Datos disponibles.
- Error recuperable.
- Sin conexión.
- Sesión vencida cuando corresponda.
- Acceso denegado cuando corresponda.

### 8.3. Navegación del productor

Pestañas principales:

1. **Mis lotes**
   - Parcelas.
   - Listado de lotes.
   - Detalle del lote.
   - Historial.
   - Resumen de cosecha.

2. **Registrar**
   - Selección de lote.
   - Selección de labor.
   - Formulario.
   - Evidencias.
   - Confirmación.

3. **Mis QR**
   - Listado de etiquetas.
   - Visualización.
   - Descargar.
   - Compartir.
   - Escanear.

4. **Más**
   - Perfil.
   - Sincronización.
   - Cambiar contraseña.
   - Ayuda.
   - Cerrar sesión.

### 8.4. Navegación del administrador

- Dashboard.
- Productores.
- Parcelas.
- Lotes.
- Actividades.
- Revisión de evidencias públicas.
- Investigación.
- Reportes.
- Auditoría.
- Configuración.

En escritorio se utilizará navegación lateral. En pantallas pequeñas, menú adaptable.

### 8.5. Rutas web mínimas

| Ruta | Pantalla |
|---|---|
| `/login` | Acceso |
| `/app/lots` | Lotes del productor |
| `/app/lots/:id` | Detalle e historial |
| `/app/activities/new` | Registro de labor |
| `/app/activities/:id` | Detalle de labor |
| `/app/qr` | Códigos QR |
| `/app/sync` | Estado de sincronización |
| `/app/profile` | Perfil |
| `/admin` | Dashboard |
| `/admin/producers` | Padrón |
| `/admin/parcels` | Parcelas |
| `/admin/lots` | Lotes |
| `/admin/activities` | Consolidado |
| `/admin/research` | Evaluaciones |
| `/admin/reports` | Reportes |
| `/admin/audit` | Auditoría |
| `/trace/:token` | Portal público |

La navegación directa y la recarga del navegador deben funcionar.

El portal público no debe redirigir al login.

---

## 9. Módulo 1 — Autenticación y seguridad

### RF-1.01 — Login con DNI

**Prioridad:** P0.

Entrada:

- DNI como cadena de ocho dígitos.
- Contraseña.

Comportamiento:

- Validar formato.
- Comprobar usuario activo.
- Comparar hash de contraseña.
- Crear sesión.
- Devolver perfil y permisos.
- Enviar al inicio correspondiente al rol.

Criterios:

- Conservar ceros iniciales del DNI.
- Credenciales incorrectas producen un mensaje genérico.
- Aplicar limitación de intentos.
- No registrar contraseñas ni tokens en logs.
- No existe autorregistro público.

### RF-1.02 — Autorización

**Prioridad:** P0.

Cada endpoint privado debe validar:

- Sesión.
- Usuario activo.
- Rol.
- Propiedad del recurso.
- Estado del recurso.
- Campos que el usuario tiene permitido modificar.

No aceptar `role`, `created_by`, `producer_id` o estados de aprobación arbitrarios desde formularios del productor.

### RF-1.03 — Persistencia y cierre de sesión

**Prioridad:** P0.

Decisión propuesta:

- Access token con duración predeterminada de 15 minutos.
- Refresh token con duración máxima de 30 días.
- Rotación del refresh token.
- Revocación de la sesión al cerrar sesión.
- Revocación de sesiones al restablecer contraseña o desactivar usuario.
- Identificador de sesión incluido en el access token y comprobado por la API.

Android:

- Refresh token en SecureStore.
- Access token preferentemente en memoria.

Web:

- Refresh token en cookie HttpOnly, Secure en producción y SameSite.
- Access token en memoria.
- Protección CSRF y validación de origen para operaciones que utilicen cookies.

Los secretos nunca se guardan en AsyncStorage o localStorage.

### RF-1.04 — Gestión de contraseña

**Extensión propuesta. Prioridad:** P0.

- ADMIN crea una contraseña temporal.
- El usuario debe cambiarla en el primer ingreso.
- El restablecimiento es manual y auditado.
- No utilizar el DNI como contraseña predeterminada.
- No enviar credenciales por un mecanismo no implementado.
- Contraseña mínima propuesta: 10 caracteres.
- No truncar silenciosamente contraseñas que superen el límite de entrada del algoritmo.
- Para bcrypt, controlar el límite de bytes y usar costo mínimo 10; valor inicial propuesto 12, sujeto a medición.

---

## 10. Módulo 2 — Productores, parcelas y lotes

### RF-2.01 — Padrón de productores

**Prioridad:** P0.

Campos:

- DNI.
- Nombres.
- Apellidos.
- Teléfono opcional.
- Sector de Andarapa.
- Estado.
- Nombre público opcional.
- Autorizaciones de publicación.

Funciones:

- Crear.
- Consultar.
- Buscar.
- Editar.
- Desactivar.
- Restablecer credenciales.

No limitar la tabla a 14 productores.

La pertenencia a la muestra se define mediante participantes del estudio, no por el número total de usuarios.

### RF-2.02 — Parcelas

**Prioridad:** P0.

Campos:

- Productor.
- Nombre del predio.
- Sector.
- Área total en hectáreas.
- Estado.

Reglas:

- Solo ADMIN crea o modifica.
- Área mayor que cero.
- Productor activo.
- No transferir titularidad con una edición ordinaria.
- No reducir el área por debajo de la suma de los lotes activos.
- Archivar no elimina su historial.

La especie y variedad se almacenan en el lote para evitar duplicidades contradictorias.

### RF-2.03 — Lotes

**Prioridad:** P0.

Campos:

- Parcela.
- Código autogenerado.
- Especie: Persea americana.
- Variedad: Hass.
- Portainjerto.
- Año de plantación.
- Área del lote.
- Número de árboles.
- Distancia entre filas.
- Distancia entre plantas.
- Estado.
- Token QR.
- URL de trazabilidad.
- Estado de publicación.

Portainjerto:

- Duke 7.
- Topa Topa.
- Otro, con descripción.
- No registrado.

No asignar un portainjerto real por defecto si no fue informado.

Reglas:

- El productor solo crea dentro de una parcela propia activa.
- Código `LOTE-AND-001`, con relleno mínimo de tres cifras.
- El código continúa después de 999 sin truncarse.
- Usar secuencia de base de datos; no `COUNT(*) + 1`.
- No reutilizar códigos.
- Año entre 2000 y el año actual, conforme a la restricción de la fuente.
- Si existen plantaciones anteriores a 2000, validar y modificar esa regla antes de cargar datos reales.
- Área, árboles y distancias mayores que cero.
- La suma de áreas de lotes activos no supera el área de la parcela.
- Crear lote, código y QR dentro de una misma transacción.
- El token y URL quedan inmutables.
- No cambiar el lote a otra parcela desde una edición común.

### RF-2.04 — Densidad

**Prioridad:** P1.

Cálculos:

- Densidad de lote = árboles del lote / área del lote.
- Densidad global de parcela = suma de árboles de lotes activos / área total de parcela.

Presentar claramente qué superficie usa cada cálculo.

Redondear solo para visualización.

La comprobación de superficie debe resistir creaciones concurrentes mediante bloqueo o mecanismo transaccional equivalente.

---

## 11. Módulo 3 — Cuaderno de campo

### 11.1. Campos comunes

Toda actividad contiene:

- UUID generado en el cliente.
- Lote.
- Tipo.
- Fecha de ejecución.
- Responsable.
- Observaciones privadas.
- Detalle técnico validado por tipo.
- Usuario que registra.
- Fecha/hora de captura del dispositivo.
- Fecha/hora de recepción del servidor.
- Versión.
- Estado: vigente o anulada.
- Evidencias asociadas.

El responsable de la labor puede ser distinto del usuario que registra.

### 11.2. Fechas y cantidades

- Fecha de labor: `YYYY-MM-DD`.
- Instantes técnicos: ISO 8601 en UTC.
- Validación de “hoy”: zona America/Lima.
- No admitir fechas futuras.
- Rechazar fechas anteriores al año de plantación registrado.
- No inventar una fecha completa de plantación cuando solo existe el año.
- Admitir coma decimal en la interfaz y normalizar antes de enviar.
- Almacenar valores medibles como números decimales y unidades separadas.

### RF-3.01 — Riego

**Prioridad:** P0.

Campos técnicos:

- Método: goteo, gravedad u otro.
- Descripción si se selecciona otro.
- Horas de riego: mayor que cero.
- Volumen estimado en m³: opcional; si se informa, mayor que cero.

No registrar cero cuando el volumen se desconoce.

### RF-3.02 — Fertilización

**Prioridad:** P0.

Campos:

- Tipo: orgánico o químico.
- Producto.
- Dosis numérica mayor que cero.
- Unidad de dosis.
- Método: suelo, fertirriego, foliar u otro.
- Descripción del método si corresponde.
- Fotografía recomendada.

Unidades propuestas:

- kg/planta.
- g/planta.
- kg/ha.
- L/ha.
- mL/planta.
- g/L.
- mL/L.
- Otra, con denominación explícita.

No convertir dosis a cantidades totales sin datos suficientes.

### RF-3.03 — Poda y labores culturales

**Prioridad:** P0.

Campos:

- Subtipo: poda o deshierbe.
- Si es poda: formación, producción o sanitaria.
- Descripción opcional del trabajo.
- Evidencia opcional.

No obligar a asignar un tipo de poda a un deshierbe.

### RF-3.04 — Control de plagas y enfermedades

**Prioridad:** P0.

Campos:

- Plaga o enfermedad.
- Producto aplicado.
- Ingrediente activo.
- Dosis numérica.
- Unidad.
- Periodo de carencia en días.
- Observaciones.
- Evidencia opcional.

Reglas:

- Producto y dosis obligatorios.
- Dosis mayor que cero.
- Carencia entera mayor o igual que cero, informada por el usuario.
- No inferir carencias a partir del nombre comercial.
- No presentar el registro como recomendación de aplicación.
- El monitoreo sin aplicación puede anotarse en observaciones de V1; no debe falsificarse una aplicación para registrarlo.

Un módulo separado de monitoreo sin tratamiento queda como mejora futura.

### RF-3.05 — Cosecha

**Prioridad:** P0.

Campos:

- Cantidad de cajas/jabas.
- Tipo de envase: caja o jaba.
- Peso neto en kg.
- Observaciones de calidad.
- Evidencia opcional.

Reglas:

- Envases: entero mayor que cero.
- Kilos: decimal mayor que cero.
- No asumir peso fijo por caja.
- Los totales de cosecha excluyen registros anulados.
- Los totales respetan el periodo seleccionado.

### RF-3.06 — Postcosecha y embalaje

**Prioridad:** P1.

Campos:

- Actividad de cosecha de referencia.
- Descripción de selección.
- Peso final en kg.
- Comprador o destino comercial.
- Código de lote de acopio.
- Observaciones.
- Evidencia opcional.

Reglas:

- La cosecha referenciada debe pertenecer al mismo lote.
- Fecha de postcosecha igual o posterior a la cosecha.
- Peso final mayor que cero.
- Registrar al menos comprador o destino.
- Comprador y destino se consideran privados por defecto.
- No sumar peso postcosecha a los kilos cosechados.

Este módulo no implementa inventario ni conciliación completa de entradas/salidas.

### RF-3.07 — Aplicación de otros insumos

**Extensión para conservar el tipo del DDL original. Prioridad:** P1.

Campos:

- Producto.
- Finalidad.
- Dosis numérica.
- Unidad.
- Método de aplicación.
- Observaciones.
- Evidencia opcional.

Evitar duplicar una fertilización o un tratamiento sanitario como otro insumo.

### 11.3. Historial

Permitir:

- Filtrar por tipo.
- Filtrar por fechas.
- Ordenar cronológicamente.
- Consultar detalle.
- Ver evidencias.
- Ver estado local/remoto.
- Identificar actividades corregidas o anuladas.

### 11.4. Correcciones y anulaciones

Después de sincronizar:

- Correcciones solo online.
- Exigir versión actual y motivo.
- Guardar versión anterior en auditoría.
- No sobrescribir una modificación concurrente.
- ADMIN puede anular con motivo.
- No hay borrado físico de actividades desde la aplicación.

Una corrección de cosecha o postcosecha debe revalidar las relaciones afectadas.

Si un registro tiene dependencias incompatibles con la anulación, responder con un conflicto explicativo. No anular en cascada silenciosamente.

---

## 12. Evidencias fotográficas

### RF-7.01 — Captura y persistencia

**Extensión técnica. Prioridad:** P0.

- Cámara o galería.
- Hasta cinco imágenes por actividad.
- Límite propuesto: 5 MB por archivo enviado.
- JPEG, PNG o WebP después de normalización.
- Reducir resolución cuando sea necesario, conservando legibilidad.
- Tamaño objetivo del lado mayor: hasta 1600 píxeles.
- Corregir orientación.
- Eliminar metadatos EXIF, especialmente ubicación.

Android:

- Copiar la fotografía a una ruta persistente privada de la aplicación.
- No depender de una ruta temporal de cámara.

Web:

- Conservar el contenido binario en IndexedDB.
- No guardar únicamente una URL temporal del navegador.

### RF-7.02 — Subida segura

**Prioridad:** P0.

- La API verifica propiedad de la actividad.
- Verifica tamaño, firma real del archivo y decodificación.
- No confiar solo en extensión o MIME declarado.
- Rechazar SVG y archivos ejecutables.
- Asignar nombre interno no controlado por el usuario.
- No permitir rutas arbitrarias.
- No aceptar una URL externa como evidencia verificada.
- Servir archivos privados mediante autorización.
- La repetición de una subida con el mismo `evidence_id` y contenido no duplica el archivo.
- Un mismo identificador con otro contenido produce conflicto.

### 12.1. Consistencia de almacenamiento

Base de datos y archivos no comparten una transacción.

Implementar:

1. Carga temporal.
2. Validación.
3. Registro de metadatos.
4. Movimiento o finalización del archivo.
5. Confirmación.
6. Limpieza de temporales huérfanos mediante tarea programada.

No marcar una evidencia como disponible si el archivo no puede recuperarse.

### 12.2. Publicación de fotografías

- Todas nacen privadas.
- ADMIN revisa antes de publicar.
- Requieren autorización de publicación registrada.
- Fotografías de comprobantes con datos personales no se publican sin revisión.
- Una fotografía retirada deja de estar disponible en el endpoint público.
- La autorización pública se comprueba al servir el archivo, no solamente al mostrar su URL.

---

## 13. Módulo 4 — QR y etiquetas

### RF-4.01 — QR único por lote

**Prioridad:** P0.

Al crear un lote:

- Generar UUID v4 como token QR.
- Construir la URL usando `PUBLIC_TRACE_BASE_URL`.
- Guardar token y URL.
- Generar la imagen a partir de esa URL.

Formato:

`{PUBLIC_TRACE_BASE_URL}/trace/{qr_token}`

El token no es una credencial de administración ni una contraseña.

### RF-4.02 — Trazabilidad dinámica

**Prioridad:** P0.

- El QR no cambia cuando se agregan actividades.
- El portal consulta información del servidor.
- La ficha muestra la última actualización recibida.
- Una actividad guardada únicamente en el teléfono todavía no está en la ficha pública.
- “Actualizado” significa disponible después de sincronizar y consultar nuevamente; no exige WebSockets.

La URL no debe recalcularse con otro dominio al descargar una etiqueta antigua.

Si cambia el dominio, conservar redirecciones desde las URLs impresas.

### RF-4.03 — Etiquetas

**Prioridad:** P1.

Incluir:

- Marca AGRONEX.
- Código de lote.
- Palto Hass.
- Origen Andarapa, Apurímac, Perú.
- Nombre público autorizado del productor o código público.
- QR legible.

Requisitos:

- PNG de alta resolución.
- QR vectorial para visualización.
- Fondo claro, contraste alto y margen de lectura.
- No superponer textos sobre el QR.
- Descarga en web.
- Guardado o uso del menú compartir en Android.
- Generación offline para lotes previamente descargados.
- Prueba real de impresión y lectura.

No incluir DNI, teléfono ni un sello de certificación inexistente.

### RF-4.04 — Escáner

**Prioridad:** P1.

- Solicitar permiso de cámara.
- Manejar permiso denegado.
- Evitar múltiples aperturas del mismo QR en una lectura.
- Reconocer URLs de AGRONEX.
- Rechazar esquemas inseguros.
- No navegar automáticamente a una URL arbitraria de un QR desconocido.
- Sin conexión, abrir información local si el lote está descargado y el usuario está autorizado.
- En otros casos, informar que la consulta requiere conexión.

Meta de detección: menos de un segundo desde que un QR legible entra en encuadre, en un dispositivo y condiciones documentadas. No incluye el tiempo de descargar el portal.

---

## 14. Módulo 5 — Portal público

### RF-5.01 — Consulta sin login

**Prioridad:** P0.

Ruta: `/trace/:token`.

Debe abrir desde un navegador convencional sin instalar AGRONEX.

Estados:

- Lote publicado.
- Información no disponible.
- Error de conexión.
- Error temporal del servidor.

No mostrar un stack trace ni datos internos.

### RF-5.02 — Línea de tiempo

**Prioridad:** P0.

Mostrar:

- Código de lote.
- Cultivo y variedad.
- Origen.
- Año de plantación.
- Nombre público autorizado o código del productor.
- Actividades vigentes.
- Fecha de ejecución.
- Resumen técnico permitido.
- Fotografías públicas aprobadas.
- Momento de última actualización.

Permitir filtros por fechas y tipos.

No presentar el año de plantación como una fecha exacta inventada.

Las actividades anuladas no se computan. Si se muestran referencias históricas, identificarlas como anuladas sin publicar motivos privados.

### RF-5.03 — Evidencia y presentación de buenas prácticas

**Prioridad:** P1.

Texto permitido por defecto:

> “Trazabilidad registrada en AGRONEX. Información declarada por sus usuarios.”

No mostrar:

- “Certificado BPA”.
- “Garantía BPA”.
- “Producto libre de residuos”.
- “Certificado para exportación”.

Una certificación verificable requeriría entidad emisora, identificador, vigencia y evidencia. Ese registro formal queda fuera de V1.

### 14.1. Lista de datos que nunca se publican por defecto

- DNI.
- Teléfono.
- Credenciales.
- Identificadores de sesión.
- Datos de investigación.
- Responsable de la labor.
- Observaciones privadas.
- Datos del comprador.
- Destino comercial detallado.
- Auditoría interna.
- Fotografías no aprobadas.
- Rutas de archivos internos.
- JSON técnico completo sin filtrado.

Implementar DTOs públicos explícitos con listas de campos permitidos.

No serializar directamente objetos del ORM.

### 14.2. Publicación y retiro

- Lote inicialmente privado.
- ADMIN publica cuando existe autorización registrada.
- El nombre público requiere autorización diferenciada.
- Las fotografías tienen aprobación individual.
- El retiro de publicación no cambia el QR.
- Los lotes archivados pueden conservar una ficha histórica publicada, identificada como tal.
- Un token privado o inexistente devuelve una respuesta pública genérica equivalente.

---

## 15. Módulo 6 — Reportes e investigación

### RF-6.01 — Consolidado

**Prioridad:** P1.

Filtros:

- Productor.
- Parcela.
- Lote.
- Tipo de labor.
- Fecha inicial y final.
- Estado vigente/anulado.

Indicadores:

- Productores activos.
- Parcelas y lotes activos.
- Actividades por tipo.
- Kilos cosechados.
- Cantidad de cajas/jabas.
- Registros con evidencia.
- Evaluaciones completas e incompletas.

No combinar unidades incompatibles.

No mostrar rendimiento por hectárea sin indicar el área usada, el periodo y que procede de kilos registrados.

### RF-6.02 — Excel y CSV operativos

**Prioridad:** P1.

XLSX con hojas:

1. Productores.
2. Parcelas.
3. Lotes.
4. Actividades.
5. Evidencias.
6. Evaluaciones.
7. Diccionario.

Condiciones:

- Solo ADMIN.
- Exportar datos funcionales, no un volcado de tablas internas.
- Nunca exportar hashes, tokens de sesión o secretos.
- Fechas y números correctamente tipados.
- Columnas técnicas de actividades desglosadas.
- Incluir IDs para relacionar filas.
- Identificar anulaciones.
- Aplicar filtros informados.
- Registrar quién exportó y con qué filtros.
- Neutralizar fórmulas en texto controlado por usuarios.
- Mantener números reales como números, no alterar valores estadísticos con la protección de texto.

Los CSV deben usar UTF-8, encabezados estables, escape correcto y formatos documentados.

### RF-6.03 — Matrices para SPSS

**Prioridad:** P1.

Entregar:

- Matriz larga CSV.
- Matriz pareada CSV.
- Diccionario de variables.
- Sintaxis `.sps` para importar y etiquetar las variables.

No es una exportación `.sav`.

No ejecutar ni elegir automáticamente una prueba estadística.

### RF-6.04 — Estudios y participantes

**Extensión necesaria. Prioridad:** P1.

Un estudio contiene:

- Código.
- Nombre.
- Año.
- Descripción.
- Población de referencia.
- Tamaño objetivo de muestra.
- Periodos pretest/postest.
- Estado.
- Versión metodológica.
- Aprobación de codificación.

Un participante contiene:

- Estudio.
- Productor.
- Código seudonimizado estable.
- Estado de participación.
- Fecha de inclusión.

El DNI no será identificador en el dataset estadístico.

### RF-6.05 — Captura de instrumentos

**Extensión necesaria. Prioridad:** P1.

La interfaz ADMIN permite:

1. Seleccionar estudio.
2. Seleccionar participante.
3. Elegir PRETEST o POSTEST.
4. Elegir instrumento.
5. Registrar fecha de aplicación.
6. Registrar periodo observado.
7. Registrar respuestas.
8. Indicar respuestas faltantes o no aplicables.
9. Guardar borrador.
10. Finalizar.
11. Consultar historial de rectificaciones.

Una evaluación finalizada no se sobrescribe sin auditoría.

### 15.1. Instrumentos de la fuente

#### Instrumento VI — Sistema QR

| Variable | Ítem | Dimensión | Respuestas |
|---|---|---|---|
| vi01 | Facilidad de uso del sistema | Usabilidad | Cumple / Parcial / No cumple |
| vi02 | Interfaz clara y comprensible para el agricultor | Usabilidad | Cumple / Parcial / No cumple |
| vi03 | Registro correcto de actividades agronómicas | Funcionalidad | Sí / No |
| vi04 | Acceso rápido a información mediante QR | Funcionalidad | Sí / No |
| vi05 | Protección y respaldo de datos | Seguridad y control | Sí / No |
| vi06 | Control de acceso frente a manipulación no autorizada | Seguridad y control | Sí / No |
| vi07 | Frecuencia de uso del sistema QR | Nivel de adopción | Alta / Media / Baja |
| vi08 | Cantidad de registros por periodo agrícola | Nivel de adopción | Más de 5 / 3 a 5 / Menos de 3 |

#### Instrumento VD — Gestión agrícola

| Variable | Ítem | Dimensión | Respuestas |
|---|---|---|---|
| vd01 | Cumplimiento del tiempo de riego, fertilización y cosecha | Eficiencia agronómica | Cumple / Parcial / No cumple |
| vd02 | Reducción de errores o repeticiones en campo | Eficiencia agronómica | Cumple / Parcial / No cumple |
| vd03 | Disponibilidad de registros técnicos completos | Información técnica | Accesible / Parcial / No accesible |
| vd04 | Acceso rápido y actualizado a información del lote | Información técnica | Accesible / Parcial / No accesible |
| vd05 | Cumplimiento de requisitos para certificación | Acceso a mercados | Sí / No |
| vd06 | Acceso a nuevos compradores o mercados gracias a trazabilidad | Acceso a mercados | Sí / No |
| vd07 | Registro completo de actividades con QR | Trazabilidad general | Alto / Medio / Bajo |
| vd08 | Seguimiento actualizado por lote o productor | Trazabilidad general | Alto / Medio / Bajo |

### 15.2. Codificación propuesta

Esta codificación es una propuesta técnica pendiente de aprobación metodológica.

| Escala | Código |
|---|---|
| Sí / No | 1 / 0 |
| Cumple / Parcial / No cumple | 2 / 1 / 0 |
| Accesible / Parcial / No accesible | 2 / 1 / 0 |
| Alta / Media / Baja | 2 / 1 / 0 |
| Alto / Medio / Bajo | 2 / 1 / 0 |
| Más de 5 / 3 a 5 / Menos de 3 | 2 / 1 / 0 |
| PRETEST / POSTEST | 0 / 1 |

No confundir el valor cero con un dato faltante.

### 15.3. Datos faltantes y aplicabilidad

Para cada ítem debe existir:

- Respuesta válida; o
- Motivo explícito de ausencia.

Motivos:

- `NOT_MEASURED`.
- `NOT_APPLICABLE`.
- `NOT_AVAILABLE`.

En CSV, respuesta faltante = celda vacía.

El motivo puede exportarse en columnas adicionales o en una tabla de calidad de datos.

No rellenar automáticamente el pretest con ceros.

En particular, la aplicación de ítems sobre el uso del sistema antes de disponer de él debe ser definida por el investigador.

### 15.4. Reglas metodológicas

- No inferir satisfacción a partir del número de clics.
- No inferir acceso a mercados a partir de visitas al QR.
- No inferir certificación a partir del número de fotografías.
- No equiparar número de labores con cumplimiento agronómico.
- No sumar escalas heterogéneas sin un procedimiento aprobado.
- No normalizar o imputar respuestas automáticamente.
- No fabricar datos para completar 14 participantes.
- Los indicadores operativos pueden ayudar al evaluador, pero no sustituyen su respuesta.

### 15.5. Versionado

- Instrumentos e ítems tienen versiones.
- Una versión usada en evaluaciones finalizadas queda inmutable.
- Cambiar enunciados, alternativas o códigos requiere nueva versión.
- El exportador identifica las versiones.
- Bloquear una matriz comparativa incompatible si no existe un mapeo aprobado.

### 15.6. Matriz larga

Una fila por participante y fase.

Columnas mínimas:

- `study_code`.
- `participant_code`.
- `phase`.
- `vi_version`.
- `vd_version`.
- `vi_evaluation_date`.
- `vd_evaluation_date`.
- `vi01`, `vi02`, `vi03`, `vi04`, `vi05`, `vi06`, `vi07`, `vi08`.
- `vd01`, `vd02`, `vd03`, `vd04`, `vd05`, `vd06`, `vd07`, `vd08`.

Para 14 participantes con ambas fases, el diseño contiene 28 filas. Las respuestas no recogidas permanecen vacías.

Los borradores no se presentan como evaluaciones finalizadas.

### 15.7. Matriz pareada

Una fila por participante.

Cada una de las 16 variables tiene dos columnas:

- Sufijo `_pre`.
- Sufijo `_post`.

No eliminar silenciosamente participantes con datos incompletos.

Incluir un indicador de completitud.

### 15.8. Aprobación metodológica

Antes de habilitar la exportación estadística definitiva en producción, ADMIN debe registrar:

- Responsable de aprobación.
- Fecha.
- Versión del instrumento.
- Codificación aprobada.
- Reglas de aplicabilidad.
- Referencia al protocolo metodológico.

Sin aprobación:

- Permitir configuración y pruebas con datos de demostración.
- Permitir guardar borradores.
- Identificar las salidas preliminares como provisionales.
- Bloquear la exportación que se presente como dataset definitivo.

### RF-6.06 — Registro de resultado SUS

**Extensión de apoyo a la evidencia. Prioridad:** P1.

Permitir registrar:

- Participante.
- Fecha.
- Puntaje de 0 a 100.
- Referencia al instrumento aplicado.
- Evaluador.
- Evidencia privada opcional.

No inventar una traducción validada del cuestionario.

La carga de un puntaje no acredita por sí sola una correcta aplicación del instrumento.

---

## 16. Offline-first y sincronización

### RF-7.03 — Captura offline

**Prioridad:** P0.

Disponible para PRODUCTOR después de:

1. Un primer login online.
2. Descargar sus parcelas y lotes.
3. Preparar el almacenamiento local.

Se puede:

- Consultar metadatos descargados.
- Consultar historial previamente descargado.
- Registrar los siete tipos de actividades.
- Adjuntar fotografías.
- Ver y generar QR de lotes descargados.
- Consultar operaciones pendientes.

Requiere conexión:

- Primer login.
- Recuperación de contraseña.
- Alta de productor, parcela o lote.
- Corrección de actividades ya sincronizadas.
- Publicación.
- Evaluaciones de investigación.
- Exportaciones.

### 16.1. Política de sesión offline

- La sesión offline corresponde a un usuario previamente validado.
- No se validan contraseñas nuevas sin servidor.
- Habilitación offline máxima propuesta: 30 días desde la última autenticación online válida.
- Al vencer, solicitar autenticación para continuar registrando.
- Conservar registros pendientes.
- Una revocación remota solo puede conocerse al volver a conectar.
- La API rechaza la sincronización de sesiones revocadas.

### 16.2. Persistencia local

Tablas o colecciones:

- `local_profile`.
- `local_parcels`.
- `local_lots`.
- `local_activities`.
- `local_evidence`.
- `outbox`.
- `sync_metadata`.

`outbox` contiene:

- `operation_id`.
- `owner_user_id`.
- `device_id`.
- `entity_id`.
- `operation_type`.
- `schema_version`.
- Payload inmutable de la operación.
- Dependencias.
- Estado.
- Intentos.
- Próximo intento.
- Código de error.
- Fecha de creación.

Guardar la actividad y su operación en una sola transacción local.

### 16.3. Estados

Operación:

- `PENDING`.
- `SYNCING`.
- `SYNCED`.
- `RETRY_WAIT`.
- `ACTION_REQUIRED`.

Evidencia:

- `LOCAL`.
- `UPLOADING`.
- `UPLOADED`.
- `RETRY_WAIT`.
- `ACTION_REQUIRED`.

Presentación al usuario:

- “Guardado en este teléfono”.
- “Pendiente de enviar”.
- “Registro enviado; faltan fotografías”.
- “Sincronizado”.
- “Necesita revisión”.

Una actividad no se presenta como completamente sincronizada si faltan evidencias que el usuario adjuntó.

### 16.4. Activadores

Intentar sincronizar:

- Al abrir la aplicación.
- Al recuperar conectividad.
- Al volver al primer plano.
- Al pulsar “Sincronizar ahora”.

Verificar disponibilidad real de la API.

El trabajo con la app suspendida o cerrada es oportunista y depende del sistema operativo. No prometer sincronización garantizada en segundo plano.

### 16.5. Algoritmo

1. Obtener exclusión mutua para evitar dos sincronizadores simultáneos.
2. Verificar usuario y conectividad.
3. Renovar sesión si corresponde.
4. Leer operaciones pendientes del usuario.
5. Ordenar dependencias.
6. Enviar lotes de hasta 50 operaciones.
7. Procesar cada resultado individual.
8. Actualizar estados locales de forma transaccional.
9. Subir fotografías de actividades aceptadas.
10. Refrescar metadatos e historial descargado.
11. Mostrar resumen de pendientes y errores.

En web, coordinar pestañas para no ejecutar colas paralelas sin control.

### 16.6. Idempotencia

Cada operación tiene UUID.

El servidor mantiene un recibo por:

`actor_user_id + operation_id`

El recibo contiene:

- Hash del payload.
- Resultado.
- Entidad.
- Fecha de procesamiento.

Reglas:

- Mismo identificador y mismo payload: devolver el resultado previo.
- Mismo identificador y payload distinto: conflicto.
- Mismo UUID de actividad con una creación diferente: conflicto.
- La restricción única en PostgreSQL debe impedir duplicaciones concurrentes.
- Una respuesta perdida después del commit no genera duplicado al reintentar.
- No confiar solo en comprobaciones previas a la inserción.

Las respuestas terminales pueden conservarse como recibos. Si el usuario corrige una operación rechazada, crear una nueva operación; no mutar una ya confirmada.

### 16.7. Errores y reintentos

| Situación | Acción |
|---|---|
| Timeout o API no disponible | Reintentar con backoff y jitter |
| HTTP 429 | Respetar Retry-After |
| HTTP 5xx | Reintento automático |
| Sesión vencida | Renovar o solicitar login |
| Sin permiso | ACTION_REQUIRED |
| Lote archivado | ACTION_REQUIRED |
| Fecha inválida | ACTION_REQUIRED |
| Dependencia pendiente | Esperar la operación padre |
| Conflicto de datos | Conservar información y solicitar revisión |
| Fotografía fallida | Reintentar fotografía sin recrear la actividad |

Backoff propuesto: progresivo hasta un máximo de cinco minutos mientras la app esté activa.

No reintentar indefinidamente errores de validación.

### 16.8. Orden de dependencias

Una postcosecha puede referenciar una cosecha creada offline.

Usar el UUID de la cosecha.

Enviar primero la cosecha y luego la postcosecha.

Una operación inválida no debe bloquear todas las operaciones independientes del lote de sincronización.

### 16.9. Fotografías

1. Sincronizar metadatos de actividad.
2. Conservar manifestación de evidencias esperadas.
3. Subir cada fotografía mediante identificador estable.
4. Confirmar metadatos y disponibilidad.
5. Marcar como sincronizada solo después de recibir confirmación.

La falta de una fotografía no debe borrar una actividad válida.

### 16.10. Descarga de cambios

En V1 no se requiere un algoritmo genérico de replicación bidireccional.

Implementar:

- Bootstrap de perfil, parcelas y lotes autorizados.
- Descarga paginada de historiales.
- Actualización al abrir un lote y al recuperar conexión.
- Comparación de versión antes de sustituir registros locales sincronizados.
- Separación entre registros remotos y borradores pendientes.
- Anulaciones y archivados explícitos.

No borrar pendientes al reemplazar una caché.

No implementar un cursor incremental basado únicamente en la hora del dispositivo.

### 16.11. Cierre de sesión y cuentas compartidas

Al cerrar sesión con pendientes:

- Advertir cuántos quedan.
- Permitir salir.
- Conservarlos bloqueados para el mismo usuario o descartarlos mediante confirmación explícita.
- Un segundo usuario no ve ni envía esos registros.
- Nunca reasignar pendientes al usuario recién autenticado.

El aislamiento debe existir en consultas locales y en el backend.

### 16.12. Web offline

- Cachear la aplicación mediante service worker.
- Preparar la capacidad offline después de una visita online.
- No cachear indiscriminadamente respuestas privadas con una política global.
- Guardar datos estructurados por usuario en IndexedDB.
- Detectar cuota insuficiente y errores de almacenamiento.
- Advertir que borrar los datos del navegador puede eliminar registros no sincronizados.
- La sincronización web garantizada se realiza con la aplicación abierta.

---

## 17. Modelo de datos

### 17.1. Convenciones

- UUID como clave primaria, salvo secuencias auxiliares.
- `TIMESTAMPTZ` para instantes.
- `DATE` para fechas agronómicas.
- `NUMERIC` para cantidades medibles.
- `created_at`, `updated_at` y `version` en entidades modificables.
- Claves foráneas explícitas.
- No usar borrado en cascada sobre el historial agronómico.
- Columnas privadas excluidas de DTOs públicos.
- Campos de auditoría no modificables por el cliente.

### 17.2. Entidades

| Tabla | Campos principales |
|---|---|
| `users` | id, dni, password_hash, role, is_active, must_change_password, timestamps |
| `producer_profiles` | id, user_id único, names, last_names, phone opcional, sector, public_display_name opcional, estado |
| `publication_consents` | id, producer_id, scope, granted, recorded_by, recorded_at, evidence_reference opcional, revoked_at opcional |
| `parcels` | id, producer_id, name, sector, total_area_ha, status, version, timestamps |
| `lots` | id, parcel_id, code, species, variety, rootstock, rootstock_detail opcional, planting_year, area_ha, tree_count, row_spacing_m, plant_spacing_m, qr_token, trace_url, status, publication_status, version, timestamps |
| `activities` | id, lot_id, type, activity_date, responsible, private_notes, technical_details JSONB, harvest_activity_id opcional, evidence_expected_count, status, created_by, client_recorded_at, server_received_at, version, timestamps |
| `evidence_files` | id, activity_id, storage_key, media_type, byte_size, upload_sha256, width, height, upload_status, public_status, approved_by opcional, timestamps |
| `refresh_sessions` | id, user_id, token_hash, family_id, expires_at, revoked_at opcional, device_info, timestamps |
| `sync_receipts` | id, actor_user_id, operation_id, payload_hash, entity_id, result_json, processed_at |
| `audit_events` | id, actor_user_id opcional, action, entity_type, entity_id, reason opcional, before_json opcional, after_json opcional, request_id, created_at |
| `studies` | id, code, name, year, reference_population, target_sample, pre_period, post_period, methodology_version, coding_approval, status |
| `study_participants` | id, study_id, producer_id, participant_code, status, enrolled_at |
| `instruments` | id, code, version, title, status |
| `instrument_items` | id, instrument_id, variable_code, position, statement, dimension, response_scale |
| `response_options` | id, item_id, label, numeric_code, position |
| `assessments` | id, participant_id, instrument_id, phase, evaluation_date, observation_start, observation_end, evaluator_id, status, revision, supersedes_id opcional, timestamps |
| `assessment_answers` | id, assessment_id, item_id, response_option_id opcional, missing_reason opcional, notes opcional |
| `sus_results` | id, participant_id, assessed_at, score, instrument_reference, evaluator_id, evidence_reference opcional |

### 17.3. Restricciones obligatorias

- DNI único con patrón de ocho dígitos.
- Un perfil de productor por usuario.
- Usuarios ADMIN no necesitan perfil de productor.
- Código de lote único.
- Token QR único.
- URL de trazabilidad inmutable.
- Áreas mayores que cero.
- Árboles enteros mayores que cero.
- FKs agronómicas `ON DELETE RESTRICT`.
- FK de postcosecha a actividad de cosecha.
- Validación de mismo lote y tipo de cosecha.
- Unicidad de recibo por actor y operación.
- Una respuesta por ítem y evaluación.
- Respuesta o motivo de ausencia, pero no ambos.
- Una evaluación final vigente por participante, instrumento y fase.
- Código de participante único dentro del estudio.
- Productor no duplicado dentro del mismo estudio.

### 17.4. JSONB técnico

`technical_details` no es un contenedor de datos arbitrarios.

Definir un esquema discriminado por cada tipo de actividad en `packages/contracts`.

Validarlo en:

1. Interfaz.
2. API.
3. Pruebas de persistencia.

Para invariantes cuantitativas importantes, complementar con constraints SQL o columnas tipadas.

Las unidades y cantidades deben poder exportarse sin interpretar texto libre.

### 17.5. Inmutabilidad y concurrencia

- Proteger token, código y URL del lote contra actualizaciones ordinarias.
- Añadir comprobación o trigger de base de datos para la inmutabilidad.
- Usar `version` para bloqueo optimista.
- Toda corrección incrementa versión.
- Registrar auditoría en la misma transacción que la modificación.
- La suma de áreas debe validarse de forma transaccional bloqueando la parcela.

### 17.6. Índices mínimos

- `users(dni)` por unicidad.
- `parcels(producer_id)`.
- `lots(parcel_id)`.
- `lots(qr_token)` por unicidad.
- `activities(lot_id, activity_date, id)`.
- `activities(type, activity_date)`.
- `evidence_files(activity_id)`.
- `sync_receipts(actor_user_id, operation_id)` único.
- `study_participants(study_id, participant_code)` único.
- `assessments(participant_id, phase)`.
- `audit_events(entity_type, entity_id, created_at)`.

No crear índices redundantes sobre columnas que ya tienen un índice único equivalente.

---

## 18. Contrato API

### 18.1. Convenciones

- Prefijo `/api/v1`.
- JSON para operaciones estructuradas.
- Multipart para archivos.
- Identificadores UUID.
- Paginación predeterminada: 25.
- Límite máximo por página: 100.
- Ordenamiento mediante campos permitidos.
- Fechas inclusivas interpretadas en America/Lima.
- Validación estricta de payloads.
- `request_id` en respuestas y logs.
- OpenAPI coherente con la implementación.

### 18.2. Respuestas

Objeto individual:

```json
{
  "data": {
    "id": "2d9ec87e-7d89-4ff4-97c9-af3e2ce73205"
  }
}
```

Error:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Revisa los campos indicados.",
    "fields": {
      "activity_date": "La fecha no puede ser futura."
    },
    "request_id": "req-example-001"
  }
}
```

Códigos HTTP:

- `200`: consulta o modificación exitosa.
- `201`: creación.
- `204`: operación exitosa sin cuerpo.
- `400`: solicitud mal formada.
- `401`: sesión ausente o inválida.
- `403`: operación no permitida.
- `404`: recurso no disponible para el solicitante.
- `409`: conflicto de versión, unicidad o estado.
- `413`: archivo o solicitud demasiado grande.
- `422`: validación de negocio.
- `429`: límite de solicitudes.
- `500`: error interno controlado.

### 18.3. Autenticación

| Método | Ruta | Acceso |
|---|---|---|
| POST | `/auth/login` | Público limitado |
| POST | `/auth/refresh` | Sesión de renovación |
| POST | `/auth/logout` | Sesión |
| GET | `/auth/me` | Autenticado |
| POST | `/auth/change-password` | Autenticado |

### 18.4. Productores

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/producers` | ADMIN |
| POST | `/producers` | ADMIN |
| GET | `/producers/:id` | ADMIN |
| PATCH | `/producers/:id` | ADMIN |
| POST | `/producers/:id/deactivate` | ADMIN |
| POST | `/producers/:id/reset-password` | ADMIN |
| GET | `/me/producer-profile` | PRODUCTOR |
| GET | `/producers/:id/consents` | ADMIN |
| POST | `/producers/:id/consents` | ADMIN |

### 18.5. Parcelas y lotes

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/parcels` | Autenticado, filtrado por propiedad |
| POST | `/parcels` | ADMIN |
| GET | `/parcels/:id` | ADMIN o propietario |
| PATCH | `/parcels/:id` | ADMIN |
| POST | `/parcels/:id/archive` | ADMIN |
| GET | `/lots` | Autenticado, filtrado |
| POST | `/lots` | ADMIN o propietario de parcela |
| GET | `/lots/:id` | ADMIN o propietario |
| PATCH | `/lots/:id` | ADMIN o propietario, campos permitidos |
| POST | `/lots/:id/archive` | ADMIN |
| PUT | `/lots/:id/publication` | ADMIN |
| GET | `/lots/:id/qr` | ADMIN o propietario |
| GET | `/lots/:id/label` | ADMIN o propietario |

Crear una parcela no crea un lote implícitamente. La interfaz puede guiar ambas operaciones, pero son recursos distintos.

### 18.6. Actividades y evidencias

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/labors` | ADMIN o consulta propia filtrada |
| POST | `/labors` | ADMIN o propietario |
| GET | `/labors/:id` | ADMIN o propietario |
| PATCH | `/labors/:id` | ADMIN o propietario |
| POST | `/labors/:id/void` | ADMIN |
| GET | `/lots/:id/labors` | ADMIN o propietario |
| PUT | `/labors/:id/evidence/:evidenceId` | ADMIN o propietario |
| GET | `/evidence/:id/content` | ADMIN o propietario |
| PUT | `/evidence/:id/publication` | ADMIN |
| POST | `/evidence/:id/withdraw` | ADMIN o propietario |

`PATCH` requiere `base_version` y motivo.

No exponer un endpoint de borrado físico de actividades.

### 18.7. Sincronización

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/sync/bootstrap` | PRODUCTOR |
| POST | `/labors/sync` | PRODUCTOR |

Ejemplo de solicitud:

```json
{
  "device_id": "1654c981-a148-4e77-8a55-dcb57f139b76",
  "operations": [
    {
      "operation_id": "12d5cfc7-5c81-4e10-974b-594206af1804",
      "operation_type": "CREATE_LABOR",
      "schema_version": 1,
      "activity_id": "c07a1e23-f8f9-4a47-a378-61c26842ab9a",
      "payload": {
        "lot_id": "2d9ec87e-7d89-4ff4-97c9-af3e2ce73205",
        "type": "RIEGO",
        "activity_date": "2026-04-15",
        "responsible": "Responsable de demostración",
        "private_notes": "Registro de prueba.",
        "client_recorded_at": "2026-04-15T15:30:00Z",
        "technical_details": {
          "method": "GOTEO",
          "duration_hours": 2,
          "estimated_volume_m3": 8
        },
        "evidence_manifest": []
      }
    }
  ]
}
```

Respuesta:

```json
{
  "data": {
    "results": [
      {
        "operation_id": "12d5cfc7-5c81-4e10-974b-594206af1804",
        "status": "ACCEPTED",
        "activity_id": "c07a1e23-f8f9-4a47-a378-61c26842ab9a",
        "version": 1
      }
    ]
  }
}
```

Otros resultados por operación:

- `ALREADY_APPLIED`.
- `RETRYABLE_ERROR`.
- `REJECTED`.

El batch no es una transacción única: cada operación independiente se confirma o rechaza individualmente.

### 18.8. Portal público

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/public/trace/:token` | Público |
| GET | `/public/trace/:token/labors` | Público |
| GET | `/public/trace/:token/evidence/:id` | Público, solo aprobado |

Aplicar límites de solicitudes y proyecciones de datos públicas.

### 18.9. Investigación y reportes

| Método | Ruta | Acceso |
|---|---|---|
| GET / POST | `/studies` | ADMIN |
| GET / PATCH | `/studies/:id` | ADMIN |
| GET / POST | `/studies/:id/participants` | ADMIN |
| GET | `/instruments` | ADMIN |
| POST | `/instruments/:id/versions` | ADMIN |
| GET / POST | `/assessments` | ADMIN |
| GET / PATCH | `/assessments/:id` | ADMIN |
| POST | `/assessments/:id/finalize` | ADMIN |
| POST | `/assessments/:id/revise` | ADMIN |
| POST | `/studies/:id/approve-coding` | ADMIN |
| GET / POST | `/sus-results` | ADMIN |
| GET | `/reports/summary` | ADMIN |
| GET | `/reports/activities` | ADMIN |
| GET | `/reports/export/excel` | ADMIN |
| GET | `/reports/export/csv` | ADMIN |
| GET | `/reports/export/spss` | ADMIN |
| GET | `/audit-events` | ADMIN |

El paquete SPSS puede entregarse como ZIP que contenga CSV, diccionario y sintaxis.

### 18.10. Salud

- `/health/live`: proceso activo, sin detalles sensibles.
- `/health/ready`: disponibilidad de dependencias necesarias.

---

## 19. Reglas de negocio consolidadas

| ID | Regla |
|---|---|
| RN-01 | DNI de ocho dígitos y único |
| RN-02 | Toda parcela pertenece a un productor; todo lote a una parcela |
| RN-03 | Código, token y URL QR del lote son permanentes |
| RN-04 | No registrar actividades futuras |
| RN-05 | Fertilización, sanidad y aplicación de insumos requieren producto y dosis |
| RN-06 | El historial agronómico no se elimina en cascada |
| RN-07 | Kilos y envases de cosecha mayores que cero |
| RN-08 | El productor solo opera sobre recursos propios |
| RN-09 | Los lotes activos no exceden el área de la parcela |
| RN-10 | Una operación repetida no duplica registros |
| RN-11 | No se publica información privada por defecto |
| RN-12 | Actividades anuladas no forman parte de totales vigentes |
| RN-13 | Toda corrección de un registro sincronizado queda auditada |
| RN-14 | No se fabrican respuestas de investigación |
| RN-15 | No se generan certificaciones a partir del registro de labores |
| RN-16 | Los registros pendientes no se borran por fallos de red |
| RN-17 | Los lotes archivados conservan historia y rechazan nuevas labores |
| RN-18 | Los datos de producción no se mezclan con demostraciones |
| RN-19 | Una foto no se considera disponible hasta confirmar almacenamiento |
| RN-20 | Una postcosecha referencia una cosecha del mismo lote |

---

## 20. Seguridad y privacidad

### 20.1. Controles obligatorios

- HTTPS en producción.
- Contraseñas con hash.
- Sesiones revocables.
- Limitación de intentos de login.
- Rate limit público.
- CORS con lista explícita de orígenes.
- Protección CSRF donde se usen cookies.
- Validación de entrada.
- Consultas parametrizadas.
- Control de propiedad.
- Encabezados de seguridad.
- Política de seguridad de contenido adecuada para web.
- Validación de archivos.
- Límites de tamaño.
- Credenciales fuera del repositorio.
- Separación desarrollo/producción.
- Logs estructurados sin secretos.
- Backups con acceso restringido.
- Protección del almacenamiento y volúmenes del servidor.
- Desactivación de cuentas.
- Auditoría de operaciones sensibles.

### 20.2. Auditoría mínima

Registrar:

- Login exitoso y fallido, sin secretos.
- Cambios de contraseña.
- Restablecimientos.
- Cambios de estado de usuarios.
- Altas y correcciones de datos maestros.
- Creación, corrección y anulación de labores.
- Cambios de publicación.
- Aprobación o retiro de evidencias.
- Finalización y rectificación de evaluaciones.
- Exportaciones.

No copiar hashes ni tokens a `before_json` o `after_json`.

La auditoría de cambios de negocio se confirma en la misma transacción de base de datos.

### 20.3. Datos personales

- Registrar autorización antes de publicación.
- Usar nombre público diferenciado del nombre legal cuando corresponda.
- No publicar DNI ni teléfono.
- Exportaciones científicas seudonimizadas.
- Permitir retirar publicación sin borrar historial.
- Definir responsable y política de conservación antes de producción.

El software no debe afirmar cumplimiento legal integral sin revisión del responsable del tratamiento.

### 20.4. Dispositivos

- Android: archivos en almacenamiento privado de la aplicación.
- No almacenar evidencias privadas en una carpeta pública por defecto.
- Web: separación por usuario y borrado controlado de cachés.
- No prometer protección ante un dispositivo totalmente comprometido.
- Informar del riesgo de pérdida de pendientes al desinstalar o borrar datos locales.

---

## 21. Requisitos no funcionales

Los siguientes valores son metas de aceptación propuestas y deben medirse.

### 21.1. Rendimiento

| Operación | Meta |
|---|---|
| Guardar texto de actividad local | p95 ≤ 300 ms, sin incluir procesamiento de fotografía |
| Consulta API paginada habitual | p95 < 500 ms en el servidor bajo carga de prueba |
| Escritura API habitual | p95 < 800 ms, excluyendo subida de archivos |
| Portal público | Contenido principal visible ≤ 2 s en el perfil de red acordado |
| Escáner QR | Detección < 1 s en condiciones documentadas |
| Exportación inicial | ≤ 30 s para dataset de prueba definido |

Carga de referencia propuesta:

- 60 productores.
- 180 lotes.
- 10 000 actividades.
- 30 usuarios concurrentes.
- Sin errores 5xx durante la prueba de aceptación.

Documentar CPU, RAM, red, volumen de datos y distribución de solicitudes.

No interpretar “100% sin caídas” como garantía absoluta en cualquier infraestructura.

### 21.2. Usabilidad

- Áreas táctiles de 48 dp.
- Navegación de teclado en web.
- Etiquetas accesibles.
- Mensajes comprensibles.
- Uso con lectores de pantalla en flujos principales.
- Contraste WCAG AA como objetivo.
- Prueba con usuarios reales.

### 21.3. Compatibilidad

- Android 8.0 como objetivo sujeto a validación técnica inicial.
- Navegadores Chrome, Edge y Safari en versiones verificadas.
- Interfaz móvil desde 360 px de ancho.
- Interfaz de escritorio desde 1280 px.
- No depender de APIs exclusivamente nativas para renderizar web.
- No depender de APIs del DOM para renderizar Android.

### 21.4. Fiabilidad

- Cola persistente tras reiniciar la aplicación.
- Recuperación de operaciones que quedaron en `SYNCING`.
- No borrar datos pendientes por timeout.
- Integridad referencial.
- Reintentos idempotentes.
- Detección de fallos de almacenamiento.
- Migraciones locales que no borren pendientes.

### 21.5. Seguridad verificable

El objetivo no será declarar “cero vulnerabilidades OWASP” de forma absoluta.

Criterio de entrega:

- Sin hallazgos críticos o altos conocidos sin tratar en el alcance revisado.
- Pruebas negativas de autenticación y autorización aprobadas.
- Dependencias revisadas.
- Riesgos residuales documentados.

---

## 22. Plan de pruebas

### 22.1. Unitarias

- Formato DNI.
- Densidad.
- Validaciones por labor.
- Fechas en America/Lima.
- Dosis y unidades.
- Kilos y envases.
- Proyecciones públicas.
- Codificación estadística.
- Generación de encabezados CSV.
- Reglas de reintento.
- Transiciones de estados locales.

### 22.2. Integración con PostgreSQL real

- Unicidad de DNI.
- Generación concurrente de códigos de lote.
- Restricciones referenciales.
- Inmutabilidad de QR.
- Autorización por propietario.
- Control de áreas concurrente.
- Idempotencia concurrente.
- Corrección con versión desactualizada.
- Auditoría transaccional.
- Relación cosecha/postcosecha.
- Exportación contra datos persistidos.
- Protección de evaluaciones finalizadas.

No sustituir todas las pruebas de PostgreSQL por mocks.

### 22.3. E2E funcionales

| ID | Escenario | Resultado |
|---|---|---|
| E2E-01 | ADMIN registra productor y parcela | Datos persistidos y credenciales funcionales |
| E2E-02 | PRODUCTOR crea lote propio | Código y QR únicos |
| E2E-03 | Registrar los siete tipos | Validaciones y persistencia correctas |
| E2E-04 | Registrar offline y reiniciar | Registro y fotos siguen presentes |
| E2E-05 | Recuperar conexión | Sincroniza sin duplicados |
| E2E-06 | Perder respuesta después del commit | Reintento devuelve el mismo registro |
| E2E-07 | Fallar una fotografía | Actividad conservada y foto pendiente |
| E2E-08 | Token vencido con pendientes | Reautenticación conserva la cola |
| E2E-09 | Otro productor solicita un lote ajeno | Acceso rechazado |
| E2E-10 | Corregir actividad | Nueva versión y auditoría |
| E2E-11 | Escanear QR publicado sin sesión | Portal abre |
| E2E-12 | Añadir labor al lote | Mismo QR muestra nueva información sincronizada |
| E2E-13 | Retirar fotografía pública | Archivo público deja de estar disponible |
| E2E-14 | Retirar publicación del lote | QR conserva URL, ficha no disponible |
| E2E-15 | Exportar XLSX | Hojas y tipos correctos |
| E2E-16 | Exportar pretest/postest | Filas y códigos coinciden con evaluaciones |
| E2E-17 | Respuesta faltante | Celda vacía, nunca cero inventado |
| E2E-18 | Cerrar sesión y entrar con otra cuenta | No aparecen ni se envían pendientes ajenos |
| E2E-19 | Registrar postcosecha y cosecha offline | Se resuelve dependencia |
| E2E-20 | Restaurar backup | Registros y fotografías recuperables |

### 22.4. Pruebas de interrupción

Ejecutar también:

- Modo avión.
- Red que se conecta sin internet.
- Cambio entre Wi-Fi y datos.
- Cierre forzado.
- Reinicio de Android.
- Disco local lleno.
- Cuota web insuficiente.
- Permiso de cámara rechazado.
- Archivo corrupto.
- Token revocado.
- Lote archivado mientras hay pendientes.
- Dos pestañas web.
- Doble toque en Guardar.
- Dos dispositivos del mismo productor.
- Actualización de aplicación con pendientes.

### 22.5. Evidencia para la tesis

Generar una matriz:

`Requisito → caso de uso → prueba → resultado → evidencia`

Separar:

- Evidencia automatizada del software.
- Capturas de desarrollo.
- Fotografías reales de campo.
- Datos reales de investigación.
- Resultados estadísticos externos.

No presentar datos de seed como evidencia experimental.

---

## 23. Despliegue y operación

### 23.1. Entorno local

Docker Compose levanta:

- PostgreSQL.
- API.
- Servidor web/proxy cuando corresponda.
- Volúmenes persistentes.

La aplicación Expo puede ejecutarse desde el host para desarrollo.

### 23.2. Variables de entorno

Documentar como mínimo:

- `NODE_ENV`.
- `DATABASE_URL`.
- `API_PORT`.
- `PUBLIC_TRACE_BASE_URL`.
- `WEB_ORIGIN`.
- `CORS_ALLOWED_ORIGINS`.
- `JWT_SIGNING_SECRET`.
- `ACCESS_TOKEN_TTL`.
- `REFRESH_TOKEN_TTL_DAYS`.
- `UPLOAD_STORAGE_PATH`.
- `MAX_UPLOAD_BYTES`.
- `LOG_LEVEL`.
- `EXPO_PUBLIC_API_URL`.

Solo variables explícitamente públicas se incorporan al bundle cliente.

No introducir secretos en variables `EXPO_PUBLIC_*`.

`.env.example` contiene nombres y valores de ejemplo no utilizables como secretos de producción.

### 23.3. Comandos de proyecto

El repositorio debe ofrecer scripts equivalentes a:

```bash
pnpm install
pnpm dev
pnpm lint
pnpm typecheck
pnpm test
pnpm test:integration
pnpm test:e2e:web
pnpm db:migrate
pnpm db:seed:demo
pnpm build
```

Documentar comandos Android y requisitos del entorno de build.

### 23.4. Seeds

Desarrollo:

- Un administrador de demostración.
- 14 productores ficticios claramente identificados.
- Parcelas y lotes ficticios.
- Actividades de los siete tipos.
- Evaluaciones sintéticas para probar exportadores.

Producción:

- No ejecutar seed de demostración.
- Crear ADMIN mediante un procedimiento seguro.
- No inventar productores reales.
- No usar una contraseña predeterminada compartida.
- No sobrescribir datos existentes.

### 23.5. Backups

Propuesta inicial:

- Backup diario de PostgreSQL.
- Backup coordinado de evidencias.
- Copia externa al VPS.
- Cifrado y control de acceso.
- Retención inicial de 30 días, pendiente de política definitiva.
- Prueba de restauración antes del piloto y periódicamente.

Objetivos iniciales propuestos:

- RPO servidor: hasta 24 horas.
- RTO: hasta 4 horas.

Estos valores no equivalen a “cero pérdida posible”. Si el proyecto requiere un RPO menor, implementar y probar una estrategia adicional.

Los pendientes que solo existen en un teléfono no están incluidos en un backup del servidor.

### 23.6. Producción

- Dominio confirmado.
- HTTPS.
- Volúmenes persistentes.
- PostgreSQL no expuesto públicamente.
- Migraciones controladas.
- Logs con rotación.
- Monitorización de salud.
- Espacio de disco supervisado.
- Backups supervisados.
- Cuenta de administración entregada de forma segura.
- Procedimiento de rollback.

No desplegar a un servicio de pago ni utilizar credenciales reales sin autorización.

---

## 24. Plan de implementación

El calendario original de cuatro sprints y ocho semanas se conserva como referencia, no como garantía.

La sincronización se diseña desde el inicio, no se añade al final.

### Fase 0 — Contratos y compatibilidad

Entregables:

- Repositorio.
- Decisiones registradas.
- Versiones fijadas.
- Prueba técnica Android/web.
- Modelo de datos.
- Contratos compartidos.
- OpenAPI inicial.
- Plan de pruebas.

Criterio de salida:

- Build mínimo ejecutable.
- Compatibilidad crítica identificada.
- Ninguna decisión estructural contradictoria pendiente.

### Sprint 1 — Base, seguridad y dominio

Entregables:

- API.
- PostgreSQL y migraciones.
- Login.
- Sesiones.
- RBAC.
- Productores.
- Parcelas.
- Lotes.
- QR inmutable.
- Estructura de persistencia local.
- Esquema de outbox.

Criterio de salida:

- Flujo ADMIN → productor → parcela → lote real.
- Pruebas de aislamiento y restricciones.

### Sprint 2 — Cuaderno y offline

Entregables:

- Siete formularios.
- Historial.
- Evidencias privadas.
- Guardado local.
- Cola.
- Endpoint idempotente.
- Dependencias.
- Reintentos.
- Correcciones online.

Criterio de salida:

- Registrar sin red, reiniciar, reconectar y comprobar una sola actividad con sus evidencias.

### Sprint 3 — QR, portal y publicación

Entregables:

- Etiquetas.
- Escáner.
- Portal público.
- DTOs públicos.
- Consentimientos.
- Aprobación de imágenes.
- Estados de publicación.
- Interfaz responsive.

Criterio de salida:

- Un teléfono externo abre el QR publicado.
- Nuevas labores aparecen sin cambiarlo.
- Pruebas de privacidad aprobadas.

### Sprint 4 — Investigación, reportes y cierre

Entregables:

- Estudios y participantes.
- Instrumentos.
- Evaluaciones.
- XLSX.
- CSV.
- Paquete SPSS.
- Auditoría completa.
- Pruebas de carga.
- Backup/restauración.
- APK.
- Web desplegable.
- Documentación.

Criterio de salida:

- Flujo completo probado.
- Sin P0/P1 funcionales pendientes.
- Validaciones externas claramente separadas.

---

## 25. Entregables obligatorios

1. Código fuente completo.
2. Aplicación web.
3. API REST.
4. APK Android.
5. Migraciones PostgreSQL.
6. Migraciones locales.
7. Seed de demostración separado.
8. Contrato OpenAPI.
9. Diccionario de datos.
10. Documentación de instalación.
11. Documentación de despliegue.
12. Manual breve de productor.
13. Manual breve de administrador.
14. Procedimiento de backups y restauración.
15. Pruebas automatizadas.
16. Reporte de pruebas.
17. Matriz de trazabilidad.
18. Ejemplos de exportación con datos ficticios.
19. Historial de decisiones.
20. Lista explícita de validaciones externas pendientes.

---

## 26. Definition of Done

La versión 1 solo se considera técnicamente terminada cuando:

- [ ] Se instala desde un clon limpio siguiendo el README.
- [ ] Las dependencias están fijadas.
- [ ] La API usa PostgreSQL real.
- [ ] Web y Android compilan.
- [ ] El APK se instala en un dispositivo de prueba.
- [ ] Los permisos se validan en backend.
- [ ] Existen pruebas contra acceso entre productores.
- [ ] Los siete formularios funcionan.
- [ ] El guardado offline persiste tras reinicio.
- [ ] La sincronización es idempotente.
- [ ] Las fotografías tienen reintentos independientes.
- [ ] Los pendientes no se mezclan entre cuentas.
- [ ] El QR es permanente.
- [ ] El portal abre sin login.
- [ ] El portal no filtra datos privados.
- [ ] No se muestra certificación BPA ficticia.
- [ ] Existen evaluaciones pretest/postest almacenadas.
- [ ] Los exportadores usan datos persistidos.
- [ ] Los datos faltantes no se convierten en respuestas.
- [ ] Correcciones y anulaciones quedan auditadas.
- [ ] No se eliminan actividades en cascada.
- [ ] Los backups se restauraron en una prueba.
- [ ] Lint, typecheck y pruebas acordadas pasan.
- [ ] Los resultados de pruebas están documentados.
- [ ] No existen botones principales sin funcionalidad.
- [ ] No hay mocks en los flujos de producción.
- [ ] No hay secretos en el repositorio.
- [ ] Se documentaron todas las desviaciones del PRD.

La puesta en producción requiere, además, las validaciones externas de la siguiente sección.

---

## 27. Validaciones externas y bloqueos de producción

| Tema | Predeterminado de desarrollo | Validación necesaria |
|---|---|---|
| Permisos de parcelas | Solo ADMIN | Confirmación del responsable |
| Siete actividades | Incluir aplicación de insumos | Confirmar catálogo operativo |
| Fotografías | Opcionales y privadas | Confirmar si alguna labor exige evidencia obligatoria |
| Android mínimo | Objetivo Android 8 | Probar dispositivos reales y stack |
| Dominio QR | Variable configurable | Confirmar propiedad y permanencia del dominio |
| Publicación | Desactivada inicialmente | Autorizaciones de productores |
| Nombre público | Código o nombre autorizado | Confirmar política de exposición |
| Codificación SPSS | Propuesta 0/1 y 0/1/2 | Aprobación del investigador |
| Pretest de VI | Sin respuestas automáticas | Definir aplicabilidad metodológica |
| Puntajes agregados | No calcular | Definir si existe escala aprobada |
| SUS | Registro de resultado externo | Instrumento y procedimiento aprobados |
| Plantaciones anteriores a 2000 | Rechazadas conforme a la fuente | Confirmar si existen casos reales |
| Conservación | Propuesta operativa inicial | Aprobar política de datos y backups |
| Infraestructura | Local con Docker | Aprobar VPS, costos y credenciales |
| BPA | Sin certificación automática | No activar afirmaciones sin evidencia verificable |

La ausencia de estas decisiones no impide construir un entorno de demostración seguro, pero sí puede impedir publicar datos reales o iniciar la recolección definitiva del estudio.

---

## 28. Instrucciones finales para Claude Code

### 28.1. Forma de trabajo

1. Leer este PRD completo.
2. Inspeccionar el repositorio antes de modificarlo.
3. No sobrescribir trabajo existente sin revisar.
4. Crear o actualizar `docs/implementation-status.md`.
5. Desglosar cada fase en tareas verificables.
6. Implementar por flujos verticales completos:
   - Base de datos.
   - API.
   - Permisos.
   - Interfaz.
   - Pruebas.
7. Mantener trazabilidad entre requisitos y tareas.
8. Ejecutar las pruebas disponibles.
9. Registrar comandos ejecutados y resultados.
10. Continuar con la siguiente fase solo después de revisar los criterios de salida.

### 28.2. Prohibiciones

No:

- Sustituir PostgreSQL por almacenamiento temporal.
- Dejar la sincronización como TODO.
- Usar arrays mock como fuente de producción.
- Crear datos de investigación ficticios fuera de los seeds.
- Implementar permisos solo ocultando botones.
- Guardar credenciales en localStorage.
- Cambiar QR al registrar una labor.
- Añadir un sello BPA automático.
- Publicar fotografías por defecto.
- Eliminar registros para resolver conflictos.
- Afirmar que una prueba se ejecutó si no se ejecutó.
- Afirmar que el sistema está desplegado si solo existe configuración.
- Elevar el Android mínimo sin documentarlo.
- Activar servicios de pago sin autorización.
- Ejecutar migraciones destructivas sobre datos reales sin aprobación.

### 28.3. Reporte al cerrar cada fase

Informar:

- Requisitos completados.
- Archivos o módulos modificados.
- Migraciones añadidas.
- Pruebas ejecutadas.
- Resultados.
- Riesgos.
- Bloqueos.
- Decisiones nuevas.
- Trabajo pendiente.

### 28.4. Si falta una dependencia externa

Ejemplos:

- Dominio.
- Credenciales de VPS.
- Firma Android.
- Dispositivo físico.
- Licencia de SPSS.
- Aprobación metodológica.

Completar todo lo ejecutable localmente, documentar el bloqueo y no simular que la validación externa se realizó.

### 28.5. Primera entrega esperada

Antes de desarrollar todos los módulos, entregar:

1. Resumen de arquitectura.
2. Decisiones aplicadas.
3. Matriz de compatibilidad inicial.
4. Plan por fases.
5. Modelo de datos inicial.
6. Repositorio que arranque.
7. Login funcional con PostgreSQL.
8. Primer flujo de productor, parcela y lote.
9. Pruebas de autorización de ese flujo.

Después, continuar hasta cubrir los requisitos P0 y P1.

---

## 29. Escenario integral de aceptación

1. ADMIN inicia sesión.
2. Registra un productor con datos autorizados.
3. Crea una parcela.
4. El productor entra y cambia su contraseña temporal.
5. Crea un lote dentro de su parcela.
6. El sistema asigna código, token y URL permanentes.
7. El productor descarga los datos para uso offline.
8. Activa modo avión.
9. Registra un riego, una fertilización con fotografía y una cosecha.
10. Cierra y vuelve a abrir la aplicación.
11. Los registros y la fotografía siguen disponibles.
12. Recupera internet.
13. La app sincroniza y reintenta una respuesta perdida sin duplicar.
14. ADMIN comprueba los datos.
15. Registra autorizaciones y publica el lote.
16. Aprueba una fotografía apta para publicación.
17. Un comprador escanea la etiqueta sin tener una cuenta.
18. Consulta origen, historial y evidencia pública.
19. El productor registra una nueva labor.
20. El comprador vuelve a consultar el mismo QR y ve la actualización sincronizada.
21. ADMIN registra evaluaciones reales pretest/postest.
22. Exporta XLSX y dataset estadístico con codificación aprobada.
23. El dataset coincide con las respuestas guardadas.
24. Se restaura un backup de prueba y se recuperan registros e imágenes.
25. La matriz de evidencias identifica qué se probó automáticamente y qué se verificó en campo.

Si este escenario no puede completarse, AGRONEX no está terminado.
