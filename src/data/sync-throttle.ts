import "server-only";

import {
  consumeUserRateLimit,
  type UserRateLimitResult,
} from "@/data/user-rate-limit";
import { prisma } from "@/lib/prisma";

/** Minsta tid mellan två hämtningar som användaren startar för samma profil. */
export const MANUAL_SYNC_INTERVAL_MS = 5 * 60 * 1000;

/**
 * Hämtningar som en användare får starta per timme, sammanlagt för alla
 * profiler. Spärren per profil räcker inte: en ny profil har ingen spärr, så
 * "skapa, hämta, radera" i en loop skulle annars hämta från källorna utan slut.
 */
export const USER_SYNC_LIMIT = { window: 60 * 60, max: 10 } as const;

/** Räknar en hämtning som användaren startar (knappen eller en ny profil). */
export function claimUserSync(userId: string): Promise<UserRateLimitResult> {
  return consumeUserRateLimit("hamta-jobb", userId, USER_SYNC_LIMIT);
}

/** Meddelandet när användaren har hämtat för många gånger den senaste timmen. */
export function userSyncLimitMessage(retryInMinutes: number) {
  return `Du har hämtat jobb många gånger den senaste timmen. Försök igen om ${retryInMinutes} ${retryInMinutes === 1 ? "minut" : "minuter"}.`;
}

export type ManualSyncClaim =
  | { status: "ok" }
  | { status: "too-soon"; retryInMinutes: number }
  | { status: "not-found" };

/**
 * Tar platsen för en manuell hämtning av profilen. Villkoret och skrivningen
 * sker i samma updateMany, så två samtidiga klick kan inte båda komma igenom:
 * bara det första ändrar raden. Platsen tas innan hämtningen startar, så en
 * hämtning som misslyckas spärrar också. Annars kunde ett fel köras i en loop.
 */
export async function claimManualSync(
  userId: string,
  profileId: string,
  now = new Date(),
): Promise<ManualSyncClaim> {
  const allowedBefore = new Date(now.getTime() - MANUAL_SYNC_INTERVAL_MS);
  const { count } = await prisma.searchProfile.updateMany({
    where: {
      id: profileId,
      userId,
      OR: [
        { lastSyncRequestedAt: null },
        { lastSyncRequestedAt: { lte: allowedBefore } },
      ],
    },
    data: { lastSyncRequestedAt: now },
  });
  if (count > 0) return { status: "ok" };

  const profile = await prisma.searchProfile.findFirst({
    where: { id: profileId, userId },
    select: { lastSyncRequestedAt: true },
  });
  if (!profile?.lastSyncRequestedAt) return { status: "not-found" };

  const waitMs =
    profile.lastSyncRequestedAt.getTime() +
    MANUAL_SYNC_INTERVAL_MS -
    now.getTime();
  return {
    status: "too-soon",
    retryInMinutes: Math.max(1, Math.ceil(waitMs / 60_000)),
  };
}
