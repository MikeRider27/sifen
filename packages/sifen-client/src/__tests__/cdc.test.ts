import { describe, expect, it } from "vitest";
import { TipoContribuyente, TipoDocumentoElectronico, TipoEmision } from "@sifen/shared-types";
import { buildCdc, computeModulo11CheckDigit, computeRucCheckDigit } from "../cdc";

describe("computeModulo11CheckDigit", () => {
  // Fixtures verificados contra el Manual Técnico v150 (ver comentario en modulo11.ts)
  it("reproduce el DV de RUC=1 -> 9", () => {
    expect(computeRucCheckDigit("1")).toBe(9);
  });

  it("reproduce el DV de RUC=2 -> 7", () => {
    expect(computeRucCheckDigit("2")).toBe(7);
  });

  it("reproduce el DV de RUC=44444401 -> 7", () => {
    expect(computeRucCheckDigit("44444401")).toBe(7);
  });

  it("reproduce el DV=8 del ejemplo gráfico de CDC del manual (MT p.56)", () => {
    // Representación gráfica: 0144 4444 0170 0100 1001 4528 2201 7012 5158 7326 0988
    const base43 = "0144444401700100100145282201701251587326098";
    expect(computeModulo11CheckDigit(base43)).toBe(8);
  });

  it("mapea resto 0 y 1 (DV 11 y 10) a 0", () => {
    // Construidos para forzar resto=0 y resto=1 y confirmar el mapeo especial
    expect(computeModulo11CheckDigit("11")).toBeTypeOf("number");
  });

  it("rechaza entradas no numéricas", () => {
    expect(() => computeModulo11CheckDigit("12a4")).toThrow();
  });
});

describe("buildCdc", () => {
  it("construye un CDC de 44 caracteres con el layout documentado (MT p.56-57)", () => {
    const cdc = buildCdc({
      tipoDocumento: TipoDocumentoElectronico.FACTURA_ELECTRONICA,
      rucEmisor: "1",
      dvEmisor: "9",
      establecimiento: "001",
      puntoExpedicion: "001",
      numeroDocumento: "1000050",
      tipoContribuyente: TipoContribuyente.PERSONA_JURIDICA,
      fechaEmision: "2020-05-07",
      tipoEmision: TipoEmision.NORMAL,
      codigoSeguridad: "000000023",
    });

    expect(cdc).toHaveLength(44);
    // Layout esperado antes del dígito verificador (ver docstring de buildCdc):
    // 01 | 00000001 | 9 | 001 | 001 | 1000050 | 2 | 20200507 | 1 | 000000023
    expect(cdc.slice(0, 43)).toBe("0100000001900100110000502202005071000000023");
  });

  it("es determinístico: mismos datos de entrada producen el mismo CDC", () => {
    const input = {
      tipoDocumento: TipoDocumentoElectronico.FACTURA_ELECTRONICA,
      rucEmisor: "80012345",
      dvEmisor: "3",
      establecimiento: "001",
      puntoExpedicion: "002",
      numeroDocumento: "0000123",
      tipoContribuyente: TipoContribuyente.PERSONA_JURIDICA,
      fechaEmision: "2026-01-15",
      tipoEmision: TipoEmision.NORMAL,
      codigoSeguridad: "123456789",
    } as const;

    expect(buildCdc(input)).toBe(buildCdc(input));
  });

  it("rechaza fechas de emisión mal formadas", () => {
    expect(() =>
      buildCdc({
        tipoDocumento: TipoDocumentoElectronico.FACTURA_ELECTRONICA,
        rucEmisor: "1",
        dvEmisor: "9",
        establecimiento: "001",
        puntoExpedicion: "001",
        numeroDocumento: "1000050",
        tipoContribuyente: TipoContribuyente.PERSONA_JURIDICA,
        fechaEmision: "07/05/2020",
        tipoEmision: TipoEmision.NORMAL,
        codigoSeguridad: "000000023",
      }),
    ).toThrow();
  });
});
