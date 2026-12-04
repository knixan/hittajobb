import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  search: vi.fn(),
  syncScraped: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/integrations/careergrain/client", () => ({
  CAREERGRAIN_BRANDS: ["Sogeti", "Capgemini"],
  searchCareergrainBrand: mocks.search,
}));
vi.mock("@/integrations/shared/scraped-sync", () => ({
  syncScrapedSourceForProfile: mocks.syncScraped,
}));

import { syncCareergrainForProfile } from "@/integrations/careergrain/sync";

const hit = {
  id: "sogeti:jobb-123",
  url: "https://careers.sogeti.com/job/123",
  title: "Systemutvecklare",
  company: "Sogeti",
  location: "Linköping",
  description: "React",
  employmentType: "Permanent",
  workplaceType: "UNKNOWN" as const,
  publishedAt: null,
  raw: {},
};

describe("CareerGrain-synk", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.syncScraped.mockImplementation(async (options) => {
      const hits = await options.fetchHits({
        roles: ["Systemutvecklare"],
        keywords: ["React"],
        locations: ["Linköping"],
      });
      return { fetched: hits.length, saved: hits.length };
    });
  });

  it("sparar träffar när en av källorna tillfälligt fallerar", async () => {
    mocks.search
      .mockRejectedValueOnce(new Error("Tillfälligt fel"))
      .mockResolvedValueOnce({ hits: [hit] });

    await expect(
      syncCareergrainForProfile("user-1", "profile-1"),
    ).resolves.toEqual({ fetched: 1, saved: 1 });
    expect(mocks.search).toHaveBeenNthCalledWith(2, "Capgemini", {
      keywords: ["Systemutvecklare", "React"],
      locations: ["Linköping"],
    });
  });

  it("rapporterar fel när båda källorna fallerar", async () => {
    mocks.search.mockRejectedValue(new Error("Tillfälligt fel"));

    await expect(
      syncCareergrainForProfile("user-1", "profile-1"),
    ).rejects.toThrow("CareerGrain-källorna kunde inte hämtas");
  });
});
