import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { DocumentoEstado, Prisma, TipoEmision as PrismaTipoEmision } from "@sifen/database";
import {
  buildCdc,
  buildFacturaElectronicaXml,
  generateCodigoSeguridad,
  signDocumentoElectronico,
} from "@sifen/sifen-client";
import { EmisorDto, FacturaElectronicaInput, ReceptorDto, TipoDocumentoElectronico, TipoEmision } from "@sifen/shared-types";
import { CertificatesService } from "../certificates/certificates.service";
import { PrismaService } from "../prisma/prisma.service";
import { calcularItemsYTotales } from "./documento-totales.util";
import { CrearDocumentoDto } from "./dto/crear-documento.dto";
import { NumeracionAsignacionService } from "./numeracion-asignacion.service";
import { AFECTACION_IVA_TO_SIFEN, CONDICION_OPERACION_TO_SIFEN, TIPO_CONTRIBUYENTE_TO_SIFEN } from "./sifen-enum-mappings";

const DOCUMENTO_INCLUDE = {
  items: { orderBy: { nroLinea: "asc" as const } },
  totales: true,
};

@Injectable()
export class DocumentosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly numeracion: NumeracionAsignacionService,
    private readonly certificates: CertificatesService,
  ) {}

  /**
   * Crea el DE en estado DRAFT: asigna numeración (locking transaccional),
   * snapshotea emisor/cliente/producto y calcula totales — sin tocar SIFEN
   * ni firmar todavía (eso es `firmar()`). Fase 2 del plan: "CRUD de
   * Documentos sin SIFEN... hasta el estado SIGNED".
   */
  async crear(tenantId: string, dto: CrearDocumentoDto) {
    const tipoDocumentoCodigo = dto.tipoDocumentoCodigo ?? TipoDocumentoElectronico.FACTURA_ELECTRONICA;
    if (tipoDocumentoCodigo !== TipoDocumentoElectronico.FACTURA_ELECTRONICA) {
      throw new BadRequestException("Fase 2 todavía solo soporta Factura Electrónica (tipoDocumentoCodigo=1)");
    }

    return this.prisma.withTenant(tenantId, async (tx) => {
      const [tenant, timbrado, establecimiento, puntoExpedicion, cliente] = await Promise.all([
        tx.tenant.findUnique({ where: { id: tenantId }, include: { actividadesEconomicas: true } }),
        tx.timbrado.findFirst({ where: { id: dto.timbradoId, tenantId } }),
        tx.establecimiento.findFirst({ where: { id: dto.establecimientoId, tenantId } }),
        tx.puntoExpedicion.findFirst({ where: { id: dto.puntoExpedicionId, tenantId, establecimientoId: dto.establecimientoId } }),
        tx.cliente.findFirst({ where: { id: dto.clienteId, tenantId } }),
      ]);

      if (!tenant) throw new NotFoundException("Tenant no encontrado");
      if (!timbrado) throw new NotFoundException("Timbrado no encontrado");
      if (!establecimiento) throw new NotFoundException("Establecimiento no encontrado");
      if (!puntoExpedicion) throw new NotFoundException("Punto de expedición no encontrado (¿pertenece al establecimiento?)");
      if (!cliente) throw new NotFoundException("Cliente no encontrado");

      if (!timbrado.isActive || timbrado.fechaFinVigencia < new Date() || timbrado.fechaInicioVigencia > new Date()) {
        throw new BadRequestException("El timbrado no está vigente");
      }

      const { numero, serie } = await this.numeracion.asignarNumero(tx, {
        timbradoId: timbrado.id,
        establecimientoId: establecimiento.id,
        puntoExpedicionId: puntoExpedicion.id,
        tipoDocumentoCodigo,
      });

      const { items: itemsCalculados, totales } = calcularItemsYTotales(dto.items);

      // Snapshots ya en forma SIFEN (códigos numéricos, nombres de campo del manual) — ver sifen-enum-mappings.ts.
      const emisorSnapshot: EmisorDto = {
        dRucEm: tenant.ruc,
        dDVEmi: tenant.rucDv,
        iTipCont: TIPO_CONTRIBUYENTE_TO_SIFEN[tenant.tipoContribuyente],
        dNomEmi: tenant.razonSocial,
        dNomFanEmi: tenant.nombreFantasia ?? undefined,
        dDirEmi: establecimiento.direccion,
        dNumCas: establecimiento.numeroCasa,
        cDepEmi: establecimiento.departamentoCodigo,
        dDesDepEmi: establecimiento.departamentoDesc,
        cCiuEmi: establecimiento.ciudadCodigo,
        dDesCiuEmi: establecimiento.ciudadDesc,
        dTelEmi: establecimiento.telefono ?? undefined,
        dEmailE: establecimiento.email ?? undefined,
        actividadesEconomicas: tenant.actividadesEconomicas.map((a) => ({
          cActEco: a.cActEco,
          dDesActEco: a.dDesActEco,
        })),
      };

      const receptorSnapshot: ReceptorDto = {
        iNatRec: cliente.ruc ? 1 : 2,
        iTiOpe: dto.iTiOpe,
        cPaisRec: "PRY",
        dRucRec: cliente.ruc ?? undefined,
        dDVRec: cliente.rucDv ?? undefined,
        dNomRec: cliente.razonSocial,
        dDirRec: cliente.direccion ?? undefined,
        dTelRec: cliente.telefono ?? undefined,
        dEmailRec: cliente.email ?? undefined,
      };

      return tx.documentoElectronico.create({
        data: {
          tenantId,
          tipoDocumentoCodigo,
          timbradoId: timbrado.id,
          establecimientoCodigo: establecimiento.codigo,
          puntoExpedicionCodigo: puntoExpedicion.codigo,
          numero,
          serie,
          tipoEmision: PrismaTipoEmision.NORMAL,
          clienteId: cliente.id,
          clienteSnapshot: receptorSnapshot as unknown as Prisma.InputJsonValue,
          emisorSnapshot: emisorSnapshot as unknown as Prisma.InputJsonValue,
          condicionOperacion: dto.condicionOperacion,
          moneda: dto.moneda ?? "PYG",
          fechaEmision: new Date(),
          status: DocumentoEstado.DRAFT,
          items: {
            create: itemsCalculados.map((item) => ({
              nroLinea: item.nroLinea,
              productoId: item.productoId,
              codigoInterno: item.codigoInterno,
              descripcion: item.descripcion,
              cantidad: item.cantidad,
              precioUnitario: item.precioUnitario,
              unidadMedidaCodigo: item.unidadMedidaCodigo,
              unidadMedidaDesc: item.unidadMedidaDesc,
              afectacionIva: item.afectacionIva,
              tasaIva: item.tasaIva,
              montoDescuento: item.montoDescuento,
              totalItem: item.totalItem,
              baseGravada: item.baseGravada,
              liquidacionIva: item.liquidacionIva,
            })),
          },
          totales: {
            create: {
              subExenta: totales.subExenta,
              subExonerada: totales.subExonerada,
              sub5: totales.sub5,
              sub10: totales.sub10,
              totalOperacion: totales.totalOperacion,
              totalDescuento: totales.totalDescuento,
              totalIva5: totales.totalIva5,
              totalIva10: totales.totalIva10,
              totalIva: totales.totalIva,
              baseGrav5: totales.baseGrav5,
              baseGrav10: totales.baseGrav10,
              totalGeneral: totales.totalGeneral,
            },
          },
        },
        include: DOCUMENTO_INCLUDE,
      });
    });
  }

  async obtener(tenantId: string, documentoId: string) {
    const documento = await this.prisma.withTenant(tenantId, (tx) =>
      tx.documentoElectronico.findFirst({ where: { id: documentoId, tenantId }, include: DOCUMENTO_INCLUDE }),
    );
    if (!documento) throw new NotFoundException("Documento no encontrado");
    return documento;
  }

  async listar(tenantId: string) {
    return this.prisma.withTenant(tenantId, (tx) =>
      tx.documentoElectronico.findMany({ where: { tenantId }, orderBy: { createdAt: "desc" }, include: DOCUMENTO_INCLUDE }),
    );
  }

  /**
   * Construye el CDC, arma el XML (Factura Electrónica) y lo firma con el
   * certificado activo del tenant — lleva el documento de DRAFT a SIGNED.
   * Todavía no envía nada a SIFEN (eso es Fase 4, cuando existan
   * credenciales de test).
   */
  async firmar(tenantId: string, documentoId: string) {
    return this.prisma.withTenant(tenantId, async (tx) => {
      const documento = await tx.documentoElectronico.findFirst({
        where: { id: documentoId, tenantId },
        include: DOCUMENTO_INCLUDE,
      });
      if (!documento) throw new NotFoundException("Documento no encontrado");
      if (documento.status !== DocumentoEstado.DRAFT) {
        throw new ConflictException(`El documento está en estado ${documento.status}; solo se puede firmar uno en DRAFT`);
      }
      if (!documento.totales) {
        throw new BadRequestException("El documento no tiene totales calculados");
      }

      const timbradoRow = await tx.timbrado.findUniqueOrThrow({ where: { id: documento.timbradoId } });

      const emisor = documento.emisorSnapshot as unknown as EmisorDto;
      const receptor = documento.clienteSnapshot as unknown as ReceptorDto;

      const fechaEmisionIso = documento.fechaEmision.toISOString();
      const codigoSeguridad = generateCodigoSeguridad();

      const cdc = buildCdc({
        tipoDocumento: TipoDocumentoElectronico.FACTURA_ELECTRONICA,
        rucEmisor: emisor.dRucEm,
        dvEmisor: emisor.dDVEmi,
        establecimiento: documento.establecimientoCodigo,
        puntoExpedicion: documento.puntoExpedicionCodigo,
        numeroDocumento: documento.numero,
        tipoContribuyente: emisor.iTipCont,
        fechaEmision: fechaEmisionIso,
        tipoEmision: TipoEmision.NORMAL,
        codigoSeguridad,
      });

      const totalBaseGravada = Number(documento.totales.baseGrav5) + Number(documento.totales.baseGrav10);

      const input: FacturaElectronicaInput = {
        tipoDocumento: TipoDocumentoElectronico.FACTURA_ELECTRONICA,
        tipoEmision: TipoEmision.NORMAL,
        fechaFirma: fechaEmisionIso,
        fechaEmision: fechaEmisionIso,
        codigoSeguridad,
        emisor,
        receptor,
        timbrado: {
          dNumTim: timbradoRow.numeroTimbrado,
          dEst: documento.establecimientoCodigo,
          dPunExp: documento.puntoExpedicionCodigo,
          dNumDoc: documento.numero,
          dSerieNum: documento.serie || undefined,
          dFeIniT: timbradoRow.fechaInicioVigencia.toISOString().slice(0, 10),
        },
        condicionOperacion: CONDICION_OPERACION_TO_SIFEN[documento.condicionOperacion],
        moneda: documento.moneda,
        items: documento.items.map((item) => ({
          dCodInt: item.codigoInterno,
          dDesProSer: item.descripcion,
          cUniMed: item.unidadMedidaCodigo,
          dDesUniMed: item.unidadMedidaDesc,
          dCantProSer: Number(item.cantidad),
          dPUniProSer: Number(item.precioUnitario),
          dDescItem: Number(item.montoDescuento),
          dTotBruOpeItem: Number(item.cantidad) * Number(item.precioUnitario),
          dTotOpeItem: Number(item.totalItem),
          gCamIVA: {
            iAfecIVA: AFECTACION_IVA_TO_SIFEN[item.afectacionIva],
            dPropIVA: 100,
            dTasaIVA: Number(item.tasaIva),
            dBasGravIVA: Number(item.baseGravada),
            dLiqIVAItem: Number(item.liquidacionIva),
          },
        })),
        totales: {
          dSubExe: Number(documento.totales.subExenta),
          dSubExo: Number(documento.totales.subExonerada),
          dSub5: Number(documento.totales.sub5),
          dSub10: Number(documento.totales.sub10),
          dTotOpe: Number(documento.totales.totalOperacion),
          dTotDesc: Number(documento.totales.totalDescuento),
          dTotGralOpe: Number(documento.totales.totalGeneral),
          dIVA5: Number(documento.totales.totalIva5),
          dIVA10: Number(documento.totales.totalIva10),
          dTotIVA: Number(documento.totales.totalIva),
          dBaseGrav5: Number(documento.totales.baseGrav5),
          dBaseGrav10: Number(documento.totales.baseGrav10),
          dTBasGraIVA: totalBaseGravada,
        },
      };

      const unsignedXml = buildFacturaElectronicaXml(cdc, input);

      const cert = await this.certificates.getActiveSigningCertificate(tenantId);
      const { signedXml, digestValue } = signDocumentoElectronico(unsignedXml, cdc, cert);

      return tx.documentoElectronico.update({
        where: { id: documento.id },
        data: {
          cdc,
          dvCdc: cdc.slice(-1),
          fechaFirma: new Date(),
          xmlSinFirmar: unsignedXml,
          xmlFirmado: signedXml,
          digestValue,
          status: DocumentoEstado.SIGNED,
          signedAt: new Date(),
        },
        include: DOCUMENTO_INCLUDE,
      });
    });
  }
}
