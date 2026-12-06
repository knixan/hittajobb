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
    // Svarade inte alla kommunsidor (complete: false) tas inga olästa jobb bort.
    fetchHits: (profile) =>
      searchMunicipalJobs({
        keywords: [...profile.roles, ...profile.keywords],
        locations: profile.locations,
      }),
    removeStaleUnreadMatches: true,
  });
}
