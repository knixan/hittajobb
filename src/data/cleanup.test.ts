import { beforeEach, describe, expect, it, vi } from "vitest";

type FakeJob = {
  id: string;
  lastSeenAt: Date;
  expiresAt: Date | null;
};
type FakeMatch = {
  jobId: string;
  progress: "UNREAD" | "READ" | "INTERESTED" | "APPLIED" | "DISMISSED";
  hiddenAt: Date | null;
};
type FakeAiRequest = { id: string; createdAt: Date };

type DateFilter = { lt?: Date };
type JobWhere = {
  OR?: Array<{ expiresAt?: DateFilter; lastSeenAt?: DateFilter }>;
  lastSeenAt?: DateFilter;
  matches?: { none: object };
};

// En liten databas i minnet som tolkar villkoren som städningen använder.
const db = vi.hoisted(() => ({
  jobs: [] as FakeJob[],
  matches: [] as FakeMatch[],
  aiRequests: [] as FakeAiRequest[],
  rateLimits: [] as Array<{ key: string; lastRequest: bigint }>,
}));

function before(value: Date | null, filter?: DateFilter) {
  if (!filter?.lt) return true;
  return value !== null && value < filter.lt;
}

function jobMatches(job: FakeJob, where: JobWhere) {
  if (where.OR) {
    const any = where.OR.some(
      (clause) =>
        (clause.expiresAt === undefined ||
          before(job.expiresAt, clause.expiresAt)) &&
        (clause.lastSeenAt === undefined ||
          before(job.lastSeenAt, clause.lastSeenAt)),
    );
    if (!any) return false;
  }
  if (where.lastSeenAt && !before(job.lastSeenAt, where.lastSeenAt)) {
    return false;
  }
  if (where.matches?.none && db.matches.some((m) => m.jobId === job.id)) {
    return false;
  }
  return true;
}

function removeWhere<T>(rows: T[], predicate: (row: T) => boolean) {
  const kept = rows.filter((row) => !predicate(row));
  const count = rows.length - kept.length;
  rows.splice(0, rows.length, ...kept);
  return { count };
}

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    jobMatch: {
      deleteMany: async ({
        where,
      }: {
        where: { hiddenAt: { not: null }; job: JobWhere };
      }) =>
        removeWhere(db.matches, (match) => {
          if (match.hiddenAt === null) return false;
          const job = db.jobs.find((j) => j.id === match.jobId);
          return job !== undefined && jobMatches(job, where.job);
        }),
    },
    job: {
      deleteMany: async ({ where }: { where: JobWhere }) =>
        removeWhere(db.jobs, (job) => jobMatches(job, where)),
    },
    rateLimit: {
      deleteMany: async ({
        where,
      }: {
        where: { lastRequest: { lt: bigint } };
      }) =>
        removeWhere(
          db.rateLimits,
          (row) => row.lastRequest < where.lastRequest.lt,
        ),
    },
    aiRequest: {
      deleteMany: async ({ where }: { where: { createdAt: DateFilter } }) =>
        removeWhere(db.aiRequests, (row) =>
          before(row.createdAt, where.createdAt),
        ),
    },
  },
}));

import { cleanupOldData } from "./cleanup";

const NOW = new Date("2026-12-07T05:00:00Z");
const daysAgo = (days: number) =>
  new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000);

function job(
  id: string,
  lastSeenDaysAgo: number,
  expiresAt: Date | null = null,
) {
  db.jobs.push({ id, lastSeenAt: daysAgo(lastSeenDaysAgo), expiresAt });
}

function match(
  jobId: string,
  progress: FakeMatch["progress"],
  hiddenAt: Date | null = null,
) {
  db.matches.push({ jobId, progress, hiddenAt });
}

describe("städning av gamla jobb och AI-anrop", () => {
  beforeEach(() => {
    db.jobs.length = 0;
    db.matches.length = 0;
    db.aiRequests.length = 0;
    db.rateLimits.length = 0;
  });

  it("raderar borttagna matchningar när annonsen inte setts på 30 dagar", async () => {
    job("gammal", 31);
    match("gammal", "UNREAD", daysAgo(40));

    const result = await cleanupOldData(NOW);

    expect(db.matches).toEqual([]);
    expect(result.hiddenMatches).toBe(1);
  });

  it("raderar borttagna matchningar när annonsen har gått ut", async () => {
    job("utgangen", 1, daysAgo(1));
    match("utgangen", "READ", daysAgo(2));

    await cleanupOldData(NOW);

    expect(db.matches).toEqual([]);
  });

  it("sparar nyligen borttagna jobb vars annons fortfarande finns", async () => {
    job("aktiv", 1, daysAgo(-10));
    match("aktiv", "UNREAD", daysAgo(0));

    const result = await cleanupOldData(NOW);

    expect(db.matches).toHaveLength(1);
    expect(db.jobs).toHaveLength(1);
    expect(result).toEqual({
      hiddenMatches: 0,
      jobs: 0,
      aiRequests: 0,
      rateLimits: 0,
    });
  });

  it.each(["READ", "INTERESTED", "APPLIED", "DISMISSED"] as const)(
    "rör aldrig en matchning med status %s, inte heller dess annons",
    async (progress) => {
      job("historik", 200, daysAgo(150));
      match("historik", progress);

      await cleanupOldData(NOW);

      expect(db.matches).toHaveLength(1);
      expect(db.jobs.map((j) => j.id)).toEqual(["historik"]);
    },
  );

  it("raderar annonser utan matchningar som inte setts på 30 dagar", async () => {
    job("foraldralos-gammal", 31);
    job("foraldralos-ny", 5);

    const result = await cleanupOldData(NOW);

    expect(db.jobs.map((j) => j.id)).toEqual(["foraldralos-ny"]);
    expect(result.jobs).toBe(1);
  });

  it("raderar annonsen i samma körning när den bara hade en borttagen matchning", async () => {
    job("bara-dold", 45);
    match("bara-dold", "UNREAD", daysAgo(50));

    const result = await cleanupOldData(NOW);

    expect(db.jobs).toEqual([]);
    expect(result).toMatchObject({ hiddenMatches: 1, jobs: 1 });
  });

  it("sparar en gammal annons som en annan profil fortfarande har kvar", async () => {
    job("delad", 60);
    match("delad", "UNREAD", daysAgo(61));
    match("delad", "INTERESTED");

    await cleanupOldData(NOW);

    expect(db.jobs).toHaveLength(1);
    expect(db.matches).toEqual([
      { jobId: "delad", progress: "INTERESTED", hiddenAt: null },
    ]);
  });

  it("raderar AI-anrop äldre än 30 dagar och sparar nyare", async () => {
    db.aiRequests.push(
      { id: "gammalt", createdAt: daysAgo(31) },
      { id: "nytt", createdAt: daysAgo(29) },
    );

    const result = await cleanupOldData(NOW);

    expect(db.aiRequests.map((r) => r.id)).toEqual(["nytt"]);
    expect(result.aiRequests).toBe(1);
  });

  it("raderar inloggningsspärrens räknare som inte använts på ett dygn", async () => {
    db.rateLimits.push(
      {
        key: "1.2.3.4/sign-in/email",
        lastRequest: BigInt(daysAgo(2).getTime()),
      },
      {
        key: "5.6.7.8/sign-in/email",
        lastRequest: BigInt(daysAgo(0.1).getTime()),
      },
    );

    const result = await cleanupOldData(NOW);

    expect(db.rateLimits.map((r) => r.key)).toEqual(["5.6.7.8/sign-in/email"]);
    expect(result.rateLimits).toBe(1);
  });
});
