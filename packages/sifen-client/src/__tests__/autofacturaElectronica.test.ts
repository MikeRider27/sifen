import { describe, expect, it } from "vitest";
import {
  AfectacionIva,
  AutofacturaElectronicaInput,
  CondicionOperacion,
  NaturalezaVendedorAutofactura,
  TipoContribuyente,
  TipoDocumentoElectronico,
  TipoEmision,
} from "@sifen/shared-types";
import { buildCdc } from "../cdc";
import { buildAutofacturaElectronicaXml } from "../xml/builders";

function baseInput(): AutofacturaElectronicaInput {
  return {
    tipoDocumento: TipoDocumentoElectronico.AUTOFACTURA_ELECTRONICA,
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
    // En Autofactura, "receptor" es autorreferencia al emisor (MT p.165-166, D201/D206e).
    receptor: { iNatRec: 1, iTiOpe: 1, cPaisRec: "PRY", dRucRec: "1", dDVRec: "9", dNomRec: "Empresa de Prueba S.A." },
    timbrado: { dNumTim: "12345678", dEst: "001", dPunExp: "001", dNumDoc: "0000001", dFeIniT: "2019-08-13" },
    condicionOperacion: CondicionOperacion.CONTADO,
    moneda: "PYG",
    items: [
      {
        dCodInt: "PROD01",
        dDesProSer: "Compra a productor",
        cUniMed: 77,
        dDesUniMed: "UNI",
        dCantProSer: 1,
        dPUniProSer: 500000,
        dDescItem: 0,
        dTotBruOpeItem: 500000,
        dTotOpeItem: 500000,
        gCamIVA: { iAfecIVA: AfectacionIva.EXENTO, dPropIVA: 100, dTasaIVA: 0, dBasGravIVA: 0, dLiqIVAItem: 0 },
      },
    ],
    totales: {
      dSubExe: 500000,
      dSubExo: 0,
      dSub5: 0,
      dSub10: 0,
      dTotOpe: 500000,
      dTotDesc: 0,
      dTotGralOpe: 500000,
      dIVA5: 0,
      dIVA10: 0,
      dTotIVA: 0,
      dBaseGrav5: 0,
      dBaseGrav10: 0,
      dTBasGraIVA: 0,
    },
    // gCamAE (MT p.75-76): datos reales del vendedor sin RUC.
    datosVendedor: {
      iNatVen: NaturalezaVendedorAutofactura.NO_CONTRIBUYENTE,
      dNumIDVen: "1234567",
      dNomVen: "Productor Sin RUC",
      dDirVen: "Chacra 5, Compañía Naranjito",
      dNumCasVen: "0",
      cDepVen: 11,
      dDesDepVen: "CENTRAL",
      cCiuVen: 145,
      dDesCiuVen: "LUQUE",
    },
  };
}

describe("buildAutofacturaElectronicaXml", () => {
  it("usa iTiDE=4, la descripción 'Autofactura electrónica' y gCamAE con los datos del vendedor (MT p.62, p.75-76)", () => {
    const input = baseInput();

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

    const xml = buildAutofacturaElectronicaXml(cdc, input);

    expect(cdc.slice(0, 2)).toBe("04"); // iTiDE=4 en la posición 1-2 del CDC
    expect(xml).toContain("<iTiDE>4</iTiDE>");
    expect(xml).toContain("<dDesTiDE>Autofactura electrónica</dDesTiDE>");
    expect(xml).toContain("<gCamAE>");
    expect(xml).toContain("<dNomVen>Productor Sin RUC</dNomVen>");
    // receptor es autorreferencia: mismo RUC que el emisor, no el vendedor.
    expect(xml).toContain("<dRucRec>1</dRucRec>");
    expect(xml).not.toContain("gCamFE");
  });

  it("rechaza si el receptor no es autorreferencia del emisor (RUC distinto) — MT p.166, regla D206e", () => {
    const input = baseInput();
    input.receptor = { ...input.receptor, dRucRec: "80099999", dDVRec: "1" };

    expect(() => buildAutofacturaElectronicaXml("0".repeat(44), input)).toThrow();
  });

  it("rechaza condición de operación distinta de Contado — MT p.171", () => {
    const input = baseInput();
    // @ts-expect-error condicionOperacion está restringido a CONTADO en el tipo
    input.condicionOperacion = CondicionOperacion.CREDITO;

    expect(() => buildAutofacturaElectronicaXml("0".repeat(44), input)).toThrow();
  });
});
