# Despliegue de Producción AGRONEX en VPS con Docker y HTTPS

Documento operativo para publicar AGRONEX en:

```text
https://agronex.luisdkb.tech/
```

La arquitectura de producción usa un solo dominio público:

| Ruta pública | Servicio interno | Función |
|---|---|---|
| `/` | `agronex-web` | SPA web exportada con Expo y servida por Nginx |
| `/api/*` | `agronex-api` | API Bun + Hono, autenticación, sincronización y trazabilidad |
| `/uploads/*` | `agronex-api` | Evidencias binarias protegidas por URLs firmadas |
| no público | `agronex-db` | PostgreSQL 17 solo en red interna |

No se requiere un subdominio separado para la API. El APK Android y la web usan el mismo origen HTTPS.

---

## 1. Artefactos preparados en este repositorio

| Archivo | Propósito |
|---|---|
| `docker-compose.prod.yml` | Base de producción: PostgreSQL, API y web sin puertos públicos directos |
| `docker-compose.caddy.yml` | Overlay recomendado si el VPS no tiene reverse proxy: HTTPS automático con Caddy |
| `docker-compose.traefik.yml` | Overlay opcional si el VPS ya tiene Traefik en la red externa `sivac_net` |
| `deploy/Caddyfile` | Enrutamiento HTTPS del dominio único hacia API, evidencias y SPA |
| `.env.production.example` | Plantilla de variables de producción sin secretos reales |
| `.dockerignore` | Excluye secretos, node_modules, artefactos temporales y ZIPs grandes del contexto Docker |
| `.easignore` | Controla qué archivos sube EAS Build desde el monorepo |
| `expo/eas.json` | Perfil `production-apk` para generar APK Android instalable en la nube |

---

## 2. Requisitos del VPS

1. Ubuntu, Debian u otra distribución Linux con Docker Engine y Docker Compose plugin.
2. DNS de `agronex.luisdkb.tech` apuntando al VPS:
   - registro `A` hacia la IPv4 pública;
   - opcionalmente registro `AAAA` hacia la IPv6 pública.
3. Puertos abiertos en firewall y proveedor cloud:
   - `80/tcp` para validación HTTP de Let's Encrypt y redirección HTTPS;
   - `443/tcp` para servicio público;
   - `22/tcp` solo para administración SSH.
4. Recursos recomendados para compilar en el propio VPS:
   - mínimo 2 GB RAM;
   - recomendado 4 GB RAM o 2 GB RAM más swap;
   - 20 GB libres de disco para imágenes, volúmenes y evidencias.

Verificar Docker:

```bash
docker --version
docker compose version
```

---

## 3. Clonar o actualizar el código

Ejemplo de instalación inicial:

```bash
mkdir -p ~/apps
cd ~/apps
git clone <URL_DEL_REPOSITORIO> agronex
cd agronex
```

Para una actualización posterior:

```bash
cd ~/apps/agronex
git pull --ff-only
```

No copiar archivos `.env` reales al repositorio ni subirlos a git.

---

## 4. Crear secretos de producción

En el VPS:

```bash
cd ~/apps/agronex
cp .env.production.example .env.production
```

Generar dos secretos independientes:

```bash
openssl rand -hex 32
openssl rand -hex 32
```

Editar `.env.production`:

```bash
nano .env.production
```

Debe quedar con esta forma, usando valores reales distintos:

```dotenv
DOMAIN=agronex.luisdkb.tech
POSTGRES_USER=agronex
POSTGRES_PASSWORD=<hex_largo_generado_1>
POSTGRES_DB=agronex_db
MEDIA_SIGNING_SECRET=<hex_largo_generado_2>
CORS_ORIGINS=https://agronex.luisdkb.tech
PUBLIC_TRACE_URL=https://agronex.luisdkb.tech/trace/
EXPO_PUBLIC_API_URL=https://agronex.luisdkb.tech
EXPO_PUBLIC_APP_URL=https://agronex.luisdkb.tech
```

Recomendaciones:

