import { BriefcaseBusinessIcon } from "lucide-react";

import { ClassifyButton } from "@/components/jobs/classify-button";
import { CoverLetterButton } from "@/components/jobs/cover-letter-button";
import { DeleteMatchButton } from "@/components/jobs/delete-match-button";
import { JobStatusSelect } from "@/components/jobs/job-status-select";
import { OpenJobLink } from "@/components/jobs/open-job-link";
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
import type { JobProgressValue } from "@/lib/job-status";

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
};

export function JobCard({ match, startOfToday }: JobCardProps) {
  const { job } = match;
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
              {match.progress === "UNREAD" ? (
                <Badge variant="secondary">Ny</Badge>
              ) : null}
            </CardTitle>
            <CardDescription className="mt-1">
              {job.company} · {job.location ?? "Okänd plats"} ·{" "}
              {job.source.name}
            </CardDescription>
          </div>
        </div>
        {match.relevanceScore !== null ? (
          <CardAction>
            <Badge>{match.relevanceScore}% match</Badge>
          </CardAction>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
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
        <JobStatusSelect
          jobId={match.jobId}
          searchProfileId={match.searchProfileId}
          progress={match.progress}
        />
        <div className="flex flex-wrap items-center gap-2">
          <DeleteMatchButton
            jobId={match.jobId}
            searchProfileId={match.searchProfileId}
          />
          <ClassifyButton
            jobId={match.jobId}
            searchProfileId={match.searchProfileId}
          />
          <CoverLetterButton
            jobId={match.jobId}
            searchProfileId={match.searchProfileId}
            jobTitle={job.title}
          />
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
