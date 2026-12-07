import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getClient: vi.fn(),
  generateContent: vi.fn(),
  aiRequestCount: vi.fn(),
  aiRequestCreate: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/data/gemini-credentials", () => ({
  getGeminiClientForUser: mocks.getClient,
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    aiRequest: {
      count: mocks.aiRequestCount,
      create: mocks.aiRequestCreate,
      deleteMany: vi.fn(),
    },
  },
}));

import { AiRateLimitError, analyzeCvForUser } from "@/services/ai/analyze-cv";

describe("Gemini CV analysis", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.aiRequestCount.mockResolvedValue(0);
    mocks.aiRequestCreate.mockResolvedValue({ id: "anrop-1" });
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

  it("registrerar anropet i rate limit", async () => {
    await analyzeCvForUser(
      "user-1",
      "Fyra års erfarenhet av React och TypeScript inom SaaS i Stockholm.",
    );

    expect(mocks.aiRequestCreate).toHaveBeenCalledWith({
      data: { userId: "user-1", jobId: undefined },
      select: { id: true },
    });
  });

  it("förbrukar ingen plats i rate limit när nyckeln saknas", async () => {
    const missingKey = new Error("Ingen nyckel");
    mocks.getClient.mockRejectedValueOnce(missingKey);

    await expect(
      analyzeCvForUser("user-1", "Ett CV med tillräckligt mycket text i sig."),
    ).rejects.toBe(missingKey);
    expect(mocks.aiRequestCreate).not.toHaveBeenCalled();
  });

  it("avvisar analysen när användaren gjort 5 AI-anrop senaste minuten", async () => {
    mocks.aiRequestCount.mockResolvedValueOnce(6);

    await expect(
      analyzeCvForUser("user-1", "Ett CV med tillräckligt mycket text i sig."),
    ).rejects.toBeInstanceOf(AiRateLimitError);
    expect(mocks.generateContent).not.toHaveBeenCalled();
  });
});
