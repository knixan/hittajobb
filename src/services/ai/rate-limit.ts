import "server-only";

import { prisma } from "@/lib/prisma";

export const RATE_LIMIT_WINDOW_MS = 60_000;
export const RATE_LIMIT_REQUESTS = 5;

export class AiRateLimitError extends Error {}

/**
 * Registrerar ett AI-anrop och kastar AiRateLimitError om användaren redan
 * gjort för många anrop den senaste minuten.
 *
 * Raden skapas först och räknas sedan. Två samtidiga anrop ser då båda
 * varandras rader och kan inte smita förbi gränsen, vilket de kunde när vi
 * räknade före insert. I värsta fall nekas båda, aldrig släpps båda igenom.
 */
export async function registerRateLimitedRequest(userId: string) {
  // Bara vem och när. Vilket jobb anropet gällde sparas inte.
  const request = await prisma.aiRequest.create({
    data: { userId },
    select: { id: true },
  });

  const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS);
  const recentRequests = await prisma.aiRequest.count({
    where: { userId, createdAt: { gte: windowStart } },
  });

  if (recentRequests > RATE_LIMIT_REQUESTS) {
    // Ett nekat anrop ska inte räknas mot nästa minut.
    await prisma.aiRequest.deleteMany({ where: { id: request.id } });
    throw new AiRateLimitError("För många AI-anrop. Försök igen om en minut.");
  }
}
