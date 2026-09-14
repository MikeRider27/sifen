/*
  Warnings:

  - Added the required column `tenantId` to the `numeracion_ranges` table without a default value. This is not possible if the table is not empty.
  - Added the required column `tenantId` to the `puntos_expedicion` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "numeracion_ranges" ADD COLUMN     "tenantId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "puntos_expedicion" ADD COLUMN     "tenantId" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "numeracion_ranges_tenantId_idx" ON "numeracion_ranges"("tenantId");

-- CreateIndex
CREATE INDEX "puntos_expedicion_tenantId_idx" ON "puntos_expedicion"("tenantId");

-- AddForeignKey
ALTER TABLE "puntos_expedicion" ADD CONSTRAINT "puntos_expedicion_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "numeracion_ranges" ADD CONSTRAINT "numeracion_ranges_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
