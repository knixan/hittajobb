import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  profileFindFirst: vi.fn(),
  sourceUpsert: vi.fn(),
  matchDeleteMany: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    searchProfile: { findFirst: mocks.profileFindFirst },
    jobSource: { upsert: mocks.sourceUpsert },
    jobMatch: {
      deleteMany: mocks.matchDeleteMany,
      findMany: vi.fn().mockResolvedValue([]),
    },
  },
}));

import { syncTeamtailorForProfile } from "@/integrations/teamtailor/sync";

describe("Teamtailor-synken", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.profileFindFirst.mockResolvedValue({
      id: "profile-1",
      roles: ["Frontendutvecklare"],
      keywords: ["React"],
      locations: [],
      workplaceTypes: [],
      excludedTerms: [],
      maxExperienceYears: null,
      sources: [{ jobSource: { slug: "teamtailor" } }],
    });
    mocks.sourceUpsert.mockResolvedValue({ id: "source-1" });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("misslyckas när inget bolag svarar, i stället för att visa noll jobb", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("nere"));

    await expect(
      syncTeamtailorForProfile("user-1", "profile-1"),
    ).rejects.toThrow("Teamtailor");
  });

  it("lyckas när bara några bolag är nere", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) =>
      new URL(String(input)).hostname === "jobb.ants.se"
        ? new Response("<main></main>")
        : Promise.reject(new Error("nere")),
    );

    await expect(
      syncTeamtailorForProfile("user-1", "profile-1"),
    ).resolves.toEqual({
      fetched: 0,
      saved: 0,
      new: 0,
      hidden: 0,
      excluded: 0,
    });
  });
});
