import { describe, expect, it } from "vitest";
import {
  AfectacionIva,
  MotivoEmisionNotaCreditoDebito,
  NotaCreditoElectronicaInput,
  NotaDebitoElectronicaInput,
  TipoContribuyente,
  TipoDocumentoAsociado,
  TipoDocumentoElectronico,
  TipoEmision,
} from "@sifen/shared-types";
import { buildCdc } from "../cdc";
import { buildNotaCreditoElectronicaXml, buildNotaDebitoElectronicaXml } from "../xml/builders";

const emisor = {
  dRucEm: "1",
  dDVEmi: "9",
  iTipCont: TipoContribuyente.PERSONA_JURIDICA,
  dNomEmi: "Empresa de Prueba S.A.",
  dDirEmi: "Calle 1 casi Calle 2",
  dNumCas: "0",
  cDepEmi: 1,
  dDesDepEmi: "CAPITAL",
  cCiuEmi: 1,
  dDesCiuEmi: "ASUNCION (DISTRITO)",
  actividadesEconomicas: [{ cActEco: "46510", dDesActEco: "COMERCIO AL POR MAYOR DE EQUIPOS INFORMATICOS" }],
};

const receptor = {
  iNatRec: 1,
  iTiOpe: 1,
  cPaisRec: "PRY",
  dRucRec: "80012345",
  dDVRec: "6",
  dNomRec: "Cliente de Prueba S.R.L.",
};

const items = [
  {
    dCodInt: "PROD01",
    dDesProSer: "Producto devuelto",
    cUniMed: 77,
    dDesUniMed: "UNI",
    dCantProSer: 1,
    dPUniProSer: 100000,
    dDescItem: 0,
    dTotBruOpeItem: 100000,
    dTotOpeItem: 100000,
    gCamIVA: { iAfecIVA: AfectacionIva.GRAVADO_IVA, dPropIVA: 100, dTasaIVA: 10, dBasGravIVA: 90909, dLiqIVAItem: 9091 },
  },
];

const totales = {
  dSubExe: 0,
  dSubExo: 0,
  dSub5: 0,
  dSub10: 100000,
  dTotOpe: 100000,
  dTotDesc: 0,
  dTotGralOpe: 100000,
  dIVA5: 0,
  dIVA10: 9091,
  dTotIVA: 9091,
  dBaseGrav5: 0,
  dBaseGrav10: 90909,
  dTBasGraIVA: 90909,
};

const documentosAsociados = [
  {
    iTipDocAso: TipoDocumentoAsociado.ELECTRONICO,
    dCdCDERef: "0".repeat(43) + "1", // placeholder de 44 dígitos, no se valida contra el ledger acá
  },
];

