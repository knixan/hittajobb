import { describe, expect, it } from "vitest";

import {
  coverLetterResponseSchema,
  generateCoverLetterRequestSchema,
} from "@/lib/validation/cover-letter";

describe("Validering av personligt brev-begäran", () => {
  it("accepterar giltig begäran", () => {
    const result = generateCoverLetterRequestSchema.safeParse({
      jobId: "cm1234567890abcde",
      searchProfileId: "cm1234567890fghij",
    });
    expect(result.success).toBe(true);
  });

  it("avvisar ogiltigt jobb-id", () => {
    expect(
      generateCoverLetterRequestSchema.safeParse({
        jobId: "not-a-cuid",
        searchProfileId: "cm1234567890fghij",
      }).success,
    ).toBe(false);
  });
});

describe("Validering av personligt brev-svar", () => {
  it("accepterar giltigt svar", () => {
    const result = coverLetterResponseSchema.safeParse({
      coverLetter: "A".repeat(200),
    });
    expect(result.success).toBe(true);
  });

  it("avvisar för kort brev", () => {
    expect(
      coverLetterResponseSchema.safeParse({ coverLetter: "Kort" }).success,
    ).toBe(false);
  });

  it("avvisar för långt brev", () => {
    expect(
      coverLetterResponseSchema.safeParse({
        coverLetter: "A".repeat(10_001),
      }).success,
    ).toBe(false);
  });
});
