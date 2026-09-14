import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

/**
 * Requiere que el usuario autenticado (JwtAuthGuard debe correr antes) sea
 * miembro del tenant indicado en el parámetro de ruta `:tenantId`. Adjunta
 * la membresía a `request.membership` para que RolesGuard y los controllers
 * puedan usar el rol sin volver a consultar la base.
 */
@Injectable()
export class TenantMembershipGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const tenantId = request.params?.tenantId;
    const userId = request.user?.id;

    if (!tenantId || !userId) {
      throw new ForbiddenException("No se pudo determinar el tenant o el usuario autenticado");
    }

    const membership = await this.prisma.withTenant(tenantId, (tx) =>
      tx.tenantMembership.findUnique({ where: { tenantId_userId: { tenantId, userId } } }),
    );

    if (!membership) {
      throw new ForbiddenException("No pertenecés a este tenant");
    }

    request.membership = membership;
    return true;
  }
}
