import { BadRequestException, ConflictException, Injectable } from "@nestjs/common";
import { Prisma } from "@sifen/database";

export interface AsignarNumeroParams {
  timbradoId: string;
  establecimientoId: string;
  puntoExpedicionId: string;
  tipoDocumentoCodigo: number;
  serie?: string;
}

export interface NumeroAsignado {
  numero: string;
  serie: string;
}

interface NumeracionRangeLockRow {
  id: string;
  siguienteNumero: number;
  numeroFinal: number;
}

/**
 * Asigna el próximo número de un `NumeracionRange` de forma concurrente-segura
 * (MT: la numeración nunca debe duplicarse ni saltarse). Usa
 * `SELECT ... FOR UPDATE` dentro de la MISMA transacción de `PrismaService.withTenant`
 * para bloquear la fila hasta el commit — dos requests concurrentes para la
 * misma tupla (timbrado, establecimiento, puntoExpedicion, tipoDocumento,
 * serie) se serializan acá en vez de asignar el mismo número dos veces.
 *
 * Rotación automática de serie (AA→AB→...→ZZ) al agotar el rango: no
 * implementada todavía — cuando `siguienteNumero > numeroFinal` se rechaza
 * explícitamente en vez de intentarlo, para no inventar una regla que el
 * manual no especifica en el capítulo de numeración.
 */
@Injectable()
export class NumeracionAsignacionService {
  async asignarNumero(tx: Prisma.TransactionClient, params: AsignarNumeroParams): Promise<NumeroAsignado> {
    const serie = params.serie ?? "";

    const rows = await tx.$queryRaw<NumeracionRangeLockRow[]>`
      SELECT id, "siguienteNumero", "numeroFinal"
      FROM numeracion_ranges
      WHERE "timbradoId" = ${params.timbradoId}
        AND "establecimientoId" = ${params.establecimientoId}
        AND "puntoExpedicionId" = ${params.puntoExpedicionId}
        AND "tipoDocumentoCodigo" = ${params.tipoDocumentoCodigo}
        AND "serie" = ${serie}
      FOR UPDATE
    `;

    const range = rows[0];
    if (!range) {
      throw new BadRequestException(
        "No hay un rango de numeración configurado para esta combinación de timbrado/establecimiento/punto de expedición/tipo de documento",
      );
    }
    if (range.siguienteNumero > range.numeroFinal) {
      throw new ConflictException(
        `El rango de numeración ${serie || "(sin serie)"} está agotado (llegó a ${range.numeroFinal}) — se requiere configurar una nueva serie manualmente (rotación automática no implementada)`,
      );
    }

    const numero = range.siguienteNumero;
    await tx.numeracionRange.update({
      where: { id: range.id },
      data: { siguienteNumero: numero + 1 },
    });

    return { numero: String(numero).padStart(7, "0"), serie };
  }
}
