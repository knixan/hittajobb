import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { BriefcaseBusinessIcon, SparklesIcon } from "lucide-react";

import { PageHeading } from "@/components/app/page-heading";
import { ClearMatchesButton } from "@/components/jobs/clear-matches-button";
import { EmptyJobList } from "@/components/jobs/empty-job-list";
import { JobCard } from "@/components/jobs/job-card";
import { JobFilters } from "@/components/jobs/job-filters";
import { RestoreAllButton } from "@/components/jobs/restore-all-button";
import { StatusTabs } from "@/components/jobs/status-tabs";
import { SyncProfileButton } from "@/components/jobs/sync-profile-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { aiRequirements } from "@/lib/ai-requirements";
import {
  dashboardMatchesWhere,
  jobCardMatchSelect,
  startOfDay,
} from "@/lib/dashboard-matches";
import {
  clearableMatchesWhere,
  parseStatusTab,
  STATUS_TABS,
  statusTabOf,
  statusTabWhere,
  type StatusTab,
} from "@/lib/job-status";
import { prisma } from "@/lib/prisma";
import {
  dashboardHref,
  MAX_SHOWN,
  PAGE_SIZE,
  parseDashboardFilters,
} from "@/lib/validation/dashboard-filters";
import { requireCurrentUser } from "@/lib/session";
import { cn, formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Dina jobb" };

type DashboardSearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

export default function DashboardPage({
  searchParams,
}: {
  searchParams: DashboardSearchParams;
}) {
  return (
    <div className="flex flex-col gap-8">
      <PageHeading
        eyebrow="Översikt"
        title="Dina jobb"
        description="Jobb från dina källor, samlade och rankade mot dina sökprofiler."
        aside={<BriefcaseBusinessIcon aria-hidden="true" className="size-8" />}
      />
      <Suspense
        fallback={<p className="text-sm text-muted-foreground">Laddar jobb…</p>}
      >
        <DashboardResults searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function DashboardResults({
  searchParams,
}: {
  searchParams: DashboardSearchParams;
}) {
  const [user, rawQuery] = await Promise.all([
    requireCurrentUser(),
    searchParams,
  ]);
  const query = parseDashboardFilters(rawQuery);
  const profiles = await prisma.searchProfile.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, lastSyncedAt: true },
  });

  if (profiles.length === 0) {
    return (
      <Card className="max-w-xl">
        <CardHeader>
          <BriefcaseBusinessIcon
            aria-hidden="true"
            className="size-5 text-muted-foreground"
          />
          <CardTitle>Skapa en sökprofil först</CardTitle>
          <CardDescription>
            En sökprofil behövs för att hämta och matcha jobb.
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <Link className={buttonVariants()} href="/profiles?tab=new">
            Skapa sökprofil
          </Link>
        </CardFooter>
      </Card>
    );
  }

  const selectedProfile =
    profiles.find((profile) => profile.id === query.profile) ?? profiles[0];
  if (!selectedProfile) return null;

  const tab = parseStatusTab(query.status);
  const removedTab = tab === "removed";
  await io();
  const startOfToday = startOfDay();

  // Filtren utom status. Antalet per flik räknas med samma filter.
  const whereOptions = {
    userId: user.id,
    searchProfileId: selectedProfile.id,
    filters: query,
    startOfToday,
  };
  const baseWhere = dashboardMatchesWhere(whereOptions);
  const removedWhere = dashboardMatchesWhere({
    ...whereOptions,
    removed: true,
  });

  const [
    matches,
    groupedCounts,
    removedCount,
    clearableCount,
    geminiCredential,
    userProfile,
  ] = await Promise.all([
    prisma.jobMatch.findMany({
      where: removedTab
        ? removedWhere
        : { AND: [baseWhere, statusTabWhere(tab)] },
      // Postgres lägger NULL först vid DESC. Orankade och odaterade jobb ska
      // hamna sist, och jobb utan publiceringsdatum sorteras på när de hittades.
      // Borttagna: senast borttagna först.
      orderBy: removedTab
        ? [{ hiddenAt: "desc" }, { job: { firstSeenAt: "desc" } }]
        : query.sort === "date"
          ? [
              { job: { publishedAt: { sort: "desc", nulls: "last" } } },
              { job: { firstSeenAt: "desc" } },
            ]
          : [
              { relevanceScore: { sort: "desc", nulls: "last" } },
              { keywordScore: "desc" },
              { job: { publishedAt: { sort: "desc", nulls: "last" } } },
              { job: { firstSeenAt: "desc" } },
            ],
      take: query.visa,
      select: jobCardMatchSelect,
    }),
    prisma.jobMatch.groupBy({
      by: ["progress", "filterExcluded"],
      where: baseWhere,
      _count: { _all: true },
    }),
    prisma.jobMatch.count({ where: removedWhere }),
    prisma.jobMatch.count({
      where: { AND: [baseWhere, clearableMatchesWhere] },
    }),
    prisma.geminiCredential.findUnique({
      where: { userId: user.id },
      select: { id: true },
    }),
    prisma.userProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    }),
  ]);
  const requirements = aiRequirements({
    hasGeminiKey: geminiCredential !== null,
    hasUserProfile: userProfile !== null,
  });
  const missingForAi = requirements.classify ?? requirements.coverLetter;

  const counts = Object.fromEntries(
    STATUS_TABS.map(({ value }) => [value, 0]),
  ) as Record<StatusTab, number>;
  for (const row of groupedCounts) {
    counts[statusTabOf(row)] += row._count._all;
  }
  counts.removed = removedCount;

  const filters = { ...query, profile: selectedProfile.id, status: tab };
  // Byte av flik börjar om från första sidan.
  const hrefForTab = (status: StatusTab) =>
    dashboardHref({ ...filters, status, visa: undefined });
  const listFilters = {
    q: query.q,
    location: query.location,
    source: query.source,
    workplace: query.workplace,
  };

  const sources = await prisma.jobSource.findMany({
    where: {
      jobs: {
        some: {
          matches: {
            some: {
              searchProfileId: selectedProfile.id,
              hiddenAt: removedTab ? { not: null } : null,
            },
          },
        },
      },
    },
    orderBy: { name: "asc" },
    select: { slug: true, name: true },
  });

  return (
    <div className="flex flex-col gap-6">
      <nav className="flex flex-wrap gap-2" aria-label="Sökprofiler">
        {profiles.map((profile) => (
          <Link
            key={profile.id}
            href={`/dashboard?profile=${profile.id}`}
            prefetch
            className={cn(
              buttonVariants({
                size: "sm",
                variant:
                  profile.id === selectedProfile.id ? "default" : "outline",
              }),
            )}
          >
            {profile.name}
          </Link>
        ))}
      </nav>

      <SyncProfileButton
        key={selectedProfile.id}
        profileId={selectedProfile.id}
        lastSyncedAt={
          selectedProfile.lastSyncedAt
            ? formatDateTime(selectedProfile.lastSyncedAt)
            : null
        }
      />

      <JobFilters filters={filters} sources={sources} />

      {missingForAi ? (
        <Alert>
          <SparklesIcon aria-hidden="true" />
          <AlertTitle>
            {requirements.classify
              ? "AI-ranka och Personligt brev kräver en Gemini-nyckel"
              : "Personligt brev kräver att Om mig är ifylld"}
          </AlertTitle>
          <AlertDescription>
            {requirements.classify
              ? "Med din egen nyckel från Google AI Studio kan jobben rankas mot profilen och du kan få förslag på personliga brev."
              : "Breven skrivs utifrån din erfarenhet, dina styrkor och vad du söker."}{" "}
            <Link
              href={missingForAi.href}
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              {missingForAi.linkLabel}
            </Link>
          </AlertDescription>
        </Alert>
      ) : null}

      <StatusTabs active={tab} counts={counts} hrefFor={hrefForTab} />

      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-foreground">
          {counts[tab]} jobb
          {matches.length < counts[tab] ? ` · visar ${matches.length}` : ""}
        </p>
        {tab === "new" ? (
          <ClearMatchesButton
            // Ny profil: ångra-raden gäller den förra profilens rensning.
            key={selectedProfile.id}
            searchProfileId={selectedProfile.id}
            clearableCount={clearableCount}
            filters={listFilters}
          />
        ) : removedTab && matches.length > 0 ? (
          <RestoreAllButton
            searchProfileId={selectedProfile.id}
            filters={listFilters}
          />
        ) : null}
      </div>

      {matches.length === 0 ? (
        <EmptyJobList
          tab={tab}
          removedCount={removedCount}
          removedHref={hrefForTab("removed")}
        />
      ) : (
        <section
          className="grid gap-3"
          aria-label={`Jobb för ${selectedProfile.name}`}
        >
          {matches.map((match) => (
            <JobCard
              key={match.jobId}
              match={match}
              startOfToday={startOfToday}
              aiRequirements={requirements}
              removed={removedTab}
            />
          ))}
          {matches.length < counts[tab] && query.visa < MAX_SHOWN ? (
            <Link
              href={dashboardHref({ ...filters, visa: query.visa + PAGE_SIZE })}
              scroll={false}
              className={buttonVariants({
                variant: "outline",
                className: "justify-self-center",
              })}
            >
              Visa fler ({counts[tab] - matches.length} till)
            </Link>
          ) : null}
        </section>
      )}
    </div>
  );
}
