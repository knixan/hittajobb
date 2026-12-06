import Image from "next/image";
import {
  BriefcaseBusinessIcon,
  CheckCircle2Icon,
  ExternalLinkIcon,
  FileTextIcon,
  GaugeIcon,
  ListChecksIcon,
  LockIcon,
  PenLineIcon,
  SearchCheckIcon,
  SendIcon,
  SlidersHorizontalIcon,
  SparklesIcon,
} from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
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
    title: "Skapa sökprofiler",
    description:
      "Välj roller, nyckelord, platser och arbetsformer. Har du ett CV kan du ladda upp det och få förslag.",
    icon: SlidersHorizontalIcon,
  },
  {
    title: "Vi hämtar jobben åt dig",
    description:
      "Jobbsamlaren letar efter annonser som passar dina sökprofiler på jobbsidorna längre ner.",
    icon: BriefcaseBusinessIcon,
  },
  {
    title: "Se dina matchningar",
    description:
      "Träffarna från alla jobbsidor samlas på ett ställe, i en lista per sökprofil.",
    icon: ListChecksIcon,
  },
  {
    title: "Sök och håll koll",
    description:
      "Markera jobb som Intressant, Sökt eller Inte aktuellt och se hur det går.",
    icon: SendIcon,
  },
];

// Funktionerna som kräver en egen Gemini-nyckel.
const aiFeatures = [
  {
    title: "Relevanspoäng",
    description:
      "AI:n bedömer varje annons mot din sökprofil och förklarar varför.",
    icon: GaugeIcon,
  },
  {
    title: "Sökprofiler från ditt CV",
    description: "Ladda upp CV:t och få förslag på roller och nyckelord.",
    icon: FileTextIcon,
  },
  {
    title: "Personliga brev",
    description: "Få ett brev anpassat till annonsen, i det tonläge du väljer.",
    icon: PenLineIcon,
  },
];

const GEMINI_KEY_URL = "https://aistudio.google.com/api-keys";

const sourceGroups = [
  {
    title: "Breda och nischade jobbsidor",
    description:
      "Platsbanken via Arbetsförmedlingens öppna API samt ITjobb.se.",
    icon: SearchCheckIcon,
  },
  {
    title: "Företag via Teamtailor",
    description: `${TEAMTAILOR_SITES.map(({ name }) => name).join(", ")}.`,
    icon: CheckCircle2Icon,
  },
  {
    title: CAREERGRAIN_BRANDS.join(" och "),
    description:
      "Lediga tjänster från bolagens gemensamma jobbsök via Careergrain.",
    icon: BriefcaseBusinessIcon,
  },
  {
    title: "Kommuner och regioner",
    description: (
      <>
        <span className="block">
          <strong className="font-semibold text-foreground">Kommuner:</strong>{" "}
          {COVERED_MUNICIPALITIES.join(", ")}.
        </span>
        <span className="mt-2 block">
          <strong className="font-semibold text-foreground">Regioner:</strong>{" "}
          {COVERED_REGIONS.join(", ")}.
        </span>
      </>
    ),
    icon: SearchCheckIcon,
  },
];

export function HowItWorks() {
  return (
    <section
      id="sa-funkar-det"
      aria-labelledby="how-it-works-title"
      className="scroll-mt-6 flex flex-col gap-8"
    >
      <div className="flex max-w-3xl flex-col gap-2">
        <h2
          id="how-it-works-title"
          className="font-heading text-3xl font-bold tracking-tight sm:text-4xl"
        >
          Så funkar det
        </h2>
        <p className="text-muted-foreground">
          Du väljer vad du söker. Jobbsamlaren letar på flera ställen och samlar
          matchningarna på ett ställe.
        </p>
      </div>

      <ol className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {steps.map(({ title, description, icon: Icon }) => (
          <li key={title} className="flex">
            <Card className="w-full">
              <CardHeader>
                <span className="mb-3 flex size-10 items-center justify-center rounded-full bg-accent text-brand-purple">
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <CardTitle>{title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="leading-6 text-muted-foreground">{description}</p>
              </CardContent>
            </Card>
          </li>
        ))}
      </ol>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-brand-purple">
              <SparklesIcon aria-hidden="true" className="size-5" />
            </span>
            <CardTitle className="text-lg">
              Få mer med AI, gratis med din egen Gemini-nyckel
            </CardTitle>
          </div>
          <CardDescription className="leading-6">
            Allt ovan fungerar utan nyckel. Med en nyckel från Google AI Studio
            får du dessutom:
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <ul className="grid gap-4 md:grid-cols-3">
            {aiFeatures.map(({ title, description, icon: Icon }) => (
              <li key={title} className="flex gap-3">
                <Icon
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-brand-purple"
                />
                <div>
                  <p className="font-semibold">{title}</p>
                  <p className="leading-6 text-muted-foreground">
                    {description}
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            <a
              href={GEMINI_KEY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: "outline" })}
            >
              Skapa en gratis nyckel i Google AI Studio
              <ExternalLinkIcon aria-hidden="true" />
              <span className="sr-only"> (öppnas i en ny flik)</span>
            </a>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <LockIcon aria-hidden="true" className="size-4 shrink-0" />
              Nyckeln sparas krypterad och visas aldrig i sin helhet.
            </p>
          </div>
        </CardContent>
      </Card>

      <Image
        src="/image/sverigekarta-jobbalg.webp"
        alt="En älg letar jobb med förstoringsglas på en liggande Sverigekarta."
        width={1152}
        height={461}
        sizes="(min-width: 640px) 576px, calc(100vw - 40px)"
        className="mx-auto h-auto w-full max-w-xl"
      />

      <div className="mt-4 flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <h3 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">
            Här söker vi jobb
          </h3>
          <p className="max-w-3xl text-muted-foreground">
            Vi söker bara på de namngivna sidorna – inte på alla företag som
            använder Teamtailor eller hos alla kommuner och regioner.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {sourceGroups.map(({ title, description, icon: Icon }) => (
            <Card key={title}>
              <CardHeader>
                <span className="mb-3 flex size-10 items-center justify-center rounded-full bg-accent text-brand-purple">
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <CardTitle>{title}</CardTitle>
                <CardDescription className="leading-6">
                  {description}
                </CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
