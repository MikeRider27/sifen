/**
 * Punto de entrada de @sifen/sifen-client.
 *
 * Implementado (Fase 3 en progreso, ver plan de arquitectura):
 *  - cdc/                construcción del CDC + dígito verificador módulo 11
 *  - xml/builders         XML de Factura Electrónica (iTiDE=1) sin firmar
 *  - signing              firma XMLDSig enveloped sobre el CDC
 *  - ports/SifenTransport  interfaz de transporte (submitDE, consultarDE)
 *  - soap/transport        MockSifenTransport — doble en memoria para dev/tests
 *
 * Pendiente (siguientes iteraciones de la Fase 3-4, ver plan):
 *  - xml/builders     el resto de tipos de DE (Autofactura, NC, ND, NR)
 *  - xml/parsers      parseo de respuestas SOAP reales
 *  - soap             SoapSifenTransport (cliente SOAP + mTLS, Fase 4)
 *  - environments     URLs de test/producción por ambiente
 */
export * from "./cdc";
export * from "./xml/builders";
export * from "./signing";
export * from "./ports";
export * from "./soap/transport";
