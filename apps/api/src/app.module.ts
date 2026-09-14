import { Module } from "@nestjs/common";
import { HealthModule } from "./health/health.module";

/**
 * Módulos de negocio (tenants, auth, documentos, eventos, lotes, ...) se
 * suman incrementalmente por fase — ver plan de arquitectura §7 (API) y §8
 * (fases de construcción). Este módulo raíz solo trae Health por ahora.
 */
@Module({
  imports: [HealthModule],
})
export class AppModule {}
