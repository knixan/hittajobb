import { describe, expect, it } from "vitest";

import { syncMessage } from "@/lib/sync-message";

function source(
  slug: string,
  counts: { saved: number; new?: number; hidden?: number; excluded?: number },
) {
  return {
    slug,
    ok: true as const,
    new: 0,
    hidden: 0,
    excluded: 0,
    ...counts,
  };
}

describe("meddelandet efter Hämta nya jobb", () => {
  it("säger att inget är nytt och varför jobben inte syns", () => {
    expect(
      syncMessage({
        sources: [
          source("platsbanken", { saved: 124, hidden: 102, excluded: 22 }),
          source("itjobb", { saved: 72, hidden: 64, excluded: 8 }),
        ],
      }),
    ).toEqual({
      status: "success",
      message:
        "Inga nya jobb. 196 hittades från 2 källor; 30 utesluts av profilens filter och 166 har du tagit bort tidigare.",
    });
  });

  it("räknar nya jobb och utelämnar delar som är noll", () => {
    expect(
      syncMessage({
        sources: [source("platsbanken", { saved: 40, new: 12 })],
      }),
    ).toEqual({
      status: "success",
      message: "12 nya jobb. 40 hittades från 1 källa.",
    });
  });

  it("skriver ett nytt jobb i singular", () => {
    expect(
      syncMessage({
        sources: [source("platsbanken", { saved: 3, new: 1, excluded: 2 })],
      }).message,
    ).toBe(
      "1 nytt jobb. 3 hittades från 1 källa; 2 utesluts av profilens filter.",
    );
  });

  it("varnar för källor som inte gick att nå utan att visa felet", () => {
    const result = syncMessage({
      sources: [
        source("platsbanken", { saved: 10, new: 4, hidden: 6 }),
        { slug: "itjobb", ok: false, error: "ECONNRESET intern detalj" },
      ],
    });

    expect(result.status).toBe("warning");
    expect(result.message).toBe(
      "4 nya jobb. 10 hittades från 1 av 2 källor; 6 har du tagit bort tidigare. Kunde inte nå: ITjobb.se.",
    );
    expect(result.message).not.toContain("ECONNRESET");
  });

  it("ger fel när ingen källa gick att nå", () => {
    expect(
      syncMessage({
        sources: [{ slug: "itjobb", ok: false, error: "nere" }],
      }).status,
    ).toBe("error");
  });

  it("ger fel när profilen saknar källor", () => {
    expect(syncMessage({ sources: [] })).toEqual({
      status: "error",
      message: "Sökprofilen har inga tillgängliga jobbkällor.",
    });
  });
});
