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
      if (url.includes("show_more")) return new Response("", { status: 200 });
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
