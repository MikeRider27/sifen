import { CdcInput, TipoContribuyente, TipoDocumentoElectronico, TipoEmision } from "@sifen/shared-types";
import { buildCdc } from "../cdc";
import { ValidationIssue } from "./types";

/** Forma mínima común a los 5 DTOs de entrada de DE — lo necesario para reconstruir el CdcInput. */
export interface DatosParaCdc {
  tipoDocumento: TipoDocumentoElectronico;
  tipoEmision: TipoEmision;
  fechaEmision: string;
  codigoSeguridad: string;
  emisor: { dRucEm: string; dDVEmi: string; iTipCont: TipoContribuyente };
  timbrado: { dEst: string; dPunExp: string; dNumDoc: string };
}

function toCdcInput(data: DatosParaCdc): CdcInput {
  return {
    tipoDocumento: data.tipoDocumento,
    rucEmisor: data.emisor.dRucEm,
    dvEmisor: data.emisor.dDVEmi,
    establecimiento: data.timbrado.dEst,
    puntoExpedicion: data.timbrado.dPunExp,
    numeroDocumento: data.timbrado.dNumDoc,
    tipoContribuyente: data.emisor.iTipCont,
    fechaEmision: data.fechaEmision,
    tipoEmision: data.tipoEmision,
    codigoSeguridad: data.codigoSeguridad,
  };
}

/**
 * Recalcula el CDC esperado a partir de los mismos datos de negocio que
 * viajan en el propio XML (emisor, timbrado, fecha, tipo de emisión, código
 * de seguridad) y lo compara contra el CDC efectivamente pasado al builder
 * (que es responsabilidad del caller, típicamente ya calculado antes vía
 * `buildCdc` para reservar la numeración). Sin este chequeo, un caller podría
 * firmar un XML cuyo `Id`/`dDVId` no corresponde a sus propios datos — SIFEN
 * lo rechazaría, pero preferimos detectarlo antes de gastar una firma.
 */
export function validateCdcMatchesData(cdc: string, data: DatosParaCdc): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (cdc.length !== 44) {
    issues.push({
      code: "CDC_LENGTH",
      message: `El CDC debe tener 44 dígitos (MT p.56), tiene ${cdc.length}`,
      path: "cdc",
    });
    return issues;
  }

  let expectedCdc: string;
  try {
    expectedCdc = buildCdc(toCdcInput(data));
  } catch (err) {
    issues.push({
      code: "CDC_RECOMPUTE_FAILED",
      message: `No se pudo recalcular el CDC esperado para validar consistencia: ${(err as Error).message}`,
      path: "cdc",
    });
    return issues;
  }

  if (expectedCdc !== cdc) {
    issues.push({
      code: "CDC_MISMATCH",
      message: `El CDC "${cdc}" no corresponde a los datos del documento (emisor/timbrado/fecha/tipoEmision/codigoSeguridad) — se esperaba "${expectedCdc}"`,
      path: "cdc",
    });
  }

  return issues;
}
