import { DocumentoItemDto, TotalesDto } from "@sifen/shared-types";
import { ValidationIssue } from "./types";

const EPSILON = 0.01;

function isClose(a: number, b: number): boolean {
  return Math.abs(a - b) <= EPSILON;
}

/**
 * `gTotSub` (MT p.102-107) es aritméticamente derivable de los ítems: SIFEN
 * rechaza un DE cuyos totales no cierran contra la suma de sus líneas. No
 * hay una regla de manual citable para cada suma exacta (el manual da los
 * campos, no las fórmulas), así que estas son identidades contables básicas
 * que cualquier comprobante de venta debe cumplir independientemente de eso.
 * Solo aplica a Factura/Autofactura/NC/ND — Nota de Remisión no lleva
 * `gTotSub` (MT p.102, regla F001).
 */
export function validateTotalesConsistency(items: DocumentoItemDto[], totales: TotalesDto): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  const sumaItems = items.reduce((acc, item) => acc + item.dTotOpeItem, 0);
  if (!isClose(sumaItems, totales.dTotOpe)) {
    issues.push({
      code: "TOTALES_SUMA_ITEMS",
      message: `dTotOpe (${totales.dTotOpe}) no coincide con la suma de dTotOpeItem de los ítems (${sumaItems})`,
      path: "totales.dTotOpe",
    });
  }

  const sumaSubtotales = totales.dSubExe + totales.dSubExo + totales.dSub5 + totales.dSub10;
  if (!isClose(sumaSubtotales, totales.dTotOpe)) {
    issues.push({
      code: "TOTALES_SUMA_SUBTOTALES",
      message: `dSubExe + dSubExo + dSub5 + dSub10 (${sumaSubtotales}) no coincide con dTotOpe (${totales.dTotOpe})`,
      path: "totales",
    });
  }

  const totalGralEsperado = totales.dTotOpe - totales.dTotDesc;
  if (!isClose(totalGralEsperado, totales.dTotGralOpe)) {
    issues.push({
      code: "TOTALES_TOTAL_GENERAL",
      message: `dTotGralOpe (${totales.dTotGralOpe}) no coincide con dTotOpe - dTotDesc (${totalGralEsperado})`,
      path: "totales.dTotGralOpe",
    });
  }

  const sumaIva = totales.dIVA5 + totales.dIVA10;
  if (!isClose(sumaIva, totales.dTotIVA)) {
    issues.push({
      code: "TOTALES_SUMA_IVA",
      message: `dIVA5 + dIVA10 (${sumaIva}) no coincide con dTotIVA (${totales.dTotIVA})`,
      path: "totales.dTotIVA",
    });
  }

  const sumaBaseGrav = totales.dBaseGrav5 + totales.dBaseGrav10;
  if (!isClose(sumaBaseGrav, totales.dTBasGraIVA)) {
    issues.push({
      code: "TOTALES_SUMA_BASE_GRAVADA",
      message: `dBaseGrav5 + dBaseGrav10 (${sumaBaseGrav}) no coincide con dTBasGraIVA (${totales.dTBasGraIVA})`,
      path: "totales.dTBasGraIVA",
    });
  }

  return issues;
}
