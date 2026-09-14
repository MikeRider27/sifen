import { Body, Controller, Delete, Get, Param, Post, UseGuards } from "@nestjs/common";
import { MembershipRole } from "@sifen/database";
import { AuthenticatedUser } from "../auth/auth.service";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { Roles } from "../common/decorators/roles.decorator";
import { RolesGuard } from "../common/guards/roles.guard";
import { TenantMembershipGuard } from "../common/guards/tenant-membership.guard";
import { ApiKeysService } from "./api-keys.service";
import { CreateApiKeyDto } from "./dto/create-api-key.dto";

@UseGuards(JwtAuthGuard, TenantMembershipGuard, RolesGuard)
@Roles(MembershipRole.OWNER, MembershipRole.ADMIN)
@Controller("tenants/:tenantId/api-keys")
export class ApiKeysController {
  constructor(private readonly apiKeysService: ApiKeysService) {}

  @Post()
  create(@Param("tenantId") tenantId: string, @CurrentUser() user: AuthenticatedUser, @Body() dto: CreateApiKeyDto) {
    return this.apiKeysService.create(tenantId, user.id, dto);
  }

  @Get()
  list(@Param("tenantId") tenantId: string) {
    return this.apiKeysService.list(tenantId);
  }

  @Delete(":apiKeyId")
  revoke(@Param("tenantId") tenantId: string, @Param("apiKeyId") apiKeyId: string) {
    return this.apiKeysService.revoke(tenantId, apiKeyId);
  }
}
