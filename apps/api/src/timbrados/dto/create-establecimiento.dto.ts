import { IsEmail, IsInt, IsOptional, IsString, Matches } from "class-validator";

export class CreateEstablecimientoDto {
  @Matches(/^\d{3}$/, { message: "El código de establecimiento debe tener 3 dígitos" })
  codigo!: string;

  @IsString()
  denominacion!: string;

  @IsString()
  direccion!: string;

  @IsOptional()
  @IsString()
  numeroCasa?: string;

  @IsInt()
  departamentoCodigo!: number;

  @IsString()
  departamentoDesc!: string;

  @IsInt()
  ciudadCodigo!: number;

  @IsString()
  ciudadDesc!: string;

  @IsOptional()
  @IsString()
  telefono?: string;

  @IsOptional()
  @IsEmail()
  email?: string;
}
