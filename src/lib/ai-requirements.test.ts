import { describe, expect, it } from "vitest";

import { aiRequirements } from "@/lib/ai-requirements";

describe("krav för AI-funktionerna", () => {
  it("kräver nyckel för båda när nyckeln saknas", () => {
    const result = aiRequirements({
      hasGeminiKey: false,
      hasUserProfile: true,
    });

    expect(result.classify?.href).toBe("/settings");
    expect(result.coverLetter?.href).toBe("/settings");
  });

  it("kräver Min profil för brevet men inte för rankningen", () => {
    const result = aiRequirements({
      hasGeminiKey: true,
      hasUserProfile: false,
    });

    expect(result.classify).toBeNull();
    expect(result.coverLetter?.href).toBe("/profile");
  });

  it("kräver inget när allt finns", () => {
    expect(
      aiRequirements({ hasGeminiKey: true, hasUserProfile: true }),
    ).toEqual({ classify: null, coverLetter: null });
  });
});
