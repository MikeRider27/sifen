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
import { signDocumentoElectronico } from "../signing";
import { MockSifenTransport } from "../soap/transport";
import { buildFacturaElectronicaXml } from "../xml/builders";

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
  return { certificatePem: forge.pki.certificateToPem(cert), privateKeyPem: forge.pki.privateKeyToPem(keys.privateKey) };
}

/** Construye y firma una Factura Electrónica de punta a punta — el mismo camino que usaría el worker real. */
function buildSignedFactura() {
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

  const unsignedXml = buildFacturaElectronicaXml(cdc, input);
  const { signedXml } = signDocumentoElectronico(unsignedXml, cdc, buildTestCertificate());
  return { cdc, signedXml };
}

describe("MockSifenTransport", () => {
  it("acepta un DE correctamente firmado, de punta a punta (build -> sign -> submit -> consultar)", async () => {
    const { cdc, signedXml } = buildSignedFactura();
    const transport = new MockSifenTransport();

    const submitResult = await transport.submitDE(signedXml, cdc);
    expect(submitResult.ok).toBe(true);
    expect(submitResult.protocolNumber).toBeTruthy();

    const consultaResult = await transport.consultarDE(cdc);
    expect(consultaResult).toEqual(submitResult);
  });

  it("rechaza un DE con firma inválida (XML alterado después de firmar)", async () => {
    const { cdc, signedXml } = buildSignedFactura();
    const tampered = signedXml.replace("<dTotGralOpe>1100000</dTotGralOpe>", "<dTotGralOpe>1</dTotGralOpe>");
    const transport = new MockSifenTransport();

    const result = await transport.submitDE(tampered, cdc);

    expect(result.ok).toBe(false);
    expect(result.responseCode).toBe(140);
  });

  it("nunca reprocesa un CDC ya conocido — devuelve el resultado guardado (mismo espíritu que la regla real anti-reenvío)", async () => {
    const { cdc, signedXml } = buildSignedFactura();
    const transport = new MockSifenTransport();

    const first = await transport.submitDE(signedXml, cdc);
    const second = await transport.submitDE(signedXml, cdc);

    expect(second).toBe(first); // misma referencia: no se reprocesó
  });

  it("consultarDE sobre un CDC nunca enviado devuelve DE_CDC_INEXISTENTE", async () => {
    const transport = new MockSifenTransport();
    const result = await transport.consultarDE("00000000000000000000000000000000000000000000");
    expect(result.ok).toBe(false);
    expect(result.responseCode).toBe(420);
  });

  it("permite forzar un rechazo específico vía forceReject, para testear el camino de error", async () => {
    const { cdc, signedXml } = buildSignedFactura();
    const transport = new MockSifenTransport({ forceReject: (c) => c === cdc });

    const result = await transport.submitDE(signedXml, cdc);

    expect(result.ok).toBe(false);
    expect(result.responseCode).toBe(160);
  });
});
