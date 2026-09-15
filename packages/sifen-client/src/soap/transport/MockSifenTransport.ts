import { randomUUID } from "node:crypto";
import { SifenCode } from "@sifen/shared-types";
import { verifyDocumentoElectronicoSignature } from "../../signing";
import { SifenSubmitResult, SifenTransport } from "../../ports/SifenTransport";

export interface MockSifenTransportOptions {
  /** Fuerza el rechazo de CDCs específicos, para testear el camino de error sin depender de datos inválidos reales. */
  forceReject?: (cdc: string) => boolean;
}

/**
 * Transporte en memoria para desarrollo/tests — no hace ninguna llamada de
 * red. Simula lo mínimo que un consumidor (api/worker) necesita para
 * ejercitar el flujo completo sin credenciales de SIFEN: valida que la
 * firma sea cripto-consistente (no valida cadena de confianza, eso lo hace
 * SIFEN real) y guarda un registro en memoria para que `consultarDE`
 * devuelva algo coherente después de un `submitDE`.
 *
 * OJO: esto es un doble de prueba, no una reimplementación de las reglas de
 * negocio de SIFEN (no valida XSD, no verifica duplicados de CDC entre
 * llamadas, no aplica las ventanas de tiempo del manual). Sirve para
 * desarrollo local y para los tests de integración de la Fase 3-4, no como
 * sustituto de certificar contra el ambiente de test real (Fase 4).
 */
export class MockSifenTransport implements SifenTransport {
  private readonly submitted = new Map<string, SifenSubmitResult>();

  constructor(private readonly options: MockSifenTransportOptions = {}) {}

  async submitDE(signedXml: string, cdc: string): Promise<SifenSubmitResult> {
    if (this.submitted.has(cdc)) {
      // Mismo espíritu que la regla real (Guía de Mejores Prácticas p.6-7): no reprocesar un CDC ya conocido.
      return this.submitted.get(cdc)!;
    }

    if (!verifyDocumentoElectronicoSignature(signedXml)) {
      const result: SifenSubmitResult = {
        ok: false,
        responseCode: 140, // rango "validación de firma digital", MT §12.1
        responseMessage: "La firma digital del DE no es válida",
      };
      this.submitted.set(cdc, result);
      return result;
    }

    if (this.options.forceReject?.(cdc)) {
      const result: SifenSubmitResult = {
        ok: false,
        responseCode: 160,
        responseMessage: "Rechazo forzado por configuración del mock (uso en tests)",
      };
      this.submitted.set(cdc, result);
      return result;
    }

    const result: SifenSubmitResult = {
      ok: true,
      protocolNumber: randomUUID(),
      responseCode: SifenCode.DE_ACEPTADO,
      responseMessage: "DE aceptado satisfactoriamente",
    };
    this.submitted.set(cdc, result);
    return result;
  }

  async consultarDE(cdc: string): Promise<SifenSubmitResult> {
    const previous = this.submitted.get(cdc);
    if (!previous) {
      return { ok: false, responseCode: SifenCode.DE_CDC_INEXISTENTE, responseMessage: "CDC inexistente" };
    }
    return previous;
  }
}
