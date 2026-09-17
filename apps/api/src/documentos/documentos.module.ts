import { Module } from "@nestjs/common";
import { CertificatesModule } from "../certificates/certificates.module";
import { DocumentosController } from "./documentos.controller";
import { DocumentosService } from "./documentos.service";
import { NumeracionAsignacionService } from "./numeracion-asignacion.service";

@Module({
  imports: [CertificatesModule],
  controllers: [DocumentosController],
  providers: [DocumentosService, NumeracionAsignacionService],
})
export class DocumentosModule {}
