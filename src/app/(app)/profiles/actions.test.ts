import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  findFirst: vi.fn(),
  update: vi.fn(),
  deleteMany: vi.fn(),
  updateMany: vi.fn(),
  requireUser: vi.fn(),
  revalidatePath: vi.fn(),
  jobSourceUpsert: vi.fn(),
  profileSourceDeleteMany: vi.fn(),
  profileSourceCreateMany: vi.fn(),
  $transaction: vi.fn(),
  syncProfileSources: vi.fn(),
  redirect: vi.fn(),
  matchDeleteMany: vi.fn(),
  count: vi.fn(),
  claimManualSync: vi.fn(),
  claimUserSync: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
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
vi.mock("@/data/sync-throttle", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/data/sync-throttle")>()),
  claimManualSync: mocks.claimManualSync,
  claimUserSync: mocks.claimUserSync,
}));
vi.mock("@/integrations/shared/sync-registry", () => ({
  syncProfileSources: mocks.syncProfileSources,
}));
vi.mock("@/lib/session", () => ({
  requireCurrentUserForMutation: mocks.requireUser,
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    searchProfile: {
      create: mocks.create,
      count: mocks.count,
      findFirst: mocks.findFirst,
      update: mocks.update,
      deleteMany: mocks.deleteMany,
      updateMany: mocks.updateMany,
    },
    jobSource: { upsert: mocks.jobSourceUpsert },
    searchProfileSource: {
      deleteMany: mocks.profileSourceDeleteMany,
      createMany: mocks.profileSourceCreateMany,
    },
    jobMatch: { deleteMany: mocks.matchDeleteMany },
    $transaction: mocks.$transaction,
  },
}));

