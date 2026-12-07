import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  revalidatePath: vi.fn(),
  headers: vi.fn(),
  findUnique: vi.fn(),
  removeUser: vi.fn(),
  banUser: vi.fn(),
  unbanUser: vi.fn(),
  revokeUserSessions: vi.fn(),
  setRole: vi.fn(),
  syncDueProfiles: vi.fn(),
  cleanupOldData: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("next/headers", () => ({ headers: mocks.headers }));
vi.mock("@/lib/session", () => ({
  requireAdminForMutation: mocks.requireAdmin,
}));
vi.mock("@/lib/prisma", () => ({
  prisma: { user: { findUnique: mocks.findUnique } },
}));
vi.mock("@/lib/auth", () => ({
  auth: {
    api: {
      removeUser: mocks.removeUser,
      banUser: mocks.banUser,
      unbanUser: mocks.unbanUser,
      revokeUserSessions: mocks.revokeUserSessions,
      setRole: mocks.setRole,
    },
  },
}));
vi.mock("@/data/cleanup", () => ({ cleanupOldData: mocks.cleanupOldData }));
vi.mock("@/integrations/shared/sync-due-profiles", () => ({
  syncDueProfiles: mocks.syncDueProfiles,
}));

import {
  banUserAction,
  deleteUserAction,
  revokeUserSessionsAction,
  setAdminRoleAction,
  syncAllProfilesAction,
  unbanUserAction,
} from "@/app/(app)/admin/actions";

const idle = { status: "idle" as const, message: "" };
const requestHeaders = new Headers({ cookie: "session=admin" });

function form(values: Record<string, string>) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(values)) formData.set(key, value);
  return formData;
}