describe("buildNotaCreditoElectronicaXml", () => {
  it("usa iTiDE=5, gCamNCDE con el motivo de emisión y gCamDEAsoc obligatorio (MT p.77, p.108)", () => {
    const input: NotaCreditoElectronicaInput = {
      tipoDocumento: TipoDocumentoElectronico.NOTA_CREDITO_ELECTRONICA,
      tipoEmision: TipoEmision.NORMAL,
      fechaFirma: "2026-05-07T15:03:57",
      fechaEmision: "2026-05-07T15:03:57",
      codigoSeguridad: "000000023",
      emisor,
      receptor,
      timbrado: { dNumTim: "12345678", dEst: "001", dPunExp: "001", dNumDoc: "0000002", dFeIniT: "2019-08-13" },
      moneda: "PYG",
      items,
      totales,
      motivoEmision: { iMotEmi: MotivoEmisionNotaCreditoDebito.DEVOLUCION },
      documentosAsociados,
    };

    const cdc = buildCdc({
      tipoDocumento: input.tipoDocumento,
      rucEmisor: input.emisor.dRucEm,
      dvEmisor: input.emisor.dDVEmi,
      establecimiento: input.timbrado.dEst,
      puntoExpedicion: input.timbrado.dPunExp,
      numeroDocumento: input.timbrado.dNumDoc,
      tipoContribuyente: input.emisor.iTipCont,
      fechaEmision: input.fechaEmision,
      tipoEmision: input.tipoEmision,
      codigoSeguridad: input.codigoSeguridad,
    });

    const xml = buildNotaCreditoElectronicaXml(cdc, input);

    expect(cdc.slice(0, 2)).toBe("05");
    expect(xml).toContain("<iTiDE>5</iTiDE>");
    expect(xml).toContain("<dDesTiDE>Nota de crédito electrónica</dDesTiDE>");
    expect(xml).toContain("<gCamNCDE>");
    expect(xml).toContain("<iMotEmi>2</iMotEmi>");
    expect(xml).toContain("<dDesMotEmi>Devolución</dDesMotEmi>");
    expect(xml).toContain("<gCamDEAsoc>");
    expect(xml).toContain(`<dCdCDERef>${documentosAsociados[0]!.dCdCDERef}</dCdCDERef>`);
    // NC no lleva condición de operación ni transporte (MT p.171 E600a, p.95-101)
    expect(xml).not.toContain("gCamCond");
    expect(xml).not.toContain("gTransp");
  });

  it("exige al menos un documento asociado", () => {
    const input = {
      tipoDocumento: TipoDocumentoElectronico.NOTA_CREDITO_ELECTRONICA,
      tipoEmision: TipoEmision.NORMAL,
      fechaFirma: "2026-05-07T15:03:57",
      fechaEmision: "2026-05-07T15:03:57",
      codigoSeguridad: "000000023",
      emisor,
      receptor,
      timbrado: { dNumTim: "12345678", dEst: "001", dPunExp: "001", dNumDoc: "0000003", dFeIniT: "2019-08-13" },
      moneda: "PYG",
      items,
      totales,
      motivoEmision: { iMotEmi: MotivoEmisionNotaCreditoDebito.DEVOLUCION },
      documentosAsociados: [],
    };

    expect(() => buildNotaCreditoElectronicaXml("x".repeat(44), input as unknown as NotaCreditoElectronicaInput)).toThrow();
  });
});

describe("buildNotaDebitoElectronicaXml", () => {
  it("usa iTiDE=6 y la descripción 'Nota de débito electrónica' (MT p.62, tabla C002)", () => {
    const input: NotaDebitoElectronicaInput = {
      tipoDocumento: TipoDocumentoElectronico.NOTA_DEBITO_ELECTRONICA,
      tipoEmision: TipoEmision.NORMAL,
      fechaFirma: "2026-05-07T15:03:57",
      fechaEmision: "2026-05-07T15:03:57",
      codigoSeguridad: "000000024",
      emisor,
      receptor,
      timbrado: { dNumTim: "12345678", dEst: "001", dPunExp: "001", dNumDoc: "0000004", dFeIniT: "2019-08-13" },
      moneda: "PYG",
      items,
      totales,
      motivoEmision: { iMotEmi: MotivoEmisionNotaCreditoDebito.RECUPERO_DE_GASTO },
      documentosAsociados,
    };

    const cdc = buildCdc({
      tipoDocumento: input.tipoDocumento,
      rucEmisor: input.emisor.dRucEm,
      dvEmisor: input.emisor.dDVEmi,
      establecimiento: input.timbrado.dEst,
      puntoExpedicion: input.timbrado.dPunExp,
      numeroDocumento: input.timbrado.dNumDoc,
      tipoContribuyente: input.emisor.iTipCont,
      fechaEmision: input.fechaEmision,
      tipoEmision: input.tipoEmision,
      codigoSeguridad: input.codigoSeguridad,
    });

    const xml = buildNotaDebitoElectronicaXml(cdc, input);

    expect(cdc.slice(0, 2)).toBe("06");
    expect(xml).toContain("<iTiDE>6</iTiDE>");
    expect(xml).toContain("<dDesTiDE>Nota de débito electrónica</dDesTiDE>");
    expect(xml).toContain("<dDesMotEmi>Recupero de gasto</dDesMotEmi>");
  });
});
