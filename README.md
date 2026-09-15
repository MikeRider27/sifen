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

- ✅ **Fase 0**: scaffolding del monorepo + Docker
- ✅ **Fase 1 (cerrada)**: modelo de datos, auth (JWT), tenants, miembros/roles, certificados y CSC
  (cifrados con envelope encryption), API keys, timbrados/establecimientos/puntos de expedición/rangos
  de numeración, y Row-Level Security de Postgres como segunda capa de aislamiento (rol `sifen_app`
  sin privilegios de superuser, ver `docker/postgres/init/01-app-role.sql`)
- 🚧 **Fase 3 (en progreso)**: `packages/sifen-client` — CDC, firma XMLDSig (round-trip
  criptográfico verificado, incluida detección de manipulación posterior a la firma) y
  `MockSifenTransport` con flujo completo build→sign→submit→consultar probado de punta a punta.
  XML de los 5 tipos de DE activos (Factura, Autofactura, Nota de Crédito, Nota de Débito y Nota
  de Remisión Electrónica) implementado y verificado contra el Manual Técnico v150 (capítulo 10.4).
  Pendiente: cliente SOAP real, servicio `mock-sifen` real (hoy solo health-check), validación
  contra XSD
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

El rol de aplicación `sifen_app` (sin privilegios de superuser, necesario para que Row-Level
Security se aplique — ver `docker/postgres/init/01-app-role.sql`) se crea solo en un volumen de
Postgres nuevo. Si ya tenías el volumen de una versión anterior del proyecto, aplicalo a mano una vez:

```bash
docker compose exec -T postgres psql -U sifen -d sifen < docker/postgres/init/01-app-role.sql
```

### Tests

```bash
docker compose exec api pnpm turbo run test    # todos los paquetes
docker compose exec api pnpm --filter @sifen/sifen-client test
```

## Documentación de referencia SIFEN

Ver `docs/`: Manual Técnico v150, guías operativas y XSD/XML de ejemplo. Estos documentos
son la fuente de verdad para todo el módulo `packages/sifen-client` — cualquier cambio ahí
debe verificarse contra el manual, no contra supuestos.
