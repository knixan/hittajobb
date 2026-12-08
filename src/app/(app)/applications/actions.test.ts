import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  count: vi.fn(),
  create: vi.fn(),
  updateMany: vi.fn(),
  findFirst: vi.fn(),
  delete: vi.fn(),
  matchUpdateMany: vi.fn(),
  requireUser: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/session", () => ({
  requireCurrentUserForMutation: mocks.requireUser,
}));
vi.mock("@/lib/prisma", () => {
  const prisma = {
    jobApplication: {
      count: mocks.count,
      create: mocks.create,
      updateMany: mocks.updateMany,
      findFirst: mocks.findFirst,
      delete: mocks.delete,
    },
    jobMatch: { updateMany: mocks.matchUpdateMany },
    $transaction: (fn: (tx: unknown) => unknown) => fn(prisma),
  };
  return { prisma };
});

import {
  addJobApplicationAction,
  deleteJobApplicationAction,
  setJobApplicationStatusAction,
  updateJobApplicationAction,
} from "@/app/(app)/applications/actions";

const idle = { status: "idle", message: "" } as const;

function applicationForm(values: Record<string, string> = {}) {
  const formData = new FormData();
  const all = {
    title: "Frontendutvecklare",
    company: "Exempelbolaget AB",
    appliedAt: "2026-12-01",
    location: "Malmö",
    url: "",
    status: "Skickad",
    notes: "",
    ...values,
  };
  for (const [key, value] of Object.entries(all)) formData.set(key, value);
  return formData;
}

describe("Actions för sökta jobb", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireUser.mockResolvedValue({ id: "user-1" });
    mocks.count.mockResolvedValue(0);
    mocks.create.mockResolvedValue({ id: "app-1" });
    mocks.updateMany.mockResolvedValue({ count: 1 });
  });

  it("sparar en egen ansökan på den inloggade användaren", async () => {
    const result = await addJobApplicationAction(idle, applicationForm());

    expect(result.status).toBe("success");
    expect(mocks.create).toHaveBeenCalledWith({
      data: {
        userId: "user-1",
        title: "Frontendutvecklare",
        company: "Exempelbolaget AB",
        appliedAt: new Date("2026-12-01T12:00:00.000Z"),
        location: "Malmö",
        url: null,
        status: "Skickad",
        notes: null,
      },
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/applications");
  });

  it("ger tillbaka det skickade och rör inte databasen vid fel", async () => {
    const result = await addJobApplicationAction(
      idle,
      applicationForm({ title: "" }),
    );

    expect(result).toMatchObject({
      status: "error",
      message: "Fyll i jobbtiteln.",
      values: { company: "Exempelbolaget AB", location: "Malmö" },
    });
    expect(mocks.requireUser).not.toHaveBeenCalled();
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("stoppar vid 1 000 ansökningar", async () => {
    mocks.count.mockResolvedValue(1000);

    const result = await addJobApplicationAction(idle, applicationForm());

    expect(result.status).toBe("error");
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("läcker inte databasfel till klienten", async () => {
    mocks.create.mockRejectedValue(new Error("P2002 hemligt databasfel"));

    const result = await addJobApplicationAction(idle, applicationForm());

    expect(result.status).toBe("error");
    expect(result.message).not.toContain("P2002");
  });

  it("ändrar bara användarens egen ansökan", async () => {
    const formData = applicationForm({ appliedAt: "2026-11-20" });
    formData.set("id", "app-1");

    const result = await updateJobApplicationAction(idle, formData);

    expect(result.status).toBe("success");
    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: { id: "app-1", userId: "user-1" },
      data: expect.objectContaining({
        appliedAt: new Date("2026-11-20T12:00:00.000Z"),
      }),
    });
  });

  it("säger till när ansökan inte finns (eller är någon annans)", async () => {
    mocks.updateMany.mockResolvedValue({ count: 0 });
    const formData = applicationForm();
    formData.set("id", "annans");

    const result = await updateJobApplicationAction(idle, formData);

    expect(result).toMatchObject({
      status: "error",
      message: "Ansökan finns inte längre.",
    });
  });

  it("tar bort en ansökan från appen och ändrar jobbet till Intressant", async () => {
    mocks.findFirst.mockResolvedValue({ id: "app-1", jobId: "job-1" });
    const formData = new FormData();
    formData.set("id", "app-1");

    await deleteJobApplicationAction(formData);

    expect(mocks.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "app-1", userId: "user-1" } }),
    );
    expect(mocks.delete).toHaveBeenCalledWith({ where: { id: "app-1" } });
    expect(mocks.matchUpdateMany).toHaveBeenCalledWith({
      where: {
        jobId: "job-1",
        searchProfile: { userId: "user-1" },
        progress: "APPLIED",
      },
      data: { progress: "INTERESTED" },
    });
  });

  it("tar bort en egen ansökan utan att röra jobblistan", async () => {
    mocks.findFirst.mockResolvedValue({ id: "app-2", jobId: null });
    const formData = new FormData();
    formData.set("id", "app-2");

    await deleteJobApplicationAction(formData);

    expect(mocks.delete).toHaveBeenCalled();
    expect(mocks.matchUpdateMany).not.toHaveBeenCalled();
  });

  it("gör inget med någon annans ansökan", async () => {
    mocks.findFirst.mockResolvedValue(null);
    const formData = new FormData();
    formData.set("id", "annans");

    await deleteJobApplicationAction(formData);

    expect(mocks.delete).not.toHaveBeenCalled();
  });

  it("byter status på användarens egen ansökan", async () => {
    const formData = new FormData();
    formData.set("id", "app-1");
    formData.set("status", "Intervju");

    await setJobApplicationStatusAction(formData);

    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: { id: "app-1", userId: "user-1" },
      data: { status: "Intervju" },
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/applications");
  });

  it("tar bort statusen när Ingen status väljs", async () => {
    const formData = new FormData();
    formData.set("id", "app-1");
    formData.set("status", "");

    await setJobApplicationStatusAction(formData);

    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: { id: "app-1", userId: "user-1" },
      data: { status: null },
    });
  });

  it("vägrar en för lång status utan att röra databasen", async () => {
    const formData = new FormData();
    formData.set("id", "app-1");
    formData.set("status", "x".repeat(61));

    await setJobApplicationStatusAction(formData);

    expect(mocks.requireUser).not.toHaveBeenCalled();
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });
});
