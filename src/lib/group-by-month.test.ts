import { describe, expect, it } from "vitest";

import { groupByYearAndMonth } from "@/lib/group-by-month";

type Ansokan = { titel: string; datum: Date };

const ansokan = (titel: string, iso: string): Ansokan => ({
  titel,
  datum: new Date(iso),
});

const groupera = (items: Ansokan[]) =>
  groupByYearAndMonth(items, (item) => item.datum);

describe("groupByYearAndMonth", () => {
  it("grupperar på år och månad och behåller ordningen", () => {
    const result = groupera([
      ansokan("Frontendutvecklare", "2026-12-05T12:00:00Z"),
      ansokan("Backendutvecklare", "2026-12-01T12:00:00Z"),
      ansokan("Testare", "2026-11-20T12:00:00Z"),
      ansokan("Supporttekniker", "2025-12-30T12:00:00Z"),
    ]);

    expect(
      result.map((year) => ({
        year: year.year,
        count: year.count,
        months: year.months.map((month) => [
          month.key,
          month.label,
          month.items.map((item) => item.titel),
        ]),
      })),
    ).toEqual([
      {
        year: "2026",
        count: 3,
        months: [
          ["2026-12", "December", ["Frontendutvecklare", "Backendutvecklare"]],
          ["2026-11", "November", ["Testare"]],
        ],
      },
      {
        year: "2025",
        count: 1,
        months: [["2025-12", "December", ["Supporttekniker"]]],
      },
    ]);
  });

  it("använder svensk tid vid månadsskiftet", () => {
    // 23:30 UTC den 31 december är redan nyårsdagen i Sverige.
    const [year] = groupera([ansokan("Utvecklare", "2025-12-31T23:30:00Z")]);

    expect(year.year).toBe("2026");
    expect(year.months[0].label).toBe("Januari");
  });

  it("ger en tom lista utan ansökningar", () => {
    expect(groupera([])).toEqual([]);
  });
});
