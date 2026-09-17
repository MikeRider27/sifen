import { create } from "xmlbuilder2";
import {
  MotivoEmisionNotaRemision,
  NotaRemisionElectronicaInput,
  NotaRemisionElectronicaInputSchema,
  ResponsableEmisionNotaRemision,
  TipoDocumentoAsociado,
  TipoDocumentoElectronico,
  TipoEmision,
} from "@sifen/shared-types";
import { assertNoIssues, validateCdcMatchesData, validateDocumentosAsociados } from "../../validation";

const SIFEN_NAMESPACE = "http://ekuatia.set.gov.py/sifen/xsd";
const SIFEN_SCHEMA_LOCATION = "https://ekuatia.set.gov.py/sifen/xsd siRecepDE_v150.xsd";

const TIPO_EMISION_DESC: Record<TipoEmision, string> = {
  [TipoEmision.NORMAL]: "Normal",
  [TipoEmision.CONTINGENCIA]: "Contingencia",
};

const TIPO_DOCUMENTO_DESC = "Nota de remisión electrónica"; // MT p.62, tabla C002 — único valor para iTiDE=7

/** dDesMotEmiNR exacto por código (MT p.78-79, tabla E501/E502). */
const MOTIVO_EMISION_NR_DESC: Record<MotivoEmisionNotaRemision, string> = {
  [MotivoEmisionNotaRemision.TRASLADO_POR_VENTA]: "Traslado por venta",
  [MotivoEmisionNotaRemision.TRASLADO_POR_CONSIGNACION]: "Traslado por consignación",
  [MotivoEmisionNotaRemision.EXPORTACION]: "Exportación",
  [MotivoEmisionNotaRemision.TRASLADO_POR_COMPRA]: "Traslado por compra",
  [MotivoEmisionNotaRemision.IMPORTACION]: "Importación",
  [MotivoEmisionNotaRemision.TRASLADO_POR_DEVOLUCION]: "Traslado por devolución",
  [MotivoEmisionNotaRemision.TRASLADO_ENTRE_LOCALES_DE_LA_EMPRESA]: "Traslado entre locales de la empresa",
  [MotivoEmisionNotaRemision.TRASLADO_DE_BIENES_POR_TRANSFORMACION]: "Traslado de bienes por transformación",
  [MotivoEmisionNotaRemision.TRASLADO_DE_BIENES_POR_REPARACION]: "Traslado de bienes por reparación",
  [MotivoEmisionNotaRemision.TRASLADO_POR_EMISOR_MOVIL]: "Traslado por emisor móvil",
  [MotivoEmisionNotaRemision.EXHIBICION_O_DEMOSTRACION]: "Exhibición o demostración",
  [MotivoEmisionNotaRemision.PARTICIPACION_EN_FERIAS]: "Participación en ferias",
  [MotivoEmisionNotaRemision.TRASLADO_DE_ENCOMIENDA]: "Traslado de encomienda",
  [MotivoEmisionNotaRemision.DECOMISO]: "Decomiso",
  [MotivoEmisionNotaRemision.OTRO]: "Otro",
};

/** dDesRespEmiNR exacto por código (MT p.78, E503/E504). */
const RESPONSABLE_EMISION_NR_DESC: Record<ResponsableEmisionNotaRemision, string> = {
  [ResponsableEmisionNotaRemision.EMISOR_DE_LA_FACTURA]: "Emisor de la factura",
  [ResponsableEmisionNotaRemision.POSEEDOR_DE_LA_FACTURA_Y_BIENES]: "Poseedor de la factura y bienes",
  [ResponsableEmisionNotaRemision.EMPRESA_TRANSPORTISTA]: "Empresa transportista",
  [ResponsableEmisionNotaRemision.DESPACHANTE_DE_ADUANAS]: "Despachante de Aduanas",
  [ResponsableEmisionNotaRemision.AGENTE_DE_TRANSPORTE_O_INTERMEDIARIO]: "Agente de transporte o intermediario",
};

/**
 * Construye el XML sin firmar de una Nota de Remisión Electrónica (iTiDE=7,
 * MT p.62). Estructuralmente distinta de los demás comprobantes (verificado
 * contra el Manual Técnico, capítulo 10.4):
 * - Sin `gCamCond` (p.171, regla E600a) y sin `gTotSub` (p.102, regla F001,
 *   "No informar si C002=7").
 * - Ítems sin precio unitario ni IVA (`dPUniProSer` "No informar si C002=7",
 *   p.87) — no hay grupos `gValorItem`/`gCamIVA`.
 * - `gTransp` obligatorio (p.95-101, "Obligatorio si C002=7") en vez de
 *   opcional, con sus subgrupos `gCamSal`/`gCamEnt`/`gVehTras`/`gCamTrans`.
 * - `gCamDEAsoc` es opcional (p.108, "Opcional si C002=1 o 7").
 */
