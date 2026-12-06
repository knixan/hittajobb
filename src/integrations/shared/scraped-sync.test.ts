import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  profileFindFirst: vi.fn(),
  sourceUpsert: vi.fn(),
  jobUpsert: vi.fn(),
  matchUpsert: vi.fn(),
  matchUpdateMany: vi.fn(),
  matchDeleteMany: vi.fn(),
  matchFindMany: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    searchProfile: { findFirst: mocks.profileFindFirst },
    jobSource: { upsert: mocks.sourceUpsert },
    job: { upsert: mocks.jobUpsert },
    jobMatch: {
      upsert: mocks.matchUpsert,
      updateMany: mocks.matchUpdateMany,
      deleteMany: mocks.matchDeleteMany,
      findMany: mocks.matchFindMany,
    },
  },
}));

import { syncScrapedSourceForProfile } from "@/integrations/shared/scraped-sync";

describe("delad synk för jobbträffar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.profileFindFirst.mockResolvedValue({
      id: "profile-1",
      roles: ["Frontendutvecklare"],
      keywords: ["React"],
      locations: ["Örebro"],
      excludedTerms: [],
      maxExperienceYears: null,
      sources: [{ jobSource: { slug: "kommun" } }],
    });
    mocks.sourceUpsert.mockResolvedValue({ id: "source-1" });
    mocks.matchFindMany.mockResolvedValue([]);
  });

  it("removes only stale unread matches when reconciliation is enabled", async () => {
    await syncScrapedSourceForProfile({
      userId: "user-1",
      profileId: "profile-1",
      source: {
        slug: "kommun",
        name: "Kommunala jobbsidor",
        baseUrl: "https://example.com",
        kind: "SCRAPER",
      },
      fetchHits: vi.fn().mockResolvedValue([]),
      removeStaleUnreadMatches: true,
    });

    expect(mocks.matchDeleteMany).toHaveBeenCalledWith({
      where: {
        searchProfileId: "profile-1",
        progress: "UNREAD",
        hiddenAt: null,
        job: { sourceId: "source-1" },
      },
    });
  });

  it("preserves unread matches returned by the current sync", async () => {
    mocks.jobUpsert.mockResolvedValue({ id: "job-1" });

    await syncScrapedSourceForProfile({
      userId: "user-1",
      profileId: "profile-1",
      source: {
        slug: "kommun",
        name: "Kommunala jobbsidor",
        baseUrl: "https://example.com",
        kind: "SCRAPER",
      },
      fetchHits: vi.fn().mockResolvedValue([
        {
          id: "kommun:1",
          url: "https://example.com/jobb/1",
          title: "Frontendutvecklare",
          company: "Exempelkommun",
          location: "Örebro",
          description: null,
          publishedAt: null,
        },
      ]),
      removeStaleUnreadMatches: true,
    });

    expect(mocks.matchDeleteMany).toHaveBeenCalledWith({
      where: {
        searchProfileId: "profile-1",
        progress: "UNREAD",
        hiddenAt: null,
        job: { sourceId: "source-1" },
        jobId: { notIn: ["job-1"] },
      },
    });
  });

  it("tar inte bort olästa jobb när källan bara svarade delvis", async () => {
    await syncScrapedSourceForProfile({
      userId: "user-1",
      profileId: "profile-1",
      source: {
        slug: "kommun",
        name: "Kommunala jobbsidor",
        baseUrl: "https://example.com",
        kind: "SCRAPER",
      },
      fetchHits: vi.fn().mockResolvedValue({ hits: [], complete: false }),
      removeStaleUnreadMatches: true,
    });

    // Bara rensningen av utgångna annonser körs, inte den av saknade jobb.
    expect(mocks.matchDeleteMany).toHaveBeenCalledTimes(1);
    expect(mocks.matchDeleteMany).toHaveBeenCalledWith({
      where: expect.objectContaining({
        job: expect.objectContaining({ OR: expect.any(Array) }),
      }),
    });
  });

  it("ändrar aldrig användarens status eller dolda jobb", async () => {
    mocks.jobUpsert.mockResolvedValue({ id: "job-1" });

    await syncScrapedSourceForProfile({
      userId: "user-1",
      profileId: "profile-1",
      source: {
        slug: "kommun",
        name: "Kommunala jobbsidor",
        baseUrl: "https://example.com",
        kind: "SCRAPER",
      },
      fetchHits: vi.fn().mockResolvedValue([
        {
          id: "kommun:1",
          url: "https://example.com/jobb/1",
          title: "Frontendutvecklare",
          company: "Exempelkommun",
          location: "Örebro",
          description: null,
          publishedAt: null,
        },
      ]),
    });

    const upsert = mocks.matchUpsert.mock.calls[0]?.[0];
    expect(upsert.update).not.toHaveProperty("hiddenAt");
    expect(upsert.update).not.toHaveProperty("progress");
    expect(upsert.update).toMatchObject({ filterExcluded: false });
    // Nyckelordsskälen skrivs bara på matchningar som AI inte har rankat.
    expect(mocks.matchUpdateMany).toHaveBeenCalledWith({
      where: {
        searchProfileId: "profile-1",
        jobId: "job-1",
        relevanceScore: null,
      },
      data: { reasons: ["Matchande roller: Frontendutvecklare."] },
    });
  });

  it("markerar jobb som filtret utesluter utan att röra statusen", async () => {
    mocks.profileFindFirst.mockResolvedValue({
      id: "profile-1",
      roles: ["Frontendutvecklare"],
      keywords: [],
      locations: ["Örebro"],
      workplaceTypes: [],
      excludedTerms: ["chef"],
      maxExperienceYears: null,
      sources: [{ jobSource: { slug: "kommun" } }],
    });
    mocks.jobUpsert.mockResolvedValue({ id: "job-1" });

    await syncScrapedSourceForProfile({
      userId: "user-1",
      profileId: "profile-1",
      source: {
        slug: "kommun",
        name: "Kommunala jobbsidor",
        baseUrl: "https://example.com",
        kind: "SCRAPER",
      },
      fetchHits: vi.fn().mockResolvedValue([
        {
          id: "kommun:2",
          url: "https://example.com/jobb/2",
          title: "IT-chef",
          company: "Exempelkommun",
          location: "Örebro",
          description: null,
          publishedAt: null,
        },
      ]),
    });

    const upsert = mocks.matchUpsert.mock.calls[0]?.[0];
    expect(upsert.create).toMatchObject({ filterExcluded: true });
    expect(upsert.create).not.toHaveProperty("progress");
    expect(upsert.update).toMatchObject({
      filterExcluded: true,
      relevanceScore: null,
    });
    expect(upsert.update).not.toHaveProperty("progress");
    expect(mocks.matchUpdateMany).not.toHaveBeenCalled();
  });

  it("räknar nya, borttagna och uteslutna jobb", async () => {
    mocks.profileFindFirst.mockResolvedValue({
      id: "profile-1",
      roles: ["Frontendutvecklare"],
      keywords: [],
      locations: ["Örebro"],
      workplaceTypes: [],
      excludedTerms: ["chef"],
      maxExperienceYears: null,
      sources: [{ jobSource: { slug: "kommun" } }],
    });
    mocks.jobUpsert.mockResolvedValue({ id: "job-1" });
    mocks.matchFindMany.mockResolvedValue([
      // Borttagen av användaren: räknas som borttagen, även om den är en chef-tjänst.
      { hiddenAt: new Date(), job: { externalId: "kommun:borttagen" } },
      // Redan i listan: varken ny eller borttagen.
      { hiddenAt: null, job: { externalId: "kommun:sedd" } },
    ]);
    const hit = (id: string, title: string) => ({
      id,
      url: `https://example.com/jobb/${id}`,
      title,
      company: "Exempelkommun",
      location: "Örebro",
      description: null,
      publishedAt: null,
    });

    const result = await syncScrapedSourceForProfile({
      userId: "user-1",
      profileId: "profile-1",
      source: {
        slug: "kommun",
        name: "Kommunala jobbsidor",
        baseUrl: "https://example.com",
        kind: "SCRAPER",
      },
      fetchHits: vi
        .fn()
        .mockResolvedValue([
          hit("kommun:ny", "Frontendutvecklare"),
          hit("kommun:sedd", "Frontendutvecklare"),
          hit("kommun:borttagen", "IT-chef"),
          hit("kommun:chef", "Enhetschef"),
        ]),
    });

    expect(mocks.matchFindMany).toHaveBeenCalledWith({
      where: { searchProfileId: "profile-1", job: { sourceId: "source-1" } },
      select: { hiddenAt: true, job: { select: { externalId: true } } },
    });
    expect(result).toEqual({
      fetched: 4,
      saved: 4,
      new: 1,
      hidden: 1,
      excluded: 1,
    });
  });
});
