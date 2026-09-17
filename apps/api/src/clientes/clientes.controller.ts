import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { TenantMembershipGuard } from "../common/guards/tenant-membership.guard";
import { ClientesService } from "./clientes.service";
import { CreateClienteDto } from "./dto/create-cliente.dto";

@UseGuards(JwtAuthGuard, TenantMembershipGuard)
@Controller("tenants/:tenantId/clientes")
export class ClientesController {
  constructor(private readonly clientesService: ClientesService) {}

  @Post()
  create(@Param("tenantId") tenantId: string, @Body() dto: CreateClienteDto) {
    return this.clientesService.create(tenantId, dto);
  }

  @Get()
  list(@Param("tenantId") tenantId: string) {
    return this.clientesService.list(tenantId);
  }

  @Get(":id")
  findOne(@Param("tenantId") tenantId: string, @Param("id") id: string) {
    return this.clientesService.findOne(tenantId, id);
  }
}
