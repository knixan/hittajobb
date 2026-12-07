import { describe, expect, it } from "vitest";

import {
  dashboardMatchesWhere,
  jobCardMatchSelect,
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

describe("fälten som jobblistan hämtar", () => {
  it("hämtar aldrig källans raw-JSON", () => {
    expect(Object.keys(jobCardMatchSelect.job.select)).not.toContain("raw");
    expect(jobCardMatchSelect.job.select.source).toEqual({
      select: { name: true },
    });
  });
});
