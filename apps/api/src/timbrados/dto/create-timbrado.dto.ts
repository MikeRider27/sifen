import { IsDateString, Matches } from "class-validator";

export class CreateTimbradoDto {
  @Matches(/^\d{8}$/, { message: "El número de timbrado debe tener 8 dígitos" })
  numeroTimbrado!: string;

  @IsDateString()
  fechaInicioVigencia!: string;

  @IsDateString()
  fechaFinVigencia!: string;
}
