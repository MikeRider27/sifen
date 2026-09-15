/**
 * Puerto de transporte hacia SIFEN — implementado por `MockSifenTransport`
 * (Fase 3, este archivo) y más adelante por `SoapSifenTransport` (Fase 4,
 * cliente SOAP real con mTLS). El resto de la plataforma (api/worker) solo
 * depende de esta interfaz, nunca de la implementación concreta, para poder
 * correr igual en MOCK/TEST/PRODUCTION — ver plan §3 "packages/sifen-client".
 *
 * Cubre por ahora `submitDE` y `consultarDE` (los dos servicios que ya
 * ejercita el flujo de Factura Electrónica sync). `submitLote`,
 * `pollLoteResult`, `submitEvento` y `consultarRuc` se suman en las Fases
 * 5-6 cuando se construyan esos flujos.
 */
export interface SifenSubmitResult {
  ok: boolean;
  /** Número de protocolo devuelto por SIFEN al aceptar el envío (no es lo mismo que el CDC). */
  protocolNumber?: string;
  responseCode: number;
  responseMessage: string;
  rawResponseXml?: string;
}

export interface SifenTransport {
  /** siRecepDE — envío síncrono de un DE firmado (MT §9.1). */
  submitDE(signedXml: string, cdc: string): Promise<SifenSubmitResult>;

  /** siConsDE — consulta de un DE/DTE ya transmitido, por CDC (MT §9.4). */
  consultarDE(cdc: string): Promise<SifenSubmitResult>;
}
