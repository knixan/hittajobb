import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  matchesRegionLocation,
  parseVarbiDetails,
  parseVarbiRss,
  searchVarbiJobs,
  selectVarbiEmployers,
} from "@/integrations/varbi/client";

function rss(items: { id?: number; title: string }[]) {
  return `<?xml version="1.0"?><rss><channel><title>Nya lediga jobb</title>${items
    .map(
      ({ id, title }) =>
        `<item><title>${title}</title>${
          id ? `<link>https://x.varbi.com/en/what:job/jobID:${id}/</link>` : ""
        }<description>Vi söker dig.\n\nVälkommen!</description><pubDate>Fri, 04 Dec 2026 00:00:00 +0100</pubDate></item>`,
    )
    .join("")}</channel></rss>`;
}

function details({
  town = "G&ouml;teborg",
  county = "Västra Götalands län",
  ends = "2026-12-11",
}: { town?: string; county?: string; ends?: string } = {}) {
  return `<table class="quick-info"><tbody>
    <tr class="quick-info-type-of-employment"><th>Anställningsform</th><td>Tillsvidareanställning</td></tr>
    <tr class="quick-info-hours"><th>Omfattning</th><td>Heltid</td></tr>
    <tr class="quick-info-town"><th>Ort</th><td>${town}</td></tr>
    <tr class="quick-info-county"><th>Län</th><td>${county}</td></tr>
    <tr class="quick-info-contact-list"><th>Kontakt</th><td><ul><li>Anna Andersson, 070-1234567</li></ul></td></tr>
    <tr class="quick-info-ends"><th>Sista ansökningsdag</th><td> ${ends} </td></tr>
  </tbody></table>`;
}

describe("Varbis RSS-flöde", () => {
  it("läser jobb-id, titel, text och datum", () => {
    const [item] = parseVarbiRss(
      rss([{ id: 984775, title: "Sjuksköterska till Kirurgen" }]),
    );
    expect(item).toEqual({
      jobId: "984775",
      title: "Sjuksköterska till Kirurgen",
      description: "Vi söker dig.\n\nVälkommen!",
      publishedAt: "2026-12-03T23:00:00.000Z",
    });
  });

  it("hoppar över en post utan jobb-id", () => {
    const items = parseVarbiRss(
      rss([{ title: "Utan länk" }, { id: 1, title: "Lärare" }]),
    );
    expect(items.map((item) => item.jobId)).toEqual(["1"]);
  });

  it("säger ifrån när inga poster går att läsa", () => {
    expect(() => parseVarbiRss(rss([{ title: "Utan länk" }]))).toThrow(
      "oväntat annonsformat",
    );
  });

  it("ger en tom lista för ett tomt flöde", () => {
    expect(parseVarbiRss(rss([]))).toEqual([]);
  });
});

describe("Varbis annonssida", () => {
  it("läser ort, län, anställning och sista dag men inte kontakterna", () => {
    const result = parseVarbiDetails(details());
    expect(result).toEqual({
      town: "Göteborg",
      county: "Västra Götalands län",
      employmentType: "Tillsvidareanställning, Heltid",
      expiresAt: "2026-12-11",
    });
    expect(JSON.stringify(result)).not.toContain("070");
  });

  it("ger null för fält som saknas eller har fel format", () => {
    expect(parseVarbiDetails("<main></main>")).toEqual({
      town: null,
      county: null,
      employmentType: null,
      expiresAt: null,
    });
    expect(parseVarbiDetails(details({ ends: "snarast" })).expiresAt).toBe(
      null,
    );
  });
});

describe("val av kommuner och regioner efter ort", () => {
  const customers = (locations: string[]) =>
    selectVarbiEmployers(locations).map((employer) => employer.customer);

  it("en kommun i länet ger regionen men inte länets andra kommuner", () => {
    expect(customers(["Borås"])).toEqual(["vgregion"]);
  });

  it("en kommun med eget flöde ger både kommunen och regionen", () => {
    expect(customers(["Göteborg"])).toEqual(["goteborgsstad", "vgregion"]);
  });

  it("länets namn ger alla kommuner och regionen i länet", () => {
    expect(customers(["Västra Götaland"])).toEqual([
      "goteborgsstad",
      "trollhattan",
      "vgregion",
    ]);
  });

  it("Stockholm räknas som hela Stockholms län", () => {
    expect(customers(["Stockholm"])).toEqual([
      "stockholmsstad",
      "nacka",
      "botkyrka",
      "haninge",
      "solna",
      "sollentuna",
      "regionstockholm",
    ]);
  });

  it("en okänd ort ger ingen arbetsgivare", () => {
    expect(customers(["Oslo"])).toEqual([]);
  });

  it("ett regionjobb behålls bara när orten eller länet stämmer", () => {
    const skovde = { town: "Skövde", county: "Västra Götalands län" };
    const job = { ...skovde, employmentType: null, expiresAt: null };
    expect(matchesRegionLocation(job, ["Borås"])).toBe(false);
    expect(matchesRegionLocation(job, ["Skövde"])).toBe(true);
    expect(matchesRegionLocation(job, ["Västra Götaland"])).toBe(true);
  });
});

