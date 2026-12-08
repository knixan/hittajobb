import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  user: vi.fn(),
  userProfile: vi.fn(),
  searchProfile: vi.fn(),
  jobMatch: vi.fn(),
  jobSiteLink: vi.fn(),
  jobApplication: vi.fn(),
  session: vi.fn(),
  geminiCredential: vi.fn(),
  aiRequest: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: mocks.user },
    userProfile: { findUnique: mocks.userProfile },
    searchProfile: { findMany: mocks.searchProfile },
    jobMatch: { findMany: mocks.jobMatch },
    jobSiteLink: { findMany: mocks.jobSiteLink },
    jobApplication: { findMany: mocks.jobApplication },
    session: { findMany: mocks.session },
    geminiCredential: { findUnique: mocks.geminiCredential },
    aiRequest: { findMany: mocks.aiRequest },
  },
}));

import { getAccountExport } from "@/data/account-export";

/** Fält som aldrig får lämna servern, oavsett tabell. */
const SECRET_FIELDS = [
  "password",
  "token",
  "ciphertext",
  "iv",
  "authTag",
  "accessToken",
  "refreshToken",
  "idToken",
  "raw",
];

function collectKeys(value: unknown, keys = new Set<string>()): Set<string> {
  if (Array.isArray(value)) {
    value.forEach((item) => collectKeys(item, keys));
  } else if (value && typeof value === "object" && !(value instanceof Date)) {
    for (const [key, nested] of Object.entries(value)) {
      keys.add(key);
      collectKeys(nested, keys);
    }
  }
  return keys;
}

describe("dataexport (GDPR)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.user.mockResolvedValue({
      name: "Anna Andersson",
      email: "anna@exempel.se",
      emailVerified: false,
      createdAt: new Date("2026-01-01"),
    });
    mocks.userProfile.mockResolvedValue(null);
    mocks.searchProfile.mockResolvedValue([
      {
        id: "profil-1",
        name: "Frontend",
        roles: ["Frontendutvecklare"],
        sources: [{ jobSource: { name: "Platsbanken" } }],
      },
    ]);
    mocks.jobMatch.mockResolvedValue([
      {
        searchProfileId: "profil-1",
        progress: "APPLIED",
        job: {
          title: "Utvecklare",
          company: "Företaget AB",
          location: "Linköping",
          url: "https://exempel.se/jobb/1",
          publishedAt: null,
          source: { name: "Platsbanken" },
        },
      },
    ]);
    mocks.jobSiteLink.mockResolvedValue([]);
    mocks.jobApplication.mockResolvedValue([
      {
        title: "Frontendutvecklare",
        company: "Exempelbolaget",
        appliedAt: new Date("2026-12-01T12:00:00Z"),
        notes: "Ringde rekryteraren",
      },
    ]);
    mocks.session.mockResolvedValue([]);
    mocks.geminiCredential.mockResolvedValue({
      lastFour: "abcd",
      validatedAt: null,
      createdAt: new Date("2026-02-01"),
    });
    mocks.aiRequest.mockResolvedValue([]);
  });

  it("hämtar bara användarens egna rader", async () => {
    await getAccountExport("user-1");

    expect(mocks.user.mock.calls[0][0].where).toEqual({ id: "user-1" });
    // Roll och spärr som en admin satt syns för användaren.
    expect(mocks.user.mock.calls[0][0].select).toMatchObject({
      role: true,
      banned: true,
      banReason: true,
    });
    expect(mocks.searchProfile.mock.calls[0][0].where).toEqual({
      userId: "user-1",
    });
    expect(mocks.jobMatch.mock.calls[0][0].where).toEqual({
      searchProfile: { userId: "user-1" },
    });
    expect(mocks.session.mock.calls[0][0].where).toEqual({ userId: "user-1" });
    expect(mocks.jobApplication.mock.calls[0][0].where).toEqual({
      userId: "user-1",
    });
    expect(mocks.geminiCredential.mock.calls[0][0].where).toEqual({
      userId: "user-1",
    });
  });

  it("väljer aldrig hemliga fält i någon fråga", async () => {
    await getAccountExport("user-1");

    const selectedKeys = new Set<string>();
    for (const mock of Object.values(mocks)) {
      for (const [args] of mock.mock.calls) {
        collectKeys(args.select, selectedKeys);
      }
    }

    for (const field of SECRET_FIELDS) {
      expect(selectedKeys).not.toContain(field);
    }
  });

  it("plattar ut källor och jobb och visar bara att nyckeln finns", async () => {
    const data = await getAccountExport("user-1");

    expect(data.searchProfiles[0].sources).toEqual(["Platsbanken"]);
    expect(data.jobMatches[0].job.source).toBe("Platsbanken");
    expect(data.geminiKey).toMatchObject({
      configured: true,
      lastFour: "abcd",
    });
    expect(collectKeys(data)).not.toContain("ciphertext");
  });

  it("tar med sökta jobb", async () => {
    const data = await getAccountExport("user-1");

    expect(data.jobApplications).toEqual([
      expect.objectContaining({
        title: "Frontendutvecklare",
        notes: "Ringde rekryteraren",
      }),
    ]);
  });

  it("säger att nyckel saknas när ingen finns", async () => {
    mocks.geminiCredential.mockResolvedValue(null);

    const data = await getAccountExport("user-1");

    expect(data.geminiKey).toEqual({ configured: false });
  });
});
