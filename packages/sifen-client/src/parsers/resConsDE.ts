import { DOMParser } from "@xmldom/xmldom";
import { SifenCode } from "@sifen/shared-types";
import { SifenSubmitResult } from "../ports/SifenTransport";
import { firstElementText, SifenResponseParseError } from "./types";

/**
 * Parsea la respuesta de `siConsDE` (consulta de un DE por CDC) — Schema XML
 * 10 "resConsDE_v150.xsd" (MT p.51). Estructuralmente distinta de la
 * respuesta de `siRecepDE`: la raíz es `rResEnviConsDe` con `dCodRes`/
 * `dMsgRes` planos (sin `gResProc`/`dEstRes`), y solo trae el contenedor
 * `xContenDE` (con `dProtAut`, el número de transacción original) cuando
 * `dCodRes = 0422` (DE_ENCONTRADO, MT p.51: "Existe solamente si dCodRes =
 * 0422") — cualquier otro código (p.ej. 0420 CDC inexistente) significa que
 * no hay DE que devolver.
 */
export function parseResConsDE(xml: string): SifenSubmitResult {
  const doc = new DOMParser().parseFromString(xml, "text/xml");

  const root = doc.getElementsByTagName("rResEnviConsDe")[0];
  if (!root) {
    throw new SifenResponseParseError("parseResConsDE: no se encontró <rResEnviConsDe> en la respuesta de SIFEN", xml);
  }

  const dCodRes = firstElementText(doc, "dCodRes");
  const dMsgRes = firstElementText(doc, "dMsgRes");
  if (!dCodRes || !dMsgRes) {
    throw new SifenResponseParseError("parseResConsDE: faltan dCodRes/dMsgRes en la respuesta de SIFEN", xml);
  }

  const codigo = Number(dCodRes);
  const dProtAut = codigo === SifenCode.DE_ENCONTRADO ? firstElementText(doc, "dProtAut") : undefined;

  return {
    ok: codigo === SifenCode.DE_ENCONTRADO,
    protocolNumber: dProtAut,
    responseCode: codigo,
    responseMessage: dMsgRes,
    rawResponseXml: xml,
  };
}
