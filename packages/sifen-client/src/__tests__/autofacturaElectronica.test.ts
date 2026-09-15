import { describe, expect, it } from "vitest";
import {
  AfectacionIva,
  AutofacturaElectronicaInput,
  CondicionOperacion,
  TipoContribuyente,
  TipoDocumentoElectronico,
  TipoEmision,
} from "@sifen/shared-types";
import { buildCdc } from "../cdc";
import { buildAutofacturaElectronicaXml } from "../xml/builders";

describe("buildAutofacturaElectronicaXml", () => {
  it("usa iTiDE=4 y la descripción 'Autofactura electrónica' (MT p.62, tabla C002)", () => {
    const input: AutofacturaElectronicaInput = {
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
      // En una Autofactura, "receptor" representa al vendedor/proveedor sin RUC (MT §5, p.22).
      receptor: { iNatRec: 2, iTiOpe: 1, cPaisRec: "PRY", dNomRec: "Productor Sin RUC" },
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

    const xml = buildAutofacturaElectronicaXml(cdc, input);

    expect(cdc.slice(0, 2)).toBe("04"); // iTiDE=4 en la posición 1-2 del CDC
    expect(xml).toContain("<iTiDE>4</iTiDE>");
    expect(xml).toContain("<dDesTiDE>Autofactura electrónica</dDesTiDE>");
    expect(xml).toContain("<dNomRec>Productor Sin RUC</dNomRec>");
  });
});
