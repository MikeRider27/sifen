import { Matches } from "class-validator";

export class CreatePuntoExpedicionDto {
  @Matches(/^\d{3}$/, { message: "El código de punto de expedición debe tener 3 dígitos" })
  codigo!: string;
}
