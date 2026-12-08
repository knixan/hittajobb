import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import type { JobProgressValue } from "@/lib/job-status";

type SyncOptions = {
  userId: string;
  jobId: string;
  progress: JobProgressValue;
  now?: Date;
};

/**
 * Håller Sökta jobb i takt med statusväljaren. Anropas i samma transaktion
 * som matchningen uppdateras, efter uppdateringen.
 *
 * - Sökt: skapar en ansökan med annonsens uppgifter. Finns den redan ändras
 *   inget, så att ett datum som användaren rättat inte skrivs över.
 * - Annan status: tar bort ansökan från appen, om ingen annan av användarens
 *   sökprofiler fortfarande har annonsen som Sökt.
 *
 * Gör inget om användaren inte har någon matchning till annonsen, så att en
 * ansökan aldrig skapas för någon annans jobb.
 */
export async function syncApplicationForProgress(
  tx: Prisma.TransactionClient,
  { userId, jobId, progress, now = new Date() }: SyncOptions,
) {
  const owned = { jobId, searchProfile: { userId } };

  if (progress === "APPLIED") {
    const match = await tx.jobMatch.findFirst({
      where: { ...owned, progress: "APPLIED" },
      select: {
        job: {
          select: { title: true, company: true, location: true, url: true },
        },
      },
    });
    if (!match) return;

    await tx.jobApplication.upsert({
      where: { userId_jobId: { userId, jobId } },
      create: {
        userId,
        jobId,
        fromApp: true,
        title: match.job.title,
        company: match.job.company,
        location: match.job.location,
        url: match.job.url,
        appliedAt: now,
      },
      update: {},
    });
    return;
  }

  const stillApplied = await tx.jobMatch.count({
    where: { ...owned, progress: "APPLIED" },
  });
  if (stillApplied > 0) return;

  await tx.jobApplication.deleteMany({
    where: { userId, jobId, fromApp: true },
  });
}
