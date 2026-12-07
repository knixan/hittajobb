import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  list: vi.fn(),
  upsert: vi.fn(),
  deleteMany: vi.fn(),
  findUnique: vi.fn(),
  updateMany: vi.fn(),
  needsReencryption: vi.fn(),
  encrypt: vi.fn(),
  decrypt: vi.fn(),
  constructorOptions: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    models = { list: mocks.list };

    constructor(options: { apiKey: string }) {
      mocks.constructorOptions(options);
    }
  },
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    geminiCredential: {
      upsert: mocks.upsert,
      deleteMany: mocks.deleteMany,
      findUnique: mocks.findUnique,
      updateMany: mocks.updateMany,
    },
  },
}));
vi.mock("@/lib/security/encryption", () => ({
  encryptSecret: mocks.encrypt,
  decryptSecret: mocks.decrypt,
  needsReencryption: mocks.needsReencryption,
}));

import {
  deleteGeminiCredential,
  getGeminiClientForUser,
  saveGeminiCredential,
  validateGeminiApiKey,
} from "@/data/gemini-credentials";
import { GeminiKeyMissingError } from "@/services/ai/gemini-errors";

describe("Gemini credentials", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.list.mockResolvedValue(
      (async function* () {
        yield { name: "models/test" };
      })(),
    );
    mocks.encrypt.mockReturnValue({
      ciphertext: "encrypted",
      iv: "iv",
      authTag: "tag",
      keyVersion: 1,
    });
    mocks.needsReencryption.mockReturnValue(false);
  });

  it("validates a key through Gemini without returning it", async () => {
    await expect(validateGeminiApiKey("secret-key")).resolves.toBeUndefined();
    expect(mocks.constructorOptions).toHaveBeenCalledWith({
      apiKey: "secret-key",
      httpOptions: { timeout: 15_000 },
    });
    expect(mocks.list).toHaveBeenCalledWith({ config: { pageSize: 1 } });
  });

  it("propagates an invalid-key failure", async () => {
    mocks.list.mockRejectedValueOnce(new Error("invalid api key"));

    await expect(validateGeminiApiKey("invalid-key")).rejects.toThrow(
      "invalid api key",
    );
  });

  it("replaces credentials with an owner-scoped encrypted upsert", async () => {
    await saveGeminiCredential("user-1", "new-secret-1234");

    expect(mocks.encrypt).toHaveBeenCalledWith("new-secret-1234", "user-1");
    expect(mocks.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user-1" },
        create: expect.objectContaining({
          userId: "user-1",
          ciphertext: "encrypted",
          lastFour: "1234",
        }),
        update: expect.objectContaining({
          ciphertext: "encrypted",
          lastFour: "1234",
        }),
      }),
    );
  });

  it("deletes only the authenticated user's credential", async () => {
    await deleteGeminiCredential("user-1");

    expect(mocks.deleteMany).toHaveBeenCalledWith({
      where: { userId: "user-1" },
    });
  });

  it("creates a Gemini client from the owning user's decrypted key", async () => {
    mocks.findUnique.mockResolvedValue({
      ciphertext: "encrypted",
      iv: "iv",
      authTag: "tag",
      keyVersion: 1,
    });
    mocks.decrypt.mockReturnValue("decrypted-key");

    await getGeminiClientForUser("user-1");

    expect(mocks.findUnique).toHaveBeenCalledWith({
      where: { userId: "user-1" },
    });
    expect(mocks.decrypt).toHaveBeenCalledWith(
      expect.objectContaining({ ciphertext: "encrypted" }),
      "user-1",
    );
    expect(mocks.constructorOptions).toHaveBeenLastCalledWith({
      apiKey: "decrypted-key",
      httpOptions: { timeout: 120_000 },
    });
  });

  it("kastar GeminiKeyMissingError när användaren saknar nyckel", async () => {
    mocks.findUnique.mockResolvedValue(null);

    await expect(getGeminiClientForUser("user-1")).rejects.toBeInstanceOf(
      GeminiKeyMissingError,
    );
    expect(mocks.decrypt).not.toHaveBeenCalled();
  });

  it("krypterar om en nyckel som lästes med föregående krypteringsnyckel", async () => {
    mocks.findUnique.mockResolvedValue({
      ciphertext: "gammal",
      iv: "iv",
      authTag: "tag",
      keyVersion: 1,
    });
    mocks.decrypt.mockReturnValue("decrypted-key");
    mocks.needsReencryption.mockReturnValue(true);
    mocks.encrypt.mockReturnValue({
      ciphertext: "ny",
      iv: "iv2",
      authTag: "tag2",
      keyVersion: 2,
    });

    await getGeminiClientForUser("user-1");

    expect(mocks.encrypt).toHaveBeenCalledWith("decrypted-key", "user-1");
    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: { userId: "user-1", keyVersion: 1 },
      data: { ciphertext: "ny", iv: "iv2", authTag: "tag2", keyVersion: 2 },
    });
  });

  it("låter nycklar med nuvarande version vara", async () => {
    mocks.findUnique.mockResolvedValue({
      ciphertext: "encrypted",
      iv: "iv",
      authTag: "tag",
      keyVersion: 2,
    });
    mocks.decrypt.mockReturnValue("decrypted-key");

    await getGeminiClientForUser("user-1");

    expect(mocks.updateMany).not.toHaveBeenCalled();
  });

  it("ger ändå en klient när omkrypteringen misslyckas", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.findUnique.mockResolvedValue({
      ciphertext: "gammal",
      iv: "iv",
      authTag: "tag",
      keyVersion: 1,
    });
    mocks.decrypt.mockReturnValue("decrypted-key");
    mocks.needsReencryption.mockReturnValue(true);
    mocks.updateMany.mockRejectedValueOnce(new Error("databasen nere"));

    await expect(getGeminiClientForUser("user-1")).resolves.toBeDefined();
  });
});
