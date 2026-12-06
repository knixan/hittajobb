import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  updateMany: vi.fn(),
  deleteMany: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/session", () => ({
  requireCurrentUserForMutation: vi.fn().mockResolvedValue({ id: "user-1" }),
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    jobMatch: { updateMany: mocks.updateMany, deleteMany: mocks.deleteMany },
  },
}));

import {
  clearNewMatchesAction,
  deleteMatchAction,
  markJobOpenedAction,
  setJobProgressAction,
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

  it("gör inget med ogiltiga id:n", async () => {
    await deleteMatchAction(formData({ jobId: "x", searchProfileId }));

    expect(mocks.updateMany).not.toHaveBeenCalled();
  });

  it("sätter användarens status på egen matchning", async () => {
    await setJobProgressAction(
      formData({ jobId, searchProfileId, progress: "DISMISSED" }),
    );

    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: { jobId, searchProfileId, searchProfile: { userId: "user-1" } },
      data: { progress: "DISMISSED" },
    });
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
