# Plataforma de Facturación Electrónica SIFEN (Paraguay)

[English](README.md) · **Español**

Sistema multi-tenant de facturación electrónica con integración a **SIFEN** (DNIT, ex-SET), el sistema
de facturación electrónica de Paraguay.

## Arquitectura

- **Backend**: NestJS + TypeScript (`apps/api`, `apps/worker`)
- **Frontend**: Next.js (`apps/web`)
- **Base de datos**: PostgreSQL con Prisma (`packages/database`) y Row-Level Security como segunda capa de aislamiento entre tenants
- **Colas**: Redis + BullMQ
- **Integración SIFEN**: `packages/sifen-client` (CDC, XML, firma XMLDSig, SOAP) y `packages/sifen-kude` (KuDE/QR)
- **Mock SIFEN**: servicio HTTP que simula los servicios de SIFEN para pruebas de punta a punta
- Todo corre dockerizado (desarrollo y producción)

## Estado actual

- ✅ **Fase 0**: scaffolding del monorepo + Docker
- ✅ **Fase 1**: modelo de datos, autenticación (JWT), tenants, miembros/roles, certificados y CSC
  (cifrados con envelope encryption), API keys, timbrados/establecimientos/puntos de expedición/rangos
  de numeración, y Row-Level Security de Postgres como segunda capa de aislamiento (rol `sifen_app`
  sin privilegios de superuser, ver `docker/postgres/init/01-app-role.sql`)
- ✅ **Fase 2**: CRUD de Documentos en `apps/api` (`src/documentos/`, `src/clientes/`). Crear una
  Factura Electrónica asigna numeración con locking transaccional real (`SELECT ... FOR UPDATE` sobre
  `NumeracionRange` dentro de la misma transacción de `withTenant`, evita duplicar o saltar números bajo
  concurrencia), guarda un snapshot de emisor y cliente ya en formato SIFEN (`sifen-enum-mappings.ts`
  traduce los enums legibles de la base a los códigos numéricos del manual) y calcula totales
  (`documento-totales.util.ts`). `POST .../firmar` arma el CDC y el XML y los firma con el certificado
  activo del tenant (descifrado bajo demanda, nunca cacheado); el documento pasa a `SIGNED`. Probado de
  punta a punta contra la API real en Docker (Postgres + RLS incluidos). Por ahora solo Factura
  Electrónica (iTiDE=1); los demás tipos se habilitan junto con el envío real a SIFEN (Fase 4).
- ✅ **Fase 3**: `packages/sifen-client` — CDC, firma XMLDSig (round-trip criptográfico verificado,
  incluida la detección de manipulación posterior a la firma), XML de los 5 tipos de DE activos
  (Factura, Autofactura, Nota de Crédito, Nota de Débito y Nota de Remisión Electrónica, verificados
  contra el Manual Técnico v150, capítulo 10.4), un validador propio de reglas de negocio
  (`validation/`: consistencia del CDC con los datos del documento, documentos asociados, totales),
  parsers de respuestas reales (`parsers/`: `siRecepDE`/`siConsDE`) y `mock-sifen` implementando esos
  dos servicios sobre HTTP (incluida la regla anti-reenvío). Probado de punta a punta
  (armado → firma → envío → parseo → consulta → reenvío) contra el contenedor real.
- ⏳ **Próximo**: cliente SOAP real contra SIFEN (Fase 4) y el resto de los servicios en `mock-sifen`
  (`siRecepLoteDE`, `siResultLoteDE`, `siRecepEvento`, `siConsRUC`; Fases 5 y 6).

## Desarrollo

Requiere Docker Desktop. No hace falta tener Node instalado en el host: todo corre en contenedores.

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
| Consola de MinIO | http://localhost:9001 |
| Postgres | localhost:5432 |
| Redis | localhost:6380 (puerto alternativo para no chocar con un Redis local; dentro del stack se usa `redis:6379`) |

### Base de datos

```bash
docker compose exec api pnpm --filter @sifen/database migrate
docker compose exec api pnpm --filter @sifen/database seed
```

El rol de aplicación `sifen_app` (sin privilegios de superuser, necesario para que Row-Level Security
se aplique; ver `docker/postgres/init/01-app-role.sql`) se crea solo en un volumen de Postgres nuevo.
Si ya tenías el volumen de una versión anterior, aplicalo a mano una vez:

```bash
docker compose exec -T postgres psql -U sifen -d sifen < docker/postgres/init/01-app-role.sql
```

### Tests

```bash
docker compose exec api pnpm turbo run test    # todos los paquetes
docker compose exec api pnpm --filter @sifen/sifen-client test
```

## Documentación de referencia SIFEN

La carpeta `docs/` contiene el Manual Técnico v150, guías operativas y ejemplos de XML publicados por
la DNIT. Son la fuente de verdad para todo `packages/sifen-client`: cualquier cambio ahí debe
verificarse contra el manual, no contra supuestos.

## Autor

**Miguel Villalba** — [mike.mavc27@gmail.com](mailto:mike.mavc27@gmail.com)

## Licencia

Este proyecto se distribuye bajo la [Licencia MIT](LICENSE).
