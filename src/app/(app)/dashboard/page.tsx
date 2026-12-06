import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { BriefcaseBusinessIcon } from "lucide-react";

import type { Prisma } from "@/generated/prisma/client";
import { PageHeading } from "@/components/app/page-heading";
import { ClearMatchesButton } from "@/components/jobs/clear-matches-button";
import { JobCard } from "@/components/jobs/job-card";
import { StatusTabs } from "@/components/jobs/status-tabs";
import { SyncProfileButton } from "@/components/jobs/sync-profile-button";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  clearableMatchesWhere,
  parseStatusTab,
  STATUS_TABS,
  statusTabOf,
  statusTabWhere,
  type StatusTab,
} from "@/lib/job-status";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/session";
import { cn, formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Dina jobb" };

type DashboardSearchParams = Promise<{
  profile?: string;
  location?: string;
  workplace?: string;
  source?: string;
  sort?: string;
  status?: string;
}>;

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
  const [user, query] = await Promise.all([requireCurrentUser(), searchParams]);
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

  const workplace = ["REMOTE", "HYBRID", "ONSITE"].includes(
    query.workplace ?? "",
  )
    ? (query.workplace as "REMOTE" | "HYBRID" | "ONSITE")
    : undefined;
  const tab = parseStatusTab(query.status);
  await io();
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  // Filtren utom status. Antalet per flik räknas med samma filter.
  const baseWhere: Prisma.JobMatchWhereInput = {
    searchProfileId: selectedProfile.id,
    searchProfile: { userId: user.id },
    hiddenAt: null,
    job: {
      ...(query.location
        ? {
            location: {
              contains: query.location,
              mode: "insensitive" as const,
            },
          }
        : {}),
      ...(query.source ? { source: { slug: query.source } } : {}),
    },
    AND: [
      // Utgångna annonser döljs, utom jobb som användaren har sparat eller sökt.
      {
        OR: [
          { job: { expiresAt: null } },
          { job: { expiresAt: { gte: startOfToday } } },
          { progress: { in: ["INTERESTED", "APPLIED"] } },
        ],
      },
      // Källans arbetsform gäller. AI:ns bedömning används bara när källan
      // inte anger någon.
      ...(workplace
        ? [
            {
              OR: [
                { job: { workplaceType: workplace } },
                {
                  workplaceType: workplace,
                  job: { workplaceType: "UNKNOWN" as const },
                },
              ],
            },
          ]
        : []),
    ],
  };

  const [matches, groupedCounts, clearableCount] = await Promise.all([
    prisma.jobMatch.findMany({
      where: { AND: [baseWhere, statusTabWhere(tab)] },
      // Postgres lägger NULL först vid DESC. Orankade och odaterade jobb ska
      // hamna sist, och jobb utan publiceringsdatum sorteras på när de hittades.
      orderBy:
        query.sort === "date"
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
      take: 100,
      include: { job: { include: { source: true } } },
    }),
    prisma.jobMatch.groupBy({
      by: ["progress", "filterExcluded"],
      where: baseWhere,
      _count: { _all: true },
    }),
    prisma.jobMatch.count({
      where: { AND: [baseWhere, clearableMatchesWhere] },
    }),
  ]);

  const counts = Object.fromEntries(
    STATUS_TABS.map(({ value }) => [value, 0]),
  ) as Record<StatusTab, number>;
  for (const row of groupedCounts) {
    counts[statusTabOf(row)] += row._count._all;
  }

  const filterParams = {
    profile: selectedProfile.id,
    location: query.location,
    workplace: query.workplace,
    source: query.source,
    sort: query.sort,
  };
  const hrefForTab = (status: StatusTab) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...filterParams, status })) {
      if (value) params.set(key, value);
    }
    return `/dashboard?${params}`;
  };

  const sources = await prisma.jobSource.findMany({
    where: {
      jobs: {
        some: {
          matches: {
            some: { searchProfileId: selectedProfile.id, hiddenAt: null },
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

      <form
        className="grid gap-3 rounded-2xl border border-border/70 bg-card p-4 shadow-[0_12px_35px_-28px_rgba(47,37,75,0.5)] md:grid-cols-2 lg:grid-cols-6"
        method="get"
      >
        <input type="hidden" name="profile" value={selectedProfile.id} />
        <input
          className="h-10 rounded-xl border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          name="location"
          defaultValue={query.location}
          placeholder="Filtrera plats"
        />
        <select
          className="h-10 rounded-xl border border-input bg-background px-3 text-sm"
          name="workplace"
          defaultValue={query.workplace ?? ""}
        >
          <option value="">Alla arbetsformer</option>
          <option value="REMOTE">Distans</option>
          <option value="HYBRID">Hybrid</option>
          <option value="ONSITE">På plats</option>
        </select>
        <select
          className="h-10 rounded-xl border border-input bg-background px-3 text-sm"
          name="source"
          defaultValue={query.source ?? ""}
        >
          <option value="">Alla källor</option>
          {sources.map((source) => (
            <option key={source.slug} value={source.slug}>
              {source.name}
            </option>
          ))}
        </select>
        <select
          className="h-10 rounded-xl border border-input bg-background px-3 text-sm"
          name="sort"
          defaultValue={query.sort ?? "relevance"}
        >
          <option value="relevance">Högst relevans</option>
          <option value="date">Nyast först</option>
        </select>
        <input type="hidden" name="status" value={tab} />
        <Button type="submit" size="sm">
          Filtrera
        </Button>
      </form>

      <StatusTabs active={tab} counts={counts} hrefFor={hrefForTab} />

      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-foreground">
          {counts[tab]} jobb
          {matches.length < counts[tab] ? ` · visar ${matches.length}` : ""}
        </p>
        {tab === "new" ? (
          <ClearMatchesButton
            searchProfileId={selectedProfile.id}
            clearableCount={clearableCount}
          />
        ) : null}
      </div>

      {matches.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center">
          <p className="font-medium">{emptyTitle(tab)}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {tab === "new"
              ? "Hämta nya jobb med knappen ovan eller ändra filtren."
              : "Ändra status på ett jobb under Nya så hamnar det här."}
          </p>
        </div>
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
            />
          ))}
        </section>
      )}
    </div>
  );
}

function emptyTitle(tab: StatusTab) {
  return {
    new: "Inga nya jobb matchar filtret",
    interested: "Inga intressanta jobb ännu",
    applied: "Inga sökta jobb ännu",
    dismissed: "Inga jobb markerade som inte aktuella",
    excluded: "Inga jobb exkluderade av profilens filter",
  }[tab];
}
