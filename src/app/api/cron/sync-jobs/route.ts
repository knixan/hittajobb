import { NextResponse } from "next/server";

import { syncProfileSources } from "@/integrations/shared/sync-registry";
import { getCronSecret } from "@/lib/env";
import { prisma } from "@/lib/prisma";

/** Vercels gräns för funktionen, i sekunder. */
export const maxDuration = 300;

/** Högst så många profiler per körning. Resten tas vid nästa körning. */
const CRON_BATCH_SIZE = 50;

/**
 * Ingen ny profil påbörjas efter så här lång tid, så att pågående synkar
 * hinner bli klara inom maxDuration (en profil tar sällan över en minut).
 */
const CRON_TIME_BUDGET_MS = 200_000;

export async function GET(request: Request) {
  const cronSecret = getCronSecret();
  if (!cronSecret) {
    return NextResponse.json(
      { error: "CRON_SECRET är inte konfigurerad." },
      { status: 500 },
    );
  }

  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json(
      { error: "Ogiltig autentisering." },
      { status: 401 },
    );
  }

  const startedAt = Date.now();
  // De profiler som väntat längst först, så att alla kommer i tur även när
  // en körning inte hinner med alla.
  const profiles = await prisma.searchProfile.findMany({
    where: { active: true },
    orderBy: [
      { lastSyncedAt: { sort: "asc", nulls: "first" } },
      { createdAt: "asc" },
    ],
    take: CRON_BATCH_SIZE,
    select: { id: true, userId: true, name: true },
  });

  const results: SyncResult[] = [];
  let synced = 0;

  for (const profile of profiles) {
    if (Date.now() - startedAt > CRON_TIME_BUDGET_MS) break;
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

  return NextResponse.json({
    synced,
    skipped: profiles.length - synced,
    results,
  });
}

type SyncResult = {
  profileId: string;
  profileName: string;
  /** Källans slug, eller null när hela profilen misslyckades. */
  source: string | null;
  saved: number;
  error: string | null;
};
