"use client";

import * as React from "react";

import {
  Carousel,
  type CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { cn } from "@/lib/utils";

type Speaker = "advisor" | "me";

type Line = {
  speaker: Speaker;
  text: string;
};

type Dialogue = {
  lines: Line[];
  takeaway: string;
};

const speakerName: Record<Speaker, string> = {
  advisor: "Rådgivaren",
  me: "Jobbsökaren",
};

const dialogues: Dialogue[] = [
  {
    lines: [
      {
        speaker: "advisor",
        text: "Här är ett jobb på Platsbanken som du kan söka.",
      },
      {
        speaker: "me",
        text: "Jag sökte det redan förra veckan. Jag behöver hålla koll på vad jag redan har gjort.",
      },
    ],
    takeaway:
      "Jobbsamlaren samlar jobben per sökprofil och låter dig markera dem som Intressant eller Sökt.",
  },
  {
    lines: [
      {
        speaker: "advisor",
        text: "Den här frontendtjänsten borde passa dig.",
      },
      {
        speaker: "me",
        text: "Annonsen kräver djup erfarenhet av Angular, men min erfarenhet är främst React och TypeScript.",
      },
    ],
    takeaway:
      "Med tydliga roller och nyckelord blir listan mer relevant. Valfri AI-rankning förklarar hur väl jobbet matchar.",
  },
  {
    lines: [
      {
        speaker: "advisor",
        text: "Här finns ett jobb som barnvakt några mil bort.",
      },
      {
        speaker: "me",
        text: "Det är bara ett par timmar i veckan och resan kostar mer än den ger. Jag söker andra orter och arbetsformer.",
      },
    ],
    takeaway:
      "Sökprofilens platser och arbetsformer hjälper dig att lägga tiden på jobb som faktiskt kan fungera.",
  },
];

export function AdvisorDialogues() {
  const [api, setApi] = React.useState<CarouselApi>();
  const [current, setCurrent] = React.useState(1);

  React.useEffect(() => {
    if (!api) return;

    const updateCurrent = () => setCurrent(api.selectedScrollSnap() + 1);
    updateCurrent();
    api.on("select", updateCurrent);
    api.on("reInit", updateCurrent);

    return () => {
      api.off("select", updateCurrent);
      api.off("reInit", updateCurrent);
    };
  }, [api]);

  return (
    <section aria-labelledby="dialogues-title" className="flex flex-col gap-6">
      <div className="flex max-w-3xl flex-col gap-2">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-purple">
          Vanliga hinder i jobbsökandet
        </p>
        <h2
          id="dialogues-title"
          className="font-heading text-3xl font-bold tracking-tight sm:text-4xl"
        >
          Mer relevans, mindre dubbelarbete.
        </h2>
        <p className="leading-7 text-muted-foreground">
          De här exemplen visar varför Jobbsamlaren samlar sökningar, träffar
          och status på ett ställe.
        </p>
      </div>
      <Carousel
        setApi={setApi}
        opts={{ align: "start" }}
        aria-label="Exempel från jobbsökandet"
        className="px-11 sm:px-14"
      >
        <CarouselContent className="items-stretch">
          {dialogues.map(({ lines, takeaway }, index) => (
            <CarouselItem
              key={takeaway}
              className="flex lg:basis-1/2"
              aria-label={`Exempel ${index + 1} av ${dialogues.length}`}
            >
              <div className="flex min-h-[24rem] w-full flex-col rounded-[1.75rem] border border-border/70 bg-card/80 shadow-[0_20px_50px_-40px_rgba(70,36,125,0.45)]">
                <ol className="flex flex-1 flex-col gap-3 p-5 sm:p-7">
                  {lines.map((line, lineIndex) => (
                    <li
                      key={lineIndex}
                      className={cn(
                        "flex max-w-[88%] flex-col gap-1 sm:max-w-[82%]",
                        line.speaker === "me"
                          ? "self-end items-end"
                          : "self-start",
                      )}
                    >
                      <span className="px-1 text-xs font-medium text-muted-foreground">
                        {speakerName[line.speaker]}
                      </span>
                      <p
                        className={cn(
                          "rounded-[1.25rem] px-4 py-2.5 text-sm leading-6",
                          line.speaker === "me"
                            ? "rounded-br-sm bg-primary text-primary-foreground"
                            : "rounded-bl-sm border border-brand-purple/15 bg-card text-card-foreground",
                        )}
                      >
                        {line.text}
                      </p>
                    </li>
                  ))}
                </ol>
                <p className="border-t border-border/70 bg-muted/30 px-5 py-4 text-sm leading-6 text-muted-foreground sm:px-7">
                  <strong className="font-semibold text-foreground">
                    Så hjälper Jobbsamlaren:
                  </strong>{" "}
                  {takeaway}
                </p>
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious className="!left-0" />
        <CarouselNext className="!right-0" />
      </Carousel>
      <p
        aria-live="polite"
        aria-atomic="true"
        className="text-center text-sm font-medium text-muted-foreground"
      >
        {current}
        <span className="hidden lg:inline">
          –{Math.min(current + 1, dialogues.length)}
        </span>
        {` / ${dialogues.length}`}
      </p>
    </section>
  );
}
