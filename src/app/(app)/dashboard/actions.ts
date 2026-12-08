"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { syncApplicationForProgress } from "@/data/job-applications";
import { dashboardMatchesWhere, startOfDay } from "@/lib/dashboard-matches";
import { clearableMatchesWhere } from "@/lib/job-status";
import { prisma } from "@/lib/prisma";
import { requireCurrentUserForMutation } from "@/lib/session";
import { dashboardFiltersSchema } from "@/lib/validation/dashboard-filters";

const progressSchema = z.object({
  jobId: z.string().cuid(),
  searchProfileId: z.string().cuid(),
  progress: z.enum(["UNREAD", "READ", "INTERESTED", "APPLIED", "DISMISSED"]),
});

export async function setJobProgressAction(formData: FormData) {
  const parsed = progressSchema.safeParse({
    jobId: formData.get("jobId"),
    searchProfileId: formData.get("searchProfileId"),
    progress: formData.get("progress"),
  });
  if (!parsed.success) return;

  const user = await requireCurrentUserForMutation();
  const { jobId, searchProfileId, progress } = parsed.data;
  // Sökta jobb följer med i samma transaktion, så att listorna alltid stämmer.
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.jobMatch.updateMany({
      where: { jobId, searchProfileId, searchProfile: { userId: user.id } },
      data: { progress },
    });
    if (count === 0) return;
    await syncApplicationForProgress(tx, { userId: user.id, jobId, progress });
  });

  revalidatePath("/dashboard");
  revalidatePath("/applications");
}

const markOpenedSchema = z.object({
  jobId: z.string().cuid(),
  searchProfileId: z.string().cuid(),
});

/** "Öppna annons": ett nytt jobb blir läst. Andra statusar rörs inte. */
export async function markJobOpenedAction(formData: FormData) {
  const parsed = markOpenedSchema.safeParse({
    jobId: formData.get("jobId"),
    searchProfileId: formData.get("searchProfileId"),
  });
  if (!parsed.success) return;

  const user = await requireCurrentUserForMutation();
  await prisma.jobMatch.updateMany({
    where: {
      jobId: parsed.data.jobId,
      searchProfileId: parsed.data.searchProfileId,
      searchProfile: { userId: user.id },
      progress: "UNREAD",
    },
    data: { progress: "READ" },
  });

  revalidatePath("/dashboard");
}

const deleteMatchSchema = z.object({
  jobId: z.string().cuid(),
  searchProfileId: z.string().cuid(),
});

export async function deleteMatchAction(formData: FormData) {
  const parsed = deleteMatchSchema.safeParse({
    jobId: formData.get("jobId"),
    searchProfileId: formData.get("searchProfileId"),
  });
  if (!parsed.success) return;

  const user = await requireCurrentUserForMutation();
  // Döljs i stället för att raderas, annars skapar nästa synk matchningen igen.
  await prisma.jobMatch.updateMany({
    where: {
      jobId: parsed.data.jobId,
      searchProfileId: parsed.data.searchProfileId,
      searchProfile: { userId: user.id },
    },
    data: { hiddenAt: new Date() },
  });

  revalidatePath("/dashboard");
}

const restoreMatchSchema = z.object({
  jobId: z.string().cuid(),
  searchProfileId: z.string().cuid(),
});

/** Tar tillbaka ett borttaget jobb. Statusen är kvar som innan. */
export async function restoreMatchAction(formData: FormData) {
  const parsed = restoreMatchSchema.safeParse({
    jobId: formData.get("jobId"),
    searchProfileId: formData.get("searchProfileId"),
  });
  if (!parsed.success) return;

  const user = await requireCurrentUserForMutation();
  await prisma.jobMatch.updateMany({
    where: {
      jobId: parsed.data.jobId,
      searchProfileId: parsed.data.searchProfileId,
      searchProfile: { userId: user.id },
    },
    data: { hiddenAt: null },
  });

  revalidatePath("/dashboard");
}

/** Sökprofilen och dashboardens filter (sök, plats, källa, arbetsform). */
const listSchema = z.object({
  searchProfileId: z.string().cuid(),
  filters: dashboardFiltersSchema.pick({
    q: true,
    location: true,
    source: true,
    workplace: true,
  }),
});

function parseList(formData: FormData) {
  const value = (name: string) => formData.get(name) ?? undefined;
  return listSchema.safeParse({
    searchProfileId: formData.get("searchProfileId"),
    filters: {
      q: value("q"),
      location: value("location"),
      source: value("source"),
      workplace: value("workplace"),
    },
  });
}

export type ClearMatchesActionState =
  | { status: "success"; count: number; hiddenAt: string }
  | { status: "error"; message: string };

/**
 * Rensar de nya jobben som syns med dashboardens filter, inga andra. Alla får
 * samma hiddenAt, så att rensningen kan ångras med undoClearMatchesAction.
 */
export async function clearNewMatchesAction(
  formData: FormData,
): Promise<ClearMatchesActionState> {
  const parsed = parseList(formData);
  if (!parsed.success) {
    return { status: "error", message: "Listan kunde inte rensas." };
  }

  const user = await requireCurrentUserForMutation();
  const hiddenAt = new Date();
  const { count } = await prisma.jobMatch.updateMany({
    where: {
      ...dashboardMatchesWhere({
        userId: user.id,
        searchProfileId: parsed.data.searchProfileId,
        filters: parsed.data.filters,
        startOfToday: startOfDay(),
      }),
      ...clearableMatchesWhere,
    },
    data: { hiddenAt },
  });

  revalidatePath("/dashboard");
  return { status: "success", count, hiddenAt: hiddenAt.toISOString() };
}

const undoClearSchema = z.object({
  searchProfileId: z.string().cuid(),
  hiddenAt: z.iso.datetime(),
});

export type UndoClearActionState =
  { status: "success" } | { status: "error"; message: string };

/** Ångrar en rensning: tar tillbaka jobben som fick just den tidsstämpeln. */
export async function undoClearMatchesAction(
  formData: FormData,
): Promise<UndoClearActionState> {
  const parsed = undoClearSchema.safeParse({
    searchProfileId: formData.get("searchProfileId"),
    hiddenAt: formData.get("hiddenAt"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      message:
        "Rensningen kunde inte ångras. Ta tillbaka jobben under Borttagna.",
    };
  }

  const user = await requireCurrentUserForMutation();
  await prisma.jobMatch.updateMany({
    where: {
      searchProfileId: parsed.data.searchProfileId,
      searchProfile: { userId: user.id },
      hiddenAt: new Date(parsed.data.hiddenAt),
    },
    data: { hiddenAt: null },
  });

  revalidatePath("/dashboard");
  return { status: "success" };
}

/** Tar tillbaka alla borttagna jobb som syns med dashboardens filter. */
export async function restoreAllMatchesAction(formData: FormData) {
  const parsed = parseList(formData);
  if (!parsed.success) return;

  const user = await requireCurrentUserForMutation();
  await prisma.jobMatch.updateMany({
    where: dashboardMatchesWhere({
      userId: user.id,
      searchProfileId: parsed.data.searchProfileId,
      filters: parsed.data.filters,
      startOfToday: startOfDay(),
      removed: true,
    }),
    data: { hiddenAt: null },
  });

  revalidatePath("/dashboard");
}
