import { create } from "xmlbuilder2";
import {
  AfectacionIva,
  AutofacturaElectronicaInput,
  AutofacturaElectronicaInputSchema,
  CondicionOperacion,
  ComprobanteVentaInput,
  FacturaElectronicaInput,
  FacturaElectronicaInputSchema,
  TipoDocumentoElectronico,
  TipoEmision,
} from "@sifen/shared-types";

const SIFEN_NAMESPACE = "http://ekuatia.set.gov.py/sifen/xsd";
const SIFEN_SCHEMA_LOCATION = "https://ekuatia.set.gov.py/sifen/xsd siRecepDE_v150.xsd";

const TIPO_EMISION_DESC: Record<TipoEmision, string> = {
  [TipoEmision.NORMAL]: "Normal",
  [TipoEmision.CONTINGENCIA]: "Contingencia",
};

const CONDICION_OPERACION_DESC: Record<CondicionOperacion, string> = {
  [CondicionOperacion.CONTADO]: "Contado",
  [CondicionOperacion.CREDITO]: "Crédito",
};

const AFECTACION_IVA_DESC: Record<AfectacionIva, string> = {
  [AfectacionIva.GRAVADO_IVA]: "Gravado IVA",
  [AfectacionIva.EXONERADO]: "Exonerado",
  [AfectacionIva.EXENTO]: "Exento",
  [AfectacionIva.GRAVADO_PARCIAL]: "Gravado parcial (Gravado-Exento)",
};

/** dDesTiDE exacto por tipo de documento (MT p.62, tabla C002). */
const TIPO_DOCUMENTO_DESC: Partial<Record<TipoDocumentoElectronico, string>> = {
  [TipoDocumentoElectronico.FACTURA_ELECTRONICA]: "Factura electrónica",
  [TipoDocumentoElectronico.AUTOFACTURA_ELECTRONICA]: "Autofactura electrónica",
};

/**
 * Construye el XML sin firmar de un "comprobante de venta" (Factura o
 * Autofactura Electrónica — MT §5 p.22: comparten exactamente la misma
 * estructura, solo cambia iTiDE/dDesTiDE) siguiendo el orden de elementos
 * del ejemplo oficial (docs/Extructura xml_DE.xml). Devuelve el `<rDE>`
 * completo listo para pasar a `signDocumentoElectronico` — la firma se
 * agrega después, como hermano de `<DE>` dentro de `<rDE>` (enveloped, pero
 * NO anidada dentro de DE).
 *
 * Cobertura actual: campos obligatorios para una operación de contado/crédito
 * simple (sin transporte, sin campos especiales de rubro, sin documento
 * asociado). Nota de Crédito/Débito/Remisión tienen grupos adicionales
 * (motivo de emisión, documento asociado, transporte) que todavía no están
 * implementados — ver Fase 3 del plan.
 */
