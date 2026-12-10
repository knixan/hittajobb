import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findFirst: vi.fn(),
  sourceUpsert: vi.fn(),
  jobUpsert: vi.fn(),
  matchUpdateMany: vi.fn(),
  matchUpsert: vi.fn(),
  matchDeleteMany: vi.fn(),
  search: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/integrations/platsbanken/client", () => ({
  searchPlatsbanken: mocks.search,
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    searchProfile: { findFirst: mocks.findFirst },
    jobSource: { upsert: mocks.sourceUpsert },
    job: { upsert: mocks.jobUpsert },
    jobMatch: {
      updateMany: mocks.matchUpdateMany,
      upsert: mocks.matchUpsert,
      deleteMany: mocks.matchDeleteMany,
      findMany: vi.fn().mockResolvedValue([]),
    },
  },
}));

import {
  evaluateHit,
  extractHighestExperienceRequirement,
} from "@/integrations/shared/evaluation";
import {
  getSearchQueries,
  getSearchTerms,
  mapPlatsbankenHit,
  syncPlatsbankenForProfile,
} from "@/integrations/platsbanken/sync";

const hit = {
  id: "123",
  webpage_url: "https://arbetsformedlingen.se/platsbanken/annonser/123",
  headline: "Frontendutvecklare",
  employer: { name: "Exempel AB" },
  workplace_address: { city: "Stockholm" },
  description: { text: "Bygg bra saker." },
};

