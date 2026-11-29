# SIFEN Electronic Invoicing Platform (Paraguay)

**English** · [Español](README.es.md)

Multi-tenant electronic invoicing platform integrated with **SIFEN** (DNIT, formerly SET), Paraguay's
national electronic invoicing system.

## Architecture

- **Backend**: NestJS + TypeScript (`apps/api`, `apps/worker`)
- **Frontend**: Next.js (`apps/web`)
- **Database**: PostgreSQL with Prisma (`packages/database`) and Row-Level Security as a second tenant-isolation layer
- **Queues**: Redis + BullMQ
- **SIFEN integration**: `packages/sifen-client` (CDC, XML, XMLDSig signing, SOAP) and `packages/sifen-kude` (KuDE/QR)
- **Mock SIFEN**: HTTP service that simulates SIFEN's services for end-to-end testing
- Everything runs in Docker (development and production)

## Current status

- ✅ **Phase 0**: monorepo scaffolding + Docker
- ✅ **Phase 1**: data model, authentication (JWT), tenants, members/roles, certificates and CSC
  (protected with envelope encryption), API keys, stamping/establishments/issuing points/numbering
  ranges, and PostgreSQL Row-Level Security as a second isolation layer (`sifen_app` role without
  superuser privileges, see `docker/postgres/init/01-app-role.sql`)
- ✅ **Phase 2**: document CRUD in `apps/api` (`src/documentos/`, `src/clientes/`). Creating an
  electronic invoice assigns its number with real transactional locking (`SELECT ... FOR UPDATE` on
  `NumeracionRange` inside the same `withTenant` transaction, so numbers are never duplicated or skipped
  under concurrency), snapshots issuer and customer data already in SIFEN format
  (`sifen-enum-mappings.ts` maps the database's readable enums to the manual's numeric codes) and
  computes totals (`documento-totales.util.ts`). `POST .../firmar` builds the CDC and XML and signs them
  with the tenant's active certificate (decrypted on demand, never cached); the document moves to
  `SIGNED`. Tested end to end against the real API running in Docker (Postgres + RLS included).
  Currently only electronic invoices (iTiDE=1); other document types are enabled together with real
  submission to SIFEN (Phase 4).
- ✅ **Phase 3**: `packages/sifen-client` — CDC, XMLDSig signing (cryptographic round-trip verified,
  including detection of tampering after signing), XML for the 5 active document types (invoice,
  self-invoice, credit note, debit note and delivery note, verified against Technical Manual v150,
  chapter 10.4), a custom business-rule validator (`validation/`: CDC consistency with document data,
  associated documents, totals), parsers for real responses (`parsers/`: `siRecepDE`/`siConsDE`) and
  `mock-sifen` implementing those two services over HTTP (including the anti-resubmission rule). Tested
  end to end (build → sign → submit → parse → query → resubmit) against the real container.
- ⏳ **Next**: real SOAP client against SIFEN (Phase 4) and the remaining `mock-sifen` services
  (`siRecepLoteDE`, `siResultLoteDE`, `siRecepEvento`, `siConsRUC`; Phases 5 and 6).

## Development

Requires Docker Desktop. Node does not need to be installed on the host: everything runs in containers.

```bash
cp .env.example .env   # adjust secrets if needed
docker compose up --build
```

Exposed services:

| Service | URL |
|---|---|
| API (NestJS) | http://localhost:3000/health |
| Web (Next.js) | http://localhost:3100 |
| Mock SIFEN | http://localhost:4000/health |
| MinIO console | http://localhost:9001 |
| Postgres | localhost:5432 |
| Redis | localhost:6380 (alternate port to avoid clashing with a local Redis; inside the stack it is `redis:6379`) |

### Database

```bash
docker compose exec api pnpm --filter @sifen/database migrate
docker compose exec api pnpm --filter @sifen/database seed
```

The `sifen_app` application role (no superuser privileges, required for Row-Level Security to apply;
see `docker/postgres/init/01-app-role.sql`) is only created on a fresh Postgres volume. If you have a
volume from an earlier version, apply it manually once:

```bash
docker compose exec -T postgres psql -U sifen -d sifen < docker/postgres/init/01-app-role.sql
```

### Tests

```bash
docker compose exec api pnpm turbo run test    # all packages
docker compose exec api pnpm --filter @sifen/sifen-client test
```

## SIFEN reference documentation

The `docs/` folder contains Technical Manual v150, operating guides and sample XML published by DNIT
(in Spanish). They are the source of truth for all of `packages/sifen-client`: any change there must be
checked against the manual, not against assumptions.

## Author

**Miguel Villalba** — [mike.mavc27@gmail.com](mailto:mike.mavc27@gmail.com)

## License

This project is licensed under the [MIT License](LICENSE).
