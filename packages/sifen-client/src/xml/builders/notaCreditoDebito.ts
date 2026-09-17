import { create } from "xmlbuilder2";
import {
  AfectacionIva,
  MotivoEmisionNotaCreditoDebito,
  NotaCreditoElectronicaInput,
  NotaCreditoElectronicaInputSchema,
  NotaDebitoElectronicaInput,
  NotaDebitoElectronicaInputSchema,
  TipoDocumentoAsociado,
  TipoDocumentoElectronico,
  TipoEmision,
} from "@sifen/shared-types";
import {
  assertNoIssues,
  validateCdcMatchesData,
  validateDocumentosAsociados,
  validateTotalesConsistency,
} from "../../validation";

const SIFEN_NAMESPACE = "http://ekuatia.set.gov.py/sifen/xsd";
const SIFEN_SCHEMA_LOCATION = "https://ekuatia.set.gov.py/sifen/xsd siRecepDE_v150.xsd";

const TIPO_EMISION_DESC: Record<TipoEmision, string> = {
  [TipoEmision.NORMAL]: "Normal",
  [TipoEmision.CONTINGENCIA]: "Contingencia",
};

const AFECTACION_IVA_DESC: Record<AfectacionIva, string> = {
  [AfectacionIva.GRAVADO_IVA]: "Gravado IVA",
  [AfectacionIva.EXONERADO]: "Exonerado",
  [AfectacionIva.EXENTO]: "Exento",
  [AfectacionIva.GRAVADO_PARCIAL]: "Gravado parcial (Gravado-Exento)",
};

/** dDesTiDE exacto por tipo de documento (MT p.62, tabla C002). */
const TIPO_DOCUMENTO_DESC: Partial<Record<TipoDocumentoElectronico, string>> = {
  [TipoDocumentoElectronico.NOTA_CREDITO_ELECTRONICA]: "Nota de crédito electrónica",
  [TipoDocumentoElectronico.NOTA_DEBITO_ELECTRONICA]: "Nota de débito electrónica",
};

/** dDesMotEmi exacto por código (MT p.77, tabla E401/E402), compartida por NC y ND. */
const MOTIVO_EMISION_DESC: Record<MotivoEmisionNotaCreditoDebito, string> = {
  [MotivoEmisionNotaCreditoDebito.DEVOLUCION_Y_AJUSTE_DE_PRECIOS]: "Devolución y Ajuste de precios",
  [MotivoEmisionNotaCreditoDebito.DEVOLUCION]: "Devolución",
  [MotivoEmisionNotaCreditoDebito.DESCUENTO]: "Descuento",
  [MotivoEmisionNotaCreditoDebito.BONIFICACION]: "Bonificación",
  [MotivoEmisionNotaCreditoDebito.CREDITO_INCOBRABLE]: "Crédito incobrable",
  [MotivoEmisionNotaCreditoDebito.RECUPERO_DE_COSTO]: "Recupero de costo",
  [MotivoEmisionNotaCreditoDebito.RECUPERO_DE_GASTO]: "Recupero de gasto",
  [MotivoEmisionNotaCreditoDebito.AJUSTE_DE_PRECIO]: "Ajuste de precio",
};

type NotaCreditoDebitoInput = NotaCreditoElectronicaInput | NotaDebitoElectronicaInput;

/**
 * Construye el XML sin firmar de una Nota de Crédito o Nota de Débito
 * Electrónica (MT p.77 gCamNCDE, p.108 gCamDEAsoc). Comparten exactamente la
 * misma estructura entre sí (solo cambia iTiDE/dDesTiDE) y difieren de
 * Factura/Autofactura en tres puntos verificados contra el Manual Técnico:
 * no llevan `gCamCond` (p.171, regla E600a), no llevan `gTransp` (p.95-101,
 * "No informar si C002=4,5,6"), y agregan `gCamNCDE` (motivo de emisión,
 * dentro de `gDtipDE`) y `gCamDEAsoc` (documento(s) asociado(s), obligatorio
 * ≥1, hijo directo de `<DE>` posterior a `gTotSub`/`gCamGen` — MT p.108).
 */
