import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findMany: vi.fn(),
  findFirst: vi.fn(),
  updateMany: vi.fn(),
  syncItjobb: vi.fn(),
  syncPlatsbanken: vi.fn(),
  syncTeamtailor: vi.fn(),
  syncMunicipalities: vi.fn(),
  syncCareergrain: vi.fn(),
  cleanup: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    searchProfile: {
      findMany: mocks.findMany,
      findFirst: mocks.findFirst,
      updateMany: mocks.updateMany,
    },
  },
}));
vi.mock("@/integrations/itjobb/sync", () => ({
  syncItjobbForProfile: mocks.syncItjobb,
}));
vi.mock("@/integrations/kommun/sync", () => ({
  syncMunicipalitiesForProfile: mocks.syncMunicipalities,
}));
vi.mock("@/integrations/platsbanken/sync", () => ({
  syncPlatsbankenForProfile: mocks.syncPlatsbanken,
}));
vi.mock("@/integrations/teamtailor/sync", () => ({
  syncTeamtailorForProfile: mocks.syncTeamtailor,
}));
vi.mock("@/integrations/careergrain/sync", () => ({
  syncCareergrainForProfile: mocks.syncCareergrain,
}));
vi.mock("@/data/cleanup", () => ({ cleanupOldData: mocks.cleanup }));
vi.mock("server-only", () => ({}));

import { GET } from "@/app/api/cron/sync-jobs/route";

