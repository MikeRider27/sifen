-- CreateEnum
CREATE TYPE "SifenEnvironment" AS ENUM ('MOCK', 'TEST', 'PRODUCTION');

-- CreateEnum
CREATE TYPE "TipoContribuyente" AS ENUM ('PERSONA_FISICA', 'PERSONA_JURIDICA');

-- CreateEnum
CREATE TYPE "MembershipRole" AS ENUM ('OWNER', 'ADMIN', 'BILLING_OPERATOR', 'VIEWER', 'INTEGRATION');

-- CreateEnum
CREATE TYPE "TipoEmision" AS ENUM ('NORMAL', 'CONTINGENCIA');

-- CreateEnum
CREATE TYPE "DocumentoEstado" AS ENUM ('DRAFT', 'SIGNED', 'QUEUED_SYNC', 'QUEUED_LOTE', 'SENT', 'APROBADO', 'APROBADO_CON_OBSERVACION', 'RECHAZADO', 'CANCELADO', 'CONTINGENCIA_PENDIENTE', 'ERROR');

-- CreateEnum
CREATE TYPE "LoteEstado" AS ENUM ('BUILDING', 'QUEUED_FOR_SUBMISSION', 'SUBMITTED', 'AWAITING_MIN_WAIT', 'POLLING', 'RESULT_READY', 'RESULT_EXPIRED', 'ERROR');

-- CreateEnum
CREATE TYPE "TipoEvento" AS ENUM ('CANCELACION', 'INUTILIZACION', 'ENDOSO', 'ACUSE', 'CONFORMIDAD', 'DISCONFORMIDAD', 'DESCONOCIMIENTO', 'NOTIFICACION_RECEPCION');

-- CreateEnum
CREATE TYPE "OrigenEvento" AS ENUM ('EMISOR', 'RECEPTOR');

-- CreateEnum
CREATE TYPE "EventoEstado" AS ENUM ('DRAFT', 'SIGNED', 'QUEUED', 'SENT', 'APROBADO', 'RECHAZADO');

-- CreateEnum
CREATE TYPE "CdcLedgerEstado" AS ENUM ('NOT_SENT', 'IN_FLIGHT', 'APROBADO', 'APROBADO_CON_OBS', 'RECHAZADO', 'LOTE_EXPIRED_UNKNOWN');

-- CreateEnum
CREATE TYPE "CanalEnvio" AS ENUM ('SYNC', 'LOTE');

-- CreateEnum
CREATE TYPE "AfectacionIva" AS ENUM ('GRAVADO_IVA', 'EXONERADO', 'EXENTO', 'GRAVADO_PARCIAL');

-- CreateEnum
CREATE TYPE "CondicionOperacion" AS ENUM ('CONTADO', 'CREDITO');

-- CreateEnum
CREATE TYPE "ProductoTipo" AS ENUM ('BIEN', 'SERVICIO');

