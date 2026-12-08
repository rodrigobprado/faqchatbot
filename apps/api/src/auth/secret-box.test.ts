import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret, isEncryptedSecret, parseEncryptionKey } from "./secret-box.js";

const key = randomBytes(32);

describe("secret-box", () => {
  it("round-trips a secret without storing it in clear", () => {
    const stored = encryptSecret("sk-live-123", key);

    expect(stored).not.toContain("sk-live-123");
    expect(isEncryptedSecret(stored)).toBe(true);
    expect(decryptSecret(stored, key)).toBe("sk-live-123");
  });

  it("uses a fresh IV for every encryption", () => {
    expect(encryptSecret("same", key)).not.toBe(encryptSecret("same", key));
  });

  it("rejects tampered ciphertext and the wrong key", () => {
    const stored = encryptSecret("sk-live-123", key);
    const tampered = `${stored.slice(0, -2)}AA`;

    expect(() => decryptSecret(tampered, key)).toThrow();
    expect(() => decryptSecret(stored, randomBytes(32))).toThrow();
  });

  it("passes legacy plaintext rows through", () => {
    expect(decryptSecret("legacy-plain", key)).toBe("legacy-plain");
  });

  it("validates the key length", () => {
    expect(() => parseEncryptionKey(undefined)).toThrow();
    expect(() => parseEncryptionKey(randomBytes(16).toString("base64"))).toThrow();
    expect(parseEncryptionKey(key.toString("base64"))).toHaveLength(32);
  });
});
