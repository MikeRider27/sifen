import { Injectable, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { loadEnv } from "@sifen/config";
import { Prisma, PrismaClient } from "@sifen/database";

/**
 * Además del cliente Prisma normal, expone `withTenant`/`withUser`: toda
 * tabla tenant-scoped tiene Row-Level Security (ver migración `enable_rls`),
 * así que cualquier consulta que la toque DEBE pasar por acá primero — si
 * no, Postgres devuelve cero filas en vez de datos de otro tenant (falla
 * cerrado). Ver plan §2 "Modelo de datos — multi-tenancy".
 *
 * Se conecta con APP_DATABASE_URL (rol `sifen_app`, sin privilegios de
 * superuser) en vez de DATABASE_URL (rol owner que usa `prisma migrate`),
 * porque Postgres nunca aplica RLS a un superuser — con ese rol, la política
 * sería letra muerta. Ver docker/postgres/init/01-app-role.sql.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    super({ datasources: { db: { url: loadEnv().APP_DATABASE_URL } } });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  /** Fija app.tenant_id para la transacción y ejecuta `fn` con ese contexto. */
  async withTenant<T>(tenantId: string, fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return this.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.tenant_id', ${tenantId}, true)`;
      return fn(tx);
    });
  }

  /** Fija app.user_id — usado solo por consultas que cruzan tenants filtrando por el usuario actual (p.ej. "mis empresas"). */
  async withUser<T>(userId: string, fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return this.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.user_id', ${userId}, true)`;
      return fn(tx);
    });
  }
}