describe("Platsbanken sync", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.findFirst.mockResolvedValue({
      id: "profile-1",
      roles: [],
      keywords: ["React"],
      locations: ["Stockholm", "Remote"],
      workplaceTypes: [],
      excludedTerms: [],
      maxExperienceYears: null,
      sources: [{ jobSource: { slug: "platsbanken" } }],
    });
    mocks.sourceUpsert.mockResolvedValue({ id: "source-1" });
    mocks.jobUpsert.mockResolvedValue({ id: "job-1" });
    mocks.search.mockResolvedValue({ total: { value: 1 }, hits: [hit] });
  });

  it("verifies ownership and deduplicates the same ad across locations", async () => {
    mocks.findFirst.mockResolvedValueOnce({
      id: "profile-1",
      roles: [],
      keywords: ["React"],
      locations: ["Stockholm", "Uppsala"],
      workplaceTypes: [],
      excludedTerms: [],
      maxExperienceYears: null,
      sources: [{ jobSource: { slug: "platsbanken" } }],
    });

    const result = await syncPlatsbankenForProfile("user-1", "profile-1");

    expect(mocks.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "profile-1", userId: "user-1" } }),
    );
    expect(mocks.search).toHaveBeenCalledTimes(2);
    expect(mocks.jobUpsert).toHaveBeenCalledTimes(1);
    expect(mocks.matchUpsert).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      fetched: 1,
      saved: 1,
      new: 1,
      hidden: 0,
      excluded: 0,
    });
  });

  it("sparar träffarna från sökningarna som lyckades när en annan misslyckas", async () => {
    mocks.findFirst.mockResolvedValueOnce({
      id: "profile-1",
      roles: [],
      keywords: ["React"],
      locations: ["Stockholm", "Uppsala"],
      workplaceTypes: [],
      excludedTerms: [],
      maxExperienceYears: null,
      sources: [{ jobSource: { slug: "platsbanken" } }],
    });
    mocks.search
      .mockRejectedValueOnce(new Error("timeout"))
      .mockResolvedValueOnce({ total: { value: 1 }, hits: [hit] });

    const result = await syncPlatsbankenForProfile("user-1", "profile-1");

    expect(mocks.jobUpsert).toHaveBeenCalledTimes(1);
    expect(result.saved).toBe(1);
  });

  it("räknas som misslyckad när alla sökningar misslyckas", async () => {
    mocks.search.mockRejectedValue(new Error("timeout"));

    await expect(
      syncPlatsbankenForProfile("user-1", "profile-1"),
    ).rejects.toThrow("Platsbanken kunde inte nås.");
    expect(mocks.jobUpsert).not.toHaveBeenCalled();
  });

  it("söker inte på Remote som plats", async () => {
    await syncPlatsbankenForProfile("user-1", "profile-1");

    expect(mocks.search.mock.calls.map(([options]) => options)).toEqual([
      { keywords: ["React"], location: "Stockholm" },
    ]);
  });

  it("söker på rollerna, inte på nyckelorden", async () => {
    mocks.findFirst.mockResolvedValueOnce({
      id: "profile-1",
      roles: ["Sjuksköterska", "Undersköterska"],
      keywords: ["sjuksköterska", "vårdbiträde"],
      locations: ["Örebro"],
      workplaceTypes: [],
      excludedTerms: [],
      maxExperienceYears: null,
      sources: [{ jobSource: { slug: "platsbanken" } }],
    });

    await syncPlatsbankenForProfile("user-1", "profile-1");

    expect(mocks.search.mock.calls.map(([options]) => options)).toEqual([
      { keywords: ["Sjuksköterska"], location: "Örebro" },
      { keywords: ["Undersköterska"], location: "Örebro" },
    ]);
    expect(mocks.jobUpsert).toHaveBeenCalledTimes(1);
  });

  it("söker på nyckelorden bara när profilen saknar roller", () => {
    expect(
      getSearchQueries({ roles: [], keywords: ["React", "TypeScript"] }),
    ).toEqual(["React", "TypeScript"]);
    expect(
      getSearchQueries({ roles: ["Frontendutvecklare"], keywords: ["Git"] }),
    ).toEqual(["Frontendutvecklare"]);
  });

  it("ger högre poäng för fler matchande nyckelord", () => {
    const profile = {
      roles: ["Frontendutvecklare"],
      keywords: ["React", "TypeScript", "Git"],
      workplaceTypes: ["REMOTE", "HYBRID", "ONSITE"],
      excludedTerms: [],
      maxExperienceYears: null,
    };
    const few = evaluateHit(profile, {
      title: "Frontendutvecklare",
      description: "Vi använder React.",
    });
    const many = evaluateHit(profile, {
      title: "Frontendutvecklare",
      description: "React, TypeScript och Git varje dag.",
    });

    expect(many.keywordScore).toBeGreaterThan(few.keywordScore);
    expect(many.reasons).toContain(
      "Matchande nyckelord: React, TypeScript, Git.",
    );
  });

  it("sparar inga skäl när inget matchade", () => {
    const evaluation = evaluateHit(
      {
        roles: ["Frontendutvecklare"],
        keywords: ["React"],
        workplaceTypes: [],
        excludedTerms: [],
        maxExperienceYears: null,
      },
      { title: "Lagerarbetare", description: "Truckkort krävs." },
    );

    expect(evaluation.reasons).toEqual([]);
    expect(evaluation.keywordScore).toBe(0);
  });

  it("räknar en svensk roll mot en engelsk titel", () => {
    const evaluation = evaluateHit(
      {
        roles: ["Frontendutvecklare"],
        keywords: [],
        workplaceTypes: [],
        excludedTerms: [],
        maxExperienceYears: null,
      },
      { title: "Senior Frontend Developer", description: "Bygg webbappar." },
    );

    expect(evaluation.keywordScore).toBe(2);
    expect(evaluation.reasons).toContain(
      "Matchande roller: Frontendutvecklare.",
    );
  });

  it("exkluderar arbetsformer som profilen inte valt", () => {
    const evaluation = evaluateHit(
      {
        roles: [],
        keywords: [],
        workplaceTypes: ["ONSITE"],
        excludedTerms: [],
        maxExperienceYears: null,
      },
      mapPlatsbankenHit({
        ...hit,
        workplace_model: { label: "Distansarbete" },
      }),
    );

    expect(evaluation.excluded).toBe(true);
    expect(evaluation.reasons.join(" ")).toContain("distans");
  });

  it("rejects profiles not owned by the authenticated user", async () => {
    mocks.findFirst.mockResolvedValueOnce(null);

    await expect(
      syncPlatsbankenForProfile("user-2", "profile-1"),
    ).rejects.toThrow("Sökprofilen kunde inte hittas");
    expect(mocks.search).not.toHaveBeenCalled();
  });

  it("utesluter på ord i titeln och erfarenhetskrav i hela annonstexten", () => {
    const profile = {
      roles: ["Frontendutvecklare"],
      keywords: ["React"],
      workplaceTypes: ["REMOTE", "HYBRID", "ONSITE"],
      excludedTerms: ["chef"],
      maxExperienceYears: 5,
    };
    const termInBody = evaluateHit(
      profile,
      mapPlatsbankenHit({
        ...hit,
        description: { text: "Du rapporterar till din chef." },
      }),
    );
    const termInTitle = evaluateHit(
      profile,
      mapPlatsbankenHit({ ...hit, headline: "Utvecklingschef" }),
    );
    const tooSenior = evaluateHit(
      profile,
      mapPlatsbankenHit({
        ...hit,
        description: { text: "Kräver 7 års erfarenhet av React." },
      }),
    );

    expect(termInBody.excluded).toBe(false);
    expect(termInTitle.excluded).toBe(true);
    expect(termInTitle.reasons).toEqual([
      'Exkluderad: titeln innehåller "chef".',
    ]);
    expect(tooSenior.excluded).toBe(true);
    expect(tooSenior.reasons.join(" ")).toContain("7 års erfarenhet");
  });

  it("tar unika sökord, högst tio, och söker utan ord om profilen saknar dem", () => {
    expect(getSearchTerms([" React ", "react", ""])).toEqual(["React"]);
    expect(
      getSearchTerms(Array.from({ length: 12 }, (_, i) => `ord${i}`)),
    ).toHaveLength(10);
    expect(getSearchTerms([])).toEqual([undefined]);
  });

  it("extracts the highest experience requirement from the whole description", () => {
    expect(
      extractHighestExperienceRequirement(
        "Du har 3 års erfarenhet av React och minst 6 years of relevant experience overall.",
      ),
    ).toBe(6);
  });
});
