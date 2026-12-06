"use server";

import "server-only";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { requireCurrentUserForMutation } from "@/lib/session";
import {
  deleteJobSiteLinkSchema,
  jobSiteLinkSchema,
  MAX_JOB_SITE_LINKS,
} from "@/lib/validation/job-site-link";

export type JobSiteLinkActionState = {
  status: "idle" | "success" | "error";
  message: string;
  /** Det som skickades, så att formuläret kan fyllas i igen vid fel. */
  values?: { name: string; url: string };
};

export async function addJobSiteLinkAction(
  _previousState: JobSiteLinkActionState,
  formData: FormData,
): Promise<JobSiteLinkActionState> {
  const values = {
    name: String(formData.get("name") ?? "").slice(0, 60),
    url: String(formData.get("url") ?? "").slice(0, 2000),
  };
  const parsed = jobSiteLinkSchema.safeParse({
    name: formData.get("name") ?? "",
    url: formData.get("url") ?? "",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message:
        parsed.error.issues[0]?.message ??
        "Kontrollera formuläret och försök igen.",
      values,
    };
  }

  const user = await requireCurrentUserForMutation();

  try {
    const count = await prisma.jobSiteLink.count({
      where: { userId: user.id },
    });

    if (count >= MAX_JOB_SITE_LINKS) {
      return {
        status: "error",
        message: `Du kan spara högst ${MAX_JOB_SITE_LINKS} länkar. Ta bort en först.`,
        values,
      };
    }

    await prisma.jobSiteLink.create({
      data: { userId: user.id, ...parsed.data },
    });
  } catch {
    return {
      status: "error",
      message: "Länken kunde inte sparas. Försök igen.",
      values,
    };
  }

  revalidatePath("/job-sites");

  return { status: "success", message: "Länken är sparad." };
}

export async function deleteJobSiteLinkAction(formData: FormData) {
  const parsed = deleteJobSiteLinkSchema.safeParse({
    id: formData.get("id"),
  });

  if (!parsed.success) {
    return;
  }

  const user = await requireCurrentUserForMutation();

  // userId i villkoret gör att man bara kan ta bort sina egna länkar.
  await prisma.jobSiteLink.deleteMany({
    where: { id: parsed.data.id, userId: user.id },
  });

  revalidatePath("/job-sites");
}
