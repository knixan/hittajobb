import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  fetchItjobbDetails,
  locationSlugCandidates,
  searchItjobb,
  selectCategories,
} from "@/integrations/itjobb/client";

const listingHtml = `<html><body>
  <a class="JobCardSummary_link__abc" href="/jobb/react-developer-123">
    <div>
      <h3 class="JobCardSummary_title__abc">React Developer</h3>
      <span class="JobCardSummary_meta_item__abc JobCardSummary_company__abc">TechCo AB</span>
      <span class="JobCardSummary_meta_item__abc"><svg></svg>Stockholms län, Stockholm</span>
      <p class="JobCardSummary_description__abc">Bygg moderna webbappar.</p>
      <div class="JobCardSummary_date_right__abc"><span class="JobCardSummary_date_label__abc">Ansök senast 2026-12-22</span></div>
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
        expiresAt: "2026-12-22T23:59:59+01:00",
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

  it("hämtar alla kategorier som profilens roller leder till", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(
        async () => new Response(listingHtml, { status: 200 }),
      );

    const result = await searchItjobb({
      keywords: ["Backendutvecklare", "Frontendutvecklare"],
    });

    const urls = fetchSpy.mock.calls.map(([url]) => (url as URL).href);
    expect(urls).toEqual([
      "https://itjobb.se/lediga-jobb/webbutveckling",
      "https://itjobb.se/lediga-jobb/systemutveckling",
    ]);
    // Samma annons i två kategorier blir en träff.
    expect(result.hits).toHaveLength(1);
  });

  it("faller tillbaka på hela kategorin och filtrerar på orten när orten saknas", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("", { status: 404 }))
      .mockResolvedValueOnce(new Response("", { status: 404 }))
      .mockResolvedValueOnce(new Response(listingHtml, { status: 200 }));

    const result = await searchItjobb({
      keywords: ["React"],
      location: "Stockholm kommun",
    });

    expect(fetchSpy.mock.calls.map(([url]) => (url as URL).href)).toEqual([
      "https://itjobb.se/lediga-jobb/webbutveckling/stockholm-kommun",
      "https://itjobb.se/lediga-jobb/webbutveckling/stockholm",
      "https://itjobb.se/lediga-jobb/webbutveckling",
    ]);
    expect(result.hits).toHaveLength(1);
  });

  it("filtrerar bort annonser på andra orter i reservsökningen", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("", { status: 404 }))
      .mockResolvedValueOnce(new Response(listingHtml, { status: 200 }));

    const result = await searchItjobb({
      keywords: ["React"],
      location: "Kiruna",
    });

    expect(result.hits).toEqual([]);
  });
});

describe("ITjobb-ortfilter", () => {
  it("tar bort utvalda annonser från andra orter på ortsidan", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(listingHtml, { status: 200 }),
    );

    const result = await searchItjobb({
      keywords: ["React"],
      location: "Örebro",
    });

    expect(result.hits).toEqual([]);
  });
});

describe("ITjobb-kategorier", () => {
  it.each([
    [["Frontendutvecklare"], ["webbutveckling", "systemutveckling"]],
    [["React"], ["webbutveckling"]],
    [["Data Engineer"], ["data-analys"]],
    [["Databasadministratör"], []],
    [["IT-chef"], ["ledning"]],
    [["Team leader"], []],
    [["Testare"], ["test"]],
    [["Informationssäkerhet"], ["sakerhet"]],
    [["Lösningsarkitekt"], ["arkitektur"]],
  ])("%j ger %j", (keywords, expected) => {
    expect(selectCategories(keywords)).toEqual(expected);
  });

  it("tar högst fyra kategorier", () => {
    expect(
      selectCategories(["React", "DevOps", "Data Engineer", "Testare", "Java"]),
    ).toHaveLength(4);
  });
});

describe("ITjobb-orter", () => {
  it.each([
    ["Stockholms län", ["stockholms-lan"]],
    ["Örebro kommun", ["orebro-kommun", "orebro"]],
    ["Göteborgs stad", ["goteborgs-stad", "goteborgs", "goteborg"]],
    ["Västerås", ["vasteras"]],
  ])("%s ger %j", (location, expected) => {
    expect(locationSlugCandidates(location)).toEqual(expected);
  });
});

describe("ITjobb-annonsens detaljer", () => {
  const hit = {
    id: "systemutvecklare-1",
    url: "https://itjobb.se/jobb/systemutvecklare-1",
    title: "Systemutvecklare",
    company: "Agio",
    location: "Norrbottens län",
    description: "Kort utdrag.",
    publishedAt: null,
    expiresAt: null,
  };

  it("läser beskrivning och datum från JSON-LD", async () => {
    const posting = {
      "@context": "https://schema.org/",
      "@type": "JobPosting",
      title: "Systemutvecklare",
      description: "<p>Hela annonsen &amp; mer.</p>",
      datePosted: "2026-02-28T00:00:00.000Z",
      validThrough: "2026-12-10T22:59:59.999Z",
    };
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        `<script type="application/ld+json">{"@type":"Corporation","name":"ITJobb"}</script>
        <script id="jobPosting-jsonld" type="application/ld+json">${JSON.stringify(posting)}</script>`,
        { status: 200 },
      ),
    );

    await expect(fetchItjobbDetails(hit)).resolves.toEqual({
      ...hit,
      description: "Hela annonsen & mer.",
      publishedAt: "2026-02-28T00:00:00.000Z",
      expiresAt: "2026-12-10T22:59:59.999Z",
    });
  });

  it("behåller listningens uppgifter när annonsen inte går att läsa", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("timeout"));

    await expect(fetchItjobbDetails(hit)).resolves.toEqual(hit);
  });
});
