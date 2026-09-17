/**
 * Stub local de los web services SIFEN, para desarrollo/pruebas sin
 * credenciales reales (ver plan §6 Docker, servicio `mock-sifen`).
 *
 * Implementados con la estructura de respuesta real del Manual Técnico v150
 * (capítulo 9): `siRecepDE` (envío síncrono, Schema XML 3/4, MT p.45-46) y
 * `siConsDE` (consulta por CDC, Schema XML 9/10, MT p.50-51). Guarda los DE
 * recibidos en memoria (se pierde al reiniciar el contenedor — es un stub,
 * no una base de datos) para que `siConsDE` pueda encontrar lo que
 * `siRecepDE` recibió antes, y para replicar la regla de no reprocesar un
 * mismo CDC dos veces (MT: reenvíos de un CDC ya conocido no deben generar
 * un nuevo resultado — acá se devuelve el mismo protocolo ya emitido).
 *
 * `siRecepLoteDE`, `siResultLoteDE`, `siRecepEvento` y `siConsRUC` (Fases
 * 5-6 del plan) todavía no se implementaron acá: no investigamos sus
 * schemas de respuesta exactos contra el manual todavía, y preferimos un
 * 501 explícito antes que inventar nombres de tag no verificados.
 */
const crypto = require("node:crypto");
const express = require("express");

const app = express();
const PORT = process.env.PORT || 4000;

app.use(express.text({ type: "*/*", limit: "5mb" }));

/** @type {Map<string, { protocolNumber: string; signedXml: string; receivedAt: string }>} */
const recibidos = new Map();

function pad(value, length) {
  return String(value).padStart(length, "0");
}

function nowSifenTimestamp() {
  // Formato "AAAA-MM-DD-hh:mm:ss" (MT p.45, campo dFecProc)
  const iso = new Date().toISOString(); // 2026-05-07T15:04:00.000Z
  const [datePart, timePart] = iso.split("T");
  return `${datePart}-${timePart.slice(0, 8)}`;
}

function generateProtocolNumber() {
  return pad(crypto.randomInt(0, 1_000_000_0000), 10);
}

function extractTag(xml, tagName) {
  const match = new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)</${tagName}>`, "i").exec(xml);
  return match ? match[1].trim() : undefined;
}

function extractCdcFromSignedXml(signedXml) {
  const match = /<DE\b[^>]*\sId="([^"]{44})"/i.exec(signedXml);
  return match ? match[1] : undefined;
}

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "mock-sifen", timestamp: new Date().toISOString(), recibidos: recibidos.size });
});

/** siRecepDE — recepción síncrona de un DE firmado (MT p.45-46, Schema XML 2/3/4). */
app.post("/ws/sync/recibe-de", (req, res) => {
  const body = req.body ?? "";
  const signedXml = extractTag(body, "xDe") ?? body; // acepta también el rDE crudo, para probar con curl
  const cdc = extractCdcFromSignedXml(signedXml);

  if (!cdc) {
    return respondProtProcesDE(res, {
      id: "0".repeat(44),
      dEstRes: "Rechazado",
      dCodRes: "0160",
      dMsgRes: "XML mal formado: no se encontró <DE Id=\"...\"> de 44 dígitos",
    });
  }

  const existente = recibidos.get(cdc);
  if (existente) {
    // Regla anti-reenvío: un CDC ya conocido no genera un nuevo resultado, se repite el original.
    return respondProtProcesDE(res, {
      id: cdc,
      dEstRes: "Aprobado",
      dProtAut: existente.protocolNumber,
      dCodRes: "0260",
      dMsgRes: "Autorizado (reenvío de un CDC ya procesado — se repite el protocolo original)",
    });
  }

  const protocolNumber = generateProtocolNumber();
  recibidos.set(cdc, { protocolNumber, signedXml, receivedAt: new Date().toISOString() });

  return respondProtProcesDE(res, {
    id: cdc,
    dEstRes: "Aprobado",
    dProtAut: protocolNumber,
    dCodRes: "0260",
    dMsgRes: "Autorizado",
  });
});

/** siConsDE — consulta de un DE por CDC (MT p.50-51, Schema XML 9/10). */
app.post("/ws/sync/consulta-de", (req, res) => {
  const body = req.body ?? "";
  const cdc = extractTag(body, "dCDC");

  if (!cdc) {
    return res.status(400).send("Falta <dCDC> en el request (Schema XML 9, DSch03)");
  }

  const existente = recibidos.get(cdc);
  if (!existente) {
    return respondResConsDE(res, { dCodRes: "0420", dMsgRes: "CDC inexistente" });
  }

  return respondResConsDE(res, {
    dCodRes: "0422",
    dMsgRes: "CDC encontrado",
    dProtAut: existente.protocolNumber,
  });
});

for (const path of ["/ws/async/recibe-lote", "/ws/async/resultado-lote", "/ws/sync/recibe-evento", "/ws/sync/consulta-ruc"]) {
  app.post(path, (_req, res) => {
    res.status(501).json({
      error: `mock-sifen: ${path} todavía no está implementado — falta verificar su schema de respuesta contra el Manual Técnico v150 (ver Fases 5-6 del plan)`,
    });
  });
}

function respondProtProcesDE(res, { id, dEstRes, dProtAut, dCodRes, dMsgRes }) {
  const dProtAutTag = dProtAut ? `<dProtAut>${dProtAut}</dProtAut>` : "";
  res.type("application/xml").send(`<?xml version="1.0" encoding="UTF-8"?>
<rRetEnviDe>
  <xProtDe>
    <rProtDe Id="${id}">
      <dFecProc>${nowSifenTimestamp()}</dFecProc>
      <gResProc>
        <dEstRes>${dEstRes}</dEstRes>
        ${dProtAutTag}
        <dCodRes>${dCodRes}</dCodRes>
        <dMsgRes>${dMsgRes}</dMsgRes>
      </gResProc>
    </rProtDe>
  </xProtDe>
</rRetEnviDe>`);
}

function respondResConsDE(res, { dCodRes, dMsgRes, dProtAut }) {
  const contenedor = dProtAut
    ? `<xContenDE><rContDe><dProtAut>${dProtAut}</dProtAut></rContDe></xContenDE>`
    : "";
  res.type("application/xml").send(`<?xml version="1.0" encoding="UTF-8"?>
<rResEnviConsDe>
  <dFecProc>${nowSifenTimestamp()}</dFecProc>
  <dCodRes>${dCodRes}</dCodRes>
  <dMsgRes>${dMsgRes}</dMsgRes>
  ${contenedor}
</rResEnviConsDe>`);
}

app.listen(PORT, () => {
  console.log(`[mock-sifen] escuchando en :${PORT} — siRecepDE/siConsDE implementados, resto en 501 (ver Fases 5-6)`);
});
