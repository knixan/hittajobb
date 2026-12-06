import { describe, expect, it } from "vitest";

import {
  dashboardHref,
  MAX_SHOWN,
  PAGE_SIZE,
  parseDashboardFilters,
} from "@/lib/validation/dashboard-filters";

describe("dashboardens filter", () => {
  it("ger standardvärden för en tom URL", () => {
    expect(parseDashboardFilters({})).toEqual({
      profile: undefined,
      q: undefined,
      location: undefined,
      workplace: undefined,
      source: undefined,
      sort: "relevance",
      status: undefined,
      visa: PAGE_SIZE,
    });
  });

  it("läser giltiga värden och trimmar text", () => {
    expect(
      parseDashboardFilters({
        q: "  Klarna ",
        location: "Örebro",
        workplace: "REMOTE",
        source: "platsbanken",
        sort: "date",
        status: "applied",
        visa: "150",
      }),
    ).toMatchObject({
      q: "Klarna",
      location: "Örebro",
      workplace: "REMOTE",
      source: "platsbanken",
      sort: "date",
      status: "applied",
      visa: 150,
    });
  });

  it("ignorerar ogiltiga värden i stället för att ge fel", () => {
    expect(
      parseDashboardFilters({
        q: "x".repeat(200),
        workplace: "MOON",
        source: "<script>",
        sort: "pris",
        visa: "-5",
      }),
    ).toMatchObject({
      q: undefined,
      workplace: undefined,
      source: undefined,
      sort: "relevance",
      visa: PAGE_SIZE,
    });
  });

  it("begränsar antalet visade jobb och avrundar till hela sidor", () => {
    expect(parseDashboardFilters({ visa: "99999" }).visa).toBe(PAGE_SIZE);
    expect(parseDashboardFilters({ visa: String(MAX_SHOWN) }).visa).toBe(
      MAX_SHOWN,
    );
    expect(parseDashboardFilters({ visa: "70" }).visa).toBe(100);
  });

  it("tar första värdet när en parameter upprepas", () => {
    expect(parseDashboardFilters({ sort: ["date", "relevance"] }).sort).toBe(
      "date",
    );
  });

  it("bygger länkar utan tomma värden och standardvärden", () => {
    expect(
      dashboardHref({
        profile: "p1",
        q: "",
        sort: "relevance",
        visa: PAGE_SIZE,
        status: "new",
      }),
    ).toBe("/dashboard?profile=p1&status=new");
    expect(dashboardHref({})).toBe("/dashboard");
  });
});
