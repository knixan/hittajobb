import "server-only";

import { searchMunicipalJobs } from "@/integrations/kommun/client";
import { syncScrapedSourceForProfile } from "@/integrations/shared/scraped-sync";

const SOURCE = {
  slug: "kommun",
  name: "Kommunala jobbsidor",
  baseUrl: "https://malmo.se/ledigajobb",
  kind: "SCRAPER" as const,
};

export function syncMunicipalitiesForProfile(
  userId: string,
  profileId: string,
) {
  return syncScrapedSourceForProfile({
    userId,
    profileId,
    source: SOURCE,
    fetchHits: async (profile) =>
      (
        await searchMunicipalJobs({
          keywords: [...profile.roles, ...profile.keywords],
          locations: profile.locations,
        })
      ).hits,
    removeStaleUnreadMatches: true,
  });
}
