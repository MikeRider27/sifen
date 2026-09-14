import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateEstablecimientoDto } from "./dto/create-establecimiento.dto";
import { CreatePuntoExpedicionDto } from "./dto/create-punto-expedicion.dto";

@Injectable()
export class EstablecimientosService {
  constructor(private readonly prisma: PrismaService) {}

  async create(tenantId: string, dto: CreateEstablecimientoDto) {
    return this.prisma.withTenant(tenantId, (tx) =>
      tx.establecimiento.create({
        data: {
          tenantId,
          codigo: dto.codigo,
          denominacion: dto.denominacion,
          direccion: dto.direccion,
          numeroCasa: dto.numeroCasa ?? "0",
          departamentoCodigo: dto.departamentoCodigo,
          departamentoDesc: dto.departamentoDesc,
          ciudadCodigo: dto.ciudadCodigo,
          ciudadDesc: dto.ciudadDesc,
          telefono: dto.telefono,
          email: dto.email,
        },
      }),
    );
  }

  async list(tenantId: string) {
    return this.prisma.withTenant(tenantId, (tx) =>
      tx.establecimiento.findMany({ where: { tenantId }, include: { puntosExpedicion: true } }),
    );
  }

  async createPuntoExpedicion(tenantId: string, establecimientoId: string, dto: CreatePuntoExpedicionDto) {
    return this.prisma.withTenant(tenantId, async (tx) => {
      const establecimiento = await tx.establecimiento.findFirst({ where: { id: establecimientoId, tenantId } });
      if (!establecimiento) throw new NotFoundException("Establecimiento no encontrado");

      return tx.puntoExpedicion.create({
        data: { tenantId, establecimientoId, codigo: dto.codigo },
      });
    });
  }

  async listPuntosExpedicion(tenantId: string, establecimientoId: string) {
    return this.prisma.withTenant(tenantId, (tx) =>
      tx.puntoExpedicion.findMany({ where: { tenantId, establecimientoId } }),
    );
  }
}
