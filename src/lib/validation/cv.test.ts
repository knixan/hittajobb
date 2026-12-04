import { describe, expect, it } from "vitest";

import { cvSuggestionSchema, hasValidCvSignature } from "@/lib/validation/cv";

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
