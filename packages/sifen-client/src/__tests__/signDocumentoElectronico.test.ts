import forge from "node-forge";
import { describe, expect, it } from "vitest";
import {
  AfectacionIva,
  CondicionOperacion,
  FacturaElectronicaInput,
  TipoContribuyente,
  TipoDocumentoElectronico,
  TipoEmision,
} from "@sifen/shared-types";
import { buildCdc } from "../cdc";
import { signDocumentoElectronico, verifyDocumentoElectronicoSignature } from "../signing";
import { buildFacturaElectronicaXml } from "../xml/builders";

/** Certificado autofirmado solo para testear el round-trip de la firma (no viene de una PSC real). */
function buildTestCertificate() {
  const keys = forge.pki.rsa.generateKeyPair(2048);
  const cert = forge.pki.createCertificate();
  cert.publicKey = keys.publicKey;
  cert.serialNumber = "01";
  cert.validity.notBefore = new Date();
  cert.validity.notAfter = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
  const attrs = [{ name: "commonName", value: "Empresa de Prueba S.A." }];
  cert.setSubject(attrs);
  cert.setIssuer(attrs);
  cert.sign(keys.privateKey, forge.md.sha256.create());

  return {
    certificatePem: forge.pki.certificateToPem(cert),
    privateKeyPem: forge.pki.privateKeyToPem(keys.privateKey),
  };
}

function buildSampleUnsignedXml() {
  const input: FacturaElectronicaInput = {
    tipoDocumento: TipoDocumentoElectronico.FACTURA_ELECTRONICA,
    tipoEmision: TipoEmision.NORMAL,
    fechaFirma: "2026-05-07T15:03:57",
    fechaEmision: "2026-05-07T15:03:57",
    codigoSeguridad: "000000023",
    emisor: {
      dRucEm: "1",
      dDVEmi: "9",
      iTipCont: TipoContribuyente.PERSONA_JURIDICA,
      dNomEmi: "Empresa de Prueba S.A.",
      dDirEmi: "Calle 1 casi Calle 2",
      dNumCas: "0",
      cDepEmi: 1,
      dDesDepEmi: "CAPITAL",
      cCiuEmi: 1,
      dDesCiuEmi: "ASUNCION (DISTRITO)",
      actividadesEconomicas: [{ cActEco: "46510", dDesActEco: "COMERCIO AL POR MAYOR DE EQUIPOS INFORMATICOS" }],
    },
    receptor: { iNatRec: 1, iTiOpe: 1, cPaisRec: "PRY", dRucRec: "2", dDVRec: "7", dNomRec: "Receptor del Documento" },
    timbrado: { dNumTim: "12345678", dEst: "001", dPunExp: "001", dNumDoc: "1000050", dFeIniT: "2019-08-13" },
    condicionOperacion: CondicionOperacion.CONTADO,
    moneda: "PYG",
    items: [
      {
        dCodInt: "CAC001",
        dDesProSer: "Cuentas activas",
        cUniMed: 77,
        dDesUniMed: "UNI",
        dCantProSer: 1,
        dPUniProSer: 1100000,
        dDescItem: 0,
        dTotBruOpeItem: 1100000,
        dTotOpeItem: 1100000,
        gCamIVA: { iAfecIVA: AfectacionIva.GRAVADO_IVA, dPropIVA: 100, dTasaIVA: 10, dBasGravIVA: 1000000, dLiqIVAItem: 100000 },
      },
    ],
    totales: {
      dSubExe: 0,
      dSubExo: 0,
      dSub5: 0,
      dSub10: 1100000,
      dTotOpe: 1100000,
      dTotDesc: 0,
      dTotGralOpe: 1100000,
      dIVA5: 0,
      dIVA10: 100000,
      dTotIVA: 100000,
      dBaseGrav5: 0,
      dBaseGrav10: 1000000,
      dTBasGraIVA: 1000000,
    },
  };

  const cdc = buildCdc({
    tipoDocumento: input.tipoDocumento,
    rucEmisor: input.emisor.dRucEm,
    dvEmisor: input.emisor.dDVEmi,
    establecimiento: input.timbrado.dEst,
    puntoExpedicion: input.timbrado.dPunExp,
    numeroDocumento: input.timbrado.dNumDoc,
    tipoContribuyente: input.emisor.iTipCont,
    fechaEmision: input.fechaEmision,
    tipoEmision: input.tipoEmision,
    codigoSeguridad: input.codigoSeguridad,
  });

  return { cdc, xml: buildFacturaElectronicaXml(cdc, input) };
}

describe("signDocumentoElectronico", () => {
  it("produce una firma XMLDSig criptográficamente válida (round-trip con xml-crypto)", () => {
    const { cdc, xml } = buildSampleUnsignedXml();
    const cert = buildTestCertificate();

    const { signedXml, digestValue } = signDocumentoElectronico(xml, cdc, cert);

    expect(signedXml).toContain("<Signature");
    expect(signedXml).toContain(`<Reference URI="#${cdc}">`);
    expect(signedXml).toContain("<X509Certificate>");
    expect(digestValue).toMatch(/^[A-Za-z0-9+/=]+$/);

    // El Signature debe quedar como hermano de <DE>, no anidado dentro (enveloped a nivel de rDE).
    const deCloseIndex = signedXml.indexOf("</DE>");
    const signatureIndex = signedXml.indexOf("<Signature");
    expect(signatureIndex).toBeGreaterThan(deCloseIndex);

    expect(verifyDocumentoElectronicoSignature(signedXml)).toBe(true);
  });

  it("el KeyInfo contiene únicamente X509Certificate (sin X509IssuerSerial ni X509SubjectName)", () => {
    const { cdc, xml } = buildSampleUnsignedXml();
    const cert = buildTestCertificate();

    const { signedXml } = signDocumentoElectronico(xml, cdc, cert);

    expect(signedXml).not.toContain("X509IssuerSerial");
    expect(signedXml).not.toContain("X509SubjectName");
    expect(signedXml).not.toContain("X509IssuerName");
  });

  it("rechaza la verificación si el XML fue alterado después de firmarlo", () => {
    const { cdc, xml } = buildSampleUnsignedXml();
    const cert = buildTestCertificate();
    const { signedXml } = signDocumentoElectronico(xml, cdc, cert);

    const tampered = signedXml.replace("<dTotGralOpe>1100000</dTotGralOpe>", "<dTotGralOpe>9999999</dTotGralOpe>");

    expect(verifyDocumentoElectronicoSignature(tampered)).toBe(false);
  });
});
