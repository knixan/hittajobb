import { ExternalLinkIcon, SendIcon } from "lucide-react";

import { DeleteJobApplicationButton } from "@/components/applications/delete-job-application-button";
import { EditJobApplicationDialog } from "@/components/applications/edit-job-application-dialog";
import { JobApplicationStatusSelect } from "@/components/applications/job-application-status-select";
import type { JobApplicationItem } from "@/components/applications/types";
import { Badge } from "@/components/ui/badge";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { groupByYearAndMonth } from "@/lib/group-by-month";

const dateFormat = new Intl.DateTimeFormat("sv-SE", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Europe/Stockholm",
});

type JobApplicationListProps = {
  applications: JobApplicationItem[];
  today: string;
};

/** Ansökningarna grupperade på år och månad, nyast först. */
export function JobApplicationList({
  applications,
  today,
}: JobApplicationListProps) {
  if (applications.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <SendIcon aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>Inga sökta jobb än</EmptyTitle>
          <EmptyDescription>
            Sätt status Sökt på ett jobb under Jobb, eller lägg till ett jobb du
            sökt någon annanstans.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  const years = groupByYearAndMonth(
    applications,
    (application) => application.appliedAt,
  );

  return (
    <div className="flex flex-col gap-8">
      {years.map((year) =>
        year.months.map((month, index) => (
          <section
            key={month.key}
            aria-labelledby={`applications-${month.key}`}
            className="flex flex-col gap-3"
          >
            {/* År och månad på samma rad. Raden har fast höjd, så att
                formuläret till höger kan börja i jämnhöjd med första kortet. */}
            <div className="flex min-h-7 flex-wrap items-baseline gap-x-3">
              {index === 0 ? (
                <h2 className="flex items-baseline gap-2 text-xl font-semibold">
                  {year.year}
                  <span className="text-sm font-normal text-muted-foreground">
                    {countLabel(year.count)}
                  </span>
                </h2>
              ) : null}
              <h3
                id={`applications-${month.key}`}
                className="flex items-baseline gap-2 font-medium"
              >
                <span>
                  {month.label}
                  {/* Månaden står ensam när året inte syns på raden. */}
                  <span className="sr-only"> {year.year}</span>
                </span>
                <span className="text-sm font-normal text-muted-foreground">
                  {countLabel(month.items.length)}
                </span>
              </h3>
            </div>
            <ul className="flex flex-col gap-3">
              {month.items.map((application) => (
                <ApplicationItem
                  key={application.id}
                  application={application}
                  today={today}
                />
              ))}
            </ul>
          </section>
        )),
      )}
    </div>
  );
}

function countLabel(count: number) {
  return count === 1 ? "1 ansökan" : `${count} ansökningar`;
}

function ApplicationItem({
  application,
  today,
}: {
  application: JobApplicationItem;
  today: string;
}) {
  return (
    <li className="flex flex-col gap-2 rounded-xl border bg-card p-4 text-card-foreground">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="font-medium break-words">{application.title}</h4>
          <p className="text-sm text-muted-foreground">
            {application.company}
            {application.location ? ` · ${application.location}` : ""}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <EditJobApplicationDialog application={application} today={today} />
          <DeleteJobApplicationButton application={application} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span>
          Sökt{" "}
          <time dateTime={application.appliedAt.toISOString()}>
            {dateFormat.format(application.appliedAt)}
          </time>
        </span>
        <Badge variant="outline">
          {application.fromApp ? "Från Jobbsamlaren" : "Tillagd själv"}
        </Badge>
      </div>

      {application.notes ? (
        <p className="text-sm whitespace-pre-line text-muted-foreground">
          {application.notes}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        {application.url ? (
          <a
            href={application.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-fit items-center gap-1 text-sm text-primary underline-offset-4 hover:underline"
          >
            Öppna annonsen
            <ExternalLinkIcon aria-hidden="true" className="size-3.5" />
            <span className="sr-only">(öppnas i en ny flik)</span>
          </a>
        ) : (
          <span />
        )}
        <JobApplicationStatusSelect
          id={application.id}
          title={application.title}
          status={application.status}
        />
      </div>
    </li>
  );
}
