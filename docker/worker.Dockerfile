# syntax=docker/dockerfile:1
FROM node:20-bullseye AS base
RUN corepack enable && corepack prepare pnpm@9.12.0 --activate
WORKDIR /workspace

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

FROM deps AS dev
COPY . .
WORKDIR /workspace/apps/worker
CMD ["sh", "-c", "cd /workspace && pnpm install --no-frozen-lockfile && pnpm --filter @sifen/database generate && pnpm turbo run build --filter=@sifen/worker^... && cd apps/worker && pnpm dev"]

FROM deps AS build
COPY . .
RUN pnpm --filter @sifen/database generate
RUN pnpm turbo run build --filter=@sifen/worker...

FROM node:20-bullseye-slim AS runtime
RUN corepack enable && corepack prepare pnpm@9.12.0 --activate
WORKDIR /workspace
COPY --from=build /workspace .
WORKDIR /workspace/apps/worker
ENV NODE_ENV=production
CMD ["node", "dist/main.js"]
