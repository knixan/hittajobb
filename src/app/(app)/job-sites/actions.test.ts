import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  count: vi.fn(),
  create: vi.fn(),
  deleteMany: vi.fn(),
  requireUser: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/session", () => ({
  requireCurrentUserForMutation: mocks.requireUser,
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    jobSiteLink: {
      count: mocks.count,
      create: mocks.create,
      deleteMany: mocks.deleteMany,
    },
  },
}));

import {
  addJobSiteLinkAction,
  deleteJobSiteLinkAction,
} from "@/app/(app)/job-sites/actions";

const idle = { status: "idle", message: "" } as const;

function linkFormData(name: string, url: string) {
  const formData = new FormData();
  formData.set("name", name);
  formData.set("url", url);
  return formData;
}

describe("Actions för egna jobbsidor", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireUser.mockResolvedValue({ id: "user-1" });
    mocks.count.mockResolvedValue(0);
    mocks.create.mockResolvedValue({ id: "link-1" });
    mocks.deleteMany.mockResolvedValue({ count: 1 });
  });

  it("sparar länken på den inloggade användaren", async () => {
    const result = await addJobSiteLinkAction(
      idle,
      linkFormData("Indeed", "https://se.indeed.com/jobs?q=fullstack"),
    );

    expect(result.status).toBe("success");
    expect(mocks.create).toHaveBeenCalledWith({
      data: {
        userId: "user-1",
        name: "Indeed",
        url: "https://se.indeed.com/jobs?q=fullstack",
      },
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/job-sites");
  });

  it("avvisar javascript:-länkar utan att röra databasen", async () => {
    const result = await addJobSiteLinkAction(
      idle,
      linkFormData("Farlig", "javascript:alert(1)"),
    );

    expect(result.status).toBe("error");
    expect(mocks.requireUser).not.toHaveBeenCalled();
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("stoppar vid 50 sparade länkar", async () => {
    mocks.count.mockResolvedValue(50);

    const result = await addJobSiteLinkAction(
      idle,
      linkFormData("En till", "https://exempel.se"),
    );

    expect(result.status).toBe("error");
    expect(mocks.count).toHaveBeenCalledWith({ where: { userId: "user-1" } });
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("läcker inte databasfel till klienten", async () => {
    mocks.create.mockRejectedValue(new Error("P2003 hemligt databasfel"));

    const result = await addJobSiteLinkAction(
      idle,
      linkFormData("Indeed", "https://se.indeed.com"),
    );

    expect(result).toEqual({
      status: "error",
      message: "Länken kunde inte sparas. Försök igen.",
      values: { name: "Indeed", url: "https://se.indeed.com" },
    });
  });

  it("skickar tillbaka det inmatade vid valideringsfel", async () => {
    const result = await addJobSiteLinkAction(
      idle,
      linkFormData("Indeed", "se.indeed.com"),
    );

    expect(result.status).toBe("error");
    expect(result.values).toEqual({ name: "Indeed", url: "se.indeed.com" });
  });

  it("tar bara bort länkar som tillhör användaren", async () => {
    const formData = new FormData();
    formData.set("id", "link-1");

    await deleteJobSiteLinkAction(formData);

    expect(mocks.deleteMany).toHaveBeenCalledWith({
      where: { id: "link-1", userId: "user-1" },
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/job-sites");
  });

  it("gör ingenting utan id", async () => {
    await deleteJobSiteLinkAction(new FormData());

    expect(mocks.deleteMany).not.toHaveBeenCalled();
  });
});
