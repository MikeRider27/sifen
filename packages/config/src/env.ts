import { z } from "zod";

/**
 * Esquema único de variables de entorno, compartido por apps/api y apps/worker,
 * para que falte-rápido en el arranque en vez de fallar más tarde con un
 * error críptico al primer intento de uso (p.ej. al primer envío a SIFEN).
 */
export const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().default(3000),

  // Rol owner/superuser — solo lo usa `prisma migrate`, nunca el runtime de la app
  // (Postgres jamás aplica Row-Level Security a un superuser, ver migración `enable_rls`).
  DATABASE_URL: z.string().min(1),
  // Rol sin privilegios de superuser que sí respeta RLS — el que usa PrismaService en runtime.
  APP_DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),

  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default("1h"),

  // Clave maestra (KEK) para cifrado de sobre de certificados/CSC por tenant —
  // 32 bytes en hex (64 caracteres). Generar con:
  //   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  // En dev: valor fijo en .env. En producción: inyectada vía Docker secret / KMS.
  SECRETS_MASTER_KEY: z
    .string()
    .regex(/^[0-9a-fA-F]{64}$/, "debe ser una clave hex de 32 bytes (64 caracteres)"),

  S3_ENDPOINT: z.string().min(1),
  S3_REGION: z.string().default("us-east-1"),
  S3_BUCKET: z.string().min(1),
  S3_ACCESS_KEY: z.string().min(1),
  S3_SECRET_KEY: z.string().min(1),
  S3_FORCE_PATH_STYLE: z.coerce.boolean().default(true),

  // URLs base de los web services SIFEN por ambiente (MOCK siempre apunta al
  // servicio mock-sifen de docker-compose; TEST/PRODUCTION se completan al
  // avanzar a la Fase 4 del plan).
  SIFEN_MOCK_BASE_URL: z.string().min(1),
  SIFEN_TEST_BASE_URL: z.string().optional(),
  SIFEN_PRODUCTION_BASE_URL: z.string().optional(),
});

export type Env = z.infer<typeof EnvSchema>;

let cachedEnv: Env | undefined;

/** Valida process.env una sola vez por proceso; lanza con detalle si falta algo. */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  if (cachedEnv) return cachedEnv;

  const result = EnvSchema.safeParse(source);
  if (!result.success) {
    const details = result.error.issues.map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`).join("\n");
    throw new Error(`Variables de entorno inválidas o faltantes:\n${details}`);
  }

  cachedEnv = result.data;
  return cachedEnv;
}
