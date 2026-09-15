import { describe, expect, it } from "vitest";
import {
  AfectacionIva,
  CondicionOperacion,
  FacturaElectronicaInput,
  TipoContribuyente,
  TipoDocumentoElectronico,
  TipoEmision,
} from "@sifen/shared-types";
import { buildCdc } from "../cdc";
import { buildFacturaElectronicaXml } from "../xml/builders";

function sampleInput(): FacturaElectronicaInput {
  return {
    tipoDocumento: TipoDocumentoElectronico.FACTURA_ELECTRONICA,
    tipoEmision: TipoEmision.NORMAL,
    fechaFirma: "2026-05-07T15:03:57",
    fechaEmision: "2026-05-07T15:03:57",
    codigoSeguridad: "000000023",
    emisor: {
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
    },
    receptor: {
      iNatRec: 1,
      iTiOpe: 1,
      cPaisRec: "PRY",
      dRucRec: "2",
      dDVRec: "7",
      dNomRec: "Receptor del Documento",
    },
    timbrado: {
      dNumTim: "12345678",
      dEst: "001",
      dPunExp: "001",
      dNumDoc: "1000050",
      dFeIniT: "2019-08-13",
    },
    condicionOperacion: CondicionOperacion.CONTADO,
    moneda: "PYG",
    items: [
      {
        dCodInt: "CAC001",
        dDesProSer: "Cuentas activas",
        cUniMed: 77,
        dDesUniMed: "UNI",
        dCantProSer: 1,
        dPUniProSer: 1100000,
        dDescItem: 0,
        dTotBruOpeItem: 1100000,
        dTotOpeItem: 1100000,
        gCamIVA: {
          iAfecIVA: AfectacionIva.GRAVADO_IVA,
          dPropIVA: 100,
          dTasaIVA: 10,
          dBasGravIVA: 1000000,
          dLiqIVAItem: 100000,
        },
      },
    ],
    totales: {
      dSubExe: 0,
      dSubExo: 0,
      dSub5: 0,
      dSub10: 1100000,
      dTotOpe: 1100000,
      dTotDesc: 0,
      dTotGralOpe: 1100000,
      dIVA5: 0,
      dIVA10: 100000,
      dTotIVA: 100000,
      dBaseGrav5: 0,
      dBaseGrav10: 1000000,
      dTBasGraIVA: 1000000,
    },
  };
}

describe("buildFacturaElectronicaXml", () => {
  it("produce un <rDE> bien formado con el CDC como Id de <DE>", () => {
    const input = sampleInput();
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

    const xml = buildFacturaElectronicaXml(cdc, input);

    expect(xml).toContain(`<DE Id="${cdc}">`);
    expect(xml).toContain(`<dDVId>${cdc.slice(-1)}</dDVId>`);
    expect(xml).toContain("<dRucEm>1</dRucEm>");
    expect(xml).toContain("<dRucRec>2</dRucRec>");
    expect(xml).toContain("<dTotGralOpe>1100000</dTotGralOpe>");
  });

  it("respeta el orden de grupos exigido por el XSD (gOpeDE, gTimb, gDatGralOpe, gDtipDE, gTotSub)", () => {
    const input = sampleInput();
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
    const xml = buildFacturaElectronicaXml(cdc, input);

    const order = ["gOpeDE", "gTimb", "gDatGralOpe", "gDtipDE", "gTotSub"];
    const positions = order.map((tag) => xml.indexOf(`<${tag}>`));

    expect(positions.every((p) => p >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });

  it("omite dSerieNum cuando no se especifica serie", () => {
    const input = sampleInput();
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
    const xml = buildFacturaElectronicaXml(cdc, input);

    expect(xml).not.toContain("dSerieNum");
  });
});
