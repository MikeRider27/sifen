import { AfectacionIva } from "@sifen/database";
import { IsEnum, IsInt, IsNumber, IsOptional, IsPositive, IsString, Min } from "class-validator";

export class CrearDocumentoItemDto {
  @IsOptional()
  @IsString()
  productoId?: string;

  @IsString()
  codigoInterno!: string;

  @IsString()
  descripcion!: string;

  @IsNumber()
  @IsPositive()
  cantidad!: number;

  @IsInt()
  unidadMedidaCodigo!: number;

  @IsString()
  unidadMedidaDesc!: string;

  /** Precio final por unidad, IVA incluido — convención habitual de facturación local. */
  @IsNumber()
  @Min(0)
  precioUnitario!: number;

  @IsEnum(AfectacionIva)
  afectacionIva!: AfectacionIva;

  /** 0, 5 o 10 — se ignora si afectacionIva es EXENTO/EXONERADO. */
  @IsNumber()
  @Min(0)
  tasaIva!: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  montoDescuento?: number;
}
