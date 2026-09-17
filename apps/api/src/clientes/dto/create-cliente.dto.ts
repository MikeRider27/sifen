import { TipoContribuyente } from "@sifen/database";
import { IsEmail, IsEnum, IsInt, IsOptional, IsString, Matches } from "class-validator";

export class CreateClienteDto {
  @IsOptional()
  @IsEnum(TipoContribuyente)
  tipoContribuyente?: TipoContribuyente;

  @IsOptional()
  @Matches(/^\d+$/, { message: "El RUC debe contener solo dígitos" })
  ruc?: string;

  @IsOptional()
  @Matches(/^\d$/, { message: "El dígito verificador del RUC debe ser un solo dígito" })
  rucDv?: string;

  @IsOptional()
  @IsString()
  documentoTipo?: string;

  @IsOptional()
  @IsString()
  documentoNumero?: string;

  @IsString()
  razonSocial!: string;

  @IsOptional()
  @IsString()
  direccion?: string;

  @IsOptional()
  @IsInt()
  departamentoCodigo?: number;

  @IsOptional()
  @IsString()
  departamentoDesc?: string;

  @IsOptional()
  @IsInt()
  ciudadCodigo?: number;

  @IsOptional()
  @IsString()
  ciudadDesc?: string;

  @IsOptional()
  @IsString()
  telefono?: string;

  @IsOptional()
  @IsEmail()
  email?: string;
}
