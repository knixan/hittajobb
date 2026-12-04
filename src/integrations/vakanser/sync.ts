import "server-only";

import { syncScrapedSourceForProfile } from "@/integrations/shared/scraped-sync";
import { searchVakanser } from "@/integrations/vakanser/client";

const SOURCE = {
  slug: "vakanser",
  name: "Vakanser.se",
  baseUrl: "https://vakanser.se",
  kind: "SCRAPER" as const,
};

export function syncVakanserForProfile(userId: string, profileId: string) {
  return syncScrapedSourceForProfile({
    userId,
    profileId,
    source: SOURCE,
    fetchHits: async (profile) =>
      (await searchVakanser([...profile.roles, ...profile.keywords])).hits,
    reason: "Hämtad från Vakanser.se med profilens roller och nyckelord.",
  });
}
