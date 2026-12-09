import { describe, expect, it } from "vitest";

import {
  CV_TOO_LARGE_MESSAGE,
  cvSuggestionSchema,
  hasValidCvSignature,
  MAX_CV_SIZE_BYTES,
  MAX_CV_SIZE_MB,
  suggestedMaxExperienceYears,
} from "@/lib/validation/cv";

describe("CV suggestion schema", () => {
  it("accepts valid suggestions", () => {
    const input = {
      profiles: [
        {
          name: "Frontend React",
          roles: ["Frontendutvecklare"],
          keywords: ["React", "TypeScript"],
          industries: ["SaaS"],
          suggestedLocations: ["Stockholm"],
          experienceLevel: "MID",
          estimatedYears: 3,
          reasoning: "Baserat på erfarenhet med React-projekt.",
        },
      ],
    };

    const result = cvSuggestionSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it("requires at least one profile", () => {
    const result = cvSuggestionSchema.safeParse({ profiles: [] });
    expect(result.success).toBe(false);
  });

  it("validates experience level enum", () => {
    const result = cvSuggestionSchema.safeParse({
      profiles: [
        {
          name: "Test",
          roles: ["Developer"],
          keywords: [],
          industries: [],
          suggestedLocations: [],
          experienceLevel: "INVALID",
          estimatedYears: null,
          reasoning: "Test.",
        },
      ],
    });
    expect(result.success).toBe(false);
  });
});

describe("CV file signatures", () => {
  it("accepts a PDF header and rejects disguised content", () => {
    expect(
      hasValidCvSignature(
        new TextEncoder().encode("%PDF-1.7"),
        "application/pdf",
      ),
    ).toBe(true);
    expect(
      hasValidCvSignature(
        new TextEncoder().encode("not a pdf"),
        "application/pdf",
      ),
    ).toBe(false);
  });

  it("rejects binary data declared as plain text", () => {
    expect(
      hasValidCvSignature(
        new TextEncoder().encode("Ett vanligt CV i textformat"),
        "text/plain",
      ),
    ).toBe(true);
    expect(hasValidCvSignature(new Uint8Array([65, 0, 66]), "text/plain")).toBe(
      false,
    );
  });
});

describe("förval för högsta erfarenhetskrav", () => {
  it("ger en junior utan erfarenhet två års marginal", () => {
    expect(suggestedMaxExperienceYears(0)).toBe(2);
  });

  it("lägger till marginal men aldrig över 50 år", () => {
    expect(suggestedMaxExperienceYears(5)).toBe(7);
    expect(suggestedMaxExperienceYears(49)).toBe(50);
  });

  it("lämnar fältet tomt när erfarenheten är okänd", () => {
    expect(suggestedMaxExperienceYears(null)).toBeNull();
  });
});

describe("CV-filens storlek", () => {
  it("ryms under Vercels gräns på 4,5 MB per request", () => {
    expect(MAX_CV_SIZE_BYTES).toBeLessThan(4.5 * 1024 * 1024);
  });

  it("säger samma gräns i felmeddelandet som i koden", () => {
    expect(MAX_CV_SIZE_BYTES).toBe(MAX_CV_SIZE_MB * 1024 * 1024);
    expect(CV_TOO_LARGE_MESSAGE).toBe(
      `Filen är för stor. Max ${MAX_CV_SIZE_MB} MB.`,
    );
  });
});
