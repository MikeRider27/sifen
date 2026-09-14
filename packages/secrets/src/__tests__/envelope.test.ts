import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { decryptWithEnvelope, encryptWithEnvelope, kekFromHex } from "../envelope";

describe("envelope encryption", () => {
  it("descifra exactamente lo que se cifró", () => {
    const kek = randomBytes(32);
    const plaintext = Buffer.from("contenido secreto de un .pfx de prueba", "utf8");

    const bundle = encryptWithEnvelope(plaintext, kek);
    const result = decryptWithEnvelope(bundle, kek);

    expect(result.equals(plaintext)).toBe(true);
  });

  it("nunca deja el texto plano ni la DEK visibles en el bundle serializado", () => {
    const kek = randomBytes(32);
    const plaintext = Buffer.from("no-deberia-aparecer-en-claro", "utf8");
    const bundle = encryptWithEnvelope(plaintext, kek);
    const serialized = JSON.stringify(bundle);

    expect(serialized).not.toContain("no-deberia-aparecer-en-claro");
  });

  it("produce un bundle distinto cada vez (IV/DEK aleatorios) aunque el texto plano sea igual", () => {
    const kek = randomBytes(32);
    const plaintext = Buffer.from("mismo contenido", "utf8");

    const a = encryptWithEnvelope(plaintext, kek);
    const b = encryptWithEnvelope(plaintext, kek);

    expect(a.encryptedPayload).not.toBe(b.encryptedPayload);
    expect(a.encryptedDek).not.toBe(b.encryptedDek);
  });

  it("rechaza descifrar con una KEK incorrecta", () => {
    const kek = randomBytes(32);
    const otraKek = randomBytes(32);
    const bundle = encryptWithEnvelope(Buffer.from("secreto"), kek);

    expect(() => decryptWithEnvelope(bundle, otraKek)).toThrow();
  });

  it("rechaza KEKs que no sean de 32 bytes", () => {
    const kekCorta = randomBytes(16);
    expect(() => encryptWithEnvelope(Buffer.from("x"), kekCorta)).toThrow();
  });

  it("kekFromHex decodifica 64 caracteres hex a 32 bytes", () => {
    const hex = randomBytes(32).toString("hex");
    const kek = kekFromHex(hex);
    expect(kek).toHaveLength(32);
  });

  it("kekFromHex rechaza longitudes inválidas", () => {
    expect(() => kekFromHex("abcd")).toThrow();
  });
});
