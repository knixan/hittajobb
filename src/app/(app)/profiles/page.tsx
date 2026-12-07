import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { FileTextIcon, SearchIcon } from "lucide-react";

import { PageHeading } from "@/components/app/page-heading";
import { CvUploadForm } from "@/components/cv/cv-upload-form";
import { SearchProfileCard } from "@/components/profiles/search-profile-card";
import { SearchProfileForm } from "@/components/profiles/search-profile-form";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/session";
import { MAX_SEARCH_PROFILES } from "@/lib/validation/search-profile";
import { cn, formatDateTime } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Sökprofiler",
};

type ProfilesSearchParams = Promise<{ tab?: string }>;

export default function ProfilesPage({
  searchParams,
}: {
  searchParams: ProfilesSearchParams;
}) {
  return (
    <div className="flex flex-col gap-8">
      <PageHeading
        eyebrow="Bevakningar"
        title="Sökprofiler"
        description="Beskriv vilka roller och platser du vill bevaka. Profilerna används när nya jobb hämtas och rankas."
        aside={<SearchIcon aria-hidden="true" className="size-8" />}
      />

      <Suspense
        fallback={
          <p className="text-sm text-muted-foreground">Laddar sökprofiler…</p>
        }
      >
        <ProfilesContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ProfilesContent({
  searchParams,
}: {
  searchParams: ProfilesSearchParams;
}) {
  const [user, query] = await Promise.all([requireCurrentUser(), searchParams]);
  const activeTab =
    query.tab === "new" ? "new" : query.tab === "cv" ? "cv" : "list";

  const profiles = await prisma.searchProfile.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      name: true,
      roles: true,
      keywords: true,
      locations: true,
      workplaceTypes: true,
      sources: { select: { jobSource: { select: { slug: true } } } },
      active: true,
      lastSyncedAt: true,
    },
  });
  // Antal jobb per profil och status, för korten och bekräftelsen vid borttagning.
  const matchCounts = await prisma.jobMatch.groupBy({
    by: ["searchProfileId", "progress"],
    where: { searchProfile: { userId: user.id }, hiddenAt: null },
    _count: { _all: true },
  });
  const countsFor = (profileId: string) => {
    const rows = matchCounts.filter((row) => row.searchProfileId === profileId);
    return {
      jobCount: rows.reduce((total, row) => total + row._count._all, 0),
      savedCount: rows
        .filter((row) => ["INTERESTED", "APPLIED"].includes(row.progress))
        .reduce((total, row) => total + row._count._all, 0),
    };
  };

  return (
    <>
      <nav className="flex gap-2" aria-label="Flikar">
        <Link
          href="/profiles"
          prefetch
          className={cn(
            buttonVariants({
              size: "sm",
              variant: activeTab === "list" ? "default" : "outline",
            }),
          )}
        >
          Sökprofiler
          {profiles.length > 0 ? (
            <Badge variant="secondary" className="ml-1">
              {profiles.length}
            </Badge>
          ) : null}
        </Link>
        <Link
          href="/profiles?tab=new"
          prefetch
          className={cn(
            buttonVariants({
              size: "sm",
              variant: activeTab === "new" ? "default" : "outline",
            }),
          )}
        >
          Ny sökprofil
        </Link>
        <Link
          href="/profiles?tab=cv"
          prefetch
          className={cn(
            buttonVariants({
              size: "sm",
              variant: activeTab === "cv" ? "default" : "outline",
            }),
          )}
        >
          <FileTextIcon data-icon="inline-start" aria-hidden="true" />
          Skapa från CV
        </Link>
      </nav>

      {activeTab === "cv" ? (
        <div className="flex flex-col gap-4">
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
            Ladda upp ditt CV för att få förslag på sökprofiler. CV:t analyseras
            med Gemini och sparas aldrig. Inga profiler skapas utan ditt
            godkännande.
          </p>
          <CvUploadForm />
        </div>
      ) : activeTab === "new" ? (
        <Card className="max-w-2xl">
          <CardHeader>
            <SearchIcon
              aria-hidden="true"
              className="size-5 text-muted-foreground"
            />
            <CardTitle>Ny sökprofil</CardTitle>
            <CardDescription>
              {profiles.length >= MAX_SEARCH_PROFILES
                ? `Du har ${profiles.length} sökprofiler, vilket är högsta antalet. Ta bort en profil du inte använder för att skapa en ny.`
                : `Jobben hämtas direkt när profilen skapas. Du kan finjustera profilen när som helst. Du har ${profiles.length} av högst ${MAX_SEARCH_PROFILES} sökprofiler.`}
            </CardDescription>
          </CardHeader>
          {profiles.length < MAX_SEARCH_PROFILES ? (
            <CardContent>
              <SearchProfileForm />
            </CardContent>
          ) : null}
        </Card>
      ) : profiles.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center">
          <p className="font-medium">Inga sökprofiler ännu</p>
          <p className="mt-1 text-sm text-muted-foreground">
            <Link href="/profiles?tab=new" className="underline">
              Skapa din första profil
            </Link>{" "}
            för att börja bevaka jobb.
          </p>
        </div>
      ) : (
        <section
          className="grid gap-4 lg:grid-cols-2"
          aria-label="Dina sökprofiler"
        >
          {profiles.map((profile) => (
            <SearchProfileCard
              key={profile.id}
              profile={{
                ...profile,
                sourceSlugs: profile.sources.map(
                  ({ jobSource }) => jobSource.slug,
                ),
              }}
              lastSyncedAt={
                profile.lastSyncedAt
                  ? formatDateTime(profile.lastSyncedAt)
                  : null
              }
              {...countsFor(profile.id)}
            />
          ))}
        </section>
      )}
    </>
  );
}
