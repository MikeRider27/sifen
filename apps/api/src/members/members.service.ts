import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { MembershipRole, Prisma } from "@sifen/database";
import { PrismaService } from "../prisma/prisma.service";
import { AddMemberDto } from "./dto/add-member.dto";

@Injectable()
export class MembersService {
  constructor(private readonly prisma: PrismaService) {}

  /** Requiere que el invitado ya tenga una cuenta — no hay flujo de invitación por email todavía. */
  async add(tenantId: string, dto: AddMemberDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) {
      throw new NotFoundException("No existe ningún usuario registrado con ese email — debe registrarse primero");
    }

    return this.prisma.withTenant(tenantId, async (tx) => {
      const existing = await tx.tenantMembership.findUnique({
        where: { tenantId_userId: { tenantId, userId: user.id } },
      });
      if (existing) throw new ConflictException("Ese usuario ya pertenece a este tenant");

      return tx.tenantMembership.create({
        data: { tenantId, userId: user.id, role: dto.role },
        include: { user: { select: { id: true, email: true } } },
      });
    });
  }

  async list(tenantId: string) {
    return this.prisma.withTenant(tenantId, (tx) =>
      tx.tenantMembership.findMany({
        where: { tenantId },
        include: { user: { select: { id: true, email: true } } },
        orderBy: { createdAt: "asc" },
      }),
    );
  }

  async updateRole(tenantId: string, membershipId: string, role: MembershipRole) {
    return this.prisma.withTenant(tenantId, async (tx) => {
      const membership = await this.mustFind(tx, tenantId, membershipId);

      if (membership.role === MembershipRole.OWNER && role !== MembershipRole.OWNER) {
        await this.assertNotLastOwner(tx, tenantId, membershipId);
      }

      return tx.tenantMembership.update({ where: { id: membershipId }, data: { role } });
    });
  }

  async remove(tenantId: string, membershipId: string) {
    return this.prisma.withTenant(tenantId, async (tx) => {
      const membership = await this.mustFind(tx, tenantId, membershipId);

      if (membership.role === MembershipRole.OWNER) {
        await this.assertNotLastOwner(tx, tenantId, membershipId);
      }

      await tx.tenantMembership.delete({ where: { id: membershipId } });
      return { ok: true };
    });
  }

  private async mustFind(tx: Prisma.TransactionClient, tenantId: string, membershipId: string) {
    const membership = await tx.tenantMembership.findFirst({ where: { id: membershipId, tenantId } });
    if (!membership) throw new NotFoundException("Membresía no encontrada");
    return membership;
  }

  private async assertNotLastOwner(tx: Prisma.TransactionClient, tenantId: string, excludingMembershipId: string) {
    const otherOwners = await tx.tenantMembership.count({
      where: { tenantId, role: MembershipRole.OWNER, id: { not: excludingMembershipId } },
    });
    if (otherOwners === 0) {
      throw new BadRequestException("No se puede dejar el tenant sin ningún OWNER");
    }
  }
}
