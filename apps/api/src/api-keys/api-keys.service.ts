import { createHash, randomBytes } from "node:crypto";
import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateApiKeyDto } from "./dto/create-api-key.dto";

const PUBLIC_SELECT = {
  id: true,
  scopes: true,
  lastUsedAt: true,
  revokedAt: true,
  createdAt: true,
} as const;

@Injectable()
export class ApiKeysService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Devuelve la clave en texto plano UNA SOLA VEZ, en la respuesta de creación
   * — no se puede recuperar después, solo revocar y crear una nueva (mismo
   * patrón que GitHub/Stripe). Solo se persiste el hash.
   */
  async create(tenantId: string, createdByUserId: string, dto: CreateApiKeyDto) {
    const rawKey = `sk_${tenantId.replace(/-/g, "").slice(0, 8)}_${randomBytes(32).toString("base64url")}`;
    const hashedKey = createHash("sha256").update(rawKey).digest("hex");

    const record = await this.prisma.withTenant(tenantId, (tx) =>
      tx.apiKey.create({
        data: { tenantId, hashedKey, scopes: dto.scopes, createdByUserId },
        select: PUBLIC_SELECT,
      }),
    );

    return { ...record, apiKey: rawKey };
  }

  async list(tenantId: string) {
    return this.prisma.withTenant(tenantId, (tx) =>
      tx.apiKey.findMany({ where: { tenantId }, select: PUBLIC_SELECT, orderBy: { createdAt: "desc" } }),
    );
  }

  async revoke(tenantId: string, apiKeyId: string) {
    return this.prisma.withTenant(tenantId, async (tx) => {
      const key = await tx.apiKey.findFirst({ where: { id: apiKeyId, tenantId } });
      if (!key) throw new NotFoundException("API key no encontrada");
      if (key.revokedAt) throw new BadRequestException("Esa API key ya está revocada");

      return tx.apiKey.update({ where: { id: apiKeyId }, data: { revokedAt: new Date() }, select: PUBLIC_SELECT });
    });
  }
}
