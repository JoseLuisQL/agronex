#!/usr/bin/env sh
# deploy/smoke-production.sh
# Verificación externa mínima de producción para AGRONEX.
# Uso: sh deploy/smoke-production.sh https://agronex.luisdkb.tech

set -eu

BASE_URL="${1:-https://agronex.luisdkb.tech}"
BASE_URL="${BASE_URL%/}"

echo "[1/4] Verificando SPA en ${BASE_URL}/"
curl -fsSI "${BASE_URL}/" | sed -n '1,8p'

echo "[2/4] Verificando salud del backend en ${BASE_URL}/api/health"
HEALTH_BODY="$(curl -fsS "${BASE_URL}/api/health")"
printf '%s\n' "${HEALTH_BODY}"

echo "[3/4] Verificando redirección o respuesta HTTPS"
curl -fsSI -L "${BASE_URL}/trace/token-de-prueba" | sed -n '1,8p' || true

echo "[4/4] Verificando cabeceras básicas de seguridad"
HEADERS="$(curl -fsSI "${BASE_URL}/")"
printf '%s\n' "${HEADERS}" | grep -i 'x-content-type-options' >/dev/null || {
  echo "Falta cabecera X-Content-Type-Options"
  exit 1
}

echo "Smoke test externo completado correctamente."
