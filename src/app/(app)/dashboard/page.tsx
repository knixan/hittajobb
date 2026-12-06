import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRightIcon,
  BriefcaseBusinessIcon,
  CheckIcon,
  EyeIcon,
  HeartIcon,
} from "lucide-react";

import { setJobProgressAction } from "@/app/(app)/dashboard/actions";
import { PageHeading } from "@/components/app/page-heading";
import { ClassifyButton } from "@/components/jobs/classify-button";
import { ClearMatchesButton } from "@/components/jobs/clear-matches-button";
import { CoverLetterButton } from "@/components/jobs/cover-letter-button";
import { DeleteMatchButton } from "@/components/jobs/delete-match-button";
import { StarButton } from "@/components/jobs/star-button";
import { SyncProfileButton } from "@/components/jobs/sync-profile-button";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const matches = await prisma.jobMatch.findMany({
    where: {
      searchProfileId: selectedProfile.id,
      searchProfile: { userId: user.id },
      hiddenAt: null,
      progress:
        query.status === "excluded" ? "DISMISSED" : { not: "DISMISSED" },
      ...(query.status === "starred" ? { starred: true } : {}),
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
            { starred: true },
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
    },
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
  });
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
        <select
          className="h-10 rounded-xl border border-input bg-background px-3 text-sm"
          name="status"
          defaultValue={query.status ?? "included"}
        >
          <option value="included">Inkluderade jobb</option>
          <option value="starred">Stjärnmärkta</option>
          <option value="excluded">Exkluderade jobb</option>
        </select>
        <Button type="submit" size="sm">
          Filtrera
        </Button>
      </form>

      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-foreground">
          {matches.length} jobb
          {matches.filter((m) => m.starred).length > 0
            ? ` · ${matches.filter((m) => m.starred).length} stjärnmärkta`
            : ""}
        </p>
        <ClearMatchesButton
          searchProfileId={selectedProfile.id}
          clearableCount={matches.filter(isClearable).length}
          keptCount={matches.filter((m) => !isClearable(m)).length}
        />
      </div>

      {matches.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center">
          <p className="font-medium">Inga jobb matchar filtret</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Hämta nya jobb med knappen ovan eller ändra filtren.
          </p>
        </div>
      ) : (
        <section
          className="grid gap-3"
          aria-label={`Jobb för ${selectedProfile.name}`}
        >
          {matches.map((match) => (
            <Card key={match.jobId}>
              <CardHeader>
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground shadow-sm">
                    <BriefcaseBusinessIcon
                      aria-hidden="true"
                      className="size-5"
                    />
                  </span>
                  <div className="min-w-0">
                    <CardTitle>{match.job.title}</CardTitle>
                    <CardDescription className="mt-1">
                      {match.job.company} ·{" "}
                      {match.job.location ?? "Okänd plats"} ·{" "}
                      {match.job.source.name}
                    </CardDescription>
                  </div>
                </div>
                <CardAction className="flex items-center gap-2">
                  {match.relevanceScore !== null ? (
                    <Badge>{match.relevanceScore}% match</Badge>
                  ) : null}
                  <Badge variant="outline">
                    {progressLabel(match.progress)}
                  </Badge>
                  <StarButton
                    jobId={match.jobId}
                    searchProfileId={selectedProfile.id}
                    starred={match.starred}
                  />
                </CardAction>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <div className="flex flex-wrap gap-2">
                  <Badge variant="secondary">
                    {workplaceLabel(
                      match.job.workplaceType !== "UNKNOWN"
                        ? match.job.workplaceType
                        : (match.workplaceType ?? "UNKNOWN"),
                    )}
                  </Badge>
                  {match.seniority && seniorityLabel(match.seniority) ? (
                    <Badge variant="secondary">
                      {seniorityLabel(match.seniority)}
                    </Badge>
                  ) : null}
                  {match.techStack.slice(0, 8).map((technology) => (
                    <Badge key={technology} variant="outline">
                      {technology}
                    </Badge>
                  ))}
                </div>
                {match.reasons.length > 0 ? (
                  <ul className="list-inside list-disc text-sm text-muted-foreground">
                    {match.reasons.map((reason) => (
                      <li key={reason}>{reason}</li>
                    ))}
                  </ul>
                ) : null}
                <p className="text-xs text-muted-foreground">
                  {match.job.publishedAt
                    ? `Publicerad ${formatDate(match.job.publishedAt)}`
                    : `Hittad ${formatDate(match.job.firstSeenAt)}`}
                  {match.job.expiresAt
                    ? match.job.expiresAt < startOfToday
                      ? " · Sista ansökningsdag har passerat"
                      : ` · Sök senast ${formatDate(match.job.expiresAt)}`
                    : null}
                </p>
              </CardContent>
              <CardFooter className="flex-wrap justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  <ProgressButton
                    jobId={match.jobId}
                    profileId={selectedProfile.id}
                    progress="READ"
                    label="Läst"
                    icon="read"
                  />
                  <ProgressButton
                    jobId={match.jobId}
                    profileId={selectedProfile.id}
                    progress="INTERESTED"
                    label="Intressant"
                    icon="interested"
                  />
                  <ProgressButton
                    jobId={match.jobId}
                    profileId={selectedProfile.id}
                    progress="APPLIED"
                    label="Sökt"
                    icon="applied"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <DeleteMatchButton
                    jobId={match.jobId}
                    searchProfileId={selectedProfile.id}
                  />
                  <ClassifyButton
                    jobId={match.jobId}
                    searchProfileId={selectedProfile.id}
                  />
                  <CoverLetterButton
                    jobId={match.jobId}
                    searchProfileId={selectedProfile.id}
                    jobTitle={match.job.title}
                  />
                  <a
                    className={buttonVariants({ size: "sm" })}
                    href={match.job.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Öppna annons{" "}
                    <ArrowUpRightIcon
                      data-icon="inline-end"
                      aria-hidden="true"
                    />
                  </a>
                </div>
              </CardFooter>
            </Card>
          ))}
        </section>
      )}
    </div>
  );
}