export function buildNotaRemisionElectronicaXml(cdc: string, rawInput: NotaRemisionElectronicaInput): string {
  const data = NotaRemisionElectronicaInputSchema.parse(rawInput);

  assertNoIssues([...validateCdcMatchesData(cdc, data), ...validateDocumentosAsociados(data.documentosAsociados)]);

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
  gTimb.ele("iTiDE").txt(String(TipoDocumentoElectronico.NOTA_REMISION_ELECTRONICA)).up();
  gTimb.ele("dDesTiDE").txt(TIPO_DOCUMENTO_DESC).up();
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

  // gCamNRE (E500) — motivo/responsable de emisión. Sin gCamFE ni gCamCond.
  const gCamNRE = gDtipDE.ele("gCamNRE");
  gCamNRE.ele("iMotEmiNR").txt(String(data.motivoEmision.iMotEmiNR)).up();
  gCamNRE.ele("dDesMotEmiNR").txt(MOTIVO_EMISION_NR_DESC[data.motivoEmision.iMotEmiNR]).up();
  gCamNRE.ele("iRespEmiNR").txt(String(data.motivoEmision.iRespEmiNR)).up();
  gCamNRE.ele("dDesRespEmiNR").txt(RESPONSABLE_EMISION_NR_DESC[data.motivoEmision.iRespEmiNR]).up();
  if (data.motivoEmision.dKmR !== undefined) gCamNRE.ele("dKmR").txt(String(data.motivoEmision.dKmR)).up();
  if (data.motivoEmision.dFecEm) gCamNRE.ele("dFecEm").txt(data.motivoEmision.dFecEm).up();
  gCamNRE.up();

  // gCamItem (E700) — sin gValorItem ni gCamIVA: "No informar si C002=7" (MT p.87).
  for (const item of data.items) {
    const gCamItem = gDtipDE.ele("gCamItem");
    gCamItem.ele("dCodInt").txt(item.dCodInt).up();
    gCamItem.ele("dDesProSer").txt(item.dDesProSer).up();
    gCamItem.ele("cUniMed").txt(String(item.cUniMed)).up();
    gCamItem.ele("dDesUniMed").txt(item.dDesUniMed).up();
    gCamItem.ele("dCantProSer").txt(String(item.dCantProSer)).up();
    gCamItem.up();
  }

  // gTransp (E900) — obligatorio para NRE (MT p.95-101).
  const gTransp = gDtipDE.ele("gTransp");
  const t = data.transporte;
  gTransp.ele("iTipTrans").txt(String(t.iTipTrans)).up();
  gTransp.ele("iModTrans").txt(String(t.iModTrans)).up();
  gTransp.ele("iRespFlete").txt(String(t.iRespFlete)).up();
  if (t.cCondNeg) gTransp.ele("cCondNeg").txt(t.cCondNeg).up();
  if (t.dNuManif) gTransp.ele("dNuManif").txt(t.dNuManif).up();
  if (t.dNuDespImp) gTransp.ele("dNuDespImp").txt(t.dNuDespImp).up();
  if (t.dIniTras) gTransp.ele("dIniTras").txt(t.dIniTras).up();
  if (t.dFinTras) gTransp.ele("dFinTras").txt(t.dFinTras).up();
  if (t.cPaisDest) gTransp.ele("cPaisDest").txt(t.cPaisDest).up();
  if (t.dDesPaisDest) gTransp.ele("dDesPaisDest").txt(t.dDesPaisDest).up();

  const gCamSal = gTransp.ele("gCamSal");
  gCamSal.ele("dDirLocSal").txt(t.salida.dDirLocSal).up();
  gCamSal.ele("dNumCasSal").txt(t.salida.dNumCasSal).up();
  if (t.salida.dComp1Sal) gCamSal.ele("dComp1Sal").txt(t.salida.dComp1Sal).up();
  if (t.salida.dComp2Sal) gCamSal.ele("dComp2Sal").txt(t.salida.dComp2Sal).up();
  gCamSal.ele("cDepSal").txt(String(t.salida.cDepSal)).up();
  gCamSal.ele("dDesDepSal").txt(t.salida.dDesDepSal).up();
  if (t.salida.cDisSal !== undefined) gCamSal.ele("cDisSal").txt(String(t.salida.cDisSal)).up();
  if (t.salida.dDesDisSal) gCamSal.ele("dDesDisSal").txt(t.salida.dDesDisSal).up();
  gCamSal.ele("cCiuSal").txt(String(t.salida.cCiuSal)).up();
  gCamSal.ele("dDesCiuSal").txt(t.salida.dDesCiuSal).up();
  if (t.salida.dTelSal) gCamSal.ele("dTelSal").txt(t.salida.dTelSal).up();
  gCamSal.up();

  for (const entrega of t.entregas) {
    const gCamEnt = gTransp.ele("gCamEnt");
    gCamEnt.ele("dDirLocEnt").txt(entrega.dDirLocEnt).up();
    gCamEnt.ele("dNumCasEnt").txt(entrega.dNumCasEnt).up();
    if (entrega.dComp1Ent) gCamEnt.ele("dComp1Ent").txt(entrega.dComp1Ent).up();
    if (entrega.dComp2Ent) gCamEnt.ele("dComp2Ent").txt(entrega.dComp2Ent).up();
    gCamEnt.ele("cDepEnt").txt(String(entrega.cDepEnt)).up();
    gCamEnt.ele("dDesDepEnt").txt(entrega.dDesDepEnt).up();
    if (entrega.cDisEnt !== undefined) gCamEnt.ele("cDisEnt").txt(String(entrega.cDisEnt)).up();
    if (entrega.dDesDisEnt) gCamEnt.ele("dDesDisEnt").txt(entrega.dDesDisEnt).up();
    gCamEnt.ele("cCiuEnt").txt(String(entrega.cCiuEnt)).up();
    gCamEnt.ele("dDesCiuEnt").txt(entrega.dDesCiuEnt).up();
    if (entrega.dTelEnt) gCamEnt.ele("dTelEnt").txt(entrega.dTelEnt).up();
    gCamEnt.up();
  }

  for (const vehiculo of t.vehiculos) {
    const gVehTras = gTransp.ele("gVehTras");
    if (vehiculo.dTiVehTras) gVehTras.ele("dTiVehTras").txt(vehiculo.dTiVehTras).up();
    if (vehiculo.dMarVeh) gVehTras.ele("dMarVeh").txt(vehiculo.dMarVeh).up();
    if (vehiculo.dTipIdenVeh) gVehTras.ele("dTipIdenVeh").txt(vehiculo.dTipIdenVeh).up();
    if (vehiculo.dNroIDVeh) gVehTras.ele("dNroIDVeh").txt(vehiculo.dNroIDVeh).up();
    if (vehiculo.dAdicVeh) gVehTras.ele("dAdicVeh").txt(vehiculo.dAdicVeh).up();
    if (vehiculo.dNroMatVeh) gVehTras.ele("dNroMatVeh").txt(vehiculo.dNroMatVeh).up();
    if (vehiculo.dNroVuelo) gVehTras.ele("dNroVuelo").txt(vehiculo.dNroVuelo).up();
    gVehTras.up();
  }

  const gCamTrans = gTransp.ele("gCamTrans");
  const tr = t.transportista;
  gCamTrans.ele("iNatTrans").txt(String(tr.iNatTrans)).up();
  if (tr.dNomTrans) gCamTrans.ele("dNomTrans").txt(tr.dNomTrans).up();
  if (tr.dRucTrans) gCamTrans.ele("dRucTrans").txt(tr.dRucTrans).up();
  if (tr.dDVTrans) gCamTrans.ele("dDVTrans").txt(tr.dDVTrans).up();
  if (tr.iTipIDTrans !== undefined) gCamTrans.ele("iTipIDTrans").txt(String(tr.iTipIDTrans)).up();
  if (tr.dDTipIDTrans) gCamTrans.ele("dDTipIDTrans").txt(tr.dDTipIDTrans).up();
  if (tr.dNumIDTrans) gCamTrans.ele("dNumIDTrans").txt(tr.dNumIDTrans).up();
  if (tr.cNacTrans) gCamTrans.ele("cNacTrans").txt(tr.cNacTrans).up();
  if (tr.dDesNacTrans) gCamTrans.ele("dDesNacTrans").txt(tr.dDesNacTrans).up();
  if (tr.dNumIDChof) gCamTrans.ele("dNumIDChof").txt(tr.dNumIDChof).up();
  if (tr.dNomChof) gCamTrans.ele("dNomChof").txt(tr.dNomChof).up();
  if (tr.dDomFisc) gCamTrans.ele("dDomFisc").txt(tr.dDomFisc).up();
  if (tr.dDirChof) gCamTrans.ele("dDirChof").txt(tr.dDirChof).up();
  if (tr.dNombAg) gCamTrans.ele("dNombAg").txt(tr.dNombAg).up();
  if (tr.dRucAg) gCamTrans.ele("dRucAg").txt(tr.dRucAg).up();
  if (tr.dDVAg) gCamTrans.ele("dDVAg").txt(tr.dDVAg).up();
  if (tr.dDirAge) gCamTrans.ele("dDirAge").txt(tr.dDirAge).up();
  gCamTrans.up();

  gTransp.up();
  gDtipDE.up();

  // Sin gTotSub (MT p.102, regla F001: "No informar si C002=7").

  // gCamDEAsoc (H001) — opcional para NRE (MT p.108, "Opcional si C002=1 o 7").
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
