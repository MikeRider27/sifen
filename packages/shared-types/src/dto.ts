import { z } from "zod";
import {
  AfectacionIva,
  CondicionOperacion,
  ModalidadTransporte,
  MotivoEmisionNotaCreditoDebito,
  MotivoEmisionNotaRemision,
  NaturalezaTransportista,
  NaturalezaVendedorAutofactura,
  ResponsableEmisionNotaRemision,
  ResponsableFlete,
  TipoContribuyente,
  TipoDocumentoAsociado,
  TipoDocumentoElectronico,
  TipoDocumentoImpresoAsociado,
  TipoEmision,
  TipoTransporte,
} from "./enums";

/**
 * DTOs de entrada para packages/sifen-client: representan los datos ya
 * resueltos/validados a nivel de negocio (numeración asignada, cliente
 * snapshoteado, etc.) que se transforman 1:1 en el XML del DE.
 * Nombres de campos alineados a los tags SIFEN (dRucEm, iTiDE, ...) para
 * que el mapeo XML sea directo y auditable contra el Manual Técnico.
 */

export const EmisorDtoSchema = z.object({
  dRucEm: z.string().regex(/^\d+$/),
  dDVEmi: z.string().regex(/^\d$/),
  iTipCont: z.nativeEnum(TipoContribuyente),
  dNomEmi: z.string().min(1).max(255),
  dNomFanEmi: z.string().max(255).optional(),
  dDirEmi: z.string().min(1).max(255),
  dNumCas: z.string().default("0"),
  cDepEmi: z.number().int(),
  dDesDepEmi: z.string(),
  cCiuEmi: z.number().int(),
  dDesCiuEmi: z.string(),
  dTelEmi: z.string().optional(),
  dEmailE: z.string().email().optional(),
  actividadesEconomicas: z
    .array(
      z.object({
        cActEco: z.string(),
        dDesActEco: z.string(),
      }),
    )
    .min(1),
});
export type EmisorDto = z.infer<typeof EmisorDtoSchema>;

export const ReceptorDtoSchema = z.object({
  iNatRec: z.number().int().min(1).max(2), // 1=contribuyente, 2=no contribuyente
  iTiOpe: z.number().int(),
  cPaisRec: z.string().length(3).default("PRY"),
  dRucRec: z.string().regex(/^\d+$/).optional(),
  dDVRec: z.string().regex(/^\d$/).optional(),
  dNomRec: z.string().min(1).max(255),
  dDirRec: z.string().max(255).optional(),
  dTelRec: z.string().optional(),
  dEmailRec: z.string().email().optional(),
});
export type ReceptorDto = z.infer<typeof ReceptorDtoSchema>;

export const TimbradoNumeracionDtoSchema = z.object({
  dNumTim: z.string().regex(/^\d{8}$/),
  dEst: z.string().regex(/^\d{3}$/),
  dPunExp: z.string().regex(/^\d{3}$/),
  dNumDoc: z.string().regex(/^\d{7}$/),
  dSerieNum: z.string().length(2).optional(),
  dFeIniT: z.string(), // ISO date
});
export type TimbradoNumeracionDto = z.infer<typeof TimbradoNumeracionDtoSchema>;

export const ItemIvaDtoSchema = z.object({
  iAfecIVA: z.nativeEnum(AfectacionIva),
  dPropIVA: z.number().default(100),
  dTasaIVA: z.number(), // 0, 5 o 10
  dBasGravIVA: z.number(),
  dLiqIVAItem: z.number(),
});

export const DocumentoItemDtoSchema = z.object({
  dCodInt: z.string().max(50),
  dDesProSer: z.string().min(1).max(500),
  cUniMed: z.number().int(),
  dDesUniMed: z.string(),
  dCantProSer: z.number().positive(),
  dPUniProSer: z.number().nonnegative(),
  dDescItem: z.number().nonnegative().default(0),
  dTotBruOpeItem: z.number(),
  dTotOpeItem: z.number(),
  gCamIVA: ItemIvaDtoSchema,
});
export type DocumentoItemDto = z.infer<typeof DocumentoItemDtoSchema>;

export const TotalesDtoSchema = z.object({
  dSubExe: z.number().default(0),
  dSubExo: z.number().default(0),
  dSub5: z.number().default(0),
  dSub10: z.number().default(0),
  dTotOpe: z.number(),
  dTotDesc: z.number().default(0),
  dTotGralOpe: z.number(),
  dIVA5: z.number().default(0),
  dIVA10: z.number().default(0),
  dTotIVA: z.number(),
  dBaseGrav5: z.number().default(0),
  dBaseGrav10: z.number().default(0),
  dTBasGraIVA: z.number(),
});
export type TotalesDto = z.infer<typeof TotalesDtoSchema>;

