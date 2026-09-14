/**
 * Stub local de los web services SIFEN, para desarrollo/pruebas sin
 * credenciales reales (ver plan §6 Docker, servicio `mock-sifen`).
 *
 * Placeholder por ahora: solo expone /health. Los 6 endpoints SOAP
 * (siRecepDE, siRecepLoteDE, siResultLoteDE, siConsDE, siRecepEvento,
 * siConsRUC) con respuestas configurables se implementan en la Fase 3 del
 * plan, junto con `packages/sifen-client`'s MockSifenTransport, para poder
 * ejercitar el ciclo completo (incluyendo la espera de 10min y expiración
 * de 48h de un lote) contra un servicio real corriendo en compose.
 */
const express = require("express");

const app = express();
const PORT = process.env.PORT || 4000;

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "mock-sifen", timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`[mock-sifen] escuchando en :${PORT} (placeholder — ver Fase 3 del plan)`);
});
