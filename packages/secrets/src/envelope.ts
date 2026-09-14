import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * Cifrado de sobre (envelope encryption) — ver plan §5 "Seguridad de secretos".
 *
 * Cada secreto de tenant (PFX del certificado, CSC) se cifra con una DEK
 * (Data Encryption Key) generada al azar y de un solo uso; la DEK a su vez
 * se cifra ("envuelve") con la KEK (Key Encryption Key) maestra del proceso.
 * Así, rotar la KEK no requiere re-cifrar los payloads, solo re-envolver las
 * DEKs — y la KEK nunca convive en la misma fila que datos que cifró en texto
 * plano derivable directamente.
 *
 * AES-256-GCM en ambas capas (payload y DEK), cada una con su propio IV/authTag.
 */

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH_BYTES = 12; // recomendado por NIST para GCM
const DEK_LENGTH_BYTES = 32; // AES-256

export interface EnvelopeEncrypted {
  encryptedPayload: string; // base64
  payloadIv: string; // base64
  payloadAuthTag: string; // base64
  encryptedDek: string; // base64
  dekIv: string; // base64
  dekAuthTag: string; // base64
  keyVersion: number;
}

interface AesGcmResult {
  ciphertext: Buffer;
  iv: Buffer;
  authTag: Buffer;
}

function aesGcmEncrypt(plaintext: Buffer, key: Buffer): AesGcmResult {
  const iv = randomBytes(IV_LENGTH_BYTES);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  return { ciphertext, iv, authTag: cipher.getAuthTag() };
}

function aesGcmDecrypt(ciphertext: Buffer, key: Buffer, iv: Buffer, authTag: Buffer): Buffer {
  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

/** Cifra `plaintext` bajo una DEK nueva, y envuelve esa DEK con `kek` (32 bytes, AES-256). */
export function encryptWithEnvelope(plaintext: Buffer, kek: Buffer, keyVersion = 1): EnvelopeEncrypted {
  assertKekLength(kek);

  const dek = randomBytes(DEK_LENGTH_BYTES);
  const payload = aesGcmEncrypt(plaintext, dek);
  const wrappedDek = aesGcmEncrypt(dek, kek);
  dek.fill(0); // no dejar la DEK en claro más tiempo del necesario en memoria

  return {
    encryptedPayload: payload.ciphertext.toString("base64"),
    payloadIv: payload.iv.toString("base64"),
    payloadAuthTag: payload.authTag.toString("base64"),
    encryptedDek: wrappedDek.ciphertext.toString("base64"),
    dekIv: wrappedDek.iv.toString("base64"),
    dekAuthTag: wrappedDek.authTag.toString("base64"),
    keyVersion,
  };
}

/** Desenvuelve la DEK con `kek` y descifra el payload. Lanza si la KEK no coincide (authTag inválido). */
export function decryptWithEnvelope(bundle: EnvelopeEncrypted, kek: Buffer): Buffer {
  assertKekLength(kek);

  const dek = aesGcmDecrypt(
    Buffer.from(bundle.encryptedDek, "base64"),
    kek,
    Buffer.from(bundle.dekIv, "base64"),
    Buffer.from(bundle.dekAuthTag, "base64"),
  );
  try {
    return aesGcmDecrypt(
      Buffer.from(bundle.encryptedPayload, "base64"),
      dek,
      Buffer.from(bundle.payloadIv, "base64"),
      Buffer.from(bundle.payloadAuthTag, "base64"),
    );
  } finally {
    dek.fill(0);
  }
}

function assertKekLength(kek: Buffer): void {
  if (kek.length !== DEK_LENGTH_BYTES) {
    throw new Error(`La KEK debe tener ${DEK_LENGTH_BYTES} bytes (AES-256), tiene ${kek.length}`);
  }
}

/** Decodifica la KEK maestra desde su representación hex de 64 caracteres (ver SECRETS_MASTER_KEY). */
export function kekFromHex(hex: string): Buffer {
  const buf = Buffer.from(hex, "hex");
  assertKekLength(buf);
  return buf;
}
