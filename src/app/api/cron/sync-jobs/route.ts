import { NextResponse } from "next/server";

import { syncProfileSources } from "@/integrations/shared/sync-registry";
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
    select: { id: true, userId: true, name: true },
  });

  const results: SyncResult[] = [];

  for (const profile of profiles) {
    const result = await syncProfileSources(profile.userId, profile.id).catch(
      () => null,
    );
    for (const source of result?.sources ?? []) {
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
    synced: profiles.length,
    results,
  });
}

type SyncResult = {
  profileId: string;
  profileName: string;
  source: string;
  saved: number;
  error: string | null;
};
