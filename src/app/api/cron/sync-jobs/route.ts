import { NextResponse } from "next/server";

import { getSyncer } from "@/integrations/shared/sync-registry";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const CRON_SECRET = process.env.CRON_SECRET;
  if (!CRON_SECRET) {
    return NextResponse.json(
      { error: "CRON_SECRET är inte konfigurerad." },
      { status: 500 },
    );
  }

  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json(
      { error: "Ogiltig autentisering." },
      { status: 401 },
    );
  }

  const profiles = await prisma.searchProfile.findMany({
    where: { active: true },
    select: {
      id: true,
      userId: true,
      name: true,
      sources: { select: { jobSource: { select: { slug: true } } } },
    },
  });

  const results: SyncResult[] = [];

  for (const profile of profiles) {
    const slugs = profile.sources.map(({ jobSource }) => jobSource.slug);
    const tasks = slugs
      .map((slug) => {
        const syncer = getSyncer(slug);
        if (!syncer) return null;
        return syncer(profile.userId, profile.id).then((r) => ({
          source: slug,
          ...r,
        }));
      })
      .filter((task) => task !== null);

    const settled = await Promise.allSettled(tasks);
    for (const result of settled) {
      if (result.status === "fulfilled") {
        results.push({
          profileId: profile.id,
          profileName: profile.name,
          source: result.value.source,
          fetched: result.value.fetched,
          saved: result.value.saved,
          error: null,
        });
      } else {
        results.push({
          profileId: profile.id,
          profileName: profile.name,
          source: "unknown",
          fetched: 0,
          saved: 0,
          error:
            result.reason instanceof Error
              ? result.reason.message
              : "Okänt fel",
        });
      }
    }
  }

  return NextResponse.json({
    synced: profiles.length,
    results,
  });
}

type SyncResult = {
  profileId: string;
  profileName: string;
  source: string;
  fetched: number;
  saved: number;
  error: string | null;
};
