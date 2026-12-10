import { BriefcaseBusinessIcon } from "lucide-react";

import { JobCardMenu } from "@/components/jobs/job-card-menu";
import { JobStatusSelect } from "@/components/jobs/job-status-select";
import { OpenJobLink } from "@/components/jobs/open-job-link";
import { RestoreMatchButton } from "@/components/jobs/restore-match-button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { aiRequirements } from "@/lib/ai-requirements";
import { jobStatusBadge, type JobProgressValue } from "@/lib/job-status";

export type JobCardMatch = {
  jobId: string;
  searchProfileId: string;
  relevanceScore: number | null;
  reasons: string[];
  workplaceType: string | null;
  seniority: string | null;
  techStack: string[];
  progress: JobProgressValue;
  job: {
    title: string;
    company: string;
    location: string | null;
    url: string;
    description: string | null;
    workplaceType: string;
    publishedAt: Date | null;
    firstSeenAt: Date;
    expiresAt: Date | null;
    source: { name: string };
  };
};

type JobCardProps = {
  match: JobCardMatch;
  startOfToday: Date;
  aiRequirements: ReturnType<typeof aiRequirements>;
  /** Fliken Borttagna: bara "Ta tillbaka" och "Öppna annons". */
  removed?: boolean;
};

export function JobCard({
  match,
  startOfToday,
  aiRequirements,
  removed = false,
}: JobCardProps) {
  const { job } = match;
  const statusBadge = jobStatusBadge(match.progress);
  const seniority = match.seniority ? seniorityLabel(match.seniority) : null;

  return (
    <Card>
      <CardHeader>
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground shadow-sm">
            <BriefcaseBusinessIcon aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0">
            <CardTitle className="flex flex-wrap items-center gap-2">
              {job.title}
            </CardTitle>
            <CardDescription className="mt-1">
              {job.company} · {job.location ?? "Okänd plats"} ·{" "}
              {job.source.name}
            </CardDescription>
          </div>
        </div>
        {statusBadge && !removed ? (
          <CardAction>
            <Badge className={statusBadge.className}>{statusBadge.label}</Badge>
          </CardAction>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          {match.relevanceScore !== null ? (
            <Badge>{match.relevanceScore}% match</Badge>
          ) : null}
          <Badge variant="secondary">
            {workplaceLabel(
              job.workplaceType !== "UNKNOWN"
                ? job.workplaceType
                : (match.workplaceType ?? "UNKNOWN"),
            )}
          </Badge>
          {seniority ? <Badge variant="secondary">{seniority}</Badge> : null}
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
        {job.description ? (
          <details className="group text-sm">
            <summary className="w-fit cursor-pointer font-medium text-primary underline-offset-4 select-none hover:underline">
              <span className="group-open:hidden">Visa beskrivning</span>
              <span className="hidden group-open:inline">Dölj beskrivning</span>
            </summary>
            <p className="mt-2 max-h-80 overflow-y-auto rounded-xl bg-muted/50 p-3 leading-6 whitespace-pre-line text-muted-foreground">
              {job.description}
            </p>
          </details>
        ) : null}
        <p className="text-xs text-muted-foreground">
          {job.publishedAt
            ? `Publicerad ${formatDate(job.publishedAt)}`
            : `Hittad ${formatDate(job.firstSeenAt)}`}
          {job.expiresAt
            ? job.expiresAt < startOfToday
              ? " · Sista ansökningsdag har passerat"
              : ` · Sök senast ${formatDate(job.expiresAt)}`
            : null}
        </p>
      </CardContent>
      <CardFooter className="flex-wrap justify-between gap-3">
        {removed ? (
          <RestoreMatchButton
            jobId={match.jobId}
            searchProfileId={match.searchProfileId}
            jobTitle={job.title}
          />
        ) : (
          <JobStatusSelect
            jobId={match.jobId}
            searchProfileId={match.searchProfileId}
            progress={match.progress}
          />
        )}
        <div className="flex flex-wrap items-center gap-2">
          {removed ? null : (
            <JobCardMenu
              jobId={match.jobId}
              searchProfileId={match.searchProfileId}
              jobTitle={job.title}
              requirements={aiRequirements}
            />
          )}
          <OpenJobLink
            jobId={match.jobId}
            searchProfileId={match.searchProfileId}
            url={job.url}
            unread={match.progress === "UNREAD"}
          />
        </div>
      </CardFooter>
    </Card>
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

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("sv-SE", {
    dateStyle: "medium",
    timeZone: "Europe/Stockholm",
  }).format(value);
}
