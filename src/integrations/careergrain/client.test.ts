import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { searchCareergrainBrand } from "@/integrations/careergrain/client";

const apiJob = {
  id: "jobb-123",
  brand: "Sogeti",
  title: "Systemutvecklare",
  location: "Linköping",
  description: "<p>Arbeta hybrid med React.</p>",
  description_stripped: "Arbeta hybrid med React.",
  contract_type: "Permanent",
  apply_job_url: "https://careers.sogeti.com/job/123",
  indexed_at: "2026-12-01T10:00:00.000Z",
};

describe("CareerGrain-klient", () => {
  afterEach(() => vi.restoreAllMocks());

  it("hämtar, validerar och mappar annonser", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({
        data: [apiJob],
        total: 1,
      }),
    );

    const result = await searchCareergrainBrand("Sogeti", {
      keywords: ["Systemutvecklare", "React"],
      locations: ["Linköping"],
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        href: expect.stringContaining(
          "brand=Sogeti&country_code=se-en&search=Systemutvecklare+React",
        ),
      }),
      expect.any(Object),
    );
    expect(result.hits).toEqual([
      expect.objectContaining({
        id: "sogeti:jobb-123",
        company: "Sogeti",
        description: "Arbeta hybrid med React.",
        employmentType: "Permanent",
        workplaceType: "HYBRID",
      }),
    ]);
  });

  it("filtrerar bort annonser på andra platser", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({ data: [apiJob], total: 1 }),
    );

    const result = await searchCareergrainBrand("Sogeti", {
      keywords: ["React"],
      locations: ["Stockholm"],
    });

    expect(result.hits).toEqual([]);
  });

  it("hämtar alla sidor och deduplicerar på annons-id", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(Response.json({ data: [apiJob], total: 51 }))
      .mockResolvedValueOnce(Response.json({ data: [apiJob], total: 51 }));

    const result = await searchCareergrainBrand("Sogeti", {
      keywords: ["React"],
      locations: ["Linköping"],
    });

    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(result.hits).toHaveLength(1);
  });

  it("avvisar ett oväntat API-svar", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({ data: [{ id: "saknar-fält" }], total: 1 }),
    );

    await expect(
      searchCareergrainBrand("Sogeti", {
        keywords: ["React"],
        locations: ["Linköping"],
      }),
    ).rejects.toThrow("oväntat annonsformat");
  });

  it("avvisar ett felsvar från API:t", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("", { status: 503 }),
    );

    await expect(
      searchCareergrainBrand("Sogeti", {
        keywords: ["React"],
        locations: ["Linköping"],
      }),
    ).rejects.toThrow("CareerGrain svarade med status 503");
  });
});
