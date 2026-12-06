import { describe, expect, it } from "vitest";

import {
  parseStatusTab,
  STATUS_TABS,
  statusSelectValue,
  statusTabOf,
  statusTabWhere,
} from "@/lib/job-status";

describe("statusflikar", () => {
  it("läser fliken från URL:en och faller tillbaka på Nya", () => {
    expect(parseStatusTab("applied")).toBe("applied");
    expect(parseStatusTab(undefined)).toBe("new");
    expect(parseStatusTab("hittepå")).toBe("new");
  });

  it("har en flik för borttagna jobb oavsett status", () => {
    expect(parseStatusTab("removed")).toBe("removed");
    expect(STATUS_TABS.at(-1)).toEqual({
      value: "removed",
      label: "Borttagna",
    });
    expect(statusTabWhere("removed")).toEqual({});
  });

  it("tolkar gamla länkar", () => {
    expect(parseStatusTab("included")).toBe("new");
    expect(parseStatusTab("starred")).toBe("interested");
  });

  it("lägger varje matchning i exakt en flik", () => {
    const progresses = [
      "UNREAD",
      "READ",
      "INTERESTED",
      "APPLIED",
      "DISMISSED",
    ] as const;
    for (const progress of progresses) {
      for (const filterExcluded of [false, true]) {
        const tab = statusTabOf({ progress, filterExcluded });
        // Borttagna väljs på hiddenAt, inte på status.
        const visibleTabs = STATUS_TABS.filter(
          ({ value }) => value !== "removed",
        );
        const matching = visibleTabs.filter(({ value }) => {
          const where = statusTabWhere(value) as {
            progress: string | { in: string[] };
            filterExcluded?: boolean;
          };
          const progressMatches =
            typeof where.progress === "string"
              ? where.progress === progress
              : where.progress.in.includes(progress);
          return (
            progressMatches &&
            (where.filterExcluded === undefined ||
              where.filterExcluded === filterExcluded)
          );
        });
        expect(matching.map(({ value }) => value)).toEqual([tab]);
      }
    }
  });

  it("visar användarens status även om filtret senare utesluter jobbet", () => {
    expect(statusTabOf({ progress: "APPLIED", filterExcluded: true })).toBe(
      "applied",
    );
  });

  it("visar ett läst jobb som Ny i statusväljaren", () => {
    expect(statusSelectValue("READ")).toBe("UNREAD");
    expect(statusSelectValue("INTERESTED")).toBe("INTERESTED");
  });
});
