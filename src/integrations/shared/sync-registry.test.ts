import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findFirst: vi.fn(),
  updateMany: vi.fn(),
  platsbanken: vi.fn(),
  itjobb: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    searchProfile: {
      findFirst: mocks.findFirst,
      updateMany: mocks.updateMany,
    },
  },
}));
vi.mock("@/integrations/platsbanken/sync", () => ({
  syncPlatsbankenForProfile: mocks.platsbanken,
}));
vi.mock("@/integrations/itjobb/sync", () => ({
  syncItjobbForProfile: mocks.itjobb,
}));
vi.mock("@/integrations/teamtailor/sync", () => ({
  syncTeamtailorForProfile: vi.fn(),
}));
vi.mock("@/integrations/kommun/sync", () => ({
  syncMunicipalitiesForProfile: vi.fn(),
}));
vi.mock("@/integrations/careergrain/sync", () => ({
  syncCareergrainForProfile: vi.fn(),
}));

import {
  describeSyncError,
  syncProfileSources,
} from "@/integrations/shared/sync-registry";

describe("syncProfileSources loggar källor som fallerar", () => {
  let consoleError: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.clearAllMocks();
    consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.findFirst.mockResolvedValue({
      sources: [
        { jobSource: { slug: "platsbanken" } },
        { jobSource: { slug: "itjobb" } },
      ],
    });
    mocks.platsbanken.mockResolvedValue({
      fetched: 1,
      saved: 1,
      new: 1,
      hidden: 0,
      excluded: 0,
    });
    mocks.itjobb.mockRejectedValue(
      new Error("ITjobb.se returnerade ett oväntat annonsformat."),
    );
  });

  afterEach(() => {
    consoleError.mockRestore();
  });

  it("skriver källan och felet till serverloggen", async () => {
    const result = await syncProfileSources("anvandare-1", "profil-1");

    expect(result?.sources.map((source) => source.ok)).toEqual([true, false]);
    expect(consoleError).toHaveBeenCalledWith(
      "Jobbkällan itjobb misslyckades: ITjobb.se returnerade ett oväntat annonsformat.",
    );
    expect(consoleError).toHaveBeenCalledTimes(1);
  });
});

describe("describeSyncError", () => {
  it("visar våra egna felmeddelanden", () => {
    expect(describeSyncError(new Error("Kunde inte nå källan."))).toBe(
      "Kunde inte nå källan.",
    );
  });

  it("visar bara typen för andra fel, som kan innehålla data", () => {
    const prismaError = new Error("Invalid `prisma.job.upsert()` …");
    prismaError.name = "PrismaClientKnownRequestError";
    expect(describeSyncError(prismaError)).toBe(
      "PrismaClientKnownRequestError",
    );
    expect(describeSyncError(new TypeError("fetch failed"))).toBe("TypeError");
    expect(describeSyncError("okänt")).toBe("okänt fel");
  });
});
