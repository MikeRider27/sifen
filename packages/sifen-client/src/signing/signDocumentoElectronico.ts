import { DOMParser } from "@xmldom/xmldom";
import { SignedXml } from "xml-crypto";

export interface SigningCertificate {
  certificatePem: string;
  privateKeyPem: string;
}

export interface SignResult {
  signedXml: string;
  digestValue: string;
}

/**
 * Firma XMLDSig enveloped sobre el elemento <DE Id="CDC"> (MT p.37-39,
 * §7.2). El <Signature> resultante queda como HERMANO de <DE> dentro de
 * <rDE> (no anidado dentro de DE) — mismo patrón que el ejemplo oficial
 * (docs/Extructura xml_DE.xml). KeyInfo contiene únicamente X509Certificate
 * (comportamiento default de xml-crypto — sin X509IssuerSerial ni
 * X509SubjectName, tal como exige el manual).
 */
export function signDocumentoElectronico(unsignedRDEXml: string, cdc: string, cert: SigningCertificate): SignResult {
  const sig = new SignedXml({
    privateKey: cert.privateKeyPem,
    publicCert: cert.certificatePem,
    canonicalizationAlgorithm: "http://www.w3.org/2001/10/xml-exc-c14n#",
    signatureAlgorithm: "http://www.w3.org/2001/04/xmldsig-more#rsa-sha256",
  });

  sig.addReference({
    xpath: `//*[local-name(.)='DE' and @Id='${cdc}']`,
    uri: `#${cdc}`,
    transforms: ["http://www.w3.org/2000/09/xmldsig#enveloped-signature", "http://www.w3.org/2001/10/xml-exc-c14n#"],
    digestAlgorithm: "http://www.w3.org/2001/04/xmlenc#sha256",
  });

  sig.computeSignature(unsignedRDEXml, {
    location: { reference: "//*[local-name(.)='rDE']", action: "append" },
  });

  const signedXml = sig.getSignedXml();
  return { signedXml, digestValue: extractDigestValue(signedXml) };
}

/**
 * Verifica criptográficamente la firma XMLDSig de un `<rDE>` ya firmado —
 * es decir, que el SignatureValue corresponde matemáticamente al SignedInfo
 * y al certificado embebido, y que el DigestValue de la referencia sigue
 * coincidiendo con el contenido actual de `<DE>` (no fue alterado después
 * de firmar). **No valida la cadena de confianza del certificado** (eso lo
 * hace SIFEN del lado servidor, MT §7.8) — sirve para el propio chequeo de
 * consistencia antes de enviar, no como sustituto de esa validación.
 *
 * Dos detalles no obvios de la API de xml-crypto 6.x que hay que respetar:
 *  1. `checkSignature()` no busca el nodo `<Signature>` solo — hay que
 *     ubicarlo (`findSignatures`) y cargarlo (`loadSignature`) antes,
 *     o falla con "No signature found." aunque la firma esté presente.
 *  2. Por defecto, sin pasar `getCertFromKeyInfo` explícito, una instancia
 *     nueva de `SignedXml` usa `SignedXml.noop` (devuelve null siempre) en
 *     vez de leer el certificado del KeyInfo — es una barrera de seguridad
 *     deliberada de la librería para no confiar en un cert autodeclarado
 *     sin que el caller lo pida explícitamente. Acá lo pedimos a propósito,
 *     ya que solo estamos comprobando nuestra propia firma recién generada.
 */
export function verifyDocumentoElectronicoSignature(signedXml: string): boolean {
  const doc = new DOMParser().parseFromString(signedXml);
  const verifier = new SignedXml({ getCertFromKeyInfo: SignedXml.getCertFromKeyInfo });
  const [signatureNode] = verifier.findSignatures(doc);
  if (!signatureNode) return false;

  verifier.loadSignature(signatureNode);
  return verifier.checkSignature(signedXml);
}

/** Extrae el DigestValue de la firma — lo necesita el QR del KuDE (MT §13.8, Fase 7). */
function extractDigestValue(signedXml: string): string {
  const match = /<DigestValue>([^<]+)<\/DigestValue>/.exec(signedXml);
  const value = match?.[1];
  if (!value) {
    throw new Error("signDocumentoElectronico: no se encontró DigestValue en el XML firmado");
  }
  return value;
}
