import { randomInt } from "node:crypto";
import { CdcInput, CdcInputSchema } from "@sifen/shared-types";
import { computeModulo11CheckDigit } from "./modulo11";

function pad(value: string | number, length: number): string {
  return String(value).padStart(length, "0");
}

function formatFechaYYYYMMDD(isoDate: string): string {
  const datePart = isoDate.slice(0, 10);
  const [y, m, d] = datePart.split("-");
  if (!y || !m || !d || datePart.length !== 10) {
    throw new Error(`buildCdc: fecha de emisión inválida "${isoDate}", se espera YYYY-MM-DD`);
  }
  return `${y}${m}${d}`;
}

/**
 * Construye el CDC (Código de Control) de 44 dígitos que identifica un DE
 * (MT p.56-57). Es el atributo Id del elemento <DE> y la base del
 * Reference URI ("#<CDC>") de la firma XMLDSig — ver packages/sifen-client/src/signing.
 *
 * Layout de 43 dígitos + 1 dígito verificador (posiciones 1-indexadas):
 *  1-2   tipo de documento (iTiDE)
 *  3-10  RUC emisor
 *  11    DV del RUC emisor
 *  12-14 establecimiento
 *  15-17 punto de expedición
 *  18-24 número de documento
 *  25    tipo de contribuyente
 *  26-33 fecha de emisión (YYYYMMDD)
 *  34    tipo de emisión
 *  35-43 código de seguridad
 *  44    dígito verificador (módulo 11, ver ./modulo11)
 */
export function buildCdc(input: CdcInput): string {
  const parsed = CdcInputSchema.parse(input);

  const base =
    pad(parsed.tipoDocumento, 2) +
    pad(parsed.rucEmisor, 8) +
    parsed.dvEmisor +
    parsed.establecimiento +
    parsed.puntoExpedicion +
    parsed.numeroDocumento +
    String(parsed.tipoContribuyente) +
    formatFechaYYYYMMDD(parsed.fechaEmision) +
    String(parsed.tipoEmision) +
    parsed.codigoSeguridad;

  if (base.length !== 43) {
    throw new Error(`buildCdc: la base del CDC debe tener 43 dígitos, tiene ${base.length} ("${base}")`);
  }

  const dv = computeModulo11CheckDigit(base);
  return `${base}${dv}`;
}

/**
 * Dígito verificador de un RUC paraguayo, usando el mismo algoritmo módulo 11
 * que el CDC completo (ver modulo11.ts). MT p.62 (campo A002) indica que si
 * el RUC contiene letras, cada letra debe convertirse a su valor ASCII antes
 * del cálculo — no implementado aún porque no tenemos un caso de prueba real
 * con letras; lanzar explícitamente en ese caso para no calcular un DV incorrecto.
 */
export function computeRucCheckDigit(ruc: string): number {
  if (!/^\d+$/.test(ruc)) {
    throw new Error(
      `computeRucCheckDigit: RUC con caracteres no numéricos no soportado todavía ("${ruc}"), ver MT p.62 campo A002`,
    );
  }
  return computeModulo11CheckDigit(ruc);
}

/** Código de seguridad (dCodSeg): 9 dígitos aleatorios no secuenciales (MT §10.3). */
export function generateCodigoSeguridad(): string {
  return pad(randomInt(0, 1_000_000_000), 9);
}
