import {
  ArrowDownIcon,
  ArrowRightIcon,
  BriefcaseBusinessIcon,
  ListChecksIcon,
  SparklesIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { PROFILE_TONE, STATUS_TONE } from "@/lib/job-status";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const profile = {
  name: "Frontendutvecklare",
  roles: "Frontendutvecklare och webbutvecklare",
  locations: "Norrköping och Linköping",
  keywords: ["React", "TypeScript", "Next.js", "Tailwind CSS"],
  workplaces: "Hybrid och distans",
  sources: "Platsbanken och ITjobb.se",
  matchCount: 74,
};

const matches = [
  {
    title: "Frontendutvecklare",
    company: "Nordic Product Lab",
    location: "Norrköping",
    source: "Platsbanken",
    workplace: "Hybrid",
    status: "Ny",
    tone: STATUS_TONE.new.badge,
    score: 92,
    technologies: ["React", "TypeScript"],
    reason: "Rollen, platsen och båda teknikerna matchar profilen.",
  },
  {
    title: "Webbutvecklare",
    company: "Bright Commerce",
    location: "Linköping",
    source: "ITjobb.se",
    workplace: "Distans",
    status: "Intressant",
    tone: STATUS_TONE.interested.badge,
    score: 84,
    technologies: ["Next.js", "Tailwind CSS"],
    reason: "Distans och två av profilens nyckelord matchar.",
  },
] as const;

/** Publik förhandsvisning av en sökprofil och dess exempelmatchningar. */
export function ProductDemo() {
  return (
    <section
      aria-labelledby="example-profiles-title"
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col gap-1">
        <h3
          id="example-profiles-title"
          className="font-heading text-2xl font-bold tracking-tight"
        >
          Exempelprofil
        </h3>
        <p className="text-sm text-muted-foreground">
          Så kan en sökprofil och dess jobbsida se ut med fiktiva annonser.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Card className="min-w-0 border border-border">
          <CardHeader>
            <CardTitle>
              <h4>Sökprofil</h4>
            </CardTitle>
            <CardDescription>{profile.name}</CardDescription>
            <CardAction>
              <Badge className={PROFILE_TONE}>Aktiv</Badge>
            </CardAction>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-x-4 gap-y-3 min-[375px]:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 lg:gap-y-5">
              <div>
                <dt className="text-xs font-medium text-muted-foreground">
                  Roller
                </dt>
                <dd className="mt-1">{profile.roles}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted-foreground">
                  Platser
                </dt>
                <dd className="mt-1">{profile.locations}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted-foreground">
                  Arbetsformer
                </dt>
                <dd className="mt-1">{profile.workplaces}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted-foreground">
                  Källor
                </dt>
                <dd className="mt-1">{profile.sources}</dd>
              </div>
              <div className="col-span-full">
                <dt className="text-xs font-medium text-muted-foreground">
                  Nyckelord
                </dt>
                <dd className="mt-1.5 flex flex-wrap gap-1.5">
                  {profile.keywords.map((keyword) => (
                    <Badge key={keyword} variant="outline">
                      {keyword}
                    </Badge>
                  ))}
                </dd>
              </div>
            </dl>
          </CardContent>
          <CardFooter className="mt-auto">
            <p className="flex items-center gap-2 font-medium text-primary">
              {profile.matchCount} matchande jobb
              <ArrowRightIcon
                aria-hidden="true"
                className="hidden size-4 md:block"
              />
              <ArrowDownIcon aria-hidden="true" className="size-4 md:hidden" />
            </p>
          </CardFooter>
        </Card>

        <Card className="min-w-0 border border-border">
          <CardHeader>
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
                <BriefcaseBusinessIcon aria-hidden="true" className="size-5" />
              </span>
              <div className="min-w-0">
                <CardTitle>
                  <h4>Jobbsidan</h4>
                </CardTitle>
                <CardDescription>
                  Visar {matches.length} av {profile.matchCount} matchande jobb
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ul role="list" className="flex flex-col gap-3">
              {matches.map((match) => (
                <li
                  key={match.title}
                  className="flex flex-col gap-2 rounded-xl border border-border bg-background/70 p-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
                    <div className="min-w-0 grow basis-36">
                      <h5 className="font-heading font-semibold">
                        {match.title}
                      </h5>
                      <p className="text-xs leading-5 text-muted-foreground">
                        {match.company} · {match.location} · {match.source}
                      </p>
                    </div>
                    <Badge>
                      <SparklesIcon
                        data-icon="inline-start"
                        aria-hidden="true"
                      />
                      {match.score}% match
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge className={match.tone}>{match.status}</Badge>
                    <Badge variant="outline">{match.workplace}</Badge>
                    {match.technologies.map((technology) => (
                      <Badge key={technology} variant="outline">
                        {technology}
                      </Badge>
                    ))}
                  </div>
                  <p className="text-xs leading-5 text-muted-foreground">
                    {match.reason}
                  </p>
                </li>
              ))}
            </ul>
          </CardContent>
          <CardFooter className="mt-auto">
            <p className="flex items-start gap-2 text-sm text-muted-foreground">
              <ListChecksIcon
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
              />
              Spara intressanta jobb och markera vilka du har sökt.
            </p>
          </CardFooter>
        </Card>
      </div>
    </section>
  );
}
