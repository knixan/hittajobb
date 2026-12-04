import "server-only";

import { prisma } from "@/lib/prisma";

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_REQUESTS = 5;

export class AiRateLimitError extends Error {}

export async function registerRateLimitedRequest(
  userId: string,
  jobId?: string,
) {
  const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS);
  const recentRequests = await prisma.aiRequest.count({
    where: { userId, createdAt: { gte: windowStart } },
  });

  if (recentRequests >= RATE_LIMIT_REQUESTS) {
    throw new AiRateLimitError("För många AI-anrop. Försök igen om en minut.");
  }

  await prisma.aiRequest.create({ data: { userId, jobId } });
}
