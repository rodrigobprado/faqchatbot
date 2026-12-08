import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

// Third-party credentials (agent provider keys) are stored as v1:<iv>:<tag>:<ciphertext>, AES-256-GCM.
const VERSION = "v1";

export const parseEncryptionKey = (base64: string | undefined): Buffer => {
  const key = Buffer.from(base64 ?? "", "base64");
  if (key.length !== 32) {
    throw new Error("SECRETS_ENCRYPTION_KEY must be 32 bytes, base64-encoded");
  }
  return key;
};

// ponytail: read once from process.env (validated at boot by @faqchatbot/config) instead of threading env
// through every service; key rotation means re-encrypting rows with a v2 prefix.
let cachedKey: Buffer | undefined;
const defaultKey = () => (cachedKey ??= parseEncryptionKey(process.env.SECRETS_ENCRYPTION_KEY));

export const isEncryptedSecret = (stored: string): boolean => stored.startsWith(`${VERSION}:`);

export const encryptSecret = (plainText: string, key: Buffer = defaultKey()): string => {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const cipherText = Buffer.concat([cipher.update(plainText, "utf8"), cipher.final()]);
  return [VERSION, iv.toString("base64"), cipher.getAuthTag().toString("base64"), cipherText.toString("base64")].join(":");
};

export const decryptSecret = (stored: string, key: Buffer = defaultKey()): string => {
  if (!isEncryptedSecret(stored)) {
    return stored; // legacy plaintext row, encrypted by the next `db:migrate`
  }

  const [, iv = "", tag = "", cipherText = ""] = stored.split(":");
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64"));
  decipher.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(cipherText, "base64")), decipher.final()]).toString("utf8");
};
