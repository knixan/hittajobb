import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findFirstMatch: vi.fn(),
  findUniqueProfile: vi.fn(),
  rateCount: vi.fn(),
  rateCreate: vi.fn(),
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
    aiRequest: {
      count: mocks.rateCount,
      create: mocks.rateCreate,
      deleteMany: vi.fn(),
    },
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
  about: "Fullstackutvecklare med frontendfokus som bor i Mjölby.",
  experience: "Fem års erfarenhet som frontendutvecklare.",
  projects: "Kneg-arloggen, ett loggningssystem i Next.js och Prisma.",
  education: "YH-utbildning till frontendutvecklare 2024–2026.",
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
    mocks.rateCreate.mockResolvedValue({ id: "anrop-1" });
    mocks.getClient.mockResolvedValue({
      models: { generateContent: mocks.generateContent },
    });
    mocks.generateContent.mockResolvedValue({
      text: JSON.stringify({ coverLetter: validLetter }),
    });
  });

  it("genererar ett personligt brev utan att spara det", async () => {
    const result = await generateCoverLetterForUser(
      "user-1",
      "job-1",
      "profile-1",
    );

    expect(result.coverLetter).toBe(validLetter);
    expect(mocks.getClient).toHaveBeenCalledWith("user-1");
    expect(result).toEqual({ coverLetter: validLetter });
  });

  it("tar med utbildningen i prompten", async () => {
    await generateCoverLetterForUser("user-1", "job-1", "profile-1");

    const prompt = mocks.generateContent.mock.calls[0]?.[0].contents as string;
    expect(prompt).toContain(
      "- Utbildning: YH-utbildning till frontendutvecklare 2024–2026.",
    );
  });

  it("ber om enkla ord och högst 500 ord när tonläget är enkelt", async () => {
    mocks.findUniqueProfile.mockResolvedValueOnce({
      ...validProfile,
      tonePreference: "enkelt",
    });

    await generateCoverLetterForUser("user-1", "job-1", "profile-1");

    const prompt = mocks.generateContent.mock.calls[0]?.[0].contents as string;
    expect(prompt).toContain("Anpassa tonläget till: enkelt.");
    expect(prompt).toContain("Är högst 500 ord långt");
    expect(prompt).not.toContain("200–400");
  });

  it("behåller 200–400 ord för övriga tonlägen", async () => {
    await generateCoverLetterForUser("user-1", "job-1", "profile-1");

    const prompt = mocks.generateContent.mock.calls[0]?.[0].contents as string;
    expect(prompt).toContain("Anpassa tonläget till: professionell.");
    expect(prompt).toContain("Är 200–400 ord långt");
  });

  it("tar med presentationen i prompten", async () => {
    await generateCoverLetterForUser("user-1", "job-1", "profile-1");

    const prompt = mocks.generateContent.mock.calls[0]?.[0].contents as string;
    expect(prompt).toContain(
      "- Presentation: Fullstackutvecklare med frontendfokus som bor i Mjölby.",
    );
  });

  it("skriver Ej angiven när presentationen är tom", async () => {
    mocks.findUniqueProfile.mockResolvedValueOnce({
      ...validProfile,
      about: "",
    });

    await generateCoverLetterForUser("user-1", "job-1", "profile-1");

    const prompt = mocks.generateContent.mock.calls[0]?.[0].contents as string;
    expect(prompt).toContain("- Presentation: Ej angiven");
  });

  it("tar med projekten i prompten", async () => {
    await generateCoverLetterForUser("user-1", "job-1", "profile-1");

    const prompt = mocks.generateContent.mock.calls[0]?.[0].contents as string;
    expect(prompt).toContain(
      "- Egna projekt: Kneg-arloggen, ett loggningssystem i Next.js och Prisma.",
    );
  });

  it("skriver Ej angivna och Ej angivet när projekt och Vad söker du är tomma", async () => {
    mocks.findUniqueProfile.mockResolvedValueOnce({
      ...validProfile,
      projects: "",
      lookingFor: "",
    });

    await generateCoverLetterForUser("user-1", "job-1", "profile-1");

    const prompt = mocks.generateContent.mock.calls[0]?.[0].contents as string;
    expect(prompt).toContain("- Egna projekt: Ej angivna");
    expect(prompt).toContain("- Söker: Ej angivet");
  });

  it("skriver Ej angiven när utbildningen är tom", async () => {
    mocks.findUniqueProfile.mockResolvedValueOnce({
      ...validProfile,
      education: "",
    });

    await generateCoverLetterForUser("user-1", "job-1", "profile-1");

    const prompt = mocks.generateContent.mock.calls[0]?.[0].contents as string;
    expect(prompt).toContain("- Utbildning: Ej angiven");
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

  it("förbrukar ingen plats i rate limit när nyckeln saknas", async () => {
    const missingKey = new Error("Ingen nyckel");
    mocks.getClient.mockRejectedValueOnce(missingKey);

    await expect(
      generateCoverLetterForUser("user-1", "job-1", "profile-1"),
    ).rejects.toBe(missingKey);
    expect(mocks.rateCreate).not.toHaveBeenCalled();
  });

  it("respekterar rate limit", async () => {
    mocks.rateCount.mockResolvedValueOnce(6);

    await expect(
      generateCoverLetterForUser("user-1", "job-1", "profile-1"),
    ).rejects.toBeInstanceOf(AiRateLimitError);
    expect(mocks.generateContent).not.toHaveBeenCalled();
  });

  it("avvisar ogiltigt AI-svar", async () => {
    mocks.generateContent.mockResolvedValueOnce({
      text: JSON.stringify({ coverLetter: "Kort" }),
    });

    await expect(
      generateCoverLetterForUser("user-1", "job-1", "profile-1"),
    ).rejects.toThrow();
  });
});

describe("Personligt brev när Gemini är överbelastat", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    mocks.findFirstMatch.mockResolvedValue(validJob);
    mocks.findUniqueProfile.mockResolvedValue(validProfile);
    mocks.rateCount.mockResolvedValue(0);
    mocks.rateCreate.mockResolvedValue({});
    mocks.getClient.mockResolvedValue({
      models: { generateContent: mocks.generateContent },
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("försöker igen efter 503 och räknar bara ett AI-anrop", async () => {
    const overloaded = Object.assign(new Error("{}"), {
      name: "ApiError",
      status: 503,
    });
    mocks.generateContent
      .mockRejectedValueOnce(overloaded)
      .mockResolvedValueOnce({
        text: JSON.stringify({ coverLetter: validLetter }),
      });

    const pending = generateCoverLetterForUser("user-1", "job-1", "profile-1");
    await vi.advanceTimersByTimeAsync(2_000);

    await expect(pending).resolves.toEqual({ coverLetter: validLetter });
    expect(mocks.generateContent).toHaveBeenCalledTimes(2);
    expect(mocks.rateCreate).toHaveBeenCalledTimes(1);
  });
});
