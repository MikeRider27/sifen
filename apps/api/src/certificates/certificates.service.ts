import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { parsePkcs12 } from "@sifen/pki";
import { EnvelopeEncrypted } from "@sifen/secrets";
import { PrismaService } from "../prisma/prisma.service";
import { SecretsService } from "../secrets/secrets.service";

/** Nunca incluir el campo `encryption`: contiene el PFX y la contraseña cifrados. */
const PUBLIC_SELECT = {
  id: true,
  alias: true,
  subjectRuc: true,
  notBefore: true,
  notAfter: true,
  isActive: true,
  createdAt: true,
} as const;

interface StoredCertificatePayload {
  pfxBase64: string;
  passphrase: string;
}

@Injectable()
export class CertificatesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly secrets: SecretsService,
  ) {}

  async upload(tenantId: string, file: Express.Multer.File, alias: string, passphrase: string) {
    let parsed;
    try {
      parsed = parsePkcs12(file.buffer, passphrase);
    } catch (err) {
      throw new BadRequestException((err as Error).message);
    }

    const payload: StoredCertificatePayload = {
      pfxBase64: file.buffer.toString("base64"),
      passphrase,
    };
    const encryption = this.secrets.encrypt(JSON.stringify(payload));

    return this.prisma.withTenant(tenantId, (tx) =>
      tx.tenantCertificate.create({
        data: {
          tenantId,
          alias,
          subjectRuc: parsed.subjectRuc ?? "",
          notBefore: parsed.notBefore,
          notAfter: parsed.notAfter,
          encryption: encryption as unknown as object,
        },
        select: PUBLIC_SELECT,
      }),
    );
  }

  async list(tenantId: string) {
    return this.prisma.withTenant(tenantId, (tx) =>
      tx.tenantCertificate.findMany({
        where: { tenantId },
        select: PUBLIC_SELECT,
        orderBy: { createdAt: "desc" },
      }),
    );
  }

  /**
   * Descifra el certificado activo más reciente del tenant y lo deja listo
   * para `signDocumentoElectronico` (@sifen/sifen-client). No cachea el
   * material descifrado — se resuelve por llamada, igual que el plan pide
   * para los jobs del worker (ver plan §4 "Certificados").
   */
  async getActiveSigningCertificate(tenantId: string): Promise<{ certificatePem: string; privateKeyPem: string }> {
    const record = await this.prisma.withTenant(tenantId, (tx) =>
      tx.tenantCertificate.findFirst({
        where: { tenantId, isActive: true },
        orderBy: { createdAt: "desc" },
      }),
    );
    if (!record) {
      throw new NotFoundException("El tenant no tiene un certificado activo cargado");
    }

    const payload = JSON.parse(
      this.secrets.decryptToString(record.encryption as unknown as EnvelopeEncrypted),
    ) as StoredCertificatePayload;
    const pfxBuffer = Buffer.from(payload.pfxBase64, "base64");
    const parsed = parsePkcs12(pfxBuffer, payload.passphrase);
    return { certificatePem: parsed.certificatePem, privateKeyPem: parsed.privateKeyPem };
  }
}
