import { IsString, MinLength } from "class-validator";

export class UploadCertificateDto {
  @IsString()
  alias!: string;

  @IsString()
  @MinLength(1, { message: "La contraseña del certificado (.pfx/.p12) es obligatoria" })
  passphrase!: string;
}
