-- El rol POSTGRES_USER por defecto de la imagen oficial de Postgres es
-- SUPERUSER, y Postgres nunca aplica Row-Level Security a superusuarios —
-- ni siquiera con FORCE ROW LEVEL SECURITY (ver migración `enable_rls` en
-- packages/database). Por eso la app corre con este rol aparte, sin
-- privilegios de superusuario, mientras que las migraciones (prisma migrate)
-- siguen usando el rol owner/superuser vía DATABASE_URL.
--
-- Solo corre automáticamente en un volumen de Postgres nuevo/vacío
-- (docker-entrypoint-initdb.d). Si ya tenías el stack corriendo, hay que
-- aplicarlo a mano una vez (ver README).
--
-- Contraseña de desarrollo — en producción esto se reemplaza por un secreto real.
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'sifen_app') THEN
    CREATE ROLE sifen_app LOGIN PASSWORD 'sifen_app_dev_pw';
  END IF;
END
$$;

GRANT CONNECT ON DATABASE sifen TO sifen_app;
GRANT USAGE ON SCHEMA public TO sifen_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO sifen_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO sifen_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO sifen_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO sifen_app;
