import { Module } from "@nestjs/common";
import { ApiKeysModule } from "./api-keys/api-keys.module";
import { AuthModule } from "./auth/auth.module";
import { CertificatesModule } from "./certificates/certificates.module";
import { ClientesModule } from "./clientes/clientes.module";
import { CscModule } from "./csc/csc.module";
import { DocumentosModule } from "./documentos/documentos.module";
import { HealthModule } from "./health/health.module";
import { MembersModule } from "./members/members.module";
import { PrismaModule } from "./prisma/prisma.module";
import { SecretsModule } from "./secrets/secrets.module";
import { TenantsModule } from "./tenants/tenants.module";
import { TimbradosModule } from "./timbrados/timbrados.module";

/**
 * Módulos de negocio (eventos, lotes, ...) se suman incrementalmente por
 * fase — ver plan de arquitectura §7 (API) y §8 (fases de construcción).
 * Fase 1 (auth, tenants, certificados/CSC, miembros, API keys, timbrados) y
 * Fase 2 (CRUD de Documentos hasta SIGNED, sin tocar SIFEN) ya cerradas.
 */
@Module({
  imports: [
    PrismaModule,
    SecretsModule,
    HealthModule,
    AuthModule,
    TenantsModule,
    CertificatesModule,
    CscModule,
    MembersModule,
    ApiKeysModule,
    TimbradosModule,
    ClientesModule,
    DocumentosModule,
  ],
})
export class AppModule {}
