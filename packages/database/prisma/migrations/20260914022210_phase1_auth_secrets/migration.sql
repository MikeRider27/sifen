/*
  Warnings:

  - You are about to drop the column `authTag` on the `tenant_certificates` table. All the data in the column will be lost.
  - You are about to drop the column `encryptedDek` on the `tenant_certificates` table. All the data in the column will be lost.
  - You are about to drop the column `encryptedPayload` on the `tenant_certificates` table. All the data in the column will be lost.
  - You are about to drop the column `iv` on the `tenant_certificates` table. All the data in the column will be lost.
  - You are about to drop the column `keyVersion` on the `tenant_certificates` table. All the data in the column will be lost.
  - You are about to drop the column `authTag` on the `tenant_cscs` table. All the data in the column will be lost.
  - You are about to drop the column `encryptedDek` on the `tenant_cscs` table. All the data in the column will be lost.
  - You are about to drop the column `encryptedPayload` on the `tenant_cscs` table. All the data in the column will be lost.
  - You are about to drop the column `iv` on the `tenant_cscs` table. All the data in the column will be lost.
  - You are about to drop the column `keyVersion` on the `tenant_cscs` table. All the data in the column will be lost.
  - Added the required column `encryption` to the `tenant_certificates` table without a default value. This is not possible if the table is not empty.
  - Added the required column `encryption` to the `tenant_cscs` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "tenant_certificates" DROP COLUMN "authTag",
DROP COLUMN "encryptedDek",
DROP COLUMN "encryptedPayload",
DROP COLUMN "iv",
DROP COLUMN "keyVersion",
ADD COLUMN     "encryption" JSONB NOT NULL;

-- AlterTable
ALTER TABLE "tenant_cscs" DROP COLUMN "authTag",
DROP COLUMN "encryptedDek",
DROP COLUMN "encryptedPayload",
DROP COLUMN "iv",
DROP COLUMN "keyVersion",
ADD COLUMN     "encryption" JSONB NOT NULL;
