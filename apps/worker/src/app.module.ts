import { Module } from "@nestjs/common";

/**
 * Procesadores BullMQ (de-sync-submit, lote-build-submit, lote-poll,
 * evento-submit, kude-render, webhook-dispatch) se suman en las Fases 4-8
 * del plan, una vez que exista `sifen-client` completo y credenciales de
 * SIFEN test. Este módulo raíz queda vacío a propósito hasta entonces.
 */
@Module({})
export class AppModule {}
