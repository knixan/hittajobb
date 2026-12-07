import { beforeEach, describe, expect, it, vi } from "vitest";

type FakeProfile = {
  id: string;
  userId: string;
  lastSyncRequestedAt: Date | null;
};

const db = vi.hoisted(() => ({ profiles: [] as FakeProfile[] }));

type Where = {
  id: string;
  userId: string;
  OR?: Array<{ lastSyncRequestedAt: null | { lte: Date } }>;
};

function matches(profile: FakeProfile, where: Where) {
  if (profile.id !== where.id || profile.userId !== where.userId) return false;
  if (!where.OR) return true;
  return where.OR.some(({ lastSyncRequestedAt: filter }) =>
    filter === null
      ? profile.lastSyncRequestedAt === null
      : profile.lastSyncRequestedAt !== null &&
        profile.lastSyncRequestedAt <= filter.lte,
  );
}

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    searchProfile: {
      // Som i Postgres: villkoret prövas och raden skrivs i ett steg.
      updateMany: async ({
        where,
        data,
      }: {
        where: Where;
        data: { lastSyncRequestedAt: Date };
      }) => {
        const hits = db.profiles.filter((p) => matches(p, where));
        for (const profile of hits) {
          profile.lastSyncRequestedAt = data.lastSyncRequestedAt;
        }
        return { count: hits.length };
      },
      findFirst: async ({ where }: { where: Where }) =>
        db.profiles.find((p) => matches(p, where)) ?? null,
    },
  },
}));

import { claimManualSync } from "./sync-throttle";

const NOW = new Date("2026-12-07T10:00:00Z");
const minutesAgo = (minutes: number) =>
  new Date(NOW.getTime() - minutes * 60_000);

describe("spärr för Hämta jobb", () => {
  beforeEach(() => {
    db.profiles.length = 0;
  });

  it("släpper igenom första hämtningen och sparar tiden", async () => {
    db.profiles.push({ id: "p1", userId: "u1", lastSyncRequestedAt: null });

    await expect(claimManualSync("u1", "p1", NOW)).resolves.toEqual({
      status: "ok",
    });
    expect(db.profiles[0]?.lastSyncRequestedAt).toEqual(NOW);
  });

  it("nekar en ny hämtning inom fem minuter och säger hur länge man får vänta", async () => {
    db.profiles.push({
      id: "p1",
      userId: "u1",
      lastSyncRequestedAt: minutesAgo(2),
    });

    await expect(claimManualSync("u1", "p1", NOW)).resolves.toEqual({
      status: "too-soon",
      retryInMinutes: 3,
    });
    expect(db.profiles[0]?.lastSyncRequestedAt).toEqual(minutesAgo(2));
  });

  it("släpper igenom igen efter fem minuter", async () => {
    db.profiles.push({
      id: "p1",
      userId: "u1",
      lastSyncRequestedAt: minutesAgo(5),
    });

    await expect(claimManualSync("u1", "p1", NOW)).resolves.toEqual({
      status: "ok",
    });
  });

  it("släpper bara igenom ett av två samtidiga klick", async () => {
    db.profiles.push({ id: "p1", userId: "u1", lastSyncRequestedAt: null });

    const results = await Promise.all([
      claimManualSync("u1", "p1", NOW),
      claimManualSync("u1", "p1", NOW),
    ]);

    expect(results.map((r) => r.status).sort()).toEqual(["ok", "too-soon"]);
  });

  it("kan inte användas på någon annans profil", async () => {
    db.profiles.push({ id: "p1", userId: "u1", lastSyncRequestedAt: null });

    await expect(claimManualSync("u2", "p1", NOW)).resolves.toEqual({
      status: "not-found",
    });
    expect(db.profiles[0]?.lastSyncRequestedAt).toBeNull();
  });
});
