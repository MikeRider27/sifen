import { BadRequestException } from "@nestjs/common";
import { AfectacionIva } from "@sifen/database";

export interface ItemParaCalcular {
  productoId?: string;
  codigoInterno: string;
  descripcion: string;
  cantidad: number;
  precioUnitario: number;
  unidadMedidaCodigo: number;
  unidadMedidaDesc: string;
  afectacionIva: AfectacionIva;
  tasaIva: number;
  montoDescuento?: number;
}

export interface ItemCalculado extends Required<Omit<ItemParaCalcular, "productoId">> {
  nroLinea: number;
  productoId?: string;
  totalBruto: number;
  totalItem: number;
  baseGravada: number;
  liquidacionIva: number;
}

export interface TotalesCalculados {
  subExenta: number;
  subExonerada: number;
  sub5: number;
  sub10: number;
  totalOperacion: number;
  totalDescuento: number;
  totalIva5: number;
  totalIva10: number;
  totalIva: number;
  baseGrav5: number;
  baseGrav10: number;
  totalGeneral: number;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Calcula los montos de cada ítem y los totales del documento a partir de
 * precios finales por unidad (IVA incluido) — convención habitual de
 * facturación local. El Manual Técnico no publica una fórmula de redondeo
 * (ver `packages/sifen-client/src/validation/totalesConsistency.ts`, que
 * valida identidades contables básicas, no una fórmula del manual), así que
 * usamos la identidad estándar: base = total / (1 + tasa/100),
 * iva = total - base.
 *
 * El descuento por ítem (`montoDescuento`) ya queda neteado dentro de
 * `totalItem`; por eso `totalDescuento` a nivel de documento se deja en 0
 * acá (representaría un descuento global adicional, no implementado) y
 * `totalGeneral` es simplemente `totalOperacion` — evita restar el mismo
 * descuento dos veces.
 *
 * `GRAVADO_PARCIAL` no está soportado: requiere repartir el monto entre
 * porción gravada y exenta (`dPropIVA`) y no hay una fórmula de reparto
 * verificada contra el manual — se rechaza explícitamente en vez de adivinar.
 */
export function calcularItemsYTotales(items: ItemParaCalcular[]): {
  items: ItemCalculado[];
  totales: TotalesCalculados;
} {
  const calculados: ItemCalculado[] = items.map((item, index) => {
    if (item.afectacionIva === AfectacionIva.GRAVADO_PARCIAL) {
      throw new BadRequestException(
        `Ítem ${index + 1}: GRAVADO_PARCIAL todavía no está soportado (Fase 2) — no hay fórmula de reparto dPropIVA verificada contra el manual`,
      );
    }

    const montoDescuento = item.montoDescuento ?? 0;
    const totalBruto = round2(item.cantidad * item.precioUnitario);
    const totalItem = round2(totalBruto - montoDescuento);

    const gravado = item.afectacionIva === AfectacionIva.GRAVADO_IVA && item.tasaIva > 0;
    const baseGravada = gravado ? round2(totalItem / (1 + item.tasaIva / 100)) : 0;
    const liquidacionIva = gravado ? round2(totalItem - baseGravada) : 0;

    return {
      nroLinea: index + 1,
      productoId: item.productoId,
      codigoInterno: item.codigoInterno,
      descripcion: item.descripcion,
      cantidad: item.cantidad,
      precioUnitario: item.precioUnitario,
      unidadMedidaCodigo: item.unidadMedidaCodigo,
      unidadMedidaDesc: item.unidadMedidaDesc,
      afectacionIva: item.afectacionIva,
      tasaIva: item.tasaIva,
      montoDescuento,
      totalBruto,
      totalItem,
      baseGravada,
      liquidacionIva,
    };
  });

  const sum = (fn: (item: ItemCalculado) => number) => round2(calculados.reduce((acc, item) => acc + fn(item), 0));

  const subExenta = sum((item) => (item.afectacionIva === AfectacionIva.EXENTO ? item.totalItem : 0));
  const subExonerada = sum((item) => (item.afectacionIva === AfectacionIva.EXONERADO ? item.totalItem : 0));
  const sub5 = sum((item) => (item.afectacionIva === AfectacionIva.GRAVADO_IVA && item.tasaIva === 5 ? item.totalItem : 0));
  const sub10 = sum((item) => (item.afectacionIva === AfectacionIva.GRAVADO_IVA && item.tasaIva === 10 ? item.totalItem : 0));
  const totalIva5 = sum((item) => (item.tasaIva === 5 ? item.liquidacionIva : 0));
  const totalIva10 = sum((item) => (item.tasaIva === 10 ? item.liquidacionIva : 0));
  const baseGrav5 = sum((item) => (item.tasaIva === 5 ? item.baseGravada : 0));
  const baseGrav10 = sum((item) => (item.tasaIva === 10 ? item.baseGravada : 0));
  const totalOperacion = sum((item) => item.totalItem);

  const totales: TotalesCalculados = {
    subExenta,
    subExonerada,
    sub5,
    sub10,
    totalOperacion,
    totalDescuento: 0,
    totalIva5,
    totalIva10,
    totalIva: round2(totalIva5 + totalIva10),
    baseGrav5,
    baseGrav10,
    totalGeneral: totalOperacion,
  };

  return { items: calculados, totales };
}
