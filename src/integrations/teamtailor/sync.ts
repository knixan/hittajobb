import "server-only";

import {
  searchTeamtailorSite,
  TEAMTAILOR_SITES,
} from "@/integrations/teamtailor/client";
import { getJobSource } from "@/lib/job-sources";
import {
  syncScrapedSourceForProfile,
  type ScrapedJobHit,
} from "@/integrations/shared/scraped-sync";

const { slug, name, baseUrl, kind } = getJobSource("teamtailor");
const SOURCE = { slug, name, baseUrl, kind };

export function syncTeamtailorForProfile(userId: string, profileId: string) {
  return syncScrapedSourceForProfile({
    userId,
    profileId,
    source: SOURCE,
    fetchHits: async (profile) => {
      const results = await Promise.allSettled(
        TEAMTAILOR_SITES.map((site) =>
          searchTeamtailorSite(site, {
            keywords: [...profile.roles, ...profile.keywords],
            locations: profile.locations,
          }),
        ),
      );
      // Annars visas en nedlagd källa som en lyckad hämtning utan jobb.
      if (results.every((result) => result.status === "rejected")) {
        throw new Error("Inget av Teamtailor-bolagen kunde hämtas.");
      }

      const hits = new Map<string, ScrapedJobHit>();
      for (const result of results) {
        if (result.status === "fulfilled") {
          for (const hit of result.value.hits) {
            hits.set(hit.id, {
              id: hit.id,
              url: hit.url,
              title: hit.title,
              company: hit.company,
              location: hit.location,
              description: hit.description,
              publishedAt: hit.publishedAt,
              expiresAt: hit.expiresAt,
              employmentType: hit.employmentType,
              workplaceType: hit.workplaceType,
            });
          }
        }
      }
      return [...hits.values()];
    },
  });
}
