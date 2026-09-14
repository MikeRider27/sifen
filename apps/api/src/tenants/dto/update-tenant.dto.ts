import { IsOptional, IsString } from "class-validator";

export class UpdateTenantDto {
  @IsOptional()
  @IsString()
  razonSocial?: string;

  @IsOptional()
  @IsString()
  nombreFantasia?: string;

  @IsOptional()
  @IsString()
  regimenTributario?: string;
}
