/**
 * Enumeraciones basadas en el Manual Técnico SIFEN v150.
 * Los tipos de Documento Electrónico se guardan además como tabla de referencia
 * en base de datos (TipoDocumentoElectronico) para poder sumar códigos nuevos
 * (p.ej. los del Decreto 872/2023) sin requerir un release de este paquete.
 */

/** iTiDE — Tipo de Documento Electrónico (MT p.62, Tabla C002) */
export enum TipoDocumentoElectronico {
  FACTURA_ELECTRONICA = 1,
  FACTURA_EXPORTACION = 2, // Futuro en MT v150
  FACTURA_IMPORTACION = 3, // Futuro en MT v150
  AUTOFACTURA_ELECTRONICA = 4,
  NOTA_CREDITO_ELECTRONICA = 5,
  NOTA_DEBITO_ELECTRONICA = 6,
  NOTA_REMISION_ELECTRONICA = 7,
  COMPROBANTE_RETENCION = 8, // Futuro en MT v150
}

/** Tipos de DE activos y soportados en la Fase 3-6 del build (ver plan) */
export const TIPOS_DE_ACTIVOS: readonly TipoDocumentoElectronico[] = [
  TipoDocumentoElectronico.FACTURA_ELECTRONICA,
  TipoDocumentoElectronico.AUTOFACTURA_ELECTRONICA,
  TipoDocumentoElectronico.NOTA_CREDITO_ELECTRONICA,
  TipoDocumentoElectronico.NOTA_DEBITO_ELECTRONICA,
  TipoDocumentoElectronico.NOTA_REMISION_ELECTRONICA,
];

/** iTipEmi — Tipo de emisión (MT p.61) */
export enum TipoEmision {
  NORMAL = 1,
  CONTINGENCIA = 2,
}

/** iTipCont — Tipo de contribuyente (MT p.62) */
export enum TipoContribuyente {
  PERSONA_FISICA = 1,
  PERSONA_JURIDICA = 2,
}

/** Ambiente contra el cual opera el cliente SIFEN de un tenant */
export enum SifenEnvironment {
  MOCK = "MOCK",
  TEST = "TEST",
  PRODUCTION = "PRODUCTION",
}

/** Estado del ciclo de vida de un Documento Electrónico dentro de la plataforma */
export enum DocumentoEstado {
  DRAFT = "DRAFT",
  SIGNED = "SIGNED",
  QUEUED_SYNC = "QUEUED_SYNC",
  QUEUED_LOTE = "QUEUED_LOTE",
  SENT = "SENT",
  APROBADO = "APROBADO",
  APROBADO_CON_OBSERVACION = "APROBADO_CON_OBSERVACION",
  RECHAZADO = "RECHAZADO",
  CANCELADO = "CANCELADO",
  CONTINGENCIA_PENDIENTE = "CONTINGENCIA_PENDIENTE", // punto de extensión, ver plan §Contingencia
  ERROR = "ERROR",
}

/** Estado de un Lote (envío asíncrono por batch) */
export enum LoteEstado {
  BUILDING = "BUILDING",
  QUEUED_FOR_SUBMISSION = "QUEUED_FOR_SUBMISSION",
  SUBMITTED = "SUBMITTED",
  AWAITING_MIN_WAIT = "AWAITING_MIN_WAIT",
  POLLING = "POLLING",
  RESULT_READY = "RESULT_READY",
  RESULT_EXPIRED = "RESULT_EXPIRED",
  ERROR = "ERROR",
}

/** dTiGDE — Tipo de evento (MT p.121, Tabla J) */
export enum TipoEvento {
  CANCELACION = 1,
  INUTILIZACION = 2,
  ENDOSO = 3, // Futuro
  ACUSE = 10, // Futuro
  CONFORMIDAD = 11,
  DISCONFORMIDAD = 12,
  DESCONOCIMIENTO = 13,
  NOTIFICACION_RECEPCION = 14,
}

export enum OrigenEvento {
  EMISOR = "EMISOR",
  RECEPTOR = "RECEPTOR",
}

/** Estado del registro de idempotencia por CDC (ver plan §CdcLedger) */
export enum CdcLedgerEstado {
  NOT_SENT = "NOT_SENT",
  IN_FLIGHT = "IN_FLIGHT",
  APROBADO = "APROBADO",
  APROBADO_CON_OBS = "APROBADO_CON_OBS",
  RECHAZADO = "RECHAZADO",
  LOTE_EXPIRED_UNKNOWN = "LOTE_EXPIRED_UNKNOWN",
}

export enum CanalEnvio {
  SYNC = "SYNC",
  LOTE = "LOTE",
}

/** iAfecIVA — Afectación IVA (MT, grupo E) */
export enum AfectacionIva {
  GRAVADO_IVA = 1,
  EXONERADO = 2,
  EXENTO = 3,
  GRAVADO_PARCIAL = 4, // gravado parcial (IVA + exento en un mismo item)
}

/** iCondOpe — Condición de la operación (MT, grupo F) */
export enum CondicionOperacion {
  CONTADO = 1,
  CREDITO = 2,
}
