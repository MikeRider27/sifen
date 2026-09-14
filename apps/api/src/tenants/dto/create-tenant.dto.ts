import { Type } from "class-transformer";
import { ArrayMinSize, IsArray, IsBoolean, IsEnum, IsOptional, IsString, Matches, ValidateNested } from "class-validator";
import { TipoContribuyente } from "@sifen/database";

class ActividadEconomicaDto {
  @IsString()
  cActEco!: string;

  @IsString()
  dDesActEco!: string;

  @IsOptional()
  @IsBoolean()
  isPrincipal?: boolean;
}

export class CreateTenantDto {
  @Matches(/^\d+$/, { message: "El RUC debe contener solo dígitos" })
  ruc!: string;

  @Matches(/^\d$/, { message: "El dígito verificador del RUC debe ser un solo dígito" })
  rucDv!: string;

  @IsString()
  razonSocial!: string;

  @IsOptional()
  @IsString()
  nombreFantasia?: string;

  @IsEnum(TipoContribuyente)
  tipoContribuyente!: TipoContribuyente;

  @IsOptional()
  @IsString()
  regimenTributario?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ActividadEconomicaDto)
  actividadesEconomicas!: ActividadEconomicaDto[];
}