describe("hämtning från Varbi", () => {
  afterEach(() => vi.restoreAllMocks());

  function mockVarbi(
    pages: Record<string, string | number>,
  ): ReturnType<typeof vi.spyOn> {
    return vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      const page = Object.entries(pages).find(([key]) => url.includes(key));
      if (!page) return new Response("", { status: 404 });
      const [, body] = page;
      return typeof body === "number"
        ? new Response("", { status: body })
        : new Response(body);
    });
  }

  it("ger regionjobb i profilens ort med ort och län från annonssidan", async () => {
    mockVarbi({
      "vgregion.varbi.com/what:rssfeed": rss([
        { id: 1, title: "Sjuksköterska till akuten" },
        { id: 2, title: "Sjuksköterska till vårdcentral" },
        { id: 3, title: "Ekonom" },
      ]),
      "jobID:1/": details({ town: "Bor&aring;s" }),
      "jobID:2/": details({ town: "Skövde" }),
    });

    const { hits, complete } = await searchVarbiJobs({
      keywords: ["Sjuksköterska"],
      locations: ["Borås"],
    });

    expect(complete).toBe(true);
    expect(hits).toEqual([
      expect.objectContaining({
        id: "varbi:vgregion:1",
        url: "https://vgregion.varbi.com/se/what:job/jobID:1/",
        title: "Sjuksköterska till akuten",
        company: "Västra Götalandsregionen",
        location: "Borås, Västra Götalands län",
        expiresAt: "2026-12-11",
        employmentType: "Tillsvidareanställning, Heltid",
      }),
    ]);
  });

  it("sparar ett regionjobb utan ort och län med regionens län", async () => {
    mockVarbi({
      "vgregion.varbi.com/what:rssfeed": rss([
        { id: 1, title: "Sjuksköterska" },
      ]),
      "jobID:1/": "<main>Annons utan faktaruta</main>",
    });

    const { hits } = await searchVarbiJobs({
      keywords: ["Sjuksköterska"],
      locations: ["Borås"],
    });

    expect(hits).toEqual([
      expect.objectContaining({
        id: "varbi:vgregion:1",
        location: "Västra Götalands län",
      }),
    ]);
  });

  it("hämtar inte annonssidor för jobb som inte matchar nyckelorden", async () => {
    const fetchSpy = mockVarbi({
      "vgregion.varbi.com/what:rssfeed": rss([{ id: 3, title: "Ekonom" }]),
    });

    await searchVarbiJobs({
      keywords: ["Sjuksköterska"],
      locations: ["Borås"],
    });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("räknas som ofullständig när en annonssida inte svarar", async () => {
    mockVarbi({
      "vgregion.varbi.com/what:rssfeed": rss([
        { id: 1, title: "Sjuksköterska" },
      ]),
      "jobID:1/": 503,
    });

    const result = await searchVarbiJobs({
      keywords: ["Sjuksköterska"],
      locations: ["Borås"],
    });

    expect(result).toEqual({ hits: [], complete: false });
  });

  it("räknas som ofullständig när en av flera arbetsgivare är nere", async () => {
    mockVarbi({
      "goteborgsstad.varbi.com/what:rssfeed": 503,
      "vgregion.varbi.com/what:rssfeed": rss([]),
    });

    const result = await searchVarbiJobs({
      keywords: ["Lärare"],
      locations: ["Göteborg"],
    });

    expect(result).toEqual({ hits: [], complete: false });
  });

  it("säger ifrån när ingen arbetsgivare svarar", async () => {
    mockVarbi({});

    await expect(
      searchVarbiJobs({ keywords: ["Lärare"], locations: ["Göteborg"] }),
    ).rejects.toThrow("Ingen kommun eller region på Varbi kunde hämtas.");
  });

  it("hämtar ingenting när orten inte pekar på någon arbetsgivare", async () => {
    const fetchSpy = mockVarbi({});

    const result = await searchVarbiJobs({
      keywords: ["Lärare"],
      locations: ["Oslo"],
    });

    expect(result).toEqual({ hits: [], complete: true });
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
