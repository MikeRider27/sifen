import { Injectable } from "@nestjs/common";
import { loadEnv } from "@sifen/config";
import { decryptWithEnvelope, encryptWithEnvelope, EnvelopeEncrypted, kekFromHex } from "@sifen/secrets";

/**
 * Envoltorio fino sobre @sifen/secrets que resuelve la KEK maestra desde el
 * entorno una sola vez. Cualquier módulo que necesite cifrar/descifrar un
 * secreto de tenant (certificado, CSC) pasa por acá — ver plan §5.
 */
@Injectable()
export class SecretsService {
  private readonly kek: Buffer;

  constructor() {
    this.kek = kekFromHex(loadEnv().SECRETS_MASTER_KEY);
  }

  encrypt(plaintext: Buffer | string): EnvelopeEncrypted {
    const buf = typeof plaintext === "string" ? Buffer.from(plaintext, "utf8") : plaintext;
    return encryptWithEnvelope(buf, this.kek);
  }

  decrypt(bundle: EnvelopeEncrypted): Buffer {
    return decryptWithEnvelope(bundle, this.kek);
  }

  decryptToString(bundle: EnvelopeEncrypted): string {
    return this.decrypt(bundle).toString("utf8");
  }
}
