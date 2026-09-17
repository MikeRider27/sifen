import { DOMParser } from "@xmldom/xmldom";
import { SifenSubmitResult } from "../ports/SifenTransport";
import { firstElementText, SifenResponseParseError } from "./types";

/**
 * Parsea la respuesta de `siRecepDE` (envío síncrono de un DE) — Schema XML 4
 * "ProtProcesDE_v150.xsd" (MT p.46), típicamente envuelto en
 * `rRetEnviDe/xProtDe` (Schema XML 3, MT p.45-46). Acepta el XML completo del
 * sobre o directamente el `<rProtDe>` — no nos atamos a cómo el cliente SOAP
 * termine deserializando la respuesta.
 *
 * `gResProc` puede repetirse hasta 100 veces (varios mensajes para el mismo
 * resultado); tomamos el primero para `responseCode`/`responseMessage`, que
 * es el caso normal (1 solo mensaje) documentado en el ejemplo del manual.
 * `dEstRes` ("Aprobado" / "Aprobado con observación" / "Rechazado") es lo que
 * define `ok`, no el código puntual — un mismo dCodRes de observación todavía
 * cuenta como aceptado por SIFEN.
 */
export function parseProtProcesDE(xml: string): SifenSubmitResult {
  const doc = new DOMParser().parseFromString(xml, "text/xml");

  const rProtDe = doc.getElementsByTagName("rProtDe")[0];
  if (!rProtDe) {
    throw new SifenResponseParseError("parseProtProcesDE: no se encontró <rProtDe> en la respuesta de SIFEN", xml);
  }

  const dEstRes = firstElementText(doc, "dEstRes");
  const dProtAut = firstElementText(doc, "dProtAut");
  const dCodRes = firstElementText(doc, "dCodRes");
  const dMsgRes = firstElementText(doc, "dMsgRes");

  if (!dCodRes || !dMsgRes) {
    throw new SifenResponseParseError(
      "parseProtProcesDE: faltan dCodRes/dMsgRes dentro de gResProc en la respuesta de SIFEN",
      xml,
    );
  }

  return {
    ok: dEstRes !== "Rechazado",
    protocolNumber: dProtAut,
    responseCode: Number(dCodRes),
    responseMessage: dMsgRes,
    rawResponseXml: xml,
  };
}
