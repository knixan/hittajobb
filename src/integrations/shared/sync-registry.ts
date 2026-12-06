import "server-only";

import { syncCareergrainForProfile } from "@/integrations/careergrain/sync";
import { syncItjobbForProfile } from "@/integrations/itjobb/sync";
import { syncMunicipalitiesForProfile } from "@/integrations/kommun/sync";
import { syncPlatsbankenForProfile } from "@/integrations/platsbanken/sync";
import type { SourceSyncResult } from "@/integrations/shared/scraped-sync";
import { syncTeamtailorForProfile } from "@/integrations/teamtailor/sync";
import type { JobSourceSlug } from "@/lib/job-sources";
import { prisma } from "@/lib/prisma";

type SyncFunction = (
  userId: string,
  profileId: string,
) => Promise<SourceSyncResult>;

const syncers: Record<JobSourceSlug, SyncFunction> = {
  platsbanken: syncPlatsbankenForProfile,
  itjobb: syncItjobbForProfile,
  teamtailor: syncTeamtailorForProfile,
  kommun: syncMunicipalitiesForProfile,
  careergrain: syncCareergrainForProfile,
};

export function getSyncer(slug: string): SyncFunction | undefined {
  return syncers[slug as JobSourceSlug];
}

export type ProfileSyncResult = {
  sources: Array<
    | ({ slug: string; ok: true } & Omit<SourceSyncResult, "fetched">)
    | { slug: string; ok: false; error: string }
  >;
};

/**
 * Hämtar jobb från alla profilens källor. Kontrollerar ägarskap och sparar
 * lastSyncedAt om minst en källa lyckades. Returnerar null om profilen inte
 * finns eller inte tillhör användaren.
 */
export async function syncProfileSources(
  userId: string,
  profileId: string,
): Promise<ProfileSyncResult | null> {
  const profile = await prisma.searchProfile.findFirst({
    where: { id: profileId, userId },
    select: {
      sources: { select: { jobSource: { select: { slug: true } } } },
    },
  });
  if (!profile) return null;

  const tasks = profile.sources.flatMap(({ jobSource }) => {
    const syncer = getSyncer(jobSource.slug);
    return syncer
      ? [{ slug: jobSource.slug, promise: syncer(userId, profileId) }]
      : [];
  });

  const settled = await Promise.allSettled(tasks.map(({ promise }) => promise));
  const sources = settled.map((result, index) => {
    const slug = tasks[index]!.slug;
    return result.status === "fulfilled"
      ? {
          slug,
          ok: true as const,
          saved: result.value.saved,
          new: result.value.new,
          hidden: result.value.hidden,
          excluded: result.value.excluded,
        }
      : {
          slug,
          ok: false as const,
          error:
            result.reason instanceof Error
              ? result.reason.message
              : "Okänt fel",
        };
  });

  if (sources.some((source) => source.ok)) {
    await prisma.searchProfile.updateMany({
      where: { id: profileId, userId },
      data: { lastSyncedAt: new Date() },
    });
  }

  return { sources };
}