describe("scheduled job sync", () => {
  beforeEach(() => {
    process.env.CRON_SECRET = "test-cron-secret";
    mocks.findMany.mockResolvedValue([]);
    mocks.cleanup.mockResolvedValue({
      hiddenMatches: 0,
      jobs: 0,
      aiRequests: 0,
    });
    vi.spyOn(console, "info").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.clearAllMocks();
    delete process.env.CRON_SECRET;
  });

  it("fails closed when the secret is missing", async () => {
    delete process.env.CRON_SECRET;
    const response = await GET(new Request("https://example.test/api/cron"));

    expect(response.status).toBe(500);
    expect(mocks.findMany).not.toHaveBeenCalled();
  });

  it("rejects an invalid bearer token", async () => {
    const response = await GET(
      new Request("https://example.test/api/cron", {
        headers: { authorization: "Bearer wrong" },
      }),
    );

    expect(response.status).toBe(401);
    expect(mocks.findMany).not.toHaveBeenCalled();
  });

  it.each([
    ["utan header", undefined],
    ["med rätt början men för lång", "Bearer test-cron-secret-och-mer"],
    ["utan Bearer", "test-cron-secret"],
  ])("nekar en token %s", async (_beskrivning, authorization) => {
    const response = await GET(
      new Request("https://example.test/api/cron", {
        headers: authorization ? { authorization } : {},
      }),
    );

    expect(response.status).toBe(401);
    expect(mocks.findMany).not.toHaveBeenCalled();
  });

  it("syncs the configured sources and skips removed ones", async () => {
    mocks.findMany.mockResolvedValue([
      { id: "profile-1", userId: "user-1", name: "Frontend" },
    ]);
    mocks.findFirst.mockResolvedValue({
      sources: [
        { jobSource: { slug: "platsbanken" } },
        { jobSource: { slug: "itjobb" } },
        { jobSource: { slug: "kommun" } },
        // Borttagen källa som kan finnas kvar på äldre profiler hoppas över.
        { jobSource: { slug: "vakanser" } },
        { jobSource: { slug: "careergrain" } },
      ],
    });
    mocks.syncPlatsbanken.mockResolvedValue({ fetched: 2, saved: 2 });
    mocks.syncItjobb.mockResolvedValue({ fetched: 3, saved: 3 });
    mocks.syncMunicipalities.mockResolvedValue({ fetched: 4, saved: 4 });
    mocks.syncCareergrain.mockResolvedValue({ fetched: 6, saved: 6 });

    const response = await GET(
      new Request("https://example.test/api/cron", {
        headers: { authorization: "Bearer test-cron-secret" },
      }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      synced: 1,
      results: [
        { profileId: "profile-1", source: "platsbanken" },
        { profileId: "profile-1", source: "itjobb" },
        { profileId: "profile-1", source: "kommun" },
        { profileId: "profile-1", source: "careergrain" },
      ],
    });
    expect(mocks.syncPlatsbanken).toHaveBeenCalledWith("user-1", "profile-1");
    expect(mocks.syncItjobb).toHaveBeenCalledWith("user-1", "profile-1");
    expect(mocks.syncMunicipalities).toHaveBeenCalledWith(
      "user-1",
      "profile-1",
    );
    expect(mocks.syncCareergrain).toHaveBeenCalledWith("user-1", "profile-1");
    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: { id: "profile-1", userId: "user-1" },
      data: { lastSyncedAt: expect.any(Date) },
    });
  });

  it("hämtar de profiler som väntat längst först, i en begränsad omgång", async () => {
    await GET(
      new Request("https://example.test/api/cron", {
        headers: { authorization: "Bearer test-cron-secret" },
      }),
    );

    expect(mocks.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { active: true },
        orderBy: [
          { lastSyncedAt: { sort: "asc", nulls: "first" } },
          { createdAt: "asc" },
        ],
        take: 50,
      }),
    );
  });

  it("rapporterar en profil som inte kunde synkas utan att stoppa de andra", async () => {
    mocks.findMany.mockResolvedValue([
      { id: "profile-1", userId: "user-1", name: "Trasig" },
      { id: "profile-2", userId: "user-2", name: "Frontend" },
    ]);
    mocks.findFirst
      .mockRejectedValueOnce(new Error("databasfel"))
      .mockResolvedValueOnce({
        sources: [{ jobSource: { slug: "platsbanken" } }],
      });
    mocks.syncPlatsbanken.mockResolvedValue({ fetched: 1, saved: 1 });

    const response = await GET(
      new Request("https://example.test/api/cron", {
        headers: { authorization: "Bearer test-cron-secret" },
      }),
    );
    const body = await response.json();

    expect(body.results).toEqual([
      {
        profileId: "profile-1",
        profileName: "Trasig",
        source: null,
        saved: 0,
        error: "Profilen kunde inte synkas.",
      },
      {
        profileId: "profile-2",
        profileName: "Frontend",
        source: "platsbanken",
        saved: 1,
        error: null,
      },
    ]);
    // Det interna felet läcker inte ut.
    expect(JSON.stringify(body)).not.toContain("databasfel");
  });

  it("påbörjar inga nya profiler när tidsbudgeten är slut", async () => {
    mocks.findMany.mockResolvedValue([
      { id: "profile-1", userId: "user-1", name: "Långsam" },
      { id: "profile-2", userId: "user-2", name: "Väntar" },
    ]);
    mocks.findFirst.mockResolvedValue({
      sources: [{ jobSource: { slug: "platsbanken" } }],
    });
    const now = vi.spyOn(Date, "now").mockReturnValue(0);
    mocks.syncPlatsbanken.mockImplementation(async () => {
      now.mockReturnValue(250_000);
      return { fetched: 1, saved: 1 };
    });

    const response = await GET(
      new Request("https://example.test/api/cron", {
        headers: { authorization: "Bearer test-cron-secret" },
      }),
    );

    await expect(response.json()).resolves.toMatchObject({
      synced: 1,
      skipped: 1,
    });
    expect(mocks.syncPlatsbanken).toHaveBeenCalledTimes(1);
  });

  it("vägrar en för kort hemlighet", async () => {
    process.env.CRON_SECRET = "kort";
    const response = await GET(
      new Request("https://example.test/api/cron", {
        headers: { authorization: "Bearer kort" },
      }),
    );

    expect(response.status).toBe(500);
  });

  it("städar gamla jobb och AI-anrop efter synken och visar hur mycket", async () => {
    mocks.cleanup.mockResolvedValue({
      hiddenMatches: 2,
      jobs: 5,
      aiRequests: 7,
    });

    const response = await GET(
      new Request("https://example.test/api/cron", {
        headers: { authorization: "Bearer test-cron-secret" },
      }),
    );

    await expect(response.json()).resolves.toMatchObject({
      cleanup: { hiddenMatches: 2, jobs: 5, aiRequests: 7 },
    });
    expect(console.info).toHaveBeenCalledWith(
      expect.stringContaining("5 annonser"),
    );
  });

  it("svarar ändå när städningen misslyckas", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.cleanup.mockRejectedValue(new Error("databasen nere"));

    const response = await GET(
      new Request("https://example.test/api/cron", {
        headers: { authorization: "Bearer test-cron-secret" },
      }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ cleanup: null });
  });

  it("städar inte när anropet nekas", async () => {
    await GET(new Request("https://example.test/api/cron"));

    expect(mocks.cleanup).not.toHaveBeenCalled();
  });
});
