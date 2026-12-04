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
import { ClassifyButton } from "@/components/jobs/classify-button";
import { ClearMatchesButton } from "@/components/jobs/clear-matches-button";
import { CoverLetterButton } from "@/components/jobs/cover-letter-button";
import { DeleteMatchButton } from "@/components/jobs/delete-match-button";
import { StarButton } from "@/components/jobs/star-button";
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
import { cn } from "@/lib/utils";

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
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium text-muted-foreground">Översikt</p>
        <h1 className="text-3xl font-semibold tracking-tight">Dina jobb</h1>
        <p className="max-w-2xl text-muted-foreground">
          Jobb från dina källor, samlade och rankade mot dina sökprofiler.
        </p>
      </div>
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
    select: { id: true, name: true },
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
          <Link className={buttonVariants()} href="/profiles">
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
  const matches = await prisma.jobMatch.findMany({
    where: {
      searchProfileId: selectedProfile.id,
      searchProfile: { userId: user.id },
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
        ...(workplace ? { workplaceType: workplace } : {}),
        ...(query.source ? { source: { slug: query.source } } : {}),
      },
    },
    orderBy:
      query.sort === "date"
        ? { job: { publishedAt: "desc" } }
        : [{ relevanceScore: "desc" }, { job: { publishedAt: "desc" } }],
    take: 100,
    include: { job: { include: { source: true } } },
  });
  const sources = await prisma.jobSource.findMany({
    where: {
      jobs: {
        some: { matches: { some: { searchProfileId: selectedProfile.id } } },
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

      <form
        className="grid gap-3 rounded-xl border bg-card p-4 md:grid-cols-6"
        method="get"
      >
        <input type="hidden" name="profile" value={selectedProfile.id} />
        <input
          className="h-8 rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          name="location"
          defaultValue={query.location}
          placeholder="Filtrera plats"
        />
        <select
          className="h-8 rounded-lg border border-input bg-background px-2 text-sm"
          name="workplace"
          defaultValue={query.workplace ?? ""}
        >
          <option value="">Alla arbetsformer</option>
          <option value="REMOTE">Distans</option>
          <option value="HYBRID">Hybrid</option>
          <option value="ONSITE">På plats</option>
        </select>
        <select
          className="h-8 rounded-lg border border-input bg-background px-2 text-sm"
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
          className="h-8 rounded-lg border border-input bg-background px-2 text-sm"
          name="sort"
          defaultValue={query.sort ?? "relevance"}
        >
          <option value="relevance">Högst relevans</option>
          <option value="date">Nyast först</option>
        </select>
        <select
          className="h-8 rounded-lg border border-input bg-background px-2 text-sm"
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
        <p className="text-sm text-muted-foreground">
          {matches.length} jobb
          {matches.filter((m) => m.starred).length > 0
            ? ` · ${matches.filter((m) => m.starred).length} stjärnmärkta`
            : ""}
        </p>
        <ClearMatchesButton
          searchProfileId={selectedProfile.id}
          unstarredCount={matches.filter((m) => !m.starred).length}
          starredCount={matches.filter((m) => m.starred).length}
        />
      </div>

      {matches.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center">
          <p className="font-medium">Inga jobb matchar filtret</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Hämta jobb från sökprofilens sida eller ändra filtren.
          </p>
        </div>
      ) : (
        <section
          className="grid gap-4"
          aria-label={`Jobb för ${selectedProfile.name}`}
        >
          {matches.map((match) => (
            <Card key={match.jobId}>
              <CardHeader>
                <CardTitle>{match.job.title}</CardTitle>
                <CardDescription>
                  {match.job.company} · {match.job.location ?? "Okänd plats"} ·{" "}
                  {match.job.source.name}
                </CardDescription>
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
                    {workplaceLabel(match.job.workplaceType)}
                  </Badge>
                  {match.job.seniority ? (
                    <Badge variant="secondary">{match.job.seniority}</Badge>
                  ) : null}
                  {match.job.techStack.slice(0, 8).map((technology) => (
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
                  Publicerad{" "}
                  {formatDate(match.job.publishedAt ?? match.job.firstSeenAt)}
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
