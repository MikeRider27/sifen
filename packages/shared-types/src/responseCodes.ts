/**
 * Rangos de códigos de respuesta de SIFEN (MT §12.1, p.146-150).
 * Permite categorizar un código numérico sin comparar strings de mensajes,
 * para que el worker/API decidan reintentar vs. terminar sin adivinar.
 */
export enum SifenResponseCategory {
  TLS_CERTIFICATE = "TLS_CERTIFICATE", // 0000-0099
  WS_INPUT_SCHEMA = "WS_INPUT_SCHEMA", // 0100-0119
  SIGNING_CERTIFICATE = "SIGNING_CERTIFICATE", // 0120-0139
  SIGNATURE_VALIDATION = "SIGNATURE_VALIDATION", // 0140-0159
  GENERIC_WS_INPUT = "GENERIC_WS_INPUT", // 0160-0179 (incl. 0160 XML malformado)
  GENERIC_CALL_CONTROL = "GENERIC_CALL_CONTROL", // 0180-0199
  RECEPCION_DE = "RECEPCION_DE", // 0200-0269
  RECEPCION_LOTE = "RECEPCION_LOTE", // 0270-0359
  RESULTADO_LOTE = "RESULTADO_LOTE", // 0360-0399
  CONSULTA_DE = "CONSULTA_DE", // 0400-0459
  CONSULTA_RUC = "CONSULTA_RUC", // 0500-0599
  RECEPCION_EVENTO = "RECEPCION_EVENTO", // 0600-0999
  VALIDACION_CAMPO_DE = "VALIDACION_CAMPO_DE", // 1000-2599
  VALIDACION_EVENTO = "VALIDACION_EVENTO", // 4000-4399
  UNKNOWN = "UNKNOWN",
}

const RANGES: Array<[number, number, SifenResponseCategory]> = [
  [0, 99, SifenResponseCategory.TLS_CERTIFICATE],
  [100, 119, SifenResponseCategory.WS_INPUT_SCHEMA],
  [120, 139, SifenResponseCategory.SIGNING_CERTIFICATE],
  [140, 159, SifenResponseCategory.SIGNATURE_VALIDATION],
  [160, 179, SifenResponseCategory.GENERIC_WS_INPUT],
  [180, 199, SifenResponseCategory.GENERIC_CALL_CONTROL],
  [200, 269, SifenResponseCategory.RECEPCION_DE],
  [270, 359, SifenResponseCategory.RECEPCION_LOTE],
  [360, 399, SifenResponseCategory.RESULTADO_LOTE],
  [400, 459, SifenResponseCategory.CONSULTA_DE],
  [500, 599, SifenResponseCategory.CONSULTA_RUC],
  [600, 999, SifenResponseCategory.RECEPCION_EVENTO],
  [1000, 2599, SifenResponseCategory.VALIDACION_CAMPO_DE],
  [4000, 4399, SifenResponseCategory.VALIDACION_EVENTO],
];

export function categorizeSifenResponseCode(code: number): SifenResponseCategory {
  const match = RANGES.find(([min, max]) => code >= min && code <= max);
  return match ? match[2] : SifenResponseCategory.UNKNOWN;
}

/** Códigos puntuales usados directamente en la lógica de negocio (no solo logging) */
export const SifenCode = {
  XML_MALFORMADO: 160,
  DE_ACEPTADO: 260,
  LOTE_RECIBIDO: 300,
  LOTE_NO_ENCOLADO: 301,
  LOTE_TIPOS_MIXTOS: 363,
  LOTE_INEXISTENTE: 360,
  LOTE_EN_PROCESO: 361,
  LOTE_CONCLUIDO: 362,
  LOTE_CONSULTA_EXPIRADA: 364,
  DE_CDC_INEXISTENTE: 420,
  DE_SIN_PERMISO: 421,
  DE_ENCONTRADO: 422,
  RUC_NO_EXISTE: 500,
  RUC_SIN_PERMISO: 501,
  RUC_ENCONTRADO: 502,
} as const;

/** Resultado terminal de aprobación de SIFEN (dEstRes: A / AO / R — MT §12.1) */
export enum SifenResultadoAprobacion {
  APROBADO = "A",
  APROBADO_CON_OBSERVACION = "AO",
  RECHAZADO = "R",
}
