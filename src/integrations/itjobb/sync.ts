import "server-only";

import {
  fetchItjobbDetails,
  searchItjobb,
  type ItjobbHit,
} from "@/integrations/itjobb/client";
import { mapWithConcurrency } from "@/integrations/shared/concurrency";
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

/** Annonser vars detaljsida läses per synk. Resten får listningens uppgifter. */
const MAX_DETAIL_FETCHES = 40;

export type ItjobbSyncResult = {
  fetched: number;
  saved: number;
};

/**
 * ITjobb.se visar bara de senaste annonserna per kategori och ort (laddar
 * fler med klientkod), så listan är aldrig komplett. Därför tas inga olästa
 * jobb bort bara för att de saknas i en synk. Utgångna jobb rensas ändå via
 * sista ansökningsdagen.
 */
export function syncItjobbForProfile(
  userId: string,
  profileId: string,
): Promise<ItjobbSyncResult> {
  return syncScrapedSourceForProfile({
    userId,
    profileId,
    source: ITJOBB_SOURCE,
    fetchHits: async (profile) => {
      const locations =
        profile.locations.length > 0 ? profile.locations : [undefined];
      const results = await mapWithConcurrency(locations, 2, (location) =>
        searchItjobb({
          keywords: [...profile.roles, ...profile.keywords],
          location,
        }),
      );

      const hitsById = new Map<string, ItjobbHit>();
      for (const result of results) {
        for (const hit of result.hits) hitsById.set(hit.id, hit);
      }
      const hits = [...hitsById.values()];
      const detailed = await mapWithConcurrency(
        hits.slice(0, MAX_DETAIL_FETCHES),
        4,
        fetchItjobbDetails,
      );

      return [...detailed, ...hits.slice(MAX_DETAIL_FETCHES)].map(
        (hit): ScrapedJobHit => ({ ...hit, raw: hit }),
      );
    },
    reason: "Hämtad från ITjobb.se via profilens kategori och plats.",
  });
}
