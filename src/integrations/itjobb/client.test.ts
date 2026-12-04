import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { searchItjobb } from "@/integrations/itjobb/client";

const listingHtml = `<html><body>
  <a class="JobCardSummary_link__abc" href="/jobb/react-developer-123">
    <div>
      <h3 class="JobCardSummary_title__abc">React Developer</h3>
      <span class="JobCardSummary_meta_item__abc JobCardSummary_company__abc">TechCo AB</span>
      <span class="JobCardSummary_meta_item__abc"><svg></svg>Stockholms län, Stockholm</span>
      <p class="JobCardSummary_description__abc">Bygg moderna webbappar.</p>
    </div>
  </a>
</body></html>`;

describe("ITjobb client", () => {
  afterEach(() => vi.restoreAllMocks());

  it("uses the current category/location route and parses job cards", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(listingHtml, { status: 200 }));

    const result = await searchItjobb({
      keywords: ["React", "TypeScript"],
      location: "Stockholm",
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        href: "https://itjobb.se/lediga-jobb/webbutveckling/stockholm",
      }),
      expect.any(Object),
    );
    expect(result.hits).toEqual([
      expect.objectContaining({
        id: "react-developer-123",
        title: "React Developer",
        company: "TechCo AB",
        location: "Stockholms län, Stockholm",
        description: "Bygg moderna webbappar.",
      }),
    ]);
  });

  it("falls back to the full Data & IT category", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("<html></html>", { status: 200 }));

    await searchItjobb({ keywords: ["specialist"] });

    expect(fetchSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        href: "https://itjobb.se/lediga-jobb/data-it",
      }),
      expect.any(Object),
    );
  });

  it("ger inga IT-jobb till en profil utan IT-ord", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(listingHtml, { status: 200 }),
    );

    const result = await searchItjobb({
      keywords: ["sjuksköterska", "undersköterska", "vårdbiträde"],
      location: "Örebro",
    });

    expect(result.hits).toEqual([]);
  });

  it("behåller träffar som nämner profilens ord när ingen kategori passar", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(listingHtml, { status: 200 }),
    );

    const result = await searchItjobb({ keywords: ["Webbappar"] });

    expect(result.hits).toEqual([
      expect.objectContaining({ id: "react-developer-123" }),
    ]);
  });

  it("filtrerar inte träffar när en kategori passar", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(listingHtml, { status: 200 }),
    );

    const result = await searchItjobb({ keywords: ["Frontend"] });

    expect(result.hits).toHaveLength(1);
  });

  it("throws on non-200 response", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("", { status: 503 }),
    );

    await expect(searchItjobb({ keywords: ["test"] })).rejects.toThrow(
      "ITjobb.se svarade med status 503",
    );
  });

  it("behandlar en okänd platsrutt som noll träffar", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("", { status: 404 }),
    );

    await expect(
      searchItjobb({ keywords: ["React"], location: "Östergötland" }),
    ).resolves.toEqual({ hits: [] });
  });
});
