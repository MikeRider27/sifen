import { describe, expect, it } from "vitest";
import { SifenCode } from "@sifen/shared-types";
import { parseProtProcesDE, parseResConsDE, SifenResponseParseError } from "../parsers";

describe("parseProtProcesDE (siRecepDE, Schema XML 4 ProtProcesDE_v150.xsd, MT p.46)", () => {
  it("parsea una respuesta Aprobado con número de transacción y código 0260", () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rRetEnviDe>
  <xProtDe>
    <rProtDe Id="0100000000000000000000000000000000000000000">
      <dFecProc>2026-05-07-15:04:00</dFecProc>
      <dDigVal>abc123==</dDigVal>
      <gResProc>
        <dEstRes>Aprobado</dEstRes>
        <dProtAut>1234567890</dProtAut>
        <dCodRes>0260</dCodRes>
        <dMsgRes>Autorizado</dMsgRes>
      </gResProc>
    </rProtDe>
  </xProtDe>
</rRetEnviDe>`;

    const result = parseProtProcesDE(xml);

    expect(result).toEqual({
      ok: true,
      protocolNumber: "1234567890",
      responseCode: SifenCode.DE_ACEPTADO,
      responseMessage: "Autorizado",
      rawResponseXml: xml,
    });
  });

  it("marca ok=false cuando dEstRes es Rechazado, aunque venga sin dProtAut", () => {
    const xml = `<rProtDe>
      <dFecProc>2026-05-07-15:04:00</dFecProc>
      <gResProc>
        <dEstRes>Rechazado</dEstRes>
        <dCodRes>0160</dCodRes>
        <dMsgRes>XML mal formado</dMsgRes>
      </gResProc>
    </rProtDe>`;

    const result = parseProtProcesDE(xml);

    expect(result.ok).toBe(false);
    expect(result.protocolNumber).toBeUndefined();
    expect(result.responseCode).toBe(160);
  });

  it("lanza SifenResponseParseError si no hay <rProtDe> en la respuesta", () => {
    expect(() => parseProtProcesDE("<soap:Fault>algo raro</soap:Fault>")).toThrow(SifenResponseParseError);
  });
});

describe("parseResConsDE (siConsDE, Schema XML 10 resConsDE_v150.xsd, MT p.51)", () => {
  it("marca ok=true y expone dProtAut solo cuando dCodRes=0422 (DE_ENCONTRADO)", () => {
    const xml = `<rResEnviConsDe>
      <dFecProc>2026-05-07-15:05:00</dFecProc>
      <dCodRes>0422</dCodRes>
      <dMsgRes>Consulta exitosa</dMsgRes>
      <xContenDE>
        <rContDe>
          <dProtAut>1234567890</dProtAut>
        </rContDe>
      </xContenDE>
    </rResEnviConsDe>`;

    const result = parseResConsDE(xml);

    expect(result).toEqual({
      ok: true,
      protocolNumber: "1234567890",
      responseCode: SifenCode.DE_ENCONTRADO,
      responseMessage: "Consulta exitosa",
      rawResponseXml: xml,
    });
  });

  it("marca ok=false y omite protocolNumber cuando el CDC no existe (dCodRes=0420)", () => {
    const xml = `<rResEnviConsDe>
      <dFecProc>2026-05-07-15:05:00</dFecProc>
      <dCodRes>0420</dCodRes>
      <dMsgRes>CDC no existe</dMsgRes>
    </rResEnviConsDe>`;

    const result = parseResConsDE(xml);

    expect(result.ok).toBe(false);
    expect(result.protocolNumber).toBeUndefined();
    expect(result.responseCode).toBe(SifenCode.DE_CDC_INEXISTENTE);
  });

  it("lanza SifenResponseParseError si no hay <rResEnviConsDe> en la respuesta", () => {
    expect(() => parseResConsDE("<algoDistinto/>")).toThrow(SifenResponseParseError);
  });
});
