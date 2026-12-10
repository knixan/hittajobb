import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";

import { ProfileActions } from "@/components/profiles/profile-actions";
import { Badge } from "@/components/ui/badge";
import { PROFILE_TONE } from "@/lib/job-status";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  getJobSource,
  JOB_SOURCE_SLUGS,
  WORKPLACE_TYPE_OPTIONS,
  type JobSourceSlug,
} from "@/lib/job-sources";

type SearchProfileCardProps = {
  profile: {
    id: string;
    name: string;
    roles: string[];
    keywords: string[];
    locations: string[];
    workplaceTypes: string[];
    sourceSlugs: string[];
    active: boolean;
  };
  lastSyncedAt: string | null;
  jobCount: number;
  savedCount: number;
};

/** Sammanfattning av en sökprofil. Formuläret finns på /profiles/<id>. */
export function SearchProfileCard({
  profile,
  lastSyncedAt,
  jobCount,
  savedCount,
}: SearchProfileCardProps) {
  const sources = profile.sourceSlugs
    .filter((slug): slug is JobSourceSlug =>
      (JOB_SOURCE_SLUGS as readonly string[]).includes(slug),
    )
    .map((slug) => getJobSource(slug).label);
  const workplaces = WORKPLACE_TYPE_OPTIONS.filter(([value]) =>
    profile.workplaceTypes.includes(value),
  ).map(([, label]) => label);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{profile.name}</CardTitle>
        <CardDescription>
          {[
            listOrFallback(profile.roles, "Inga roller"),
            listOrFallback(profile.locations, "Hela Sverige"),
          ].join(" · ")}
        </CardDescription>
        <CardAction>
          <Badge
            variant={profile.active ? "secondary" : "outline"}
            className={profile.active ? PROFILE_TONE : undefined}
          >
            {profile.active ? "Aktiv" : "Pausad"}
          </Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        <dl className="grid gap-x-4 gap-y-1.5 sm:grid-cols-[auto_1fr]">
          <dt className="text-muted-foreground">Nyckelord</dt>
          <dd>{listOrFallback(profile.keywords, "Inga")}</dd>
          <dt className="text-muted-foreground">Arbetsformer</dt>
          <dd>{listOrFallback(workplaces, "Alla")}</dd>
          <dt className="text-muted-foreground">Källor</dt>
          <dd>{listOrFallback(sources, "Inga")}</dd>
        </dl>
        <Link
          href={`/dashboard?profile=${profile.id}`}
          className="inline-flex w-fit items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
        >
          {jobCount === 1 ? "1 jobb" : `${jobCount} jobb`}
          {savedCount > 0 ? `, ${savedCount} sparade eller sökta` : ""}
          <ArrowRightIcon aria-hidden="true" className="size-4" />
        </Link>
      </CardContent>
      <CardFooter>
        <ProfileActions
          profileId={profile.id}
          profileName={profile.name}
          active={profile.active}
          lastSyncedAt={lastSyncedAt}
          jobCount={jobCount}
          savedCount={savedCount}
        />
      </CardFooter>
    </Card>
  );
}

function listOrFallback(values: string[], fallback: string) {
  const items = values.map((value) => value.trim()).filter(Boolean);
  return items.length > 0 ? items.join(", ") : fallback;
}
