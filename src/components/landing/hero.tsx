import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon, SearchCheckIcon, SparklesIcon } from "lucide-react";

import { BrandLogo } from "@/components/app/brand-logo";
import { buttonVariants } from "@/components/ui/button";

export function Hero() {
  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_75%_5%,#eadbff_0%,transparent_43%),radial-gradient(ellipse_at_0%_55%,#fff0e8_0%,transparent_42%),#faf8f7]">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/" aria-label="Hittajobb – till startsidan">
          <BrandLogo />
        </Link>
        <Link
          className={buttonVariants({ variant: "outline" })}
          href="/sign-in"
        >
          Logga in
        </Link>
      </header>

      <div className="mx-auto flex max-w-7xl flex-col gap-16 px-5 pb-20 pt-14 sm:px-8 lg:pt-20">
        <section className="grid items-center gap-8 lg:grid-cols-[1.25fr_0.75fr]">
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
              Samla annonser från flera källor, matcha dem mot dina sökprofiler
              och prioritera möjligheterna som faktiskt passar.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link className={buttonVariants({ size: "lg" })} href="/sign-up">
                Kom igång{" "}
                <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
              </Link>
              <Link
                className={buttonVariants({ size: "lg", variant: "outline" })}
                href="/sign-in"
              >
                Jag har redan ett konto
              </Link>
            </div>
          </div>
          <div className="relative hidden rounded-[2rem] border border-white/80 bg-white/70 p-8 shadow-[0_25px_70px_-45px_rgba(70,36,125,0.5)] lg:block">
            <div className="mb-6 flex size-12 items-center justify-center rounded-2xl bg-brand-purple text-white">
              <SearchCheckIcon aria-hidden="true" className="size-6" />
            </div>
            <p className="font-heading text-2xl font-semibold tracking-tight">
              Mindre letande.
              <br />
              Mer relevans.
            </p>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Dina roller, platser och önskemål ger dig en tydligare överblick
              över jobben som är värda din tid.
            </p>
            <div className="mt-8 flex gap-2">
              <span className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
                Sökprofiler
              </span>
              <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                Matchningar
              </span>
            </div>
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
              När en juniorroll kräver 5 års erfarenhet och råden inte hjälper,
              behöver du bättre överblick – inte ännu mer brus.
            </p>
          </div>
          <div className="relative overflow-hidden rounded-[2rem] border border-border/70 bg-[#fff9f5] shadow-[0_25px_65px_-42px_rgba(70,36,125,0.4)]">
            <Image
              src="/image/jobbsokning-illustration.webp"
              alt="Illustration av arbetssökande som kämpar med CV, höga krav och en lång trappa, samt ett otillräckligt rådgivningsmöte."
              width={1672}
              height={939}
              sizes="(max-width: 1280px) 100vw, 1280px"
              className="h-auto w-full"
            />
            <div className="story-speech-bubble absolute left-[43%] top-[6%] hidden max-w-[15rem] -rotate-3 rounded-[1.35rem] border border-brand-purple/15 bg-white/95 p-4 text-sm font-semibold leading-5 text-foreground shadow-lg lg:block">
              <span className="mb-1 block text-xs font-medium text-brand-purple">
                Rusta och matcha
              </span>
              ”Det är ju så fantastiskt! Du kan jobba på McDonald’s!”
            </div>
          </div>
          <p className="rounded-2xl bg-white/85 p-4 text-sm font-medium shadow-sm lg:hidden">
            Rusta och matcha-rådgivaren: ”Det är ju så fantastiskt! Du kan jobba
            på McDonald’s!”
          </p>
        </section>
      </div>
    </div>
  );
}
