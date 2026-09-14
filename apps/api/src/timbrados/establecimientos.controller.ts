import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { MembershipRole } from "@sifen/database";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { Roles } from "../common/decorators/roles.decorator";
import { RolesGuard } from "../common/guards/roles.guard";
import { TenantMembershipGuard } from "../common/guards/tenant-membership.guard";
import { CreateEstablecimientoDto } from "./dto/create-establecimiento.dto";
import { CreatePuntoExpedicionDto } from "./dto/create-punto-expedicion.dto";
import { EstablecimientosService } from "./establecimientos.service";

@UseGuards(JwtAuthGuard, TenantMembershipGuard)
@Controller("tenants/:tenantId/establecimientos")
export class EstablecimientosController {
  constructor(private readonly establecimientosService: EstablecimientosService) {}

  @UseGuards(RolesGuard)
  @Roles(MembershipRole.OWNER, MembershipRole.ADMIN)
  @Post()
  create(@Param("tenantId") tenantId: string, @Body() dto: CreateEstablecimientoDto) {
    return this.establecimientosService.create(tenantId, dto);
  }

  @Get()
  list(@Param("tenantId") tenantId: string) {
    return this.establecimientosService.list(tenantId);
  }

  @UseGuards(RolesGuard)
  @Roles(MembershipRole.OWNER, MembershipRole.ADMIN)
  @Post(":establecimientoId/puntos-expedicion")
  createPuntoExpedicion(
    @Param("tenantId") tenantId: string,
    @Param("establecimientoId") establecimientoId: string,
    @Body() dto: CreatePuntoExpedicionDto,
  ) {
    return this.establecimientosService.createPuntoExpedicion(tenantId, establecimientoId, dto);
  }

  @Get(":establecimientoId/puntos-expedicion")
  listPuntosExpedicion(@Param("tenantId") tenantId: string, @Param("establecimientoId") establecimientoId: string) {
    return this.establecimientosService.listPuntosExpedicion(tenantId, establecimientoId);
  }
}