describe("adminens åtgärder", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.requireAdmin.mockResolvedValue({ id: "admin-1", isAdmin: true });
    mocks.headers.mockResolvedValue(requestHeaders);
    mocks.findUnique.mockResolvedValue({ email: "anna@exempel.se" });
    mocks.cleanupOldData.mockResolvedValue({
      hiddenMatches: 0,
      jobs: 0,
      aiRequests: 0,
    });
  });

  it("validerar indata innan behörigheten kontrolleras", async () => {
    const result = await unbanUserAction(idle, form({ userId: "" }));

    expect(result.status).toBe("error");
    expect(mocks.requireAdmin).not.toHaveBeenCalled();
    expect(mocks.unbanUser).not.toHaveBeenCalled();
  });

  it("stoppar den som inte är admin", async () => {
    mocks.requireAdmin.mockRejectedValue(new Error("Du saknar behörighet."));

    await expect(
      banUserAction(idle, form({ userId: "user-2" })),
    ).rejects.toThrow("Du saknar behörighet.");
    await expect(syncAllProfilesAction()).rejects.toThrow();
    expect(mocks.banUser).not.toHaveBeenCalled();
    expect(mocks.syncDueProfiles).not.toHaveBeenCalled();
  });

  it.each([
    [
      "radera",
      () =>
        deleteUserAction(
          idle,
          form({ userId: "admin-1", confirmEmail: "admin@exempel.se" }),
        ),
    ],
    ["spärra", () => banUserAction(idle, form({ userId: "admin-1" }))],
    ["häva spärr", () => unbanUserAction(idle, form({ userId: "admin-1" }))],
    [
      "logga ut",
      () => revokeUserSessionsAction(idle, form({ userId: "admin-1" })),
    ],
    [
      "ta bort admin",
      () =>
        setAdminRoleAction(
          idle,
          form({ userId: "admin-1", makeAdmin: "false" }),
        ),
    ],
  ])("vägrar att %s det egna kontot", async (_name, run) => {
    const result = await run();

    expect(result).toEqual({
      status: "error",
      message: "Du kan inte ändra ditt eget konto här.",
    });
    for (const call of [
      mocks.removeUser,
      mocks.banUser,
      mocks.unbanUser,
      mocks.revokeUserSessions,
      mocks.setRole,
    ]) {
      expect(call).not.toHaveBeenCalled();
    }
  });

  it("raderar inte när e-postadressen inte stämmer", async () => {
    const result = await deleteUserAction(
      idle,
      form({ userId: "user-2", confirmEmail: "bo@exempel.se" }),
    );

    expect(result).toEqual({
      status: "error",
      message: "E-postadressen stämmer inte med kontot.",
    });
    expect(mocks.removeUser).not.toHaveBeenCalled();
  });

  it("raderar med adminens session när e-postadressen stämmer", async () => {
    const result = await deleteUserAction(
      idle,
      form({ userId: "user-2", confirmEmail: " Anna@Exempel.se " }),
    );

    expect(result.status).toBe("success");
    expect(mocks.removeUser).toHaveBeenCalledWith({
      body: { userId: "user-2" },
      headers: requestHeaders,
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/admin");
  });

  it("säger till när användaren redan är borta", async () => {
    mocks.findUnique.mockResolvedValue(null);

    const result = await deleteUserAction(
      idle,
      form({ userId: "user-2", confirmEmail: "anna@exempel.se" }),
    );

    expect(result.message).toBe("Användaren finns inte längre.");
    expect(mocks.removeUser).not.toHaveBeenCalled();
  });

  it("spärrar med anledning, och utan anledning används standardtexten", async () => {
    await banUserAction(idle, form({ userId: "user-2", reason: " Spam " }));
    expect(mocks.banUser).toHaveBeenLastCalledWith({
      body: { userId: "user-2", banReason: "Spam" },
      headers: requestHeaders,
    });

    await banUserAction(idle, form({ userId: "user-2" }));
    expect(mocks.banUser).toHaveBeenLastCalledWith({
      body: { userId: "user-2", banReason: undefined },
      headers: requestHeaders,
    });
  });

  it("ger och tar bort admin-rollen", async () => {
    await setAdminRoleAction(
      idle,
      form({ userId: "user-2", makeAdmin: "true" }),
    );
    expect(mocks.setRole).toHaveBeenLastCalledWith({
      body: { userId: "user-2", role: "admin" },
      headers: requestHeaders,
    });

    await setAdminRoleAction(
      idle,
      form({ userId: "user-2", makeAdmin: "false" }),
    );
    expect(mocks.setRole).toHaveBeenLastCalledWith({
      body: { userId: "user-2", role: "user" },
      headers: requestHeaders,
    });
  });

  it("visar aldrig better-auths eget felmeddelande", async () => {
    mocks.revokeUserSessions.mockRejectedValue(
      new Error("USER_NOT_FOUND: internal adapter failure"),
    );

    const result = await revokeUserSessionsAction(
      idle,
      form({ userId: "user-2" }),
    );

    expect(result).toEqual({
      status: "error",
      message: "Användaren kunde inte loggas ut. Försök igen.",
    });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("startar synken och sammanfattar den", async () => {
    mocks.syncDueProfiles.mockResolvedValue({
      synced: 2,
      skipped: 0,
      results: [
        {
          profileId: "p1",
          profileName: "A",
          source: "itjobb",
          saved: 5,
          error: null,
        },
      ],
    });

    const result = await syncAllProfilesAction();

    expect(result).toEqual({
      status: "success",
      message: "2 profiler synkade, 5 jobb sparade.",
    });
    expect(mocks.cleanupOldData).toHaveBeenCalled();
  });

  it("visar synkens resultat även när städningen misslyckas", async () => {
    mocks.syncDueProfiles.mockResolvedValue({
      synced: 0,
      skipped: 0,
      results: [],
    });
    mocks.cleanupOldData.mockRejectedValue(new Error("timeout"));

    const result = await syncAllProfilesAction();

    expect(result.status).not.toBe("error");
  });

  it("visar ett eget fel när synken kraschar", async () => {
    mocks.syncDueProfiles.mockRejectedValue(new Error("connection refused"));

    const result = await syncAllProfilesAction();

    expect(result).toEqual({
      status: "error",
      message: "Synken kunde inte köras. Försök igen.",
    });
  });
});
