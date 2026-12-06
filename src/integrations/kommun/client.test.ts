import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  filterMunicipalHitsByKeywords,
  parseMunicipalListings,
  searchMunicipalJobs,
} from "@/integrations/kommun/client";
import { MUNICIPAL_SITES } from "@/integrations/kommun/sites";

describe("municipal job client", () => {
  it("contains every requested municipality", () => {
    expect(MUNICIPAL_SITES.map((site) => site.slug)).toEqual([
      "malmo",
      "helsingborg",
      "lund",
      "mjolby",
      "linkoping",
      "norrkoping",
      "orebro",
      "hallsberg",
      "askersund",
      "kumla",
      "laxa",
      "uppsala",
      "landskrona",
    ]);
  });

  it("parses municipal job links and ignores navigation", () => {
    const site = MUNICIPAL_SITES[0];
    const html = `<main>
      <a href="/ledigajobb">Lediga jobb</a>
      <article>
        <time>2026-12-04</time>
        <a href="/Jobb/Lediga-jobb/Annons.html?id=22094&amp;project=20262662">
          Lärare i sociologi till Pauliskolan
        </a>
      </article>
    </main>`;

    expect(parseMunicipalListings(html, site)).toEqual([
      expect.objectContaining({
        title: "Lärare i sociologi till Pauliskolan",
        company: "Malmö stad",
        location: "Malmö",
        publishedAt: "2026-12-04",
        url: "https://malmo.se/Jobb/Lediga-jobb/Annons.html?id=22094&project=20262662",
      }),
    ]);
  });

  it("accepts jobs hosted by municipal recruitment providers", () => {
    const site = MUNICIPAL_SITES.find(({ slug }) => slug === "askersund")!;
    const html = `<a href="https://www.offentligajobb.se/Public/AssignmentView.aspx?RemoteId=123">
      Stödpedagog till Funktionsstöd
    </a>`;

    expect(parseMunicipalListings(html, site)).toEqual([
      expect.objectContaining({ title: "Stödpedagog till Funktionsstöd" }),
    ]);
  });

  it("ignores navigation, sharing and application links from recruitment providers", () => {
    const site = MUNICIPAL_SITES.find(({ slug }) => slug === "askersund")!;
    const html = `<nav>
      <a href="https://www.offentligajobb.se/arbetssokande/cv-guide">CV-Guide</a>
      <a href="https://facebook.com/share.php?u=jobb">Dela på Facebook</a>
      <a href="https://recruit.visma.com/spa/public/apply?guidAssignment=123">Gör ansökan</a>
      <a href="javascript:window.print()">Skriv ut</a>
    </nav>`;

    expect(parseMunicipalListings(html, site)).toEqual([]);
  });

  it("decodes hexadecimal HTML entities in job titles", () => {
    const site = MUNICIPAL_SITES.find(({ slug }) => slug === "askersund")!;
    const html = `<a href="https://www.offentligajobb.se/Public/AssignmentView.aspx?RemoteId=123">
      F&#xF6;rskoll&#xE4;rare
    </a>`;

    expect(parseMunicipalListings(html, site)[0]?.title).toBe("Förskollärare");
  });

  it("returns no municipal jobs when no profile keyword matches", () => {
    const hit = {
      id: "kommun:1",
      url: "https://example.com/jobb/1",
      title: "Sjuksköterska",
      company: "Exempelkommun",
      location: "Örebro",
      description: null,
      publishedAt: null,
      raw: {},
    };

    expect(filterMunicipalHitsByKeywords([hit], ["frontend", "React"])).toEqual(
      [],
    );
  });

  it("hittar pluralformen av en roll i titeln", () => {
    const hit = {
      id: "uppsala:1",
      url: "https://www.uppsala.se/jobb/lediga-jobb/1",
      title: "Undersköterskor till Vaksala norra hemtjänst",
      company: "Uppsala kommun",
      location: "Uppsala",
      description: null,
      publishedAt: null,
      raw: {},
    };

    expect(filterMunicipalHitsByKeywords([hit], ["Undersköterska"])).toEqual([
      hit,
    ]);
  });

  describe("val av kommuner efter ort", () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it("hämtar inga kommunjobb när orten inte finns i listan", async () => {
      const fetchSpy = vi.spyOn(globalThis, "fetch");

      const result = await searchMunicipalJobs({
        keywords: ["Undersköterska"],
        locations: ["Stockholm"],
      });

      expect(result.hits).toEqual([]);
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it("hämtar bara kommuner som matchar profilens ort", async () => {
      const fetchSpy = vi
        .spyOn(globalThis, "fetch")
        .mockImplementation(async () => new Response("<main></main>"));

      await searchMunicipalJobs({
        keywords: ["Undersköterska"],
        locations: ["Örebro"],
      });

      const hosts = fetchSpy.mock.calls.map(
        ([url]) => new URL(String(url)).hostname,
      );
      expect(hosts).toContain("extra.orebro.se");
      expect(hosts).not.toContain("malmo.se");
    });

    it("säger att listan är ofullständig när en kommunsida inte svarar", async () => {
      vi.spyOn(globalThis, "fetch").mockImplementation(async (input) =>
        new URL(String(input)).hostname === "malmo.se"
          ? new Response("", { status: 503 })
          : new Response("<main></main>"),
      );

      const result = await searchMunicipalJobs({
        keywords: ["Undersköterska"],
        locations: ["Skåne"],
      });

      expect(result.complete).toBe(false);
    });

    it("säger att listan är komplett när alla kommunsidor svarar", async () => {
      vi.spyOn(globalThis, "fetch").mockImplementation(
        async () => new Response("<main></main>"),
      );

      const result = await searchMunicipalJobs({
        keywords: ["Undersköterska"],
        locations: ["Skåne"],
      });

      expect(result.complete).toBe(true);
    });
  });
});
