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
      "kalmar",
      "lulea",
      "region-sormland",
      "region-jonkoping",
      "region-kronoberg",
      "region-gavleborg",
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

    it("följer bara länkar till kända rekryteringssystem och kommunens egen sajt", async () => {
      const fetchSpy = vi
        .spyOn(globalThis, "fetch")
        .mockImplementation(async (input) =>
          new URL(String(input)).hostname === "extra.orebro.se"
            ? new Response(
                [
                  '<iframe src="https://web103.reachmee.com/ext/I003/1035/main"></iframe>',
                  '<iframe src="https://reachmee.com.falsk.example/main"></iframe>',
                  '<a href="https://falsk.example/lediga-jobb---nya-rekryteringsverktyget">Fler jobb</a>',
                ].join(""),
              )
            : new Response("<main></main>"),
        );

      await searchMunicipalJobs({
        keywords: ["Undersköterska"],
        locations: ["Örebro"],
      });

      const hosts = fetchSpy.mock.calls.map(
        ([url]) => new URL(String(url)).hostname,
      );
      expect(hosts).toContain("web103.reachmee.com");
      expect(hosts).not.toContain("reachmee.com.falsk.example");
      expect(hosts).not.toContain("falsk.example");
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

  it("räknar bara adresser som följer sajtens annonsmönster som jobb", () => {
    const site = MUNICIPAL_SITES.find((s) => s.slug === "region-gavleborg")!;
    const html = `<main>
      <a href="/jobb-och-utbildning/lediga-jobb/1461915/">Audionom till hörselvården</a>
      <a href="/jobb-och-utbildning/lediga-jobb/sommarjobb/">Sommarjobb i regionen</a>
      <a href="/jobb-och-utbildning/lediga-jobb/fragor-och-svar">Frågor och svar om jobb</a>
    </main>`;

    const hits = parseMunicipalListings(html, site);

    expect(hits.map((hit) => hit.title)).toEqual([
      "Audionom till hörselvården",
    ]);
    expect(hits[0]).toMatchObject({
      company: "Region Gävleborg",
      location: "Gävleborgs län",
    });
  });

  it("läser Visma-annonser som ligger som JSON i sidan (Sitevision)", () => {
    const site = MUNICIPAL_SITES.find((s) => s.slug === "lulea")!;
    const html = `<a href="/arbete--karriar/lediga-jobb/tips-vid-ansokan.html">Tips vid ansökan</a>
      <script>AppRegistry.registerInitialState('x',{"assignments":[{"id":1461200,"url":"https://recruit.visma.com/spa/sv/public/apply?guidAssignment=E88A0C14-E95C-407F-AEFE-4B3773883F78&description=True","applicationEndDate":"2026-12-13","title":"Kock till \\"Boskataskolans\\" kök","employmentType":"Heltid"}]});</script>`;

    const hits = parseMunicipalListings(html, site);

    expect(hits).toEqual([
      expect.objectContaining({
        title: 'Kock till "Boskataskolans" kök',
        url: "https://recruit.visma.com/spa/sv/public/apply?guidAssignment=E88A0C14-E95C-407F-AEFE-4B3773883F78&description=True",
        company: "Luleå kommun",
        expiresAt: "2026-12-13T23:59:59+01:00",
      }),
    ]);
  });

  describe("regioner", () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it("hämtar regionen för en ort i länet", async () => {
      const fetchSpy = vi
        .spyOn(globalThis, "fetch")
        .mockImplementation(async () => new Response("<main></main>"));

      await searchMunicipalJobs({
        keywords: ["Sjuksköterska"],
        locations: ["Nyköping"],
      });

      const hosts = fetchSpy.mock.calls.map(
        ([url]) => new URL(String(url)).hostname,
      );
      expect(hosts).toEqual(["regionsormland.se"]);
    });

    it("hämtar inte regionen för en ort i ett annat län", async () => {
      const fetchSpy = vi
        .spyOn(globalThis, "fetch")
        .mockImplementation(async () => new Response("<main></main>"));

      await searchMunicipalJobs({
        keywords: ["Sjuksköterska"],
        locations: ["Kalmar"],
      });

      const hosts = fetchSpy.mock.calls.map(
        ([url]) => new URL(String(url)).hostname,
      );
      expect(hosts).toContain("kalmar.se");
      expect(hosts).not.toContain("regionsormland.se");
      expect(hosts).not.toContain("www.regiongavleborg.se");
    });
  });
});
