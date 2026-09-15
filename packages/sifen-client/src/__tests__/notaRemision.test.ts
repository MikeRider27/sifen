import { describe, expect, it } from "vitest";
import {
  ModalidadTransporte,
  MotivoEmisionNotaRemision,
  NaturalezaTransportista,
  NotaRemisionElectronicaInput,
  ResponsableEmisionNotaRemision,
  ResponsableFlete,
  TipoContribuyente,
  TipoDocumentoElectronico,
  TipoEmision,
  TipoTransporte,
} from "@sifen/shared-types";
import { buildCdc } from "../cdc";
import { buildNotaRemisionElectronicaXml } from "../xml/builders";

describe("buildNotaRemisionElectronicaXml", () => {
  it("usa iTiDE=7, omite gCamCond/gTotSub y exige gTransp (MT p.171 E600a, p.102 F001, p.95-101)", () => {
    const input: NotaRemisionElectronicaInput = {
      tipoDocumento: TipoDocumentoElectronico.NOTA_REMISION_ELECTRONICA,
      tipoEmision: TipoEmision.NORMAL,
      fechaFirma: "2026-05-07T15:03:57",
      fechaEmision: "2026-05-07T15:03:57",
      codigoSeguridad: "000000025",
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
        dRucRec: "80012345",
        dDVRec: "6",
        dNomRec: "Depósito Central S.A.",
      },
      timbrado: { dNumTim: "12345678", dEst: "001", dPunExp: "001", dNumDoc: "0000005", dFeIniT: "2019-08-13" },
      moneda: "PYG",
      items: [
        {
          dCodInt: "PROD01",
          dDesProSer: "Mercadería trasladada",
          cUniMed: 77,
          dDesUniMed: "UNI",
          dCantProSer: 10,
        },
      ],
      motivoEmision: {
        iMotEmiNR: MotivoEmisionNotaRemision.TRASLADO_ENTRE_LOCALES_DE_LA_EMPRESA,
        iRespEmiNR: ResponsableEmisionNotaRemision.EMISOR_DE_LA_FACTURA,
      },
      transporte: {
        iTipTrans: TipoTransporte.PROPIO,
        iModTrans: ModalidadTransporte.TERRESTRE,
        iRespFlete: ResponsableFlete.EMISOR_FE,
        salida: {
          dDirLocSal: "Depósito 1",
          dNumCasSal: "0",
          cDepSal: 1,
          dDesDepSal: "CAPITAL",
          cCiuSal: 1,
          dDesCiuSal: "ASUNCION (DISTRITO)",
        },
        entregas: [
          {
            dDirLocEnt: "Depósito 2",
            dNumCasEnt: "0",
            cDepEnt: 11,
            dDesDepEnt: "CENTRAL",
            cCiuEnt: 145,
            dDesCiuEnt: "LUQUE",
          },
        ],
        vehiculos: [],
        transportista: {
          iNatTrans: NaturalezaTransportista.CONTRIBUYENTE,
          dRucTrans: "80099999",
          dDVTrans: "1",
          dNomTrans: "Transportes Prueba S.A.",
        },
      },
      documentosAsociados: [],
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

    const xml = buildNotaRemisionElectronicaXml(cdc, input);

    expect(cdc.slice(0, 2)).toBe("07");
    expect(xml).toContain("<iTiDE>7</iTiDE>");
    expect(xml).toContain("<dDesTiDE>Nota de remisión electrónica</dDesTiDE>");
    expect(xml).toContain("<gCamNRE>");
    expect(xml).toContain("<iMotEmiNR>7</iMotEmiNR>");
    expect(xml).toContain("<gTransp>");
    expect(xml).toContain("<gCamSal>");
    expect(xml).toContain("<gCamEnt>");
    expect(xml).toContain("<gCamTrans>");
    expect(xml).toContain("<dRucTrans>80099999</dRucTrans>");
    // Sin condición de operación, totales, precio unitario ni IVA de ítem (MT p.171 E600a, p.102 F001, p.87)
    expect(xml).not.toContain("gCamCond");
    expect(xml).not.toContain("gTotSub");
    expect(xml).not.toContain("gValorItem");
    expect(xml).not.toContain("gCamIVA");
  });
});