- Usar contraseñas hexadecimales largas para evitar problemas de URL-encoding en `DATABASE_URL`.
- `MEDIA_SIGNING_SECRET` debe tener al menos 32 caracteres y no debe rotarse sin necesidad, porque invalida URLs firmadas de evidencias emitidas previamente.
- `EXPO_PUBLIC_*` no son secretos: se incrustan en el cliente compilado.
- Proteger el archivo:

```bash
chmod 600 .env.production
```

---

## 5. Opción recomendada: HTTPS automático con Caddy

Usar esta opción cuando el VPS no tenga otro reverse proxy ocupando los puertos 80 y 443.

### 5.1 Compilar e iniciar

```bash
cd ~/apps/agronex
docker compose --env-file .env.production \
  -f docker-compose.prod.yml \
  -f docker-compose.caddy.yml \
  up -d --build
```

### 5.2 Verificar contenedores

```bash
docker compose --env-file .env.production \
  -f docker-compose.prod.yml \
  -f docker-compose.caddy.yml \
  ps
```

Revisar logs:

```bash
docker compose --env-file .env.production \
  -f docker-compose.prod.yml \
  -f docker-compose.caddy.yml \
  logs -f agronex-caddy
```

```bash
docker compose --env-file .env.production \
  -f docker-compose.prod.yml \
  -f docker-compose.caddy.yml \
  logs -f agronex-api
```

Caddy emitirá automáticamente el certificado cuando el DNS ya apunte al VPS y los puertos 80/443 sean alcanzables desde Internet.

### 5.3 Actualizar a una versión nueva

```bash
cd ~/apps/agronex
git pull --ff-only
docker compose --env-file .env.production \
  -f docker-compose.prod.yml \
  -f docker-compose.caddy.yml \
  up -d --build
```

Los datos se conservan en los volúmenes:

- `pgdata_prod`;
- `uploads_prod`;
- `caddy_data`;
- `caddy_config`.

---

## 6. Opción alternativa: Traefik ya existente en el VPS

Usar esta opción solo si el VPS ya tiene Traefik funcionando con:

- red externa `sivac_net`;
- entrypoint `websecure`;
- certresolver `letsencrypt`.

Comprobar la red:

```bash
docker network ls | grep sivac_net
docker ps --format 'table {{.Names}}\t{{.Image}}\t{{.Ports}}' | grep -i traefik
```

Iniciar AGRONEX sin Caddy:

```bash
cd ~/apps/agronex
docker compose --env-file .env.production \
  -f docker-compose.prod.yml \
  -f docker-compose.traefik.yml \
  up -d --build
```

Reglas instaladas por el overlay:

- `Host(agronex.luisdkb.tech)` combinado con `/api` o `/uploads` va a `agronex-api:3000` con prioridad 100;
- `Host(agronex.luisdkb.tech)` va a `agronex-web:80` con prioridad 10.

No publicar manualmente los puertos 3000 ni 8080 en esta modalidad.

---

## 7. Inicialización del administrador

La base crea el esquema automáticamente. Además, `ensureSchemaMigrated()` se ejecuta de forma idempotente al arrancar la API.

Para crear o rotar el administrador inicial de forma interactiva y sin exponer la contraseña en el historial del shell:

```bash
docker compose --env-file .env.production \
  -f docker-compose.prod.yml \
  -f docker-compose.caddy.yml \
  exec agronex-api bun run seed:admin
```

Si se usa Traefik, reemplazar `docker-compose.caddy.yml` por `docker-compose.traefik.yml` en el comando.

El script pedirá:

- DNI de 8 dígitos;
- nombre completo;
- contraseña de mínimo 8 caracteres;
- teléfono opcional.

También acepta parámetros no interactivos, pero no se recomienda pasar la contraseña por línea de comandos porque puede quedar en historiales o listas de procesos.

Los productores, parcelas, lotes y códigos QR operativos deben crearse desde la consola administrativa, no con datos ficticios.

---

## 8. Verificación posterior al despliegue

Ejecutar desde el VPS o desde cualquier equipo externo.

El repositorio incluye un smoke test mínimo:

```bash
sh deploy/smoke-production.sh https://agronex.luisdkb.tech
```

También puede verificarse manualmente como sigue.

### 8.1 DNS y HTTPS

```bash
dig +short agronex.luisdkb.tech A
curl -I https://agronex.luisdkb.tech/
```