/**
 * Campos comunes a todo Documento Electrónico "de venta" (Factura,
 * Autofactura, NC, ND): identificación, emisor/receptor, timbrado, moneda,
 * ítems y totales. `gCamCond` (condición de operación) NO está acá porque
 * solo aplica a Factura/Autofactura (MT p.171, regla E600a) — se agrega en
 * `ComprobanteVentaBaseSchema`.
 */
const DocumentoElectronicoBaseSchema = z.object({
  tipoEmision: z.nativeEnum(TipoEmision).default(TipoEmision.NORMAL),
  fechaFirma: z.string(), // ISO datetime, usado en dFecFirma
  fechaEmision: z.string(), // ISO datetime, usado en dFeEmiDE
  codigoSeguridad: z.string().regex(/^\d{9}$/), // dCodSeg, aleatorio no secuencial
  emisor: EmisorDtoSchema,
  receptor: ReceptorDtoSchema,
  timbrado: TimbradoNumeracionDtoSchema,
  moneda: z.string().length(3).default("PYG"),
  items: z.array(DocumentoItemDtoSchema).min(1),
  totales: TotalesDtoSchema,
});

/**
 * Campos comunes a los "comprobantes de venta" que comparten exactamente la
 * misma estructura de XML (MT §5, p.22): Factura Electrónica y Autofactura
 * Electrónica difieren solo en `tipoDocumento`/`dDesTiDE` — no hay grupos
 * adicionales para Autofactura. Ver packages/sifen-client xml/builders.
 */
const ComprobanteVentaBaseSchema = DocumentoElectronicoBaseSchema.extend({
  condicionOperacion: z.nativeEnum(CondicionOperacion),
});

/** Entrada completa para construir una Factura Electrónica (iTiDE=1) */
export const FacturaElectronicaInputSchema = ComprobanteVentaBaseSchema.extend({
  tipoDocumento: z.literal(TipoDocumentoElectronico.FACTURA_ELECTRONICA),
});
export type FacturaElectronicaInput = z.infer<typeof FacturaElectronicaInputSchema>;

/**
 * gCamAE — datos del vendedor real en una Autofactura (MT p.75-76, E300-E322).
 * `receptor` en una Autofactura NO es el vendedor: es una autorreferencia al
 * propio emisor (MT p.165-166, reglas D201/D206e) — el vendedor real (quien
 * no puede emitir su propio DE, p.ej. persona física sin RUC) se describe acá.
 * `iTipIDVen`/`dDTipIDVen` (tipo de documento de identidad) no tienen tabla de
 * códigos verificada contra el manual, así que se acepta la descripción tal
 * cual la provee el caller en vez de derivarla de un lookup inventado.
 */
export const CamposAutofacturaDtoSchema = z.object({
  iNatVen: z.nativeEnum(NaturalezaVendedorAutofactura),
  iTipIDVen: z.number().int().optional(),
  dDTipIDVen: z.string().optional(),
  dNumIDVen: z.string().optional(),
  dNomVen: z.string().min(1).max(255),
  dDirVen: z.string().min(1).max(255),
  dNumCasVen: z.string().default("0"),
  cDepVen: z.number().int(),
  dDesDepVen: z.string(),
  cDisVen: z.number().int().optional(),
  dDesDisVen: z.string().optional(),
  cCiuVen: z.number().int(),
  dDesCiuVen: z.string(),
  // Lugar donde se realiza la transacción (E316-E322), si difiere del domicilio del vendedor.
  dDirProv: z.string().optional(),
  cDepProv: z.number().int().optional(),
  dDesDepProv: z.string().optional(),
  cDisProv: z.number().int().optional(),
  dDesDisProv: z.string().optional(),
  cCiuProv: z.number().int().optional(),
  dDesCiuProv: z.string().optional(),
});
export type CamposAutofacturaDto = z.infer<typeof CamposAutofacturaDtoSchema>;

/**
 * Entrada completa para construir una Autofactura Electrónica (iTiDE=4) —
 * usada cuando el emisor compra a alguien que no puede emitir su propio DE
 * (p.ej. persona física sin RUC). A diferencia de Factura:
 * - `receptor` es autorreferencia al emisor: `iNatRec` debe ser 1
 *   (Contribuyente) y `dRucRec` debe ser igual al RUC del emisor
 *   (MT p.165-166, reglas D201/D206e) — validado acá porque es una regla
 *   cruzada entre dos campos que Zod no puede expresar como tipo.
 * - `condicionOperacion` debe ser Contado; crédito no está permitido (MT p.171).
 * - Agrega el grupo `gCamAE` con los datos reales del vendedor.
 */
