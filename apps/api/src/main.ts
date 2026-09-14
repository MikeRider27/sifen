import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { loadEnv } from "@sifen/config";
import { AppModule } from "./app.module";

async function bootstrap() {
  const env = loadEnv();
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  await app.listen(env.PORT);
  // eslint-disable-next-line no-console
  console.log(`[api] escuchando en :${env.PORT} (ambiente: ${env.NODE_ENV})`);
}

bootstrap();
