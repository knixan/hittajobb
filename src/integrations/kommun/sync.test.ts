import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  searchMunicipalJobs: vi.fn(),
  searchVarbiJobs: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/integrations/kommun/client", () => ({
  searchMunicipalJobs: mocks.searchMunicipalJobs,
}));
vi.mock("@/integrations/varbi/client", () => ({
  searchVarbiJobs: mocks.searchVarbiJobs,
}));

import { fetchPublicSectorHits } from "@/integrations/kommun/sync";

const options = { keywords: ["Lärare"], locations: ["Göteborg"] };
const hit = (id: string) => ({
  id,
  url: `https://example.se/${id}`,
  title: "Lärare",
  company: "Göteborgs stad",
  location: "Göteborg",
  description: null,
  publishedAt: null,
});

describe("kommuner och regioner i samma källa", () => {
  it("slår ihop kommunsidornas och Varbis jobb", async () => {
    mocks.searchMunicipalJobs.mockResolvedValue({
      hits: [hit("kommun")],
      complete: true,
    });
    mocks.searchVarbiJobs.mockResolvedValue({
      hits: [hit("varbi")],
      complete: true,
    });

    const result = await fetchPublicSectorHits(options);

    expect(result.hits.map(({ id }) => id)).toEqual(["kommun", "varbi"]);
    expect(result.complete).toBe(true);
  });

  it("är ofullständig när ena delen inte svarar, så inga jobb tas bort", async () => {
    mocks.searchMunicipalJobs.mockRejectedValue(new Error("nere"));
    mocks.searchVarbiJobs.mockResolvedValue({
      hits: [hit("varbi")],
      complete: true,
    });

    const result = await fetchPublicSectorHits(options);

    expect(result).toEqual({ hits: [hit("varbi")], complete: false });
  });

  it("säger ifrån när ingen del svarar", async () => {
    mocks.searchMunicipalJobs.mockRejectedValue(new Error("nere"));
    mocks.searchVarbiJobs.mockRejectedValue(new Error("nere"));

    await expect(fetchPublicSectorHits(options)).rejects.toThrow(
      "Varken kommunsidorna eller Varbi kunde hämtas.",
    );
  });
});
