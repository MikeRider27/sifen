import {
  AfectacionIva as PrismaAfectacionIva,
  CondicionOperacion as PrismaCondicionOperacion,
  TipoContribuyente as PrismaTipoContribuyente,
} from "@sifen/database";
import {
  AfectacionIva as SifenAfectacionIva,
  CondicionOperacion as SifenCondicionOperacion,
  TipoContribuyente as SifenTipoContribuyente,
} from "@sifen/shared-types";

/**
 * La base guarda enums legibles (strings) por claridad en queries/reportes;
 * el XML de SIFEN exige los códigos numéricos del manual. Esta es la única
 * traducción entre ambos mundos — todo lo demás en `documentos.service.ts`
 * asume que emisor/receptor ya vienen en forma SIFEN (ver `emisorSnapshot`/
 * `clienteSnapshot`, que se construyen ya convertidos al crear el documento).
 */
export const AFECTACION_IVA_TO_SIFEN: Record<PrismaAfectacionIva, SifenAfectacionIva> = {
  GRAVADO_IVA: SifenAfectacionIva.GRAVADO_IVA,
  EXONERADO: SifenAfectacionIva.EXONERADO,
  EXENTO: SifenAfectacionIva.EXENTO,
  GRAVADO_PARCIAL: SifenAfectacionIva.GRAVADO_PARCIAL,
};

export const CONDICION_OPERACION_TO_SIFEN: Record<PrismaCondicionOperacion, SifenCondicionOperacion> = {
  CONTADO: SifenCondicionOperacion.CONTADO,
  CREDITO: SifenCondicionOperacion.CREDITO,
};

export const TIPO_CONTRIBUYENTE_TO_SIFEN: Record<PrismaTipoContribuyente, SifenTipoContribuyente> = {
  PERSONA_FISICA: SifenTipoContribuyente.PERSONA_FISICA,
  PERSONA_JURIDICA: SifenTipoContribuyente.PERSONA_JURIDICA,
};
