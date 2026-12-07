import {
  BriefcaseBusinessIcon,
  ListChecksIcon,
  SparklesIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const exampleProfiles = [
  {
    id: "exempel-frontend",
    name: "Frontendutvecklare",
    criteria:
      "React, TypeScript · Norrköping och Linköping · Hybrid eller distans",
    matches: [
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
    ],
  },
  {
    id: "exempel-it-natverk",
    name: "IT-tekniker och nätverkstekniker",
    criteria:
      "IT-drift, felsökning, nätverk · Linköping och Norrköping · På plats eller hybrid",
    matches: [
      {
        title: "IT-tekniker",
        company: "Östgöta Driftpartner",
        location: "Linköping · På plats",
        score: 91,
        technologies: ["Windows Server", "Active Directory"],
      },
      {
        title: "Nätverkstekniker",
        company: "Stadsnära IT",
        location: "Norrköping · Hybrid",
        score: 87,
        technologies: ["VLAN", "Brandväggar"],
      },
    ],
  },
] as const;

/** Exempel på sökprofiler och deras jobbmatchningar. */
export function ProductDemo() {
  return (
    <section
      aria-labelledby="example-profiles-title"
      className="flex flex-col gap-4"
    >
      <h3
        id="example-profiles-title"
        className="font-heading text-2xl font-bold tracking-tight"
      >
        Exempel Profil
      </h3>
      <div className="grid gap-4 md:grid-cols-2">
        {exampleProfiles.map((profile) => (
          <ExampleProfileCard key={profile.id} profile={profile} />
        ))}
      </div>
      <p className="flex items-start gap-2 text-sm text-muted-foreground">
        <ListChecksIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        Spara intressanta jobb och markera vilka du har sökt.
      </p>
    </section>
  );
}

function ExampleProfileCard({
  profile,
}: {
  profile: (typeof exampleProfiles)[number];
}) {
  const { id, name, criteria, matches } = profile;
  return (
    <Card
      role="group"
      aria-labelledby={id}
      className="min-w-0 max-w-full border border-primary/20 bg-card/95 shadow-[0_28px_70px_-38px_rgba(70,36,125,0.55)]"
    >
      <CardHeader>
        <CardTitle>
          <h4 id={id}>{name}</h4>
        </CardTitle>
        <CardDescription>{criteria}</CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <BriefcaseBusinessIcon
            aria-hidden="true"
            className="size-4 text-primary"
          />
          {matches.length} nya matchningar
        </p>
        <ul role="list" className="flex flex-col gap-3">
          {matches.map((match) => (
            <li
              key={`${match.company}-${match.title}`}
              className="flex flex-col gap-3 rounded-xl border border-border/70 bg-background/70 p-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h5 className="font-heading font-semibold">{match.title}</h5>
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
    </Card>
  );
}
