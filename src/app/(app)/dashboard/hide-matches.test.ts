import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  updateMany: vi.fn(),
  deleteMany: vi.fn(),
  syncApplication: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/session", () => ({
  requireCurrentUserForMutation: vi.fn().mockResolvedValue({ id: "user-1" }),
}));
vi.mock("@/lib/prisma", () => {
  const prisma = {
    jobMatch: { updateMany: mocks.updateMany, deleteMany: mocks.deleteMany },
    $transaction: (fn: (tx: unknown) => unknown) => fn(prisma),
  };
  return { prisma };
});
vi.mock("@/data/job-applications", () => ({
  syncApplicationForProgress: mocks.syncApplication,
}));

import {
  clearNewMatchesAction,
  deleteMatchAction,
  markJobOpenedAction,
  restoreAllMatchesAction,
  restoreMatchAction,
  setJobProgressAction,
  undoClearMatchesAction,
} from "@/app/(app)/dashboard/actions";

const jobId = "cm1234567890abcdefghijklmn";
const searchProfileId = "cm1234567890abcdefghijklmo";

function formData(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe("ta bort och rensa jobb", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.updateMany.mockResolvedValue({ count: 0 });
  });

  it("döljer ett borttaget jobb i stället för att radera det", async () => {
    await deleteMatchAction(formData({ jobId, searchProfileId }));

    expect(mocks.deleteMany).not.toHaveBeenCalled();
    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: {
        jobId,
        searchProfileId,
        searchProfile: { userId: "user-1" },
      },
      data: { hiddenAt: expect.any(Date) },
    });
  });

  it("rensar bara nya och lästa jobb", async () => {
    await clearNewMatchesAction(formData({ searchProfileId }));

    expect(mocks.deleteMany).not.toHaveBeenCalled();
    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: expect.objectContaining({
        hiddenAt: null,
        filterExcluded: false,
        progress: { in: ["UNREAD", "READ"] },
        searchProfileId,
        searchProfile: { userId: "user-1" },
        // Utan filter: inga villkor på jobbet utöver att det inte gått ut.
        job: {},
      }),
      data: { hiddenAt: expect.any(Date) },
    });
  });

  it("ignorerar ogiltiga filter, precis som dashboarden", async () => {
    await clearNewMatchesAction(
      formData({ searchProfileId, source: "<script>", workplace: "MARS" }),
    );

    const { where } = mocks.updateMany.mock.calls[0]![0] as {
      where: { job: unknown; AND: unknown[] };
    };
    expect(where.job).toEqual({});
    expect(where.AND).toHaveLength(1);
  });

  it("rensar bara jobben som syns med dashboardens filter", async () => {
    await clearNewMatchesAction(
      formData({
        searchProfileId,
        q: "React",
        location: "Malmö",
        source: "platsbanken",
        workplace: "REMOTE",
      }),
    );

    const { where } = mocks.updateMany.mock.calls[0]![0] as {
      where: Record<string, unknown>;
    };
    expect(where).toMatchObject({
      hiddenAt: null,
      filterExcluded: false,
      progress: { in: ["UNREAD", "READ"] },
      searchProfileId,
      searchProfile: { userId: "user-1" },
      job: {
        OR: [
          { title: { contains: "React", mode: "insensitive" } },
          { company: { contains: "React", mode: "insensitive" } },
        ],
        location: { contains: "Malmö", mode: "insensitive" },
        source: { slug: "platsbanken" },
      },
    });
    expect(JSON.stringify(where)).toContain('"workplaceType":"REMOTE"');
  });

  it("ger antal och tidsstämpel så att rensningen kan ångras", async () => {
    mocks.updateMany.mockResolvedValue({ count: 164 });

    const result = await clearNewMatchesAction(formData({ searchProfileId }));

    const { data } = mocks.updateMany.mock.calls[0]![0] as {
      data: { hiddenAt: Date };
    };
    expect(result).toEqual({
      status: "success",
      count: 164,
      hiddenAt: data.hiddenAt.toISOString(),
    });
  });

  it("rensar inget med ogiltigt profil-id", async () => {
    const result = await clearNewMatchesAction(
      formData({ searchProfileId: "x" }),
    );

    expect(result.status).toBe("error");
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });

  it("ångrar bara jobben från just den rensningen, på egen profil", async () => {
    const hiddenAt = "2026-12-06T10:51:12.345Z";

    const result = await undoClearMatchesAction(
      formData({ searchProfileId, hiddenAt }),
    );

    expect(result).toEqual({ status: "success" });
    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: {
        searchProfileId,
        searchProfile: { userId: "user-1" },
        hiddenAt: new Date(hiddenAt),
      },
      data: { hiddenAt: null },
    });
  });

  it("ångrar inget med en ogiltig tidsstämpel och säger det", async () => {
    const result = await undoClearMatchesAction(
      formData({ searchProfileId, hiddenAt: "igår" }),
    );

    expect(result.status).toBe("error");
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });

  it("tar tillbaka ett borttaget jobb på egen profil", async () => {
    await restoreMatchAction(formData({ jobId, searchProfileId }));

    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: { jobId, searchProfileId, searchProfile: { userId: "user-1" } },
      data: { hiddenAt: null },
    });
  });

  it("tar tillbaka alla borttagna jobb som syns med filtret", async () => {
    await restoreAllMatchesAction(
      formData({ searchProfileId, source: "platsbanken" }),
    );

    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: expect.objectContaining({
        searchProfileId,
        searchProfile: { userId: "user-1" },
        hiddenAt: { not: null },
        job: { source: { slug: "platsbanken" } },
      }),
      data: { hiddenAt: null },
    });
  });

  it("gör inget med ogiltiga id:n", async () => {
    await deleteMatchAction(formData({ jobId: "x", searchProfileId }));

    expect(mocks.updateMany).not.toHaveBeenCalled();
  });

  it("sätter användarens status på egen matchning", async () => {
    mocks.updateMany.mockResolvedValue({ count: 1 });

    await setJobProgressAction(
      formData({ jobId, searchProfileId, progress: "DISMISSED" }),
    );

    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: { jobId, searchProfileId, searchProfile: { userId: "user-1" } },
      data: { progress: "DISMISSED" },
    });
    expect(mocks.syncApplication).toHaveBeenCalledWith(expect.anything(), {
      userId: "user-1",
      jobId,
      progress: "DISMISSED",
    });
  });

  it("rör inte Sökta jobb när matchningen inte är användarens", async () => {
    mocks.updateMany.mockResolvedValue({ count: 0 });

    await setJobProgressAction(
      formData({ jobId, searchProfileId, progress: "APPLIED" }),
    );

    expect(mocks.syncApplication).not.toHaveBeenCalled();
  });

  it("vägrar en okänd status", async () => {
    await setJobProgressAction(
      formData({ jobId, searchProfileId, progress: "STARRED" }),
    );

    expect(mocks.updateMany).not.toHaveBeenCalled();
  });

  it("markerar bara nya jobb som lästa när annonsen öppnas", async () => {
    await markJobOpenedAction(formData({ jobId, searchProfileId }));

    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: {
        jobId,
        searchProfileId,
        searchProfile: { userId: "user-1" },
        progress: "UNREAD",
      },
      data: { progress: "READ" },
    });
  });
});
