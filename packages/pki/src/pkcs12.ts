import forge from "node-forge";

export interface ParsedCertificate {
  certificatePem: string;
  privateKeyPem: string;
  notBefore: Date;
  notAfter: Date;
  /** RUC extraído del Subject (OID 2.5.4.5), formato SIFEN "RUCXXXXXXXXX-X" (MT p.36). Null si no se pudo determinar. */
  subjectRuc: string | null;
  subjectCommonName: string | null;
  issuerCommonName: string | null;
}

/**
 * Extrae certificado y clave privada de un archivo PFX/P12 (formato F1/F2
 * emitido por una PSC habilitada, ver plan §5 "Seguridad de secretos").
 *
 * Soportado: RUC embebido en el Subject vía OID 2.5.4.5 (serialNumber),
 * formato "RUCXXXXXXXXX-X" — caso de persona jurídica según MT p.36.
 * Pendiente de verificar con un certificado real: extracción desde
 * SubjectAlternativeName para persona física (Fase 4 del plan).
 */
export function parsePkcs12(pfxDer: Buffer, passphrase: string): ParsedCertificate {
  let p12: forge.pkcs12.Pkcs12Pfx;
  try {
    const p12Asn1 = forge.asn1.fromDer(forge.util.createBuffer(pfxDer.toString("binary")));
    p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, passphrase);
  } catch (err) {
    throw new Error(
      `parsePkcs12: no se pudo abrir el archivo PFX/P12 (¿contraseña incorrecta o archivo corrupto?): ${(err as Error).message}`,
    );
  }

  const certBagOid = forge.pki.oids.certBag as string;
  const keyBagOid = forge.pki.oids.pkcs8ShroudedKeyBag as string;

  const certBags = p12.getBags({ bagType: certBagOid });
  const keyBags = p12.getBags({ bagType: keyBagOid });

  const certBag = certBags[certBagOid]?.[0];
  const keyBag = keyBags[keyBagOid]?.[0];

  if (!certBag?.cert || !keyBag?.key) {
    throw new Error("parsePkcs12: el archivo no contiene certificado y clave privada juntos");
  }

  const cert = certBag.cert;
  const privateKey = keyBag.key;

  return {
    certificatePem: forge.pki.certificateToPem(cert),
    privateKeyPem: forge.pki.privateKeyToPem(privateKey),
    notBefore: cert.validity.notBefore,
    notAfter: cert.validity.notAfter,
    subjectRuc: extractRuc(cert.subject),
    subjectCommonName: getAttributeValue(cert.subject, "CN"),
    issuerCommonName: getAttributeValue(cert.issuer, "CN"),
  };
}

function getAttributeValue(entity: forge.pki.Certificate["subject"], shortName: string): string | null {
  const attr = entity.getField(shortName);
  return (attr?.value as string | undefined) ?? null;
}

function extractRuc(subject: forge.pki.Certificate["subject"]): string | null {
  const serialNumberAttr = subject.attributes.find(
    (attr) => attr.type === "2.5.4.5" || attr.shortName === "serialNumber" || attr.name === "serialNumber",
  );
  const raw = serialNumberAttr?.value as string | undefined;
  if (!raw) return null;

  const match = /RUC(\d+-?\d?)/i.exec(raw);
  const digits = match?.[1];
  return digits ? digits.replace("-", "") : raw;
}
