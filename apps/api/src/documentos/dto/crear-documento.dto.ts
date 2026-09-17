import { Type } from "class-transformer";
import { ArrayMinSize, IsArray, IsEnum, IsIn, IsInt, IsOptional, IsString, ValidateNested } from "class-validator";
import { CondicionOperacion } from "@sifen/database";
import { CrearDocumentoItemDto } from "./crear-documento-item.dto";

export class CrearDocumentoDto {
  /** Fase 2 solo soporta Factura Electrónica (iTiDE=1) — el resto de tipos se suma en fases posteriores. */
  @IsOptional()
  @IsIn([1])
  tipoDocumentoCodigo?: number;

  @IsString()
  timbradoId!: string;

  @IsString()
  establecimientoId!: string;

  @IsString()
  puntoExpedicionId!: string;

  @IsString()
  clienteId!: string;

  /** iTiOpe (MT, tabla no verificada acá) — lo define el caller, no lo inferimos. */
  @IsInt()
  iTiOpe!: number;

  @IsEnum(CondicionOperacion)
  condicionOperacion!: CondicionOperacion;

  @IsOptional()
  @IsString()
  moneda?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CrearDocumentoItemDto)
  items!: CrearDocumentoItemDto[];
}
