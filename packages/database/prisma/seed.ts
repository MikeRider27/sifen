import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * Catálogo de tipos de DE (MT p.62, tabla C002). Se modela como tabla en vez
 * de enum fijo para poder sumar códigos nuevos (p.ej. los del Decreto
 * 872/2023) sin migración de schema — ver plan §NumeracionRange.
 */
const TIPOS_DOCUMENTO = [
  { codigo: 1, nombre: "Factura electrónica", isActive: true, requiresDocumentoAsociado: false },
  { codigo: 2, nombre: "Factura electrónica de exportación", isActive: false, requiresDocumentoAsociado: false },
  { codigo: 3, nombre: "Factura electrónica de importación", isActive: false, requiresDocumentoAsociado: false },
  { codigo: 4, nombre: "Autofactura electrónica", isActive: true, requiresDocumentoAsociado: false },
  { codigo: 5, nombre: "Nota de crédito electrónica", isActive: true, requiresDocumentoAsociado: true },
  { codigo: 6, nombre: "Nota de débito electrónica", isActive: true, requiresDocumentoAsociado: true },
  { codigo: 7, nombre: "Nota de remisión electrónica", isActive: true, requiresDocumentoAsociado: false },
  { codigo: 8, nombre: "Comprobante de retención electrónico", isActive: false, requiresDocumentoAsociado: false },
];

async function main() {
  for (const tipo of TIPOS_DOCUMENTO) {
    await prisma.tipoDocumentoElectronico.upsert({
      where: { codigo: tipo.codigo },
      update: tipo,
      create: tipo,
    });
  }
  console.log(`Seed OK: ${TIPOS_DOCUMENTO.length} tipos de documento electrónico.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
