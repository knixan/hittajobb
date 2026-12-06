import "server-only";

import { searchMunicipalJobs } from "@/integrations/kommun/client";
import {
  syncScrapedSourceForProfile,
  type FetchedHits,
  type ScrapedJobHit,
} from "@/integrations/shared/scraped-sync";
import { searchVarbiJobs } from "@/integrations/varbi/client";
import { getJobSource } from "@/lib/job-sources";

const { slug, name, baseUrl, kind } = getJobSource("kommun");
const SOURCE = { slug, name, baseUrl, kind };

/**
 * Kommunernas egna jobbsidor och kommuner och regioner på Varbi, under samma
 * källa. Svarade inte allt (complete: false) tas inga olästa jobb bort.
 */
export async function fetchPublicSectorHits(options: {
  keywords: string[];
  locations: string[];
}): Promise<FetchedHits> {
  const settled = await Promise.allSettled([
    searchMunicipalJobs(options),
    searchVarbiJobs(options),
  ]);
  if (settled.every((result) => result.status === "rejected")) {
    throw new Error("Varken kommunsidorna eller Varbi kunde hämtas.");
  }
  return {
    hits: settled.flatMap((result): ScrapedJobHit[] =>
      result.status === "fulfilled" ? result.value.hits : [],
    ),
    complete: settled.every(
      (result) => result.status === "fulfilled" && result.value.complete,
    ),
  };
}

export function syncMunicipalitiesForProfile(
  userId: string,
  profileId: string,
) {
  return syncScrapedSourceForProfile({
    userId,
    profileId,
    source: SOURCE,
    fetchHits: (profile) =>
      fetchPublicSectorHits({
        keywords: [...profile.roles, ...profile.keywords],
        locations: profile.locations,
      }),
    removeStaleUnreadMatches: true,
  });
}
