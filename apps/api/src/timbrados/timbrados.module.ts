import { Module } from "@nestjs/common";
import { EstablecimientosController } from "./establecimientos.controller";
import { EstablecimientosService } from "./establecimientos.service";
import { NumeracionRangesController } from "./numeracion-ranges.controller";
import { NumeracionRangesService } from "./numeracion-ranges.service";
import { TimbradosController } from "./timbrados.controller";
import { TimbradosService } from "./timbrados.service";

@Module({
  controllers: [TimbradosController, EstablecimientosController, NumeracionRangesController],
  providers: [TimbradosService, EstablecimientosService, NumeracionRangesService],
})
export class TimbradosModule {}
