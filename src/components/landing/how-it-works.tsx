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
  SearchIcon,
  SlidersHorizontalIcon,
  SparklesIcon,
  type LucideIcon,
} from "lucide-react";

import { ProductDemo } from "@/components/landing/product-demo";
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
    description:
      "Spara intressanta jobb. Under Sökta jobb ser du vilka du har sökt.",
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

function HowItWorksCardHeader({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <CardHeader className="grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5">
      <span className="row-span-2 grid size-11 place-items-center rounded-full bg-accent text-accent-foreground lg:size-12">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <CardTitle>
        <h3 className="text-lg tracking-tight">{title}</h3>
      </CardTitle>
      <CardDescription className="col-start-2 text-pretty leading-6">
        {description}
      </CardDescription>
    </CardHeader>
  );
}

export function HowItWorks() {
  return (
    <section
      id="sa-funkar-det"
      aria-labelledby="how-it-works-title"
      className="flex scroll-mt-6 flex-col gap-6 lg:gap-8"
    >
      <h2
        id="how-it-works-title"
        className="font-heading text-3xl font-bold tracking-tight sm:text-4xl"
      >
        Så funkar det
      </h2>

      <ol
        role="list"
        className="relative grid list-none gap-4 md:grid-cols-3 md:gap-6 md:before:pointer-events-none md:before:absolute md:before:inset-x-16 md:before:top-1/2 md:before:h-0.5 md:before:bg-brand-purple/35 lg:gap-8"
      >
        {steps.map((step) => (
          <li key={step.title} className="relative min-w-0">
            <Card className="h-full lg:[--card-spacing:--spacing(6)]">
              <HowItWorksCardHeader {...step} />
            </Card>
          </li>
        ))}
      </ol>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-6">
        <Card className="lg:[--card-spacing:--spacing(6)]">
          <HowItWorksCardHeader
            icon={SparklesIcon}
            title="Valfri hjälp med AI"
            description="Med en egen Gemini-nyckel kan du få:"
          />
          <CardContent>
            <ul role="list" className="flex flex-col gap-3">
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
              className={buttonVariants({ size: "lg" })}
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

        <Card className="lg:[--card-spacing:--spacing(6)]">
          <HowItWorksCardHeader
            icon={SearchIcon}
            title="Här söker vi jobb"
            description="Du väljer vilka källor varje sökprofil ska bevaka."
          />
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
              Lägg till direktlänkar i Övriga jobbsidor.
            </p>
          </CardFooter>
        </Card>
      </div>

      <Image
        src="/image/sverigekarta-jobbsokare.webp"
        alt="Tre personer letar efter jobb med förstoringsglas på en Sverigekarta."
        width={1728}
        height={720}
        sizes="(min-width: 640px) 576px, calc(100vw - 40px)"
        className="mx-auto h-auto w-full max-w-xl"
      />

      <ProductDemo />
    </section>
  );
}
