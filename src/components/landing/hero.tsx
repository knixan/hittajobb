import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { SparklesIcon } from "lucide-react";

import { BrandLogo } from "@/components/app/brand-logo";
import { ThemeToggle } from "@/components/app/theme-toggle";
import { AdvisorDialogues } from "@/components/landing/advisor-dialogues";
import { HeroSteps } from "@/components/landing/hero-steps";
import {
  LandingCallToAction,
  LandingHeaderLink,
  SignedOutCallToAction,
  SignedOutHeaderLink,
} from "@/components/landing/landing-auth-links";

export function Hero() {
  return (
    <div className="landing-surface min-h-screen">
      <header className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-5 sm:px-8">
        <Link href="/" aria-label="Jobbsamlaren – till startsidan">
          <BrandLogo />
        </Link>
        {/* Sessionen läses vid förfrågan; det statiska skalet visar utloggat läge. */}
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Suspense fallback={<SignedOutHeaderLink />}>
            <LandingHeaderLink />
          </Suspense>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl flex-col gap-16 px-5 pb-20 pt-14 sm:px-8 lg:pt-20">
        <section className="grid items-center gap-8 md:grid-cols-[1.25fr_0.75fr]">
          <div className="flex flex-col items-start gap-6">
            <p className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground">
              <SparklesIcon aria-hidden="true" className="size-4" />
              Smartare jobbsökning, utan brus
            </p>
            <h1 className="max-w-3xl font-heading text-5xl font-bold leading-[1.08] tracking-[-0.05em] text-balance sm:text-6xl lg:text-7xl">
              Rätt jobb ska{" "}
              <span className="text-brand-purple">hitta fram</span> till dig.
            </h1>
            <p className="max-w-xl text-lg leading-8 text-muted-foreground">
              Skapa flera sökprofiler, hitta relevanta jobb och markera dem du
              sökt. Med din egen Gemini-nyckel kan du också analysera ditt CV
              och anpassa personliga brev.
            </p>
            <Suspense fallback={<SignedOutCallToAction />}>
              <LandingCallToAction />
            </Suspense>
            <HeroSteps />
          </div>
          <div className="mx-auto w-full max-w-[500px]" aria-hidden="true">
            <Image
              src="/image/hero-jobbmatchning-illustration.webp"
              alt=""
              width={1218}
              height={1292}
              sizes="(min-width: 1280px) 500px, (min-width: 768px) 38vw, (min-width: 640px) 500px, 100vw"
              className="h-auto w-full"
              preload
            />
          </div>
        </section>

        <section aria-labelledby="story-title" className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-purple">
              Vi förstår frustrationen
            </p>
            <h2
              id="story-title"
              className="font-heading text-3xl font-bold tracking-tight sm:text-4xl"
            >
              Jobbsökning ska inte kännas som en hinderbana.
            </h2>
            <p className="max-w-3xl text-muted-foreground">
              Oavsett om du är ny i arbetslivet eller har 20 års erfarenhet kan
              det vara svårt att hitta ett jobb som passar. Få bättre överblick
              över möjligheterna, utan ännu mer brus.
            </p>
          </div>
          <div className="relative overflow-hidden rounded-[2rem] border border-border/70 bg-card shadow-[0_25px_65px_-42px_rgba(70,36,125,0.4)]">
            <Image
              src="/image/jobbsokning-illustration.webp"
              alt="Illustration av arbetssökande som kämpar med CV, höga krav och en lång trappa, samt ett otillräckligt rådgivningsmöte."
              width={1672}
              height={939}
              sizes="(max-width: 1280px) 100vw, 1280px"
              className="h-auto w-full"
            />
            <div className="story-speech-bubble absolute left-[43%] top-[6%] hidden max-w-[15rem] -rotate-3 rounded-[1.35rem] border border-brand-purple/15 bg-card/95 p-4 text-sm font-semibold leading-5 text-foreground shadow-lg lg:block">
              <span className="mb-1 block text-xs font-medium text-brand-purple">
                Rusta och matcha
              </span>
              ”Det är ju så fantastiskt! Du kan jobba på McDonald’s!”
            </div>
          </div>
          <p className="rounded-2xl bg-card/85 p-4 text-sm font-medium shadow-sm lg:hidden">
            Rusta och matcha: ”Det är ju så fantastiskt! Du kan jobba på
            McDonald’s!”
          </p>
        </section>

        <AdvisorDialogues />
      </div>
    </div>
  );
}
