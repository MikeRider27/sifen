import { DocumentoAsociadoDto, TipoDocumentoAsociado } from "@sifen/shared-types";
import { ValidationIssue } from "./types";

/**
 * `gCamDEAsoc` (MT p.108-109) tiene tres ramas mutuamente excluyentes según
 * `iTipDocAso`, cada una con su propio subconjunto de campos obligatorios.
 * Zod no puede expresar "obligatorio si X=1, otro campo si X=2" dentro de un
 * único objeto sin un discriminated union por separado — acá lo validamos
 * a mano contra el texto del manual (H004: obligatorio si H002=1).
 */
export function validateDocumentoAsociado(asoc: DocumentoAsociadoDto, index: number): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const path = `documentosAsociados[${index}]`;

  if (asoc.iTipDocAso === TipoDocumentoAsociado.ELECTRONICO) {
    if (!asoc.dCdCDERef) {
      issues.push({
        code: "DOC_ASOCIADO_CDC_FALTANTE",
        message: "gCamDEAsoc: dCdCDERef es obligatorio cuando iTipDocAso=1 (Electrónico) — MT p.108, regla H004",
        path: `${path}.dCdCDERef`,
      });
    } else if (asoc.dCdCDERef.length !== 44) {
      issues.push({
        code: "DOC_ASOCIADO_CDC_LONGITUD",
        message: `gCamDEAsoc: dCdCDERef debe tener 44 dígitos, tiene ${asoc.dCdCDERef.length}`,
        path: `${path}.dCdCDERef`,
      });
    }
  } else if (asoc.iTipDocAso === TipoDocumentoAsociado.IMPRESO) {
    if (!asoc.dNTimDI || !asoc.dEstDocAso || !asoc.dPExpDocAso || !asoc.dNumDocAso) {
      issues.push({
        code: "DOC_ASOCIADO_IMPRESO_INCOMPLETO",
        message:
          "gCamDEAsoc: dNTimDI, dEstDocAso, dPExpDocAso y dNumDocAso son obligatorios cuando iTipDocAso=2 (Impreso) — MT p.108",
        path,
      });
    }
  } else if (asoc.iTipDocAso === TipoDocumentoAsociado.CONSTANCIA_ELECTRONICA) {
    if (asoc.iTipCons === undefined || !asoc.dNumCons) {
      issues.push({
        code: "DOC_ASOCIADO_CONSTANCIA_INCOMPLETA",
        message: "gCamDEAsoc: iTipCons y dNumCons son obligatorios cuando iTipDocAso=3 (Constancia) — MT p.108",
        path,
      });
    }
  }

  return issues;
}

export function validateDocumentosAsociados(asociados: DocumentoAsociadoDto[]): ValidationIssue[] {
  return asociados.flatMap((asoc, index) => validateDocumentoAsociado(asoc, index));
}
