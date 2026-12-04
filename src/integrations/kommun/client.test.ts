import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { parseMunicipalListings } from "@/integrations/kommun/client";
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
});
