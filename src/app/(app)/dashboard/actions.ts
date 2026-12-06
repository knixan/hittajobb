"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { clearableMatchesWhere } from "@/lib/job-status";
import { prisma } from "@/lib/prisma";
import { requireCurrentUserForMutation } from "@/lib/session";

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
  await prisma.jobMatch.updateMany({
    where: {
      jobId: parsed.data.jobId,
      searchProfileId: parsed.data.searchProfileId,
      searchProfile: { userId: user.id },
    },
    data: { progress: parsed.data.progress },
  });

  revalidatePath("/dashboard");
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

const clearMatchesSchema = z.object({
  searchProfileId: z.string().cuid(),
});

export async function clearNewMatchesAction(formData: FormData) {
  const parsed = clearMatchesSchema.safeParse({
    searchProfileId: formData.get("searchProfileId"),
  });
  if (!parsed.success) return;

  const user = await requireCurrentUserForMutation();
  await prisma.jobMatch.updateMany({
    where: {
      ...clearableMatchesWhere,
      searchProfileId: parsed.data.searchProfileId,
      searchProfile: { userId: user.id },
    },
    data: { hiddenAt: new Date() },
  });

  revalidatePath("/dashboard");
}
