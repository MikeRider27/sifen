# Plataforma de Facturación Electrónica SIFEN (Paraguay)

Sistema multi-tenant de facturación electrónica con integración a SIFEN (DNIT/ex-SET).
Ver el plan de arquitectura completo en la conversación de diseño; resumen rápido:

- **Backend**: NestJS + TypeScript (`apps/api`, `apps/worker`)
- **Frontend**: Next.js (`apps/web`)
- **Base de datos**: PostgreSQL (Prisma, `packages/database`)
- **Colas**: Redis + BullMQ
- **Integración SIFEN**: `packages/sifen-client` (CDC, XML, firma XMLDSig, SOAP) y `packages/sifen-kude` (KuDE/QR)
- Todo corre dockerizado (dev y prod)

## Estado actual

- ✅ Fase 0: scaffolding del monorepo + Docker
- ✅ Fase 1 (parcial): modelo de datos completo (Prisma schema)
- 🚧 Fase 3 (en progreso): `packages/sifen-client` — CDC implementado y testeado; XML/firma/SOAP pendientes
- ⏳ Resto de fases: ver `docs/` y el plan de arquitectura

## Desarrollo

Requiere Docker Desktop. No hace falta tener Node instalado en el host — todo corre en contenedores.

```bash
cp .env.example .env   # ajustar secretos si hace falta
docker compose up --build
```

Servicios expuestos:

| Servicio | URL |
|---|---|
| API (NestJS) | http://localhost:3000/health |
| Web (Next.js) | http://localhost:3100 |
| Mock SIFEN | http://localhost:4000/health |
| MinIO consola | http://localhost:9001 |
| Postgres | localhost:5432 |
| Redis | localhost:6380 (mapeado así porque 6379 ya lo usa otro proyecto en esta máquina; internamente el stack usa redis:6379) |

### Base de datos

```bash
docker compose exec api pnpm --filter @sifen/database migrate
docker compose exec api pnpm --filter @sifen/database seed
```

### Tests

```bash
docker compose exec api pnpm --filter @sifen/sifen-client test
```

## Documentación de referencia SIFEN

Ver `docs/`: Manual Técnico v150, guías operativas y XSD/XML de ejemplo. Estos documentos
son la fuente de verdad para todo el módulo `packages/sifen-client` — cualquier cambio ahí
debe verificarse contra el manual, no contra supuestos.
