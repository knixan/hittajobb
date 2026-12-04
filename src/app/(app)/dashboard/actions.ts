"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { Prisma } from "@/generated/prisma/client";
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

const toggleStarSchema = z.object({
  jobId: z.string().cuid(),
  searchProfileId: z.string().cuid(),
  starred: z.enum(["true", "false"]).transform((v) => v === "true"),
});

export async function toggleStarAction(formData: FormData) {
  const parsed = toggleStarSchema.safeParse({
    jobId: formData.get("jobId"),
    searchProfileId: formData.get("searchProfileId"),
    starred: formData.get("starred"),
  });
  if (!parsed.success) return;

  const user = await requireCurrentUserForMutation();
  await prisma.jobMatch.updateMany({
    where: {
      jobId: parsed.data.jobId,
      searchProfileId: parsed.data.searchProfileId,
      searchProfile: { userId: user.id },
    },
    data: { starred: parsed.data.starred },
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

/** Jobb som Rensa listan döljer: inte stjärnmärkta, intressanta eller sökta. */
const clearableMatchesWhere = {
  hiddenAt: null,
  starred: false,
  progress: { notIn: ["INTERESTED", "APPLIED"] },
} satisfies Prisma.JobMatchWhereInput;

const clearMatchesSchema = z.object({
  searchProfileId: z.string().cuid(),
});

export async function clearUnstarredMatchesAction(formData: FormData) {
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
