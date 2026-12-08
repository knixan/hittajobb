import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { syncApplicationForProgress } from "@/data/job-applications";
import type { Prisma } from "@/generated/prisma/client";

const tx = {
  jobMatch: { findFirst: vi.fn(), count: vi.fn() },
  jobApplication: { upsert: vi.fn(), deleteMany: vi.fn() },
};
const client = tx as unknown as Prisma.TransactionClient;

const now = new Date("2026-12-08T10:00:00Z");
const job = {
  title: "Backendutvecklare",
  company: "Exempelbolaget AB",
  location: "Stockholm",
  url: "https://exempel.se/jobb/1",
};

describe("syncApplicationForProgress", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    tx.jobMatch.findFirst.mockResolvedValue({ job });
    tx.jobMatch.count.mockResolvedValue(0);
  });

  it("skapar en ansökan med annonsens uppgifter när jobbet blir Sökt", async () => {
    await syncApplicationForProgress(client, {
      userId: "user-1",
      jobId: "job-1",
      progress: "APPLIED",
      now,
    });

    expect(tx.jobMatch.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          jobId: "job-1",
          searchProfile: { userId: "user-1" },
          progress: "APPLIED",
        },
      }),
    );
    expect(tx.jobApplication.upsert).toHaveBeenCalledWith({
      where: { userId_jobId: { userId: "user-1", jobId: "job-1" } },
      create: {
        userId: "user-1",
        jobId: "job-1",
        fromApp: true,
        ...job,
        appliedAt: now,
      },
      // En befintlig ansökan (och ett rättat datum) skrivs aldrig över.
      update: {},
    });
  });

  it("skapar ingen ansökan för ett jobb användaren inte har", async () => {
    tx.jobMatch.findFirst.mockResolvedValue(null);

    await syncApplicationForProgress(client, {
      userId: "user-1",
      jobId: "job-1",
      progress: "APPLIED",
    });

    expect(tx.jobApplication.upsert).not.toHaveBeenCalled();
  });

  it("tar bort ansökan från appen när jobbet inte längre är Sökt", async () => {
    await syncApplicationForProgress(client, {
      userId: "user-1",
      jobId: "job-1",
      progress: "INTERESTED",
    });

    expect(tx.jobApplication.deleteMany).toHaveBeenCalledWith({
      where: { userId: "user-1", jobId: "job-1", fromApp: true },
    });
  });

  it("behåller ansökan när en annan sökprofil fortfarande har jobbet som Sökt", async () => {
    tx.jobMatch.count.mockResolvedValue(1);

    await syncApplicationForProgress(client, {
      userId: "user-1",
      jobId: "job-1",
      progress: "DISMISSED",
    });

    expect(tx.jobApplication.deleteMany).not.toHaveBeenCalled();
  });
});
