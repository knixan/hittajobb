import "server-only";

import { randomUUID } from "node:crypto";

import { prisma } from "@/lib/prisma";

/** Ett fönster i sekunder och högsta antal anrop i fönstret. */
export type UserRateLimitRule = { window: number; max: number };

export type UserRateLimitResult =
  { status: "ok" } | { status: "limited"; retryInMinutes: number };

/**
 * Längsta tillåtna fönster. Räknarna ligger i better-auths tabell rateLimit,
 * och better-auth raderar rader äldre än sitt längsta fönster (en timme, för
 * registrering och återställningsmejl i auth-rate-limit.ts). Ett längre fönster
 * här skulle nollställas för tidigt.
 */
export const MAX_USER_RATE_LIMIT_WINDOW_SECONDS = 60 * 60;

/** Prefix som skiljer våra nycklar från better-auths (IP-adress + sökväg). */
const KEY_PREFIX = "anvandare:";

/**
 * Räknar ett anrop för användaren och svarar om det får göras. Gäller server
 * actions, som better-auths spärr inte når: den körs bara för HTTP-anrop.
 *
 * Fast fönster: lastRequest är fönstrets start. Räkning och uppdatering sker i
 * en enda sats, så samtidiga anrop kan inte smita förbi gränsen. Alla anrop
 * räknas, även lyckade, som i better-auths regler.
 */
export async function consumeUserRateLimit(
  name: string,
  userId: string,
  rule: UserRateLimitRule,
  now = Date.now(),
): Promise<UserRateLimitResult> {
  if (rule.window > MAX_USER_RATE_LIMIT_WINDOW_SECONDS) {
    throw new Error("Spärrens fönster får vara högst en timme.");
  }

  const key = `${KEY_PREFIX}${name}:${userId}`;
  const windowStart = BigInt(now - rule.window * 1000);
  const nowMs = BigInt(now);

  const rows = await prisma.$queryRaw<
    Array<{ count: number; lastRequest: bigint }>
  >`
    INSERT INTO "rateLimit" ("id", "key", "count", "lastRequest")
    VALUES (${randomUUID()}, ${key}, 1, ${nowMs})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE
        WHEN "rateLimit"."lastRequest" <= ${windowStart} THEN 1
        ELSE "rateLimit"."count" + 1
      END,
      "lastRequest" = CASE
        WHEN "rateLimit"."lastRequest" <= ${windowStart} THEN ${nowMs}
        ELSE "rateLimit"."lastRequest"
      END
    RETURNING "count", "lastRequest"
  `;

  const row = rows[0];
  if (!row) throw new Error("Spärren kunde inte läsas.");

  return rateLimitDecision(
    { count: row.count, windowStartedAt: Number(row.lastRequest) },
    rule,
    now,
  );
}

/** Beslutet utifrån räknaren efter det här anropet. */
export function rateLimitDecision(
  counter: { count: number; windowStartedAt: number },
  rule: UserRateLimitRule,
  now: number,
): UserRateLimitResult {
  if (counter.count <= rule.max) return { status: "ok" };

  const waitMs = counter.windowStartedAt + rule.window * 1000 - now;
  return {
    status: "limited",
    retryInMinutes: Math.max(1, Math.ceil(waitMs / 60_000)),
  };
}
