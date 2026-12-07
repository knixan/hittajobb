import { describe, expect, it } from "vitest";

import { dueProfilesSyncMessage, syncMessage } from "@/lib/sync-message";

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

describe("sammanfattningen efter Starta synk nu på /admin", () => {
  const result = (saved: number, error: string | null = null) => ({
    profileId: "p",
    profileName: "Frontend Stockholm",
    source: "platsbanken",
    saved,
    error,
  });

  it("säger till när det inte finns några aktiva profiler", () => {
    expect(
      dueProfilesSyncMessage({ synced: 0, skipped: 0, results: [] }),
    ).toEqual({
      status: "warning",
      message: "Det finns inga aktiva sökprofiler.",
    });
  });

  it("räknar profiler och sparade jobb", () => {
    expect(
      dueProfilesSyncMessage({
        synced: 2,
        skipped: 0,
        results: [result(3), result(4)],
      }),
    ).toEqual({
      status: "success",
      message: "2 profiler synkade, 7 jobb sparade.",
    });
  });

  it("varnar för fel och profiler som väntar, utan att visa namn eller fel", () => {
    const message = dueProfilesSyncMessage({
      synced: 1,
      skipped: 3,
      results: [result(2), result(0, "Kunde inte nå källan: timeout")],
    });

    expect(message).toEqual({
      status: "warning",
      message:
        "1 profil synkade, 2 jobb sparade, 1 fel, 3 väntar till nästa körning.",
    });
    expect(message.message).not.toContain("Frontend");
    expect(message.message).not.toContain("timeout");
  });
});
