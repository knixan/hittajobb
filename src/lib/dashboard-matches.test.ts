import { describe, expect, it } from "vitest";

import {
  dashboardMatchesWhere,
  jobCardMatchSelect,
  newTabEmptyReason,
} from "@/lib/dashboard-matches";

const options = {
  userId: "user-1",
  searchProfileId: "profil-1",
  filters: { q: undefined, location: undefined },
  startOfToday: new Date("2026-12-06T00:00:00Z"),
};

describe("dashboardens urval", () => {
  it("visar bara jobb som inte är borttagna", () => {
    expect(dashboardMatchesWhere(options)).toMatchObject({
      searchProfileId: "profil-1",
      searchProfile: { userId: "user-1" },
      hiddenAt: null,
    });
  });

  it("väljer borttagna jobb för fliken Borttagna", () => {
    expect(dashboardMatchesWhere({ ...options, removed: true })).toMatchObject({
      searchProfileId: "profil-1",
      searchProfile: { userId: "user-1" },
      hiddenAt: { not: null },
    });
  });

  it("använder samma filter för borttagna jobb", () => {
    const where = dashboardMatchesWhere({
      ...options,
      removed: true,
      filters: { ...options.filters, source: "platsbanken" },
    });
    expect(where.job).toEqual({ source: { slug: "platsbanken" } });
  });
});

describe("varför fliken Nya är tom", () => {
  const syncedAt = new Date("2026-12-09T08:00:00Z");
  const noFilters = { q: undefined, location: undefined };

  it("säger att inga jobb hämtats när profilen aldrig hämtat", () => {
    expect(newTabEmptyReason({ lastSyncedAt: null, filters: noFilters })).toBe(
      "never-synced",
    );
  });

  it("säger att inga jobb hämtats även när filter är valda", () => {
    expect(
      newTabEmptyReason({
        lastSyncedAt: null,
        filters: { q: "React", location: "Stockholm" },
      }),
    ).toBe("never-synced");
  });

  it.each([
    { q: "React" },
    { location: "Stockholm" },
    { source: "platsbanken" },
    { workplace: "REMOTE" as const },
  ])("skyller på filtret när %o är valt", (filter) => {
    expect(
      newTabEmptyReason({
        lastSyncedAt: syncedAt,
        filters: { ...noFilters, ...filter },
      }),
    ).toBe("filtered");
  });

  it("säger att inget nytt finns när profilen hämtat och inga filter är valda", () => {
    expect(
      newTabEmptyReason({ lastSyncedAt: syncedAt, filters: noFilters }),
    ).toBe("empty");
  });
});

describe("fälten som jobblistan hämtar", () => {
  it("hämtar aldrig källans raw-JSON", () => {
    expect(Object.keys(jobCardMatchSelect.job.select)).not.toContain("raw");
    expect(jobCardMatchSelect.job.select.source).toEqual({
      select: { name: true },
    });
  });
});
