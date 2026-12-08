import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  jobApplicationSchema,
  toDateInputValue,
} from "@/lib/validation/job-application";

const valid = {
  title: "Frontendutvecklare",
  company: "Exempelbolaget AB",
  appliedAt: "2026-12-01",
  location: "",
  url: "",
  status: "",
  notes: "",
};

describe("jobApplicationSchema", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-08T10:00:00Z"));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("godtar titel, företag och datum utan valfria fält", () => {
    const result = jobApplicationSchema.parse(valid);

    expect(result).toEqual({
      title: "Frontendutvecklare",
      company: "Exempelbolaget AB",
      appliedAt: new Date("2026-12-01T12:00:00.000Z"),
      location: null,
      url: null,
      status: null,
      notes: null,
    });
  });

  it("sparar valfria fält och tar bort mellanslag", () => {
    const result = jobApplicationSchema.parse({
      ...valid,
      location: " Göteborg ",
      url: "https://exempel.se/jobb/1",
      status: "Intervju",
      notes: "Kontakt: Anna",
    });

    expect(result).toMatchObject({
      location: "Göteborg",
      url: "https://exempel.se/jobb/1",
      status: "Intervju",
      notes: "Kontakt: Anna",
    });
  });

  it.each([
    ["title", "Fyll i jobbtiteln."],
    ["company", "Fyll i företaget."],
    ["appliedAt", "Fyll i datumet du sökte."],
  ])("kräver %s", (field, message) => {
    const result = jobApplicationSchema.safeParse({ ...valid, [field]: "  " });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe(message);
  });

  it("avvisar javascript:-länkar", () => {
    const result = jobApplicationSchema.safeParse({
      ...valid,
      url: "javascript:alert(1)",
    });

    expect(result.success).toBe(false);
  });

  it("avvisar datum som inte finns", () => {
    const result = jobApplicationSchema.safeParse({
      ...valid,
      appliedAt: "2026-02-31",
    });

    expect(result.error?.issues[0]?.message).toBe("Datumet finns inte.");
  });

  it("avvisar fel datumformat", () => {
    const result = jobApplicationSchema.safeParse({
      ...valid,
      appliedAt: "1/12/2026",
    });

    expect(result.success).toBe(false);
  });

  it("godtar i dag och i morgon men inte senare", () => {
    expect(
      jobApplicationSchema.safeParse({ ...valid, appliedAt: "2026-12-08" })
        .success,
    ).toBe(true);
    expect(
      jobApplicationSchema.safeParse({ ...valid, appliedAt: "2026-12-09" })
        .success,
    ).toBe(true);
    const later = jobApplicationSchema.safeParse({
      ...valid,
      appliedAt: "2026-12-11",
    });
    expect(later.error?.issues[0]?.message).toBe(
      "Datumet kan inte vara i framtiden.",
    );
  });

  it("avvisar för långa fält", () => {
    expect(
      jobApplicationSchema.safeParse({ ...valid, status: "x".repeat(61) })
        .success,
    ).toBe(false);
    expect(
      jobApplicationSchema.safeParse({ ...valid, notes: "x".repeat(2001) })
        .success,
    ).toBe(false);
  });
});

describe("toDateInputValue", () => {
  it("ger dagen i svensk tid", () => {
    // 23:30 UTC är redan nästa dag i Sverige.
    expect(toDateInputValue(new Date("2026-12-08T23:30:00Z"))).toBe(
      "2026-12-09",
    );
    expect(toDateInputValue(new Date("2026-12-01T12:00:00Z"))).toBe(
      "2026-12-01",
    );
  });
});
