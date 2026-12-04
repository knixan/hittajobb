import { describe, expect, it } from "vitest";

import { cvSuggestionSchema } from "@/lib/validation/cv";

describe("CV suggestion schema", () => {
  it("accepts valid suggestions", () => {
    const input = {
      profiles: [
        {
          name: "Frontend React",
          roles: ["Frontendutvecklare"],
          keywords: ["React", "TypeScript"],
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
