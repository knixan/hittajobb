import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findFirst: vi.fn(),
  rateCount: vi.fn(),
  rateCreate: vi.fn(),
  jobUpdate: vi.fn(),
  matchUpdate: vi.fn(),
  getClient: vi.fn(),
  generateContent: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/data/gemini-credentials", () => ({
  getGeminiClientForUser: mocks.getClient,
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    jobMatch: { findFirst: mocks.findFirst, update: mocks.matchUpdate },
    job: { update: mocks.jobUpdate },
    aiRequest: {
      count: mocks.rateCount,
      create: mocks.rateCreate,
      deleteMany: vi.fn(),
    },
  },
}));

import {
  AiRateLimitError,
  classifyJobForUser,
  JobMatchNotFoundError,
} from "@/services/ai/classify-job";

describe("Gemini job classification", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.findFirst.mockResolvedValue({
      job: {
        title: "Frontendutvecklare",
        company: "Exempel AB",
        location: "Stockholm",
        description: "React och TypeScript.",
        employmentType: "Heltid",
      },
      searchProfile: {
        name: "Frontend",
        roles: ["Frontendutvecklare"],
        keywords: ["React", "TypeScript"],
        locations: ["Stockholm"],
        workplaceTypes: ["REMOTE", "HYBRID"],
        excludedTerms: ["Chef"],
        maxExperienceYears: 5,
      },
    });
    mocks.rateCount.mockResolvedValue(0);
    mocks.rateCreate.mockResolvedValue({ id: "anrop-1" });
    mocks.getClient.mockResolvedValue({
      models: { generateContent: mocks.generateContent },
    });
    mocks.generateContent.mockResolvedValue({
      text: JSON.stringify({
        relevanceScore: 92,
        reasons: ["Matchar React och TypeScript."],
        workplaceType: "HYBRID",
        seniority: "SENIOR",
        techStack: ["React", "TypeScript"],
      }),
    });
    mocks.jobUpdate.mockResolvedValue({});
    mocks.matchUpdate.mockResolvedValue({});
  });

  it("uses the user's Gemini client and persists validated output", async () => {
    const result = await classifyJobForUser("user-1", "job-1", "profile-1");

    expect(mocks.getClient).toHaveBeenCalledWith("user-1");
    expect(mocks.generateContent).toHaveBeenCalledWith(
      expect.objectContaining({
        config: expect.objectContaining({
          responseMimeType: "application/json",
        }),
      }),
    );
    expect(result.relevanceScore).toBe(92);
  });

  it("sparar AI:ns bedömning på profilens matchning och aldrig på det delade jobbet", async () => {
    await classifyJobForUser("user-1", "job-1", "profile-1");

    expect(mocks.jobUpdate).not.toHaveBeenCalled();
    expect(mocks.matchUpdate).toHaveBeenCalledWith({
      where: {
        searchProfileId_jobId: { searchProfileId: "profile-1", jobId: "job-1" },
      },
      data: {
        relevanceScore: 92,
        reasons: ["Matchar React och TypeScript."],
        workplaceType: "HYBRID",
        seniority: "SENIOR",
        techStack: ["React", "TypeScript"],
      },
    });
  });

  it("sparar UNKNOWN som tomt värde", async () => {
    mocks.generateContent.mockResolvedValueOnce({
      text: JSON.stringify({
        relevanceScore: 40,
        reasons: ["Oklart vilken nivå som söks."],
        workplaceType: "UNKNOWN",
        seniority: "UNKNOWN",
        techStack: [],
      }),
    });

    await classifyJobForUser("user-1", "job-1", "profile-1");

    expect(mocks.matchUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          workplaceType: null,
          seniority: null,
          techStack: [],
        }),
      }),
    );
  });

  it("rejects matches outside the authenticated user's ownership", async () => {
    mocks.findFirst.mockResolvedValueOnce(null);

    await expect(
      classifyJobForUser("user-2", "job-1", "profile-1"),
    ).rejects.toBeInstanceOf(JobMatchNotFoundError);
    expect(mocks.getClient).not.toHaveBeenCalled();
  });

  it("förbrukar ingen plats i rate limit när nyckeln saknas", async () => {
    const missingKey = new Error("Ingen nyckel");
    mocks.getClient.mockRejectedValueOnce(missingKey);

    await expect(
      classifyJobForUser("user-1", "job-1", "profile-1"),
    ).rejects.toBe(missingKey);
    expect(mocks.rateCreate).not.toHaveBeenCalled();
  });

  it("enforces the database-backed per-user rate limit", async () => {
    mocks.rateCount.mockResolvedValueOnce(6);

    await expect(
      classifyJobForUser("user-1", "job-1", "profile-1"),
    ).rejects.toBeInstanceOf(AiRateLimitError);
    expect(mocks.generateContent).not.toHaveBeenCalled();
  });

  it("rejects malformed structured model output before persistence", async () => {
    mocks.generateContent.mockResolvedValueOnce({
      text: JSON.stringify({ relevanceScore: 400 }),
    });

    await expect(
      classifyJobForUser("user-1", "job-1", "profile-1"),
    ).rejects.toThrow();
    expect(mocks.matchUpdate).not.toHaveBeenCalled();
    expect(mocks.jobUpdate).not.toHaveBeenCalled();
  });
});
