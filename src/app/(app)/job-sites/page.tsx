import { Suspense } from "react";
import type { Metadata } from "next";
import { GlobeIcon } from "lucide-react";

import { PageHeading } from "@/components/app/page-heading";
import { JobSiteLinkForm } from "@/components/job-sites/job-site-link-form";
import { JobSiteList } from "@/components/job-sites/job-site-list";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { defaultJobSites } from "@/lib/job-sites";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Övriga jobbsidor",
};

export default function JobSitesPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeading
        eyebrow="Verktyg"
        title="Övriga jobbsidor"
        description="Jobbsidor som Jobbsamlaren inte hämtar annonser från. Spara dina egna sökningar här, så hittar du tillbaka till dem med ett klick."
        aside={<GlobeIcon aria-hidden="true" className="size-8" />}
      />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Jobbsidor</CardTitle>
            <CardDescription>Öppnas i en ny flik.</CardDescription>
          </CardHeader>
          <CardContent>
            <JobSiteList items={defaultJobSites} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Mina länkar</CardTitle>
            <CardDescription>
              Ge länken ett namn, t.ex. en sparad sökning på Indeed.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            <Suspense
              fallback={
                <p className="text-sm text-muted-foreground">Laddar länkar…</p>
              }
            >
              <OwnJobSiteLinks />
            </Suspense>
            <JobSiteLinkForm />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

async function OwnJobSiteLinks() {
  const user = await requireCurrentUser();
  const links = await prisma.jobSiteLink.findMany({
    where: { userId: user.id },
    select: { id: true, name: true, url: true },
    orderBy: { createdAt: "asc" },
  });

  if (links.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Du har inga egna länkar än.
      </p>
    );
  }

  return <JobSiteList items={links} />;
}
