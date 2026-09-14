import { IsInt, IsOptional, IsString, Max, Min } from "class-validator";

export class CreateNumeracionRangeDto {
  @IsString()
  timbradoId!: string;

  @IsString()
  establecimientoId!: string;

  @IsString()
  puntoExpedicionId!: string;

  @IsInt()
  tipoDocumentoCodigo!: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(9999999)
  numeroInicial?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(9999999)
  numeroFinal?: number;
}
