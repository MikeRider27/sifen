import forge from "node-forge";
import { describe, expect, it } from "vitest";
import { parsePkcs12 } from "../pkcs12";

/**
 * No tenemos un certificado real emitido por una PSC paraguaya para testear,
 * así que este test genera uno autofirmado con node-forge (mismo formato
 * PKCS12 que un .pfx real) para validar el round-trip del parser — incluida
 * la extracción del RUC vía OID 2.5.4.5, según el formato documentado en
 * MT p.36 ("RUCXXXXXXXXX-X").
 */
function buildTestPfx(passphrase: string) {
  const keys = forge.pki.rsa.generateKeyPair(2048);
  const cert = forge.pki.createCertificate();

  cert.publicKey = keys.publicKey;
  cert.serialNumber = "01";
  cert.validity.notBefore = new Date("2026-01-01T00:00:00Z");
  cert.validity.notAfter = new Date("2027-01-01T00:00:00Z");

  const attrs = [
    { name: "commonName", value: "Empresa de Prueba S.A." },
    { type: "2.5.4.5", value: "RUC80012345-6" },
  ];
  cert.setSubject(attrs);
  cert.setIssuer(attrs);
  cert.sign(keys.privateKey, forge.md.sha256.create());

  const p12Asn1 = forge.pkcs12.toPkcs12Asn1(keys.privateKey, cert, passphrase, { algorithm: "3des" });
  const der = forge.asn1.toDer(p12Asn1).getBytes();
  return Buffer.from(der, "binary");
}

describe("parsePkcs12", () => {
  it("extrae certificado, clave privada y RUC de un PFX válido", () => {
    const pfx = buildTestPfx("clave-de-prueba");

    const result = parsePkcs12(pfx, "clave-de-prueba");

    expect(result.certificatePem).toContain("BEGIN CERTIFICATE");
    expect(result.privateKeyPem).toMatch(/BEGIN (RSA )?PRIVATE KEY/);
    expect(result.subjectCommonName).toBe("Empresa de Prueba S.A.");
    expect(result.subjectRuc).toBe("800123456");
    expect(result.notBefore.getUTCFullYear()).toBe(2026);
    expect(result.notAfter.getUTCFullYear()).toBe(2027);
  });

  it("rechaza una contraseña incorrecta", () => {
    const pfx = buildTestPfx("clave-correcta");
    expect(() => parsePkcs12(pfx, "clave-incorrecta")).toThrow();
  });

  it("rechaza un archivo que no es un PFX/P12 válido", () => {
    expect(() => parsePkcs12(Buffer.from("esto no es un pfx"), "cualquier")).toThrow();
  });
});
