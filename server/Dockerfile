# server/Dockerfile
# Imagen de Producción Optimizada para AGRONEX Backend VPS con Bun v1.2+

FROM oven/bun:1.2-alpine AS base
WORKDIR /app

# Copiar manifiestos para aprovechar el caché de capas de Bun
COPY package.json bun.lock ./
COPY packages/contracts/package.json ./packages/contracts/
COPY server/package.json ./server/

# Instalar dependencias en modo producción
RUN bun install --frozen-lockfile --production

# Copiar código fuente
COPY packages/contracts/ ./packages/contracts/
COPY server/ ./server/

WORKDIR /app/server
ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

CMD ["bun", "run", "src/index.ts"]
