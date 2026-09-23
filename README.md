# AGRONEX OS

Sistema Multiplataforma de Trazabilidad y Gestión Agrícola para Palto Hass en Andarapa (Andahuaylas, Apurímac, Perú).

---

## 1. Stack Tecnológico

- **Backend VPS**: Bun (v1.2+) + Hono (v4+)
- **Base de Datos**: PostgreSQL 17 con cliente nativo `pg` y transacciones atómicas `withTx`
- **Serverless Edge**: Cloudflare Workers + Durable Objects (`AgronexStore`)
- **Frontend**: Expo SDK 54 / React Native 0.81.5 con Expo Router v6
- **Estado y Sincronización**: TanStack Query v5 + Context API modular (@nkzw/create-context-hook) + Outbox Offline-First
- **Validación de Contratos**: Zod unificado en `packages/contracts`
- **Seguridad Criptográfica**: `bcryptjs` (cost factor = 12) y tokens UUID v4

---

## 2. Seguridad y Autenticación

### Hashing de Contraseñas con bcrypt
Todas las contraseñas del sistema son procesadas mediante `bcryptjs` con 12 rondas de salt antes de su almacenamiento en la tabla `users` (columna `password_hash`).

El módulo central de seguridad se ubica en `server/src/security/password.ts`:
- `hashPassword(plain: string): Promise<string>`: Genera un hash con formato estándar `$2a$12$...` o `$2b$12$...`.
- `verifyPassword(plain: string, hash: string): Promise<boolean>`: Compara en tiempo constante y rechaza de forma estricta cualquier valor que no cuente con el prefijo `$2` (mitigando riesgos de texto plano no migrado).

### Migración de Contraseñas Existentes
Para bases de datos con registros heredados en texto plano, se dispone de un script de migración idempotente:

```bash
# Ejecución directa desde el backend
bun run --cwd server migrate:passwords

# O mediante el atajo de la raíz del monorepo
bun run migrate:passwords
```

El script localiza todos los registros donde `password_hash NOT LIKE '$2%'`, calcula su hash con bcrypt y los actualiza de forma atómica dentro de una transacción PostgreSQL (`withTx`).

### Política de Restricción de Orígenes Cruzados (CORS)
Para prevenir ataques entre sitios (CSRF, invocaciones no autorizadas y robo de tokens desde navegadores web en el cliente Web SPA), ambos backends (`server` VPS y `functions` Serverless Edge) restringen estrictamente los orígenes permitidos mediante la variable de entorno `CORS_ORIGINS`.

- **Variable de Entorno**: `CORS_ORIGINS` (lista de orígenes permitidos separados por comas, ej: `https://agronex.pe,http://localhost:8080,http://localhost:8081`).
- **Valores por Defecto (Desarrollo)**: `http://localhost:8080,http://localhost:8081` (permite la ejecución local de la Web SPA tanto en servidor estático como en Expo Metro web).
- **Métodos HTTP Permitidos**: `['GET', 'POST', 'OPTIONS']` (reducción de superficie de ataque; el canal único de mutación opera exclusivamente por `POST /api/sync`).
- **Cabeceras Permitidas**: `['Content-Type', 'Authorization', 'X-AGRO-Token']`.
- **Cabeceras Expuestas**: `['Content-Disposition']` (para descargas de archivos exportados).
- **Caché Preflight**: `maxAge: 600` (10 minutos para optimizar peticiones OPTIONS).
- **Excepción de Trazabilidad Pública**: La ruta pública de consulta y certificado de trazabilidad (`/api/trace/*`) mantiene `origin: '*'` para permitir la visualización ciudadana y escaneo de códigos QR desde cualquier navegador o dominio público.

---

## 3. Comandos de Desarrollo y Pruebas

```bash
# Instalar dependencias
bun install

# Ejecutar backend VPS
bun run dev:server

# Ejecutar cliente web
bun run dev:web

# Ejecutar suite de pruebas completa
bun test

# Ejecutar pruebas específicas del backend
bun run test:server
```