/** Samma regel som Rensa listan på servern. */
function isClearable(match: { starred: boolean; progress: string }) {
  return (
    !match.starred &&
    match.progress !== "INTERESTED" &&
    match.progress !== "APPLIED"
  );
}

type ProgressButtonProps = {
  jobId: string;
  profileId: string;
  progress: "READ" | "INTERESTED" | "APPLIED";
  label: string;
  icon: "read" | "interested" | "applied";
};

function ProgressButton({
  jobId,
  profileId,
  progress,
  label,
  icon,
}: ProgressButtonProps) {
  const Icon =
    icon === "read" ? EyeIcon : icon === "interested" ? HeartIcon : CheckIcon;
  return (
    <form action={setJobProgressAction}>
      <input type="hidden" name="jobId" value={jobId} />
      <input type="hidden" name="searchProfileId" value={profileId} />
      <input type="hidden" name="progress" value={progress} />
      <Button type="submit" size="sm" variant="ghost">
        <Icon data-icon="inline-start" aria-hidden="true" />
        {label}
      </Button>
    </form>
  );
}

function workplaceLabel(value: string) {
  return (
    {
      REMOTE: "Distans",
      HYBRID: "Hybrid",
      ONSITE: "På plats",
      UNKNOWN: "Arbetsform okänd",
    }[value] ?? value
  );
}

/** AI:ns senioritet på svenska. Okända värden visas inte. */
function seniorityLabel(value: string) {
  return (
    {
      JUNIOR: "Junior",
      MID: "Medior",
      SENIOR: "Senior",
      LEAD: "Lead",
    } as Record<string, string | undefined>
  )[value];
}

function progressLabel(value: string) {
  return (
    {
      UNREAD: "Oläst",
      READ: "Läst",
      INTERESTED: "Intressant",
      APPLIED: "Sökt",
      DISMISSED: "Avfärdat",
    }[value] ?? value
  );
}

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("sv-SE", { dateStyle: "medium" }).format(
    value,
  );
}
