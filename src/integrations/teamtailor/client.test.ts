import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  searchTeamtailorSite,
  TEAMTAILOR_SITES,
  matchesProfile,
} from "@/integrations/teamtailor/client";

describe("Teamtailor client", () => {
  afterEach(() => vi.restoreAllMocks());

  it("filters listing cards and parses JobPosting JSON-LD", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = input.toString();
      if (url.includes("page=")) return new Response("", { status: 200 });
      if (url.endsWith("/jobs")) {
        return new Response(
          '<a href="/jobs/123-react-developer"><h3>React Developer</h3><span>Stockholm</span></a>',
          { status: 200 },
        );
      }
      return new Response(
        `<script type="application/ld+json">${JSON.stringify({
          "@type": "JobPosting",
          title: "React Developer",
          description: "<p>Bygg appar med React.</p>",
          datePosted: "2026-12-01",
          employmentType: "FULL_TIME",
          hiringOrganization: { name: "Exempel AB" },
          jobLocation: {
            address: {
              addressLocality: "Stockholm",
              addressRegion: "Stockholm",
            },
          },
        })}</script>`,
        { status: 200 },
      );
    });

    const result = await searchTeamtailorSite(TEAMTAILOR_SITES[0], {
      keywords: ["React"],
      locations: ["Stockholm"],
    });

    expect(result.hits).toEqual([
      expect.objectContaining({
        title: "React Developer",
        company: "Exempel AB",
        location: "Stockholm",
        description: "Bygg appar med React.",
      }),
    ]);
  });

  it("does not fetch detail pages for non-matching cards", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(
        async () =>
          new Response('<a href="/jobs/123-sales">Sales Manager · Malmö</a>'),
      );

    const result = await searchTeamtailorSite(TEAMTAILOR_SITES[1], {
      keywords: ["React"],
      locations: ["Stockholm"],
    });

    expect(result.hits).toEqual([]);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});

describe("Teamtailor följer bara länkar till bolagets egen sajt", () => {
  afterEach(() => vi.restoreAllMocks());

  function mockListing(listHtml: string) {
    return vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = new URL(input.toString());
      if (url.pathname === "/jobs" && !url.searchParams.has("page")) {
        return new Response(listHtml, { status: 200 });
      }
      if (url.pathname === "/jobs") return new Response("", { status: 200 });
      return new Response(
        `<script type="application/ld+json">${JSON.stringify({
          "@type": "JobPosting",
          title: "React Developer",
        })}</script>`,
        { status: 200 },
      );
    });
  }

  const fetchedHosts = (fetchSpy: ReturnType<typeof mockListing>) =>
    fetchSpy.mock.calls.map(([input]) => new URL(String(input)).hostname);

  it("hämtar inte en annons som ligger på en annan domän", async () => {
    const fetchSpy = mockListing(
      '<a href="https://falsk.example/jobs/9-react-developer">React Developer · Stockholm</a>',
    );

    const { hits } = await searchTeamtailorSite(TEAMTAILOR_SITES[0], {
      keywords: ["React"],
      locations: ["Stockholm"],
    });

    expect(hits).toEqual([]);
    expect(fetchedHosts(fetchSpy)).not.toContain("falsk.example");
  });

  it("hämtar annonser från Skills systersajt", async () => {
    const skill = TEAMTAILOR_SITES.find((site) => site.slug === "skill")!;
    const fetchSpy = mockListing(
      '<a href="https://jobb.skillexecutive.se/jobs/7-react-developer">React Developer · Stockholm</a>',
    );

    const { hits } = await searchTeamtailorSite(skill, {
      keywords: ["React"],
      locations: ["Stockholm"],
    });

    expect(hits).toHaveLength(1);
    expect(fetchedHosts(fetchSpy)).toContain("jobb.skillexecutive.se");
  });
});

