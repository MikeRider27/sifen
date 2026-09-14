import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { MembershipRole } from "@sifen/database";
import { ROLES_KEY } from "../decorators/roles.decorator";

/** Debe correr después de TenantMembershipGuard (necesita `request.membership`). */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<MembershipRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles || requiredRoles.length === 0) return true;

    const request = context.switchToHttp().getRequest();
    const role: MembershipRole | undefined = request.membership?.role;

    if (!role || !requiredRoles.includes(role)) {
      throw new ForbiddenException(`Requiere uno de estos roles: ${requiredRoles.join(", ")}`);
    }
    return true;
  }
}
