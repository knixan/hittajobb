import "server-only";

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { z } from "zod";

const encryptionEnvSchema = z.object({
  GEMINI_ENCRYPTION_KEY: z.string().min(1),
  GEMINI_ENCRYPTION_KEY_VERSION: z.coerce.number().int().positive().default(1),
  GEMINI_PREVIOUS_ENCRYPTION_KEY: z.string().min(1).optional(),
  GEMINI_PREVIOUS_ENCRYPTION_KEY_VERSION: z.coerce
    .number()
    .int()
    .positive()
    .optional(),
});

export type EncryptedSecret = {
  ciphertext: string;
  iv: string;
  authTag: string;
  keyVersion: number;
};

function parseKey(value: string, name: string) {
  const key = Buffer.from(value, "base64");

  if (key.length !== 32) {
    throw new Error(`${name} måste vara en base64-kodad 32-byte-nyckel.`);
  }

  return key;
}

function getEncryptionConfig() {
  const env = encryptionEnvSchema.safeParse(process.env);

  if (!env.success) {
    throw new Error(
      "Gemini-kryptering saknar serverkonfiguration. Lägg till GEMINI_ENCRYPTION_KEY.",
    );
  }

  return {
    current: {
      key: parseKey(env.data.GEMINI_ENCRYPTION_KEY, "GEMINI_ENCRYPTION_KEY"),
      version: env.data.GEMINI_ENCRYPTION_KEY_VERSION,
    },
    previous:
      env.data.GEMINI_PREVIOUS_ENCRYPTION_KEY &&
      env.data.GEMINI_PREVIOUS_ENCRYPTION_KEY_VERSION
        ? {
            key: parseKey(
              env.data.GEMINI_PREVIOUS_ENCRYPTION_KEY,
              "GEMINI_PREVIOUS_ENCRYPTION_KEY",
            ),
            version: env.data.GEMINI_PREVIOUS_ENCRYPTION_KEY_VERSION,
          }
        : null,
  };
}

export function encryptSecret(
  secret: string,
  ownerId: string,
): EncryptedSecret {
  const { current } = getEncryptionConfig();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", current.key, iv);
  cipher.setAAD(Buffer.from(ownerId, "utf8"));

  const ciphertext = Buffer.concat([
    cipher.update(secret, "utf8"),
    cipher.final(),
  ]);

  return {
    ciphertext: ciphertext.toString("base64"),
    iv: iv.toString("base64"),
    authTag: cipher.getAuthTag().toString("base64"),
    keyVersion: current.version,
  };
}

export function decryptSecret(
  encrypted: EncryptedSecret,
  ownerId: string,
): string {
  const config = getEncryptionConfig();
  const keyConfig = [config.current, config.previous].find(
    (candidate) => candidate?.version === encrypted.keyVersion,
  );

  if (!keyConfig) {
    throw new Error(
      "Krypteringsnyckeln för denna credential är inte tillgänglig.",
    );
  }

  const decipher = createDecipheriv(
    "aes-256-gcm",
    keyConfig.key,
    Buffer.from(encrypted.iv, "base64"),
  );
  decipher.setAAD(Buffer.from(ownerId, "utf8"));
  decipher.setAuthTag(Buffer.from(encrypted.authTag, "base64"));

  return Buffer.concat([
    decipher.update(Buffer.from(encrypted.ciphertext, "base64")),
    decipher.final(),
  ]).toString("utf8");
}
