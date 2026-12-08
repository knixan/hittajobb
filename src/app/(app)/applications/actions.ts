"use server";

import "server-only";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { requireCurrentUserForMutation } from "@/lib/session";
import {
  deleteJobApplicationSchema,
  jobApplicationSchema,
  jobApplicationStatusSchema,
  MAX_JOB_APPLICATIONS,
  updateJobApplicationSchema,
} from "@/lib/validation/job-application";

const FIELDS = [
  "title",
  "company",
  "appliedAt",
  "location",
  "url",
  "status",
  "notes",
] as const;

export type JobApplicationFormValues = Record<(typeof FIELDS)[number], string>;

export type JobApplicationActionState = {
  status: "idle" | "success" | "error";
  message: string;
  /** Det som skickades, så att formuläret kan fyllas i igen vid fel. */
  values?: JobApplicationFormValues;
};

function readForm(formData: FormData) {
  const values = Object.fromEntries(
    FIELDS.map((field) => [
      field,
      String(formData.get(field) ?? "").slice(0, 2000),
    ]),
  ) as JobApplicationFormValues;
  return values;
}

function firstIssue(issues: { message: string }[]) {
  return issues[0]?.message ?? "Kontrollera formuläret och försök igen.";
}

export async function addJobApplicationAction(
  _previousState: JobApplicationActionState,
  formData: FormData,
): Promise<JobApplicationActionState> {
  const values = readForm(formData);
  const parsed = jobApplicationSchema.safeParse(values);
  if (!parsed.success) {
    return {
      status: "error",
      message: firstIssue(parsed.error.issues),
      values,
    };
  }

  const user = await requireCurrentUserForMutation();

  try {
    const count = await prisma.jobApplication.count({
      where: { userId: user.id },
    });
    if (count >= MAX_JOB_APPLICATIONS) {
      return {
        status: "error",
        message: `Du kan spara högst ${MAX_JOB_APPLICATIONS} ansökningar. Ta bort en först.`,
        values,
      };
    }

    await prisma.jobApplication.create({
      data: { userId: user.id, ...parsed.data },
    });
  } catch {
    return {
      status: "error",
      message: "Ansökan kunde inte sparas. Försök igen.",
      values,
    };
  }

  revalidatePath("/applications");
  return { status: "success", message: "Ansökan är sparad." };
}

export async function updateJobApplicationAction(
  _previousState: JobApplicationActionState,
  formData: FormData,
): Promise<JobApplicationActionState> {
  const values = readForm(formData);
  const parsed = updateJobApplicationSchema.safeParse({
    ...values,
    id: formData.get("id") ?? "",
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: firstIssue(parsed.error.issues),
      values,
    };
  }

  const user = await requireCurrentUserForMutation();
  const { id, ...data } = parsed.data;

  try {
    // userId i villkoret gör att man bara kan ändra sina egna ansökningar.
    const { count } = await prisma.jobApplication.updateMany({
      where: { id, userId: user.id },
      data,
    });
    if (count === 0) {
      return {
        status: "error",
        message: "Ansökan finns inte längre.",
        values,
      };
    }
  } catch {
    return {
      status: "error",
      message: "Ändringen kunde inte sparas. Försök igen.",
      values,
    };
  }

  revalidatePath("/applications");
  return { status: "success", message: "Ändringen är sparad." };
}

/** Statusväljaren på kortet. Bara den inloggades egna ansökningar ändras. */
export async function setJobApplicationStatusAction(formData: FormData) {
  const parsed = jobApplicationStatusSchema.safeParse({
    id: formData.get("id"),
    status: formData.get("status") ?? "",
  });
  if (!parsed.success) return;

  const user = await requireCurrentUserForMutation();
  await prisma.jobApplication.updateMany({
    where: { id: parsed.data.id, userId: user.id },
    data: { status: parsed.data.status },
  });

  revalidatePath("/applications");
}

/**
 * Tar bort en ansökan. Kom den från appen byter annonsen samtidigt från Sökt
 * till Intressant, så att jobbet inte står som sökt på Jobb-sidan.
 */
export async function deleteJobApplicationAction(formData: FormData) {
  const parsed = deleteJobApplicationSchema.safeParse({
    id: formData.get("id"),
  });
  if (!parsed.success) return;

  const user = await requireCurrentUserForMutation();

  await prisma.$transaction(async (tx) => {
    const application = await tx.jobApplication.findFirst({
      where: { id: parsed.data.id, userId: user.id },
      select: { id: true, jobId: true },
    });
    if (!application) return;

    await tx.jobApplication.delete({ where: { id: application.id } });

    if (application.jobId) {
      await tx.jobMatch.updateMany({
        where: {
          jobId: application.jobId,
          searchProfile: { userId: user.id },
          progress: "APPLIED",
        },
        data: { progress: "INTERESTED" },
      });
    }
  });

  revalidatePath("/applications");
  revalidatePath("/dashboard");
}
