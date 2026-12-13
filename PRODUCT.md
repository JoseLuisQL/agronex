# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Users

- Productores de palto Hass en Andarapa, Andahuaylas, Apurímac, Perú. Trabajan en campo, conectividad variable y posible baja alfabetización; necesitan registrar labores rápido sin perder datos.
- Administradores técnicos y de investigación. Gestionan padrón de productores, parcelas, lotes, QR, auditoría, evidencias, evaluaciones y exportaciones.
- Público externo y compradores. Abren la ficha pública de trazabilidad al escanear el QR de un lote, sin autenticación.

El usuario confirmó que la prioridad de integración es un equilibrio general: accesibilidad visual fuerte para uso con poca lectura, pero conservando densidad informativa suficiente para usuarios lectores y operadores técnicos.

## Product Purpose

AGRONEX es un sistema multiplataforma de trazabilidad y gestión agronómica para palto Hass en Andarapa. Permite registrar labores offline, sincronizarlas de forma idempotente, administrar lotes y evidencias, y publicar trazabilidad verificable para terceros.

El éxito del producto significa que un productor pueda registrar trabajo real en campo sin depender de red, que un administrador pueda auditar y operar el sistema con confianza, y que un comprador externo pueda entender el origen y evidencias públicas de un lote con rapidez.

## Positioning

AGRONEX combina captura agronómica offline-first radical, trazabilidad pública por QR y administración territorial/investigativa en un solo sistema compartido. Su diferencia operativa es la reconciliación snapshot + outbox con latencia visual de 0 ms y reglas agronómicas específicas del palto Hass de Andarapa.

## Operating Context

- Zona de uso: Andarapa, Apurímac, Perú, en parcelas entre 2,000 y 3,800 m s.n.m.
- Zona horaria operativa: America/Lima.
- Uso en campo bajo radiación solar intensa, conectividad intermitente y posible uso con guantes o poca destreza digital.
- El panel administrativo se usa principalmente en desktop o tablet; el productor usa Android y web responsive; el portal público se abre desde QR en navegadores móviles o desktop.

## Capabilities and Constraints

- Expo SDK 54 / React Native 0.81.5 con Expo Router v6 para Android APK y web SPA.
- Backend VPS con Bun y Hono; PostgreSQL 17 con cliente `pg` y helper `withTx`.
- Backend Edge con Cloudflare Workers y Durable Objects, manteniendo compatibilidad de contratos.
- Persistencia local particionada por DNI con AsyncStorage y patrón snapshot + outbox.
- Mutaciones únicamente por `POST /api/sync`; no crear endpoints REST tradicionales de mutación.
- RBAC estricto: `productor`, `admin` y acceso público sin sesión en `/trace/[token]`.
- Reglas agronómicas RN-01 a RN-05, incluyendo lote/QR inmutables, no fechas futuras, materia seca de exportación >= 21.5%, altitud válida y eliminación lógica.
- No exponer datos privados en el portal público: DNI, teléfono, comprador, observaciones privadas o responsables internos.
- El portal público no debe fabricar certificaciones, sellos oficiales ni evidencias inexistentes.

## Brand Commitments

- Nombre e identidad: AGRONEX.
- Prohibición total de emojis en interfaz, estados, botones, badges, modales y mensajes visibles.
- Prohibición de guiones largos en textos de interfaz; usar guion normal, dos puntos o paréntesis.
- Iconografía vectorial profesional, con trazo consistente y significado claro; no depender de emojis ni pictogramas rasterizados genéricos.
- Interfaz sobria, técnica, limpia y confiable, adecuada para un sistema agrícola empresarial.

## Evidence on Hand

- Documentación de producto y arquitectura en `docs/PRD_AGRONEX.md`, `docs/PRD_FRONTEND_AGRONEX.md`, `docs/PRD_ARQUITECTURA_MAESTRA_AGRONEX.md` y `docs/ARQUITECTURA_Y_PLANTILLA_SISTEMA.md`.
- Sistema visual incumbente documentado en `DESIGN.md`.
- Implementación Expo en `expo/app` y `expo/src`.
- Assets vectoriales y de marca en `expo/assets` y `expo/public`.
- Prototipo previo de OpenDesign: proyecto "Prototipo frontend AGRONEX".
- Tests actuales de frontend en `expo/tests`; la línea base verificada antes del rediseño fue 535 tests pasando y TypeScript sin errores.

## Product Principles

1. Nunca perder trabajo de campo: el registro local y la reconciliación posterior tienen prioridad sobre cualquier adorno visual.
2. Una acción principal clara por contexto, con densidad suficiente para no ocultar información operativa importante.
3. La interfaz debe explicar estados con forma, color, icono y texto, no solo con texto.
4. Administrador y productor comparten un mismo sistema visual, pero con densidad y ritmo distintos según tarea.
5. La trazabilidad pública debe inspirar confianza sin exponer privacidad ni inventar evidencia.

## Accessibility & Inclusion

- Diseño para usuarios con baja alfabetización: pictogramas grandes, pasos visuales, confirmaciones visuales y lenguaje simple, equilibrado con información suficiente para lectores.
- Alto contraste para uso solar en campo; objetivo WCAG AA/AAA según componente.
- Touch targets mínimos de 44 px, preferiblemente 48 a 56 px en acciones primarias de campo.
- Soporte simétrico light/dark, foco visible en web y respeto por reduced motion.