-- CreateTable
CREATE TABLE "tenants" (
    "id" TEXT NOT NULL,
    "ruc" TEXT NOT NULL,
    "rucDv" TEXT NOT NULL,
    "razonSocial" TEXT NOT NULL,
    "nombreFantasia" TEXT,
    "tipoContribuyente" "TipoContribuyente" NOT NULL,
    "regimenTributario" TEXT,
    "timezone" TEXT NOT NULL DEFAULT 'America/Asuncion',
    "sifenEnvironment" "SifenEnvironment" NOT NULL DEFAULT 'MOCK',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tenants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenant_actividades_economicas" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "cActEco" TEXT NOT NULL,
    "dDesActEco" TEXT NOT NULL,
    "isPrincipal" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "tenant_actividades_economicas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenant_certificates" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "alias" TEXT NOT NULL,
    "subjectRuc" TEXT NOT NULL,
    "notBefore" TIMESTAMP(3) NOT NULL,
    "notAfter" TIMESTAMP(3) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "encryptedPayload" BYTEA NOT NULL,
    "encryptedDek" BYTEA NOT NULL,
    "iv" BYTEA NOT NULL,
    "authTag" BYTEA NOT NULL,
    "keyVersion" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tenant_certificates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenant_cscs" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "idCsc" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "activatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "encryptedPayload" BYTEA NOT NULL,
    "encryptedDek" BYTEA NOT NULL,
    "iv" BYTEA NOT NULL,
    "authTag" BYTEA NOT NULL,
    "keyVersion" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "tenant_cscs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "isSuperAdmin" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenant_memberships" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "MembershipRole" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tenant_memberships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "api_keys" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "hashedKey" TEXT NOT NULL,
    "scopes" TEXT[],
    "createdByUserId" TEXT,
    "lastUsedAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "api_keys_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "timbrados" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "numeroTimbrado" TEXT NOT NULL,
    "fechaInicioVigencia" TIMESTAMP(3) NOT NULL,
    "fechaFinVigencia" TIMESTAMP(3) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "timbrados_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "establecimientos" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "denominacion" TEXT NOT NULL,
    "direccion" TEXT NOT NULL,
    "numeroCasa" TEXT NOT NULL DEFAULT '0',
    "departamentoCodigo" INTEGER NOT NULL,
    "departamentoDesc" TEXT NOT NULL,
    "ciudadCodigo" INTEGER NOT NULL,
    "ciudadDesc" TEXT NOT NULL,
    "telefono" TEXT,
    "email" TEXT,

    CONSTRAINT "establecimientos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "puntos_expedicion" (
    "id" TEXT NOT NULL,
    "establecimientoId" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,

    CONSTRAINT "puntos_expedicion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tipos_documento_electronico" (
    "codigo" INTEGER NOT NULL,
    "nombre" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "requiresDocumentoAsociado" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "tipos_documento_electronico_pkey" PRIMARY KEY ("codigo")
);

-- CreateTable
CREATE TABLE "numeracion_ranges" (
    "id" TEXT NOT NULL,
    "timbradoId" TEXT NOT NULL,
    "establecimientoId" TEXT NOT NULL,
    "puntoExpedicionId" TEXT NOT NULL,
    "tipoDocumentoCodigo" INTEGER NOT NULL,
    "serie" TEXT NOT NULL DEFAULT '',
    "siguienteNumero" INTEGER NOT NULL DEFAULT 1,
    "numeroInicial" INTEGER NOT NULL DEFAULT 1,
    "numeroFinal" INTEGER NOT NULL DEFAULT 9999999,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "numeracion_ranges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clientes" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "tipoContribuyente" "TipoContribuyente",
    "ruc" TEXT,
    "rucDv" TEXT,
    "documentoTipo" TEXT,
    "documentoNumero" TEXT,
    "razonSocial" TEXT NOT NULL,
    "direccion" TEXT,
    "departamentoCodigo" INTEGER,
    "departamentoDesc" TEXT,
    "ciudadCodigo" INTEGER,
    "ciudadDesc" TEXT,
    "telefono" TEXT,
    "email" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "clientes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "productos" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "codigoInterno" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL,
    "unidadMedidaCodigo" INTEGER NOT NULL,
    "unidadMedidaDesc" TEXT NOT NULL,
    "tipo" "ProductoTipo" NOT NULL DEFAULT 'BIEN',
    "precioUnitario" DECIMAL(18,4) NOT NULL,
    "afectacionIva" "AfectacionIva" NOT NULL DEFAULT 'GRAVADO_IVA',
    "tasaIva" DECIMAL(5,2) NOT NULL DEFAULT 10,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "productos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "documentos_electronicos" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "tipoDocumentoCodigo" INTEGER NOT NULL,
    "cdc" TEXT,
    "dvCdc" TEXT,
    "timbradoId" TEXT NOT NULL,
    "establecimientoCodigo" TEXT NOT NULL,
    "puntoExpedicionCodigo" TEXT NOT NULL,
    "numero" TEXT NOT NULL,
    "serie" TEXT NOT NULL DEFAULT '',
    "tipoEmision" "TipoEmision" NOT NULL DEFAULT 'NORMAL',
    "clienteId" TEXT,
    "clienteSnapshot" JSONB NOT NULL,
    "emisorSnapshot" JSONB NOT NULL,
    "condicionOperacion" "CondicionOperacion" NOT NULL,
    "moneda" TEXT NOT NULL DEFAULT 'PYG',
    "tipoCambio" DECIMAL(18,4),
    "fechaEmision" TIMESTAMP(3) NOT NULL,
    "fechaFirma" TIMESTAMP(3),
    "xmlSinFirmar" TEXT,
    "xmlFirmado" TEXT,
    "digestValue" TEXT,
    "qrUrl" TEXT,
    "kudeUrl" TEXT,
    "documentoAsociadoId" TEXT,
    "status" "DocumentoEstado" NOT NULL DEFAULT 'DRAFT',
    "sifenProtocolNumber" TEXT,
    "sifenRespCode" TEXT,
    "sifenRespMessage" TEXT,
    "sifenRespRawXml" TEXT,
    "loteId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "signedAt" TIMESTAMP(3),
    "queuedAt" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "documentos_electronicos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "documento_items" (
    "id" TEXT NOT NULL,
    "documentoId" TEXT NOT NULL,
    "nroLinea" INTEGER NOT NULL,
    "productoId" TEXT,
    "codigoInterno" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL,
    "cantidad" DECIMAL(18,4) NOT NULL,
    "precioUnitario" DECIMAL(18,4) NOT NULL,
    "unidadMedidaCodigo" INTEGER NOT NULL,
    "unidadMedidaDesc" TEXT NOT NULL,
    "afectacionIva" "AfectacionIva" NOT NULL,
    "tasaIva" DECIMAL(5,2) NOT NULL,
    "montoDescuento" DECIMAL(18,4) NOT NULL DEFAULT 0,
    "totalItem" DECIMAL(18,4) NOT NULL,
    "baseGravada" DECIMAL(18,4) NOT NULL,
    "liquidacionIva" DECIMAL(18,4) NOT NULL,

    CONSTRAINT "documento_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "documento_totales" (
    "documentoId" TEXT NOT NULL,
    "subExenta" DECIMAL(18,4) NOT NULL DEFAULT 0,
    "subExonerada" DECIMAL(18,4) NOT NULL DEFAULT 0,
    "sub5" DECIMAL(18,4) NOT NULL DEFAULT 0,
    "sub10" DECIMAL(18,4) NOT NULL DEFAULT 0,
    "totalOperacion" DECIMAL(18,4) NOT NULL,
    "totalDescuento" DECIMAL(18,4) NOT NULL DEFAULT 0,
    "totalIva5" DECIMAL(18,4) NOT NULL DEFAULT 0,
    "totalIva10" DECIMAL(18,4) NOT NULL DEFAULT 0,
    "totalIva" DECIMAL(18,4) NOT NULL,
    "baseGrav5" DECIMAL(18,4) NOT NULL DEFAULT 0,
    "baseGrav10" DECIMAL(18,4) NOT NULL DEFAULT 0,
    "totalGeneral" DECIMAL(18,4) NOT NULL,

    CONSTRAINT "documento_totales_pkey" PRIMARY KEY ("documentoId")
);

-- CreateTable
CREATE TABLE "eventos" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "documentoId" TEXT,
    "tipoEvento" "TipoEvento" NOT NULL,
    "origen" "OrigenEvento" NOT NULL,
    "status" "EventoEstado" NOT NULL DEFAULT 'DRAFT',
    "xmlFirmado" TEXT,
    "motivo" TEXT,
    "sifenRespCode" TEXT,
    "sifenRespMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sentAt" TIMESTAMP(3),
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "eventos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "evento_inutilizacion_rangos" (
    "id" TEXT NOT NULL,
    "eventoId" TEXT NOT NULL,
    "establecimientoCodigo" TEXT NOT NULL,
    "puntoExpedicionCodigo" TEXT NOT NULL,
    "tipoDocumentoCodigo" INTEGER NOT NULL,
    "numeroDesde" INTEGER NOT NULL,
    "numeroHasta" INTEGER NOT NULL,

    CONSTRAINT "evento_inutilizacion_rangos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lotes" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "tipoDocumentoCodigo" INTEGER NOT NULL,
    "status" "LoteEstado" NOT NULL DEFAULT 'BUILDING',
    "sifenLoteId" TEXT,
    "submittedAt" TIMESTAMP(3),
    "firstPollEligibleAt" TIMESTAMP(3),
    "lastPolledAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "pollAttempts" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lotes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lote_miembros" (
    "id" TEXT NOT NULL,
    "loteId" TEXT NOT NULL,
    "documentoId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "lote_miembros_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cdc_ledger" (
    "id" TEXT NOT NULL,
    "cdc" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "documentoId" TEXT,
    "channel" "CanalEnvio" NOT NULL,
    "lastKnownState" "CdcLedgerEstado" NOT NULL DEFAULT 'NOT_SENT',
    "inFlightSince" TIMESTAMP(3),
    "attemptHistory" JSONB NOT NULL DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cdc_ledger_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tenants_ruc_key" ON "tenants"("ruc");

-- CreateIndex
CREATE INDEX "tenant_actividades_economicas_tenantId_idx" ON "tenant_actividades_economicas"("tenantId");

-- CreateIndex
CREATE INDEX "tenant_certificates_tenantId_idx" ON "tenant_certificates"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "tenant_cscs_tenantId_idCsc_key" ON "tenant_cscs"("tenantId", "idCsc");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "tenant_memberships_tenantId_userId_key" ON "tenant_memberships"("tenantId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "api_keys_hashedKey_key" ON "api_keys"("hashedKey");

-- CreateIndex
CREATE INDEX "api_keys_tenantId_idx" ON "api_keys"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "timbrados_tenantId_numeroTimbrado_key" ON "timbrados"("tenantId", "numeroTimbrado");

-- CreateIndex
CREATE UNIQUE INDEX "establecimientos_tenantId_codigo_key" ON "establecimientos"("tenantId", "codigo");

-- CreateIndex
CREATE UNIQUE INDEX "puntos_expedicion_establecimientoId_codigo_key" ON "puntos_expedicion"("establecimientoId", "codigo");

-- CreateIndex
CREATE UNIQUE INDEX "numeracion_ranges_timbradoId_establecimientoId_puntoExpedic_key" ON "numeracion_ranges"("timbradoId", "establecimientoId", "puntoExpedicionId", "tipoDocumentoCodigo", "serie");

-- CreateIndex
CREATE INDEX "clientes_tenantId_idx" ON "clientes"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "productos_tenantId_codigoInterno_key" ON "productos"("tenantId", "codigoInterno");

-- CreateIndex
CREATE UNIQUE INDEX "documentos_electronicos_cdc_key" ON "documentos_electronicos"("cdc");

-- CreateIndex
CREATE INDEX "documentos_electronicos_tenantId_idx" ON "documentos_electronicos"("tenantId");

-- CreateIndex
CREATE INDEX "documentos_electronicos_tenantId_status_idx" ON "documentos_electronicos"("tenantId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "documentos_electronicos_timbradoId_establecimientoCodigo_pu_key" ON "documentos_electronicos"("timbradoId", "establecimientoCodigo", "puntoExpedicionCodigo", "tipoDocumentoCodigo", "numero", "serie");

-- CreateIndex
CREATE UNIQUE INDEX "documento_items_documentoId_nroLinea_key" ON "documento_items"("documentoId", "nroLinea");

-- CreateIndex
CREATE INDEX "eventos_tenantId_idx" ON "eventos"("tenantId");

-- CreateIndex
CREATE INDEX "lotes_tenantId_status_idx" ON "lotes"("tenantId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "lote_miembros_documentoId_key" ON "lote_miembros"("documentoId");

-- CreateIndex
CREATE UNIQUE INDEX "lote_miembros_loteId_documentoId_key" ON "lote_miembros"("loteId", "documentoId");

-- CreateIndex
CREATE UNIQUE INDEX "cdc_ledger_cdc_key" ON "cdc_ledger"("cdc");

-- CreateIndex
CREATE UNIQUE INDEX "cdc_ledger_documentoId_key" ON "cdc_ledger"("documentoId");

-- CreateIndex
CREATE INDEX "cdc_ledger_tenantId_idx" ON "cdc_ledger"("tenantId");

-- AddForeignKey
ALTER TABLE "tenant_actividades_economicas" ADD CONSTRAINT "tenant_actividades_economicas_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_certificates" ADD CONSTRAINT "tenant_certificates_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_cscs" ADD CONSTRAINT "tenant_cscs_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_memberships" ADD CONSTRAINT "tenant_memberships_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_memberships" ADD CONSTRAINT "tenant_memberships_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_keys" ADD CONSTRAINT "api_keys_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_keys" ADD CONSTRAINT "api_keys_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timbrados" ADD CONSTRAINT "timbrados_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "establecimientos" ADD CONSTRAINT "establecimientos_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "puntos_expedicion" ADD CONSTRAINT "puntos_expedicion_establecimientoId_fkey" FOREIGN KEY ("establecimientoId") REFERENCES "establecimientos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "numeracion_ranges" ADD CONSTRAINT "numeracion_ranges_timbradoId_fkey" FOREIGN KEY ("timbradoId") REFERENCES "timbrados"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "numeracion_ranges" ADD CONSTRAINT "numeracion_ranges_establecimientoId_fkey" FOREIGN KEY ("establecimientoId") REFERENCES "establecimientos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "numeracion_ranges" ADD CONSTRAINT "numeracion_ranges_puntoExpedicionId_fkey" FOREIGN KEY ("puntoExpedicionId") REFERENCES "puntos_expedicion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "numeracion_ranges" ADD CONSTRAINT "numeracion_ranges_tipoDocumentoCodigo_fkey" FOREIGN KEY ("tipoDocumentoCodigo") REFERENCES "tipos_documento_electronico"("codigo") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clientes" ADD CONSTRAINT "clientes_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "productos" ADD CONSTRAINT "productos_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documentos_electronicos" ADD CONSTRAINT "documentos_electronicos_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documentos_electronicos" ADD CONSTRAINT "documentos_electronicos_tipoDocumentoCodigo_fkey" FOREIGN KEY ("tipoDocumentoCodigo") REFERENCES "tipos_documento_electronico"("codigo") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documentos_electronicos" ADD CONSTRAINT "documentos_electronicos_timbradoId_fkey" FOREIGN KEY ("timbradoId") REFERENCES "timbrados"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documentos_electronicos" ADD CONSTRAINT "documentos_electronicos_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "clientes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documentos_electronicos" ADD CONSTRAINT "documentos_electronicos_documentoAsociadoId_fkey" FOREIGN KEY ("documentoAsociadoId") REFERENCES "documentos_electronicos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documentos_electronicos" ADD CONSTRAINT "documentos_electronicos_loteId_fkey" FOREIGN KEY ("loteId") REFERENCES "lotes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documento_items" ADD CONSTRAINT "documento_items_documentoId_fkey" FOREIGN KEY ("documentoId") REFERENCES "documentos_electronicos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documento_items" ADD CONSTRAINT "documento_items_productoId_fkey" FOREIGN KEY ("productoId") REFERENCES "productos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documento_totales" ADD CONSTRAINT "documento_totales_documentoId_fkey" FOREIGN KEY ("documentoId") REFERENCES "documentos_electronicos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "eventos" ADD CONSTRAINT "eventos_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "eventos" ADD CONSTRAINT "eventos_documentoId_fkey" FOREIGN KEY ("documentoId") REFERENCES "documentos_electronicos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evento_inutilizacion_rangos" ADD CONSTRAINT "evento_inutilizacion_rangos_eventoId_fkey" FOREIGN KEY ("eventoId") REFERENCES "eventos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lotes" ADD CONSTRAINT "lotes_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lote_miembros" ADD CONSTRAINT "lote_miembros_loteId_fkey" FOREIGN KEY ("loteId") REFERENCES "lotes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lote_miembros" ADD CONSTRAINT "lote_miembros_documentoId_fkey" FOREIGN KEY ("documentoId") REFERENCES "documentos_electronicos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cdc_ledger" ADD CONSTRAINT "cdc_ledger_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cdc_ledger" ADD CONSTRAINT "cdc_ledger_documentoId_fkey" FOREIGN KEY ("documentoId") REFERENCES "documentos_electronicos"("id") ON DELETE SET NULL ON UPDATE CASCADE;