const AutofacturaElectronicaObjectSchema = ComprobanteVentaBaseSchema.extend({
  tipoDocumento: z.literal(TipoDocumentoElectronico.AUTOFACTURA_ELECTRONICA),
  condicionOperacion: z.literal(CondicionOperacion.CONTADO),
  datosVendedor: CamposAutofacturaDtoSchema,
});

/**
 * Versión con validación cruzada (receptor = autorreferencia al emisor) para
 * usar en `.parse()`. Se mantiene separada de `AutofacturaElectronicaObjectSchema`
 * porque `z.discriminatedUnion` (ver `ComprobanteVentaInputSchema` más abajo)
 * no acepta miembros envueltos en `.superRefine()`, solo `ZodObject` planos.
 */
export const AutofacturaElectronicaInputSchema = AutofacturaElectronicaObjectSchema.superRefine((data, ctx) => {
  if (data.receptor.iNatRec !== 1) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["receptor", "iNatRec"],
      message: "En Autofactura, iNatRec del receptor debe ser 1 (Contribuyente) — MT p.165, regla D201",
    });
  }
  if (data.receptor.dRucRec !== data.emisor.dRucEm) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["receptor", "dRucRec"],
      message:
        "En Autofactura, el RUC del receptor debe ser igual al RUC del emisor (autorreferencia) — MT p.166, regla D206e",
    });
  }
});
export type AutofacturaElectronicaInput = z.infer<typeof AutofacturaElectronicaInputSchema>;

/** Unión discriminada de los tipos de "comprobante de venta" soportados hoy por el XML builder. */
export const ComprobanteVentaInputSchema = z.discriminatedUnion("tipoDocumento", [
  FacturaElectronicaInputSchema,
  AutofacturaElectronicaObjectSchema,
]);
export type ComprobanteVentaInput = z.infer<typeof ComprobanteVentaInputSchema>;

/** gCamNCDE — motivo de emisión de Nota de Crédito/Débito (MT p.77, E401/E402) */
export const MotivoEmisionNotaCreditoDebitoDtoSchema = z.object({
  iMotEmi: z.nativeEnum(MotivoEmisionNotaCreditoDebito),
});
export type MotivoEmisionNotaCreditoDebitoDto = z.infer<typeof MotivoEmisionNotaCreditoDebitoDtoSchema>;

/**
 * gCamDEAsoc — Documento(s) asociado(s) (MT p.108-109, grupo H, 0-99
 * ocurrencias). Referencia al DE original por CDC (H002=1, electrónico),
 * por datos de timbrado (H002=2, impreso) o por constancia (H002=3) — ramas
 * mutuamente excluyentes según `iTipDocAso`. Obligatorio (≥1) para
 * Autofactura/NC/ND (MT p.108, H001), opcional para Factura/NRE.
 */
export const DocumentoAsociadoDtoSchema = z.object({
  iTipDocAso: z.nativeEnum(TipoDocumentoAsociado),
  // H002=1 (Electrónico)
  dCdCDERef: z.string().length(44).optional(),
  // H002=2 (Impreso)
  dNTimDI: z.string().optional(),
  dEstDocAso: z.string().optional(),
  dPExpDocAso: z.string().optional(),
  dNumDocAso: z.string().optional(),
  iTipoDocAso: z.nativeEnum(TipoDocumentoImpresoAsociado).optional(),
  dFecEmiDI: z.string().optional(),
  dNumComRet: z.string().optional(),
  dNumResCF: z.string().optional(),
  // H002=3 (Constancia)
  iTipCons: z.number().int().optional(),
  dNumCons: z.string().optional(),
  dNumControl: z.string().optional(),
});
export type DocumentoAsociadoDto = z.infer<typeof DocumentoAsociadoDtoSchema>;

/**
 * Campos comunes a Nota de Crédito y Nota de Débito Electrónica (MT p.77,
 * p.108): comparten motivo de emisión (`gCamNCDE`) y documento(s)
 * asociado(s) obligatorios (`gCamDEAsoc`, mínimo 1). No llevan `gCamCond`
 * (MT p.171, regla E600a) ni `gTransp` (MT p.95-101, "No informar si
 * C002=4,5,6").
 */
