import "server-only";

import { GoogleGenAI } from "@google/genai";

import { prisma } from "@/lib/prisma";
import { decryptSecret, encryptSecret } from "@/lib/security/encryption";

export type GeminiCredentialStatus = {
  configured: boolean;
  lastFour: string | null;
  validatedAt: Date | null;
};

export async function validateGeminiApiKey(apiKey: string) {
  const client = new GoogleGenAI({ apiKey });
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
    throw new Error("Användaren saknar en Gemini API-nyckel.");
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

  return new GoogleGenAI({ apiKey });
}
