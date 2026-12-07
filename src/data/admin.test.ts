import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  userCount: vi.fn(),
  userFindMany: vi.fn(),
  geminiCount: vi.fn(),
  profileCount: vi.fn(),
  profileAggregate: vi.fn(),
  sourceFindMany: vi.fn(),
  jobGroupBy: vi.fn(),
  matchCount: vi.fn(),
  aiCount: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/session", () => ({ requireAdmin: mocks.requireAdmin }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { count: mocks.userCount, findMany: mocks.userFindMany },
    geminiCredential: { count: mocks.geminiCount },
    searchProfile: {
      count: mocks.profileCount,
      aggregate: mocks.profileAggregate,
    },
    jobSource: { findMany: mocks.sourceFindMany },
    job: { groupBy: mocks.jobGroupBy },
    jobMatch: { count: mocks.matchCount },
    aiRequest: { count: mocks.aiCount },
  },
}));

import { getAdminOverview, listUsersForAdmin } from "@/data/admin";

/** Fält som aldrig får lämna servern, oavsett tabell. */
const SECRET_FIELDS = [
  "password",
  "token",
  "ciphertext",
  "iv",
  "authTag",
  "lastFour",
  "accessToken",
  "refreshToken",
  "idToken",
  "ipAddress",
  "userAgent",
  "userProfile",
  "searchProfiles",
  "accounts",
];

/** Valda fält och relationer. _count räknas inte: där väljs bara antal. */
function collectSelectedKeys(select: unknown, keys = new Set<string>()) {
  if (select && typeof select === "object") {
    for (const [key, nested] of Object.entries(select)) {
      if (key === "_count") continue;
      if (nested === true || (nested && typeof nested === "object")) {
        keys.add(key);
      }
      if (nested && typeof nested === "object" && "select" in nested) {
        collectSelectedKeys((nested as { select: unknown }).select, keys);
      }
    }
  }
  return keys;
}

const userRow = {
  id: "user-1",
  name: "Anna Andersson",
  email: "anna@exempel.se",
  emailVerified: true,
  createdAt: new Date("2026-12-01T10:00:00Z"),
  role: null,
  banned: null,
  banReason: null,
  geminiCredential: { id: "cred-1" },
  sessions: [{ updatedAt: new Date("2026-12-06T08:00:00Z") }],
  _count: { searchProfiles: 3, aiRequests: 7 },
};

describe("adminens användarlista", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAdmin.mockResolvedValue({ id: "admin-1", isAdmin: true });
    mocks.userCount.mockResolvedValue(1);
    mocks.userFindMany.mockResolvedValue([userRow]);
  });

  it("stoppar den som inte är admin innan något läses", async () => {
    mocks.requireAdmin.mockRejectedValue(new Error("NEXT_NOT_FOUND"));

    await expect(listUsersForAdmin({ q: "", page: 1 })).rejects.toThrow();
    expect(mocks.userCount).not.toHaveBeenCalled();
    expect(mocks.userFindMany).not.toHaveBeenCalled();
  });

  it("väljer bara kontouppgifter och antal", async () => {
    await listUsersForAdmin({ q: "", page: 1 });

    const keys = collectSelectedKeys(
      mocks.userFindMany.mock.calls[0][0].select,
    );
    for (const secret of SECRET_FIELDS) {
      expect(keys).not.toContain(secret);
    }
  });

  it("returnerar antal och ja/nej i stället för relationerna", async () => {
    const result = await listUsersForAdmin({ q: "", page: 1 });

    expect(result).toEqual({
      total: 1,
      page: 1,
      pageCount: 1,
      users: [
        {
          id: "user-1",
          name: "Anna Andersson",
          email: "anna@exempel.se",
          emailVerified: true,
          createdAt: userRow.createdAt,
          role: null,
          banned: false,
          banReason: null,
          hasGeminiKey: true,
          lastActiveAt: userRow.sessions[0].updatedAt,
          searchProfiles: 3,
          aiRequestsLast30Days: 7,
        },
      ],
    });
  });

  it("söker på namn och e-post utan hänsyn till versaler", async () => {
    await listUsersForAdmin({ q: "anna", page: 1 });

    const where = {
      OR: [
        { name: { contains: "anna", mode: "insensitive" } },
        { email: { contains: "anna", mode: "insensitive" } },
      ],
    };
    expect(mocks.userCount).toHaveBeenCalledWith({ where });
    expect(mocks.userFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where }),
    );
  });

  it("hoppar till rätt sida och stannar på sista sidan", async () => {
    mocks.userCount.mockResolvedValue(60);

    await listUsersForAdmin({ q: "", page: 2 });
    expect(mocks.userFindMany).toHaveBeenLastCalledWith(
      expect.objectContaining({ skip: 25, take: 25 }),
    );

    const result = await listUsersForAdmin({ q: "", page: 99 });
    expect(result.page).toBe(3);
    expect(mocks.userFindMany).toHaveBeenLastCalledWith(
      expect.objectContaining({ skip: 50, take: 25 }),
    );
  });
});

describe("adminens översikt", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAdmin.mockResolvedValue({ id: "admin-1", isAdmin: true });
    mocks.userCount.mockResolvedValue(4);
    mocks.geminiCount.mockResolvedValue(2);
    mocks.profileCount.mockResolvedValue(5);
    mocks.profileAggregate.mockResolvedValue({
      _min: { lastSyncedAt: new Date("2026-12-06T00:00:00Z") },
    });
    mocks.sourceFindMany.mockResolvedValue([
      { id: "s1", slug: "platsbanken", name: "Platsbanken", enabled: true },
      { id: "s2", slug: "itjobb", name: "ITjobb.se", enabled: true },
    ]);
    mocks.jobGroupBy.mockResolvedValue([
      {
        sourceId: "s1",
        _count: { _all: 120 },
        _max: { lastSeenAt: new Date("2026-12-07T06:00:00Z") },
      },
    ]);
    mocks.matchCount.mockResolvedValue(300);
    mocks.aiCount.mockResolvedValue(9);
  });

  it("stoppar den som inte är admin innan något läses", async () => {
    mocks.requireAdmin.mockRejectedValue(new Error("NEXT_NOT_FOUND"));

    await expect(getAdminOverview()).rejects.toThrow();
    expect(mocks.userCount).not.toHaveBeenCalled();
  });

  it("visar noll jobb för en källa utan jobb", async () => {
    const overview = await getAdminOverview();

    expect(overview.sources).toEqual([
      {
        slug: "platsbanken",
        name: "Platsbanken",
        enabled: true,
        jobs: 120,
        lastSeenAt: new Date("2026-12-07T06:00:00Z"),
      },
      {
        slug: "itjobb",
        name: "ITjobb.se",
        enabled: true,
        jobs: 0,
        lastSeenAt: null,
      },
    ]);
    expect(overview.profiles.oldestSyncAt).toEqual(
      new Date("2026-12-06T00:00:00Z"),
    );
  });
});