Debe responder `200` o `308` según la ruta y mostrar HTTPS válido en navegador.

### 8.2 Salud del backend

```bash
curl -fsS https://agronex.luisdkb.tech/api/health
```

Debe retornar una respuesta JSON de salud con PostgreSQL disponible.

### 8.3 SPA y pasaporte público

Abrir en navegador:

```text
https://agronex.luisdkb.tech/
```

Después de crear un lote y activar su pasaporte desde el administrador:

```text
https://agronex.luisdkb.tech/trace/<qrToken-del-lote>
```

### 8.4 CORS de producción

El backend aceptará el origen:

```text
https://agronex.luisdkb.tech
```

Si se agregan otros orígenes, editar `CORS_ORIGINS` como lista separada por comas y reiniciar la API.

---

## 9. Compilación del APK Android con EAS Build

El perfil `production-apk` ya está configurado en `expo/eas.json` con:

```json
{
  "EXPO_PUBLIC_API_URL": "https://agronex.luisdkb.tech",
  "EXPO_PUBLIC_APP_URL": "https://agronex.luisdkb.tech",
  "EXPO_PUBLIC_ENABLE_DEMO_ACCESS": "0"
}
```

Esto hace que:

- el APK consuma la API HTTPS de producción;
- los enlaces QR generados en Android apunten a `https://agronex.luisdkb.tech/trace/<token>`;
- no se use `localhost` ni una IP LAN en el binario final;
- los accesos rápidos de demostración queden desactivados en el binario de producción.

### 9.1 Prerrequisitos de cuenta Expo

Desde una máquina de desarrollo:

```bash
cd expo
npm install -g eas-cli
eas login
```

Si prefieres no instalar globalmente, puedes usar `npx eas-cli` en lugar de `eas`.

### 9.2 Vincular el proyecto una sola vez

```bash
cd expo
eas init
```

Esto creará o vinculará el proyecto en Expo y agregará `extra.eas.projectId` en `expo/app.json`. Ese cambio sí debe confirmarse en git.

### 9.3 Inspeccionar el archivo que subirá EAS

Opcional pero recomendado antes de la primera compilación:

```bash
cd expo
eas build:inspect --platform android --stage archive --output ./eas-archive
```

Verificar que no contenga:

- `.env` reales;
- `node_modules`;
- `descarga.zip`;
- `descarga_ilustracionesmodooscuri.zip`;
- `uploads`;
- documentación pesada innecesaria.

El directorio `./eas-archive` es solo una salida de inspección local y puede eliminarse después.

### 9.4 Compilar APK de producción

```bash
cd expo
eas build --platform android --profile production-apk
```

En la primera compilación, EAS puede preguntar si debe generar un keystore Android administrado. Responder afirmativamente y conservar la misma cuenta de Expo para futuras actualizaciones: el keystore es necesario para que Android acepte actualizaciones del APK como la misma aplicación.

Al terminar, EAS mostrará un enlace para descargar el archivo `.apk`. También puede consultarse con:

```bash
eas build:list --platform android --limit 5
```

### 9.5 Instalar y validar en dispositivo Android

1. Descargar el APK en el dispositivo o transferirlo por cable.
2. Instalarlo permitiendo instalación desde esa fuente si Android lo solicita.
3. Abrir AGRONEX.
4. Iniciar sesión con un usuario real.
5. Registrar una labor en modo online y verificar que aparece en el servidor.
6. Activar modo avión, registrar otra labor y comprobar que queda en la cola local.
7. Desactivar modo avión y verificar sincronización automática.
8. Compartir o escanear un QR de lote y confirmar que abre `https://agronex.luisdkb.tech/trace/...` con HTTPS válido.
9. Verificar permisos de cámara, ubicación y notificaciones en Android.

### 9.6 Compilar AAB para Play Store en el futuro

El perfil `production` queda reservado para una distribución formal tipo AAB:

```bash
cd expo
eas build --platform android --profile production
```

No usar ese archivo para instalación directa si EAS produce `.aab`; para instalación directa usar siempre `production-apk`.

---

## 10. Copias de seguridad

Crear directorio local de respaldos en el VPS, fuera del repositorio si es posible:

