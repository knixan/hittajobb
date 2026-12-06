import Image from "next/image";
import {
  BriefcaseBusinessIcon,
  CheckCircle2Icon,
  SearchCheckIcon,
  SendIcon,
  SlidersHorizontalIcon,
  SparklesIcon,
} from "lucide-react";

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
      "Välj roller, nyckelord, platser och arbetsformer – eller låt ditt CV ge dig förslag.",
    icon: SlidersHorizontalIcon,
  },
  {
    title: "Samla jobb",
    description:
      "Jobbsamlaren hämtar annonser från de utvalda jobbsidorna nedan.",
    icon: BriefcaseBusinessIcon,
  },
  {
    title: "Se dina matchningar",
    description:
      "Jobben matchas mot profilen. Med en egen Gemini-nyckel får du relevanspoäng och tydliga skäl.",
    icon: SparklesIcon,
  },
  {
    title: "Sök och håll koll",
    description:
      "Markera jobb som Intressant eller Sökt och behåll överblicken genom hela jobbsökningen.",
    icon: SendIcon,
  },
];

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
      aria-labelledby="how-it-works-title"
      className="flex flex-col gap-8"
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
        {steps.map(({ title, description, icon: Icon }, index) => (
          <li key={title} className="flex">
            <Card className="w-full">
              <CardHeader>
                <div className="flex items-center justify-between gap-4">
                  <span className="flex size-10 items-center justify-center rounded-full bg-accent text-brand-purple">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <span className="text-sm font-semibold text-muted-foreground">
                    {index + 1} / {steps.length}
                  </span>
                </div>
                <CardTitle>{title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="leading-6 text-muted-foreground">{description}</p>
              </CardContent>
            </Card>
          </li>
        ))}
      </ol>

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
                <span className="flex size-10 items-center justify-center rounded-full bg-accent text-brand-purple">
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
