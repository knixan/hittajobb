import { NextResponse } from "next/server";

import { syncItjobbForProfile } from "@/integrations/itjobb/sync";
import { syncMunicipalitiesForProfile } from "@/integrations/kommun/sync";
import { syncPlatsbankenForProfile } from "@/integrations/platsbanken/sync";
import { syncTeamtailorForProfile } from "@/integrations/teamtailor/sync";
import { syncVakanserForProfile } from "@/integrations/vakanser/sync";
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
    const syncers = [];

    if (slugs.includes("platsbanken")) {
      syncers.push(
        syncPlatsbankenForProfile(profile.userId, profile.id).then((r) => ({
          source: "platsbanken",
          ...r,
        })),
      );
    }
    if (slugs.includes("itjobb")) {
      syncers.push(
        syncItjobbForProfile(profile.userId, profile.id).then((r) => ({
          source: "itjobb",
          ...r,
        })),
      );
    }
    if (slugs.includes("teamtailor")) {
      syncers.push(
        syncTeamtailorForProfile(profile.userId, profile.id).then((r) => ({
          source: "teamtailor",
          ...r,
        })),
      );
    }
    if (slugs.includes("kommun")) {
      syncers.push(
        syncMunicipalitiesForProfile(profile.userId, profile.id).then((r) => ({
          source: "kommun",
          ...r,
        })),
      );
    }
    if (slugs.includes("vakanser")) {
      syncers.push(
        syncVakanserForProfile(profile.userId, profile.id).then((r) => ({
          source: "vakanser",
          ...r,
        })),
      );
    }

    const settled = await Promise.allSettled(syncers);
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
