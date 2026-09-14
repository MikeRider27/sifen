import { IsEnum } from "class-validator";
import { MembershipRole } from "@sifen/database";

export class UpdateMemberRoleDto {
  @IsEnum(MembershipRole)
  role!: MembershipRole;
}
