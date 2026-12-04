import "server-only";

import {
  CAREERGRAIN_BRANDS,
  searchCareergrainBrand,
} from "@/integrations/careergrain/client";
import {
  syncScrapedSourceForProfile,
  type ScrapedJobHit,
} from "@/integrations/shared/scraped-sync";

const SOURCE = {
  slug: "careergrain",
  name: "Sogeti / Capgemini",
  baseUrl: "https://www.sogeti.se/karriar/lediga-jobb/",
  kind: "API" as const,
};

export function syncCareergrainForProfile(userId: string, profileId: string) {
  return syncScrapedSourceForProfile({
    userId,
    profileId,
    source: SOURCE,
    fetchHits: async (profile) => {
      const results = await Promise.allSettled(
        CAREERGRAIN_BRANDS.map((brand) =>
          searchCareergrainBrand(brand, {
            keywords: [...profile.roles, ...profile.keywords],
            locations: profile.locations,
          }),
        ),
      );
      const hits = new Map<string, ScrapedJobHit>();

      for (const result of results) {
        if (result.status !== "fulfilled") continue;
        for (const hit of result.value.hits) {
          hits.set(hit.id, hit);
        }
      }

      if (results.every((result) => result.status === "rejected")) {
        throw new Error("CareerGrain-källorna kunde inte hämtas.");
      }

      return [...hits.values()];
    },
    reason:
      "Matchade profilens roller, nyckelord och plats hos Sogeti eller Capgemini.",
  });
}
