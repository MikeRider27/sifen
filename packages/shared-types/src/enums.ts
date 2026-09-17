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

/**
 * iMotEmi — Motivo de emisión de Nota de Crédito/Débito (MT p.77, grupo
 * gCamNCDE/E401). El manual presenta una única tabla de códigos compartida
 * por NC (iTiDE=5) y ND (iTiDE=6), sin restringir códigos a un tipo u otro.
 */
export enum MotivoEmisionNotaCreditoDebito {
  DEVOLUCION_Y_AJUSTE_DE_PRECIOS = 1,
  DEVOLUCION = 2,
  DESCUENTO = 3,
  BONIFICACION = 4,
  CREDITO_INCOBRABLE = 5,
  RECUPERO_DE_COSTO = 6,
  RECUPERO_DE_GASTO = 7,
  AJUSTE_DE_PRECIO = 8,
}

/** iTipDocAso — Tipo de documento asociado referenciado (MT p.108, grupo gCamDEAsoc/H002) */
export enum TipoDocumentoAsociado {
  ELECTRONICO = 1,
  IMPRESO = 2,
  CONSTANCIA_ELECTRONICA = 3,
}

/** iTipoDocAso — Tipo del documento impreso asociado (MT p.108, H009), usado cuando H002=2 */
export enum TipoDocumentoImpresoAsociado {
  FACTURA = 1,
  NOTA_CREDITO = 2,
  NOTA_DEBITO = 3,
  NOTA_REMISION = 4,
  COMPROBANTE_RETENCION = 5,
}

/** iMotEmiNR — Motivo de emisión de Nota de Remisión (MT p.78-79, grupo gCamNRE/E501) */
export enum MotivoEmisionNotaRemision {
  TRASLADO_POR_VENTA = 1,
  TRASLADO_POR_CONSIGNACION = 2,
  EXPORTACION = 3,
  TRASLADO_POR_COMPRA = 4,
  IMPORTACION = 5,
  TRASLADO_POR_DEVOLUCION = 6,
  TRASLADO_ENTRE_LOCALES_DE_LA_EMPRESA = 7,
  TRASLADO_DE_BIENES_POR_TRANSFORMACION = 8,
  TRASLADO_DE_BIENES_POR_REPARACION = 9,
  TRASLADO_POR_EMISOR_MOVIL = 10,
  EXHIBICION_O_DEMOSTRACION = 11,
  PARTICIPACION_EN_FERIAS = 12,
  TRASLADO_DE_ENCOMIENDA = 13,
  DECOMISO = 14,
  OTRO = 99,
}

/** iRespEmiNR — Responsable de la emisión de la Nota de Remisión (MT p.78, E503) */
export enum ResponsableEmisionNotaRemision {
  EMISOR_DE_LA_FACTURA = 1,
  POSEEDOR_DE_LA_FACTURA_Y_BIENES = 2,
  EMPRESA_TRANSPORTISTA = 3,
  DESPACHANTE_DE_ADUANAS = 4,
  AGENTE_DE_TRANSPORTE_O_INTERMEDIARIO = 5,
}

/** iTipTrans — Tipo de transporte (MT p.95, gTransp/E901) */
export enum TipoTransporte {
  PROPIO = 1,
  TERCERO = 2,
}

/** iModTrans — Modalidad de transporte (MT p.95, gTransp/E903) */
export enum ModalidadTransporte {
  TERRESTRE = 1,
  FLUVIAL = 2,
  AEREO = 3,
  MULTIMODAL = 4,
}

/** iRespFlete — Responsable del flete (MT p.95, gTransp/E905) */
export enum ResponsableFlete {
  EMISOR_FE = 1,
  RECEPTOR_FE = 2,
  TERCERO = 3,
  AGENTE_INTERMEDIARIO = 4,
  TRANSPORTE_PROPIO = 5,
}

/** iNatTrans — Naturaleza del transportista (MT p.100, gCamTrans) */
export enum NaturalezaTransportista {
  CONTRIBUYENTE = 1,
  NO_CONTRIBUYENTE = 2,
}

/** iNatVen — Naturaleza del vendedor en una Autofactura (MT p.75, gCamAE/E301) */
export enum NaturalezaVendedorAutofactura {
  NO_CONTRIBUYENTE = 1,
  EXTRANJERO = 2,
}
