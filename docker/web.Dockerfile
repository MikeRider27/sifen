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
WORKDIR /workspace/apps/web
EXPOSE 3100
CMD ["sh", "-c", "cd /workspace && pnpm install --no-frozen-lockfile && pnpm turbo run build --filter=@sifen/web^... && cd apps/web && pnpm dev"]

FROM deps AS build
COPY . .
RUN pnpm turbo run build --filter=@sifen/web...

FROM node:20-bullseye-slim AS runtime
WORKDIR /workspace/apps/web
COPY --from=build /workspace/apps/web/.next/standalone ./
COPY --from=build /workspace/apps/web/.next/static ./apps/web/.next/static
COPY --from=build /workspace/apps/web/public ./apps/web/public
ENV NODE_ENV=production
EXPOSE 3100
CMD ["node", "apps/web/server.js"]
