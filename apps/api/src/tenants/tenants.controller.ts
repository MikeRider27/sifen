import { Body, Controller, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { MembershipRole } from "@sifen/database";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthenticatedUser } from "../auth/auth.service";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { Roles } from "../common/decorators/roles.decorator";
import { RolesGuard } from "../common/guards/roles.guard";
import { TenantMembershipGuard } from "../common/guards/tenant-membership.guard";
import { CreateTenantDto } from "./dto/create-tenant.dto";
import { UpdateTenantDto } from "./dto/update-tenant.dto";
import { TenantsService } from "./tenants.service";

@UseGuards(JwtAuthGuard)
@Controller("tenants")
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateTenantDto) {
    return this.tenantsService.create(user.id, dto);
  }

  @Get()
  findMine(@CurrentUser() user: AuthenticatedUser) {
    return this.tenantsService.findAllForUser(user.id);
  }

  @UseGuards(TenantMembershipGuard)
  @Get(":tenantId")
  findOne(@Param("tenantId") tenantId: string) {
    return this.tenantsService.findOne(tenantId);
  }

  @UseGuards(TenantMembershipGuard, RolesGuard)
  @Roles(MembershipRole.OWNER, MembershipRole.ADMIN)
  @Patch(":tenantId")
  update(@Param("tenantId") tenantId: string, @Body() dto: UpdateTenantDto) {
    return this.tenantsService.update(tenantId, dto);
  }
}
