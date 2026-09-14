import { randomUUID } from "node:crypto";
import { Injectable, NotFoundException } from "@nestjs/common";
import { MembershipRole } from "@sifen/database";
import { PrismaService } from "../prisma/prisma.service";
import { CreateTenantDto } from "./dto/create-tenant.dto";
import { UpdateTenantDto } from "./dto/update-tenant.dto";

@Injectable()
export class TenantsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Crea el tenant y de una vez a su creador como OWNER — no existe un tenant
   * sin dueño. El id se genera acá (no vía @default(uuid()) de Prisma) porque
   * las tablas hijas (actividades económicas, membership) tienen RLS y
   * necesitan `app.tenant_id` fijado ANTES del insert — ver PrismaService.withTenant.
   */
  async create(userId: string, dto: CreateTenantDto) {
    const tenantId = randomUUID();

    return this.prisma.withTenant(tenantId, (tx) =>
      tx.tenant.create({
        data: {
          id: tenantId,
          ruc: dto.ruc,
          rucDv: dto.rucDv,
          razonSocial: dto.razonSocial,
          nombreFantasia: dto.nombreFantasia,
          tipoContribuyente: dto.tipoContribuyente,
          regimenTributario: dto.regimenTributario,
          actividadesEconomicas: {
            create: dto.actividadesEconomicas.map((a) => ({
              cActEco: a.cActEco,
              dDesActEco: a.dDesActEco,
              isPrincipal: a.isPrincipal ?? false,
            })),
          },
          memberships: {
            create: { userId, role: MembershipRole.OWNER },
          },
        },
        include: { actividadesEconomicas: true },
      }),
    );
  }

  /** Cruza tenants de distintos "contextos" por diseño (todas las empresas del usuario), por eso usa withUser en vez de withTenant. */
  async findAllForUser(userId: string) {
    return this.prisma.withUser(userId, (tx) =>
      tx.tenant.findMany({
        where: { memberships: { some: { userId } } },
        orderBy: { createdAt: "desc" },
      }),
    );
  }

  async findOne(tenantId: string) {
    const tenant = await this.prisma.withTenant(tenantId, (tx) =>
      tx.tenant.findUnique({
        where: { id: tenantId },
        include: { actividadesEconomicas: true },
      }),
    );
    if (!tenant) throw new NotFoundException("Tenant no encontrado");
    return tenant;
  }

  async update(tenantId: string, dto: UpdateTenantDto) {
    await this.findOne(tenantId);
    return this.prisma.withTenant(tenantId, (tx) => tx.tenant.update({ where: { id: tenantId }, data: dto }));
  }
}
