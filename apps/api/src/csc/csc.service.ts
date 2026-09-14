import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { SecretsService } from "../secrets/secrets.service";
import { CreateCscDto } from "./dto/create-csc.dto";

const PUBLIC_SELECT = {
  id: true,
  idCsc: true,
  isActive: true,
  activatedAt: true,
} as const;

@Injectable()
export class CscService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly secrets: SecretsService,
  ) {}

  /** Reemplaza el CSC existente para ese idCsc si ya había uno (rotación, ver MT §13.8). */
  async upsert(tenantId: string, dto: CreateCscDto) {
    const encryption = this.secrets.encrypt(dto.secret);

    return this.prisma.withTenant(tenantId, (tx) =>
      tx.tenantCsc.upsert({
        where: { tenantId_idCsc: { tenantId, idCsc: dto.idCsc } },
        create: {
          tenantId,
          idCsc: dto.idCsc,
          encryption: encryption as unknown as object,
        },
        update: {
          encryption: encryption as unknown as object,
          isActive: true,
          activatedAt: new Date(),
        },
        select: PUBLIC_SELECT,
      }),
    );
  }

  async list(tenantId: string) {
    return this.prisma.withTenant(tenantId, (tx) =>
      tx.tenantCsc.findMany({
        where: { tenantId },
        select: PUBLIC_SELECT,
        orderBy: { idCsc: "asc" },
      }),
    );
  }
}
