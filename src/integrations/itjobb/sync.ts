import "server-only";

import { searchItjobb, type ItjobbHit } from "@/integrations/itjobb/client";
import {
  syncScrapedSourceForProfile,
  type ScrapedJobHit,
} from "@/integrations/shared/scraped-sync";

const ITJOBB_SOURCE = {
  slug: "itjobb",
  name: "ITjobb.se",
  baseUrl: "https://itjobb.se",
  kind: "SCRAPER" as const,
};

export type ItjobbSyncResult = {
  fetched: number;
  saved: number;
};

export function syncItjobbForProfile(
  userId: string,
  profileId: string,
): Promise<ItjobbSyncResult> {
  return syncScrapedSourceForProfile({
    userId,
    profileId,
    source: ITJOBB_SOURCE,
    fetchHits: async (profile) => {
      const hitsById = new Map<string, ItjobbHit>();
      const locations =
        profile.locations.length > 0 ? profile.locations : [undefined];

      for (const location of locations) {
        const result = await searchItjobb({
          keywords: [...profile.roles, ...profile.keywords],
          location,
        });
        for (const hit of result.hits) hitsById.set(hit.id, hit);
      }

      return [...hitsById.values()].map((hit): ScrapedJobHit => ({
        ...hit,
        raw: hit,
      }));
    },
    reason: "Hämtad från ITjobb.se via profilens kategori och plats.",
  });
}
