import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  findFirst: vi.fn(),
  update: vi.fn(),
  deleteMany: vi.fn(),
  requireUser: vi.fn(),
  revalidatePath: vi.fn(),
  jobSourceUpsert: vi.fn(),
  profileSourceDeleteMany: vi.fn(),
  profileSourceCreateMany: vi.fn(),
  $transaction: vi.fn(),
  getSyncer: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/integrations/itjobb/sync", () => ({
  syncItjobbForProfile: vi.fn(),
}));
vi.mock("@/integrations/kommun/sync", () => ({
  syncMunicipalitiesForProfile: vi.fn(),
}));
vi.mock("@/integrations/platsbanken/sync", () => ({
  syncPlatsbankenForProfile: vi.fn(),
}));
vi.mock("@/integrations/teamtailor/sync", () => ({
  syncTeamtailorForProfile: vi.fn(),
}));
vi.mock("@/integrations/vakanser/sync", () => ({
  syncVakanserForProfile: vi.fn(),
}));
vi.mock("@/integrations/shared/sync-registry", () => ({
  getSyncer: mocks.getSyncer,
}));
vi.mock("@/lib/session", () => ({
  requireCurrentUserForMutation: mocks.requireUser,
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    searchProfile: {
      create: mocks.create,
      findFirst: mocks.findFirst,
      update: mocks.update,
      deleteMany: mocks.deleteMany,
    },
    jobSource: { upsert: mocks.jobSourceUpsert },
    searchProfileSource: {
      deleteMany: mocks.profileSourceDeleteMany,
      createMany: mocks.profileSourceCreateMany,
    },
    $transaction: mocks.$transaction,
  },
}));

import {
  deleteSearchProfileAction,
  saveSearchProfileAction,
  syncSearchProfileAction,
} from "@/app/(app)/profiles/actions";

describe("search profile actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireUser.mockResolvedValue({ id: "user-1" });
    mocks.create.mockResolvedValue({ id: "profile-1" });
    mocks.deleteMany.mockResolvedValue({ count: 1 });
    mocks.jobSourceUpsert.mockResolvedValue({ id: "source-1" });
    mocks.findFirst.mockResolvedValue({ id: "cm12345678901234567890123" });
    mocks.$transaction.mockResolvedValue([]);
  });

  it("assigns a new profile to the authenticated user", async () => {
    const formData = validFormData();
    const result = await saveSearchProfileAction(
      { status: "idle", message: "" },
      formData,
    );

    expect(result.status).toBe("success");
    expect(mocks.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ userId: "user-1" }),
    });
  });

  it("scopes updates to the authenticated owner", async () => {
    const formData = validFormData();
    formData.set("id", "cm12345678901234567890123");

    await saveSearchProfileAction({ status: "idle", message: "" }, formData);

    expect(mocks.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "cm12345678901234567890123", userId: "user-1" },
      }),
    );
    expect(mocks.$transaction).toHaveBeenCalled();
  });

  it("scopes deletion to the authenticated owner", async () => {
    const formData = new FormData();
    formData.set("id", "cm12345678901234567890123");

    await deleteSearchProfileAction(formData);

    expect(mocks.deleteMany).toHaveBeenCalledWith({
      where: { id: "cm12345678901234567890123", userId: "user-1" },
    });
  });

  it("returns a warning without leaking errors when one source fails", async () => {
    const successfulSync = vi.fn().mockResolvedValue({ fetched: 2, saved: 2 });
    const failedSync = vi
      .fn()
      .mockRejectedValue(new Error("Internt fel från extern källa"));
    mocks.findFirst.mockResolvedValue({
      sources: [
        { jobSource: { slug: "platsbanken" } },
        { jobSource: { slug: "vakanser" } },
      ],
    });
    mocks.getSyncer.mockImplementation((slug) =>
      slug === "platsbanken" ? successfulSync : failedSync,
    );
    const formData = new FormData();
    formData.set("id", "cm12345678901234567890123");

    const result = await syncSearchProfileAction(
      { status: "idle", message: "" },
      formData,
    );

    expect(result).toEqual({
      status: "warning",
      message:
        "2 jobb hämtades från 1 av 2 källor. Kunde inte nå: Vakanser.se.",
    });
    expect(result.message).not.toContain("Internt fel");
  });
});

function validFormData() {
  const formData = new FormData();
  formData.set("name", "Frontend");
  formData.set("roles", "Frontendutvecklare");
  formData.set("keywords", "React, TypeScript");
  formData.set("locations", "Stockholm, Remote");
  formData.append("workplaceTypes", "REMOTE");
  formData.append("sourceSlugs", "platsbanken");
  formData.set("active", "true");
  return formData;
}
