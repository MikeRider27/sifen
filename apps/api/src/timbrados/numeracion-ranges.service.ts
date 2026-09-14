import { BadRequestException, Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateNumeracionRangeDto } from "./dto/create-numeracion-range.dto";

@Injectable()
export class NumeracionRangesService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Registra un rango de numeración para la tupla (timbrado, establecimiento,
   * puntoExpedicion, tipoDocumento) — ver plan §NumeracionRange. La
   * asignación concurrente-segura del próximo número (SELECT ... FOR UPDATE)
   * es responsabilidad del módulo de Documentos (Fase 2), no de este CRUD de
   * configuración inicial.
   */
  async create(tenantId: string, dto: CreateNumeracionRangeDto) {
    const numeroInicial = dto.numeroInicial ?? 1;
    const numeroFinal = dto.numeroFinal ?? 9999999;
    if (numeroInicial > numeroFinal) {
      throw new BadRequestException("numeroInicial no puede ser mayor que numeroFinal");
    }

    return this.prisma.withTenant(tenantId, (tx) =>
      tx.numeracionRange.create({
        data: {
          tenantId,
          timbradoId: dto.timbradoId,
          establecimientoId: dto.establecimientoId,
          puntoExpedicionId: dto.puntoExpedicionId,
          tipoDocumentoCodigo: dto.tipoDocumentoCodigo,
          numeroInicial,
          numeroFinal,
          siguienteNumero: numeroInicial,
        },
      }),
    );
  }

  async list(tenantId: string) {
    return this.prisma.withTenant(tenantId, (tx) => tx.numeracionRange.findMany({ where: { tenantId } }));
  }
}
