import "server-only";

import { prisma } from "@/lib/prisma";

/** Annonser som inte setts hos källan på så här många dagar räknas som borta. */
export const JOB_RETENTION_DAYS = 30;

/** AI-anrop sparas så här länge (rate limit och adminens statistik). */
export const AI_REQUEST_RETENTION_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

export type CleanupResult = {
  /** Borttagna matchningar vars annons gått ut eller inte setts på länge. */
  hiddenMatches: number;
  /** Annonser utan matchningar som inte setts på länge. */
  jobs: number;
  /** AI-anrop äldre än AI_REQUEST_RETENTION_DAYS. */
  aiRequests: number;
};

/**
 * Städar det som annars växer för evigt. Körs efter synken i cron.
 *
 * 1. Matchningar som användaren tagit bort (hiddenAt) sparas bara så att
 *    synken inte visar jobbet igen. När annonsen gått ut eller inte setts hos
 *    källan på JOB_RETENTION_DAYS dagar kommer den inte tillbaka, och då
 *    raderas markeringen.
 * 2. Annonser som ingen sökprofil längre har en matchning till och som inte
 *    setts på JOB_RETENTION_DAYS dagar raderas.
 * 3. AI-anrop äldre än AI_REQUEST_RETENTION_DAYS raderas.
 *
 * Rörs aldrig: matchningar med status Läst, Intressant, Sökt eller Inte
 * aktuellt som inte är borttagna. De är användarens historik, och deras
 * annonser sparas så länge matchningen finns.
 */
export async function cleanupOldData(now = new Date()): Promise<CleanupResult> {
  const jobCutoff = new Date(now.getTime() - JOB_RETENTION_DAYS * DAY_MS);
  const aiCutoff = new Date(now.getTime() - AI_REQUEST_RETENTION_DAYS * DAY_MS);

  const hiddenMatches = await prisma.jobMatch.deleteMany({
    where: {
      hiddenAt: { not: null },
      job: {
        OR: [{ expiresAt: { lt: now } }, { lastSeenAt: { lt: jobCutoff } }],
      },
    },
  });

  // Efter steg 1, så att annonser som bara hade borttagna matchningar också
  // försvinner i samma körning.
  const jobs = await prisma.job.deleteMany({
    where: { lastSeenAt: { lt: jobCutoff }, matches: { none: {} } },
  });

  const aiRequests = await prisma.aiRequest.deleteMany({
    where: { createdAt: { lt: aiCutoff } },
  });

  return {
    hiddenMatches: hiddenMatches.count,
    jobs: jobs.count,
    aiRequests: aiRequests.count,
  };
}
