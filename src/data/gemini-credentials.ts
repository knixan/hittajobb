import "server-only";

import { GoogleGenAI } from "@google/genai";

import { prisma } from "@/lib/prisma";
import {
  decryptSecret,
  encryptSecret,
  needsReencryption,
} from "@/lib/security/encryption";
import {
  GEMINI_KEY_CHECK_TIMEOUT_MS,
  GEMINI_TIMEOUT_MS,
  GeminiKeyMissingError,
} from "@/services/ai/gemini-errors";

export type GeminiCredentialStatus = {
  configured: boolean;
  lastFour: string | null;
  validatedAt: Date | null;
};

export async function validateGeminiApiKey(apiKey: string) {
  const client = new GoogleGenAI({
    apiKey,
    httpOptions: { timeout: GEMINI_KEY_CHECK_TIMEOUT_MS },
  });
  const models = await client.models.list({
    config: { pageSize: 1 },
  });

  for await (const model of models) {
    void model;
    break;
  }
}

export async function getGeminiCredentialStatus(
  userId: string,
): Promise<GeminiCredentialStatus> {
  const credential = await prisma.geminiCredential.findUnique({
    where: { userId },
    select: {
      lastFour: true,
      validatedAt: true,
    },
  });

  return {
    configured: Boolean(credential),
    lastFour: credential?.lastFour ?? null,
    validatedAt: credential?.validatedAt ?? null,
  };
}

export async function saveGeminiCredential(userId: string, apiKey: string) {
  const encrypted = encryptSecret(apiKey, userId);

  await prisma.geminiCredential.upsert({
    where: { userId },
    create: {
      userId,
      ...encrypted,
      lastFour: apiKey.slice(-4),
      validatedAt: new Date(),
    },
    update: {
      ...encrypted,
      lastFour: apiKey.slice(-4),
      validatedAt: new Date(),
    },
  });
}

export async function deleteGeminiCredential(userId: string) {
  await prisma.geminiCredential.deleteMany({
    where: { userId },
  });
}

export async function getGeminiClientForUser(userId: string) {
  const credential = await prisma.geminiCredential.findUnique({
    where: { userId },
  });

  if (!credential) {
    throw new GeminiKeyMissingError();
  }

  const apiKey = decryptSecret(
    {
      ciphertext: credential.ciphertext,
      iv: credential.iv,
      authTag: credential.authTag,
      keyVersion: credential.keyVersion,
    },
    userId,
  );

  if (needsReencryption(credential.keyVersion)) {
    await reencryptCredential(userId, apiKey, credential.keyVersion);
  }

  // Utan tidsgräns väntar SDK:n i upp till tio minuter när modellen inte svarar.
  return new GoogleGenAI({
    apiKey,
    httpOptions: { timeout: GEMINI_TIMEOUT_MS },
  });
}

/**
 * Krypterar om en nyckel som lästes med föregående krypteringsnyckel, så att
 * GEMINI_PREVIOUS_ENCRYPTION_KEY till slut kan tas bort utan att någon nyckel
 * blir oläslig. Villkoret på keyVersion gör att två samtidiga anrop inte
 * skriver över varandra. Ett fel här ska inte stoppa AI-anropet.
 */
async function reencryptCredential(
  userId: string,
  apiKey: string,
  oldKeyVersion: number,
) {
  try {
    await prisma.geminiCredential.updateMany({
      where: { userId, keyVersion: oldKeyVersion },
      data: encryptSecret(apiKey, userId),
    });
  } catch (error) {
    console.error(
      "Gemini-nyckeln kunde inte krypteras om:",
      error instanceof Error ? error.name : "okänt fel",
    );
  }
}
