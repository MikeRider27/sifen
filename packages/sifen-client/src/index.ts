/**
 * Punto de entrada de @sifen/sifen-client.
 *
 * Implementado (Fase 3 en progreso, ver plan de arquitectura):
 *  - cdc/                construcción del CDC + dígito verificador módulo 11
 *  - xml/builders         XML de los 5 tipos de DE activos (Factura, Autofactura,
 *                         Nota de Crédito, Nota de Débito, Nota de Remisión) sin firmar
 *  - validation           reglas de negocio del manual no expresables en el schema Zod
 *                         (consistencia de CDC, documento asociado, totales)
 *  - signing              firma XMLDSig enveloped sobre el CDC
 *  - ports/SifenTransport  interfaz de transporte (submitDE, consultarDE)
 *  - soap/transport        MockSifenTransport — doble en memoria para dev/tests
 *  - parsers               respuesta XML real de siRecepDE/siConsDE -> SifenSubmitResult
 *
 * Pendiente (siguientes iteraciones de la Fase 3-4, ver plan):
 *  - soap             SoapSifenTransport (cliente SOAP + mTLS, Fase 4)
 *  - environments     URLs de test/producción por ambiente
 *  - validación XSD real: no hay un XSD v150 vigente en docs/ (ver validation/types.ts)
 */
export * from "./cdc";
export * from "./xml/builders";
export * from "./validation";
export * from "./signing";
export * from "./ports";
export * from "./soap/transport";
export * from "./parsers";
