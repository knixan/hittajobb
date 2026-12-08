import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";

import { FormCardSkeleton } from "@/components/app/form-card-skeleton";
import { PageHeading } from "@/components/app/page-heading";
import { AddJobApplicationForm } from "@/components/applications/add-job-application-form";
import { JobApplicationList } from "@/components/applications/job-application-list";
import { JobApplicationListSkeleton } from "@/components/applications/job-application-list-skeleton";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/session";
import { cn } from "@/lib/utils";
import { toDateInputValue } from "@/lib/validation/job-application";

export const metadata: Metadata = {
  title: "Sökta jobb",
};

const GRID =
  "grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]";

export default function ApplicationsPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeading
        eyebrow="Verktyg"
        title="Sökta jobb"
        description="Alla jobb du sökt: de du satt som Sökt under Jobb och de du lagt till själv."
        size="compact"
      />
      <Suspense
        fallback={
          <div className={GRID}>
            <JobApplicationListSkeleton />
            <FormCardSkeleton label="Laddar formuläret…" fields={6} />
          </div>
        }
      >
        <ApplicationsContent />
      </Suspense>
    </div>
  );
}

async function ApplicationsContent() {
  const user = await requireCurrentUser();
  // Sessionen är cachad, så Next vet inte att datumet och läsningen nedan
  // sker per request.
  await io();
  const today = toDateInputValue(new Date());
  const applications = await prisma.jobApplication.findMany({
    where: { userId: user.id },
    orderBy: [{ appliedAt: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      fromApp: true,
      title: true,
      company: true,
      location: true,
      url: true,
      status: true,
      notes: true,
      appliedAt: true,
    },
  });

  return (
    <div className={GRID}>
      <section aria-label="Dina ansökningar">
        <JobApplicationList applications={applications} today={today} />
      </section>

      {/* Listan börjar med en rubrikrad (min-h-7 + gap-3 = 2.5rem). På breda
          skärmar flyttas formuläret ner lika mycket, så att det börjar i
          jämnhöjd med första kortet. */}
      <Card className={cn(applications.length > 0 && "lg:mt-10")}>
        <CardHeader>
          <CardTitle>Lägg till ansökan</CardTitle>
          <CardDescription>
            För jobb du sökt utanför Jobbsamlaren. Bara titel, företag och datum
            behövs.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AddJobApplicationForm today={today} />
        </CardContent>
      </Card>
    </div>
  );
}
