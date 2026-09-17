import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateClienteDto } from "./dto/create-cliente.dto";

/**
 * CRUD mínimo de Clientes (receptor de un DE) — el Producto/Cliente de un
 * documento se snapshotea al emitir (ver DocumentosService), este registro
 * solo prellena esos snapshots y sirve para listados/reportes.
 */
@Injectable()
export class ClientesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(tenantId: string, dto: CreateClienteDto) {
    return this.prisma.withTenant(tenantId, (tx) => tx.cliente.create({ data: { tenantId, ...dto } }));
  }

  async list(tenantId: string) {
    return this.prisma.withTenant(tenantId, (tx) =>
      tx.cliente.findMany({ where: { tenantId, deletedAt: null }, orderBy: { createdAt: "desc" } }),
    );
  }

  async findOne(tenantId: string, clienteId: string) {
    const cliente = await this.prisma.withTenant(tenantId, (tx) =>
      tx.cliente.findFirst({ where: { id: clienteId, tenantId, deletedAt: null } }),
    );
    if (!cliente) throw new NotFoundException("Cliente no encontrado");
    return cliente;
  }
}
