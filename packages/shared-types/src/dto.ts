import { z } from "zod";
import { AfectacionIva, CondicionOperacion, TipoContribuyente, TipoDocumentoElectronico, TipoEmision } from "./enums";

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

/** Entrada completa para construir una Factura Electrónica (iTiDE=1) */
export const FacturaElectronicaInputSchema = z.object({
  tipoDocumento: z.literal(TipoDocumentoElectronico.FACTURA_ELECTRONICA),
  tipoEmision: z.nativeEnum(TipoEmision).default(TipoEmision.NORMAL),
  fechaFirma: z.string(), // ISO datetime, usado en dFecFirma
  fechaEmision: z.string(), // ISO datetime, usado en dFeEmiDE
  codigoSeguridad: z.string().regex(/^\d{9}$/), // dCodSeg, aleatorio no secuencial
  emisor: EmisorDtoSchema,
  receptor: ReceptorDtoSchema,
  timbrado: TimbradoNumeracionDtoSchema,
  condicionOperacion: z.nativeEnum(CondicionOperacion),
  moneda: z.string().length(3).default("PYG"),
  items: z.array(DocumentoItemDtoSchema).min(1),
  totales: TotalesDtoSchema,
});
export type FacturaElectronicaInput = z.infer<typeof FacturaElectronicaInputSchema>;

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
