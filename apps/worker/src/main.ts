import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import Redis from "ioredis";
import { loadEnv } from "@sifen/config";
import { AppModule } from "./app.module";

async function bootstrap() {
  const env = loadEnv();
  await NestFactory.createApplicationContext(AppModule);

  // Chequeo de arranque: confirma que Redis (backing store de BullMQ) es
  // alcanzable antes de declarar el worker listo. Las colas reales se
  // registran en app.module.ts a partir de la Fase 4.
  const redis = new Redis(env.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1 });
  await redis.connect();
  await redis.ping();
  await redis.quit();

  // eslint-disable-next-line no-console
  console.log(`[worker] iniciado (ambiente: ${env.NODE_ENV}) — Redis OK, sin colas registradas todavía`);
}

bootstrap().catch((err) => {
  // eslint-disable-next-line no-console
  console.error("[worker] error de arranque:", err);
  process.exit(1);
});