function buildNotaCreditoDebitoXml(cdc: string, data: NotaCreditoDebitoInput): string {
  const tipoDocDesc = TIPO_DOCUMENTO_DESC[data.tipoDocumento];
  if (!tipoDocDesc) {
    throw new Error(`buildNotaCreditoDebitoXml: tipoDocumento ${data.tipoDocumento} no soportado`);
  }

  assertNoIssues([
    ...validateCdcMatchesData(cdc, data),
    ...validateTotalesConsistency(data.items, data.totales),
    ...validateDocumentosAsociados(data.documentosAsociados),
  ]);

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

  // gCamNCDE (E400) — motivo de emisión. Sin gCamFE ni gCamCond (MT p.171 E600a).
  gDtipDE
    .ele("gCamNCDE")
    .ele("iMotEmi")
    .txt(String(data.motivoEmision.iMotEmi))
    .up()
    .ele("dDesMotEmi")
    .txt(MOTIVO_EMISION_DESC[data.motivoEmision.iMotEmi])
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

  // gCamDEAsoc (H001) — hijo directo de <DE>, posterior a gTotSub (MT p.58 Tabla I, p.108).
  for (const asoc of data.documentosAsociados) {
    const gCamDEAsoc = de.ele("gCamDEAsoc");
    gCamDEAsoc.ele("iTipDocAso").txt(String(asoc.iTipDocAso)).up();

    if (asoc.iTipDocAso === TipoDocumentoAsociado.ELECTRONICO) {
      // dCdCDERef ya fue validado como presente por validateDocumentosAsociados() arriba.
      gCamDEAsoc.ele("dCdCDERef").txt(asoc.dCdCDERef as string).up();
    } else if (asoc.iTipDocAso === TipoDocumentoAsociado.IMPRESO) {
      if (asoc.dNTimDI) gCamDEAsoc.ele("dNTimDI").txt(asoc.dNTimDI).up();
      if (asoc.dEstDocAso) gCamDEAsoc.ele("dEstDocAso").txt(asoc.dEstDocAso).up();
      if (asoc.dPExpDocAso) gCamDEAsoc.ele("dPExpDocAso").txt(asoc.dPExpDocAso).up();
      if (asoc.dNumDocAso) gCamDEAsoc.ele("dNumDocAso").txt(asoc.dNumDocAso).up();
      if (asoc.iTipoDocAso !== undefined) gCamDEAsoc.ele("iTipoDocAso").txt(String(asoc.iTipoDocAso)).up();
      if (asoc.dFecEmiDI) gCamDEAsoc.ele("dFecEmiDI").txt(asoc.dFecEmiDI).up();
      if (asoc.dNumComRet) gCamDEAsoc.ele("dNumComRet").txt(asoc.dNumComRet).up();
      if (asoc.dNumResCF) gCamDEAsoc.ele("dNumResCF").txt(asoc.dNumResCF).up();
    } else if (asoc.iTipDocAso === TipoDocumentoAsociado.CONSTANCIA_ELECTRONICA) {
      if (asoc.iTipCons !== undefined) gCamDEAsoc.ele("iTipCons").txt(String(asoc.iTipCons)).up();
      if (asoc.dNumCons) gCamDEAsoc.ele("dNumCons").txt(asoc.dNumCons).up();
      if (asoc.dNumControl) gCamDEAsoc.ele("dNumControl").txt(asoc.dNumControl).up();
    }

    gCamDEAsoc.up();
  }

  de.up();
  doc.up();

  return doc.end({ prettyPrint: false });
}

export function buildNotaCreditoElectronicaXml(cdc: string, input: NotaCreditoElectronicaInput): string {
  return buildNotaCreditoDebitoXml(cdc, NotaCreditoElectronicaInputSchema.parse(input));
}

export function buildNotaDebitoElectronicaXml(cdc: string, input: NotaDebitoElectronicaInput): string {
  return buildNotaCreditoDebitoXml(cdc, NotaDebitoElectronicaInputSchema.parse(input));
}
