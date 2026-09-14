import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { MembershipRole } from "@sifen/database";
import { memoryStorage } from "multer";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { Roles } from "../common/decorators/roles.decorator";
import { RolesGuard } from "../common/guards/roles.guard";
import { TenantMembershipGuard } from "../common/guards/tenant-membership.guard";
import { CertificatesService } from "./certificates.service";
import { UploadCertificateDto } from "./dto/upload-certificate.dto";

const MAX_PFX_SIZE_BYTES = 5 * 1024 * 1024; // 5MB, generoso para un .pfx/.p12 típico (unos pocos KB)

@UseGuards(JwtAuthGuard, TenantMembershipGuard)
@Controller("tenants/:tenantId/certificates")
export class CertificatesController {
  constructor(private readonly certificatesService: CertificatesService) {}

  @UseGuards(RolesGuard)
  @Roles(MembershipRole.OWNER, MembershipRole.ADMIN)
  @Post()
  @UseInterceptors(FileInterceptor("file", { storage: memoryStorage(), limits: { fileSize: MAX_PFX_SIZE_BYTES } }))
  upload(
    @Param("tenantId") tenantId: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: UploadCertificateDto,
  ) {
    if (!file) {
      throw new BadRequestException('Falta el archivo del certificado (campo "file", .pfx/.p12)');
    }
    return this.certificatesService.upload(tenantId, file, dto.alias, dto.passphrase);
  }

  @Get()
  list(@Param("tenantId") tenantId: string) {
    return this.certificatesService.list(tenantId);
  }
}
