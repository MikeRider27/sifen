import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { MembershipRole } from "@sifen/database";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { Roles } from "../common/decorators/roles.decorator";
import { RolesGuard } from "../common/guards/roles.guard";
import { TenantMembershipGuard } from "../common/guards/tenant-membership.guard";
import { CreateNumeracionRangeDto } from "./dto/create-numeracion-range.dto";
import { NumeracionRangesService } from "./numeracion-ranges.service";

@UseGuards(JwtAuthGuard, TenantMembershipGuard)
@Controller("tenants/:tenantId/numeracion-ranges")
export class NumeracionRangesController {
  constructor(private readonly numeracionRangesService: NumeracionRangesService) {}

  @UseGuards(RolesGuard)
  @Roles(MembershipRole.OWNER, MembershipRole.ADMIN)
  @Post()
  create(@Param("tenantId") tenantId: string, @Body() dto: CreateNumeracionRangeDto) {
    return this.numeracionRangesService.create(tenantId, dto);
  }

  @Get()
  list(@Param("tenantId") tenantId: string) {
    return this.numeracionRangesService.list(tenantId);
  }
}
