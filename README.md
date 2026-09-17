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
- ✅ **Fase 3 (cerrada)**: `packages/sifen-client` — CDC, firma XMLDSig (round-trip criptográfico
  verificado, incluida detección de manipulación posterior a la firma), XML de los 5 tipos de DE
  activos (Factura, Autofactura, Nota de Crédito, Nota de Débito y Nota de Remisión Electrónica,
  todos verificados contra el Manual Técnico v150 capítulo 10.4), un validador de reglas de negocio
  propio (`validation/`: consistencia de CDC contra los datos del documento, ramas de documento
  asociado, totales) que cubre lo que Zod no puede expresar como tipo — no hay un XSD v150 vigente
  en `docs/` para validar contra eso (el único archivo con ese nombre es un esquema obsoleto de
  2018, ver `validation/types.ts`), parsers de respuesta real (`parsers/`: `siRecepDE`/`siConsDE`),
  y `mock-sifen` implementando esos mismos dos servicios sobre HTTP (incluida la regla de
  anti-reenvío: un CDC ya conocido repite su protocolo en vez de reprocesar) — probado de punta a
  punta (build→firma→envío→parseo→consulta→reenvío) contra el contenedor real, no solo en memoria.
  Pendiente: cliente SOAP real (Fase 4), resto de servicios de `mock-sifen`
  (`siRecepLoteDE`/`siResultLoteDE`/`siRecepEvento`/`siConsRUC`, Fases 5-6)
- ✅ **Fase 2 (cerrada)**: CRUD de Documentos en `apps/api` (`src/documentos/`, `src/clientes/`) —
  crear una Factura Electrónica asigna numeración con locking transaccional real
  (`SELECT ... FOR UPDATE` sobre `NumeracionRange` dentro de la misma transacción de `withTenant`,
  evita duplicar/saltar números bajo concurrencia), snapshotea emisor/cliente ya en forma SIFEN
  (`sifen-enum-mappings.ts` traduce los enums legibles de la base a los códigos numéricos del
  manual) y calcula totales (`documento-totales.util.ts`; `GRAVADO_PARCIAL` rechazado a propósito,
  sin fórmula de reparto verificada) hasta el estado `DRAFT`. `POST .../firmar` arma el CDC, el XML
  y lo firma con el certificado activo del tenant (descifrado on-demand, nunca cacheado) — pasa a
  `SIGNED`. Probado de punta a punta contra la API real corriendo en Docker (Postgres+RLS
  incluido): crear tenant → timbrado/establecimiento/punto/numeración/cliente/certificado → crear
  documento → firmar → firma XMLDSig verificada criptográficamente. Todavía solo soporta Factura
  Electrónica (iTiDE=1); Autofactura/NC/ND/NR se suman después de que exista el envío real a SIFEN
  (Fase 4), ya que ahora mismo no aportan nada sin poder transmitirse.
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
