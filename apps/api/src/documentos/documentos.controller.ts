import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { MembershipRole } from "@sifen/database";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { Roles } from "../common/decorators/roles.decorator";
import { RolesGuard } from "../common/guards/roles.guard";
import { TenantMembershipGuard } from "../common/guards/tenant-membership.guard";
import { DocumentosService } from "./documentos.service";
import { CrearDocumentoDto } from "./dto/crear-documento.dto";

@UseGuards(JwtAuthGuard, TenantMembershipGuard)
@Controller("tenants/:tenantId/documentos")
export class DocumentosController {
  constructor(private readonly documentosService: DocumentosService) {}

  @UseGuards(RolesGuard)
  @Roles(MembershipRole.OWNER, MembershipRole.ADMIN, MembershipRole.BILLING_OPERATOR)
  @Post()
  crear(@Param("tenantId") tenantId: string, @Body() dto: CrearDocumentoDto) {
    return this.documentosService.crear(tenantId, dto);
  }

  @Get()
  listar(@Param("tenantId") tenantId: string) {
    return this.documentosService.listar(tenantId);
  }

  @Get(":id")
  obtener(@Param("tenantId") tenantId: string, @Param("id") id: string) {
    return this.documentosService.obtener(tenantId, id);
  }

  @UseGuards(RolesGuard)
  @Roles(MembershipRole.OWNER, MembershipRole.ADMIN, MembershipRole.BILLING_OPERATOR)
  @Post(":id/firmar")
  firmar(@Param("tenantId") tenantId: string, @Param("id") id: string) {
    return this.documentosService.firmar(tenantId, id);
  }
}
