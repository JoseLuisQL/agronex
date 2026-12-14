# server/Dockerfile
# Imagen de Producción Optimizada para AGRONEX Backend VPS con Bun v1.3+

FROM oven/bun:1.3.6-alpine AS deps
WORKDIR /app

# Manifiestos del monorepo necesarios para resolver workspaces con lockfile congelado.
COPY package.json bun.lock ./
COPY packages/contracts/package.json ./packages/contracts/
COPY server/package.json ./server/
COPY functions/package.json ./functions/
COPY expo/package.json ./expo/

# Instala solo los workspaces runtime del backend y contratos compartidos.
# --ignore-scripts evita ejecutar lifecycle scripts de paquetes dentro de la imagen de producción.
RUN bun install --frozen-lockfile --production --ignore-scripts \
  --filter './server' --filter './packages/contracts'

FROM oven/bun:1.3.6-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

# Bun usa un linker aislado por workspace; conservar la misma jerarquía de node_modules.
COPY --from=deps --chown=bun:bun /app/node_modules ./node_modules
COPY --from=deps --chown=bun:bun /app/server/node_modules ./server/node_modules
COPY --from=deps --chown=bun:bun /app/packages/contracts/node_modules ./packages/contracts/node_modules

COPY --chown=bun:bun packages/contracts/package.json ./packages/contracts/package.json
COPY --chown=bun:bun packages/contracts/src ./packages/contracts/src
COPY --chown=bun:bun server/package.json ./server/package.json
COPY --chown=bun:bun server/src ./server/src
COPY --chown=bun:bun server/scripts ./server/scripts

RUN mkdir -p /app/uploads && chown -R bun:bun /app/uploads

WORKDIR /app/server
USER bun
EXPOSE 3000

CMD ["bun", "run", "src/index.ts"]
