import { IsEmail, IsIn } from "class-validator";
import { MembershipRole } from "@sifen/database";

/** OWNER queda afuera a propósito: se asigna solo al crear el tenant; transferir ownership es un flujo aparte, no implementado todavía. */
const INVITABLE_ROLES = [
  MembershipRole.ADMIN,
  MembershipRole.BILLING_OPERATOR,
  MembershipRole.VIEWER,
  MembershipRole.INTEGRATION,
];

export class AddMemberDto {
  @IsEmail()
  email!: string;

  @IsIn(INVITABLE_ROLES, { message: `role debe ser uno de: ${INVITABLE_ROLES.join(", ")}` })
  role!: MembershipRole;
}
