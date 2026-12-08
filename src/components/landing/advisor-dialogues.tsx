"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ExternalLinkIcon } from "lucide-react";

import {
  advisorDialogues,
  type DialogueLine,
} from "@/components/landing/advisor-dialogue-data";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Carousel,
  type CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { cn } from "@/lib/utils";

const defaultIllustrations = [
  "/image/samtal-ur-verkligheten.webp",
  "/image/samtal-ur-verkligheten-annonser.webp",
  "/image/samtal-ur-verkligheten-anteckningar.webp",
];

type Portraits = { source: string } & Record<DialogueLine["speaker"], string>;

const defaultPortraits: Portraits = {
  source: defaultIllustrations[0],
  advisor: "31% 29%",
  participant: "83% 30%",
};

const alternatePortraits: Portraits = {
  source: "/image/samtal-ur-verkligheten-truckkortet.webp",
  advisor: "26% 25%",
  participant: "82% 25%",
};

const scenes = {
  truckkortet: {
    src: "/image/samtal-ur-verkligheten-truckkortet.webp",
    alt: "",
    portraits: alternatePortraits,
  },
  filmvisning: {
    src: "/image/samtal-ur-verkligheten-filmvisning.webp",
    alt: "Arbetsförmedlaren står vid en tv och presenterar filmen för en grupp sittande deltagare.",
    portraits: alternatePortraits,
  },
  trettioAnsokningar: {
    src: "/image/samtal-ur-verkligheten-trettio-ansokningar.webp",
    alt: "",
    portraits: defaultPortraits,
  },
};

const speakers = {
  advisor: "Arbetsförmedlaren",
  participant: "Deltagaren",
};

export function AdvisorDialogues() {
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (!api) return;

    const updateCurrent = () => setCurrent(api.selectedScrollSnap());
    updateCurrent();
    api.on("select", updateCurrent);
    api.on("reInit", updateCurrent);

    return () => {
      api.off("select", updateCurrent);
      api.off("reInit", updateCurrent);
    };
  }, [api]);

  return (
    <section
      id="samtal-ur-verkligheten"
      aria-labelledby="dialogues-title"
      className="flex min-w-0 scroll-mt-6 flex-col gap-4"
    >
      <h2
        id="dialogues-title"
        className="font-heading text-3xl font-bold tracking-tight sm:text-4xl"
      >
        När Rusta &amp; Matcha inte håller
      </h2>
      <p className="max-w-3xl text-muted-foreground">
        En bra handledare kan göra stor skillnad. Tyvärr har inte alla
        handledare rätt kompetens för just dig! Samtalen nedan visar samtal
        tagna ur verkligheten från Rusta och Matcha.
      </p>
      <p className="max-w-3xl text-muted-foreground">
        Vill du ha ett bollplank? Sök en mentor med rätt kompetens via Rootr,
        där du också kan visa upp din portfolio. I Jobbsamlaren hittar du jobb
        som passar din kompetens och håller koll på vilka du har sökt.
      </p>
      <div className="flex flex-wrap gap-3">
        <a
          href="https://tech.rootr.se/mentor"
          target="_blank"
          rel="noopener noreferrer"
          className={buttonVariants()}
        >
          Sök mentor
          <ExternalLinkIcon data-icon="inline-end" aria-hidden="true" />
          <span className="sr-only">(öppnas i en ny flik)</span>
        </a>
        <a
          href="https://mentor.rootr.se/"
          target="_blank"
          rel="noopener noreferrer"
          className={buttonVariants({ variant: "outline" })}
        >
          Bli mentor
          <ExternalLinkIcon data-icon="inline-end" aria-hidden="true" />
          <span className="sr-only">(öppnas i en ny flik)</span>
        </a>
      </div>
      <Carousel
        setApi={setApi}
        opts={{
          align: "start",
          breakpoints: { "(prefers-reduced-motion: reduce)": { duration: 0 } },
        }}
        aria-label="Illustrerade samtal om jobbsökande"
        aria-roledescription="karusell"
      >
        <div className="mb-3 flex items-center justify-between gap-4">
          <p
            aria-live="polite"
            aria-atomic="true"
            className="text-sm text-muted-foreground"
          >
            Samtal {current + 1} av {advisorDialogues.length}
          </p>
          <div className="flex items-center gap-2">
            <CarouselPrevious
              className="static m-0"
              aria-label="Föregående samtal"
            />
            <CarouselNext className="static m-0" aria-label="Nästa samtal" />
          </div>
        </div>

        <CarouselContent className="items-start touch-pan-y touch-pinch-zoom">
          {advisorDialogues.map(({ title, lines, scene: sceneId }, index) => {
            const active = index === current;
            const scene = sceneId ? scenes[sceneId] : undefined;
            const portraits = scene?.portraits ?? defaultPortraits;

            return (
              <CarouselItem
                key={title}
                aria-hidden={!active}
                aria-roledescription="kort"
                aria-label={`Samtal ${index + 1} av ${advisorDialogues.length}`}
                className={cn(!active && "h-0")}
              >
                <Card className="gap-0 border py-0 lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:items-center">
                  <Image
                    src={
                      scene?.src ??
                      defaultIllustrations[index % defaultIllustrations.length]
                    }
                    alt={scene?.alt ?? ""}
                    draggable={false}
                    width={1200}
                    height={800}
                    sizes="(min-width: 1280px) 623px, (min-width: 1024px) 50vw, calc(100vw - 40px)"
                    className="h-auto w-full lg:rounded-none"
                  />
                  <div className="flex min-w-0 flex-col gap-4 py-4 sm:py-6">
                    <CardHeader>
                      <CardTitle>
                        <h3 className="text-lg">{title}</h3>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ol role="list" className="flex flex-col gap-3">
                        {lines.map((line, lineIndex) =>
                          "direction" in line ? (
                            <li
                              key={lineIndex}
                              className="px-2 text-sm text-muted-foreground italic"
                            >
                              {line.direction}
                            </li>
                          ) : (
                            <SpeechBubble
                              key={lineIndex}
                              line={line}
                              portraits={portraits}
                            />
                          ),
                        )}
                      </ol>
                    </CardContent>
                  </div>
                </Card>
              </CarouselItem>
            );
          })}
        </CarouselContent>
      </Carousel>
    </section>
  );
}

function SpeechBubble({
  line,
  portraits,
}: {
  line: DialogueLine;
  portraits: Portraits;
}) {
  const participant = line.speaker === "participant";

  return (
    <li
      className={cn(
        "flex max-w-[96%] items-start gap-2",
        participant ? "flex-row-reverse self-end" : "self-start",
      )}
    >
      <span
        aria-hidden="true"
        className="mt-1 size-9 shrink-0 rounded-full bg-muted bg-no-repeat [background-size:auto_400%] ring-1 ring-border"
        style={{
          backgroundImage: `url(${portraits.source})`,
          backgroundPosition: portraits[line.speaker],
        }}
      />
      <div
        className={cn(
          "flex min-w-0 flex-col gap-1",
          participant && "items-end",
        )}
      >
        <span className="px-1 text-xs font-medium text-muted-foreground">
          {speakers[line.speaker]}
        </span>
        <p
          className={cn(
            "rounded-2xl px-3 py-2 text-sm leading-6 sm:px-4",
            participant
              ? "rounded-tr-sm bg-primary text-primary-foreground"
              : "rounded-tl-sm bg-muted text-foreground",
          )}
        >
          {line.text}
        </p>
      </div>
    </li>
  );
}
