# syntax=docker/dockerfile:1
FROM node:20-bullseye AS base
RUN corepack enable && corepack prepare pnpm@9.12.0 --activate
WORKDIR /workspace

# ---- deps: instala dependencias con cache de Docker sobre los manifests ----
FROM base AS deps
COPY pnpm-workspace.yaml package.json .npmrc ./
COPY apps/api/package.json apps/api/package.json
COPY apps/worker/package.json apps/worker/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/shared-types/package.json packages/shared-types/package.json
COPY packages/config/package.json packages/config/package.json
COPY packages/database/package.json packages/database/package.json
COPY packages/sifen-client/package.json packages/sifen-client/package.json
COPY packages/secrets/package.json packages/secrets/package.json
COPY packages/pki/package.json packages/pki/package.json
RUN pnpm install --no-frozen-lockfile

# ---- dev: código montado por bind mount en docker-compose, hot-reload ----
# El bind mount de docker-compose (.:/workspace) tapa el node_modules instalado
# acá arriba con los volúmenes nombrados (inicialmente vacíos) declarados en
# docker-compose.yml, así que el entrypoint reinstala al arrancar — rápido
# gracias al store de pnpm persistido en el volumen `pnpm_store`.
FROM deps AS dev
COPY . .
WORKDIR /workspace/apps/api
EXPOSE 3000
CMD ["sh", "-c", "cd /workspace && pnpm install --no-frozen-lockfile && pnpm --filter @sifen/database generate && pnpm turbo run build --filter=@sifen/api^... && cd apps/api && pnpm dev"]

# ---- build: compila para producción ----
FROM deps AS build
COPY . .
RUN pnpm --filter @sifen/database generate
RUN pnpm turbo run build --filter=@sifen/api...

# ---- runtime: imagen final, sin devDependencies ni fuentes ----
FROM node:20-bullseye-slim AS runtime
RUN corepack enable && corepack prepare pnpm@9.12.0 --activate
WORKDIR /workspace
COPY --from=build /workspace .
WORKDIR /workspace/apps/api
ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "dist/main.js"]
