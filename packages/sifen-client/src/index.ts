/**
 * Punto de entrada de @sifen/sifen-client.
 *
 * Implementado (Fase 3 en progreso, ver plan de arquitectura):
 *  - cdc/            construcción del CDC + dígito verificador módulo 11
 *
 * Pendiente (siguientes iteraciones de la Fase 3, ver plan):
 *  - xml/builders     construcción del XML del DE por tipo de documento
 *  - signing          firma XMLDSig enveloped sobre el CDC
 *  - soap             cliente SOAP + transporte mTLS + implementación mock
 *  - environments     URLs de test/producción por ambiente
 */
export * from "./cdc";