```bash
mkdir -p ~/agronex-backups
```

### 10.1 PostgreSQL

```bash
docker compose --env-file .env.production \
  -f docker-compose.prod.yml \
  -f docker-compose.caddy.yml \
  exec -T agronex-db pg_dump -U agronex -d agronex_db \
  | gzip > ~/agronex-backups/agronex-db-$(date +%Y%m%d-%H%M%S).sql.gz
```

Si cambiaste `POSTGRES_USER` o `POSTGRES_DB`, usar esos valores en el comando.

### 10.2 Evidencias de campo

```bash
docker compose --env-file .env.production \
  -f docker-compose.prod.yml \
  -f docker-compose.caddy.yml \
  exec -T agronex-api tar czf - -C /app uploads \
  > ~/agronex-backups/agronex-uploads-$(date +%Y%m%d-%H%M%S).tar.gz
```

Los respaldos contienen información sensible. Deben cifrarse o trasladarse a almacenamiento restringido.

---

## 11. Operación y diagnóstico

Ver estado:

```bash
docker compose --env-file .env.production \
  -f docker-compose.prod.yml \
  -f docker-compose.caddy.yml \
  ps
```

Ver logs de todos los servicios:

```bash
docker compose --env-file .env.production \
  -f docker-compose.prod.yml \
  -f docker-compose.caddy.yml \
  logs --tail=200
```

Reiniciar solo la API tras cambiar variables de entorno:

```bash
docker compose --env-file .env.production \
  -f docker-compose.prod.yml \
  -f docker-compose.caddy.yml \
  up -d --force-recreate agronex-api
```

Entrar a PostgreSQL para inspección controlada:

```bash
docker compose --env-file .env.production \
  -f docker-compose.prod.yml \
  -f docker-compose.caddy.yml \
  exec agronex-db psql -U agronex -d agronex_db
```

---

## 12. Problemas frecuentes

### Caddy no emite certificado

Causas habituales:

- el DNS todavía no apunta al VPS;
- el puerto 80 está bloqueado;
- otro proceso ya usa 80/443;
- el VPS está detrás de NAT sin redireccionamiento correcto.

Verificar:

```bash
ss -ltnp | grep -E ':80|:443'
curl -I http://agronex.luisdkb.tech/
docker compose --env-file .env.production -f docker-compose.prod.yml -f docker-compose.caddy.yml logs agronex-caddy
```

### La web carga pero el login falla

Verificar:

```bash
curl -fsS https://agronex.luisdkb.tech/api/health
```

Revisar `CORS_ORIGINS` en `.env.production`. Debe ser exactamente `https://agronex.luisdkb.tech`, sin barra final.

### Las evidencias no se ven

Verificar:

- que la ruta comience con `/uploads/`;
- que la firma no haya expirado;
- que `MEDIA_SIGNING_SECRET` no haya cambiado;
- que el volumen `uploads_prod` siga montado;
- que Caddy o Traefik enruten `/uploads` al API.

### El APK no sincroniza

Verificar dentro del dispositivo:

- que el teléfono tenga Internet;
- que `https://agronex.luisdkb.tech/api/health` abra desde el navegador del teléfono;
- que el APK haya sido compilado con `--profile production-apk`;
- que no se esté usando un build antiguo apuntando a localhost o LAN.

---

## 13. Criterio de producción correcta

El despliegue se considera correcto cuando se cumplen todos estos puntos:

1. `https://agronex.luisdkb.tech/` abre la SPA sin advertencias de certificado.
2. `https://agronex.luisdkb.tech/api/health` responde correctamente.
3. El administrador puede autenticarse.
4. Se puede crear productor, parcela y lote desde la consola administrativa.
5. El pasaporte público del lote abre en `/trace/<token>`.
6. La subida de evidencias funciona y las URLs `/uploads/` firmadas cargan imágenes reales.
7. El APK `production-apk` inicia sesión contra el mismo dominio.
8. El modo offline guarda en cola y luego sincroniza sin duplicar acciones.
9. Los QR generados en Android apuntan al dominio HTTPS final.
10. PostgreSQL y evidencias tienen respaldo programado antes de uso operativo real.