const NotaCreditoDebitoBaseSchema = DocumentoElectronicoBaseSchema.extend({
  motivoEmision: MotivoEmisionNotaCreditoDebitoDtoSchema,
  documentosAsociados: z.array(DocumentoAsociadoDtoSchema).min(1),
});

/** Entrada completa para construir una Nota de Crédito Electrónica (iTiDE=5) */
export const NotaCreditoElectronicaInputSchema = NotaCreditoDebitoBaseSchema.extend({
  tipoDocumento: z.literal(TipoDocumentoElectronico.NOTA_CREDITO_ELECTRONICA),
});
export type NotaCreditoElectronicaInput = z.infer<typeof NotaCreditoElectronicaInputSchema>;

/** Entrada completa para construir una Nota de Débito Electrónica (iTiDE=6) */
export const NotaDebitoElectronicaInputSchema = NotaCreditoDebitoBaseSchema.extend({
  tipoDocumento: z.literal(TipoDocumentoElectronico.NOTA_DEBITO_ELECTRONICA),
});
export type NotaDebitoElectronicaInput = z.infer<typeof NotaDebitoElectronicaInputSchema>;

/** gCamNRE — motivo/responsable de emisión de la Nota de Remisión (MT p.76-79, E501-E506) */
export const MotivoEmisionNotaRemisionDtoSchema = z.object({
  iMotEmiNR: z.nativeEnum(MotivoEmisionNotaRemision),
  iRespEmiNR: z.nativeEnum(ResponsableEmisionNotaRemision),
  dKmR: z.number().nonnegative().optional(),
  dFecEm: z.string().optional(), // fecha futura de emisión de la factura, si aún no fue emitida
});
export type MotivoEmisionNotaRemisionDto = z.infer<typeof MotivoEmisionNotaRemisionDtoSchema>;

/** gCamSal — local de salida (MT p.97-98, E920) */
export const LocalSalidaDtoSchema = z.object({
  dDirLocSal: z.string().min(1),
  dNumCasSal: z.string().default("0"),
  dComp1Sal: z.string().optional(),
  dComp2Sal: z.string().optional(),
  cDepSal: z.number().int(),
  dDesDepSal: z.string(),
  cDisSal: z.number().int().optional(),
  dDesDisSal: z.string().optional(),
  cCiuSal: z.number().int(),
  dDesCiuSal: z.string(),
  dTelSal: z.string().optional(),
});
export type LocalSalidaDto = z.infer<typeof LocalSalidaDtoSchema>;

/** gCamEnt — local de entrega (MT p.98-99, E940, 0-99 ocurrencias) */
export const LocalEntregaDtoSchema = z.object({
  dDirLocEnt: z.string().min(1),
  dNumCasEnt: z.string().default("0"),
  dComp1Ent: z.string().optional(),
  dComp2Ent: z.string().optional(),
  cDepEnt: z.number().int(),
  dDesDepEnt: z.string(),
  cDisEnt: z.number().int().optional(),
  dDesDisEnt: z.string().optional(),
  cCiuEnt: z.number().int(),
  dDesCiuEnt: z.string(),
  dTelEnt: z.string().optional(),
});
export type LocalEntregaDto = z.infer<typeof LocalEntregaDtoSchema>;

/** gVehTras — vehículo de transporte (MT p.99-100, E960, 0-4 ocurrencias) */
export const VehiculoTransporteDtoSchema = z.object({
  dTiVehTras: z.string().optional(),
  dMarVeh: z.string().optional(),
  dTipIdenVeh: z.string().optional(),
  dNroIDVeh: z.string().optional(),
  dAdicVeh: z.string().optional(),
  dNroMatVeh: z.string().optional(),
  dNroVuelo: z.string().optional(),
});
export type VehiculoTransporteDto = z.infer<typeof VehiculoTransporteDtoSchema>;

/** gCamTrans — transportista (MT p.100-102, E980) */
export const TransportistaDtoSchema = z.object({
  iNatTrans: z.nativeEnum(NaturalezaTransportista),
  dNomTrans: z.string().optional(),
  dRucTrans: z.string().regex(/^\d+$/).optional(),
  dDVTrans: z.string().regex(/^\d$/).optional(),
  iTipIDTrans: z.number().int().optional(),
  dDTipIDTrans: z.string().optional(),
  dNumIDTrans: z.string().optional(),
  cNacTrans: z.string().optional(),
  dDesNacTrans: z.string().optional(),
  dNumIDChof: z.string().optional(),
  dNomChof: z.string().optional(),
  dDomFisc: z.string().optional(),
  dDirChof: z.string().optional(),
  dNombAg: z.string().optional(),
  dRucAg: z.string().optional(),
  dDVAg: z.string().optional(),
  dDirAge: z.string().optional(),
});
export type TransportistaDto = z.infer<typeof TransportistaDtoSchema>;

