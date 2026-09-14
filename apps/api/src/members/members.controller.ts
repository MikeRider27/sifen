import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { MembershipRole } from "@sifen/database";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { Roles } from "../common/decorators/roles.decorator";
import { RolesGuard } from "../common/guards/roles.guard";
import { TenantMembershipGuard } from "../common/guards/tenant-membership.guard";
import { AddMemberDto } from "./dto/add-member.dto";
import { UpdateMemberRoleDto } from "./dto/update-member-role.dto";
import { MembersService } from "./members.service";

@UseGuards(JwtAuthGuard, TenantMembershipGuard)
@Controller("tenants/:tenantId/members")
export class MembersController {
  constructor(private readonly membersService: MembersService) {}

  @Get()
  list(@Param("tenantId") tenantId: string) {
    return this.membersService.list(tenantId);
  }

  @UseGuards(RolesGuard)
  @Roles(MembershipRole.OWNER, MembershipRole.ADMIN)
  @Post()
  add(@Param("tenantId") tenantId: string, @Body() dto: AddMemberDto) {
    return this.membersService.add(tenantId, dto);
  }

  @UseGuards(RolesGuard)
  @Roles(MembershipRole.OWNER)
  @Patch(":membershipId")
  updateRole(
    @Param("tenantId") tenantId: string,
    @Param("membershipId") membershipId: string,
    @Body() dto: UpdateMemberRoleDto,
  ) {
    return this.membersService.updateRole(tenantId, membershipId, dto.role);
  }

  @UseGuards(RolesGuard)
  @Roles(MembershipRole.OWNER)
  @Delete(":membershipId")
  remove(@Param("tenantId") tenantId: string, @Param("membershipId") membershipId: string) {
    return this.membersService.remove(tenantId, membershipId);
  }
}