describe("Teamtailor-bläddring", () => {
  afterEach(() => vi.restoreAllMocks());

  /** Listsidor efter nummer. En sida utöver listan är tom, som hos Teamtailor. */
  function mockPages(pages: string[]) {
    const listRequests: number[] = [];
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = new URL(input.toString());
      if (url.pathname === "/jobs") {
        const page = Number(url.searchParams.get("page") ?? "1");
        listRequests.push(page);
        return new Response(pages[page - 1] ?? "", { status: 200 });
      }
      return new Response(
        `<script type="application/ld+json">${JSON.stringify({
          "@type": "JobPosting",
          title: "Lagerarbetare",
        })}</script>`,
        { status: 200 },
      );
    });
    return listRequests;
  }

  const job = (id: number, text: string) =>
    `<a href="/jobs/${id}-jobb">${text}</a>`;

  it("bläddrar vidare förbi en sida utan matchande jobb", async () => {
    mockPages([
      job(1, "Lagerarbetare · Malmö"),
      job(2, "Ekonomiassistent · Malmö"),
      job(3, "Lagerarbetare · Malmö"),
    ]);

    const { hits } = await searchTeamtailorSite(TEAMTAILOR_SITES[0], {
      keywords: ["Lagerarbetare"],
      locations: ["Malmö"],
    });

    expect(hits.map((hit) => hit.url)).toEqual([
      expect.stringContaining("/jobs/1-jobb"),
      expect.stringContaining("/jobs/3-jobb"),
    ]);
  });

  it("når jobb längre bak än sida fem, som hos Uniflex och Vardaga", async () => {
    const pages = Array.from({ length: 10 }, (_, index) =>
      job(index + 1, "Ekonomiassistent · Malmö"),
    );
    pages[9] = job(10, "Lagerarbetare · Malmö");
    mockPages(pages);

    const { hits } = await searchTeamtailorSite(TEAMTAILOR_SITES[0], {
      keywords: ["Lagerarbetare"],
      locations: ["Malmö"],
    });

    expect(hits).toHaveLength(1);
  });

  it("läser orten under länken, där Vardaga och Skill visar den", async () => {
    const card = (id: number, title: string, location: string) =>
      `<li><div><a href="https://vardaga.teamtailor.com/jobs/${id}-jobb"><span></span> ${title} </a>` +
      `<div class="text-md mt-4"><span>Omsorgspersonal</span> <span>&middot;</span> <span>${location}</span></div></div></li>`;
    mockPages([
      card(1, "Undersköterska till Vardaga i Hägersten", "Stockholms län") +
        card(2, "Undersköterska till Villa Tule", "Skåne län"),
    ]);
    const vardaga = TEAMTAILOR_SITES.find((site) => site.slug === "vardaga")!;

    const { hits } = await searchTeamtailorSite(vardaga, {
      keywords: ["Undersköterska"],
      locations: ["Stockholm"],
    });

    expect(hits.map((hit) => hit.url)).toEqual([
      expect.stringContaining("/jobs/1-jobb"),
    ]);
  });

  it("tar inte med nästa korts ort", async () => {
    const card = (id: number, location: string) =>
      `<li><a href="/jobs/${id}-jobb">Undersköterska</a><div>${location}</div></li>`;
    mockPages([card(1, "Uppsala") + card(2, "Stockholm")]);

    const { hits } = await searchTeamtailorSite(TEAMTAILOR_SITES[0], {
      keywords: ["Undersköterska"],
      locations: ["Stockholm"],
    });

    expect(hits.map((hit) => hit.url)).toEqual([
      expect.stringContaining("/jobs/2-jobb"),
    ]);
  });

  it("läser orten i slutet av en lång länk, som hos Nexer och Prevas", async () => {
    const longTitle = "Mycket lång rubrik ".repeat(120);
    mockPages([
      `<a href="/jobs/1-jobb" title="${longTitle}">${longTitle} · Västerås</a>`,
    ]);

    const { hits } = await searchTeamtailorSite(TEAMTAILOR_SITES[0], {
      keywords: ["rubrik"],
      locations: ["Västerås"],
    });

    expect(hits).toHaveLength(1);
  });

  it("räknar inte sidfoten till sista kortet", async () => {
    mockPages([
      `<a href="/jobs/1-jobb">Undersköterska</a>${"<p>.</p>".repeat(300)}<footer>Stockholm</footer>`,
    ]);

    const { hits } = await searchTeamtailorSite(TEAMTAILOR_SITES[0], {
      keywords: ["Undersköterska"],
      locations: ["Stockholm"],
    });

    expect(hits).toEqual([]);
  });

  it("slutar vid första tomma sidan", async () => {
    const listRequests = mockPages([job(1, "Lagerarbetare · Malmö")]);

    await searchTeamtailorSite(TEAMTAILOR_SITES[0], {
      keywords: ["Lagerarbetare"],
      locations: ["Malmö"],
    });

    expect(listRequests).toEqual([1, 2]);
  });
});

describe("Teamtailor-matchning på kortet", () => {
  it("hittar en engelsk titel för en svensk roll", () => {
    expect(
      matchesProfile("frontend developer stockholm", {
        keywords: ["Frontendutvecklare"],
        locations: ["Stockholm"],
      }),
    ).toBe(true);
  });

  it("kräver fortfarande att orten stämmer", () => {
    expect(
      matchesProfile("frontend developer göteborg", {
        keywords: ["Frontendutvecklare"],
        locations: ["Stockholm"],
      }),
    ).toBe(false);
  });
});

describe("Teamtailor-bolagens namn", () => {
  afterEach(() => vi.restoreAllMocks());

  function mockPosting(hiringOrganizationName: string) {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = input.toString();
      if (url.includes("page=")) return new Response("", { status: 200 });
      if (url.endsWith("/jobs")) {
        return new Response(
          '<a href="/jobs/1-supportspecialist"><h3>Supportspecialist</h3></a>',
          { status: 200 },
        );
      }
      return new Response(
        `<script type="application/ld+json">${JSON.stringify({
          "@type": "JobPosting",
          title: "Supportspecialist",
          hiringOrganization: { name: hiringOrganizationName },
        })}</script>`,
        { status: 200 },
      );
    });
  }

  it("tar bort mellanslag runt bolagsnamnet", async () => {
    mockPosting("Amendo ");
    const { hits } = await searchTeamtailorSite(TEAMTAILOR_SITES[0], {
      keywords: ["support"],
      locations: [],
    });
    expect(hits[0]?.company).toBe("Amendo");
  });

  it("använder sidans namn när bolagsnamnet bara är mellanslag", async () => {
    mockPosting("   ");
    const { hits } = await searchTeamtailorSite(TEAMTAILOR_SITES[0], {
      keywords: ["support"],
      locations: [],
    });
    expect(hits[0]?.company).toBe(TEAMTAILOR_SITES[0].name);
  });
});

describe("Teamtailor-bolagen", () => {
  it("har unika slugs och värdnamn, eftersom jobbets id byggs av värdnamnet", () => {
    const slugs = TEAMTAILOR_SITES.map((site) => site.slug);
    const hosts = TEAMTAILOR_SITES.map(
      (site) => new URL(site.baseUrl).hostname,
    );
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(new Set(hosts).size).toBe(hosts.length);
  });

  it("har bara https-adresser utan sökväg, så /jobs kan läggas på", () => {
    for (const site of TEAMTAILOR_SITES) {
      const url = new URL(site.baseUrl);
      expect(url.protocol).toBe("https:");
      expect(url.pathname).toBe("/");
    }
  });
});
