/**
 * Dígito verificador módulo 11 (MT p.56-57, §10.1-10.2).
 *
 * La fórmula exacta no está en el texto extraíble del Manual Técnico v150
 * (está en un gráfico embebido, MT p.56) — fue reconstruida y VERIFICADA
 * bit a bit contra dos fuentes independientes del propio manual:
 *   1. Los dígitos verificadores de RUC de ejemplo (RUC 1 -> DV 9, RUC 2 -> DV 7,
 *      RUC 44444401 -> DV 7).
 *   2. El ejemplo gráfico completo de 44 dígitos del CDC (MT p.56):
 *      base "0144444401700100100145282201701251587326098" -> DV 8.
 * Ver packages/sifen-client/src/__tests__/cdc.test.ts para la verificación.
 *
 * Antes de ir a producción, contrastar contra el validador público de DNIT
 * (https://ekuatia.set.gov.py/prevalidador/) o el PDF oficial
 * "digito-verificador.pdf" si se consigue, ya que esta reconstrucción no
 * proviene de texto explícito del manual.
 */
export function computeModulo11CheckDigit(digits: string): number {
  if (digits.length === 0 || !/^\d+$/.test(digits)) {
    throw new Error(`computeModulo11CheckDigit: se esperaban solo dígitos, recibido "${digits}"`);
  }

  let sum = 0;
  let weight = 2;
  for (let i = digits.length - 1; i >= 0; i--) {
    sum += Number(digits[i]) * weight;
    weight = weight === 11 ? 2 : weight + 1;
  }

  const remainder = sum % 11;
  const dv = 11 - remainder;
  return dv >= 10 ? 0 : dv;
}
