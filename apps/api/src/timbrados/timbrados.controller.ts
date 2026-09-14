import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { MembershipRole } from "@sifen/database";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { Roles } from "../common/decorators/roles.decorator";
import { RolesGuard } from "../common/guards/roles.guard";
import { TenantMembershipGuard } from "../common/guards/tenant-membership.guard";
import { CreateTimbradoDto } from "./dto/create-timbrado.dto";
import { TimbradosService } from "./timbrados.service";

@UseGuards(JwtAuthGuard, TenantMembershipGuard)
@Controller("tenants/:tenantId/timbrados")
export class TimbradosController {
  constructor(private readonly timbradosService: TimbradosService) {}

  @UseGuards(RolesGuard)
  @Roles(MembershipRole.OWNER, MembershipRole.ADMIN)
  @Post()
  create(@Param("tenantId") tenantId: string, @Body() dto: CreateTimbradoDto) {
    return this.timbradosService.create(tenantId, dto);
  }

  @Get()
  list(@Param("tenantId") tenantId: string) {
    return this.timbradosService.list(tenantId);
  }
}