function buildComprobanteVentaXml(cdc: string, data: ComprobanteVentaInput): string {
  const tipoDocDesc = TIPO_DOCUMENTO_DESC[data.tipoDocumento];
  if (!tipoDocDesc) {
    throw new Error(`buildComprobanteVentaXml: tipoDocumento ${data.tipoDocumento} no soportado todavía`);
  }

  const doc = create({ version: "1.0", encoding: "UTF-8" }).ele(SIFEN_NAMESPACE, "rDE").att(
    "xmlns:xsi",
    "http://www.w3.org/2001/XMLSchema-instance",
  );
  doc.att("xsi:schemaLocation", SIFEN_SCHEMA_LOCATION);

  doc.ele("dVerFor").txt("150").up();

  const de = doc.ele("DE").att("Id", cdc);

  de.ele("dDVId").txt(cdc.slice(-1)).up();
  de.ele("dFecFirma").txt(data.fechaFirma).up();
  de.ele("dSisFact").txt("1").up();

  de.ele("gOpeDE")
    .ele("iTipEmi")
    .txt(String(data.tipoEmision))
    .up()
    .ele("dDesTipEmi")
    .txt(TIPO_EMISION_DESC[data.tipoEmision])
    .up()
    .ele("dCodSeg")
    .txt(data.codigoSeguridad)
    .up()
    .up();

  const gTimb = de.ele("gTimb");
  gTimb.ele("iTiDE").txt(String(data.tipoDocumento)).up();
  gTimb.ele("dDesTiDE").txt(tipoDocDesc).up();
  gTimb.ele("dNumTim").txt(data.timbrado.dNumTim).up();
  gTimb.ele("dEst").txt(data.timbrado.dEst).up();
  gTimb.ele("dPunExp").txt(data.timbrado.dPunExp).up();
  gTimb.ele("dNumDoc").txt(data.timbrado.dNumDoc).up();
  if (data.timbrado.dSerieNum) {
    gTimb.ele("dSerieNum").txt(data.timbrado.dSerieNum).up();
  }
  gTimb.ele("dFeIniT").txt(data.timbrado.dFeIniT).up();
  gTimb.up();

  const gDatGralOpe = de.ele("gDatGralOpe");
  gDatGralOpe.ele("dFeEmiDE").txt(data.fechaEmision).up();

  gDatGralOpe
    .ele("gOpeCom")
    .ele("iTipTra")
    .txt("1")
    .up()
    .ele("dDesTipTra")
    .txt("Venta de mercadería")
    .up()
    .ele("iTImp")
    .txt("1")
    .up()
    .ele("dDesTImp")
    .txt("IVA")
    .up()
    .ele("cMoneOpe")
    .txt(data.moneda)
    .up()
    .ele("dDesMoneOpe")
    .txt(data.moneda === "PYG" ? "Guarani" : data.moneda)
    .up()
    .up();

  const gEmis = gDatGralOpe.ele("gEmis");
  gEmis.ele("dRucEm").txt(data.emisor.dRucEm).up();
  gEmis.ele("dDVEmi").txt(data.emisor.dDVEmi).up();
  gEmis.ele("iTipCont").txt(String(data.emisor.iTipCont)).up();
  gEmis.ele("dNomEmi").txt(data.emisor.dNomEmi).up();
  if (data.emisor.dNomFanEmi) {
    gEmis.ele("dNomFan").txt(data.emisor.dNomFanEmi).up();
  }
  gEmis.ele("dDirEmi").txt(data.emisor.dDirEmi).up();
  gEmis.ele("dNumCas").txt(data.emisor.dNumCas).up();
  gEmis.ele("cDepEmi").txt(String(data.emisor.cDepEmi)).up();
  gEmis.ele("dDesDepEmi").txt(data.emisor.dDesDepEmi).up();
  gEmis.ele("cCiuEmi").txt(String(data.emisor.cCiuEmi)).up();
  gEmis.ele("dDesCiuEmi").txt(data.emisor.dDesCiuEmi).up();
  if (data.emisor.dTelEmi) gEmis.ele("dTelEmi").txt(data.emisor.dTelEmi).up();
  if (data.emisor.dEmailE) gEmis.ele("dEmailE").txt(data.emisor.dEmailE).up();
  for (const act of data.emisor.actividadesEconomicas) {
    gEmis.ele("gActEco").ele("cActEco").txt(act.cActEco).up().ele("dDesActEco").txt(act.dDesActEco).up().up();
  }
  gEmis.up();

  const gDatRec = gDatGralOpe.ele("gDatRec");
  gDatRec.ele("iNatRec").txt(String(data.receptor.iNatRec)).up();
  gDatRec.ele("iTiOpe").txt(String(data.receptor.iTiOpe)).up();
  gDatRec.ele("cPaisRec").txt(data.receptor.cPaisRec).up();
  gDatRec.ele("dDesPaisRe").txt(data.receptor.cPaisRec === "PRY" ? "Paraguay" : data.receptor.cPaisRec).up();
  if (data.receptor.dRucRec) gDatRec.ele("dRucRec").txt(data.receptor.dRucRec).up();
  if (data.receptor.dDVRec) gDatRec.ele("dDVRec").txt(data.receptor.dDVRec).up();
  gDatRec.ele("dNomRec").txt(data.receptor.dNomRec).up();
  if (data.receptor.dDirRec) gDatRec.ele("dDirRec").txt(data.receptor.dDirRec).up();
  if (data.receptor.dTelRec) gDatRec.ele("dTelRec").txt(data.receptor.dTelRec).up();
  if (data.receptor.dEmailRec) gDatRec.ele("dEmailRec").txt(data.receptor.dEmailRec).up();
  gDatRec.up();
  gDatGralOpe.up();

  const gDtipDE = de.ele("gDtipDE");
  gDtipDE
    .ele("gCamFE")
    .ele("iIndPres")
    .txt("1")
    .up()
    .ele("dDesIndPres")
    .txt("Operación presencial")
    .up()
    .up();
  gDtipDE
    .ele("gCamCond")
    .ele("iCondOpe")
    .txt(String(data.condicionOperacion))
    .up()
    .ele("dDCondOpe")
    .txt(CONDICION_OPERACION_DESC[data.condicionOperacion])
    .up()
    .up();

  for (const item of data.items) {
    const gCamItem = gDtipDE.ele("gCamItem");
    gCamItem.ele("dCodInt").txt(item.dCodInt).up();
    gCamItem.ele("dDesProSer").txt(item.dDesProSer).up();
    gCamItem.ele("cUniMed").txt(String(item.cUniMed)).up();
    gCamItem.ele("dDesUniMed").txt(item.dDesUniMed).up();
    gCamItem.ele("dCantProSer").txt(String(item.dCantProSer)).up();

    gCamItem
      .ele("gValorItem")
      .ele("dPUniProSer")
      .txt(String(item.dPUniProSer))
      .up()
      .ele("dTotBruOpeItem")
      .txt(String(item.dTotBruOpeItem))
      .up()
      .ele("gValorRestaItem")
      .ele("dDescItem")
      .txt(String(item.dDescItem))
      .up()
      .ele("dPorcDesIt")
      .txt("0")
      .up()
      .ele("dDescGloItem")
      .txt("0")
      .up()
      .ele("dTotOpeItem")
      .txt(String(item.dTotOpeItem))
      .up()
      .up()
      .up();

    gCamItem
      .ele("gCamIVA")
      .ele("iAfecIVA")
      .txt(String(item.gCamIVA.iAfecIVA))
      .up()
      .ele("dDesAfecIVA")
      .txt(AFECTACION_IVA_DESC[item.gCamIVA.iAfecIVA])
      .up()
      .ele("dPropIVA")
      .txt(String(item.gCamIVA.dPropIVA))
      .up()
      .ele("dTasaIVA")
      .txt(String(item.gCamIVA.dTasaIVA))
      .up()
      .ele("dBasGravIVA")
      .txt(String(item.gCamIVA.dBasGravIVA))
      .up()
      .ele("dLiqIVAItem")
      .txt(String(item.gCamIVA.dLiqIVAItem))
      .up()
      .up();

    gCamItem.up();
  }
  gDtipDE.up();

  const gTotSub = de.ele("gTotSub");
  gTotSub.ele("dSubExe").txt(String(data.totales.dSubExe)).up();
  gTotSub.ele("dSubExo").txt(String(data.totales.dSubExo)).up();
  gTotSub.ele("dSub5").txt(String(data.totales.dSub5)).up();
  gTotSub.ele("dSub10").txt(String(data.totales.dSub10)).up();
  gTotSub.ele("dTotOpe").txt(String(data.totales.dTotOpe)).up();
  gTotSub.ele("dTotDesc").txt(String(data.totales.dTotDesc)).up();
  gTotSub.ele("dTotDescGlotem").txt("0").up();
  gTotSub.ele("dTotAntItem").txt("0").up();
  gTotSub.ele("dTotAnt").txt("0").up();
  gTotSub.ele("dPorcDescTotal").txt("0").up();
  gTotSub.ele("dDescTotal").txt("0.0").up();
  gTotSub.ele("dAnticipo").txt("0").up();
  gTotSub.ele("dRedon").txt("0.0").up();
  gTotSub.ele("dTotGralOpe").txt(String(data.totales.dTotGralOpe)).up();
  gTotSub.ele("dIVA5").txt(String(data.totales.dIVA5)).up();
  gTotSub.ele("dIVA10").txt(String(data.totales.dIVA10)).up();
  gTotSub.ele("dTotIVA").txt(String(data.totales.dTotIVA)).up();
  gTotSub.ele("dBaseGrav5").txt(String(data.totales.dBaseGrav5)).up();
  gTotSub.ele("dBaseGrav10").txt(String(data.totales.dBaseGrav10)).up();
  gTotSub.ele("dTBasGraIVA").txt(String(data.totales.dTBasGraIVA)).up();
  gTotSub.up();

  de.up();
  doc.up();

  return doc.end({ prettyPrint: false });
}

export function buildFacturaElectronicaXml(cdc: string, input: FacturaElectronicaInput): string {
  return buildComprobanteVentaXml(cdc, FacturaElectronicaInputSchema.parse(input));
}

export function buildAutofacturaElectronicaXml(cdc: string, input: AutofacturaElectronicaInput): string {
  return buildComprobanteVentaXml(cdc, AutofacturaElectronicaInputSchema.parse(input));
}
