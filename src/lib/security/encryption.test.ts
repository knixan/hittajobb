import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  decryptSecret,
  encryptSecret,
  needsReencryption,
} from "@/lib/security/encryption";

const originalEnvironment = { ...process.env };

describe("Gemini credential encryption", () => {
  beforeEach(() => {
    process.env.GEMINI_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString("base64");
    process.env.GEMINI_ENCRYPTION_KEY_VERSION = "2";
    delete process.env.GEMINI_PREVIOUS_ENCRYPTION_KEY;
    delete process.env.GEMINI_PREVIOUS_ENCRYPTION_KEY_VERSION;
  });

  afterEach(() => {
    process.env = { ...originalEnvironment };
  });

  it("round-trips a secret without storing plaintext", () => {
    const encrypted = encryptSecret("gemini-secret-key", "user-1");

    expect(encrypted.ciphertext).not.toContain("gemini-secret-key");
    expect(encrypted.keyVersion).toBe(2);
    expect(decryptSecret(encrypted, "user-1")).toBe("gemini-secret-key");
  });

  it("binds ciphertext to its owning user", () => {
    const encrypted = encryptSecret("gemini-secret-key", "user-1");

    expect(() => decryptSecret(encrypted, "user-2")).toThrow();
  });

  it("can decrypt with the documented previous key during rotation", () => {
    const previousKey = process.env.GEMINI_ENCRYPTION_KEY;
    const encrypted = encryptSecret("gemini-secret-key", "user-1");

    process.env.GEMINI_PREVIOUS_ENCRYPTION_KEY = previousKey;
    process.env.GEMINI_PREVIOUS_ENCRYPTION_KEY_VERSION = "2";
    process.env.GEMINI_ENCRYPTION_KEY = Buffer.alloc(32, 9).toString("base64");
    process.env.GEMINI_ENCRYPTION_KEY_VERSION = "3";

    expect(decryptSecret(encrypted, "user-1")).toBe("gemini-secret-key");
  });

  it("vet när en hemlighet behöver krypteras om med nuvarande nyckel", () => {
    expect(needsReencryption(2)).toBe(false);
    expect(needsReencryption(1)).toBe(true);
  });
});