import {
  deleteSearchProfileAction,
  saveSearchProfileAction,
  setSearchProfileActiveAction,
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
    mocks.count.mockResolvedValue(0);
    mocks.claimManualSync.mockResolvedValue({ status: "ok" });
    mocks.claimUserSync.mockResolvedValue({ status: "ok" });
  });

  it("assigns a new profile to the authenticated user", async () => {
    const formData = validFormData();
    const result = await saveSearchProfileAction(
      { status: "idle", message: "" },
      formData,
    );

    expect(result.status).toBe("success");
    expect(mocks.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ userId: "user-1" }),
      }),
    );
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

  it("pausar bara användarens egen profil", async () => {
    const formData = new FormData();
    formData.set("id", "cm12345678901234567890123");
    formData.set("active", "false");

    await setSearchProfileActiveAction(formData);

    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: { id: "cm12345678901234567890123", userId: "user-1" },
      data: { active: false },
    });
  });

  it("ignorerar ett ogiltigt värde för aktiv", async () => {
    const formData = new FormData();
    formData.set("id", "cm12345678901234567890123");
    formData.set("active", "kanske");

    await setSearchProfileActiveAction(formData);

    expect(mocks.requireUser).not.toHaveBeenCalled();
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });

  it("avvisar Remote som plats", async () => {
    const formData = validFormData();
    formData.set("locations", "Stockholm, Remote");

    const result = await saveSearchProfileAction(
      { status: "idle", message: "" },
      formData,
    );

    expect(result.status).toBe("error");
    expect(result.message).toContain("Arbetsformer");
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("hämtar jobb och visar dem när profilen skapas från sökprofilsformuläret", async () => {
    mocks.syncProfileSources.mockResolvedValue({ sources: [] });
    const formData = validFormData();
    formData.set("openJobs", "true");

    await saveSearchProfileAction({ status: "idle", message: "" }, formData);

    expect(mocks.syncProfileSources).toHaveBeenCalledWith(
      "user-1",
      "profile-1",
    );
    expect(mocks.redirect).toHaveBeenCalledWith("/dashboard?profile=profile-1");
  });

  it("skapar profilen även om hämtningen misslyckas", async () => {
    mocks.syncProfileSources.mockRejectedValue(new Error("Nätverksfel"));
    const formData = validFormData();
    formData.set("openJobs", "true");

    await saveSearchProfileAction({ status: "idle", message: "" }, formData);

    expect(mocks.create).toHaveBeenCalled();
    expect(mocks.redirect).toHaveBeenCalledWith("/dashboard?profile=profile-1");
  });

  it("hämtar inte jobb för profiler från CV-förslag", async () => {
    await saveSearchProfileAction(
      { status: "idle", message: "" },
      validFormData(),
    );

    expect(mocks.syncProfileSources).not.toHaveBeenCalled();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("returns a warning without leaking errors when one source fails", async () => {
    mocks.syncProfileSources.mockResolvedValue({
      sources: [
        {
          slug: "platsbanken",
          ok: true,
          saved: 2,
          new: 2,
          hidden: 0,
          excluded: 0,
        },
        { slug: "itjobb", ok: false, error: "Internt fel från extern källa" },
      ],
    });
    const formData = new FormData();
    formData.set("id", "cm12345678901234567890123");

    const result = await syncSearchProfileAction(
      { status: "idle", message: "" },
      formData,
    );

    expect(result).toEqual({
      status: "warning",
      message:
        "2 nya jobb. 2 hittades från 1 av 2 källor. Kunde inte nå: ITjobb.se.",
    });
    expect(result.message).not.toContain("Internt fel");
  });

  it("nekar en ny sökprofil när användaren redan har tio", async () => {
    mocks.count.mockResolvedValue(10);

    const result = await saveSearchProfileAction(
      { status: "idle", message: "" },
      validFormData(),
    );

    expect(result.status).toBe("error");
    expect(result.message).toContain("högst 10 sökprofiler");
    expect(mocks.count).toHaveBeenCalledWith({ where: { userId: "user-1" } });
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("låter en användare med tio profiler redigera dem", async () => {
    mocks.count.mockResolvedValue(10);
    const formData = validFormData();
    formData.set("id", "cm12345678901234567890123");

    await saveSearchProfileAction({ status: "idle", message: "" }, formData);

    expect(mocks.$transaction).toHaveBeenCalled();
  });

  it("räknar hämtningen vid skapandet som en manuell hämtning", async () => {
    mocks.syncProfileSources.mockResolvedValue({ sources: [] });
    const formData = validFormData();
    formData.set("openJobs", "true");

    await saveSearchProfileAction({ status: "idle", message: "" }, formData);

    expect(mocks.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          lastSyncRequestedAt: expect.any(Date),
        }),
      }),
    );
  });

  it("hämtar inte jobb igen inom spärrtiden", async () => {
    mocks.claimManualSync.mockResolvedValue({
      status: "too-soon",
      retryInMinutes: 3,
    });
    const formData = new FormData();
    formData.set("id", "cm12345678901234567890123");

    const result = await syncSearchProfileAction(
      { status: "idle", message: "" },
      formData,
    );

    expect(result).toEqual({
      status: "throttled",
      message: "Jobben hämtades nyss. Försök igen om 3 minuter.",
    });
    expect(mocks.claimManualSync).toHaveBeenCalledWith(
      "user-1",
      "cm12345678901234567890123",
    );
    expect(mocks.syncProfileSources).not.toHaveBeenCalled();
  });

  it("sparar ett tömt erfarenhetskrav som null vid redigering", async () => {
    const formData = validFormData();
    formData.set("id", "cm12345678901234567890123");
    formData.set("maxExperienceYears", "");

    await saveSearchProfileAction({ status: "idle", message: "" }, formData);

    expect(mocks.update).toHaveBeenCalledWith({
      where: { id: "cm12345678901234567890123" },
      data: expect.objectContaining({ maxExperienceYears: null }),
    });
  });

  it("skapar profilen utan att hämta när timgränsen är nådd", async () => {
    mocks.claimUserSync.mockResolvedValue({
      status: "limited",
      retryInMinutes: 20,
    });
    const formData = validFormData();
    formData.set("openJobs", "true");

    await saveSearchProfileAction({ status: "idle", message: "" }, formData);

    expect(mocks.claimUserSync).toHaveBeenCalledWith("user-1");
    expect(mocks.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ lastSyncRequestedAt: null }),
      }),
    );
    expect(mocks.syncProfileSources).not.toHaveBeenCalled();
    expect(mocks.redirect).toHaveBeenCalledWith("/dashboard?profile=profile-1");
  });

  it("räknar inte timgränsen för profiler från CV-förslag", async () => {
    await saveSearchProfileAction(
      { status: "idle", message: "" },
      validFormData(),
    );

    expect(mocks.claimUserSync).not.toHaveBeenCalled();
  });

  it("spärrar Hämta jobb när användaren hämtat för många gånger", async () => {
    mocks.claimUserSync.mockResolvedValue({
      status: "limited",
      retryInMinutes: 1,
    });
    const formData = new FormData();
    formData.set("id", "cm12345678901234567890123");

    const result = await syncSearchProfileAction(
      { status: "idle", message: "" },
      formData,
    );

    expect(result).toEqual({
      status: "throttled",
      message:
        "Du har hämtat jobb många gånger den senaste timmen. Försök igen om 1 minut.",
    });
    expect(mocks.claimUserSync).toHaveBeenCalledWith("user-1");
    expect(mocks.syncProfileSources).not.toHaveBeenCalled();
  });

  it("förbrukar inte timgränsen när profilen hämtades nyss", async () => {
    mocks.claimManualSync.mockResolvedValue({
      status: "too-soon",
      retryInMinutes: 3,
    });
    const formData = new FormData();
    formData.set("id", "cm12345678901234567890123");

    await syncSearchProfileAction({ status: "idle", message: "" }, formData);

    expect(mocks.claimUserSync).not.toHaveBeenCalled();
  });

  it("säger att profilen inte finns när den tillhör någon annan", async () => {
    mocks.claimManualSync.mockResolvedValue({ status: "not-found" });
    const formData = new FormData();
    formData.set("id", "cm12345678901234567890123");

    const result = await syncSearchProfileAction(
      { status: "idle", message: "" },
      formData,
    );

    expect(result.status).toBe("error");
    expect(mocks.syncProfileSources).not.toHaveBeenCalled();
  });
});

function validFormData() {
  const formData = new FormData();
  formData.set("name", "Frontend");
  formData.set("roles", "Frontendutvecklare");
  formData.set("keywords", "React, TypeScript");
  formData.set("locations", "Stockholm, Uppsala");
  formData.append("workplaceTypes", "REMOTE");
  formData.append("sourceSlugs", "platsbanken");
  formData.set("active", "true");
  return formData;
}
