import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findFirstMatch: vi.fn(),
  findUniqueProfile: vi.fn(),
  rateCount: vi.fn(),
  rateCreate: vi.fn(),
  coverLetterCreate: vi.fn(),
  getClient: vi.fn(),
  generateContent: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/data/gemini-credentials", () => ({
  getGeminiClientForUser: mocks.getClient,
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    jobMatch: { findFirst: mocks.findFirstMatch },
    userProfile: { findUnique: mocks.findUniqueProfile },
    aiRequest: { count: mocks.rateCount, create: mocks.rateCreate },
    coverLetter: { create: mocks.coverLetterCreate },
  },
}));

import {
  AiRateLimitError,
  CoverLetterJobNotFoundError,
  CoverLetterProfileMissingError,
  generateCoverLetterForUser,
} from "@/services/ai/generate-cover-letter";

const validJob = {
  job: {
    title: "Frontendutvecklare",
    company: "Exempel AB",
    location: "Stockholm",
    description: "React och TypeScript i ett produktteam.",
  },
};

const validProfile = {
  experience: "Fem års erfarenhet som frontendutvecklare.",
  strengths: "React, TypeScript och tillgänglighet.",
  lookingFor: "En produktnära roll med modernt teknikval.",
  tonePreference: "professionell",
};

const validLetter = "A".repeat(200);

describe("Generera personligt brev med Gemini", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.findFirstMatch.mockResolvedValue(validJob);
    mocks.findUniqueProfile.mockResolvedValue(validProfile);
    mocks.rateCount.mockResolvedValue(0);
    mocks.rateCreate.mockResolvedValue({});
    mocks.getClient.mockResolvedValue({
      models: { generateContent: mocks.generateContent },
    });
    mocks.generateContent.mockResolvedValue({
      text: JSON.stringify({ coverLetter: validLetter }),
    });
    mocks.coverLetterCreate.mockResolvedValue({ id: "cl-1" });
  });

  it("genererar och sparar ett personligt brev", async () => {
    const result = await generateCoverLetterForUser(
      "user-1",
      "job-1",
      "profile-1",
    );

    expect(result.coverLetter).toBe(validLetter);
    expect(result.id).toBe("cl-1");
    expect(mocks.getClient).toHaveBeenCalledWith("user-1");
    expect(mocks.coverLetterCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "user-1",
          jobMatchJobId: "job-1",
          jobMatchProfileId: "profile-1",
        }),
      }),
    );
  });

  it("kastar fel om jobbmatchningen inte hittas", async () => {
    mocks.findFirstMatch.mockResolvedValueOnce(null);

    await expect(
      generateCoverLetterForUser("user-1", "job-1", "profile-1"),
    ).rejects.toBeInstanceOf(CoverLetterJobNotFoundError);
    expect(mocks.getClient).not.toHaveBeenCalled();
  });

  it("kastar fel om användarprofilen saknas", async () => {
    mocks.findUniqueProfile.mockResolvedValueOnce(null);

    await expect(
      generateCoverLetterForUser("user-1", "job-1", "profile-1"),
    ).rejects.toBeInstanceOf(CoverLetterProfileMissingError);
    expect(mocks.getClient).not.toHaveBeenCalled();
  });

  it("respekterar rate limit", async () => {
    mocks.rateCount.mockResolvedValueOnce(5);

    await expect(
      generateCoverLetterForUser("user-1", "job-1", "profile-1"),
    ).rejects.toBeInstanceOf(AiRateLimitError);
    expect(mocks.getClient).not.toHaveBeenCalled();
  });

  it("avvisar ogiltigt AI-svar", async () => {
    mocks.generateContent.mockResolvedValueOnce({
      text: JSON.stringify({ coverLetter: "Kort" }),
    });

    await expect(
      generateCoverLetterForUser("user-1", "job-1", "profile-1"),
    ).rejects.toThrow();
    expect(mocks.coverLetterCreate).not.toHaveBeenCalled();
  });
});
