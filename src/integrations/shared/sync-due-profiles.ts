import "server-only";

import { syncProfileSources } from "@/integrations/shared/sync-registry";
import { prisma } from "@/lib/prisma";

/** Högst så många profiler per körning. Resten tas vid nästa körning. */
export const SYNC_BATCH_SIZE = 50;

/**
 * Ingen ny profil påbörjas efter så här lång tid, så att pågående synkar
 * hinner bli klara inom funktionens maxDuration (300 s; en profil tar sällan
 * över en minut).
 */
export const SYNC_TIME_BUDGET_MS = 200_000;

export type DueProfileSyncResult = {
  profileId: string;
  profileName: string;
  /** Källans slug, eller null när hela profilen misslyckades. */
  source: string | null;
  saved: number;
  error: string | null;
};

export type DueProfilesSyncSummary = {
  /** Profiler som synkades i den här körningen. */
  synced: number;
  /** Profiler som inte hann med och tas vid nästa körning. */
  skipped: number;
  results: DueProfileSyncResult[];
};

/**
 * Synkar de aktiva profiler som väntat längst, över alla användare. Används av
 * cron-routen och av knappen på /admin. Anroparen ansvarar för behörigheten.
 */
export async function syncDueProfiles(): Promise<DueProfilesSyncSummary> {
  const startedAt = Date.now();
  // De profiler som väntat längst först, så att alla kommer i tur även när
  // en körning inte hinner med alla.
  const profiles = await prisma.searchProfile.findMany({
    where: { active: true },
    orderBy: [
      { lastSyncedAt: { sort: "asc", nulls: "first" } },
      { createdAt: "asc" },
    ],
    take: SYNC_BATCH_SIZE,
    select: { id: true, userId: true, name: true },
  });

  const results: DueProfileSyncResult[] = [];
  let synced = 0;

  for (const profile of profiles) {
    if (Date.now() - startedAt > SYNC_TIME_BUDGET_MS) break;
    synced += 1;

    const result = await syncProfileSources(profile.userId, profile.id).catch(
      () => null,
    );
    if (!result) {
      results.push({
        profileId: profile.id,
        profileName: profile.name,
        source: null,
        saved: 0,
        error: "Profilen kunde inte synkas.",
      });
      continue;
    }
    for (const source of result.sources) {
      results.push({
        profileId: profile.id,
        profileName: profile.name,
        source: source.slug,
        saved: source.ok ? source.saved : 0,
        error: source.ok ? null : source.error,
      });
    }
  }

  return { synced, skipped: profiles.length - synced, results };
}
