-- Row-Level Security como segunda capa de aislamiento por tenant (ver plan
-- de arquitectura §2 "Modelo de datos — multi-tenancy"), reforzando el
-- filtrado por tenantId que ya hace la capa de aplicación.
--
-- Se usa FORCE ROW LEVEL SECURITY para que la política aplique incluso al
-- dueño de la tabla (la única conexión de Postgres que usa este stack) — así
-- no hace falta un rol de base de datos separado. Como contrapartida, TODO
-- el código de la app debe fijar `app.tenant_id` (o `app.user_id` para
-- tenant_memberships) antes de tocar estas tablas, usando
-- PrismaService.withTenant()/withUser() (ver apps/api/src/prisma/prisma.service.ts).
-- Si una consulta no pasa por ahí, Postgres le devuelve CERO filas en vez de
-- datos de otro tenant — falla cerrado, no abierto.
--
-- Tablas sin tenantId directo (documento_items, documento_totales,
-- evento_inutilizacion_rangos, lote_miembros) quedan pendientes de una
-- decisión de diseño (¿denormalizar tenantId o aceptar que su aislamiento
-- depende enteramente del padre?) para cuando se construya el módulo de
-- Documentos — no se tocan en esta migración.

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'tenant_actividades_economicas',
    'tenant_certificates',
    'tenant_cscs',
    'api_keys',
    'timbrados',
    'establecimientos',
    'puntos_expedicion',
    'numeracion_ranges',
    'clientes',
    'productos',
    'documentos_electronicos',
    'eventos',
    'lotes',
    'cdc_ledger'
  ]
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    -- "tenantId" es TEXT (Prisma String @default(uuid()) no usa el tipo nativo uuid de Postgres),
    -- así que se compara como texto, sin cast a ::uuid.
    EXECUTE format(
      'CREATE POLICY tenant_isolation ON %I USING ("tenantId" = NULLIF(current_setting(''app.tenant_id'', true), '''')) WITH CHECK ("tenantId" = NULLIF(current_setting(''app.tenant_id'', true), ''''))',
      t
    );
  END LOOP;
END
$$;

-- tenant_memberships es especial: un usuario necesita poder listar SUS
-- membresías a través de todos sus tenants (endpoint "mis empresas") sin
-- conocer de antemano un tenant activo, así que la política acepta también
-- coincidencia por userId además de por tenantId.
ALTER TABLE tenant_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_memberships FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON tenant_memberships
  USING (
    "tenantId" = NULLIF(current_setting('app.tenant_id', true), '')
    OR "userId" = NULLIF(current_setting('app.user_id', true), '')
  )
  WITH CHECK ("tenantId" = NULLIF(current_setting('app.tenant_id', true), ''));
