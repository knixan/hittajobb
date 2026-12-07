import Image from "next/image";
import {
  BriefcaseBusinessIcon,
  ExternalLinkIcon,
  FileTextIcon,
  GaugeIcon,
  LinkIcon,
  ListChecksIcon,
  LockIcon,
  PenLineIcon,
  SlidersHorizontalIcon,
  SparklesIcon,
} from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CAREERGRAIN_BRANDS } from "@/integrations/careergrain/client";
import {
  COVERED_MUNICIPALITIES,
  COVERED_REGIONS,
} from "@/integrations/kommun/coverage";
import { TEAMTAILOR_SITES } from "@/integrations/teamtailor/client";

const steps = [
  {
    title: "Berätta vad du söker",
    description:
      "Skapa en sökprofil med roller, orter och arbetsformer som passar dig.",
    icon: SlidersHorizontalIcon,
  },
  {
    title: "Hämta matchande jobb",
    description:
      "Jobbsamlaren söker på flera jobbsidor och samlar träffarna i en lista per sökprofil.",
    icon: BriefcaseBusinessIcon,
  },
  {
    title: "Håll koll på dina jobb",
    description: "Markera annonser som Intressant, Sökt eller Inte aktuellt.",
    icon: ListChecksIcon,
  },
];

const aiFeatures = [
  { label: "Matchningspoäng med förklaring", icon: GaugeIcon },
  { label: "Förslag på sökprofiler från ditt CV", icon: FileTextIcon },
  { label: "Utkast till personliga brev", icon: PenLineIcon },
];

const sourceGroups = [
  { title: "Jobbsidor", names: ["Platsbanken", "ITjobb.se"] },
  {
    title: "Företag via Teamtailor",
    names: TEAMTAILOR_SITES.map(({ name }) => name),
  },
  { title: "Företag via Careergrain", names: CAREERGRAIN_BRANDS },
  { title: "Kommuner", names: COVERED_MUNICIPALITIES },
  { title: "Regioner", names: COVERED_REGIONS },
];

const mainSourceCategories = [
  "Platsbanken",
  "ITjobb.se",
  "Teamtailor-företag",
  "Sogeti och Capgemini",
  "Kommuner och regioner",
];

export function HowItWorks() {
  return (
    <section
      id="sa-funkar-det"
      aria-labelledby="how-it-works-title"
      className="scroll-mt-6 flex flex-col gap-6"
    >
      <h2
        id="how-it-works-title"
        className="font-heading text-3xl font-bold tracking-tight sm:text-4xl"
      >
        Så funkar det
      </h2>

      <ol role="list" className="grid gap-3 md:grid-cols-3 md:gap-4">
        {steps.map(({ title, description, icon: Icon }) => (
          <li key={title}>
            <Card className="h-full">
              <CardHeader className="grid-cols-[auto_minmax(0,1fr)] gap-x-3">
                <span className="row-span-2 flex size-10 items-center justify-center rounded-full bg-accent text-accent-foreground">
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <CardTitle>
                  <h3>{title}</h3>
                </CardTitle>
                <CardDescription className="col-start-2 leading-6">
                  {description}
                </CardDescription>
              </CardHeader>
            </Card>
          </li>
        ))}
      </ol>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Card>
          <CardHeader className="grid-cols-[auto_minmax(0,1fr)] gap-x-3">
            <span className="row-span-2 flex size-10 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <SparklesIcon aria-hidden="true" className="size-5" />
            </span>
            <CardTitle>
              <h3>Valfri hjälp med AI</h3>
            </CardTitle>
            <CardDescription>
              Med en egen Gemini-nyckel kan du få:
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul role="list" className="flex flex-col gap-2.5">
              {aiFeatures.map(({ label, icon: Icon }) => (
                <li key={label} className="flex items-start gap-2.5">
                  <Icon
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-brand-purple"
                  />
                  {label}
                </li>
              ))}
            </ul>
          </CardContent>
          <CardFooter className="flex-wrap gap-x-4 gap-y-2">
            <a
              href="https://aistudio.google.com/api-keys"
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: "outline" })}
            >
              Skapa en Gemini-nyckel
              <ExternalLinkIcon data-icon="inline-end" aria-hidden="true" />
              <span className="sr-only"> i Google AI Studio (ny flik)</span>
            </a>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <LockIcon aria-hidden="true" className="size-4 shrink-0" />
              Nyckeln sparas krypterad.
            </p>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between gap-4 sm:flex">
            <div className="flex flex-col gap-1">
              <CardTitle>
                <h3>Här söker vi jobb</h3>
              </CardTitle>
              <CardDescription className="leading-6">
                Du väljer vilka källor varje sökprofil ska bevaka.
              </CardDescription>
            </div>
            <Image
              src="/image/sverigekarta-jobbalg.webp"
              alt=""
              width={1152}
              height={461}
              sizes="(min-width: 640px) 144px, 1px"
              className="hidden h-auto w-36 shrink-0 sm:block"
            />
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <ul
              role="list"
              aria-label="Huvudkategorier för jobbkällor"
              className="flex flex-wrap gap-2"
            >
              {mainSourceCategories.map((category) => (
                <li key={category}>
                  <Badge variant="secondary">{category}</Badge>
                </li>
              ))}
            </ul>
            <Accordion>
              <AccordionItem value="jobbkallor" className="rounded-xl border">
                <AccordionTrigger className="min-h-11 items-center gap-3 px-3">
                  Visa fullständig täckning
                </AccordionTrigger>
                <AccordionContent className="px-3 pb-3">
                  <dl className="flex flex-col gap-3">
                    {sourceGroups.map(({ title, names }) => (
                      <div key={title}>
                        <dt className="font-semibold">{title}</dt>
                        <dd className="leading-6 text-muted-foreground">
                          {names.join(", ")}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </CardContent>
          <CardFooter className="items-start gap-3">
            <LinkIcon
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-brand-purple"
            />
            <p className="leading-6 text-muted-foreground">
              <strong className="font-semibold text-foreground">
                Saknar du en jobbsida?
              </strong>{" "}
              Under <strong className="font-medium">Övriga jobbsidor</strong>{" "}
              kan du spara länkar till egna sökningar på till exempel LinkedIn
              eller Indeed. Sökningen öppnas på den ursprungliga jobbsidan.
            </p>
          </CardFooter>
        </Card>
      </div>
    </section>
  );
}
