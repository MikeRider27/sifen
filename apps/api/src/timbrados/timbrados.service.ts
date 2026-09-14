import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateTimbradoDto } from "./dto/create-timbrado.dto";

@Injectable()
export class TimbradosService {
  constructor(private readonly prisma: PrismaService) {}

  async create(tenantId: string, dto: CreateTimbradoDto) {
    return this.prisma.withTenant(tenantId, (tx) =>
      tx.timbrado.create({
        data: {
          tenantId,
          numeroTimbrado: dto.numeroTimbrado,
          fechaInicioVigencia: new Date(dto.fechaInicioVigencia),
          fechaFinVigencia: new Date(dto.fechaFinVigencia),
        },
      }),
    );
  }

  async list(tenantId: string) {
    return this.prisma.withTenant(tenantId, (tx) =>
      tx.timbrado.findMany({ where: { tenantId }, orderBy: { createdAt: "desc" } }),
    );
  }
}
