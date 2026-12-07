import {
  BriefcaseBusinessIcon,
  ListChecksIcon,
  SlidersHorizontalIcon,
  SparklesIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const exampleMatches = [
  {
    title: "Frontendutvecklare",
    company: "Nordic Product Lab",
    location: "Norrköping · Hybrid",
    score: 92,
    technologies: ["React", "TypeScript"],
  },
  {
    title: "Webbutvecklare",
    company: "Bright Commerce",
    location: "Linköping · Distans",
    score: 84,
    technologies: ["Next.js", "Tailwind"],
  },
] as const;

/** Kompakt produktdemo med exempeldata för startsidans toppsektion. */
export function ProductDemo() {
  return (
    <Card
      aria-label="Exempel på en sökprofil och dess jobbmatchningar"
      className="min-w-0 max-w-full border border-primary/20 bg-card/95 shadow-[0_28px_70px_-38px_rgba(70,36,125,0.55)]"
    >
      <CardHeader>
        <Badge variant="secondary" className="mb-1">
          <SlidersHorizontalIcon data-icon="inline-start" aria-hidden="true" />
          Exempelprofil
        </Badge>
        <CardTitle>
          <h2>Frontendutvecklare</h2>
        </CardTitle>
        <CardDescription>
          React, TypeScript · Norrköping och Linköping · Hybrid eller distans
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <BriefcaseBusinessIcon
            aria-hidden="true"
            className="size-4 text-primary"
          />
          2 nya matchningar
        </p>
        <ul role="list" className="flex flex-col gap-3">
          {exampleMatches.map((match) => (
            <li
              key={`${match.company}-${match.title}`}
              className="flex flex-col gap-3 rounded-xl border border-border/70 bg-background/70 p-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate font-heading font-semibold">
                    {match.title}
                  </h3>
                  <p className="text-xs leading-5 text-muted-foreground">
                    {match.company} · {match.location}
                  </p>
                </div>
                <Badge>
                  <SparklesIcon data-icon="inline-start" aria-hidden="true" />
                  {match.score}%
                </Badge>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {match.technologies.map((technology) => (
                  <Badge key={technology} variant="outline">
                    {technology}
                  </Badge>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </CardContent>

      <CardFooter className="gap-2 text-sm text-muted-foreground">
        <ListChecksIcon aria-hidden="true" className="size-4 shrink-0" />
        Spara intressanta jobb och markera vilka du har sökt.
      </CardFooter>
    </Card>
  );
}