/**
 * gTransp — grupo de transporte (MT p.95-102, E900-E999). Obligatorio en
 * Nota de Remisión (iTiDE=7), opcional en Factura, prohibido en
 * Autofactura/NC/ND.
 */
export const TransporteDtoSchema = z.object({
  iTipTrans: z.nativeEnum(TipoTransporte),
  iModTrans: z.nativeEnum(ModalidadTransporte),
  iRespFlete: z.nativeEnum(ResponsableFlete),
  cCondNeg: z.string().optional(),
  dNuManif: z.string().optional(),
  dNuDespImp: z.string().optional(),
  dIniTras: z.string().optional(),
  dFinTras: z.string().optional(),
  cPaisDest: z.string().length(3).optional(),
  dDesPaisDest: z.string().optional(),
  salida: LocalSalidaDtoSchema,
  entregas: z.array(LocalEntregaDtoSchema).min(1),
  vehiculos: z.array(VehiculoTransporteDtoSchema).default([]),
  transportista: TransportistaDtoSchema,
});
export type TransporteDto = z.infer<typeof TransporteDtoSchema>;

/**
 * gCamItem simplificado para Nota de Remisión (MT p.87): sin precio unitario
 * ni IVA — `dPUniProSer` es "No informar si C002=7", y sin `gTotSub` a nivel
 * de documento (MT p.102, regla F001) no hay totales que calcular por ítem.
 */
export const DocumentoItemRemisionDtoSchema = z.object({
  dCodInt: z.string().max(50),
  dDesProSer: z.string().min(1).max(500),
  cUniMed: z.number().int(),
  dDesUniMed: z.string(),
  dCantProSer: z.number().positive(),
});
export type DocumentoItemRemisionDto = z.infer<typeof DocumentoItemRemisionDtoSchema>;

/**
 * Entrada completa para construir una Nota de Remisión Electrónica (iTiDE=7).
 * Difiere estructuralmente del resto de comprobantes: no lleva `gCamCond`
 * (MT p.171, regla E600a) ni `gTotSub` (MT p.102, regla F001), sus ítems no
 * llevan precio/IVA (MT p.87), y `gTransp` es obligatorio (MT p.95-101) en
 * vez de opcional. `gCamDEAsoc` es opcional (MT p.108, "Opcional si C002=7").
 */
export const NotaRemisionElectronicaInputSchema = z.object({
  tipoDocumento: z.literal(TipoDocumentoElectronico.NOTA_REMISION_ELECTRONICA),
  tipoEmision: z.nativeEnum(TipoEmision).default(TipoEmision.NORMAL),
  fechaFirma: z.string(),
  fechaEmision: z.string(),
  codigoSeguridad: z.string().regex(/^\d{9}$/),
  emisor: EmisorDtoSchema,
  receptor: ReceptorDtoSchema,
  timbrado: TimbradoNumeracionDtoSchema,
  moneda: z.string().length(3).default("PYG"),
  items: z.array(DocumentoItemRemisionDtoSchema).min(1),
  motivoEmision: MotivoEmisionNotaRemisionDtoSchema,
  transporte: TransporteDtoSchema,
  documentosAsociados: z.array(DocumentoAsociadoDtoSchema).default([]),
});
export type NotaRemisionElectronicaInput = z.infer<typeof NotaRemisionElectronicaInputSchema>;

/** Campos que identifican unívocamente un DE y determinan su CDC */
export const CdcInputSchema = z.object({
  tipoDocumento: z.nativeEnum(TipoDocumentoElectronico),
  rucEmisor: z.string().regex(/^\d+$/),
  dvEmisor: z.string().regex(/^\d$/),
  establecimiento: z.string().regex(/^\d{3}$/),
  puntoExpedicion: z.string().regex(/^\d{3}$/),
  numeroDocumento: z.string().regex(/^\d{7}$/),
  tipoContribuyente: z.nativeEnum(TipoContribuyente),
  fechaEmision: z.string(), // YYYY-MM-DD
  tipoEmision: z.nativeEnum(TipoEmision),
  codigoSeguridad: z.string().regex(/^\d{9}$/),
});
export type CdcInput = z.infer<typeof CdcInputSchema>;
