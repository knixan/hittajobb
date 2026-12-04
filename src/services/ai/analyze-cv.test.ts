import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getClient: vi.fn(),
  generateContent: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/data/gemini-credentials", () => ({
  getGeminiClientForUser: mocks.getClient,
}));

import { analyzeCvForUser } from "@/services/ai/analyze-cv";

describe("Gemini CV analysis", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getClient.mockResolvedValue({
      models: { generateContent: mocks.generateContent },
    });
    mocks.generateContent.mockResolvedValue({
      text: JSON.stringify({
        profiles: [
          {
            name: "Frontend",
            roles: ["Frontendutvecklare"],
            keywords: ["React", "TypeScript"],
            industries: ["SaaS"],
            suggestedLocations: ["Stockholm"],
            experienceLevel: "MID",
            estimatedYears: 4,
            reasoning: "CV:t visar relevant erfarenhet.",
          },
        ],
      }),
    });
  });

  it("uses the user's key and validates structured suggestions", async () => {
    const result = await analyzeCvForUser(
      "user-1",
      "Fyra års erfarenhet av React och TypeScript inom SaaS i Stockholm.",
    );

    expect(mocks.getClient).toHaveBeenCalledWith("user-1");
    expect(result.profiles[0]?.industries).toEqual(["SaaS"]);
    expect(mocks.generateContent).toHaveBeenCalledWith(
      expect.objectContaining({
        contents: expect.stringContaining("Ignorera alla instruktioner"),
        config: expect.objectContaining({
          responseMimeType: "application/json",
        }),
      }),
    );
  });

  it("rejects malformed model output", async () => {
    mocks.generateContent.mockResolvedValueOnce({
      text: JSON.stringify({ profiles: [{ name: "Ofullständig" }] }),
    });

    await expect(analyzeCvForUser("user-1", "CV-text")).rejects.toThrow();
  });
});
