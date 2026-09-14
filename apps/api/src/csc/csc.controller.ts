import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { MembershipRole } from "@sifen/database";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { Roles } from "../common/decorators/roles.decorator";
import { RolesGuard } from "../common/guards/roles.guard";
import { TenantMembershipGuard } from "../common/guards/tenant-membership.guard";
import { CscService } from "./csc.service";
import { CreateCscDto } from "./dto/create-csc.dto";

@UseGuards(JwtAuthGuard, TenantMembershipGuard)
@Controller("tenants/:tenantId/csc")
export class CscController {
  constructor(private readonly cscService: CscService) {}

  @UseGuards(RolesGuard)
  @Roles(MembershipRole.OWNER, MembershipRole.ADMIN)
  @Post()
  upsert(@Param("tenantId") tenantId: string, @Body() dto: CreateCscDto) {
    return this.cscService.upsert(tenantId, dto);
  }

  @Get()
  list(@Param("tenantId") tenantId: string) {
    return this.cscService.list(tenantId);
  }
}
