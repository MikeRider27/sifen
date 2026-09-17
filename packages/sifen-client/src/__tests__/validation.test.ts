import { describe, expect, it } from "vitest";
import {
  AfectacionIva,
  TipoContribuyente,
  TipoDocumentoAsociado,
  TipoDocumentoElectronico,
  TipoEmision,
} from "@sifen/shared-types";
import { buildCdc } from "../cdc";
import {
  validateCdcMatchesData,
  validateDocumentosAsociados,
  validateTotalesConsistency,
} from "../validation";

const datosBase = {
  tipoDocumento: TipoDocumentoElectronico.FACTURA_ELECTRONICA,
  tipoEmision: TipoEmision.NORMAL,
  fechaEmision: "2026-05-07",
  codigoSeguridad: "000000023",
  emisor: { dRucEm: "1", dDVEmi: "9", iTipCont: TipoContribuyente.PERSONA_JURIDICA },
  timbrado: { dEst: "001", dPunExp: "001", dNumDoc: "0000001" },
};

describe("validateCdcMatchesData", () => {
  it("no reporta problemas si el CDC coincide con los datos", () => {
    const cdc = buildCdc({
      tipoDocumento: datosBase.tipoDocumento,
      rucEmisor: datosBase.emisor.dRucEm,
      dvEmisor: datosBase.emisor.dDVEmi,
      establecimiento: datosBase.timbrado.dEst,
      puntoExpedicion: datosBase.timbrado.dPunExp,
      numeroDocumento: datosBase.timbrado.dNumDoc,
      tipoContribuyente: datosBase.emisor.iTipCont,
      fechaEmision: datosBase.fechaEmision,
      tipoEmision: datosBase.tipoEmision,
      codigoSeguridad: datosBase.codigoSeguridad,
    });

    expect(validateCdcMatchesData(cdc, datosBase)).toEqual([]);
  });

  it("reporta CDC_MISMATCH si el establecimiento no coincide con el CDC pasado", () => {
    const cdcDeOtroEstablecimiento = buildCdc({
      tipoDocumento: datosBase.tipoDocumento,
      rucEmisor: datosBase.emisor.dRucEm,
      dvEmisor: datosBase.emisor.dDVEmi,
      establecimiento: "002", // distinto al de datosBase ("001")
      puntoExpedicion: datosBase.timbrado.dPunExp,
      numeroDocumento: datosBase.timbrado.dNumDoc,
      tipoContribuyente: datosBase.emisor.iTipCont,
      fechaEmision: datosBase.fechaEmision,
      tipoEmision: datosBase.tipoEmision,
      codigoSeguridad: datosBase.codigoSeguridad,
    });

    const issues = validateCdcMatchesData(cdcDeOtroEstablecimiento, datosBase);
    expect(issues).toHaveLength(1);
    expect(issues[0]!.code).toBe("CDC_MISMATCH");
  });

  it("reporta CDC_LENGTH si el CDC no tiene 44 dígitos", () => {
    const issues = validateCdcMatchesData("123", datosBase);
    expect(issues).toEqual([{ code: "CDC_LENGTH", message: expect.any(String), path: "cdc" }]);
  });
});

describe("validateDocumentosAsociados", () => {
  it("no reporta problemas para una referencia electrónica completa", () => {
    const issues = validateDocumentosAsociados([
      { iTipDocAso: TipoDocumentoAsociado.ELECTRONICO, dCdCDERef: "0".repeat(44) },
    ]);
    expect(issues).toEqual([]);
  });

  it("reporta DOC_ASOCIADO_CDC_FALTANTE si falta dCdCDERef con iTipDocAso=1", () => {
    const issues = validateDocumentosAsociados([{ iTipDocAso: TipoDocumentoAsociado.ELECTRONICO }]);
    expect(issues).toHaveLength(1);
    expect(issues[0]!.code).toBe("DOC_ASOCIADO_CDC_FALTANTE");
  });

  it("reporta DOC_ASOCIADO_IMPRESO_INCOMPLETO si faltan campos del documento impreso", () => {
    const issues = validateDocumentosAsociados([
      { iTipDocAso: TipoDocumentoAsociado.IMPRESO, dNTimDI: "12345678" },
    ]);
    expect(issues).toHaveLength(1);
    expect(issues[0]!.code).toBe("DOC_ASOCIADO_IMPRESO_INCOMPLETO");
  });
});

describe("validateTotalesConsistency", () => {
  const items = [
    {
      dCodInt: "P1",
      dDesProSer: "Producto",
      cUniMed: 77,
      dDesUniMed: "UNI",
      dCantProSer: 1,
      dPUniProSer: 100000,
      dDescItem: 0,
      dTotBruOpeItem: 100000,
      dTotOpeItem: 100000,
      gCamIVA: { iAfecIVA: AfectacionIva.EXENTO, dPropIVA: 100, dTasaIVA: 0, dBasGravIVA: 0, dLiqIVAItem: 0 },
    },
  ];

  const totalesConsistentes = {
    dSubExe: 100000,
    dSubExo: 0,
    dSub5: 0,
    dSub10: 0,
    dTotOpe: 100000,
    dTotDesc: 0,
    dTotGralOpe: 100000,
    dIVA5: 0,
    dIVA10: 0,
    dTotIVA: 0,
    dBaseGrav5: 0,
    dBaseGrav10: 0,
    dTBasGraIVA: 0,
  };

  it("no reporta problemas si los totales cierran contra los ítems", () => {
    expect(validateTotalesConsistency(items, totalesConsistentes)).toEqual([]);
  });

  it("reporta TOTALES_SUMA_ITEMS si dTotOpe no coincide con la suma de los ítems", () => {
    const issues = validateTotalesConsistency(items, { ...totalesConsistentes, dTotOpe: 999999 });
    expect(issues.some((issue) => issue.code === "TOTALES_SUMA_ITEMS")).toBe(true);
  });
});
